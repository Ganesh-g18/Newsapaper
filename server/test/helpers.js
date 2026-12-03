import { PDFDocument, StandardFonts } from 'pdf-lib';
export async function makePdf(pages) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.HelveticaBold);
  for (let i = 1; i <= pages; i++) { const p = d.addPage([595, 842]); p.drawText(`Daily page ${i} headline`, { x: 40, y: 780, size: 28, font: f }); }
  return Buffer.from(await d.save());
}
