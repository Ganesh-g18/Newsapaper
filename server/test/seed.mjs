// dev helper: node test/seed.mjs -> writes sample PDFs to ./data/samples
import { writeFileSync, mkdirSync } from 'node:fs';
import { makePdf } from './helpers.js';
mkdirSync('data/samples', { recursive: true });
for (const n of [1, 8, 12, 24]) writeFileSync(`data/samples/sample-${n}.pdf`, await makePdf(n));
