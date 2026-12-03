// Shared behaviour for all three directions: i18n, router, viewer, calendar, archive, upload, review.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = window.Core = { $, $$ };
  let lang = localStorage.lang || 'te';
  if (localStorage.theme) document.documentElement.dataset.theme = localStorage.theme;
  const t = C.t = k => STR[lang][k] ?? STR.en[k] ?? k;
  C.lang = () => lang;
  C.MON = {
    te: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  C.DAY = {
    te: ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  const WK = { te: ['ఆ', 'సో', 'మం', 'బు', 'గు', 'శు', 'శ'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] };
  C.fmt = (d, long) => {
    const x = new Date(d + 'T00:00:00');
    return `${x.getDate()} ${C.MON[lang][x.getMonth()]} ${x.getFullYear()}` + (long ? `, ${C.DAY[lang][x.getDay()]}` : '');
  };
  C.title = (d, n) => `${t('daily')} – ${C.fmt(d)} – ${t('page')} ${n}`;
  C.head = (d, p) => headline(d, p, lang);
  C.lastDays = n => [...Array(n)].map((_, i) => { const x = new Date(2026, 11, 3 - i); return isoOf(x.getFullYear(), x.getMonth(), x.getDate()); });

  // --- icons (Lucide-style outlines) ---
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
  C.ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  // --- toast / modal / download ---
  C.toast = m => {
    let e = $('#toast');
    if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); }
    e.textContent = m; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2400);
  };
  C.modal = html => {
    const m = document.createElement('div');
    m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="modal-b"><button class="modal-x" aria-label="${t('close')}">${C.ic('x')}</button>${html}</div>`;
    const close = () => { m.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => e.key === 'Escape' && close();
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.modal-x')) close(); });
    document.addEventListener('keydown', esc);
    document.body.append(m); $('.modal-x', m).focus();
    return m;
  };
  C.save = (canvas, name) => canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); });
  const rasters = {};
  const raster = async (d, p) => {
    const k = d + p;
    if (!rasters[k]) {
      const img = new Image(); img.src = pageSrc(d, p); await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: 2000, height: 3000 });
      c.getContext('2d').drawImage(img, 0, 0, 2000, 3000); rasters[k] = c;
    }
    return rasters[k];
  };
  const meta = (title, img) => {
    document.title = `${title} | ${t('site')}`;
    for (const [p, v] of [['og:title', title], ['og:image', img || ''], ['og:url', location.href]]) $(`meta[property="${p}"]`)?.setAttribute('content', v);
  };

  // --- viewer ---
  C.Viewer = {
    destroy() { document.removeEventListener('keydown', this._k); removeEventListener('resize', this._r); },
    mount(root, { date, page = 1, spread = false }) {
      this.destroy();
      const N = countOf(date);
      let n = Math.min(Math.max(page, 1), N), z = 1, fit = 'width', clip = false;
      const b = (a, i, l) => `<button class="vw-b" data-a="${a}" title="${t(l)}" aria-label="${t(l)}">${C.ic(i)}<span>${t(l)}</span></button>`;
      root.innerHTML = `<div class="vw"><div class="vw-bar" role="toolbar">
        <div class="vw-g">${b('prev', 'prev', 'prev')}<span class="vw-n" aria-live="polite"></span>${b('next', 'next', 'next')}</div>
        <div class="vw-g">${b('zout', 'zout', 'zoomOut')}${b('zin', 'zin', 'zoomIn')}${b('fitw', 'fitw', 'fitW')}${b('fits', 'fits', 'fitS')}${b('clip', 'clip', 'clip')}</div>
        <div class="vw-g">${b('dlpage', 'dl', 'dlPage')}${b('dlpdf', 'pdf', 'dlPdf')}${b('share', 'share', 'share')}${b('print', 'print', 'print')}</div></div>
        <div class="vw-hint" hidden>${t('clipHint')}</div>
        <div class="vw-stage" tabindex="0"><div class="vw-pages"></div></div>
        <div class="vw-thumbs">${[...Array(N)].map((_, i) => `<button class="vw-th" data-p="${i + 1}" aria-label="${t('page')} ${i + 1}"><img loading="lazy" alt="" src="${pageSrc(date, i + 1)}"><span>${i + 1}</span></button>`).join('')}</div></div>`;
      const stage = $('.vw-stage', root), pg = $('.vw-pages', root);
      const vis = () => {
        if (!spread || stage.clientWidth < 900) return [n];
        const a = n === 1 ? 1 : n % 2 ? n - 1 : n;
        return a === 1 || a + 1 > N ? [a] : [a, a + 1];
      };
      const size = () => {
        const k = vis().length, aw = stage.clientWidth - 24, ah = stage.clientHeight - 24;
        const w = Math.max(120, fit === 'width' ? aw / k : Math.min(aw / k, ah * 2 / 3)) * z;
        $$('img', pg).forEach(i => i.style.width = w + 'px');
      };
      const render = () => {
        const v = vis();
        pg.innerHTML = v.map(p => `<div class="vw-pg"><img src="${pageSrc(date, p)}" alt="${C.title(date, p)}" draggable="false"><div class="vw-clip" data-p="${p}"></div></div>`).join('');
        size(); stage.scrollTo(0, 0);
        $('.vw-n', root).textContent = `${v.join('–')} / ${N}`;
        $$('.vw-th', root).forEach(x => { const on = v.includes(+x.dataset.p); x.classList.toggle('on', on); if (on) x.scrollIntoView({ block: 'nearest', inline: 'center' }); });
        history.replaceState(null, '', `#/edition/${date}/page/${v[0]}`);
        meta(C.title(date, v[0]), pageSrc(date, v[0]));
      };
      const go = d => { const v = vis(); n = d > 0 ? Math.min(N, v[v.length - 1] + 1) : Math.max(1, v[0] - 1); render(); };
      const shareModal = () => {
        const u = encodeURIComponent(location.href), tt = encodeURIComponent(C.title(date, vis()[0]));
        const m = C.modal(`<h3>${t('share')}</h3><ul class="share">
          <li><a target="_blank" rel="noopener" href="https://wa.me/?text=${tt}%20${u}">WhatsApp</a></li>
          <li><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${u}">Facebook</a></li>
          <li><a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${tt}&url=${u}">X</a></li>
          <li><button data-copy>${t('copyLink')}</button></li></ul>`);
        $('[data-copy]', m).onclick = () => { navigator.clipboard?.writeText(location.href); C.toast(t('copied')); };
      };
      const A = {
        prev: () => go(-1), next: () => go(1),
        zin: () => { z = Math.min(5, z * 1.25); size(); }, zout: () => { z = Math.max(.5, z / 1.25); size(); },
        fitw: () => { fit = 'width'; z = 1; size(); }, fits: () => { fit = 'screen'; z = 1; size(); },
        clip: () => { clip = !clip; pg.classList.toggle('clipping', clip); $('.vw-hint', root).hidden = !clip; $('[data-a=clip]', root).setAttribute('aria-pressed', clip); },
        dlpage: async () => C.save(await raster(date, vis()[0]), `${date}-page-${vis()[0]}.png`),
        dlpdf: () => C.toast(`${t('pdfNote')} · ${date}.pdf`), share: shareModal, print: () => print()
      };
      root.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'), th = e.target.closest('.vw-th');
        if (a) A[a.dataset.a](); else if (th) { n = +th.dataset.p; render(); }
      });
      this._k = e => {
        if (/input|textarea|select/i.test(e.target.tagName) || $('.modal')) return;
        if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === '+' || e.key === '=') A.zin(); else if (e.key === '-') A.zout();
      };
      this._r = () => { vis().length !== $$('.vw-pg', pg).length ? render() : size(); };
      document.addEventListener('keydown', this._k); addEventListener('resize', this._r);

      // clip tool: drag a rectangle, crop from a 2000px raster so output stays sharp
      let sel = null;
      pg.addEventListener('pointerdown', e => {
        const o = e.target.closest('.vw-clip'); if (!o || !clip) return;
        const r = o.getBoundingClientRect(), box = document.createElement('div');
        box.className = 'vw-box'; o.append(box); o.setPointerCapture(e.pointerId);
        sel = { o, r, box, x0: e.clientX - r.left, y0: e.clientY - r.top, x: null };
      });
      pg.addEventListener('pointermove', e => {
        if (!sel) return;
        const x = Math.min(Math.max(e.clientX - sel.r.left, 0), sel.r.width), y = Math.min(Math.max(e.clientY - sel.r.top, 0), sel.r.height);
        Object.assign(sel.box.style, { left: Math.min(x, sel.x0) + 'px', top: Math.min(y, sel.y0) + 'px', width: Math.abs(x - sel.x0) + 'px', height: Math.abs(y - sel.y0) + 'px' });
        sel.x = x; sel.y = y;
      });
      pg.addEventListener('pointerup', async () => {
        if (!sel) return;
        const s = sel; sel = null; s.box.remove();
        if (s.x === null || Math.abs(s.x - s.x0) < 8 || Math.abs(s.y - s.y0) < 8) return;
        const k = 2000 / s.r.width, w = Math.abs(s.x - s.x0) * k, h = Math.abs(s.y - s.y0) * k;
        const out = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
        out.getContext('2d').drawImage(await raster(date, +s.o.dataset.p), Math.min(s.x, s.x0) * k, Math.min(s.y, s.y0) * k, w, h, 0, 0, out.width, out.height);
        const m = C.modal(`<h3>${t('clip')} · ${out.width}×${out.height}px</h3><img class="clip-prev" alt="" src="${out.toDataURL()}"><p><button class="btn btn-primary" data-s>${C.ic('dl')} ${t('clipSave')}</button> <button class="btn" data-sh>${C.ic('share')} ${t('share')}</button></p>`);
        $('[data-s]', m).onclick = () => C.save(out, `${date}-p${s.o.dataset.p}-clip.png`);
        $('[data-sh]', m).onclick = () => { m.remove(); shareModal(); };
      });
      // swipe + pinch
      let tx = null, ty, pd = null;
      const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      stage.addEventListener('touchstart', e => { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } else if (e.touches.length === 2) { tx = null; pd = dist(e) / z; } }, { passive: true });
      stage.addEventListener('touchmove', e => { if (e.touches.length === 2 && pd) { z = Math.min(5, Math.max(.5, dist(e) / pd)); size(); } }, { passive: true });
      stage.addEventListener('touchend', e => {
        if (tx !== null && !clip && z <= 1.05) {
          const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
          if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
        }
        tx = null; pd = null;
      }, { passive: true });
      render();
    }
  };

  // --- calendar: days without an edition are disabled ---
  C.Cal = {
    mount(el, { selected = TODAY, onPick }) {
      let [y, m] = selected.split('-').map(Number); m--;
      const draw = () => {
        const first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
        el.innerHTML = `<div class="cal"><div class="cal-h"><button data-m="-1" aria-label="${t('prev')}">${C.ic('prev', 18)}</button><strong>${C.MON[lang][m]} ${y}</strong><button data-m="1" aria-label="${t('next')}">${C.ic('next', 18)}</button></div>
          <div class="cal-g">${WK[lang].map(w => `<span class="cal-w">${w}</span>`).join('')}${'<span></span>'.repeat(first)}${[...Array(dim)].map((_, i) => {
          const d = isoOf(y, m, i + 1), has = !!EDS[d];
          return `<button class="cal-d${has ? ' has' : ''}${d === selected ? ' on' : ''}${d === TODAY ? ' now' : ''}" data-d="${d}"${has ? '' : ` disabled title="${t('noEd')}"`}>${i + 1}</button>`;
        }).join('')}</div></div>`;
      };
      el.onclick = e => {
        const mb = e.target.closest('[data-m]'), db = e.target.closest('[data-d]');
        if (mb) { m += +mb.dataset.m; if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; } draw(); }
        else if (db) onPick(db.dataset.d);
      };
      draw();
    }
  };

  // --- archive: month/year browse, list or calendar, search by date / page / headline keyword ---
  C.archive = (el, item) => {
    let y = 2026, mo = 11, view = 'list', q = '', shown = 12;
    el.innerHTML = `<div class="ar-ctl"><select id="ay" aria-label="${t('year')}">${[2026, 2025].map(v => `<option>${v}</option>`).join('')}</select>
      <select id="am" aria-label="${t('month')}">${C.MON[lang].map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select>
      <div class="seg"><button data-v="list" aria-pressed="true">${t('listView')}</button><button data-v="cal" aria-pressed="false">${t('calView')}</button></div>
      <label class="ar-s">${C.ic('search', 18)}<input type="search" placeholder="${t('searchPh')}" aria-label="${t('search')}"></label></div><div class="ar-out"></div>`;
    const out = $('.ar-out', el); $('#am', el).value = mo;
    const find = () => {
      const s = q.toLowerCase(), num = /^\d{1,2}$/.test(s) ? +s : 0, res = [];
      for (const d of Object.keys(EDS)) {
        const l = [C.fmt(d), d].join(' ').toLowerCase();
        for (let p = 1; p <= EDS[d].n && res.length < 400; p++) {
          const h = headline(d, p, 'te') + ' ' + headline(d, p, 'en');
          if ((num && p === num) || l.includes(s) || h.toLowerCase().includes(s)) res.push({ date: d, page: p });
        }
      }
      return res;
    };
    const draw = () => {
      if (q.length) {
        const r = find();
        out.innerHTML = r.length ? `<div class="ar-list">${r.slice(0, shown).map(x => item({ ...x, head: C.head(x.date, x.page) })).join('')}</div>${r.length > shown ? `<p class="ar-more"><button class="btn" data-more>${t('more')} (${r.length - shown})</button></p>` : ''}` : `<p class="muted">${t('noResults')}</p>`;
      } else if (view === 'cal') {
        C.Cal.mount(out, { selected: isoOf(y, mo, 1), onPick: d => location.hash = `#/edition/${d}/page/1` });
      } else {
        const ds = Object.keys(EDS).filter(d => d.startsWith(`${y}-${String(mo + 1).padStart(2, '0')}`)).sort().reverse();
        out.innerHTML = ds.length ? `<div class="ar-list">${ds.map(d => item({ date: d, page: 1, n: EDS[d].n, head: C.head(d, 1) })).join('')}</div>` : `<p class="muted">${t('noEd')}</p>`;
      }
    };
    el.addEventListener('change', e => { if (e.target.id === 'ay') y = +e.target.value; if (e.target.id === 'am') mo = +e.target.value; shown = 12; draw(); });
    el.addEventListener('input', e => { if (e.target.type === 'search') { q = e.target.value.trim(); shown = 12; draw(); } });
    el.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; $$('[data-v]', el).forEach(x => x.setAttribute('aria-pressed', x === v)); draw(); }
      if (e.target.closest('[data-more]')) { shown += 12; draw(); }
    });
    draw();
  };

  // --- admin: audit log, upload simulation, review grid ---
  C.Admin = {
    audit: [{ t: '09:12', u: 'editor@vishvambhara.com', a: 'Published 2026-12-03' }, { t: '08:58', u: 'editor@vishvambhara.com', a: 'Uploaded 2026-12-03 (12 pages)' }, { t: 'Yesterday', u: 'admin@vishvambhara.com', a: 'Created user reviewer@vishvambhara.com' }],
    log(a) { this.audit.unshift({ t: new Date().toTimeString().slice(0, 5), u: 'editor@vishvambhara.com', a }); },
    auditHTML(n = 5) { return `<ul class="audit">${this.audit.slice(0, n).map(x => `<li><time>${x.t}</time> <b>${x.u}</b> — ${x.a}</li>`).join('')}</ul>`; },
    status: d => EDS[d] ? 'published' : ADM.find(a => a.d === d)?.s || 'none',
    stats: { views: 48210, downloads: 3120, clips: 845 },
    top: [{ p: 1, v: 12400 }, { p: 2, v: 6100 }, { p: 7, v: 4300 }, { p: 12, v: 3900 }, { p: 3, v: 3100 }],
    chip: s => `<span class="chip" data-s="${s}">${t('st_' + s)}</span>`
  };
  C.upload = el => {
    el.innerHTML = `<label class="up"><input type="file" accept="application/pdf" hidden>${C.ic('up', 28)}<b>${t('dropPdf')}</b><small>${t('onlyPdf')}</small></label>
      <p><button class="btn" data-sample>${t('sample')}</button></p><ol class="up-p" hidden></ol>`;
    const run = (name, pages) => {
      const steps = ['Original PDF stored', `Splitting pages 0/${pages}`, 'Thumbnails + WebP', 'Text extraction (search)', 'Ready for review'], ol = $('.up-p', el);
      ol.hidden = false; let i = 0, p = 0;
      const tick = () => {
        ol.innerHTML = steps.map((s, k) => `<li class="${k < i ? 'done' : k === i ? 'cur' : ''}">${k === 1 && k === i ? `Splitting pages ${p}/${pages}` : k === 1 && k < i ? `Split ${pages} pages` : s}</li>`).join('');
        if (i === 1 && p < pages) { p += Math.ceil(pages / 8); if (p > pages) p = pages; if (p === pages) i++; } else i++;
        if (i <= steps.length) setTimeout(tick, i === 2 ? 200 : 260); else { C.Admin.log(`Uploaded ${name} (${pages} pages)`); C.toast(t('st_ready')); }
      };
      tick();
    };
    const pick = f => (f.type !== 'application/pdf' || f.size > 200 * 2 ** 20) ? C.toast(t('badFile')) : run(f.name, 20);
    $('input', el).onchange = e => e.target.files[0] && pick(e.target.files[0]);
    $('.up', el).ondragover = e => e.preventDefault();
    $('.up', el).ondrop = e => { e.preventDefault(); e.dataTransfer.files[0] && pick(e.dataTransfer.files[0]); };
    $('[data-sample]', el).onclick = () => run('sample.pdf', 24);
  };
  C.Review = {
    mount(el, { date }) {
      const pages = [...Array(countOf(date))].map((_, i) => ({ id: i + 1, rot: 0, alt: 0 }));
      let status = C.Admin.status(date), drag = null;
      const draw = () => {
        el.innerHTML = `<div class="rv-top"><div><h2>${C.fmt(date, true)}</h2>${C.Admin.chip(status)}</div>
          <div class="rv-act"><button class="btn btn-primary" data-s="published">${t('publishNow')}</button>
          <span class="rv-sch"><input type="datetime-local" aria-label="${t('schedule')}" value="${date}T06:00"><button class="btn" data-s="scheduled">${t('schedule')}</button></span>
          <button class="btn" data-s="ready">${t('unpublish')}</button><button class="btn" data-s="draft">${t('markDraft')}</button></div></div>
          <p class="muted">${t('dragHint')} · ${pages.length} ${t('pages')}</p>
          <div class="rv-grid">${pages.map((p, i) => `<figure class="rv-c" draggable="true" data-i="${i}"><div class="rv-img"><img loading="lazy" alt="${C.title(date, p.id)}" style="transform:rotate(${p.rot}deg)" src="${pageSrc(date, p.id + p.alt)}"></div>
            <figcaption><b>${i + 1}</b><span><button data-r="rot" aria-label="${t('rotate')}" title="${t('rotate')}">${C.ic('rot', 16)}</button><button data-r="rep" aria-label="${t('replace')}" title="${t('replace')}">${C.ic('swap', 16)}</button><button data-r="del" aria-label="${t('del')}" title="${t('del')}">${C.ic('trash', 16)}</button></span></figcaption></figure>`).join('')}</div>
          <h3>${t('audit')}</h3>${C.Admin.auditHTML()}`;
      };
      el.onclick = e => {
        const s = e.target.closest('[data-s]'), r = e.target.closest('[data-r]'), i = +e.target.closest('.rv-c')?.dataset.i;
        if (s) { status = s.dataset.s; C.Admin.log(`${s.textContent.trim()} ${date}`); draw(); C.toast(t('st_' + status)); }
        else if (r) { const a = r.dataset.r; if (a === 'rot') pages[i].rot = (pages[i].rot + 90) % 360; else if (a === 'rep') { pages[i].alt += 100; C.Admin.log(`Replaced page ${i + 1} of ${date}`); } else { pages.splice(i, 1); C.Admin.log(`Deleted page ${i + 1} of ${date}`); } draw(); }
      };
      el.ondragstart = e => { drag = +e.target.closest?.('.rv-c')?.dataset.i; };
      el.ondragover = e => e.preventDefault();
      el.ondrop = e => { const to = +e.target.closest('.rv-c')?.dataset.i; if (drag != null && !isNaN(to) && to !== drag) { pages.splice(to, 0, pages.splice(drag, 1)[0]); draw(); } drag = null; };
      draw();
    }
  };

  // --- static pages ---
  C.staticHTML = slug => {
    const body = slug === 'contact'
      ? `<p>${t('contactBody')}</p><form class="form" onsubmit="event.preventDefault();Core.toast(Core.t('sent'));this.reset()">
          <label>${t('name')}<input required maxlength="80"></label><label>${t('email')}<input type="email" required></label>
          <label>${t('message')}<textarea required rows="5" maxlength="1000"></textarea></label>
          <label>${t('captcha')}: 7 + 5 = ?<input required inputmode="numeric" pattern="12" title="12"></label>
          <input type="text" name="website" tabindex="-1" autocomplete="off" class="sr" aria-hidden="true">
          <button class="btn btn-primary">${t('send')}</button></form>`
      : `<p>${t(slug + 'Body')}</p>`;
    return `<article class="static"><h1>${t(slug)}</h1>${body}</article>`;
  };

  // --- style guide helper ---
  C.styleGuide = ({ name, colors, fonts, spacing, icons, notes }) => `<article class="sg"><h1>${name} — ${t('styleGuide')}</h1>
    <h2>Colours</h2><div class="sg-sw">${colors.map(([n, h]) => `<div><i style="background:${h}"></i><b>${n}</b><code>${h}</code></div>`).join('')}</div>
    <h2>Fonts</h2><div class="sg-f">${fonts.map(([n, f, s]) => `<p style="font-family:${f}"><small>${n}</small><br>${s}</p>`).join('')}</div>
    <h2>Spacing</h2><div class="sg-sp">${spacing.map(s => `<div><i style="width:${s}px"></i>${s}px</div>`).join('')}</div>
    <h2>Buttons &amp; cards</h2><p><button class="btn btn-primary">${t('readToday')}</button> <button class="btn">${t('archives')}</button> <button class="btn btn-ghost">${t('share')}</button></p>
    <div class="card" style="max-width:320px;padding:16px"><b>${t('today')}</b><p class="muted">${C.fmt(TODAY, true)}</p></div>
    <h2>Icons — ${icons}</h2><p class="sg-ic">${['prev', 'next', 'zin', 'clip', 'dl', 'share', 'print', 'search', 'cal', 'moon', 'globe', 'home', 'arch', 'rot', 'trash', 'up'].map(i => C.ic(i, 24)).join('')}</p>
    <p class="muted">${notes}</p></article>`;

  // --- router: #/home[/date] #/edition/date/page/n #/archive #/page/slug #/style #/admin #/admin/review/date ---
  C.start = views => {
    const go = () => {
      const [a = 'home', b, c, d] = location.hash.replace(/^#\/?/, '').split('/');
      let name = { edition: 'viewer', page: 'static', admin: b === 'review' ? 'review' : 'admin' }[a] || a;
      let params = { edition: { date: b, page: +d || 1 }, page: { slug: b }, home: { date: b || TODAY }, admin: { date: c || ADM[2].d } }[a] || {};
      if (name === 'review') params = { date: c || ADM[2].d };
      if ((a === 'edition' || a === 'home') && params.date && !EDS[params.date]) { name = 'home'; params = { date: TODAY }; }
      if (!views[name]) name = 'home';
      C.Viewer.destroy();
      document.documentElement.lang = lang;
      $('#app').innerHTML = views[name](params);
      if (name !== 'viewer') meta(t('tagline'));
      views[name].after?.(params);
      if (name !== 'viewer') scrollTo(0, 0);
    };
    C.rerender = go;
    addEventListener('hashchange', go);
    document.addEventListener('click', e => {
      const l = e.target.closest('[data-act=lang]'), th = e.target.closest('[data-act=theme]'), tt = e.target.closest('[data-toast]');
      if (l) { lang = lang === 'te' ? 'en' : 'te'; localStorage.lang = lang; go(); }
      if (th) { const v = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = localStorage.theme = v; }
      if (tt) C.toast(tt.dataset.toast);
    });
    go();
  };
})();
