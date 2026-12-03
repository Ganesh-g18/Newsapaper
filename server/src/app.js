import express from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { cfg } from './config.js';
import { sign, verify } from './storage.js';
import { splitPdf } from './pipeline.js';

const VISIBLE = `(e.status='published' OR (e.status='scheduled' AND e.publish_at<=now()))`;
const WRITE = ['super_admin', 'editor'], APPROVE = ['super_admin', 'editor', 'reviewer'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);

const TE_MON = ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SETTING_KEYS = ['site_name_te', 'site_name_en', 'footer_text', 'whatsapp', 'facebook', 'x', 'analytics_id', 'powered_by', 'default_lang'];

export function createApp({ db, storage, secret = cfg.jwtSecret, limits = {}, webDir = fileURLToPath(new URL('../web/', import.meta.url)) }) {
  const { q } = db, app = express();
  app.use(express.json({ limit: '100kb' }));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: cfg.maxPdfMb * 2 ** 20 } }); // shortcut: memory + single request; resumable (tus) later

  // serial in-process job queue. shortcut: swap for BullMQ/Redis when running >1 server.
  let chain = Promise.resolve();
  app.locals.idle = () => chain;
  const enqueue = id => { chain = chain.then(() => processEdition(id)).catch(() => {}); };

  const audit = (req, action, detail = '') => q('INSERT INTO audit_logs(user_email,action,detail) VALUES($1,$2,$3)', [req.user.email, action, detail]);
  const auth = roles => (req, res, next) => {
    try { req.user = jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''), secret); } catch { return res.status(401).json({ error: 'unauthenticated' }); }
    roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'forbidden' });
  };
  const pageUrls = (id, n, signed) => { const b = `/media/${id}/${n}`, s = k => signed ? `${b}/${k}?${sign(`${id}/${n}/${k}`, cfg.signedUrlTtl, secret)}` : `${b}/${k}`; return { image: s('image'), thumb: s('thumb') }; };

  async function processEdition(id) {
    try {
      await q(`UPDATE editions SET status='processing', progress=0, error=NULL WHERE id=$1`, [id]);
      const [ed] = await q('SELECT pdf_key FROM editions WHERE id=$1', [id]);
      const pages = await splitPdf(await storage.get(ed.pdf_key), { onPage: (n, t) => q('UPDATE editions SET progress=$2 WHERE id=$1', [id, Math.round(n * 100 / t)]) });
      await q('DELETE FROM pages WHERE edition_id=$1', [id]);
      for (const p of pages) {
        const ik = `editions/${id}/p${p.n}.webp`, tk = `editions/${id}/t${p.n}.webp`;
        await storage.put(ik, p.image); await storage.put(tk, p.thumb);
        await q('INSERT INTO pages(edition_id,page_no,image_key,thumb_key,ocr_text) VALUES($1,$2,$3,$4,$5)', [id, p.n, ik, tk, p.ocr]);
      }
      await q(`UPDATE editions SET status='ready', page_count=$2, progress=100 WHERE id=$1`, [id, pages.length]);
    } catch (e) { await q(`UPDATE editions SET status='failed', error=$2 WHERE id=$1`, [id, String(e.message).slice(0, 500)]); }
  }

  // ---- auth ----
  app.post('/api/auth/login', rateLimit({ windowMs: 15 * 60e3, limit: limits.login ?? 10, standardHeaders: true }), wrap(async (req, res) => {
    const { email, password } = req.body || {};
    const [u] = typeof email === 'string' && typeof password === 'string' ? await q('SELECT * FROM users WHERE email=$1', [email.toLowerCase()]) : [];
    if (!u || !(await bcrypt.compare(password, u.password_hash))) return res.status(401).json({ error: 'invalid credentials' });
    res.json({ token: jwt.sign({ id: u.id, email: u.email, role: u.role }, secret, { expiresIn: '8h' }), role: u.role });
  }));
  app.post('/api/admin/users', auth(['super_admin']), wrap(async (req, res) => {
    const { email, password, role } = req.body || {};
    if (!/^\S+@\S+$/.test(email || '') || (password || '').length < 10 || !['super_admin', 'editor', 'reviewer'].includes(role)) return res.status(400).json({ error: 'email, password (>=10 chars) and valid role required' });
    await q('INSERT INTO users(email,password_hash,role) VALUES($1,$2,$3)', [email.toLowerCase(), await bcrypt.hash(password, 10), role]);
    await audit(req, 'user.create', `${email} (${role})`); res.status(201).json({ ok: true });
  }));

  // ---- admin: editions ----
  app.post('/api/admin/editions', auth(WRITE), rateLimit({ windowMs: 3600e3, limit: limits.upload ?? 30 }), upload.single('pdf'), wrap(async (req, res) => {
    const f = req.file, { date, title = '', name = 'Main' } = req.body;
    if (!DATE.test(date || '') || isNaN(Date.parse(date))) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    if (!f || f.buffer.subarray(0, 5).toString() !== '%PDF-') return res.status(400).json({ error: 'a PDF file is required' });
    if ((await q('SELECT 1 FROM editions WHERE date=$1 AND name=$2', [date, name])).length) return res.status(409).json({ error: 'edition exists for this date and name' });
    const [ed] = await q(`INSERT INTO editions(date,name,title,status) VALUES($1,$2,$3,'uploaded') RETURNING id`, [date, name, String(title).slice(0, 200)]);
    const key = `editions/${ed.id}/original.pdf`; await storage.put(key, f.buffer);
    await q('UPDATE editions SET pdf_key=$2 WHERE id=$1', [ed.id, key]);
    await audit(req, 'edition.upload', `${date} ${name} #${ed.id}`); enqueue(ed.id);
    res.status(202).json({ id: ed.id, status: 'uploaded' });
  }));
  app.get('/api/admin/editions', auth(APPROVE), wrap(async (_req, res) => res.json(await q('SELECT id,date::text AS date,name,title,status,progress,page_count,publish_at FROM editions ORDER BY date DESC, id DESC LIMIT 200'))));
  app.get('/api/admin/editions/:id', auth(APPROVE), wrap(async (req, res) => {
    const [e] = await q('SELECT id,date::text AS date,name,title,status,progress,page_count,publish_at,error FROM editions WHERE id=$1', [+req.params.id]);
    if (!e) return res.status(404).json({ error: 'not found' });
    const pages = await q('SELECT id,page_no,rotation FROM pages WHERE edition_id=$1 ORDER BY page_no', [e.id]);
    res.json({ ...e, pages: pages.map(p => ({ id: p.id, n: p.page_no, rotation: p.rotation, ...pageUrls(e.id, p.page_no, true) })) });
  }));
  app.patch('/api/admin/editions/:id', auth(WRITE), wrap(async (req, res) => {
    const { title, name, date } = req.body || {};
    if (date !== undefined && (!DATE.test(date) || isNaN(Date.parse(date)))) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    try { await q('UPDATE editions SET title=COALESCE($2,title), name=COALESCE($3,name), date=COALESCE($4::date,date) WHERE id=$1', [+req.params.id, title ?? null, name ?? null, date ?? null]); }
    catch { return res.status(409).json({ error: 'edition exists for this date and name' }); }
    await audit(req, 'edition.update', `#${req.params.id}`); res.json({ ok: true });
  }));
  app.post('/api/admin/editions/:id/status', auth(APPROVE), wrap(async (req, res) => {
    const id = +req.params.id, { status, publish_at } = req.body || {};
    const [e] = await q('SELECT status FROM editions WHERE id=$1', [id]);
    if (!e) return res.status(404).json({ error: 'not found' });
    if (!['published', 'scheduled', 'ready', 'draft'].includes(status)) return res.status(400).json({ error: 'bad status' });
    if (['uploaded', 'processing', 'failed'].includes(e.status)) return res.status(409).json({ error: `edition is ${e.status}` });
    if (status === 'scheduled' && !(Date.parse(publish_at) > Date.now())) return res.status(400).json({ error: 'publish_at must be in the future' });
    await q(`UPDATE editions SET status=$2, publish_at=$3, published_at=CASE WHEN $2='published' THEN now() ELSE published_at END WHERE id=$1`, [id, status, status === 'scheduled' ? publish_at : null]);
    await audit(req, { published: 'edition.publish', scheduled: 'edition.schedule', ready: 'edition.unpublish', draft: 'edition.draft' }[status], `#${id}`);
    res.json({ ok: true });
  }));
  app.delete('/api/admin/editions/:id', auth(WRITE), wrap(async (req, res) => {
    await q('DELETE FROM editions WHERE id=$1', [+req.params.id]); await audit(req, 'edition.delete', `#${req.params.id}`); res.json({ ok: true });
  }));
  const renumber = async eid => { const ps = await q('SELECT id FROM pages WHERE edition_id=$1 ORDER BY page_no', [eid]); for (const [i, p] of ps.entries()) await q('UPDATE pages SET page_no=$2 WHERE id=$1', [p.id, i + 1]); await q('UPDATE editions SET page_count=$2 WHERE id=$1', [eid, ps.length]); };
  app.post('/api/admin/editions/:id/pages/reorder', auth(WRITE), wrap(async (req, res) => {
    const eid = +req.params.id, order = req.body?.order, cur = (await q('SELECT id FROM pages WHERE edition_id=$1', [eid])).map(p => p.id);
    if (!Array.isArray(order) || order.length !== cur.length || new Set(order).size !== cur.length || !order.every(i => cur.includes(i))) return res.status(400).json({ error: 'order must list every page id exactly once' });
    for (const [i, id] of order.entries()) await q('UPDATE pages SET page_no=$2 WHERE id=$1', [id, i + 1]);
    await audit(req, 'pages.reorder', `#${eid}`); res.json({ ok: true });
  }));
  app.delete('/api/admin/editions/:id/pages/:pid', auth(WRITE), wrap(async (req, res) => {
    await q('DELETE FROM pages WHERE id=$1 AND edition_id=$2', [+req.params.pid, +req.params.id]); await renumber(+req.params.id);
    await audit(req, 'page.delete', `#${req.params.id}/${req.params.pid}`); res.json({ ok: true });
  }));
  app.post('/api/admin/editions/:id/pages/:pid/rotate', auth(WRITE), wrap(async (req, res) => {
    const [p] = await q('SELECT * FROM pages WHERE id=$1 AND edition_id=$2', [+req.params.pid, +req.params.id]);
    if (!p) return res.status(404).json({ error: 'not found' });
    for (const k of [p.image_key, p.thumb_key]) await storage.put(k, await sharp(await storage.get(k)).rotate(90).webp({ quality: 82 }).toBuffer());
    await q('UPDATE pages SET rotation=(rotation+90)%360 WHERE id=$1', [p.id]); await audit(req, 'page.rotate', `#${p.id}`); res.json({ ok: true });
  }));
  app.get('/api/admin/audit', auth(['super_admin']), wrap(async (_req, res) => res.json(await q('SELECT user_email,action,detail,at FROM audit_logs ORDER BY id DESC LIMIT 200'))));

  // ---- public: published (or schedule-due) editions only; everything else is a 404 ----
  app.get('/api/editions', wrap(async (req, res) => {
    const m = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : null;
    res.json(await q(`SELECT e.id,e.date::text AS date,e.name,e.title,e.page_count FROM editions e WHERE ${VISIBLE} AND ($1::text IS NULL OR to_char(e.date,'YYYY-MM')=$1) ORDER BY e.date DESC LIMIT 200`, [m]));
  }));
  app.get('/api/editions/:date', wrap(async (req, res) => {
    const [e] = DATE.test(req.params.date) ? await q(`SELECT e.id,e.date::text AS date,e.name,e.title FROM editions e WHERE ${VISIBLE} AND e.date=$1 AND e.name=$2`, [req.params.date, req.query.name || 'Main']) : [];
    if (!e) return res.status(404).json({ error: 'not found' });
    const pages = await q('SELECT page_no FROM pages WHERE edition_id=$1 ORDER BY page_no', [e.id]);
    res.json({ id: e.id, date: e.date, name: e.name, title: e.title, pages: pages.map(p => ({ n: p.page_no, ...pageUrls(e.id, p.page_no, false) })) });
  }));
  app.get('/api/search', wrap(async (req, res) => {
    const s = String(req.query.q || '').trim();
    if (s.length < 2) return res.json([]);
    res.json(await q(`SELECT e.id,e.date::text AS date,p.page_no AS page FROM pages p JOIN editions e ON e.id=p.edition_id WHERE ${VISIBLE} AND p.ocr_text ILIKE $1 ORDER BY e.date DESC, p.page_no LIMIT 50`, ['%' + s.replace(/[%_\\]/g, '\\$&') + '%']));
  }));
  app.get('/api/pages/:slug', wrap(async (req, res) => { const [p] = await q('SELECT * FROM static_pages WHERE slug=$1', [req.params.slug]); p ? res.json(p) : res.status(404).json({ error: 'not found' }); }));
  app.put('/api/admin/pages/:slug', auth(WRITE), wrap(async (req, res) => {
    const b = req.body || {}, v = ['title_te', 'title_en', 'body_te', 'body_en'].map(k => String(b[k] ?? ''));
    await q(`INSERT INTO static_pages(slug,title_te,title_en,body_te,body_en) VALUES($1,$2,$3,$4,$5) ON CONFLICT(slug) DO UPDATE SET title_te=$2,title_en=$3,body_te=$4,body_en=$5`, [req.params.slug, ...v]);
    await audit(req, 'static.update', req.params.slug); res.json({ ok: true });
  }));

  // media: visible editions are public; anything else needs a valid, unexpired signature
  app.get('/media/:id/:n/:kind', wrap(async (req, res) => {
    const { id, n, kind } = req.params;
    if (!['image', 'thumb'].includes(kind)) return res.sendStatus(404);
    const [p] = await q(`SELECT p.image_key,p.thumb_key,(${VISIBLE}) AS visible FROM pages p JOIN editions e ON e.id=p.edition_id WHERE e.id=$1 AND p.page_no=$2`, [+id, +n]);
    if (!p || !(p.visible || verify(`${+id}/${+n}/${kind}`, req.query.exp, req.query.sig, secret))) return res.sendStatus(404);
    res.set('Content-Type', 'image/webp').set('Cache-Control', p.visible ? 'public, max-age=86400' : 'private, no-store').send(await storage.get(kind === 'image' ? p.image_key : p.thumb_key));
  }));


  // ---- replace a page, users, settings, contact, tracking, stats ----
  const imgUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 2 ** 20 } });
  app.post('/api/admin/editions/:id/pages/:pid/replace', auth(WRITE), imgUpload.single('image'), wrap(async (req, res) => {
    const [p] = await q('SELECT * FROM pages WHERE id=$1 AND edition_id=$2', [+req.params.pid, +req.params.id]);
    if (!p) return res.status(404).json({ error: 'not found' });
    let img, th;
    try { img = await sharp(req.file?.buffer).rotate().webp({ quality: 82 }).toBuffer(); th = await sharp(img).resize({ width: 320 }).webp({ quality: 70 }).toBuffer(); } catch { return res.status(400).json({ error: 'an image file is required' }); }
    await storage.put(p.image_key, img); await storage.put(p.thumb_key, th);
    await q('UPDATE pages SET rotation=0 WHERE id=$1', [p.id]); await audit(req, 'page.replace', `#${p.id}`); res.json({ ok: true });
  }));
  app.get('/api/admin/users', auth(['super_admin']), wrap(async (_r, res) => res.json(await q('SELECT id,email,role,created_at FROM users ORDER BY id'))));
  app.get('/api/settings', wrap(async (_r, res) => res.json(Object.fromEntries((await q('SELECT key,value FROM settings')).map(r => [r.key, r.value])))));
  app.put('/api/admin/settings', auth(['super_admin']), wrap(async (req, res) => {
    for (const k of SETTING_KEYS) if (typeof req.body?.[k] === 'string') await q('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=$2', [k, req.body[k].slice(0, 500)]);
    await audit(req, 'settings.update'); res.json({ ok: true });
  }));
  app.post('/api/contact', rateLimit({ windowMs: 3600e3, limit: limits.contact ?? 5 }), wrap(async (req, res) => {
    const b = req.body || {};
    if (b.website) return res.status(201).json({ ok: true }); // honeypot: bots fill the hidden field; pretend success
    const ok = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
    if (!ok(b.name, 80) || !/^\S+@\S+\.\S+$/.test(b.email || '') || (b.email || '').length > 120 || !ok(b.message, 1000)) return res.status(400).json({ error: 'name, valid email and message are required' });
    await q('INSERT INTO messages(name,email,body) VALUES($1,$2,$3)', [b.name.trim(), b.email.trim(), b.message.trim()]); res.status(201).json({ ok: true });
  }));
  app.get('/api/admin/messages', auth(WRITE), wrap(async (_r, res) => res.json(await q('SELECT name,email,body,at FROM messages ORDER BY id DESC LIMIT 100'))));
  app.post('/api/track', rateLimit({ windowMs: 60e3, limit: limits.track ?? 300 }), wrap(async (req, res) => {
    const { type, date, page } = req.body || {};
    const [e] = ['view', 'download', 'clip'].includes(type) && DATE.test(date || '') ? await q(`SELECT e.id FROM editions e WHERE ${VISIBLE} AND e.date=$1 AND e.name='Main'`, [date]) : [];
    if (e) await q('INSERT INTO events(type,edition_id,page_no) VALUES($1,$2,$3)', [type, e.id, Number.isInteger(page) ? page : null]);
    res.sendStatus(204);
  }));
  app.get('/api/admin/stats', auth(APPROVE), wrap(async (_r, res) => {
    const by = Object.fromEntries((await q(`SELECT type,count(*)::int AS c FROM events WHERE at>now()-interval '30 days' GROUP BY type`)).map(r => [r.type, r.c]));
    res.json({ views: by.view || 0, downloads: by.download || 0, clips: by.clip || 0, top: await q(`SELECT page_no AS page,count(*)::int AS views FROM events WHERE type='view' AND at>now()-interval '30 days' AND page_no IS NOT NULL GROUP BY page_no ORDER BY views DESC LIMIT 5`) });
  }));
  app.get('/media/:id/pdf', wrap(async (req, res) => {
    const [e] = await q(`SELECT e.pdf_key,e.date::text AS date FROM editions e WHERE ${VISIBLE} AND e.id=$1`, [+req.params.id]);
    if (!e) return res.sendStatus(404);
    res.set('Content-Type', 'application/pdf').set('Content-Disposition', `attachment; filename="${e.date}.pdf"`).send(await storage.get(e.pdf_key));
  }));

  // ---- web app: static assets + SPA fallback; deep links to visible pages get Open Graph tags ----
  app.use(express.static(webDir, { index: false }));
  app.use(wrap(async (req, res, next) => {
    if (req.method !== 'GET' || /^\/(api|media)\//.test(req.path)) return next();
    let html = await readFile(join(webDir, 'index.html'), 'utf8'), og = '';
    const m = req.path.match(/^\/edition\/(\d{4}-\d{2}-\d{2})(?:\/page\/(\d+))?\/?$/);
    const [e] = m ? await q(`SELECT e.id,e.page_count FROM editions e WHERE ${VISIBLE} AND e.date=$1 AND e.name='Main'`, [m[1]]) : [];
    if (e) {
      const n = Math.min(Math.max(+m[2] || 1, 1), e.page_count || 1), [y, mo, d] = m[1].split('-').map(Number);
      const title = `డైలీ – ${d} ${TE_MON[mo - 1]} ${y} – పేజీ ${n}`, origin = `${req.protocol}://${req.get('host')}`;
      og = `<meta property="og:title" content="${esc(title)}"><meta property="og:type" content="article"><meta property="og:image" content="${origin}/media/${e.id}/${n}/image"><meta property="og:url" content="${origin}${esc(req.path)}"><meta name="twitter:card" content="summary_large_image">`;
      html = html.replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`);
    }
    res.type('html').send(html.replace('<!--OG-->', og));
  }));

  app.use((err, _req, res, _next) => {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `PDF larger than ${cfg.maxPdfMb} MB` });
    console.error(err); res.status(500).json({ error: 'server error' });
  });
  return app;
}
