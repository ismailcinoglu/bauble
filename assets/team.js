/* Ekip karakterleri ve sahne aksesuarları (koddan çizilmiş, özgün)
   teamSVG({kind:'kamera'|'yazilim', mood:'happy'|'shock'|'focus'}) */
(function () {
  const SK = { kamera: '#e9b48f', yazilim: '#f3cfae' };
  function face(mood, x = 110) {
    const L = x - 20, R = x + 20, Y = 104;
    if (mood === 'shock') return `<circle cx="${L}" cy="${Y}" r="7" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="${R}" cy="${Y}" r="7" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="${L}" cy="${Y}" r="3" fill="#222"/><circle cx="${R}" cy="${Y}" r="3" fill="#222"/><ellipse cx="${x}" cy="140" rx="7" ry="9" fill="#7a2a2a"/>`;
    if (mood === 'focus') return `<path d="M${L - 8},${Y} h16 M${R - 8},${Y} h16" stroke="#222" stroke-width="4" stroke-linecap="round"/><path d="M${x - 8},140 h16" stroke="#7a2a2a" stroke-width="4" stroke-linecap="round"/>`;
    return `<path d="M${L - 7},${Y + 2} Q${L},${Y - 6} ${L + 7},${Y + 2}" stroke="#222" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M${R - 7},${Y + 2} Q${R},${Y - 6} ${R + 7},${Y + 2}" stroke="#222" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M${x - 14},134 Q${x},150 ${x + 14},134 Z" fill="#7a2a2a"/>`;
  }
  window.teamSVG = function ({ kind = 'kamera', mood = 'happy' } = {}) {
    const skin = SK[kind];
    const shirt = kind === 'kamera' ? '#1f1f24' : '#2f8f5b';
    const pants = kind === 'kamera' ? '#3a4a6b' : '#2b2b2b';
    const shoe = kind === 'kamera' ? '#e63946' : '#f2f2f2';
    let hair = '', extra = '';
    if (kind === 'kamera') {
      hair = `<path d="M58,92 Q56,40 110,38 Q164,40 162,92 Q150,70 110,68 Q70,70 58,92Z" fill="#c1121f"/><rect x="58" y="76" width="104" height="12" rx="6" fill="#8d0d17"/><path d="M150,70 q28,4 34,18 q-16,2 -30,-6z" fill="#c1121f"/>`;
      extra = `<path d="M74,128 Q110,170 146,128 Q140,158 110,162 Q80,158 74,128Z" fill="#6b4a32" opacity=".55"/>`;
    } else {
      hair = [[70, 58], [88, 44], [110, 40], [132, 44], [150, 58], [62, 78], [158, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#2b1d14"/>`).join('');
      extra = `<g fill="none" stroke="#111" stroke-width="3.5"><circle cx="90" cy="104" r="13"/><circle cx="130" cy="104" r="13"/><path d="M103,104 h14"/></g>`;
    }
    return `<svg viewBox="-4 -8 228 288" xmlns="http://www.w3.org/2000/svg" class="team kind-${kind}">
      <ellipse cx="110" cy="272" rx="60" ry="7" fill="rgba(0,0,0,.15)"/>
      <g class="legs"><rect x="82" y="214" width="22" height="46" rx="8" fill="${pants}"/><rect x="116" y="214" width="22" height="46" rx="8" fill="${pants}"/>
      <rect x="74" y="254" width="34" height="14" rx="6" fill="${shoe}"/><rect x="112" y="254" width="34" height="14" rx="6" fill="${shoe}"/></g>
      <path d="M50,226 Q46,170 78,158 L142,158 Q174,170 170,226 Z" fill="${shirt}"/>
      <path d="M54,180 Q36,206 52,228" stroke="${shirt}" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="54" cy="230" r="9" fill="${skin}"/>
      <path d="M166,180 Q184,206 168,228" stroke="${shirt}" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="166" cy="230" r="9" fill="${skin}"/>
      <ellipse cx="58" cy="104" rx="9" ry="12" fill="${skin}"/><ellipse cx="162" cy="104" rx="9" ry="12" fill="${skin}"/>
      <ellipse cx="110" cy="104" rx="52" ry="58" fill="${skin}"/>
      ${extra}${hair}${face(mood)}
      <ellipse cx="80" cy="122" rx="8" ry="5" fill="#ff9e9e" opacity=".4"/><ellipse cx="140" cy="122" rx="8" ry="5" fill="#ff9e9e" opacity=".4"/>
    </svg>`;
  };

  window.PROPS = {
    modem: `<svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="20" width="108" height="44" rx="10" fill="#e9ecef" stroke="#343a40" stroke-width="4"/><path d="M30,20 L22,2 M90,20 L98,2" stroke="#343a40" stroke-width="5" stroke-linecap="round"/>${[24, 40, 56, 72].map((x, i) => `<circle class="led" style="animation-delay:${i * .2}s" cx="${x}" cy="44" r="5" fill="${['#2fbf71', '#ffd23f', '#2fbf71', '#e5383b'][i]}"/>`).join('')}<text x="92" y="49" font-size="11" font-weight="800" fill="#343a40" text-anchor="middle" font-family="Baloo 2">Wi-Fi</text></svg>`,
    tripod: `<svg viewBox="0 0 110 170" xmlns="http://www.w3.org/2000/svg"><path d="M55,70 L20,166 M55,70 L90,166 M55,70 L55,166" stroke="#343a40" stroke-width="6" stroke-linecap="round"/><rect x="14" y="22" width="70" height="48" rx="8" fill="#212529"/><circle cx="49" cy="46" r="15" fill="#495057" stroke="#adb5bd" stroke-width="4"/><circle cx="49" cy="46" r="6" fill="#74c0fc"/><path d="M84,34 l22,-12 v48 l-22,-12z" fill="#343a40"/><circle class="rec" cx="24" cy="30" r="4" fill="#e5383b"/></svg>`,
    softbox: `<svg viewBox="0 0 110 180" xmlns="http://www.w3.org/2000/svg"><path d="M55,70 L22,176 M55,70 L88,176 M55,70 V176" stroke="#343a40" stroke-width="5" stroke-linecap="round"/><path d="M10,10 h90 l-14,60 h-62z" fill="#f8f9fa" stroke="#343a40" stroke-width="5"/><rect x="24" y="18" width="62" height="40" fill="#fff9db"/></svg>`,
    clap: `<svg viewBox="0 0 160 110" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="34" width="148" height="70" rx="6" fill="#212529"/><g class="clapTop"><rect x="6" y="10" width="148" height="22" rx="4" fill="#f8f9fa" transform="rotate(-14 6 32)"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${14 + i * 24},${12 - i * 6} l14,0 l-10,22 l-14,0z" fill="#212529" transform="rotate(-14 6 32)"/>`).join('')}</g><text x="80" y="64" fill="#fff" font-size="15" font-weight="800" text-anchor="middle" font-family="Baloo 2">SAHNE 3 · ÇEKİM 12</text><text x="80" y="88" fill="#ffd23f" font-size="13" font-weight="800" text-anchor="middle" font-family="Baloo 2">Yön: BEN</text></svg>`,
    drone: `<svg viewBox="0 0 180 60" xmlns="http://www.w3.org/2000/svg"><rect x="62" y="22" width="56" height="20" rx="8" fill="#343a40"/><path d="M20,26 H160" stroke="#343a40" stroke-width="6"/>${[20, 160].map((x) => `<ellipse class="rotor" cx="${x}" cy="16" rx="22" ry="4" fill="#adb5bd"/><rect x="${x - 3}" y="16" width="6" height="12" fill="#343a40"/>`).join('')}<circle cx="90" cy="44" r="6" fill="#74c0fc" stroke="#212529" stroke-width="2"/><circle cx="76" cy="32" r="3" fill="#e5383b"/></svg>`,
    sign: (t) => `<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg"><rect x="94" y="70" width="12" height="50" fill="#8a4a22"/><rect x="6" y="6" width="188" height="72" rx="10" fill="#fff8ec" stroke="#2a1d15" stroke-width="5"/><text x="100" y="50" font-size="20" font-weight="800" text-anchor="middle" fill="#2a1d15" font-family="Baloo 2">${t}</text></svg>`,
    boat: `<svg viewBox="0 0 220 130" xmlns="http://www.w3.org/2000/svg"><path d="M110,6 V88" stroke="#5a3a1e" stroke-width="5"/><path d="M114,10 L196,84 H114Z" fill="#fff" stroke="#2a1d15" stroke-width="3"/><path d="M106,18 L44,84 H106Z" fill="#ffd23f" stroke="#2a1d15" stroke-width="3"/><path d="M14,92 H206 L186,114 H34Z" fill="#d7263d" stroke="#2a1d15" stroke-width="3"/><path d="M14,92 H206" stroke="#fff" stroke-width="3"/><text x="110" y="108" font-size="12" font-weight="800" text-anchor="middle" fill="#fff" font-family="Baloo 2">YEKÛN I</text></svg>`,
    waves: `<svg viewBox="0 0 400 40" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><path d="M0,20 Q25,0 50,20 T100,20 T150,20 T200,20 T250,20 T300,20 T350,20 T400,20 V40 H0Z" fill="#3a86ff" opacity=".85"/><path d="M0,26 Q25,10 50,26 T100,26 T150,26 T200,26 T250,26 T300,26 T350,26 T400,26 V40 H0Z" fill="#1d4fa8"/></svg>`,
    antenna: `<svg viewBox="0 0 80 200" xmlns="http://www.w3.org/2000/svg"><path d="M40,10 L14,196 M40,10 L66,196 M24,120 H56 M30,70 H50 M20,160 H60" stroke="#495057" stroke-width="5" stroke-linecap="round"/><circle class="led" cx="40" cy="10" r="7" fill="#e5383b"/></svg>`
  };
})();
