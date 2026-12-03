import bcrypt from 'bcryptjs';
import { mkdirSync } from 'node:fs';
import { cfg } from './config.js';
import { openDb } from './db.js';
import { makeStorage } from './storage.js';
import { createApp } from './app.js';

if (process.env.NODE_ENV === 'production' && cfg.jwtSecret === 'dev-only-change-me') throw new Error('Set JWT_SECRET');
mkdirSync(cfg.dataDir, { recursive: true });
const db = await openDb();
if (!(await db.q('SELECT 1 FROM users LIMIT 1')).length && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)
  await db.q(`INSERT INTO users(email,password_hash,role) VALUES($1,$2,'super_admin')`, [process.env.ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(process.env.ADMIN_PASSWORD, 10)]);
createApp({ db, storage: makeStorage() }).listen(cfg.port, () => console.log(`e-paper API on :${cfg.port}`));
