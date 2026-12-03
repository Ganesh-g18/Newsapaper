// node build-public.mjs  ->  ../dist/epaper-public.html  (one file: CSS + JS + demo data inlined)
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
const r = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = s => s.split('\n').filter(l => !/^import .* from '.*';/.test(l) && !/\/\/ @admin\s*$/.test(l)).join('\n').replace(/^export (async function|function|const|let)/gm, '$1');
const js = ['web/js/strings.js', 'web/js/lib.js', 'web/js/public.js', 'build/mock.js', 'web/js/app.js'].map(f => `/* ${f} */\n` + strip(r(f))).join('\n');
const fixed = js;
const css = r('web/css/app.css') + '\n' + r('web/css/ui.css');
const html = r('web/index.html')
  .replace('<!--OG-->', '').replace(/<link rel="manifest".*?<link rel="apple-touch-icon"[^>]*>/s, '')
  .replace(/<link rel="stylesheet" href="\/css\/app.css"><link rel="stylesheet" href="\/css\/ui.css">/, () => `<style>${css}</style>`)
  .replace('<script type="module" src="/js/app.js"></script>', () => `<script>${r('../prototypes/shared/data.js')}</script>\n<script type="module">${fixed}</script>`);
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/epaper-public.html', import.meta.url), html);
console.log('wrote dist/epaper-public.html', (html.length / 1024).toFixed(0) + ' KB');
// GitHub Pages: docs/site.html (public demo) + docs/prototypes (design directions). docs/index.html is the hand-written landing page.
mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
writeFileSync(new URL('../docs/site.html', import.meta.url), html);
cpSync(new URL('../prototypes/', import.meta.url), new URL('../docs/prototypes/', import.meta.url), { recursive: true });
writeFileSync(new URL('../docs/.nojekyll', import.meta.url), '');
console.log('wrote docs/ for GitHub Pages');
// Also publish from the repo root, for GitHub Pages set to 'main / (root)'.
writeFileSync(new URL('../site.html', import.meta.url), html);
writeFileSync(new URL('../index.html', import.meta.url), readFileSync(new URL('../docs/index.html', import.meta.url)));
writeFileSync(new URL('../.nojekyll', import.meta.url), '');
console.log('wrote root index.html + site.html');
