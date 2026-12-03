// Mock data. 'Today' is fixed so the prototypes always look the same.
window.TODAY = '2026-12-03';
window.HEADS = {
  te: ['ముఖ్యమంత్రి కీలక ప్రకటన', 'హైదరాబాద్‌లో భారీ వర్షాలు', 'రాష్ట్ర బడ్జెట్‌కు ఆమోదం', 'క్రీడలు: భారత్ ఘన విజయం', 'సినిమా: కొత్త చిత్రం విడుదల', 'రైతులకు శుభవార్త', 'విద్యా రంగంలో సంస్కరణలు', 'అంతర్జాతీయ శిఖరాగ్ర సమావేశం', 'చలికాలం ఆరోగ్య జాగ్రత్తలు', 'సెన్సెక్స్ రికార్డు స్థాయికి'],
  en: ['Chief Minister makes key announcement', 'Heavy rains lash Hyderabad', 'State budget approved', 'Sports: India win convincingly', 'Cinema: new film released', 'Good news for farmers', 'Reforms in education sector', 'International summit begins', 'Winter health precautions', 'Sensex hits record high']
};
const pad = n => String(n).padStart(2, '0');
window.isoOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rnd = seed => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

// Published editions: ~14 months back from today, with a gap every 9th day (no edition).
window.EDS = {};
for (let i = 0; i < 420; i++) {
  const x = new Date(2026, 11, 3 - i);
  if (i % 9 === 5) continue;
  const d = isoOf(x.getFullYear(), x.getMonth(), x.getDate());
  EDS[d] = { n: i === 0 ? 12 : 8 + (hash(d) % 17) };
}
// Admin-only editions (not public): drive dashboard, kanban and review.
window.ADM = [
  { d: '2026-12-06', s: 'uploaded', n: 0 },
  { d: '2026-12-05', s: 'processing', n: 24, p: 62 },
  { d: '2026-12-04', s: 'ready', n: 16 }
];
window.countOf = d => EDS[d]?.n ?? ADM.find(a => a.d === d)?.n ?? 12;
window.headline = (d, p, l) => HEADS[l][(hash(d) + p) % HEADS.te.length];

// Fake newspaper page as an SVG data URI (1000x1500). Real build serves WebP from the CDN.
window.pageSrc = (d, p) => {
  const r = rnd(hash(d) + p * 977), x = new Date(d + 'T00:00:00');
  const MON = ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'];
  const F = "font-family=\"Noto Serif Telugu,Nirmala UI,Gautami,serif\"";
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 1000 1500"><rect width="1000" height="1500" fill="#fbf8f1"/>`;
  let top;
  if (p === 1) {
    s += `<text x="500" y="105" text-anchor="middle" ${F} font-weight="900" font-size="96" fill="#8b1e1e">విశ్వంభర</text>
<rect x="40" y="130" width="920" height="3" fill="#111"/><text x="40" y="162" ${F} font-size="22" fill="#111">${x.getDate()} ${MON[x.getMonth()]} ${x.getFullYear()}</text><text x="960" y="162" text-anchor="end" ${F} font-size="22" fill="#111">తెలుగు దినపత్రిక</text><rect x="40" y="176" width="920" height="1.5" fill="#111"/>`;
    top = 200;
  } else {
    s += `<text x="40" y="52" ${F} font-weight="700" font-size="24" fill="#8b1e1e">విశ్వంభర</text><text x="960" y="52" text-anchor="end" ${F} font-size="22" fill="#111">పేజీ ${p}</text><rect x="40" y="68" width="920" height="2" fill="#111"/>`;
    top = 92;
  }
  s += `<text x="40" y="${top + 62}" ${F} font-weight="900" font-size="60" fill="#111" textLength="920" lengthAdjust="spacingAndGlyphs">${HEADS.te[(hash(d) + p) % 10]}</text>`;
  top += 90;
  s += `<rect x="40" y="${top}" width="920" height="1.5" fill="#111"/>`;
  top += 18;
  for (let c = 0; c < 4; c++) {
    const cx = 40 + c * 235;
    let y = top;
    while (y < 1440) {
      if (r() < 0.28) {
        const h = 120 + r() * 120;
        s += `<rect x="${cx}" y="${y}" width="215" height="${h}" fill="#cfc8b8"/><path d="M${cx} ${y}l215 ${h}M${cx + 215} ${y}L${cx} ${y + h}" stroke="#b7ae9a" stroke-width="2"/>`;
        y += h + 14;
      }
      s += `<rect x="${cx}" y="${y}" width="${150 + r() * 65}" height="16" fill="#111"/>`;
      y += 28;
      const lines = 5 + Math.floor(r() * 9);
      for (let l = 0; l < lines && y < 1440; l++, y += 11) s += `<rect x="${cx}" y="${y}" width="${l === lines - 1 ? 80 + r() * 100 : 215}" height="5" fill="#777"/>`;
      y += 16;
    }
    if (c < 3) s += `<rect x="${cx + 225}" y="${top}" width="1" height="${1440 - top}" fill="#aaa"/>`;
  }
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s + '</svg>');
};
