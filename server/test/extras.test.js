import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../src/db.js';
import { makeStorage } from '../src/storage.js';
import { createApp } from '../src/app.js';
import { makePdf } from './helpers.js';

let srv, base, db, dir, app, ed, rev;
const api = async (path, { token, method = 'GET', json, form } = {}) => {
  const r = await fetch(base + path, { method, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(json && { 'content-type': 'application/json' }) }, body: json ? JSON.stringify(json) : form });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, ct, body: ct.includes('json') ? await r.json() : ct.includes('html') ? await r.text() : Buffer.from(await r.arrayBuffer()) };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'ep2-')); db = await openDb('', ':memory:');
  for (const [e, r] of [['ed@x.com', 'editor'], ['rev@x.com', 'reviewer']]) await db.q('INSERT INTO users(email,password_hash,role) VALUES($1,$2,$3)', [e, await bcrypt.hash('password123', 4), r]);
  app = createApp({ db, storage: makeStorage(dir), limits: { contact: 2, login: 100 }, webDir: join(import.meta.dirname, '../web') });
  srv = app.listen(0); base = `http://127.0.0.1:${srv.address().port}`;
  const login = async e => (await api('/api/auth/login', { method: 'POST', json: { email: e, password: 'password123' } })).body.token;
  ed = await login('ed@x.com'); rev = await login('rev@x.com');
});
after(async () => { srv.close(); await db.close(); rmSync(dir, { recursive: true, force: true }); });

test('contact: validates, honeypot is silently dropped, rate limited', async () => {
  const post = json => api('/api/contact', { method: 'POST', json });
  assert.equal((await post({ name: 'A', email: 'bad', message: 'x' })).status, 400);
  assert.equal((await post({ name: 'A', email: 'a@b.co', message: 'hi', website: 'spam.com' })).status, 201);
  assert.equal((await api('/api/admin/messages', { token: ed })).body.length, 0); // honeypot not stored
  assert.equal((await post({ name: 'A', email: 'a@b.co', message: 'hi' })).status, 429); // 3rd call > limit 2
});

test('settings are super-admin only; static pages are editor-writable', async () => {
  assert.equal((await api('/api/admin/settings', { token: ed, method: 'PUT', json: { footer_text: 'x' } })).status, 403);
  assert.equal((await api('/api/admin/pages/about', { token: rev, method: 'PUT', json: { body_en: 'x' } })).status, 403);
  assert.equal((await api('/api/admin/pages/about', { token: ed, method: 'PUT', json: { title_en: 'About', body_en: 'Hello' } })).status, 200);
  assert.equal((await api('/api/pages/about')).body.body_en, 'Hello');
});

test('pdf, tracking, stats, replace page, OG tags only for visible editions', async () => {
  const form = new FormData(); form.set('date', '2026-12-03'); form.set('pdf', new Blob([await makePdf(2)], { type: 'application/pdf' }), 'a.pdf');
  const id = (await api('/api/admin/editions', { token: ed, method: 'POST', form })).body.id; await app.locals.idle();
  assert.equal((await api(`/media/${id}/pdf`)).status, 404);
  assert.equal(!(await api('/edition/2026-12-03/page/1')).body.includes('og:image'), true);
  await api(`/api/admin/editions/${id}/status`, { token: rev, method: 'POST', json: { status: 'published' } });
  const pdf = await api(`/media/${id}/pdf`); assert.equal(pdf.status, 200); assert.equal(pdf.ct, 'application/pdf');
  const html = (await api('/edition/2026-12-03/page/2')).body; assert.match(html, new RegExp(`og:image" content="http://127.0.0.1:[0-9]+/media/${id}/2/image`)); assert.match(html, /పేజీ 2/);
  for (const [type, page] of [['view', 1], ['view', 1], ['download', 1], ['clip', 2], ['bogus', 1]]) await api('/api/track', { method: 'POST', json: { type, date: '2026-12-03', page } });
  await api('/api/track', { method: 'POST', json: { type: 'view', date: '2030-01-01', page: 1 } }); // unknown edition ignored
  const st = (await api('/api/admin/stats', { token: rev })).body; assert.deepEqual([st.views, st.downloads, st.clips, st.top[0].page], [2, 1, 1, 1]);
  const png = await sharp({ create: { width: 50, height: 70, channels: 3, background: '#f00' } }).png().toBuffer(), f2 = new FormData(); f2.set('image', new Blob([png]), 'r.png');
  const pid = (await api(`/api/admin/editions/${id}`, { token: ed })).body.pages[0].id;
  assert.equal((await api(`/api/admin/editions/${id}/pages/${pid}/replace`, { token: ed, method: 'POST', form: f2 })).status, 200);
  assert.equal((await sharp((await api(`/media/${id}/1/image`)).body).metadata()).width, 50);
  const bad = new FormData(); bad.set('image', new Blob(['nope']), 'r.png');
  assert.equal((await api(`/api/admin/editions/${id}/pages/${pid}/replace`, { token: ed, method: 'POST', form: bad })).status, 400);
});
