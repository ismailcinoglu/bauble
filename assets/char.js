/* Parametrik karikatür karakteri (ten, saç, sakal, gözlük, kıyafet; ruh hâli ve aksesuarlar).
   charSVG(look, {mood, prop, outfit, arms}) -> svg string
   Tüm değerler beyaz listeden gelir; ham kullanıcı metni SVG'ye girmez. */
(function () {
  const W = typeof window !== 'undefined' ? window : globalThis;

  /* ---------- seçenek listeleri ---------- */
  const OPTS = {
    skin: [
      { id: 'porselen', label: 'Açık', c: '#fbdcc4', d: '#e8bfa3' },
      { id: 'orta', label: 'Doğal', c: '#f2c6a0', d: '#e0a985' },
      { id: 'bugday', label: 'Buğday', c: '#e2ac80', d: '#c98f63' },
      { id: 'bal', label: 'Bal', c: '#c88c5e', d: '#a9714a' },
      { id: 'esmer', label: 'Esmer', c: '#9a6340', d: '#7d4c2e' },
      { id: 'koyu', label: 'Koyu', c: '#6b4129', d: '#52301e' }
    ],
    hair: [
      { id: 'kisa', label: 'Kısa ✂️' },
      { id: 'uzun', label: 'Uzun 💇‍♀️' },
      { id: 'kivircik', label: 'Kıvırcık 🌀' },
      { id: 'topuz', label: 'Topuz 🎀' },
      { id: 'kel', label: 'Kel 🥚' },
      { id: 'dalgali', label: 'Dalgalı 🌊' }
    ],
    hairColor: [
      { id: 'siyah', label: 'Siyah', c: '#1a1714' },
      { id: 'kahve', label: 'Kahve', c: '#3a281d' },
      { id: 'kumral', label: 'Kumral', c: '#7a5230' },
      { id: 'sari', label: 'Sarı', c: '#e3b84f' },
      { id: 'kizil', label: 'Kızıl', c: '#b4441f' },
      { id: 'gri', label: 'Gri / Beyaz', c: '#c9ccd2' },
      { id: 'pembe', label: 'Pembe', c: '#ec6fa7' },
      { id: 'mavi', label: 'Mavi', c: '#3a7bd5' }
    ],
    beard: [
      { id: 'yok', label: 'Yok' },
      { id: 'kirli', label: 'Kirli sakal' },
      { id: 'sakal', label: 'Sakal 🧔' },
      { id: 'biyik', label: 'Bıyık 👨' }
    ],
    glasses: [
      { id: 'yok', label: 'Yok' },
      { id: 'yuvarlak', label: 'Yuvarlak 👓' },
      { id: 'kare', label: 'Kare' },
      { id: 'kalin', label: 'Kalın 🤓' }
    ],
    outfit: [
      { id: 'hoodie', label: 'Kapüşonlu 🧥' },
      { id: 'tee', label: 'Tişört 👕' },
      { id: 'suit', label: 'Takım elbise 🤵' },
      { id: 'kazak', label: 'Yılbaşı kazağı 🎄' },
      { id: 'elbise', label: 'Elbise 👗' }
    ],
    outfitColor: [
      { id: 'antrasit', label: 'Antrasit', c: '#2b2f33' },
      { id: 'zeytin', label: 'Zeytin', c: '#4f5d2f' },
      { id: 'kirmizi', label: 'Kırmızı', c: '#c62839' },
      { id: 'yesil', label: 'Yeşil', c: '#2f8f5b' },
      { id: 'lacivert', label: 'Lacivert', c: '#23356b' },
      { id: 'mor', label: 'Mor', c: '#7a4fc2' },
      { id: 'hardal', label: 'Hardal', c: '#d9a21b' },
      { id: 'pembe', label: 'Pembe', c: '#e86fa0' }
    ],
    lashes: [{ id: 'yok', label: 'Yok' }, { id: 'var', label: 'Kirpik' }],
    lips: [{ id: 'yok', label: 'Yok' }, { id: 'ruj', label: 'Ruj 💄' }]
  };
  const DEFAULT = {
    skin: 'orta', hair: 'dalgali', hairColor: 'siyah', beard: 'yok', glasses: 'yuvarlak',
    outfit: 'kazak', outfitColor: 'lacivert', lashes: 'yok', lips: 'yok'
  };
  const MOODS = ['happy', 'wink', 'sad', 'cry', 'shock', 'facepalm', 'angry', 'cool', 'dance', 'love', 'sleep', 'proud', 'neutral'];
  const PROPS = ['santa', 'kavuk', 'crown', 'pilot', 'headphones', 'phone', 'solder', 'tea', 'orange', 'flag', 'none'];
  const HATS = ['santa', 'kavuk', 'crown', 'pilot'];

  W.CHAR_OPTS = OPTS;
  W.DEFAULT_LOOK = Object.assign({}, DEFAULT);

  const find = (key, id) => OPTS[key].find(o => o.id === id);
  const has = (key, id) => typeof id === 'string' && !!find(key, id);

  W.cleanLook = function (look) {
    const src = look && typeof look === 'object' ? look : {};
    const out = {};
    Object.keys(DEFAULT).forEach(k => { out[k] = has(k, src[k]) ? src[k] : DEFAULT[k]; });
    return out;
  };
  W.randomLook = function () {
    const out = {};
    Object.keys(DEFAULT).forEach(k => {
      const l = OPTS[k];
      out[k] = l[Math.floor(Math.random() * l.length)].id;
    });
    return out;
  };

  /* ---------- renk yardımcıları ---------- */
  function rgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
  function hex(a) { return '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  // amt>0 beyaza, amt<0 siyaha doğru karıştırır
  function shade(h, amt) {
    const t = amt >= 0 ? 255 : 0, k = Math.abs(amt);
    return hex(rgb(h).map(v => v + (t - v) * k));
  }
  function lum(h) { const [r, g, b] = rgb(h); return 0.3 * r + 0.59 * g + 0.11 * b; }

  /* ---------- gözler ---------- */
  function eyes(mood, P) {
    const L = 88, R = 132, Y = 100, B = P.brow, ink = '#2a1d15';
    const la = P.lashes;
    const brow = (dy1, dy2, tilt) =>
      `<path d="M${L - 13},${Y - 16 + dy1} Q${L},${Y - 22 + dy1 - tilt} ${L + 12},${Y - 16 + dy2}" stroke="${B}" stroke-width="5.5" fill="none" stroke-linecap="round"/>
       <path d="M${R - 12},${Y - 16 + dy2} Q${R},${Y - 22 + dy1 - tilt} ${R + 13},${Y - 16 + dy1}" stroke="${B}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
    const fl = d => la ? `<path d="${d}" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : '';
    const dot = (x, y, r = 5.2) => {
      const s = x < 110 ? -1 : 1;
      return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 1}" fill="${ink}"/><circle cx="${x + 1.8}" cy="${y - 2}" r="1.6" fill="#fff"/>` +
        fl(`M${x - r - .5},${y - r + 2} Q${x},${y - r - 3} ${x + r + .5},${y - r + 2} M${x + s * (r - .5)},${y - r + 1} l${s * 4},-3 M${x + s * (r - 2.5)},${y - r - .5} l${s * 3.5},-4.5`);
    };
    const arc = (x, y) => {
      const s = x < 110 ? -1 : 1;
      return `<path d="M${x - 8},${y + 2} Q${x},${y - 7} ${x + 8},${y + 2}" stroke="${ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>` +
        fl(`M${x + s * 7},${y + .5} l${s * 4.5},-3.5 M${x + s * 8},${y + 2.5} l${s * 4.5},1.5`);
    };
    const closed = (x, y) => {
      const s = x < 110 ? -1 : 1;
      return `<path d="M${x - 8},${y} Q${x},${y + 5} ${x + 8},${y}" stroke="${ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
        fl(`M${x + s * 7},${y + 1.5} l${s * 3.5},3.5 M${x + s * 4.5},${y + 3} l${s * 2.5},4 M${x + s * 8},${y} l${s * 4.5},1.5`);
    };
    switch (mood) {
      case 'happy': case 'dance': case 'proud': return brow(-2, -2, 2) + arc(L, Y) + arc(R, Y);
      case 'wink': return brow(-3, 0, 2) + arc(L, Y) + closed(R, Y);
      case 'sad': return brow(4, -4, -4) + dot(L, Y + 2, 4.5) + dot(R, Y + 2, 4.5);
      case 'cry': return brow(5, -5, -5) + closed(L, Y + 1) + closed(R, Y + 1) +
        `<path d="M${L - 4},${Y + 6} q-3,12 0,20 q3,-8 0,-20Z" fill="#7cc6ff" class="tear"/><path d="M${R + 4},${Y + 6} q-3,12 0,20 q3,-8 0,-20Z" fill="#7cc6ff" class="tear t2"/>`;
      case 'shock': return brow(-8, -8, 4) +
        `<circle cx="${L}" cy="${Y}" r="8" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="${R}" cy="${Y}" r="8" fill="#fff" stroke="${ink}" stroke-width="2"/>` +
        dot(L, Y, 3.4).replace(/<path[^>]*\/>/g, '') + dot(R, Y, 3.4).replace(/<path[^>]*\/>/g, '') +
        fl(`M${L - 7},${Y - 4} l-4,-3.5 M${L - 5},${Y - 6.5} l-2.5,-4.5 M${R + 7},${Y - 4} l4,-3.5 M${R + 5},${Y - 6.5} l2.5,-4.5`);
      case 'angry': return `<path d="M${L - 13},${Y - 20} L${L + 12},${Y - 12}" stroke="${B}" stroke-width="6" stroke-linecap="round"/><path d="M${R + 13},${Y - 20} L${R - 12},${Y - 12}" stroke="${B}" stroke-width="6" stroke-linecap="round"/>` + dot(L, Y + 1, 4.5) + dot(R, Y + 1, 4.5);
      case 'love': return brow(-3, -3, 2) + [L, R].map(x => `<path d="M${x},${Y + 7} l-9,-9 a5,5 0 0 1 9,-5 a5,5 0 0 1 9,5z" fill="#ff4d6d"/>`).join('');
      case 'sleep': return brow(2, 2, 0) + closed(L, Y + 2) + closed(R, Y + 2);
      case 'cool': return brow(-2, -2, 2) + `<path d="M${L - 17},${Y - 8} h34 v10 q-2,10 -15,10 q-13,0 -17,-10z M${R - 17},${Y - 8} h34 v10 q-4,10 -17,10 q-13,0 -15,-10z" fill="#1b1b1f"/><path d="M${L + 17},${Y - 6} h10" stroke="#1b1b1f" stroke-width="4"/><path d="M${L - 10},${Y - 4} l8,0" stroke="#666" stroke-width="2"/>`;
      case 'facepalm': return brow(4, 4, -2) + closed(R, Y + 1);
      default: return brow(0, 0, 2) + dot(L, Y) + dot(R, Y);
    }
  }

  /* ---------- gözlük ---------- */
  function glasses(type, mood) {
    if (type === 'yok' || mood === 'cool' || mood === 'love') return '';
    const L = 88, R = 132, Y = 100;
    const temples = c => `<path d="M${L - 14},${Y - 2} L52,${Y - 4} M${R + 14},${Y - 2} L168,${Y - 4}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
    const lens = 'fill="rgba(190,225,255,.18)"';
    if (type === 'yuvarlak') {
      return `<g>${temples('#3b3b44')}<circle cx="${L}" cy="${Y}" r="14.5" ${lens} stroke="#3b3b44" stroke-width="3"/><circle cx="${R}" cy="${Y}" r="14.5" ${lens} stroke="#3b3b44" stroke-width="3"/><path d="M${L + 14},${Y - 2} Q110,${Y - 8} ${R - 14},${Y - 2}" stroke="#3b3b44" stroke-width="3" fill="none"/><path d="M${L - 8},${Y - 8} q4,-4 9,-4" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
    }
    if (type === 'kare') {
      return `<g>${temples('#2b4a7a')}<rect x="${L - 16}" y="${Y - 12}" width="32" height="25" rx="5" ${lens} stroke="#2b4a7a" stroke-width="3"/><rect x="${R - 16}" y="${Y - 12}" width="32" height="25" rx="5" ${lens} stroke="#2b4a7a" stroke-width="3"/><path d="M${L + 16},${Y - 4} h${R - L - 32}" stroke="#2b4a7a" stroke-width="3"/></g>`;
    }
    return `<g>${temples('#15151a')}<rect x="${L - 17}" y="${Y - 13}" width="34" height="27" rx="8" ${lens} stroke="#15151a" stroke-width="6"/><rect x="${R - 17}" y="${Y - 13}" width="34" height="27" rx="8" ${lens} stroke="#15151a" stroke-width="6"/><path d="M${L + 17},${Y - 4} h${R - L - 34}" stroke="#15151a" stroke-width="6"/></g>`;
  }

  /* ---------- ağız ---------- */
  function mouth(mood, rj) {
    const Y = 145, M = rj ? '#d6336c' : '#7a2a2a', D = '#7a2a2a', sw = rj ? 5.4 : 4;
    const ring = rj ? ` stroke="${M}" stroke-width="3" stroke-linejoin="round"` : '';
    switch (mood) {
      case 'happy': case 'dance': case 'love': case 'proud':
        return `<path d="M96,${Y - 2} Q110,${Y + 16} 124,${Y - 2} Z" fill="${D}"${ring}/><path d="M100,${Y + 5} Q110,${Y + 11} 120,${Y + 5}" fill="#ff8a8a"/>`;
      case 'wink': case 'cool': return `<path d="M98,${Y} Q112,${Y + 9} 126,${Y - 3}" stroke="${M}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      case 'sad': case 'cry': return `<path d="M98,${Y + 7} Q110,${Y - 3} 122,${Y + 7}" stroke="${M}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      case 'shock': return `<ellipse cx="110" cy="${Y + 5}" rx="8" ry="11" fill="${D}"${rj ? ` stroke="${M}" stroke-width="3"` : ''}/>`;
      case 'angry': return `<path d="M98,${Y + 4} L122,${Y + 4}" stroke="${M}" stroke-width="${rj ? 6 : 4.5}" stroke-linecap="round"/>`;
      case 'sleep': return `<ellipse cx="110" cy="${Y + 3}" rx="5" ry="4" fill="${D}"${rj ? ` stroke="${M}" stroke-width="2.4"` : ''}/>`;
      default: return `<path d="M100,${Y} Q110,${Y + 7} 120,${Y}" stroke="${M}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
    }
  }

  /* ---------- saç ---------- */
  function circ(list, c) {
    const edge = shade(c, -.18);
    return list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="${edge}"/>`).join('') +
      list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
  }
  function hairBack(style, c) {
    switch (style) {
      case 'uzun':
        return `<path d="M46,96 Q38,24 110,22 Q182,24 174,96 L172,150 Q176,188 160,198 Q140,202 132,178 L88,178 Q80,202 60,198 Q44,188 48,150Z" fill="${c}"/>
          <path d="M56,130 Q54,168 62,190 M164,130 Q166,168 158,190" stroke="${shade(c, -.18)}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".6"/>`;
      case 'dalgali':
        return `<path d="M46,96 Q36,24 110,22 Q184,24 174,96 Q184,138 170,166 Q158,184 142,168 L78,168 Q62,184 50,166 Q36,138 46,96Z" fill="${c}"/>`;
      case 'kivircik':
        return circ([[48, 82, 17], [42, 106, 15], [46, 128, 12], [172, 82, 17], [178, 106, 15], [174, 128, 12],
          [58, 52, 19], [80, 36, 20], [110, 30, 22], [140, 36, 20], [162, 52, 19]], c);
      default: return '';
    }
  }
  function hairFront(style, c) {
    const hl = lum(c) > 150 ? '#fff' : shade(c, .22);
    switch (style) {
      case 'kisa':
        return `<path d="M50,92 Q46,36 104,28 Q160,24 170,84 Q164,62 150,56 Q140,48 124,52 Q110,46 96,52 Q74,48 60,62 Q52,74 50,92Z" fill="${c}"/>
          <path d="M74,56 Q96,40 120,46" stroke="${hl}" stroke-width="3" fill="none" opacity=".6"/>`;
      case 'uzun':
        return `<path d="M50,102 Q42,34 108,28 Q172,30 170,102 Q168,68 140,56 Q116,72 86,58 Q60,70 50,102Z" fill="${c}"/>
          <path d="M78,46 Q100,36 126,42" stroke="${hl}" stroke-width="3" fill="none" opacity=".55"/>`;
      case 'dalgali':
        return `<path d="M50,100 Q44,34 108,28 Q172,30 170,100 Q164,70 148,64 Q136,52 120,64 Q104,50 88,64 Q70,56 60,72 Q52,82 50,100Z" fill="${c}"/>
          <path d="M76,46 Q100,36 126,42" stroke="${hl}" stroke-width="3" fill="none" opacity=".55"/>`;
      case 'kivircik':
        return circ([[66, 62, 12], [86, 52, 13], [108, 48, 13], [130, 52, 13], [152, 62, 12], [58, 78, 9], [162, 78, 9]], c);
      case 'topuz':
        return `<circle cx="110" cy="20" r="19" fill="${shade(c, -.18)}"/><circle cx="110" cy="20" r="17" fill="${c}"/>
          <path d="M100,12 Q110,6 120,12" stroke="${hl}" stroke-width="2.5" fill="none" opacity=".6"/>
          <path d="M50,94 Q46,34 110,28 Q174,34 170,94 Q162,62 110,58 Q58,62 50,94Z" fill="${c}"/>
          <path d="M76,52 Q96,40 120,44" stroke="${hl}" stroke-width="3" fill="none" opacity=".55"/>`;
      case 'kel':
        return `<path d="M52,86 Q44,98 50,116 Q57,102 58,88Z M168,86 Q176,98 170,116 Q163,102 162,88Z" fill="${c}"/>
          <path d="M84,42 Q104,34 124,40" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>`;
      default: return '';
    }
  }

  /* ---------- sakal / bıyık ---------- */
  function beardShape(type, P) {
    if (type === 'yok') return '';
    const full = `<path d="M50,108 Q48,154 80,168 Q110,182 140,168 Q172,154 170,108 Q166,130 152,136 Q140,132 128,134 L92,134 Q80,132 68,136 Q54,130 50,108Z" fill="${P.beard}" opacity="${type === 'kirli' ? .35 : .93}"/>`;
    const mous = `<path d="M86,132 Q98,123 110,128 Q122,123 134,132 Q126,139 110,134 Q94,139 86,132Z" fill="${P.mous}"/>`;
    if (type === 'kirli') return full;
    if (type === 'sakal') return full + mous;
    return mous;
  }

  /* ---------- gövde ---------- */
  function body(outfit, mood, armsUp, P) {
    const dress = outfit === 'elbise';
    const legC = dress ? P.skin : '#1c1c1c';
    const acc = P.shoe;
    const legs = `
      <path d="M78,222 q-6,26 0,34 h24 q4,-14 2,-34z" fill="${legC}"/><path d="M118,222 q-2,20 2,34 h24 q6,-8 0,-34z" fill="${legC}"/>
      ${dress ? '' : '<path d="M82,232 l10,6 M86,244 l8,-4 M124,230 l9,5 M126,246 l10,-3" stroke="#f2f2f2" stroke-width="2.2" stroke-linecap="round"/>'}
      <g class="jordan"><path d="M70,256 h38 q6,0 6,8 v4 h-48 q0,-12 4,-12z" fill="#fff" stroke="#333" stroke-width="1.6"/><path d="M76,256 h18 l8,8 h-26z" fill="${acc}"/><rect x="66" y="266" width="48" height="5" rx="2" fill="${acc}"/></g>
      <g class="jordan"><path d="M112,256 h38 q4,0 4,12 h-48 v-4 q0,-8 6,-8z" fill="#fff" stroke="#333" stroke-width="1.6"/><path d="M126,256 h18 l-8,8 h-18z" fill="${acc}"/><rect x="106" y="266" width="48" height="5" rx="2" fill="${acc}"/></g>`;
    const c = P.oc;
    let torso, sleeve = c;
    if (outfit === 'suit') {
      const s = P.suit, lap = shade(s, -.3);
      sleeve = s;
      torso = `<path d="M40,232 Q34,168 70,156 L150,156 Q186,168 180,232 Z" fill="${s}"/>
        <path d="M92,156 L110,206 L128,156 Z" fill="#eef4ff"/><path d="M104,166 L116,166 L112,216 L110,222 L108,216Z" fill="${P.tie}"/>
        <path d="M92,156 L104,190 L84,176Z M128,156 L116,190 L136,176Z" fill="${lap}"/>`;
    } else if (outfit === 'tee') {
      torso = `<path d="M40,232 Q34,168 72,156 L148,156 Q186,168 180,232 Z" fill="${c}"/><path d="M92,156 Q110,170 128,156" stroke="${shade(c, -.25)}" stroke-width="5" fill="none"/>`;
    } else if (outfit === 'kazak') {
      let zig = 'M46,190', zig2 = 'M44,204';
      for (let i = 0; i < 11; i++) { const x = 46 + (i + 1) * 12; zig += ` L${x - 6},${i % 2 ? 190 : 182} L${x},190`; zig2 += ` L${46 + (i + 1) * 12 - 6},${i % 2 ? 204 : 212} L${44 + (i + 1) * 12},204`; }
      const flake = (x, y) => `<path d="M${x - 4},${y} h8 M${x},${y - 4} v8 M${x - 3},${y - 3} l6,6 M${x - 3},${y + 3} l6,-6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>`;
      torso = `<path d="M40,232 Q34,168 72,156 L148,156 Q186,168 180,232 Z" fill="${c}"/>
        <path d="M92,156 Q110,170 128,156" stroke="${shade(c, -.25)}" stroke-width="5" fill="none"/>
        <rect x="41" y="186" width="138" height="22" fill="#fff" opacity=".12"/>
        <path d="${zig}" stroke="#fff" stroke-width="3.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="${zig2}" stroke="#fff" stroke-width="3.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
        ${flake(70, 197)}${flake(110, 197)}${flake(150, 197)}${flake(90, 222)}${flake(130, 222)}`;
    } else if (dress) {
      torso = `<path d="M50,198 Q36,166 72,156 L148,156 Q184,166 170,198 Z" fill="${c}"/>
        <path d="M52,194 L168,194 Q196,222 202,240 Q110,254 18,240 Q24,222 52,194Z" fill="${c}"/>
        <path d="M18,240 Q110,254 202,240" stroke="${shade(c, -.25)}" stroke-width="3" fill="none"/>
        <rect x="50" y="190" width="120" height="9" rx="4" fill="${shade(c, -.25)}"/>
        <path d="M88,156 Q110,180 132,156Z" fill="${P.skin}"/><path d="M88,156 Q110,180 132,156" stroke="${shade(c, -.25)}" stroke-width="3" fill="none"/>
        <path d="M70,210 Q66,226 62,238 M110,204 V246 M150,210 Q154,226 158,238" stroke="${shade(c, -.14)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    } else {
      const hood = shade(c, .2);
      torso = `<path d="M40,232 Q34,168 72,154 L148,154 Q186,168 180,232 Z" fill="${c}"/>
        <path d="M110,170 V230" stroke="${shade(c, -.4)}" stroke-width="3"/>
        <path d="M66,160 Q110,188 154,160 Q150,148 110,148 Q70,148 66,160Z" fill="${hood}"/>
        <path d="M100,176 v18 M120,176 v18" stroke="${shade(hood, .3)}" stroke-width="3" stroke-linecap="round"/>`;
    }
    const sk = P.skin;
    let arms;
    if (armsUp || mood === 'dance' || mood === 'proud') {
      arms = `<g class="arm-l"><path d="M48,184 Q24,150 26,118" stroke="${sleeve}" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="26" cy="112" r="11" fill="${sk}"/></g>
              <g class="arm-r"><path d="M172,184 Q196,150 194,118" stroke="${sleeve}" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="194" cy="112" r="11" fill="${sk}"/></g>`;
    } else if (mood === 'facepalm') {
      arms = `<path d="M48,190 Q34,226 54,236" stroke="${sleeve}" stroke-width="22" stroke-linecap="round" fill="none"/>
              <path d="M170,196 Q160,150 132,120" stroke="${sleeve}" stroke-width="22" stroke-linecap="round" fill="none"/>`;
    } else {
      arms = `<path d="M48,184 Q30,214 50,236" stroke="${sleeve}" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="52" cy="238" r="10" fill="${sk}"/>
              <g class="arm-r"><path d="M172,184 Q190,214 170,236" stroke="${sleeve}" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="168" cy="238" r="10" fill="${sk}"/></g>`;
    }
    return legs + torso + arms;
  }

  /* ---------- şapka / aksesuar ---------- */
  function propTop(prop) {
    switch (prop) {
      case 'santa': return `<g class="hat"><path d="M52,62 Q70,0 140,10 Q178,20 186,58 Z" fill="#d7263d"/><circle cx="188" cy="60" r="11" fill="#fff"/><rect x="44" y="52" width="134" height="20" rx="10" fill="#fff"/></g>`;
      case 'kavuk': return `<g class="hat"><ellipse cx="110" cy="44" rx="56" ry="26" fill="#f7f1e3" stroke="#d8cdb4" stroke-width="3"/><path d="M62,40 Q110,20 158,40 M60,50 Q110,32 160,50 M66,58 Q110,44 154,58" stroke="#d8cdb4" stroke-width="3" fill="none"/><path d="M90,26 Q110,-14 130,26 Z" fill="#b0262f"/><circle cx="110" cy="40" r="6" fill="#2fa36b"/><path d="M110,34 q6,-16 14,-20" stroke="#fff" stroke-width="3" fill="none"/></g>`;
      case 'crown': return `<g class="hat"><path d="M66,52 L74,16 L92,38 L110,8 L128,38 L146,16 L154,52 Z" fill="#ffd23f" stroke="#e0a100" stroke-width="3"/><circle cx="110" cy="38" r="5" fill="#e63946"/><circle cx="84" cy="44" r="4" fill="#3a86ff"/><circle cx="136" cy="44" r="4" fill="#3a86ff"/></g>`;
      case 'pilot': return `<g class="hat"><path d="M56,58 Q60,22 110,20 Q160,22 164,58 Z" fill="#1d2b53"/><rect x="50" y="52" width="120" height="12" rx="6" fill="#111"/><path d="M96,36 h28 l-6,8 h-16z" fill="#ffd23f"/></g>`;
      case 'headphones': return `<g><path d="M48,96 Q48,24 110,24 Q172,24 172,96" stroke="#222" stroke-width="9" fill="none"/><rect x="36" y="84" width="22" height="34" rx="9" fill="#e63946"/><rect x="162" y="84" width="22" height="34" rx="9" fill="#e63946"/></g>`;
      default: return '';
    }
  }
  function handProp(prop) {
    switch (prop) {
      case 'phone': return `<g class="held"><rect x="160" y="200" width="22" height="38" rx="5" fill="#222"/><rect x="163" y="204" width="16" height="28" rx="2" fill="#5ec8ff"/></g>`;
      case 'solder': return `<g class="held"><path d="M150,236 L196,196" stroke="#555" stroke-width="7" stroke-linecap="round"/><path d="M196,196 L210,184" stroke="#bbb" stroke-width="3"/><circle cx="211" cy="182" r="3" fill="#ffb703" class="spark"/></g>`;
      case 'tea': return `<g class="held"><path d="M156,206 h22 l-3,30 h-16z" fill="#c1121f" opacity=".85"/><rect x="157" y="200" width="20" height="6" rx="2" fill="#fff" opacity=".9"/><path d="M168,198 q-2,-12 6,-18" stroke="#2a9d8f" stroke-width="3" fill="none"/></g>`;
      case 'orange': return `<g class="held"><circle cx="170" cy="222" r="14" fill="#ff8c1a"/><path d="M170,208 q4,-8 10,-6" stroke="#2d6a4f" stroke-width="3" fill="none"/></g>`;
      case 'flag': return `<g class="held"><path d="M170,240 V150" stroke="#8d6e63" stroke-width="4"/><rect x="170" y="150" width="46" height="30" fill="#e30a17"/><circle cx="186" cy="165" r="8" fill="#fff"/><circle cx="189" cy="165" r="6.4" fill="#e30a17"/><path d="M198,165 l6,-2 -4,5 0,-6 4,5z" fill="#fff"/></g>`;
      default: return '';
    }
  }

  /* ---------- ana çizim ---------- */
  W.charSVG = function (look, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const lk = W.cleanLook(look);
    const mood = MOODS.indexOf(o.mood) >= 0 ? o.mood : (o.mood === undefined ? 'happy' : 'neutral');
    const prop = PROPS.indexOf(o.prop) >= 0 ? o.prop : (o.prop === undefined ? 'santa' : 'none');
    const outfit = has('outfit', o.outfit) ? o.outfit : lk.outfit;
    const sk = find('skin', lk.skin), hc = find('hairColor', lk.hairColor).c, oc = find('outfitColor', lk.outfitColor).c;
    const light = lum(hc) > 150;
    const P = {
      skin: sk.c, skinD: sk.d,
      brow: light ? shade(hc, -.35) : hc,
      beard: light ? shade(hc, -.14) : shade(hc, .11),
      mous: light ? shade(hc, -.2) : shade(hc, .03),
      lashes: lk.lashes === 'var',
      oc, suit: shade(oc, -.15),
      tie: (lk.outfitColor === 'kirmizi' || lk.outfitColor === 'pembe') ? '#2f6bd8' : '#d7263d',
      shoe: lum(oc) < 60 ? '#6c4ccf' : oc
    };
    const armsUp = o.arms === 'up';
    const facepalmHand = mood === 'facepalm'
      ? `<g><ellipse cx="118" cy="104" rx="30" ry="22" fill="${P.skin}" stroke="${P.skinD}" stroke-width="2"/><path d="M92,92 h46 M90,104 h50 M94,116 h44" stroke="${P.skinD}" stroke-width="2"/></g>` : '';
    return `<svg viewBox="-4 -8 228 288" xmlns="http://www.w3.org/2000/svg" class="avatar-char mood-${mood}" role="img" aria-label="${window.t('char.aria')}">
      <ellipse cx="110" cy="272" rx="70" ry="7" fill="rgba(0,0,0,.15)"/>
      <g class="body">${body(outfit, mood, armsUp, P)}</g>
      <g class="head">
        ${hairBack(lk.hair, hc)}
        <ellipse cx="50" cy="104" rx="10" ry="14" fill="${P.skinD}"/><ellipse cx="170" cy="104" rx="10" ry="14" fill="${P.skinD}"/>
        <path d="M50,96 Q48,30 110,30 Q172,30 170,96 Q172,168 110,170 Q48,168 50,96Z" fill="${P.skin}"/>
        ${beardShape(lk.beard, P)}
        ${hairFront(lk.hair, hc)}
        <ellipse cx="72" cy="118" rx="9" ry="6" fill="#ff9e9e" opacity=".45"/><ellipse cx="148" cy="118" rx="9" ry="6" fill="#ff9e9e" opacity=".45"/>
        ${eyes(mood, P)}
        ${glasses(lk.glasses, mood)}
        <ellipse cx="110" cy="116" rx="9" ry="8" fill="${P.skinD}"/>
        ${mouth(mood, lk.lips === 'ruj')}
        ${facepalmHand}
        ${propTop(prop)}
        ${mood === 'sleep' ? '<text x="168" y="40" font-size="22" font-weight="800" fill="#6c8cff" class="zz">Z z</text>' : ''}
      </g>
      ${handProp(prop)}
    </svg>`;
  };
})();
