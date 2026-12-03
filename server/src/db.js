import { readFileSync, readdirSync } from 'node:fs';
import { cfg } from './config.js';

// One interface for both engines: query(sql, params) -> rows. Same Postgres SQL either way.
export async function openDb(url = cfg.databaseUrl, dir = cfg.dataDir) {
  let q, close;
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url });
    q = async (s, p) => (await pool.query(s, p)).rows; close = () => pool.end();
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite(dir === ':memory:' ? undefined : `${dir}/pgdata`);
    q = async (s, p) => (await db.query(s, p)).rows; close = () => db.close();
  }
  const mdir = new URL('../migrations/', import.meta.url);
  for (const f of readdirSync(mdir).sort()) {
    // multi-statement migrations: split on ';' at line end (our files have no procedural bodies)
    for (const stmt of readFileSync(new URL(f, mdir), 'utf8').split(/;\s*\n/).map(s => s.trim()).filter(Boolean)) await q(stmt);
  }
  return { q, close };
}
