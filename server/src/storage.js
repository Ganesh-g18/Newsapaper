import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cfg } from './config.js';

// Local-disk storage. shortcut: swap these 3 functions for an S3-compatible client when deploying.
export const makeStorage = (root = cfg.dataDir) => {
  const abs = key => { const p = resolve(root, 'files', key); if (!p.startsWith(resolve(root, 'files') + sep)) throw new Error('bad key'); return p; };
  return {
    async put(key, buf) { await mkdir(dirname(abs(key)), { recursive: true }); await writeFile(abs(key), buf); return key; },
    get: key => readFile(abs(key)),
    path: abs
  };
};
const mac = (s, key, exp) => createHmac('sha256', s).update(`${key}.${exp}`).digest('hex');
export const sign = (key, ttl = cfg.signedUrlTtl, secret = cfg.jwtSecret) => { const exp = Math.floor(Date.now() / 1e3) + ttl; return `exp=${exp}&sig=${mac(secret, key, exp)}`; };
export const verify = (key, exp, sig, secret = cfg.jwtSecret) => {
  if (!(+exp > Date.now() / 1e3) || typeof sig !== 'string') return false;
  const a = Buffer.from(mac(secret, key, +exp)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
};
