// Public site (Direction B): home, edition viewer, archives, static pages.
import { $, $$, state, t, esc, site, fmt, dayName, title, ic, api, go, track, toast, modal, save, setMeta, mountCal, monthEditions, months, today, cur, setUrl, mediaUrl } from './lib.js';

export const tools = () => `<button class="ib" data-act="lang" aria-label="Language">${ic('globe')}<span class="hide-m">${t('langBtn')}</span></button><button class="ib" data-act="theme" aria-label="${t('theme')}">${ic('moon')}</button>`;
const nv = (h, k, p) => `<a href="${h}"${p === h ? ' aria-current="page"' : ''}>${t(k)}</a>`;
const tab = (h, i, k, p) => `<a href="${h}"${p === h ? ' aria-current="page"' : ''}>${ic(i, 22)}${t(k)}</a>`;
const app = () => $('#app');

export const shell = (inner, latest) => {
  const p = cur(), s = state.settings, soc = (k, l) => s[k] ? `<a href="${esc(s[k])}" target="_blank" rel="noopener">${l}</a>` : '';
  return `<header class="top"><div class="wrap"><a class="brand" href="/">${esc(site())}</a><nav aria-label="Main">${nv('/', 'home', p)}${nv('/archives', 'archives', p)}${nv('/page/about', 'about', p)}${nv('/page/contact', 'contact', p)}${nv('/page/privacy', 'privacy', p)}</nav>
    <a class="ib" href="/archives" aria-label="${t('search')}">${ic('search')}</a>${tools()}</div></header>
    <main class="wrap">${inner}</main>
    <footer><div class="wrap"><a href="/page/about">${t('about')}</a><a href="/page/contact">${t('contact')}</a><a href="/page/privacy">${t('privacy')}</a><a href="/page/terms">${t('terms')}</a>${window.EPAPER_DEMO ? '' : `<a href="/admin">${t('adminPanel')}</a>`}
    <p>${soc('whatsapp', 'WhatsApp')}${soc('facebook', 'Facebook')}${soc('x', 'X')}</p><p>${esc(s.footer_text || t('rights'))} · ${esc(s.powered_by || t('powered'))}</p></div></footer>
    <nav class="tabs" aria-label="Tabs">${tab('/', 'home', 'home', p)}${tab(latest ? `/edition/${latest}/page/1` : '/', 'book', 'readToday', p)}${tab('/archives', 'arch', 'archives', p)}${tab('/archives', 'search', 'search', 'x')}${tab('/page/about', 'menu', 'about', p)}</nav>`;
};
const latestList = async () => (await api('/api/editions')).filter(e => e.name === 'Main');

export async function home(date) {
  const list = await latestList();
  if (!list.length) { app().innerHTML = shell(`<div class="empty"><h2>${esc(site())}</h2><p>${t('noEditions')}</p></div>`); return; }
  date ||= list[0].date;
  const ed = await api('/api/editions/' + date).catch(() => null);
  if (!ed) { app().innerHTML = shell(`<div class="empty"><p>${t('noEd')}</p><a class="btn" href="/">${t('home')}</a></div>`, list[0].date); return; }
  const n = ed.pages.length, isLatest = date === list[0].date;
  app().innerHTML = shell(`<section class="hero"><div><span class="pill">${isLatest ? t('today') : t('daily')}</span><h2>${fmt(date, true)}</h2><p class="muted">${esc(ed.title)} · ${n} ${t('pages')}</p>
    <p><a class="btn btn-primary" href="/edition/${date}/page/1">${t('readToday')} ${ic('next', 18)}</a> <button class="btn" id="dp">${ic('cal', 18)} ${t('pickDate')}</button></p><div class="pop" id="pop" hidden></div></div>
    <a href="/edition/${date}/page/1"><img src="${ed.pages[0].image}" alt="${esc(title(date, 1))}"></a></section>
    <div class="sec"><h2>${t('allPages')}</h2><a href="/archives">${t('archives')} →</a></div>
    <div class="grid">${ed.pages.map(p => `<a href="/edition/${date}/page/${p.n}"><img loading="lazy" src="${p.thumb}" alt="${esc(title(date, p.n))}"><span>${t('page')} ${p.n}</span></a>`).join('')}</div>
    <div class="sec"><h2>${t('latest')}</h2></div><div class="dstrip">${list.slice(0, 14).map(e => `<a class="dchip${e.date === date ? ' on' : ''}" href="/edition/${e.date}"><small>${dayName(e.date).slice(0, 3)}</small><b>${+e.date.slice(8)}</b></a>`).join('')}</div>`, list[0].date);
  setMeta(t('tagline'));
  const pop = $('#pop'); $('#dp').onclick = () => pop.hidden = !pop.hidden;
  mountCal(pop, { selected: date, onPick: d => go('/edition/' + d) });
}

