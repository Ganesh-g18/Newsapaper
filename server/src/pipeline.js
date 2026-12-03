import { createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';
import { cfg } from './config.js';

// Rasterise every PDF page -> WebP page image + WebP thumbnail + embedded text (for search).
// Calls onPage(n, total) after each page so the caller can report progress.
export async function splitPdf(pdf, { dpi = cfg.dpi, onPage = () => {} } = {}) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(pdf), useSystemFonts: true, verbosity: 0 }), doc = await task.promise;
  const out = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n), vp = page.getViewport({ scale: dpi / 72 });
      const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height)), ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const png = canvas.toBuffer('image/png');
      const text = (await page.getTextContent()).items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
      out.push({
        n, ocr: text,
        image: await sharp(png).webp({ quality: 82 }).toBuffer(),
        thumb: await sharp(png).resize({ width: 320 }).webp({ quality: 70 }).toBuffer()
      });
      page.cleanup(); onPage(n, doc.numPages);
    }
  } finally { await task.destroy(); }
  return out;
}
