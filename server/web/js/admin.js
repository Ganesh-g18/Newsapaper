// Admin panel (Direction B: sidebar + cards). Staff UI; strings fall back to English.
import { $, $$, t, esc, site, fmt, dayName, title, ic, api, go, toast, me, state, today, lastDays, poll, bust } from './lib.js';
import { tools } from './public.js';

const app = () => $('#app');
const chip = s => `<span class="chip" data-s="${s}">${t('st_' + s)}</span>`;
const can = (...roles) => roles.includes(me()?.role);
const WRITE = ['super_admin', 'editor'];
const nav = (h, i, k, p) => `<a href="${h}"${p === h ? ' aria-current="page"' : ''}>${ic(i)} ${t(k)}</a>`;
const layout = inner => {
  const p = location.pathname.startsWith('/admin/editions') ? '/admin' : location.pathname;
  app().innerHTML = `<div class="adm"><aside class="side"><a class="brand" href="/">${esc(site())}</a>${nav('/admin', 'grid', 'dashboard', p)}${nav('/admin/content', 'book', 'content', p)}${can('super_admin') ? nav('/admin/users', 'users', 'users', p) : ''}
    <span class="sp"></span><small class="muted" style="padding:0 12px">${esc(me().email)} · ${me().role}</small><a href="/">${ic('home')} ${t('publicSite')}</a><a href="#" data-logout>${ic('x')} ${t('logout')}</a></aside><main>${inner}</main></div>`;
  $('[data-logout]').onclick = e => { e.preventDefault(); sessionStorage.removeItem('me'); go('/admin'); };
};
const gate = async fn => { if (!me()) return login(); try { await fn(); } catch (e) { if (e.status === 403) layout(`<p class="err">${esc(e.message)}</p>`); else throw e; } };