// ---------- viewer ----------
let vCleanup = () => {};
export const destroyViewer = () => vCleanup();
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function viewer(date, page) {
  const ed = await api('/api/editions/' + date).catch(() => null);
  if (!ed) { app().innerHTML = shell(`<div class="empty"><p>${t('noEd')}</p><a class="btn" href="/">${t('home')}</a></div>`); return; }
  const N = ed.pages.length;
  let n = Math.min(Math.max(+page, 1), N), z = 1, fit = 'width', clip = false;
  const b = (a, i, l, c = '') => `<button class="vw-b ${c}" data-a="${a}" title="${t(l)}" aria-label="${t(l)}">${ic(i)}<span>${t(l)}</span></button>`;
  app().innerHTML = `<div class="vwrap"><div class="vprog"></div><div class="vtop"><a href="/edition/${date}" aria-label="${t('back')}">${ic('prev', 22)}</a><span>${esc(title(date, n))}</span>${tools()}</div>
    <div class="vw"><div class="vw-bar" role="toolbar">
      <div class="vw-g">${b('prev', 'prev', 'prev')}<span class="vw-n" aria-live="polite"></span>${b('next', 'next', 'next')}</div>
      <div class="vw-g">${b('zout', 'zout', 'zoomOut')}${b('zin', 'zin', 'zoomIn')}${b('fitw', 'fitw', 'fitW', 'sm-hide')}${b('fits', 'fits', 'fitS', 'sm-hide')}${b('clip', 'clip', 'clip')}</div>
      <div class="vw-g sm-hide">${b('dlpage', 'dl', 'dlPage')}${b('dlpdf', 'pdf', 'dlPdf')}${b('share', 'share', 'share')}${b('print', 'print', 'print')}</div>${b('more', 'menu', 'more', 'vw-more')}</div>
      <div class="vw-hint" hidden>${t('clipHint')}</div><div class="vw-stage" tabindex="0"><div class="vw-pages"></div></div>
      <div class="vw-thumbs">${ed.pages.map(p => `<button class="vw-th" data-p="${p.n}" aria-label="${t('page')} ${p.n}"><img loading="lazy" alt="" src="${p.thumb}"><span>${p.n}</span></button>`).join('')}</div></div></div>`;
  const root = $('.vwrap'), stage = $('.vw-stage'), pg = $('.vw-pages'), bar = $('.vw-bar'), top = $('.vtop');
  const urlOf = p => ed.pages[p - 1].image;
  const size = () => {
    const aw = stage.clientWidth - 24, ah = stage.clientHeight - 24, img = $('img', pg), r = img?.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.5;
    const w = Math.max(120, fit === 'width' ? aw : Math.min(aw, ah / r)) * z;
    if (img) img.style.width = w + 'px';
  };
  const render = () => {
    pg.innerHTML = `<div class="vw-pg"><img src="${urlOf(n)}" alt="${esc(title(date, n))}" draggable="false"><div class="vw-clip"></div></div>`;
    $('img', pg).onload = size; size(); stage.scrollTo(0, 0);
    $('.vw-n').textContent = `${n} / ${N}`; $('.vprog').style.width = (n / N * 100) + '%'; $('.vtop span').textContent = title(date, n);
    $$('.vw-th').forEach(x => { const on = +x.dataset.p === n; x.classList.toggle('on', on); if (on) x.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    setUrl(`/edition/${date}/page/${n}`); setMeta(title(date, n), urlOf(n)); track('view', date, n);
  };
  const go1 = d => { n = Math.min(N, Math.max(1, n + d)); render(); };
  const shareModal = () => {
    const u = encodeURIComponent(location.href), tt = encodeURIComponent(title(date, n));
    const m = modal(`<h3>${t('share')}</h3><ul class="share"><li><a target="_blank" rel="noopener" href="https://wa.me/?text=${tt}%20${u}">WhatsApp</a></li><li><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${u}">Facebook</a></li><li><a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${tt}&url=${u}">X</a></li><li><button data-copy>${t('copyLink')}</button></li></ul>`);
    $('[data-copy]', m).onclick = () => { navigator.clipboard?.writeText(location.href); toast(t('copied')); };
  };
  const toCanvas = async (img, sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(sw), height: Math.round(sh) });
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height); return c;
  };
  const hide = h => { bar.classList.toggle('hide', h); top.classList.toggle('hide', h); };
  const A = {
    prev: () => go1(-1), next: () => go1(1),
    zin: () => { z = Math.min(5, z * 1.25); size(); }, zout: () => { z = Math.max(.5, z / 1.25); size(); },
    fitw: () => { fit = 'width'; z = 1; size(); }, fits: () => { fit = 'screen'; z = 1; size(); },
    clip: () => { clip = !clip; pg.classList.toggle('clipping', clip); $('.vw-hint').hidden = !clip; $('[data-a=clip]').setAttribute('aria-pressed', clip); },
    dlpage: async () => { save(await toCanvas(await loadImg(urlOf(n))), `${date}-page-${n}.png`); track('download', date, n); },
    dlpdf: () => { if (window.EPAPER_DEMO) return toast(t('pdfNote')); location.href = `/media/${ed.id}/pdf`; track('download', date, null); },
    share: shareModal, print: () => print(),
    more: () => {
      const items = [['dlpage', 'dl', 'dlPage'], ['dlpdf', 'pdf', 'dlPdf'], ['share', 'share', 'share'], ['print', 'print', 'print'], ['fitw', 'fitw', 'fitW'], ['fits', 'fits', 'fitS']];
      const m = modal(`<ul class="sheet-list">${items.map(([a, i, l]) => `<li><button data-x="${a}">${ic(i)} ${t(l)}</button></li>`).join('')}</ul>`);
      m.onclick = e => { const x = e.target.closest('[data-x]'); if (x) { m.close(); A[x.dataset.x](); } else if (e.target === m) m.close(); };
    }
  };
  root.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'), th = e.target.closest('.vw-th');
    if (a) A[a.dataset.a](); else if (th) { n = +th.dataset.p; render(); }
  });
  const key = e => {
    if (/input|textarea|select/i.test(e.target.tagName) || $('.modal')) return;
    if (e.key === 'ArrowRight') go1(1); else if (e.key === 'ArrowLeft') go1(-1); else if (e.key === '+' || e.key === '=') A.zin(); else if (e.key === '-') A.zout();
  };
  document.addEventListener('keydown', key); addEventListener('resize', size);
  vCleanup = () => { document.removeEventListener('keydown', key); removeEventListener('resize', size); vCleanup = () => {}; };

  // clip tool: crop from the natural-resolution image so the output is exactly what was selected
  let sel = null;
  pg.addEventListener('pointerdown', e => {
    const o = e.target.closest('.vw-clip'); if (!o || !clip) return;
    const r = o.getBoundingClientRect(), box = document.createElement('div'); box.className = 'vw-box'; o.append(box); o.setPointerCapture(e.pointerId);
    sel = { o, r, box, x0: e.clientX - r.left, y0: e.clientY - r.top, x: null };
  });
  pg.addEventListener('pointermove', e => {
    if (!sel) return;
    const x = Math.min(Math.max(e.clientX - sel.r.left, 0), sel.r.width), y = Math.min(Math.max(e.clientY - sel.r.top, 0), sel.r.height);
    Object.assign(sel.box.style, { left: Math.min(x, sel.x0) + 'px', top: Math.min(y, sel.y0) + 'px', width: Math.abs(x - sel.x0) + 'px', height: Math.abs(y - sel.y0) + 'px' }); sel.x = x; sel.y = y;
  });
  pg.addEventListener('pointerup', async () => {
    if (!sel) return;
    const s = sel; sel = null; s.box.remove();
    if (s.x === null || Math.abs(s.x - s.x0) < 8 || Math.abs(s.y - s.y0) < 8) return;
    const img = await loadImg(urlOf(n)), k = img.naturalWidth / s.r.width;
    const out = await toCanvas(img, Math.min(s.x, s.x0) * k, Math.min(s.y, s.y0) * k, Math.abs(s.x - s.x0) * k, Math.abs(s.y - s.y0) * k);
    track('clip', date, n);
    const m = modal(`<h3>${t('clip')} · ${out.width}×${out.height}px</h3><img class="clip-prev" alt="" src="${out.toDataURL()}"><p><button class="btn btn-primary" data-s>${ic('dl')} ${t('clipSave')}</button> <button class="btn" data-sh>${ic('share')} ${t('share')}</button></p>`);
    $('[data-s]', m).onclick = () => save(out, `${date}-p${n}-clip.png`);
    $('[data-sh]', m).onclick = () => { m.close(); shareModal(); };
  });
  // swipe, pinch, hide-on-scroll toolbar
  let tx = null, ty, pd = null, y0 = 0;
  const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  stage.addEventListener('touchstart', e => { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } else if (e.touches.length === 2) { tx = null; pd = dist(e) / z; } }, { passive: true });
  stage.addEventListener('touchmove', e => { if (e.touches.length === 2 && pd) { z = Math.min(5, Math.max(.5, dist(e) / pd)); size(); } }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (tx !== null && !clip && z <= 1.05) { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go1(dx < 0 ? 1 : -1); }
    tx = null; pd = null;
  }, { passive: true });
  stage.addEventListener('scroll', () => { const d = stage.scrollTop - y0; if (Math.abs(d) > 8) { hide(d > 0); y0 = stage.scrollTop; } }, { passive: true });
  render();
}

