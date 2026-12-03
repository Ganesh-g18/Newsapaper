// Demo backend for the standalone file: used only when no real API answers. Intercepts fetch('/api/...').
// Relies on window.pageSrc / window.headline from prototypes/shared/data.js (inlined by build-public.mjs).
async function maybeDemo() {
  if (location.protocol !== 'file:') {
    try { const r = await fetch('/api/settings'); if (r.ok && (r.headers.get('content-type') || '').includes('json')) return false; } catch {}
  }
  window.EPAPER_DEMO = true;
  const real = window.fetch, J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  const h = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const list = [];
  for (let i = 0; i < 120; i++) {
    if (i % 9 === 5) continue;
    const x = new Date(); x.setDate(x.getDate() - i);
    const date = isoOf(x); list.push({ id: +date.replace(/-/g, ''), date, name: 'Main', title: 'Main edition', page_count: i === 0 ? 12 : 8 + h(date) % 17 });
  }
  const dateOf = id => String(id).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
  window.EPAPER_MEDIA = (id, p) => pageSrc(dateOf(id), p);
  window.fetch = async (u, o = {}) => {
    const url = new URL(u, 'http://demo'), p = url.pathname, m = o.method || 'GET', q = url.searchParams;
    if (!p.startsWith('/api/')) return real(u, o);
    if (p === '/api/settings') return J({});
    if (p === '/api/editions') return J(list.filter(e => !q.get('month') || e.date.startsWith(q.get('month'))));
    let r;
    if ((r = p.match(/^\/api\/editions\/(\d{4}-\d{2}-\d{2})$/))) {
      const e = list.find(x => x.date === r[1]); if (!e) return J({ error: 'not found' }, 404);
      return J({ ...e, pages: [...Array(e.page_count)].map((_, i) => { const s = pageSrc(e.date, i + 1); return { n: i + 1, image: s, thumb: s }; }) });
    }
    if (p === '/api/search') {
      const s = (q.get('q') || '').toLowerCase(), out = [];
      for (const e of list) for (let n = 1; n <= e.page_count && out.length < 60; n++) if ((headline(e.date, n, 'te') + ' ' + headline(e.date, n, 'en')).toLowerCase().includes(s)) out.push({ id: e.id, date: e.date, page: n });
      return J(out);
    }
    if (p.startsWith('/api/pages/')) return J({ error: 'not found' }, 404);
    if (p === '/api/contact' && m === 'POST') return J({ ok: true }, 201);
    if (p === '/api/track') return new Response(null, { status: 204 });
    return J({ error: 'demo mode: not available' }, 404);
  };
  return true;
}
