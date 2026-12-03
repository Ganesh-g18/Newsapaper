import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../src/db.js';
import { makeStorage } from '../src/storage.js';
import { createApp } from '../src/app.js';
import { makePdf } from './helpers.js';

let srv, base, db, dir, app;
const tok = {};
const api = async (path, { token, method = 'GET', json, form } = {}) => {
  const r = await fetch(base + path, { method, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(json && { 'content-type': 'application/json' }) }, body: json ? JSON.stringify(json) : form });
  return { status: r.status, body: r.headers.get('content-type')?.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
};
const upload = async (token, date, pages = 3, bytes) => {
  const form = new FormData(); form.set('date', date); form.set('title', 'Test');
  form.set('pdf', new Blob([bytes ?? await makePdf(pages)], { type: 'application/pdf' }), 'p.pdf');
  return api('/api/admin/editions', { token, method: 'POST', form });
};

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'ep-'));
  db = await openDb('', ':memory:');
  for (const [email, role] of [['admin@x.com', 'super_admin'], ['ed@x.com', 'editor'], ['rev@x.com', 'reviewer']])
    await db.q('INSERT INTO users(email,password_hash,role) VALUES($1,$2,$3)', [email, await bcrypt.hash('password123', 4), role]);
  app = createApp({ db, storage: makeStorage(dir), limits: { login: 100 } });
  srv = app.listen(0); base = `http://127.0.0.1:${srv.address().port}`;
  for (const [k, e] of [['admin', 'admin@x.com'], ['ed', 'ed@x.com'], ['rev', 'rev@x.com']]) tok[k] = (await api('/api/auth/login', { method: 'POST', json: { email: e, password: 'password123' } })).body.token;
});
after(async () => { srv.close(); await db.close(); rmSync(dir, { recursive: true, force: true }); });

test('login rejects bad password', async () => assert.equal((await api('/api/auth/login', { method: 'POST', json: { email: 'ed@x.com', password: 'nope' } })).status, 401));
test('admin routes need a token; reviewer cannot upload', async () => {
  assert.equal((await api('/api/admin/editions')).status, 401);
  assert.equal((await upload(tok.rev, '2026-12-03')).status, 403);
});
test('upload validates type and date', async () => {
  assert.equal((await upload(tok.ed, '2026-12-03', 1, Buffer.from('hello'))).status, 400);
  assert.equal((await upload(tok.ed, 'tomorrow')).status, 400);
});

test('upload -> process -> unpublished is hidden -> publish -> public', async () => {
  const up = await upload(tok.ed, '2026-12-03', 3);
  assert.equal(up.status, 202);
  assert.equal((await upload(tok.ed, '2026-12-03')).status, 409);
  await app.locals.idle();
  const ed = (await api(`/api/admin/editions/${up.body.id}`, { token: tok.rev })).body;
  assert.equal(ed.status, 'ready'); assert.equal(ed.pages.length, 3);

  // unpublished: public API 404, bare media URL 404, signed admin URL works, tampered signature fails
  assert.equal((await api('/api/editions/2026-12-03')).status, 404);
  assert.equal((await api(`/media/${up.body.id}/1/image`)).status, 404);
  assert.equal((await api(ed.pages[0].image)).status, 200);
  assert.equal((await api(ed.pages[0].image.replace(/sig=./, 'sig=0'))).status, 404);
  assert.equal((await api('/api/search?q=headline')).body.length, 0);

  assert.equal((await api(`/api/admin/editions/${up.body.id}/status`, { token: tok.rev, method: 'POST', json: { status: 'published' } })).status, 200);
  const pub = await api('/api/editions/2026-12-03');
  assert.equal(pub.status, 200); assert.equal(pub.body.pages.length, 3);
  const img = await api(pub.body.pages[1].image); assert.equal(img.status, 200); assert.ok(img.body.length > 100);
  assert.equal((await api('/api/editions?month=2026-12')).body.length, 1);
  assert.equal((await api('/api/search?q=page%202')).body[0].page, 2);

  await api(`/api/admin/editions/${up.body.id}/status`, { token: tok.ed, method: 'POST', json: { status: 'ready' } });
  assert.equal((await api('/api/editions/2026-12-03')).status, 404);

  const log = (await api('/api/admin/audit', { token: tok.admin })).body.map(l => l.action);
  for (const a of ['edition.upload', 'edition.publish', 'edition.unpublish']) assert.ok(log.includes(a), a);
});

test('scheduled edition becomes public once due', async () => {
  const up = await upload(tok.ed, '2026-12-04', 1); await app.locals.idle();
  const s = id => api(`/api/admin/editions/${id}/status`, { token: tok.ed, method: 'POST', json: { status: 'scheduled', publish_at: new Date(Date.now() + 3600e3).toISOString() } });
  assert.equal((await s(up.body.id)).status, 200);
  assert.equal((await api('/api/editions/2026-12-04')).status, 404);
  await db.q(`UPDATE editions SET publish_at=now()-interval '1 minute' WHERE id=$1`, [up.body.id]);
  assert.equal((await api('/api/editions/2026-12-04')).status, 200);
});

test('reorder, delete and rotate pages', async () => {
  const up = await upload(tok.ed, '2026-12-05', 3); await app.locals.idle();
  const g = async () => (await api(`/api/admin/editions/${up.body.id}`, { token: tok.ed })).body;
  let ed = await g(); const ids = ed.pages.map(p => p.id);
  assert.equal((await api(`/api/admin/editions/${up.body.id}/pages/reorder`, { token: tok.ed, method: 'POST', json: { order: [ids[2], ids[0]] } })).status, 400);
  await api(`/api/admin/editions/${up.body.id}/pages/reorder`, { token: tok.ed, method: 'POST', json: { order: [ids[2], ids[0], ids[1]] } });
  assert.deepEqual((await g()).pages.map(p => p.id), [ids[2], ids[0], ids[1]]);
  await api(`/api/admin/editions/${up.body.id}/pages/${ids[0]}/rotate`, { token: tok.ed, method: 'POST' });
  assert.equal((await g()).pages[1].rotation, 90);
  await api(`/api/admin/editions/${up.body.id}/pages/${ids[2]}`, { token: tok.ed, method: 'DELETE' });
  ed = await g(); assert.deepEqual([ed.pages.length, ed.page_count, ed.pages[0].n], [2, 2, 1]);
});

test('corrupt PDF ends as failed with an error message', async () => {
  const up = await upload(tok.ed, '2026-12-06', 1, Buffer.from('%PDF-1.4 garbage')); await app.locals.idle();
  const ed = (await api(`/api/admin/editions/${up.body.id}`, { token: tok.ed })).body;
  assert.equal(ed.status, 'failed'); assert.ok(ed.error);
  assert.equal((await api(`/api/admin/editions/${up.body.id}/status`, { token: tok.ed, method: 'POST', json: { status: 'published' } })).status, 409);
});