// ---------- archives ----------
export async function archives() {
  app().innerHTML = shell(`<div class="sec"><h2>${t('archives')}</h2></div><div id="ar"></div>`);
  const now = new Date(), el = $('#ar');
  let y = now.getFullYear(), mo = now.getMonth(), view = 'list', q = '', shown = 12, seq = 0;
  el.innerHTML = `<div class="ar-ctl"><select id="ay" aria-label="${t('year')}">${[0, 1, 2].map(i => `<option>${y - i}</option>`).join('')}</select><select id="am" aria-label="${t('month')}">${months().map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select>
    <div class="seg"><button data-v="list" aria-pressed="true">${t('listView')}</button><button data-v="cal" aria-pressed="false">${t('calView')}</button></div>
    <label class="ar-s">${ic('search', 18)}<input type="search" placeholder="${t('searchPh')}" aria-label="${t('search')}"></label></div><div class="ar-out"></div>`;
  const out = $('.ar-out', el); $('#am', el).value = mo;
  const row = (id, date, page, sub) => `<a class="ar-row" href="/edition/${date}/page/${page}"><img loading="lazy" alt="" src="${mediaUrl(id, page, 'thumb')}"><span><b>${fmt(date, true)}</b><br><small class="muted">${t('page')} ${page}${sub ? ' · ' + esc(sub) : ''}</small></span></a>`;
  const more = (len) => len > shown ? `<p class="ar-more"><button class="btn" data-more>${t('more')} (${len - shown})</button></p>` : '';
  const draw = async () => {
    const my = ++seq, ym = `${y}-${String(mo + 1).padStart(2, '0')}`;
    let html;
    if (/^\d{4}-\d{2}-\d{2}$/.test(q)) { const e = await api('/api/editions/' + q).catch(() => null); html = e ? `<div class="ar-list">${row(e.id, e.date, 1, e.title)}</div>` : `<p class="muted">${t('noEd')}</p>`; }
    else if (/^\d{1,2}$/.test(q)) { const l = await monthEditions(ym); html = l.filter(e => +q <= e.page_count).length ? `<div class="ar-list">${l.filter(e => +q <= e.page_count).map(e => row(e.id, e.date, +q)).join('')}</div>` : `<p class="muted">${t('noResults')}</p>`; }
    else if (q.length >= 2) { const r = await api('/api/search?q=' + encodeURIComponent(q)); html = r.length ? `<div class="ar-list">${r.slice(0, shown).map(x => row(x.id, x.date, x.page)).join('')}</div>${more(r.length)}` : `<p class="muted">${t('noResults')}</p>`; }
    else if (view === 'cal') { if (my === seq) { await mountCal(out, { selected: `${ym}-01`, onPick: d => go('/edition/' + d) }); } return; }
    else { const l = await monthEditions(ym); html = l.length ? `<div class="ar-list">${l.map(e => row(e.id, e.date, 1, e.title)).join('')}</div>` : `<p class="muted">${t('noEd')}</p>`; }
    if (my === seq) out.innerHTML = html;
  };
  let tm;
  el.addEventListener('change', e => { if (e.target.id === 'ay') y = +e.target.value; if (e.target.id === 'am') mo = +e.target.value; shown = 12; draw(); });
  el.addEventListener('input', e => { if (e.target.type === 'search') { clearTimeout(tm); tm = setTimeout(() => { q = e.target.value.trim(); shown = 12; draw(); }, 300); } });
  el.addEventListener('click', e => {
    const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; $$('[data-v]', el).forEach(x => x.setAttribute('aria-pressed', x === v)); draw(); }
    if (e.target.closest('[data-more]')) { shown += 12; draw(); }
  });
  draw();
}

// ---------- static pages ----------
export async function staticPage(slug) {
  const p = await api('/api/pages/' + slug).catch(() => null), l = state.lang;
  const ttl = p?.[`title_${l}`] || t(slug), body = p?.[`body_${l}`] || t(slug + 'Body');
  const form = slug === 'contact' ? `<form class="form" id="cf"><label>${t('name')}<input name="name" required maxlength="80"></label><label>${t('email')}<input name="email" type="email" required maxlength="120"></label><label>${t('message')}<textarea name="message" required rows="5" maxlength="1000"></textarea></label>
    <input type="text" name="website" tabindex="-1" autocomplete="off" class="sr" aria-hidden="true"><button class="btn btn-primary">${t('send')}</button></form>` : '';
  app().innerHTML = shell(`<article class="static"><h1>${esc(ttl)}</h1><div class="pagebody">${esc(body).split(/\n{2,}/).map(x => `<p>${x}</p>`).join('')}</div>${form}</article>`);
  setMeta(ttl);
  $('#cf')?.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    try { await api('/api/contact', { method: 'POST', json: { name: d.name, email: d.email, message: d.message, website: d.website } }); toast(t('sent')); f.reset(); } catch (err) { toast(err.message); }
  });
}
