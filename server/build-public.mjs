// node build-public.mjs  ->  ../dist/epaper-public.html  (one file: CSS + JS + demo data inlined)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
