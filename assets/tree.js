/* Yılbaşı Ağacı — ağaç sahnesi (SVG, koddan çizilmiş)
   drawTree({ entries, myId, total, name, look, say, progress, hero }) → svg string
   entries: [{id, n, s, o}]  s = dal (0 = ağacın dibi → hediye kutusu, total = tepe)
   progress (0-1): oluşturucuda ağacın ne kadarının kurulduğu; verilmezse tam ağaç */
(function () {
  'use strict';
  const W = 600, H = 900, CX = 300;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // süs seçenekleri: renkli toplar + şekiller
  const BALL = { kirmizi: ['#ff7a8f', '#e0244a', '#8e0d2c'], altin: ['#ffe58f', '#f2b400', '#9c6a00'], mavi: ['#9fd0ff', '#2f7ff0', '#16418f'], mor: ['#d6b6ff', '#8a4dff', '#4b1fa3'], yesil: ['#a8f0c0', '#22a95a', '#0f5e31'], pembe: ['#ffc2e3', '#ff5fae', '#a4195f'] };
  const ORN = [
    { id: 'kirmizi', label: 'Kırmızı top' }, { id: 'altin', label: 'Altın top' }, { id: 'mavi', label: 'Mavi top' }, { id: 'mor', label: 'Mor top' }, { id: 'yesil', label: 'Yeşil top' }, { id: 'pembe', label: 'Pembe top' },
    { id: 'yildiz', label: 'Yıldız ⭐' }, { id: 'kalp', label: 'Kalp 💗' }, { id: 'seker', label: 'Şeker kamışı 🍭' }, { id: 'kurabiye', label: 'Kurabiye adam 🍪' }, { id: 'can', label: 'Çan 🔔' }, { id: 'kar', label: 'Kar tanesi ❄️' }
  ];
  window.ORNAMENTS = ORN;
  window.ornLabel = (o) => window.tl('orn.' + o.id, o.label);
  const BULBS = ['#ff4d6d', '#ffd23f', '#3a86ff', '#2fbf71', '#ff8c1a', '#c77dff'];
  const hash = (s) => { let h = 5; for (const c of String(s)) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; };
  const ornOf = (e) => (ORN.some((o) => o.id === e.o) ? e.o : ORN[hash(e.n + e.id) % 6].id);

  // tek bir süs (merkez x,y; boyut r). circle.bb animasyon/merdiven için konum işaretidir.
  function ornament(id, x, y, r, U, letter) {
    let g = '';
    const hook = `<path d="M${x},${y - r - 12} v7" stroke="#d9b23a" stroke-width="2"/>`;
    if (BALL[id]) {
      g = hook + `<rect x="${x - r * .32}" y="${y - r - 6}" width="${r * .64}" height="${Math.max(5, r * .32)}" rx="2" fill="#e6c04a" stroke="#7a5a10" stroke-width="1.4"/>
        <circle class="bb" cx="${x}" cy="${y}" r="${r}" fill="url(#${U}b-${id})" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>
        <path d="M${x - r * .7},${y - r * .05} q${r * .7},${r * .32} ${r * 1.4},0" stroke="rgba(255,255,255,.45)" stroke-width="${Math.max(1.5, r * .13)}" fill="none"/>
        <ellipse cx="${x - r * .36}" cy="${y - r * .42}" rx="${r * .26}" ry="${r * .16}" fill="#fff" opacity=".75" transform="rotate(-30 ${x - r * .36} ${y - r * .42})"/>`;
      if (letter) g += `<text x="${x}" y="${y + r * .38}" font-size="${r * 1.05}" font-weight="800" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width="2.4" paint-order="stroke">${esc(letter)}</text>`;
      return g;
    }
    const bb = `<circle class="bb" cx="${x}" cy="${y}" r="${r}" fill="transparent"/>`;
    const s = r / 20;
    const T = (inner) => `<g transform="translate(${x},${y}) scale(${s.toFixed(3)})">${inner}</g>`;
    switch (id) {
      case 'yildiz': return hook + bb + T('<path d="M0,-24 L7,-8 24,-7 11,4 15,22 0,12 -15,22 -11,4 -24,-7 -7,-8Z" fill="#ffd23f" stroke="#a87400" stroke-width="2.6" stroke-linejoin="round"/><path d="M-4,-10 l3,-7" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>');
      case 'kalp': return hook + bb + T('<path d="M0,20 C-26,2 -22,-20 -8,-20 C-2,-20 0,-14 0,-12 C0,-14 2,-20 8,-20 C22,-20 26,2 0,20Z" fill="#ff4d7e" stroke="#9d1240" stroke-width="2.6"/><ellipse cx="-9" cy="-10" rx="5" ry="3.4" fill="#fff" opacity=".7" transform="rotate(-30 -9 -10)"/>');
      case 'seker': return `<g>${bb}${T('<path d="M6,24 V-8 a10,10 0 0 0 -20,0" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M6,24 V-8 a10,10 0 0 0 -20,0" stroke="#e5383b" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="5 6"/><path d="M6,24 V-8 a10,10 0 0 0 -20,0" stroke="rgba(0,0,0,.25)" stroke-width="11" fill="none" stroke-linecap="round" opacity=".0"/>')}</g>`;
      case 'kurabiye': return hook + bb + T('<circle cy="-12" r="9" fill="#c9823f" stroke="#7a4518" stroke-width="2.4"/><path d="M-6,-3 h12 l10,6 -3,5 -8,-3 v6 l7,11 -5,3 -9,-9 -9,9 -5,-3 7,-11 v-6 l-8,3 -3,-5Z" fill="#c9823f" stroke="#7a4518" stroke-width="2.4" stroke-linejoin="round"/><circle cx="-3" cy="-13" r="1.6" fill="#3b1d08"/><circle cx="3" cy="-13" r="1.6" fill="#3b1d08"/><path d="M-3,-9 q3,2 6,0" stroke="#fff" stroke-width="1.6" fill="none"/><circle cy="2" r="1.8" fill="#e5383b"/><circle cy="8" r="1.8" fill="#2fbf71"/>');
      case 'can': return hook + bb + T('<path d="M-16,12 Q-16,-18 0,-18 Q16,-18 16,12 L20,16 H-20Z" fill="#f2b400" stroke="#8a5d00" stroke-width="2.6" stroke-linejoin="round"/><circle cy="19" r="4.5" fill="#d98e00" stroke="#8a5d00" stroke-width="2"/><path d="M-8,-8 q-3,8 -2,16" stroke="#fff6c2" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-6,-20 q6,-8 12,0" stroke="#e5383b" stroke-width="4" fill="none"/>');
      case 'kar': { const arms = [0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0,-22 V22 M-6,-16 L0,-10 6,-16 M-6,16 L0,10 6,16"/></g>`).join(''); return bb + T(`<g stroke="#4f86c6" stroke-width="7.5" stroke-linecap="round">${arms}</g><g stroke="#f2f9ff" stroke-width="4" stroke-linecap="round">${arms}</g><circle r="4.5" fill="#bfe3ff" stroke="#4f86c6" stroke-width="1.5"/>`); }
    }
    return '';
  }
  window.ornamentSVG = function (id, size = 44) {
    const r = 15, U = 'o' + id;
    return `<svg viewBox="-24 -32 48 58" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><defs>${ballDefs(U)}</defs>${ornament(id, 0, 0, r, U, '')}</svg>`;
  };
  function ballDefs(U) {
    return Object.entries(BALL).map(([k, c]) => `<radialGradient id="${U}b-${k}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="${c[0]}"/><stop offset=".7" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`).join('');
  }

  // ağacın kat geometrisi (yukarıdan aşağı 6 kat)
  const TIERS = Array.from({ length: 6 }, (_, i) => ({ top: 132 + i * 90, bot: 132 + i * 90 + 168, hw: 92 + i * 36 }));
  const coneHW = (y) => { // y'deki yaklaşık yarı genişlik
    const t = TIERS.find((k) => y <= k.bot - 10) || TIERS[5];
    const f = Math.max(0, Math.min(1, (y - t.top) / (t.bot - t.top)));
    return 18 + (t.hw - 18) * Math.pow(f, .85);
  };
  function tierPath(t) {
    // dışa doğru kabarık yanlar + yuvarlak fırfırlı alt kenar
    const n = Math.max(4, Math.round(t.hw / 40)), seg = (2 * t.hw) / n;
    let p = `M${CX - 10},${t.top + 4} Q${CX},${t.top - 8} ${CX + 10},${t.top + 4} C${CX + t.hw * .55},${t.top + 40} ${CX + t.hw * 1.02},${t.bot - 70} ${CX + t.hw},${t.bot}`;
    for (let k = 0; k < n; k++) { const x1 = CX + t.hw - seg * k, x2 = x1 - seg; p += ` Q${(x1 + x2) / 2},${t.bot + 30} ${x2},${t.bot}`; }
    p += ` C${CX - t.hw * 1.02},${t.bot - 70} ${CX - t.hw * .55},${t.top + 40} ${CX - 10},${t.top + 4}Z`;
    return p;
  }

  window.drawTree = function (o) {
    o = o || {};
    const total = Math.max(1, o.total || 12), entries = o.entries || [], myId = o.myId;
    const prog = o.progress == null ? 1 : Math.max(0, Math.min(1, o.progress));
    const U = 't' + (hash(JSON.stringify([total, entries.length, myId, prog, o.name])) % 99999);
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="'Baloo 2',system-ui,sans-serif" class="tree3"><defs>
      <linearGradient id="${U}wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3524"/><stop offset="1" stop-color="#7d4a2c"/></linearGradient>
      <linearGradient id="${U}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1d44"/><stop offset="1" stop-color="#34539a"/></linearGradient>
      <linearGradient id="${U}leaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fbf74"/><stop offset=".6" stop-color="#2c9150"/><stop offset="1" stop-color="#1d7040"/></linearGradient>
      <linearGradient id="${U}wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f5128"/><stop offset=".5" stop-color="#c98447"/><stop offset="1" stop-color="#874b23"/></linearGradient>
      <linearGradient id="${U}floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5e33"/><stop offset="1" stop-color="#6d3f20"/></linearGradient>
      <radialGradient id="${U}glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>
      <radialGradient id="${U}warm" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".35"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
      ${ballDefs(U)}
    </defs>`;
    // ---- oda: ahşap duvar, A çatı kirişleri, pencere, ışık zinciri ----
    s += `<rect width="${W}" height="${H}" fill="url(#${U}wall)"/>`;
    for (let x = 0; x < W; x += 40) s += `<rect x="${x}" y="0" width="3" height="${H}" fill="rgba(0,0,0,.13)"/><rect x="${x + 3}" y="0" width="2" height="${H}" fill="rgba(255,255,255,.05)"/>`;
    s += `<ellipse cx="${CX}" cy="420" rx="330" ry="380" fill="url(#${U}warm)"/>`;
    s += `<path d="M-20,250 L${CX},-40 L${W + 20},250" stroke="#3b2214" stroke-width="34" fill="none"/><path d="M-20,250 L${CX},-40 L${W + 20},250" stroke="#6e4026" stroke-width="22" fill="none"/>`;
    // pencere (sol)
    s += `<g transform="translate(26,330)"><rect x="-10" y="-10" width="132" height="182" rx="12" fill="#5a3218"/><rect width="112" height="162" rx="8" fill="url(#${U}sky)"/>
      <circle cx="80" cy="34" r="13" fill="#fff6d6"/><circle cx="86" cy="30" r="12" fill="#34539a" opacity=".95"/>
      ${Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 37) % 108 + 3}" cy="${(i * 53) % 130 + 8}" r="${1.2 + (i % 3) * .7}" fill="#fff" opacity=".9"/>`).join('')}
      <path d="M0,162 V128 q18,-14 36,-4 q20,-16 40,-2 q18,-10 36,2 V162Z" fill="#eaf3ff"/>
      <path d="M56,0 V162 M0,80 H112" stroke="#5a3218" stroke-width="7"/><rect x="-14" y="158" width="140" height="14" rx="6" fill="#7a4520"/><path d="M-14,160 q35,-12 70,0 q35,-12 70,0 v-4 h-140z" fill="#fff"/></g>`;
    // ışık zinciri (tavan)
    s += `<path d="M0,86 Q150,138 300,96 T600,86" stroke="#24150c" stroke-width="2.5" fill="none"/>`;
    for (let i = 0; i <= 14; i++) { const t = i / 14, x = t * W, y = 86 + Math.sin(t * Math.PI * 2) * -20 + 20 * Math.sin(t * Math.PI); s += `<circle class="bulb" cx="${x}" cy="${y + 8}" r="11" fill="url(#${U}glow)"/><circle class="bulb" cx="${x}" cy="${y + 8}" r="5.5" fill="${BULBS[i % BULBS.length]}"/>`; }
    // zemin + halı
    s += `<rect x="0" y="790" width="${W}" height="${H - 790}" fill="url(#${U}floor)"/>`;
    for (let y = 800; y < H; y += 26) s += `<path d="M0,${y} H${W}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`;
    s += `<ellipse cx="${CX}" cy="852" rx="270" ry="40" fill="#b3263a"/><ellipse cx="${CX}" cy="852" rx="226" ry="34" fill="none" stroke="#f5d06b" stroke-width="3" stroke-dasharray="10 8"/>`;
    // ---- ağaç ----
    const shown = Math.max(0, Math.ceil(prog * 6 - 1e-9));
    s += `<g class="trunk"><rect x="${CX - 26}" y="${TIERS[5].bot - 10}" width="52" height="56" fill="#6b3b1c" stroke="#2b1a12" stroke-width="4"/>
      <path d="M${CX - 84},${TIERS[5].bot + 36} H${CX + 84} L${CX + 72},${TIERS[5].bot + 104} H${CX - 72}Z" fill="url(#${U}wood)" stroke="#3a2010" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M${CX - 80},${TIERS[5].bot + 56} H${CX + 80} M${CX - 75},${TIERS[5].bot + 88} H${CX + 75}" stroke="#4a4a52" stroke-width="7"/>
      <ellipse cx="${CX}" cy="${TIERS[5].bot + 36}" rx="86" ry="12" fill="#5e3416" stroke="#3a2010" stroke-width="4"/></g>`;
    for (let i = 5; i >= 0; i--) {
      const t = TIERS[i], on = (5 - i) < shown;
      s += `<g class="tl${on ? '' : ' off'}" style="--d:${((5 - i) * .12).toFixed(2)}s">`;
      s += `<path d="${tierPath(t)}" fill="#124a2b" transform="translate(0,9)"/><path d="${tierPath(t)}" fill="url(#${U}leaf)" stroke="#10402a" stroke-width="5" stroke-linejoin="round"/>`;
      s += `<path d="M${CX - t.hw * .82},${t.bot - 6} Q${CX},${t.bot + 14} ${CX + t.hw * .82},${t.bot - 6}" stroke="#1a6a3c" stroke-width="10" fill="none" stroke-linecap="round" opacity=".55"/>`;
      s += `<path d="M${CX - t.hw * .5},${t.bot - 40} Q${CX - t.hw * .2},${t.bot - 22} ${CX - t.hw * .05},${t.bot - 34}" stroke="#7fe0a0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".45"/>`;
      // boncuk zinciri
      if (i > 0) { const y1 = t.top + 70, y2 = t.bot - 22; let b = ''; for (let k = 0; k <= 16; k++) { const f = k / 16, x = CX - t.hw * .78 + f * t.hw * 1.56, y = y1 + (y2 - y1) * f + Math.sin(f * Math.PI) * 18; b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#fff7d6" opacity=".9"/>`; } s += b; }
      // ışıklar
      const n = Math.max(5, Math.round(t.hw / 22));
      for (let k = 0; k <= n; k++) { const x = CX - t.hw + 12 + ((2 * t.hw - 24) / n) * k, y = t.bot - 8 + (k % 2 ? 7 : -2); const c = BULBS[(k + i) % BULBS.length]; s += `<circle class="bulb" cx="${x.toFixed(1)}" cy="${y}" r="10" fill="url(#${U}glow)"/><circle class="bulb" cx="${x.toFixed(1)}" cy="${y}" r="5" fill="${c}" stroke="#fff" stroke-width="1.4"/>`; }
      s += '</g>';
    }
    // yıldız
    if (prog >= 1) s += `<g class="tstar"><circle cx="${CX}" cy="118" r="58" fill="url(#${U}glow)"/><path transform="translate(${CX},118)" d="M0,-40 L12,-13 41,-12 18,7 26,37 0,20 -26,37 -18,7 -41,-12 -12,-13Z" fill="#ffd23f" stroke="#a87400" stroke-width="3.5" stroke-linejoin="round"/><path transform="translate(${CX},118)" d="M-6,-18 l5,-12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`;

    // ---- süsler (dallar) ----
    if (prog >= 1) {
      const byLvl = {}; entries.forEach((e) => { (byLvl[e.s] = byLvl[e.s] || []).push(e); });
      const yTop = 196, yBot = 716;
      const yOf = (L) => (total <= 1 ? yTop : yBot - ((L - 1) / (total - 1)) * (yBot - yTop));
      const band = total > 1 ? (yBot - yTop) / (total - 1) : 60;
      const R = Math.max(9, Math.min(17, band * .42));
      for (let L = 1; L <= total; L++) {
        const y = yOf(L), half = Math.max(22, coneHW(y) - 26);
        // dal etiketi (solda)
        const tag = L === total ? window.t('tree.top') : window.t('tree.branch', { n: L }), tw = tag.length * 6.4 + 14, tx = CX - coneHW(y) - tw - 4;
        if (band >= 22 || L % 2 === 0 || L === total) s += `<g class="lvltag"><path d="M${tx},${y - 9} h${tw} l7,9 -7,9 h-${tw}z" fill="${L === total ? '#f2b400' : '#d7263d'}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/><text x="${tx + tw / 2}" y="${y + 4.5}" font-size="12" font-weight="800" text-anchor="middle" fill="#fff">${tag}</text></g>`;
        const list = (byLvl[L] || []).slice().sort((a, b) => (a.id === myId ? -1 : b.id === myId ? 1 : a.t - b.t));
        if (!list.length) { // kilitli boş yer
          const x = CX + (L % 2 ? 1 : -1) * Math.min(half * .45, 60);
          s += `<g class="ghost"><path d="M${x},${y - R - 10} v6" stroke="#d9b23a" stroke-width="2" opacity=".7"/><circle cx="${x}" cy="${y}" r="${R}" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".75"/><text x="${x}" y="${y + R * .42}" font-size="${R * 1.1}" font-weight="800" text-anchor="middle" fill="#fff" opacity=".85">?</text></g>`;
          continue;
        }
        const cap = Math.max(1, Math.floor((2 * half) / (R * 2 + 5)));
        const showN = list.length > cap ? cap - 1 : list.length;
        const items = list.slice(0, showN).map((e) => ({ e })); if (list.length > cap) items.push({ more: list.length - showN });
        const n = items.length;
        items.forEach((it, j) => {
          const x = n === 1 ? CX + (L % 2 ? 18 : -18) : CX - half + R + (j * (2 * half - 2 * R)) / (n - 1), yy = y + (j % 2 ? 5 : -3);
          if (it.more) { s += `<g class="orn more"><circle cx="${x}" cy="${yy}" r="${R}" fill="#fff8ec" stroke="#2b1a12" stroke-width="2"/><text x="${x}" y="${yy + R * .36}" font-size="${R * .9}" font-weight="800" text-anchor="middle" fill="#2b1a12">+${it.more}</text></g>`; return; }
          const e = it.e, me = e.id === myId, r = me ? R * 1.55 : R;
          s += `<g class="orn${me ? ' me' : ''}" data-n="${esc(e.n)}" data-s="${e.s}">${me ? `<circle cx="${x}" cy="${yy}" r="${r + 14}" fill="url(#${U}glow)"/>` : ''}${ornament(ornOf(e), x, yy, r, U, (e.n || '?').trim().charAt(0).toLocaleUpperCase(window.t('tree.upper')))}${me ? `<g><rect x="${x - 44}" y="${yy + r + 4}" width="88" height="22" rx="11" fill="#fff" stroke="#d7263d" stroke-width="2"/><text x="${x}" y="${yy + r + 20}" font-size="13" font-weight="800" text-anchor="middle" fill="#2a1d15">${esc(e.n.length > 10 ? e.n.slice(0, 9) + '…' : e.n)}</text></g>` : ''}</g>`;
        });
      }
      // ağacın dibi: isimli hediye kutuları
      const gifts = (byLvl[0] || []).slice().sort((a, b) => (a.id === myId ? -1 : b.id === myId ? 1 : a.t - b.t));
      const GC = [['#d7263d', '#ffd23f'], ['#3a86ff', '#fff'], ['#2fbf71', '#d7263d'], ['#8a4dff', '#ffd23f'], ['#ff8c1a', '#fff'], ['#ff5fae', '#fff']];
      const slots = [[150, 846], [450, 850], [74, 872], [526, 876], [205, 886], [395, 888], [300, 896]];
      const gShow = gifts.length > slots.length ? slots.length - 1 : gifts.length;
      gifts.slice(0, gShow).forEach((e, i) => {
        const [x, y] = slots[i], me = e.id === myId, w = me ? 74 : 60, h = me ? 50 : 40, c = GC[hash(e.n + e.id) % GC.length];
        s += `<g class="orn gift${me ? ' me' : ''}" data-n="${esc(e.n)}" data-s="0"><circle class="bb" cx="${x}" cy="${y - h / 2}" r="${h / 2}" fill="transparent"/>
          <rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="5" fill="${c[0]}" stroke="#2b1a12" stroke-width="3"/><rect x="${x - 5}" y="${y - h}" width="10" height="${h}" fill="${c[1]}"/>
          <path d="M${x},${y - h} q-16,-16 -19,0 z M${x},${y - h} q16,-16 19,0 z" fill="${c[1]}" stroke="#2b1a12" stroke-width="2"/>
          <rect x="${x - w / 2 - 4}" y="${y - h * .62}" width="${w + 8}" height="17" rx="5" fill="#fff8ec" stroke="#2b1a12" stroke-width="1.5"/><text x="${x}" y="${y - h * .62 + 12.5}" font-size="11.5" font-weight="800" text-anchor="middle" fill="#2a1d15">${esc(e.n.length > 9 ? e.n.slice(0, 8) + '…' : e.n)}</text></g>`;
      });
      if (gifts.length > gShow) { const [x, y] = slots[gShow]; s += `<g class="orn more"><circle cx="${x}" cy="${y - 20}" r="20" fill="#fff8ec" stroke="#2b1a12" stroke-width="2"/><text x="${x}" y="${y - 15}" font-size="15" font-weight="800" text-anchor="middle" fill="#2b1a12">+${gifts.length - gShow}</text></g>`; }
    }
    // ---- sahibin karakteri + konuşma balonu ----
    if (o.look && window.charSVG) {
      const ch = window.charSVG(o.look, { mood: o.mood || 'happy', prop: 'santa' }).replace(/<svg[^>]*>/, `<svg x="470" y="668" width="122" height="168" viewBox="-4 -8 228 288">`);
      s += `<g class="owner">${ch}</g>`;
      if (o.say) {
        const t = String(o.say); const lines = []; let line = '';
        t.split(' ').forEach((w) => { if ((line + ' ' + w).trim().length > 16 && line) { lines.push(line); line = w; } else line = (line + ' ' + w).trim(); }); if (line) lines.push(line);
        const bh = lines.length * 19 + 16, bw = 168, bx = 424, by = 668 - bh;
        s += `<g class="sayb"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="#fff" stroke="#2b1a12" stroke-width="3"/><path d="M${bx + 118},${by + bh - 1.5} l10,16 6,-16z" fill="#fff" stroke="#2b1a12" stroke-width="3" stroke-linejoin="round"/><rect x="${bx + 116}" y="${by + bh - 4}" width="20" height="5" fill="#fff"/>
          ${lines.map((l, i) => `<text x="${bx + bw / 2}" y="${by + 25 + i * 19}" font-size="15" font-weight="800" text-anchor="middle" fill="#2a1d15">${esc(l)}</text>`).join('')}</g>`;
      }
    }
    // ---- başlık kurdelesi ----
    if (o.name) {
      const title = o.title || window.t('tree.who', { name: o.name });
      const tw = Math.min(560, title.length * 11.5 + 60);
      s += `<g class="ribbon"><path d="M${CX - tw / 2 - 26},26 h26 v40 h-26 l12,-20z" fill="#9d1a2c"/><path d="M${CX + tw / 2 + 26},26 h-26 v40 h26 l-12,-20z" fill="#9d1a2c"/>
        <rect x="${CX - tw / 2}" y="16" width="${tw}" height="44" rx="8" fill="#d7263d" stroke="#7a0f1d" stroke-width="3"/><text x="${CX}" y="46" font-size="21" font-weight="800" text-anchor="middle" fill="#fff">${esc(title)}</text></g>`;
    }
    return s + '</svg>';
  };
})();
