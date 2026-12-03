import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { splitPdf } from '../src/pipeline.js';
import { makePdf } from './helpers.js';

for (const n of [1, 8, 24]) {
  test(`splits a ${n}-page PDF into page + thumb WebP with text`, async () => {
    const seen = [];
    const pages = await splitPdf(await makePdf(n), { dpi: 72, onPage: (i, t) => seen.push([i, t]) });
    assert.equal(pages.length, n);
    assert.deepEqual(seen.at(-1), [n, n]);
    const m = await sharp(pages[0].image).metadata(), t = await sharp(pages[0].thumb).metadata();
    assert.equal(m.format, 'webp'); assert.ok(Math.abs(m.width - 595) <= 1 && Math.abs(m.height - 842) <= 1);
    assert.equal(t.width, 320);
    assert.match(pages[n - 1].ocr, new RegExp(`page ${n} headline`));
  });
}
test('rejects a corrupt PDF', async () => { await assert.rejects(splitPdf(Buffer.from('not a pdf'))); });