function login() {
  app().innerHTML = `<form class="card login form" id="lf"><h1>${esc(site())} · ${t('adminPanel')}</h1><label>${t('email')}<input name="email" type="email" required autocomplete="username"></label>
    <label>${t('password')}<input name="password" type="password" required autocomplete="current-password"></label><p class="err" id="le" role="alert"></p><button class="btn btn-primary">${t('login')}</button><p><a href="/">← ${t('publicSite')}</a></p></form>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    try { const r = await api('/api/auth/login', { method: 'POST', json: d }); sessionStorage.me = JSON.stringify({ token: r.token, role: r.role, email: d.email }); go('/admin', true); }
    catch (err) { $('#le').textContent = err.status === 429 ? 'Too many attempts. Try again later.' : t('invalid'); }
  };
}

// ---------- dashboard ----------
export const dashboard = () => gate(async () => {
  const [eds, stats] = await Promise.all([api('/api/admin/editions'), api('/api/admin/stats')]);
  const audit = can('super_admin') ? await api('/api/admin/audit') : [], by = d => eds.find(e => e.date === d && e.name === 'Main');
  const week = lastDays(7).reverse(), max = Math.max(1, ...stats.top.map(x => x.views));
  layout(`<div class="cards"><div class="card stat"><small>${t('todayStatus')}</small><strong>${chip(by(today())?.status || 'none')}</strong></div>
    <div class="card stat"><small>${t('views')} (30d)</small><strong>${stats.views.toLocaleString()}</strong></div><div class="card stat"><small>${t('downloads')}</small><strong>${stats.downloads.toLocaleString()}</strong></div><div class="card stat"><small>${t('clips')}</small><strong>${stats.clips.toLocaleString()}</strong></div></div>
    <div class="card panel"><h2>${t('last7')}</h2><div class="week">${week.map(d => { const e = by(d); return `<div class="day"><small>${dayName(d).slice(0, 3)}</small><b>${+d.slice(8)}</b>${chip(e?.status || 'none')}<br>${e ? `<a href="/admin/editions/${e.id}">${t('review')}</a>` : ''}</div>`; }).join('')}</div></div>
    <div class="cols"><div>${can(...WRITE) ? `<div class="card panel"><h2>${t('upload')}</h2><div id="up"></div></div>` : ''}
      <div class="card panel"><h2>${t('allEditions')}</h2><div class="bulk"><button class="btn" data-bulk="published">${t('bulkPublish')}</button><button class="btn" data-bulk="ready">${t('bulkUnpublish')}</button>${can(...WRITE) ? `<button class="btn btn-danger" data-bulk="delete">${t('bulkDelete')}</button>` : ''}</div>
      <div class="tblw"><table class="tbl rsp"><thead><tr><th></th><th>${t('date')}</th><th>${t('editionName')}</th><th>${t('status')}</th><th>${t('pages')}</th><th></th></tr></thead><tbody>
      ${eds.map(e => `<tr><td><input type="checkbox" data-id="${e.id}" aria-label="select"></td><td data-l="${t('date')}"><b>${fmt(e.date)}</b></td><td data-l="${t('editionName')}">${esc(e.name)}</td><td>${chip(e.status)}${e.status === 'processing' ? ` ${e.progress}%` : ''}</td><td data-l="${t('pages')}">${e.page_count || '—'}</td><td><a class="btn" href="/admin/editions/${e.id}">${t('review')}</a></td></tr>`).join('') || `<tr><td colspan="6" class="muted">—</td></tr>`}</tbody></table></div></div>
      ${audit.length ? `<div class="card panel"><h2>${t('audit')}</h2><ul class="audit">${audit.slice(0, 10).map(a => `<li><time>${new Date(a.at).toLocaleString()}</time> <b>${esc(a.user_email)}</b> — ${esc(a.action)} ${esc(a.detail)}</li>`).join('')}</ul></div>` : ''}</div>
    <div class="card panel"><h2>${t('topPages')}</h2>${stats.top.length ? `<div class="bars">${stats.top.map(x => `<div style="height:${x.views / max * 100}%"><small>${x.page}</small></div>`).join('')}</div><p style="margin-top:32px" class="muted">${t('page')} · ${t('views')}</p>` : '<p class="muted">—</p>'}</div></div>`);
  if (can(...WRITE)) uploader($('#up'));
  $$('[data-bulk]').forEach(b => b.onclick = async () => {
    const ids = $$('[data-id]:checked').map(c => +c.dataset.id), a = b.dataset.bulk; if (!ids.length) return;
    if (a === 'delete' && !confirm(t('confirmDelete'))) return;
    const res = await Promise.allSettled(ids.map(id => a === 'delete' ? api('/api/admin/editions/' + id, { method: 'DELETE' }) : api(`/api/admin/editions/${id}/status`, { method: 'POST', json: { status: a } })));
    bust(); const bad = res.filter(r => r.status === 'rejected'); toast(bad.length ? `${bad.length} failed: ${bad[0].reason.message}` : t('saved')); dashboard();
  });
  if (eds.some(e => ['uploaded', 'processing'].includes(e.status))) poll(async () => { if (!$('.tbl')) return; const l = await api('/api/admin/editions'); if (!l.some(e => ['uploaded', 'processing'].includes(e.status))) dashboard(); }, 3000);
});

function uploader(el) {
  const names = ['Main', 'City'];
  el.innerHTML = `<form class="form" id="uf"><div class="row2"><label>${t('editionDate')}<input type="date" name="date" value="${today()}" required></label><label>${t('editionName')}<select name="name">${names.map(n => `<option>${n}</option>`).join('')}</select></label></div>
    <label>${t('editionTitle')}<input name="title" maxlength="200"></label>
    <label class="up"><input type="file" name="pdf" accept="application/pdf" hidden>${ic('up', 28)}<b>${t('dropPdf')}</b><small>${t('onlyPdf')}</small></label><div id="upst" aria-live="polite"></div></form>`;
  const f = $('#uf'), st = $('#upst'), input = $('input[type=file]', f);
  const send = file => {
    if (file.type !== 'application/pdf' || file.size > 200 * 2 ** 20) return toast(t('badFile'));
    const fd = new FormData(f), xhr = new XMLHttpRequest(); fd.set('pdf', file);
    xhr.open('POST', '/api/admin/editions'); xhr.setRequestHeader('authorization', 'Bearer ' + me().token);
    xhr.upload.onprogress = e => { st.innerHTML = `${t('uploading')} ${Math.round(e.loaded / e.total * 100)}%<div class="prog"><i style="width:${e.loaded / e.total * 100}%"></i></div>`; };
    xhr.onload = () => {
      const b = JSON.parse(xhr.responseText || '{}'); if (xhr.status !== 202) { st.innerHTML = `<p class="err">${esc(b.error || xhr.status)}</p>`; return; }
      const id = b.id, tick = poll(async () => {
        const e = await api('/api/admin/editions/' + id).catch(() => null); if (!e) return;
        st.innerHTML = `${chip(e.status)} ${e.status === 'processing' ? `${t('progress')} ${e.progress}%` : ''}<div class="prog"><i style="width:${e.progress}%"></i></div>`;
        if (['ready', 'failed'].includes(e.status)) { clearInterval(tick); st.innerHTML = e.status === 'ready' ? `${chip('ready')} <a class="btn btn-primary" href="/admin/editions/${id}">${t('openReview')}</a>` : `<p class="err">${esc(e.error)}</p>`; }
      }, 1000);
    };
    xhr.onerror = () => st.innerHTML = `<p class="err">Network error</p>`; xhr.send(fd);
  };
  input.onchange = () => input.files[0] && send(input.files[0]);
  const up = $('.up', f); up.ondragover = e => e.preventDefault(); up.ondrop = e => { e.preventDefault(); e.dataTransfer.files[0] && send(e.dataTransfer.files[0]); };
}

// ---------- edition review ----------
export const review = id => gate(async () => {
  const e = await api('/api/admin/editions/' + id), w = can(...WRITE), busy = ['uploaded', 'processing'].includes(e.status);
  layout(`<a href="/admin">← ${t('dashboard')}</a><div class="card panel" style="margin-top:12px"><div class="rv-top"><div><h2>${fmt(e.date, true)} · ${esc(e.name)}</h2>${chip(e.status)}</div>
    <div class="rv-act"><button class="btn btn-primary" data-s="published">${t('publishNow')}</button><span class="rv-sch"><input type="datetime-local" id="sch" aria-label="${t('schedule')}"><button class="btn" data-s="scheduled">${t('schedule')}</button></span>
    <button class="btn" data-s="ready">${t('unpublish')}</button><button class="btn" data-s="draft">${t('markDraft')}</button></div></div>
    ${w ? `<form class="form row2" id="mf" style="margin:16px 0"><label>${t('editionTitle')}<input name="title" value="${esc(e.title)}" maxlength="200"></label><label>${t('editionDate')}<input type="date" name="date" value="${e.date}"></label><label>${t('editionName')}<input name="name" value="${esc(e.name)}" maxlength="40"></label><button class="btn" style="align-self:end">${t('save')}</button></form>` : ''}
    ${busy ? `<p>${t('progress')} ${e.progress}%</p><div class="prog"><i style="width:${e.progress}%"></i></div>` : ''}${e.status === 'failed' ? `<p class="err">${esc(e.error)}</p>` : ''}
    ${e.pages.length ? `<p class="muted">${w ? t('dragHint') + ' · ' : ''}${e.pages.length} ${t('pages')}</p>` : ''}
    <div class="rv-grid">${e.pages.map(p => `<figure class="rv-c" draggable="${w}" data-pid="${p.id}"><div class="rv-img"><img loading="lazy" alt="${esc(title(e.date, p.n))}" src="${p.thumb}"></div><figcaption><b>${p.n}</b>${w ? `<span><button data-r="left" aria-label="Move earlier" title="Move earlier">${ic('prev', 16)}</button><button data-r="right" aria-label="Move later" title="Move later">${ic('next', 16)}</button><button data-r="rotate" aria-label="${t('rotate')}" title="${t('rotate')}">${ic('rot', 16)}</button><button data-r="replace" aria-label="${t('replace')}" title="${t('replace')}">${ic('swap', 16)}</button><button data-r="del" aria-label="${t('del')}" title="${t('del')}">${ic('trash', 16)}</button></span>` : ''}</figcaption></figure>`).join('')}</div>
    ${w ? `<input type="file" id="rf" accept="image/*" hidden>` : ''}</div>`);
  const base = `/api/admin/editions/${id}`, again = () => review(id);
  if (busy) poll(async () => { const x = await api(base).catch(() => null); if (x && !['uploaded', 'processing'].includes(x.status)) again(); }, 1500);
  $$('[data-s]').forEach(b => b.onclick = async () => {
    const status = b.dataset.s, v = $('#sch').value, publish_at = status === 'scheduled' && v ? new Date(v).toISOString() : undefined;
    try { await api(base + '/status', { method: 'POST', json: { status, publish_at } }); bust(); toast(t('saved')); again(); } catch (err) { toast(err.message); }
  });
  $('#mf')?.addEventListener('submit', async ev => { ev.preventDefault(); try { await api(base, { method: 'PATCH', json: Object.fromEntries(new FormData(ev.target)) }); bust(); toast(t('saved')); again(); } catch (err) { toast(err.message); } });
  if (!w) return;
  let drag = null, repId = null; const grid = $('.rv-grid');
  grid.ondragstart = ev => { drag = +ev.target.closest('.rv-c')?.dataset.pid; }; grid.ondragover = ev => ev.preventDefault();
  grid.ondrop = async ev => {
    const to = +ev.target.closest('.rv-c')?.dataset.pid; if (!drag || !to || to === drag) return;
    const ids = e.pages.map(p => p.id); ids.splice(ids.indexOf(to), 0, ids.splice(ids.indexOf(drag), 1)[0]); drag = null;
    try { await api(base + '/pages/reorder', { method: 'POST', json: { order: ids } }); again(); } catch (err) { toast(err.message); }
  };
  grid.onclick = async ev => {
    const r = ev.target.closest('[data-r]'); if (!r) return; const pid = +r.closest('.rv-c').dataset.pid;
    try {
      if (r.dataset.r === 'left' || r.dataset.r === 'right') {
        const ids = e.pages.map(p => p.id), i = ids.indexOf(pid), j = i + (r.dataset.r === 'left' ? -1 : 1);
        if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]];
        await api(base + '/pages/reorder', { method: 'POST', json: { order: ids } }); again();
      } else if (r.dataset.r === 'rotate') { await api(`${base}/pages/${pid}/rotate`, { method: 'POST' }); again(); }
      else if (r.dataset.r === 'del') { if (confirm(t('confirmDelete'))) { await api(`${base}/pages/${pid}`, { method: 'DELETE' }); again(); } }
      else { repId = pid; $('#rf').click(); }
    } catch (err) { toast(err.message); }
  };
  $('#rf').onchange = async ev => {
    const fd = new FormData(); fd.set('image', ev.target.files[0]);
    try { await api(`${base}/pages/${repId}/replace`, { method: 'POST', form: fd }); again(); } catch (err) { toast(err.message); }
  };
});

// ---------- content: settings, static pages, messages ----------
export const content = () => gate(async () => {
  const [s, msgs] = await Promise.all([api('/api/settings'), can(...WRITE) ? api('/api/admin/messages') : []]);
  const keys = [['site_name_te', 'Site name (Telugu)'], ['site_name_en', 'Site name (English)'], ['footer_text', 'Footer text'], ['powered_by', '"Powered by" line'], ['whatsapp', 'WhatsApp channel link'], ['facebook', 'Facebook link'], ['x', 'X link'], ['analytics_id', 'Analytics ID']];
  const su = can('super_admin');
  layout(`${su ? `<div class="card panel"><h2>${t('siteSettings')}</h2><form class="form row2" id="sf">${keys.map(([k, l]) => `<label>${l}<input name="${k}" value="${esc(s[k] || '')}" maxlength="500"></label>`).join('')}<label>Default language<select name="default_lang"><option value="te">Telugu</option><option value="en"${s.default_lang === 'en' ? ' selected' : ''}>English</option></select></label><button class="btn btn-primary" style="align-self:end">${t('save')}</button></form></div>` : ''}
    ${can(...WRITE) ? `<div class="card panel"><h2>${t('staticPages')}</h2><form class="form" id="pf"><label>Page<select id="ps">${['about', 'contact', 'privacy', 'terms'].map(x => `<option>${x}</option>`).join('')}</select></label>
      <div class="row2"><label>Title (Telugu)<input name="title_te" maxlength="200"></label><label>Title (English)<input name="title_en" maxlength="200"></label></div>
      <div class="row2"><label>Body (Telugu)<textarea name="body_te" rows="6"></textarea></label><label>Body (English)<textarea name="body_en" rows="6"></textarea></label></div><button class="btn btn-primary">${t('save')}</button></form></div>
    <div class="card panel"><h2>${t('messages')}</h2><div class="tblw"><table class="tbl"><tbody>${msgs.map(m => `<tr><td>${new Date(m.at).toLocaleDateString()}</td><td><b>${esc(m.name)}</b><br><small>${esc(m.email)}</small></td><td>${esc(m.body)}</td></tr>`).join('') || '<tr><td class="muted">—</td></tr>'}</tbody></table></div></div>` : ''}`);
  $('#sf')?.addEventListener('submit', async ev => { ev.preventDefault(); try { await api('/api/admin/settings', { method: 'PUT', json: Object.fromEntries(new FormData(ev.target)) }); Object.assign(state.settings, Object.fromEntries(new FormData(ev.target))); toast(t('saved')); } catch (err) { toast(err.message); } });
  if (!$('#pf')) return;
  const pf = $('#pf'), load = async () => { const p = await api('/api/pages/' + $('#ps').value).catch(() => ({})); for (const k of ['title_te', 'title_en', 'body_te', 'body_en']) pf.elements[k].value = p[k] || ''; };
  $('#ps').onchange = load; load();
  pf.onsubmit = async ev => { ev.preventDefault(); const d = Object.fromEntries(new FormData(pf)); try { await api('/api/admin/pages/' + $('#ps').value, { method: 'PUT', json: d }); toast(t('saved')); } catch (err) { toast(err.message); } };
});

// ---------- users (super admin) ----------
export const users = () => gate(async () => {
  const list = await api('/api/admin/users');
  layout(`<div class="card panel"><h2>${t('users')}</h2><div class="tblw"><table class="tbl"><tbody>${list.map(u => `<tr><td>${esc(u.email)}</td><td>${u.role}</td><td>${new Date(u.created_at).toLocaleDateString()}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card panel"><h2>${t('newUser')}</h2><form class="form row2" id="nf"><label>${t('email')}<input name="email" type="email" required></label><label>${t('password')} (10+ chars)<input name="password" type="password" minlength="10" required autocomplete="new-password"></label>
    <label>${t('role')}<select name="role"><option value="editor">editor</option><option value="reviewer">reviewer</option><option value="super_admin">super_admin</option></select></label><button class="btn btn-primary" style="align-self:end">${t('save')}</button></form></div>`);
  $('#nf').onsubmit = async ev => { ev.preventDefault(); try { await api('/api/admin/users', { method: 'POST', json: Object.fromEntries(new FormData(ev.target)) }); toast(t('saved')); users(); } catch (err) { toast(err.message); } };
});
