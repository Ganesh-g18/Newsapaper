import { $, state, api, go, clearTimers, mode, cur } from './lib.js';
import { home, viewer, archives, staticPage, destroyViewer, shell } from './public.js';
import { dashboard, review, content, users } from './admin.js'; // @admin

const D = '(\\d{4}-\\d{2}-\\d{2})';
const routes = [
  [/^\/$/, () => home()], [new RegExp(`^/edition/${D}/?$`), d => home(d)], [new RegExp(`^/edition/${D}/page/(\\d+)/?$`), viewer],
  [/^\/archives\/?$/, archives], [/^\/page\/(\w+)\/?$/, staticPage]
];
const adminRoutes = [[/^\/admin\/?$/, dashboard], [/^\/admin\/editions\/(\d+)$/, id => review(id)], [/^\/admin\/content$/, content], [/^\/admin\/users$/, users]]; // @admin
routes.push(...adminRoutes); // @admin
async function render() {
  destroyViewer(); clearTimers(); document.documentElement.lang = state.lang;
  const p = cur(), sk = setTimeout(() => { $('#app').innerHTML = `<div class="skel-wrap"><div class="skel" style="height:56px"></div><div class="skel" style="height:300px;margin:16px 0"></div><div class="skel-grid">${'<div class="skel"></div>'.repeat(6)}</div></div>`; }, 200);
  try {
    for (const [re, fn] of routes) { const m = p.match(re); if (m) { await fn(...m.slice(1)); if (!/\/page\/\d+/.test(p)) scrollTo(0, 0); return; } }
    $('#app').innerHTML = shell(`<div class="empty"><h2>404</h2><a class="btn" href="/">←</a></div>`);
  } catch (e) { $('#app').innerHTML = shell(`<div class="empty"><p>${String(e.message).replace(/[<&]/g, '')}</p></div>`); } finally { clearTimeout(sk); }
}
addEventListener('app:render', render);
addEventListener('popstate', render);
addEventListener('hashchange', () => mode.hash && render());
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/"]'), l = e.target.closest('[data-act=lang]'), th = e.target.closest('[data-act=theme]');
  if (a && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && !a.hasAttribute('download')) { e.preventDefault(); go(a.getAttribute('href')); }
  if (l) { state.lang = state.lang === 'te' ? 'en' : 'te'; localStorage.lang = state.lang; render(); }
  if (th) { const v = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = localStorage.theme = v; }
});
if (typeof maybeDemo === 'function') mode.hash = await maybeDemo(); // standalone build only: demo data when no API is reachable
state.settings = await api('/api/settings').catch(() => ({}));
if (!localStorage.lang && state.settings.default_lang) state.lang = state.settings.default_lang;
render();
