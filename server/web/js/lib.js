// Shared helpers: i18n, API client, icons, modal/toast, dates, state.
import { STR } from './strings.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const state = { lang: localStorage.lang || 'te', settings: {} };
if (localStorage.theme) document.documentElement.dataset.theme = localStorage.theme;
export const t = k => STR[state.lang][k] ?? STR.en[k] ?? k;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const site = () => state.settings[`site_name_${state.lang}`] || t('site');
const MON = { te: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const DAY = { te: ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
export const months = () => MON[state.lang];
export const weekdays = () => ({ te: ['ఆ', 'సో', 'మం', 'బు', 'గు', 'శు', 'శ'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] })[state.lang];
export const fmt = (d, long) => { const x = new Date(d + 'T00:00:00'); return `${x.getDate()} ${MON[state.lang][x.getMonth()]} ${x.getFullYear()}` + (long ? `, ${DAY[state.lang][x.getDay()]}` : ''); };
export const dayName = d => DAY[state.lang][new Date(d + 'T00:00:00').getDay()];
export const title = (d, n) => `${t('daily')} – ${fmt(d)} – ${t('page')} ${n}`;
export const isoOf = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
export const today = () => isoOf(new Date());
export const lastDays = n => [...Array(n)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - i); return isoOf(x); });

const P = {
    prev: 'm15 18-6-6 6-6', next: 'm9 18 6-6-6-6', zin: 'M11 8v6M8 11h6M21 21l-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', zout: 'M8 11h6M21 21l-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
    fitw: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4', fits: 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3',
    clip: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
    dl: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', pdf: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
    share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13', print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
    search: 'm21 21-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', cal: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z', globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z',
    home: 'm3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10', arch: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4', x: 'M18 6 6 18M6 6l12 12',
    rot: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5', trash: 'M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2',
    up: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12', check: 'M20 6 9 17l-5-5', swap: 'M16 3l4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z', bar: 'M18 20V10M12 20V4M6 20v-6', users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    log: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    menu: 'M3 6h18M3 12h18M3 18h18', book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5zM4 19.5V22h16'
};
export const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

export const me = () => JSON.parse(sessionStorage.me || 'null');
export async function api(path, { method = 'GET', json, form } = {}) {
  const h = {}; if (json) h['content-type'] = 'application/json';
  if (me()) h.authorization = 'Bearer ' + me().token;
  const r = await fetch(path, { method, headers: h, body: json ? JSON.stringify(json) : form });
  const b = r.status === 204 ? null : await r.json().catch(() => null);
  if (r.status === 401 && me()) { sessionStorage.removeItem('me'); go('/admin', true); }
  if (!r.ok) throw Object.assign(new Error(b?.error || r.statusText), { status: r.status });
  return b;
}
// Routing: normal history paths when served by the API; '#/path' hashes for the standalone file / static hosting.
export const mode = { hash: false };
export const cur = () => mode.hash ? (location.hash.slice(1) || '/') : location.pathname;
export const setUrl = path => history.replaceState(null, '', mode.hash ? '#' + path : path);
export const mediaUrl = (id, p, k) => window.EPAPER_MEDIA ? window.EPAPER_MEDIA(id, p, k) : `/media/${id}/${p}/${k}`;
export const go = (path, replace) => {
  if (mode.hash) { replace ? location.replace('#' + path) : (location.hash = path); return; } // hashchange triggers render
  history[replace ? 'replaceState' : 'pushState'](null, '', path); dispatchEvent(new Event('app:render'));
};
export const track = (type, date, page) => fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, date, page }), keepalive: true }).catch(() => {});

export const toast = m => {
  let e = $('#toast');
  if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); }
  e.textContent = m; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600);
};
export const modal = html => {
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="modal-b"><button class="modal-x" aria-label="${t('close')}">${ic('x')}</button>${html}</div>`;
  const close = () => { m.remove(); document.removeEventListener('keydown', esck); };
  const esck = e => e.key === 'Escape' && close();
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('.modal-x')) close(); });
  document.addEventListener('keydown', esck); document.body.append(m); $('.modal-x', m).focus();
  m.close = close; return m;
};
export const save = (canvas, name) => canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); });
export const setMeta = (ttl, img) => {
  document.title = `${ttl} | ${site()}`;
  for (const [p, v] of [['og:title', ttl], ['og:image', img ? new URL(img, location.href).href : ''], ['og:url', location.href]]) {
    let m = $(`meta[property="${p}"]`); if (!m) { m = document.createElement('meta'); m.setAttribute('property', p); document.head.append(m); } m.content = v;
  }
};
export const timers = new Set();
export const poll = (fn, ms) => { const id = setInterval(fn, ms); timers.add(id); return id; };
export const clearTimers = () => { timers.forEach(clearInterval); timers.clear(); };

// calendar: only days with a published edition are enabled
const cache = {};
export const bust = () => Object.keys(cache).forEach(k => delete cache[k]);
export const monthEditions = ym => cache[ym] ??= api('/api/editions?month=' + ym).then(l => l.filter(e => e.name === 'Main'));
export function mountCal(el, { selected, onPick }) {
  let [y, m] = (selected || today()).split('-').map(Number); m--;
  const draw = async () => {
    const ym = `${y}-${String(m + 1).padStart(2, '0')}`, has = new Set((await monthEditions(ym)).map(e => e.date));
    const first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
    el.innerHTML = `<div class="cal"><div class="cal-h"><button data-m="-1" aria-label="${t('prev')}">${ic('prev', 18)}</button><strong>${MON[state.lang][m]} ${y}</strong><button data-m="1" aria-label="${t('next')}">${ic('next', 18)}</button></div>
      <div class="cal-g">${weekdays().map(w => `<span class="cal-w">${w}</span>`).join('')}${'<span></span>'.repeat(first)}${[...Array(dim)].map((_, i) => {
      const d = `${ym}-${String(i + 1).padStart(2, '0')}`, h = has.has(d);
      return `<button class="cal-d${h ? ' has' : ''}${d === selected ? ' on' : ''}${d === today() ? ' now' : ''}" data-d="${d}"${h ? '' : ` disabled title="${t('noEd')}"`}>${i + 1}</button>`;
    }).join('')}</div></div>`;
  };
  el.onclick = e => {
    const mb = e.target.closest('[data-m]'), db = e.target.closest('[data-d]');
    if (mb) { m += +mb.dataset.m; if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; } draw(); } else if (db) onPick(db.dataset.d);
  };
  return draw();
}
