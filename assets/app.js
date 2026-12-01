(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  // ağaç verisi sayfaya JSON olarak gömülü (satır içi script yok → sıkı CSP)
  let T = null; try { T = JSON.parse(document.getElementById('treeData').textContent); } catch (e) {}
  if (!T || !T.qs) return; window.TREE = T;
  const BASE = new URL('.', document.baseURI).href;
  const SITE = BASE + T.id;
  const API = 'api.php';
  const N = T.n;                        // ağaç sahibinin adı
  const S = (t) => window.trSuffix(N, t); // Ayşe'nin, Ayşe'ye …
  const t = window.t;                     // çeviri (assets/i18n.js)
  const ENGINE_QS = window.engineQuestions(T);
  const TOTAL = ENGINE_QS.length;
  window.BG.final = window.themeCfg(T.th);
  window.avatarSVG = (o) => window.charSVG(T.look, o || {});
  const PREVIEW = !!T.preview;  // oluşturucudan önizleme: sunucuya kayıt yok
  const LS = { dev: 'nyt_dev', done: PREVIEW ? 'nyt_done_onizleme' : 'nyt_done_' + T.id, name: 'nyt_name' };
  if (PREVIEW) { try { localStorage.removeItem(LS.done); } catch (e) {} }
  const PV = { e: [] };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let dev = store.get(LS.dev);
  if (!dev) { dev = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); store.set(LS.dev, dev); }

  const state = { name: '', qs: [], i: 0, score: 0, marks: [], entries: [], myId: null, locked: false };

  // ---------- yardımcılar ----------
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const draw = (el, opt) => { el.innerHTML = window.avatarSVG(opt); };
  function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id)); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2200); }
  async function api(a, body) {
    if (PREVIEW && a !== 'cues') {
      if (a === 'tree') return { ok: true, e: PV.e };
      if (a === 'start') return { ok: true, tok: 'onizleme' };
      if (a === 'submit') { const me = { id: 'pv', n: body.name, s: state.score, t: Date.now() / 1000, o: body.orn }; PV.e = [me]; return { ok: true, dup: false, id: 'pv', s: state.score, n: body.name, e: PV.e }; }
    }
    const r = await fetch(API + '?a=' + a + '&t=' + T.id, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ t: T.id, lang: window.LANG }, body)) } : {});
    return r.json();
  }
  const dalName = (s) => (s >= TOTAL ? t('dal.top') : s === 0 ? t('dal.bottom') : t('dal.n', { n: s }));

  // ---------- müzik: FM (YouTube, önceden yüklenen oynatıcı havuzu + fon) ----------
  // Her soru gelince şıklara ait müzikler sessizce yüklenip doğru saniyede bekletilir; cevapta anında çalar.
  const FM = { ready: false, muted: false, overrides: {}, pool: [], bg: null, bgKey: null, bgOk: false, active: null, stopT: null, fadeI: null, tapT: null, BGVOL: 22, unlocked: false };
  const PS = () => window.YT && YT.PlayerState;
  function cueOf(key) {
    const base = window.CUES[key]; if (!base) return null;
    const o = FM.overrides[key] || {};
    return { ids: (o.ids && o.ids.length ? o.ids : base.ids), s: o.s != null ? +o.s : base.s, d: o.d != null ? +o.d : base.d, t: window.tl('cue.' + key, base.t) };
  }
  window.onYouTubeIframeAPIReady = function () {
    const tv = $('#ytbox');
    const vars = { playsinline: 1, controls: 0, disablekb: 1, modestbranding: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin };
    for (let i = 0; i < 5; i++) {
      const d = document.createElement('div'); d.className = 'slot'; const inner = document.createElement('div'); d.appendChild(inner); tv.appendChild(d);
      const slot = { i, el: d, ok: false, key: null, c: null, idx: 0, state: 'idle', want: false };
      slot.p = new YT.Player(inner, { width: '188', height: '106', playerVars: vars, events: {
        onReady: () => { slot.ok = true; try { slot.p.mute(); } catch (e) {} if (FM.pool.every((s) => s.ok)) onPoolReady(); },
        onError: () => slotNext(slot),
        onStateChange: (e) => slotState(slot, e.data)
      } });
      FM.pool.push(slot);
    }
    const bd = document.createElement('div'); bd.className = 'bgslot'; const bi = document.createElement('div'); bd.appendChild(bi); document.body.appendChild(bd);
    FM.bg = { idx: 0, cfg: null, p: new YT.Player(bi, { width: '200', height: '113', playerVars: Object.assign({}, vars, { loop: 0 }), events: {
      onReady: () => { FM.bgOk = true; if (FM.bgKey) { const k = FM.bgKey; FM.bgKey = null; setBg(k); } },
      onError: () => { const b = FM.bg; if (b.cfg && b.idx < b.cfg.ids.length - 1) { b.idx++; b.p.loadVideoById({ videoId: b.cfg.ids[b.idx], startSeconds: b.cfg.s }); } },
      onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED && FM.bg.cfg) { FM.bg.p.seekTo(FM.bg.cfg.s || 0, true); FM.bg.p.playVideo(); } }
    } }) };
  };
  function onPoolReady() { FM.ready = true; if (FM.pendingPrime) { const q = FM.pendingPrime; FM.pendingPrime = null; primeQuestion(q); } if (FM.pendingPlay) { const k = FM.pendingPlay; FM.pendingPlay = null; playKey(k); } }
  function prime(slot, key) {
    const c = cueOf(key); if (!c) return;
    slot.key = key; slot.c = c; slot.idx = 0; slot.state = 'loading'; slot.want = false;
    loadSlot(slot);
  }
  function loadSlot(slot) {
    clearTimeout(slot.loadT);
    try { slot.p.mute(); slot.p.loadVideoById({ videoId: slot.c.ids[slot.idx], startSeconds: slot.c.s }); } catch (e) {}
    slot.loadT = setTimeout(() => { if (slot.state === 'loading') slotNext(slot); }, 5000);
  }
  function slotNext(slot) {
    if (!slot.c) return;
    if (slot.idx < slot.c.ids.length - 1) { slot.idx++; loadSlot(slot); }
    else { slot.state = 'dead'; if (slot.want) { slot.want = false; showTap(slot); } }
  }
  function slotState(slot, st) {
    if (!PS()) return;
    if (st === YT.PlayerState.PLAYING) {
      clearTimeout(slot.loadT);
      if (slot.state === 'loading') {
        if (slot.want) { startAudible(slot); } else { slot.p.pauseVideo(); slot.state = 'primed'; }
      } else if (slot.state === 'playing') { $('#fm').classList.add('on'); $('#fm').classList.remove('idle', 'need'); $('#fmTap').classList.add('hidden'); }
    }
    if ((st === YT.PlayerState.ENDED || st === YT.PlayerState.PAUSED) && slot.state === 'playing' && FM.active === slot) { $('#fm').classList.remove('on'); $('#fm').classList.add('idle'); }
  }
  function showSlot(slot) { FM.pool.forEach((s) => s.el.classList.toggle('show', s === slot)); }
  function startAudible(slot) {
    slot.state = 'playing'; slot.want = false; FM.active = slot; showSlot(slot);
    try {
      if (slot.p.getPlayerState() !== YT.PlayerState.PLAYING) slot.p.seekTo(slot.c.s, true);
      if (FM.muted) slot.p.mute(); else { slot.p.unMute(); slot.p.setVolume(100); }
      slot.p.playVideo();
    } catch (e) {}
    clearTimeout(FM.stopT); clearInterval(FM.fadeI);
    FM.stopT = setTimeout(() => fadeStop(slot), slot.c.d * 1000);
    clearTimeout(FM.tapT);
    FM.tapT = setTimeout(() => { try { if (slot.state === 'playing' && slot.p.getPlayerState() !== YT.PlayerState.PLAYING) showTap(slot); } catch (e) {} }, 3000);
    $('#fm').classList.add('on'); $('#fm').classList.remove('idle');
  }
  function showTap(slot) { FM.active = slot; showSlot(slot); $('#fmTap').classList.remove('hidden'); $('#fm').classList.add('need'); $('#fm').classList.remove('idle'); }
  function playKey(key) {
    const c = cueOf(key); if (!c) return;
    $('#fm').classList.remove('hidden', 'idle');
    $('#fmTitle').textContent = '· ' + c.t;
    if (!FM.ready) { FM.pendingPlay = key; return; }
    stopNow(true);
    duck(true);
    let slot = FM.pool.find((s) => s.key === key && (s.state === 'primed' || s.state === 'loading'));
    if (!slot) { slot = freeSlots()[0] || FM.pool[4]; prime(slot, key); }
    if (slot.state === 'primed') startAudible(slot); else { slot.want = true; showSlot(slot); }
  }
  const live = (s) => s.state === 'primed' || s.state === 'loading';
  function freeSlots() { return FM.pool.filter((s) => s !== FM.active && s.state !== 'playing' && !s.want); }
  // gereken müzikleri boştaki oynatıcılara yükle; zaten yüklü olanlara dokunma
  function primeQuestion(keys) {
    if (!FM.ready) { FM.pendingPrime = keys; return; }
    const need = keys.filter((k) => !FM.pool.some((s) => s.key === k && live(s)));
    const free = freeSlots().filter((s) => !(live(s) && keys.includes(s.key)));
    need.forEach((k, i) => { if (free[i]) prime(free[i], k); });
  }
  function primeExtra(key) { primeQuestion([key]); }
  const cuesOf = (q) => [...new Set(q.o.map((_, k) => (k === q.a ? q.ok.cue : (q.optNo && q.optNo[k] && q.optNo[k].cue) || q.no.cue)))];
  function fadeStop(slot) {
    let v = 100; clearInterval(FM.fadeI);
    FM.fadeI = setInterval(() => { v -= 12; try { slot.p.setVolume(Math.max(v, 0)); } catch (e) {} if (v <= 0) { clearInterval(FM.fadeI); try { slot.p.pauseVideo(); slot.p.setVolume(100); slot.p.mute(); } catch (e) {} slot.state = 'used'; $('#fm').classList.remove('on'); $('#fm').classList.add('idle'); duck(false); } }, 60);
  }
  function stopNow(keepBgDucked) {
    clearTimeout(FM.stopT); clearTimeout(FM.tapT); clearInterval(FM.fadeI);
    FM.pool.forEach((s) => { if (s.state === 'playing') { try { s.p.pauseVideo(); s.p.mute(); } catch (e) {} s.state = 'used'; } s.want = false; });
    $('#fmTap').classList.add('hidden'); $('#fm').classList.remove('need', 'on');
    if (!keepBgDucked) duck(false);
  }
  function setBg(cat) {
    const cfg = window.BG && (window.BG[cat] || window.BG.intro); if (!cfg) return;
    if (!FM.bgOk) { FM.bgKey = cat; return; }
    if (FM.bg.cat === cat) { duck(false); return; }
    FM.bg.cat = cat; FM.bg.cfg = cfg; FM.bg.idx = 0; FM.bgVol = cfg.vol || FM.BGVOL;
    try { FM.bg.p.loadVideoById({ videoId: cfg.ids[0], startSeconds: cfg.s }); if (FM.muted) FM.bg.p.mute(); else { FM.bg.p.unMute(); FM.bg.p.setVolume(FM.bgVol); } } catch (e) {}
  }
  function duck(on) { if (!FM.bgOk) return; try { FM.bg.p.setVolume(on ? 3 : (FM.bgVol || FM.BGVOL)); } catch (e) {} }
  function stopBg() { if (!FM.bgOk) return; try { FM.bg.p.pauseVideo(); } catch (e) {} FM.bg.cat = null; }
  // ilk dokunuşta tüm oynatıcıları "uyandır" (mobil tarayıcılar sesi kullanıcı dokunuşuna bağlar)
  function unlockAudio() {
    if (FM.unlocked || !FM.ready) return; FM.unlocked = true;
    FM.pool.forEach((s) => { try { s.p.playVideo(); if (s.state !== 'loading') s.p.pauseVideo(); } catch (e) {} });
  }
  $('#fmTap').addEventListener('click', () => { const s = FM.active; if (!s) return; try { s.p.seekTo(s.c.s, true); if (!FM.muted) s.p.unMute(); s.p.playVideo(); } catch (e) {} });
  $('#fmMute').addEventListener('click', () => {
    FM.muted = !FM.muted; $('#fmMute').textContent = FM.muted ? '🔇' : '🔊';
    try { if (FM.muted) { FM.pool.forEach((s) => s.p.mute()); FM.bg.p.mute(); } else { if (FM.active && FM.active.state === 'playing') FM.active.p.unMute(); FM.bg.p.unMute(); } } catch (e) {}
  });
  api('cues').then((r) => { if (r && r.ok && r.cues) FM.overrides = r.cues; }).catch(() => {});

  // ---------- anlık efekt sesleri (WebAudio, gecikmesiz) ----------
  let AC = null;
  function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} return AC; }
  function sfx(type) {
    const a = ac(); if (!a || FM.muted) return; const t = a.currentTime;
    const noise = (dur, f, g0) => { const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = f; const g = a.createGain(); g.gain.value = g0; s.connect(fl).connect(g).connect(a.destination); s.start(t); };
    const tone = (f1, f2, dur, g0, wave = 'sine', dt = 0) => { const o = a.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f1, t + dt); o.frequency.exponentialRampToValueAtTime(f2, t + dt + dur); const g = a.createGain(); g.gain.setValueAtTime(g0, t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + dur); o.connect(g).connect(a.destination); o.start(t + dt); o.stop(t + dt + dur + .05); };
    if (type === 'smash') { tone(140, 40, .35, .9, 'sine'); noise(.5, 1800, .7); noise(.9, 4000, .35); }
    if (type === 'ok') { tone(880, 880, .12, .15, 'triangle'); tone(1320, 1320, .18, .15, 'triangle', .09); }
    if (type === 'no') { tone(220, 150, .25, .18, 'sawtooth'); }
    if (type === 'whoosh') { noise(.25, 600, .25); }
    if (type === 'kiss') { tone(600, 1400, .18, .2, 'sine'); tone(900, 1800, .15, .12, 'sine', .14); }
    if (type === 'pop') { noise(.35, 900, .45); tone(300, 60, .3, .25, 'sine'); }
    if (type === 'heartbreak') { tone(660, 330, .5, .2, 'triangle'); tone(495, 247, .6, .15, 'triangle', .25); noise(.2, 3000, .25); }
    if (type === 'whistle') { tone(1200, 500, .55, .12, 'sine'); }
    if (type === 'boing') { tone(150, 600, .35, .3, 'sine'); }
    if (type === 'tap') { tone(1800, 900, .05, .08, 'square'); }
    if (type === 'drum') { tone(120, 50, .22, .35, 'sine'); noise(.08, 200, .15); }
    if (type === 'clap') { noise(.09, 1500, .5); }
    if (type === 'shutter') { noise(.05, 3000, .35); tone(2200, 2200, .03, .06, 'square', .06); }
    if (type === 'beep') { tone(880, 880, .08, .07, 'sine'); }
    if (type === 'ding2') { tone(1320, 1320, .25, .12, 'triangle'); tone(1760, 1760, .3, .1, 'triangle', .12); }
  }

  // ---------- ağaç sahibinin gerçek fotoğraf çıkartması ----------
  // sahibin kendi fotoğrafları (isteğe bağlı): ok = sevinç, no = sinir, cool = havalı, think = düşünceli
  const PH = {}; (T.ph || []).forEach((p) => { PH[p.m] = 'img.php?f=' + encodeURIComponent(p.f); });
  function faceFor(r, right) {
    if (r.m === 'cool' && PH.cool) return PH.cool;
    if (['cry', 'sleep', 'sad'].includes(r.m)) return PH.think || PH.no || null;
    return right ? (PH.ok || PH.cool || null) : (PH.no || PH.think || null);
  }
  function sticker(el, src, think) {
    el.classList.remove('pop', 'think');
    if (!src) { el.classList.add('none'); el.removeAttribute('src'); return; }
    el.classList.remove('none'); el.src = src;
    if (think) { el.classList.add('think'); return; }
    el.style.setProperty('--rot', (Math.random() * 30 - 15).toFixed(0) + 'deg');
    void el.offsetWidth; el.classList.add('pop');
  }
  Object.values(PH).forEach((u) => { const i = new Image(); i.src = u; });
  { const b = $('#introBall'); if (b) { if (PH.ok || PH.cool) { const im = new Image(); im.alt = ''; im.src = PH.ok || PH.cool; b.appendChild(im); } else b.innerHTML = window.avatarSVG({ mood: 'happy', prop: 'santa' }).replace('viewBox="-4 -8 228 288"', 'viewBox="30 0 160 170"'); } }

  // ---------- kar ----------
  (function snow() {
    const cv = $('#snow'), ctx = cv.getContext('2d'); let W, H, flakes;
    const init = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; flakes = Array.from({ length: Math.min(90, Math.floor(W / 6)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + .6, v: Math.random() * .6 + .3, w: Math.random() * 6.28 })); };
    init(); addEventListener('resize', init);
    (function tick() { ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const f of flakes) { f.y += f.v; f.w += .02; f.x += Math.sin(f.w) * .4; if (f.y > H) { f.y = -5; f.x = Math.random() * W; } ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill(); } requestAnimationFrame(tick); })();
  })();
  // ---------- konfeti ----------
  function confetti(n = 80) {
    const cv = $('#confetti'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#ffc93c', '#d7263d', '#2fbf71', '#3a86ff', '#ff8c1a', '#fff'];
    const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .45, vx: (Math.random() - .5) * 11, vy: -Math.random() * 13 - 4, r: Math.random() * 6.28, c: cols[Math.floor(Math.random() * cols.length)], s: Math.random() * 6 + 5 }));
    let t = 0;
    (function tick() { ctx.clearRect(0, 0, cv.width, cv.height); for (const p of ps) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += .2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); } if (++t < 110) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cv.width, cv.height); })();
  }

  // ---------- ağaç ----------
  // ---------- ağaç (illüstrasyon) ----------
  // ağaç sahnesi: assets/tree.js
  function treeSVG(entries, myId) {
    const top = entries.filter((e) => e.s >= TOTAL);
    const say = !entries.length ? t('tree.say.wait') : top.length ? t('tree.say.top', { n: top[0].n }) : entries.length < 3 ? t('tree.say.new') : t('tree.say.none');
    return window.drawTree({ entries, myId, total: TOTAL, name: N, look: T.look, say });
  }
  function boardHTML(entries, myId) {
    const byLvl = {}; entries.forEach((e) => { (byLvl[e.s] = byLvl[e.s] || []).push(e); });
    let h = '';
    for (let L = TOTAL; L >= 0; L--) {
      const list = byLvl[L]; if (!list) continue;
      h += `<div class="lvl${L === TOTAL ? ' top' : ''}"><b>${t('board.lvl', { dal: dalName(L), n: list.length })}</b>${list.map((e) => `<span class="${e.id === myId ? 'me' : ''}">${esc(e.n)}</span>`).join('')}</div>`;
    }
    return h || '<p>' + t('board.empty') + '</p>';
  }
  function renderTree() {
    $('#tree').innerHTML = treeSVG(state.entries, state.myId);
    $('#board').innerHTML = boardHTML(state.entries, state.myId);
    $('#treeCount').textContent = t('tree.count', { n: state.entries.length });
    $('#tree').querySelectorAll('.orn').forEach((g) => g.addEventListener('click', () => toast(g.dataset.n + ' · ' + dalName(+g.dataset.s))));
  }

  // ---------- giriş ----------
  draw($('#introChar'), { mood: 'wink', prop: 'santa' });
  let introMood = 0;

  function loadTree() {
    return api('tree').then((r) => {
      if (!r.ok) return;
      state.entries = r.e;
      introTree();
      const n = r.e.length, topE = r.e[0];
      $('#introStats').textContent = n ? t('intro.stats', { n, top: `${topE.n} ${topE.s === TOTAL ? '👑' : '(' + dalName(topE.s) + ')'}` }) : t('intro.empty');
    }).catch(() => { $('#introStats').textContent = ''; });
  }
  // giriş: ağacın şu anki hâli (boş dallarda kilitli süsler)
  function introTree() {
    const box = $('#introTree'); if (!box) return;
    const n = state.entries.length;
    box.innerHTML = window.drawTree({ entries: state.entries, myId: state.myId, total: TOTAL, name: N, look: T.look, title: t('intro.treeTitle', { in: S('in') }), mood: 'wink',
      say: t('intro.say')[!n ? 0 : n < 5 ? 1 : 2] });
  }
  introTree();
  loadTree();
  // erime sayacı: son oynayandan TTL saat sonra ağaç silinir
  function meltInfo() {
    const el = $('#meltInfo'); if (!el || !T.exp || PREVIEW) return;
    const h = Math.max(0, (T.exp * 1000 - Date.now()) / 3600000);
    el.textContent = h < 1 ? t('melt.min', { m: Math.max(1, Math.round(h * 60)) }) : t('melt.h', { h: Math.floor(h) });
  }
  meltInfo(); setInterval(meltInfo, 60000);

  const done = (() => { try { return JSON.parse(store.get(LS.done) || 'null'); } catch (e) { return null; } })();
  if (done) {
    state.myId = done.id; state.name = done.n;
    $('#introForm').classList.add('hidden'); $('#introDone').classList.remove('hidden');
    $('#doneText').innerHTML = t('done.text', { name: esc(done.n), dal: dalName(done.s), s: done.s, total: TOTAL });
  }
  $('#nameInput').value = store.get(LS.name) || '';
  // oyuncunun süsü: ağaca bu asılır
  const ORN_PICK = { id: store.get('nyt_orn') || window.ORNAMENTS[Math.floor(Math.random() * 6)].id };
  function renderPicker() {
    const box = $('#ornPick'); if (!box) return;
    box.innerHTML = window.ORNAMENTS.map((o) => `<button type="button" class="op${o.id === ORN_PICK.id ? ' on' : ''}" data-o="${o.id}" aria-label="${window.ornLabel(o)}" title="${window.ornLabel(o)}">${window.ornamentSVG(o.id, 40)}</button>`).join('');
  }
  renderPicker();
  $('#ornPick') && $('#ornPick').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (!b) return; ORN_PICK.id = b.dataset.o; renderPicker(); sfx('pop'); });
  $('#seeTreeBtn').addEventListener('click', () => { loadTree().then(() => { showResult(done.s, false); }); });
  $('#replayBtn').addEventListener('click', () => { $('#introDone').classList.add('hidden'); $('#introForm').classList.remove('hidden'); $('#nameInput').value = done.n; });
  $('#homeBtn').addEventListener('click', () => { document.body.classList.remove('on-result'); clearTimeout(FM.finalT); stopNow(); stopBg(); loadTree(); show('s-intro'); introMusic.done = false; });

  // giriş ekranı: ilk dokunuşta sahibin tema şarkısı başlar (tarayıcılar sesi dokunuşa bağlar)
  function introMusic() {
    if (introMusic.done || !$('#s-intro').classList.contains('active')) return;
    introMusic.done = true; ac();
    setBg('final'); $('#fmTitle').textContent = '· ' + window.BG.final.t; $('#fm').classList.remove('hidden', 'idle');
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, introMusic, { passive: true }));
  $('#nameInput').addEventListener('focus', introMusic);
  $('#startBtn').addEventListener('click', start);
  $('#nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });

  function pickQuestions() { return shuffle(ENGINE_QS); }
  function start() {
    const name = $('#nameInput').value.trim();
    if (!name) { $('#nameInput').focus(); toast(t('start.noname')); return; }
    store.set(LS.name, name); state.orn = ORN_PICK.id; store.set('nyt_orn', state.orn);
    state.name = name; state.qs = pickQuestions(); state.i = 0; state.score = 0; state.marks = []; state.locked = false;
    state.ans = []; state.tok = null; api('start').then((r) => { if (r && r.ok) state.tok = r.tok; }).catch(() => {});
    ac(); unlockAudio(); // kullanıcı dokunuşu: mobilde sesi açar
    state.streakOk = 0; state.streakNo = 0;
    show('s-quiz');
    $('#bubble').className = 'bubble'; $('#bubble').textContent = t('start.welcome', { name });
    renderQ();
  }

  // ---------- soru ----------
  function renderDots() {
    $('#dots').innerHTML = Array.from({ length: TOTAL }, (_, k) => `<i class="${state.marks[k] === true ? 'ok' : state.marks[k] === false ? 'no' : k === state.i ? 'cur' : ''}"></i>`).join('');
  }
  function renderQ() {
    const q = state.qs[state.i];
    state.locked = false;
    $('#qCount').textContent = t('q.count', { i: state.i + 1, total: TOTAL });
    $('#branch').textContent = t('q.branch', { n: state.score });
    renderDots();
    draw($('#quizChar'), { mood: 'neutral', prop: 'santa' });
    sticker($('#sticker'), state.i % 2 ? (PH.think || PH.ok) : (PH.ok || PH.think), true);
    if (state.i > 0) { $('#bubble').className = 'bubble'; $('#bubble').textContent = t('q.bubbles')[state.i % 5]; }
    $('#qText').textContent = q.q;
    const order = shuffle(q.o.map((t, k) => k));
    $('#opts').innerHTML = order.map((k) => `<button class="opt" data-k="${k}">${esc(q.o[k])}</button>`).join('');
    $('#opts').querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.k, b)));
    const cueFor = (k) => (k === q.a ? q.ok.cue : (q.optNo && q.optNo[k] && q.optNo[k].cue) || q.no.cue);
    primeQuestion([...new Set(order.map(cueFor))]);
    setBg(q.c);
    clearCracks();
    scheduleAmbient(q.c);
    if (!(FM.active && FM.active.state === 'playing')) { $('#fm').classList.add('idle'); $('#fm').classList.remove('need'); }
    const qc = document.querySelector('.qcard'); qc.classList.remove('enter'); void qc.offsetWidth; qc.classList.add('enter');
    $('#nextBtn').classList.add('hidden');
  }
  function answer(k, btn) {
    if (state.locked) return; state.locked = true;
    clearAmbient();
    const q = state.qs[state.i];
    const right = k === q.a;
    state.ans.push([q.id, k]);
    state.marks[state.i] = right;
    if (right) state.score++;
    $('#opts').querySelectorAll('.opt').forEach((b) => { b.disabled = true; const bk = +b.dataset.k; if (bk === q.a) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); else b.classList.add('dim'); });
    let r = right ? q.ok : q.no;
    if (!right && q.optNo && q.optNo[k]) r = Object.assign({}, q.no, q.optNo[k]);
    draw($('#quizChar'), { mood: r.m || (right ? 'happy' : 'facepalm'), prop: r.p || 'none', outfit: r.o || 'hoodie' });
    const b = $('#bubble'); b.className = 'bubble ' + (right ? 'ok' : 'no'); b.textContent = r.say;
    playKey(r.cue);
    if (right) {
      const comeback = (state.streakNo || 0) >= 2;
      state.streakOk = (state.streakOk || 0) + 1; state.streakNo = 0; sfx('ok'); floaters($('#quizChar'), ['❤️', '✨', '💛', '🎉'], 9);
      setTimeout(() => comboRight(state.streakOk, comeback), 300);
    } else {
      const betrayal = (state.streakOk || 0) >= 3;
      state.streakNo = (state.streakNo || 0) + 1; state.streakOk = 0; sfx('no'); floaters($('#quizChar'), ['💢', '💨', '😤'], 5);
      setTimeout(() => comboWrong(state.streakNo, betrayal), 350);
    }
    if (state.i === TOTAL - 1) { const fs = state.score; const tier = window.tierFor(fs, TOTAL, N); primeExtra(tier.cue); }
    else setTimeout(() => primeQuestion(cuesOf(state.qs[state.i + 1])), 600);
    sticker($('#sticker'), faceFor(r, right));
    if (right) { confetti(50); const br = $('#branch'); br.textContent = t('q.branchUp', { n: state.score }); br.classList.remove('bump'); void br.offsetWidth; br.classList.add('bump'); }
    renderDots();
    const nb = $('#nextBtn'); nb.textContent = state.i === TOTAL - 1 ? t('q.last') : t('q.next');
    setTimeout(() => { nb.classList.remove('hidden'); nb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 700);
  }
  $('#nextBtn').addEventListener('click', () => {
    stopNow();
    if (state.i < TOTAL - 1) { state.i++; renderQ(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else finish();
  });

  // ---------- bitiş ----------
  async function finish() {
    $('#nextBtn').disabled = true;
    let res = null;
    try { res = await api('submit', { name: state.name, dev, tok: state.tok, ans: state.ans, orn: state.orn }); } catch (e) {}
    $('#nextBtn').disabled = false;
    let treeScore = state.score, replay = false;
    if (res && res.ok) {
      state.myId = res.id; state.entries = res.e;
      store.set(LS.done, JSON.stringify({ id: res.id, n: res.n, s: res.s }));
      if (res.dup) { replay = true; treeScore = res.s; state.name = res.n; }
    } else if (res && res.err) toast(res.err);
    showResult(state.score, true, replay ? treeScore : null);
  }
  function showResult(score, fresh, treeScore) {
    const tier = window.tierFor(score, TOTAL, N);
    const placed = treeScore != null ? treeScore : score; // ağaçtaki yer: ilk oyundaki puan
    draw($('#resChar'), { mood: tier.m, prop: tier.p, outfit: score >= TOTAL ? 'suit' : '' });
    $('#resScore').textContent = treeScore != null
      ? t('res.replay', { score, total: TOTAL, dal: dalName(treeScore) })
      : t('res.score', { name: state.name || t('res.you'), owner: N, score, total: TOTAL, dal: dalName(score) });
    $('#resTitle').textContent = tier.title;
    $('#resText').textContent = tier.text;
    const msg = t('res.wa', { in: S('in'), dal: dalName(placed), placed, total: TOTAL, url: SITE + '?k=wa' });
    $('#waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    // hikâye görseli (Instagram / Snapchat / WhatsApp durum)
    $('#shareBtn').onclick = async (ev) => {
      const r = await window.shareStory({ kind: 'player', owner: N, look: T.look, url: SITE, total: TOTAL, player: state.name || t('res.me'), score: placed, title: tier.title, mood: tier.m, tree: treeSVG(state.entries, state.myId), photo: PH.cool || PH.ok }, ev.currentTarget);
      if (r === 'shared' || r === 'downloaded') window.nytEv('s');
      if (r === 'downloaded') toast(t('toast.dl'));
      else if (r === 'shared') toast(t('toast.linkCopied'));
    };
    $('#waBtn').onclick = () => window.nytEv('w');
    $('#copyBtn').onclick = () => { window.nytEv('cp'); copy(SITE); };
    $('#remixBtn').href = './#kopya=' + T.id;
    clearAmbient(true); clearCracks();
    renderTree();
    show('s-result');
    document.body.classList.add('on-result');
    if (fresh) buildScene(treeScore != null ? treeScore : score);
    sticker($('#resSticker'), score >= TOTAL * 0.75 ? (PH.cool || PH.ok) : score >= TOTAL * 0.4 ? (PH.ok || PH.cool) : (PH.no || PH.think));
    if (fresh) {
      stopBg(); playKey(tier.cue); if (score >= 9) setTimeout(() => confetti(160), 400);
      // final müziği bitince: sahibin tema şarkısı (döngüde)
      const tc = cueOf(tier.cue); clearTimeout(FM.finalT);
      FM.finalT = setTimeout(() => { if ($('#s-result').classList.contains('active')) { setBg('final'); $('#fmTitle').textContent = '· ' + window.BG.final.t; $('#fm').classList.remove('hidden', 'idle'); } }, ((tc ? tc.d : 8) + 0.8) * 1000);
    }
  }
  function copy(txt) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(t('toast.copied')), () => { prompt(t('prompt.copy'), txt); }); }

  // ---------- animasyonlar: kalpler, buhar, seri, tokmakla ekran kırma ----------
  function floaters(anchor, chars, n) {
    const r = anchor.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span'); e.className = 'floater'; e.textContent = chars[i % chars.length];
      e.style.left = (r.left + r.width * (0.2 + Math.random() * 0.6)) + 'px'; e.style.top = (r.top + r.height * 0.25) + 'px';
      e.style.setProperty('--dx', (Math.random() * 80 - 40).toFixed(0) + 'px'); e.style.animationDelay = (i * 70) + 'ms';
      document.body.appendChild(e); setTimeout(() => e.remove(), 1900);
    }
  }
  function banner(text) {
    const b = document.createElement('div'); b.className = 'banner'; b.textContent = text; document.body.appendChild(b);
    setTimeout(() => b.remove(), 1900); confetti(60);
  }
  function clearCracks() { const c = $('#cracks'); if (c) { c.classList.add('fade'); setTimeout(() => c.remove(), 400); } document.body.classList.remove('quake'); }
  const GAVEL = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect x="54" y="40" width="12" height="78" rx="5" fill="#8a4a22" stroke="#3b1f0e" stroke-width="3"/><rect x="18" y="8" width="84" height="38" rx="10" fill="#6b3b1c" stroke="#3b1f0e" stroke-width="4"/><rect x="26" y="8" width="8" height="38" fill="#ffd23f"/><rect x="86" y="8" width="8" height="38" fill="#ffd23f"/><rect x="24" y="14" width="70" height="6" rx="3" fill="rgba(255,255,255,.25)"/></svg>`;
  function crackSVG(x, y, level) {
    const W = innerWidth, H = innerHeight, rays = 7 + level * 4; let p = '';
    for (let i = 0; i < rays; i++) {
      let a = (i / rays) * Math.PI * 2 + Math.random() * .4, cx = x, cy = y, pts = `${x},${y}`;
      const len = (Math.max(W, H) * (0.35 + level * 0.18)) * (0.6 + Math.random() * .6);
      for (let k = 0; k < 9; k++) { a += (Math.random() - .5) * .5; cx += Math.cos(a) * len / 9; cy += Math.sin(a) * len / 9; pts += ` ${cx.toFixed(1)},${cy.toFixed(1)}`; }
      p += `<polyline points="${pts}"/>`;
    }
    for (let ring = 1; ring <= Math.min(level, 3); ring++) {
      const R = 26 * ring + 10; let pts = '';
      for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI * 2; const rr = R * (0.8 + Math.random() * .45); pts += ` ${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; }
      p += `<polyline points="${pts}"/>`;
    }
    return `<svg id="cracks" class="cracks" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="rgba(0,0,0,.45)" stroke-width="4" stroke-linejoin="round">${p}</g><g fill="none" stroke="rgba(255,255,255,.95)" stroke-width="1.8" stroke-linejoin="round">${p}</g><circle cx="${x}" cy="${y}" r="${10 + level * 4}" fill="rgba(255,255,255,.35)"/></svg>`;
  }
  function smash(level) {
    { const prev = $('#smash'); if (prev) prev.remove(); }
    const o = document.createElement('div'); o.id = 'smash'; o.className = 'smash';
    o.innerHTML = `<div class="smash-avatar">${window.avatarSVG({ mood: 'angry', prop: 'none', arms: 'up' })}</div><div class="gavel">${GAVEL}</div>` + (level >= 3 ? '<div class="yeter">' + t('smash.enough') + '</div>' : '<div class="yeter small">' + t('smash.warn') + '</div>');
    document.body.appendChild(o);
    sfx('whoosh');
    requestAnimationFrame(() => o.classList.add('in'));
    setTimeout(() => o.classList.add('swing'), 520);
    setTimeout(() => {
      sfx('smash'); try { navigator.vibrate && navigator.vibrate(level >= 3 ? [120, 60, 200] : 120); } catch (e) {}
      const old = $('#cracks'); if (old) old.remove();
      const x = innerWidth * (0.42 + Math.random() * .16), y = innerHeight * (0.36 + Math.random() * .1);
      document.body.insertAdjacentHTML('beforeend', crackSVG(x, y, level));
      document.body.classList.remove('quake'); void document.body.offsetWidth; document.body.classList.add('quake');
      const fl = document.createElement('div'); fl.className = 'flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 300);
      if (level >= 3) for (let i = 0; i < 14; i++) { const sh = document.createElement('div'); sh.className = 'shard'; sh.style.left = (x + (Math.random() - .5) * 160) + 'px'; sh.style.top = (y + (Math.random() - .5) * 120) + 'px'; sh.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg'); sh.style.animationDelay = (Math.random() * 120) + 'ms'; document.body.appendChild(sh); setTimeout(() => sh.remove(), 1600); }
    }, 640);
    setTimeout(() => o.classList.add('out'), 1900);
    setTimeout(() => o.remove(), 2400);
  }

  // ---------- kombinasyonlar: seriye göre farklı sahneler ----------
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function popAvatar({ side = 'left', mood = 'happy', prop = 'none', outfit = 'hoodie', arms = '', say = '', dur = 2300, cls = '' }) {
    document.querySelectorAll('.pop-avatar').forEach((e) => e.remove());
    const el = document.createElement('div'); el.className = `pop-avatar ${side} ${cls}`;
    el.innerHTML = `<div class="pi-char">${window.avatarSVG({ mood, prop, outfit, arms })}</div>${say ? `<div class="pi-say">${say}</div>` : ''}`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => el.classList.add('out'), dur); setTimeout(() => el.remove(), dur + 500);
    return el;
  }
  function throwArc(fromSide, chars, n, spread = 1) {
    const x0 = fromSide === 'left' ? 90 : innerWidth - 90, y0 = innerHeight - 170;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span'); e.className = 'thrown'; e.textContent = chars[i % chars.length];
      const tx = (fromSide === 'left' ? 1 : -1) * (innerWidth * (0.25 + Math.random() * 0.65 * spread)), ty = -(innerHeight * (0.25 + Math.random() * 0.5));
      e.style.left = x0 + 'px'; e.style.top = y0 + 'px'; e.style.setProperty('--tx', tx.toFixed(0) + 'px'); e.style.setProperty('--ty', ty.toFixed(0) + 'px');
      e.style.setProperty('--rot', (Math.random() * 540 - 270).toFixed(0) + 'deg'); e.style.animationDelay = (i * 90) + 'ms'; e.style.fontSize = (22 + Math.random() * 22).toFixed(0) + 'px';
      document.body.appendChild(e); setTimeout(() => e.remove(), 2200 + i * 90);
    }
  }
  function rain(chars, n, dur = 2600) {
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span'); e.className = 'rain'; e.textContent = chars[i % chars.length];
      e.style.left = (Math.random() * 100) + 'vw'; e.style.animationDuration = (1.4 + Math.random() * 1.4) + 's'; e.style.animationDelay = (Math.random() * 900) + 'ms';
      e.style.fontSize = (20 + Math.random() * 24).toFixed(0) + 'px'; e.style.setProperty('--rot', (Math.random() * 360).toFixed(0) + 'deg');
      document.body.appendChild(e); setTimeout(() => e.remove(), dur + 1200);
    }
  }
  function fireworks(bursts = 5) {
    const cv = $('#confetti'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#ffd23f', '#ff4d6d', '#3a86ff', '#2fbf71', '#c77dff', '#ff8c1a', '#fff']; let ps = [];
    for (let b = 0; b < bursts; b++) setTimeout(() => { sfx('pop'); const x = innerWidth * (0.15 + Math.random() * .7), y = innerHeight * (0.12 + Math.random() * .35), c = pick(cols); for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, v = 2.5 + Math.random() * 3.5; ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 25, c }); } }, b * 330);
    let t = 0; (function tick() { ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect(0, 0, cv.width, cv.height); ps.forEach((p) => { p.vy += .05; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.life--; ctx.globalAlpha = Math.max(p.life / 70, 0); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 6.28); ctx.fill(); }); ctx.globalAlpha = 1; ps = ps.filter((p) => p.life > 0); if (++t < 60 * 4) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cv.width, cv.height); })();
  }
  function screenGlow(cls, ms = 1600) { document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), ms); }
  function heal() { const c = $('#cracks'); if (!c) return; for (let i = 0; i < 18; i++) { const e = document.createElement('span'); e.className = 'rain sparkle'; e.textContent = '✨'; e.style.left = (20 + Math.random() * 60) + 'vw'; e.style.top = (20 + Math.random() * 40) + 'vh'; e.style.animationDuration = '1.1s'; document.body.appendChild(e); setTimeout(() => e.remove(), 1300); } clearCracks(); }
  function heartbreak() {
    const h = document.createElement('div'); h.className = 'bigheart'; h.innerHTML = '<span class="hl">❤</span><span class="hr">❤</span>';
    document.body.appendChild(h); sfx('heartbreak'); setTimeout(() => h.classList.add('break'), 650); setTimeout(() => h.remove(), 2300);
  }
  function terlik(level) {
    const t = document.createElement('div'); t.className = 'terlik'; t.textContent = '🩴'; document.body.appendChild(t); sfx('whistle');
    requestAnimationFrame(() => t.classList.add('fly'));
    setTimeout(() => { sfx('smash'); const x = innerWidth / 2, y = innerHeight * 0.42; document.body.insertAdjacentHTML('beforeend', crackSVG(x, y, level)); document.body.classList.remove('quake'); void document.body.offsetWidth; document.body.classList.add('quake'); try { navigator.vibrate && navigator.vibrate(150); } catch (e) {} t.classList.add('hit'); }, 620);
    setTimeout(() => t.remove(), 1700);
  }
  function collapse() { sfx('smash'); setTimeout(() => sfx('boing'), 700); document.body.classList.remove('collapse'); void document.body.offsetWidth; document.body.classList.add('collapse'); setTimeout(() => document.body.classList.remove('collapse'), 1900); }

  function comboRight(n, comeback) {
    if (comeback) { heal(); popAvatar({ side: 'left', mood: 'love', say: pick(t('combo.heal')) }); throwArc('left', ['🤝', '✨', '💛'], 6); return; }
    if (n === 2) { sfx('kiss'); popAvatar({ side: pick(['left', 'right']), mood: 'love', say: pick(t('combo.love')) }); throwArc(Math.random() < .5 ? 'left' : 'right', ['❤️', '💖', '💕', '😘', '💗'], 14); }
    else if (n === 3) { banner(t('combo.b3')); popAvatar({ side: 'right', mood: 'dance', say: t('combo.s3') }); rain(['🎉', '🎈', '✨', '⭐'], 18); }
    else if (n === 4) { banner(t('combo.b4')); popAvatar({ side: 'left', mood: 'cool', say: t('combo.s4') }); rain(['❄️', '⭐', '❄️', '✨'], 22); screenGlow('glow-ice'); }
    else if (n === 5) { banner(t('combo.b5')); popAvatar({ side: 'right', mood: 'proud', prop: 'crown', outfit: 'suit', say: t('combo.s5') }); fireworks(5); screenGlow('glow-gold'); }
    else if (n >= 6) { banner(pick(t('combo.b6', { n, owner: N, mi: S('mi') }))); popAvatar({ side: pick(['left', 'right']), mood: pick(['cool', 'dance', 'proud']), prop: pick(['crown', 'santa']), say: pick(t('combo.s6')) }); fireworks(4); rain(pick([['🚀', '⭐'], ['🎈', '🎉'], ['🎄', '⭐']]), 20); screenGlow('glow-rainbow', 2200); }
  }
  function comboWrong(n, betrayal) {
    if (betrayal) { heartbreak(); popAvatar({ side: 'left', mood: 'cry', say: pick(t('combo.betray')) }); return; }
    if (n === 2 || n === 3) smash(n);
    else if (n === 4) { popAvatar({ side: 'right', mood: 'angry', arms: 'up', say: t('combo.slipper'), dur: 1500 }); setTimeout(() => terlik(3), 450); }
    else if (n >= 5) { collapse(); popAvatar({ side: 'left', mood: 'facepalm', say: pick(t('combo.collapse')), dur: 2400 }); }
  }

  // ---------- cevap beklerken ekranın kenarlarından gelen sahneler ----------
  const AMB = { t: null, timers: [], last: null };
  const later = (ms, fn) => { AMB.timers.push(setTimeout(fn, ms)); };
  function ambLayer() { let el = $('#ambient'); if (!el) { el = document.createElement('div'); el.id = 'ambient'; document.body.appendChild(el); } return el; }
  function clearAmbient(fast) {
    clearTimeout(AMB.t); AMB.timers.forEach(clearTimeout); AMB.timers = [];
    const el = $('#ambient'); if (!el) return;
    if (fast) el.remove(); else { el.classList.add('bye'); setTimeout(() => el.remove(), 350); }
  }
  function mk(html, { left = 0, bottom = 0, top = null, w = 90, cls = '' } = {}, parent) {
    const e = document.createElement('div'); e.className = 'actor ' + cls; e.style.width = w + 'px'; e.style.left = left + 'px';
    if (top != null) e.style.top = top + 'px'; else e.style.bottom = bottom + 'px';
    e.innerHTML = html; (parent || ambLayer()).appendChild(e); return e;
  }
  function move(e, x0, x1, dur, delay = 0, ease = 'ease-in-out', walk = true) {
    if (walk) { later(delay, () => e.classList.add('walking')); later(delay + dur, () => e.classList.remove('walking')); }
    return e.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: dur, delay, fill: 'both', easing: ease });
  }
  function say(e, text, dur = 2000, side = '') {
    const b = document.createElement('div'); b.className = 'asay ' + side; b.textContent = text; e.appendChild(b);
    requestAnimationFrame(() => { b.classList.add('in'); setTimeout(() => { const r = b.getBoundingClientRect(); let dx = 0; if (r.left < 6) dx = 6 - r.left; else if (r.right > innerWidth - 6) dx = innerWidth - 6 - r.right; if (dx) b.style.marginLeft = dx + 'px'; }, 280); }); later(dur, () => b.remove());
  }
  const held = (emoji, cls = '') => `<span class="held2 ${cls}">${emoji}</span>`;
  const AVA = (o) => window.avatarSVG(Object.assign({ mood: 'happy', prop: 'none' }, o));
  const TEAM = (kind, mood) => window.teamSVG({ kind, mood });
  function burst(x, y, chars, n = 8) { for (let i = 0; i < n; i++) { const s = document.createElement('span'); s.className = 'floater'; s.textContent = chars[i % chars.length]; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.setProperty('--dx', (Math.random() * 90 - 45).toFixed(0) + 'px'); s.style.animationDelay = (i * 60) + 'ms'; s.style.zIndex = 58; document.body.appendChild(s); setTimeout(() => s.remove(), 1900); } }

  const SCENES = {
    tamir() {
      const W = innerWidth, cx = Math.min(W * 0.42, 190);
      const modem = mk(PROPS.modem, { left: cx - 50, bottom: 10, w: 100, cls: 'popin' });
      const avatar = mk(AVA({ prop: 'solder' }), { w: 86 }); move(avatar, -120, cx - 130, 1300);
      const dev = mk(TEAM('yazilim') + held('🧰'), { w: 78 }); move(dev, W + 20, cx + 46, 1300, 150);
      later(1450, () => { avatar.classList.add('working'); say(dev, pick(t('sc.tamir.dev'))); for (let i = 0; i < 5; i++) later(i * 260, () => sfx('tap')); burst(cx, innerHeight - 70, ['⚡', '✨', '🔩'], 7); });
      later(3300, () => {
        avatar.classList.remove('working');
        if (Math.random() < .55) { modem.classList.add('fixed'); say(modem, t('sc.tamir.ok'), 1700); sfx('ok'); avatar.innerHTML = AVA({ mood: 'proud', prop: 'solder' }); }
        else { sfx('pop'); burst(cx, innerHeight - 70, ['💥', '💨', '🔥'], 8); say(dev, t('sc.tamir.bad'), 1700); avatar.innerHTML = AVA({ mood: 'shock', prop: 'solder' }); }
      });
      later(5200, () => { move(avatar, cx - 130, -140, 1200); move(dev, cx + 46, W + 40, 1200); modem.classList.add('fade'); });
      return 6600;
    },
    reklam() {
      const W = innerWidth;
      const soft = mk(PROPS.softbox, { w: 64, cls: 'popin' }); move(soft, -90, 4, 700, 0, 'ease-out', false);
      const avatar = mk(AVA({ mood: 'cool', prop: 'none' }), { w: 86 }); move(avatar, -130, 70, 1100, 300);
      const tri = mk(PROPS.tripod, { w: 70, cls: 'popin' }); move(tri, W + 10, Math.min(W * 0.5, 210), 900, 200, 'ease-out', false);
      const cam = mk(TEAM('kamera', 'focus'), { w: 74 }); move(cam, W + 60, Math.min(W * 0.5, 210) + 52, 1100, 350);
      const clap = mk(PROPS.clap.replace('SAHNE 3 · ÇEKİM 12', t('prop.scene')).replace('Yön: BEN', t('prop.dir')), { top: 96, left: W / 2 - 64, w: 128, cls: 'popin clap' });
      later(1500, () => { clap.classList.add('snap'); sfx('clap'); });
      later(1700, () => say(cam, pick(t('sc.reklam.cam'))));
      later(2300, () => { const f = document.createElement('div'); f.className = 'flash soft'; document.body.appendChild(f); setTimeout(() => f.remove(), 300); sfx('shutter');
        avatar.innerHTML = AVA({ mood: 'proud', prop: pick(['none', 'crown']), arms: 'up' });
        say(avatar, pick(t('sc.reklam.avatar')), 2200, 'wide'); });
      later(4400, () => { say(cam, t('sc.reklam.cut')); clap.classList.add('fade'); });
      later(5200, () => { move(avatar, 70, -140, 1100); move(cam, Math.min(W * 0.5, 210) + 52, W + 60, 1100); move(tri, Math.min(W * 0.5, 210), W + 20, 900, 0, 'ease-in', false); move(soft, 4, -90, 700, 0, 'ease-in', false); });
      return 6600;
    },
    mehter() {
      const W = innerWidth, total = W + 360, steps = 7, stepLen = total / steps;
      const crew = [mk(AVA({ mood: 'proud', prop: 'kavuk' }), { w: 84 }), mk(TEAM('kamera') + held('🥁', 'big'), { w: 74 }), mk(TEAM('yazilim') + held('🎺'), { w: 72 })];
      crew.forEach((e, i) => {
        const kf = []; const off = -120 - i * 95;
        for (let s = 0; s <= steps; s++) { kf.push({ transform: `translateX(${off + s * stepLen}px) rotate(0deg)`, offset: s / steps }); }
        // mehter adımı: ilerle, dur, sağa sola dön
        e.animate(kf.map((k, j) => j === 0 ? k : k), { duration: steps * 900, fill: 'both', easing: 'steps(' + steps * 2 + ', jump-none)' });
        e.classList.add('mehter');
      });
      for (let s = 0; s < steps * 2; s++) later(s * 450, () => sfx('drum'));
      later(800, () => say(crew[0], t('sc.mehter'), 1800));
      return steps * 900 + 300;
    },
    drone() {
      const W = innerWidth;
      const g = mk(`<div class="dronewrap">${PROPS.drone}<div class="rope"></div><div class="hang">${AVA({ mood: 'happy', prop: 'santa', arms: 'up' })}</div></div>`, { top: 64, w: 110 });
      const a = g.animate([{ transform: 'translateX(-140px)' }, { transform: `translateX(${W + 40}px)` }], { duration: 6500, fill: 'both', easing: 'linear' });
      sfx('whoosh');
      for (let i = 1; i <= 6; i++) later(i * 850, () => { const r = g.getBoundingClientRect(); const d = document.createElement('span'); d.className = 'drop'; d.textContent = pick(['🎁', '❄️', '🎁', '⭐']); d.style.left = (r.left + 50) + 'px'; d.style.top = (r.bottom - 10) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1600); });
      later(1200, () => say(g, t('sc.drone'), 2200));
      return 6700;
    },
    kahve() {
      const W = innerWidth;
      const dev = mk(TEAM('yazilim', 'shock') + held('📦'), { w: 76, cls: 'run' }); move(dev, -110, W + 40, 1800, 0, 'linear');
      const avatar = mk(AVA({ mood: 'shock', prop: 'none' }), { w: 84, cls: 'run' }); move(avatar, -150, W + 60, 2300, 700, 'linear');
      later(900, () => say(avatar, t('sc.kahve.avatar'), 1800));
      later(300, () => say(dev, t('sc.kahve.dev'), 1400));
      return 3400;
    },
    serenat() {
      const W = innerWidth;
      const avatar = mk(AVA({ mood: 'love', prop: 'none' }) + held('🎸', 'guitar'), { w: 86 }); move(avatar, -130, 40, 1200);
      const cam = mk(TEAM('kamera') + `<div class="signwrap">${PROPS.sign(t('sc.serenat.sign'))}</div>`, { w: 74 }); move(cam, W + 60, Math.min(W * .5, 200), 1300, 200);
      later(1400, () => { avatar.classList.add('strum'); say(avatar, pick(t('sc.serenat.avatar')), 2600, 'wide'); for (let i = 0; i < 6; i++) later(i * 380, () => { sfx('kiss'); burst(80, innerHeight - 150, ['❤️', '🎵', '💕'], 2); }); });
      later(4600, () => { avatar.classList.remove('strum'); move(avatar, 40, -140, 1100); move(cam, Math.min(W * .5, 200), W + 60, 1100); });
      return 6000;
    },
    katamaran() {
      const W = innerWidth;
      const waves = mk(PROPS.waves, { left: 0, bottom: 0, w: W, cls: 'wavesline' });
      const boat = mk(`<div class="boatwrap"><div class="onboard">${AVA({ mood: 'cool', prop: 'pilot' })}</div>${PROPS.boat}</div>`, { bottom: 14, w: 150 });
      boat.animate([{ transform: 'translateX(-170px)' }, { transform: `translateX(${W + 20}px)` }], { duration: 7000, fill: 'both', easing: 'linear' });
      later(1500, () => say(boat, t('sc.katamaran'), 2400, 'wide'));
      later(6200, () => waves.classList.add('fade'));
      return 7200;
    },
    belgesel() {
      const W = innerWidth;
      const avatar = mk(AVA({ mood: 'cool', prop: 'pilot' }) + held('🎮'), { w: 84 }); move(avatar, -120, 30, 1100);
      const dr = mk(`<div class="dronewrap">${PROPS.drone}</div>`, { top: 70, w: 100 });
      dr.animate([{ transform: 'translate(-120px,40px)' }, { transform: `translate(${W * .5}px,0px)`, offset: .5 }, { transform: `translate(${W + 30}px,30px)` }], { duration: 5600, fill: 'both', easing: 'ease-in-out' });
      const horse = mk('<span class="bigemoji">🐎</span>', { w: 60, bottom: 4 }); move(horse, W + 30, -80, 3200, 1200, 'linear', false);
      const eagle = mk('<span class="bigemoji">🦅</span>', { top: 150, w: 50 }); move(eagle, -60, W + 40, 3800, 600, 'ease-in-out', false);
      later(1200, () => { say(avatar, pick(t('sc.belgesel')), 2600, 'wide'); sfx('whoosh'); });
      later(4600, () => move(avatar, 30, -140, 1100));
      return 6000;
    },
    yemek() {
      const W = innerWidth;
      const plate = mk('<div class="emo">🍲</div>', { left: 120, bottom: 20, w: 60, cls: 'popin' });
      const avatar = mk(AVA({ mood: 'cool' }) + held('🧂', 'salt'), { w: 86 }); move(avatar, -120, 30, 1000);
      const dev = mk(TEAM('yazilim', 'shock') + held('🍴'), { w: 72 }); move(dev, W + 40, 200, 1100, 200);
      later(1200, () => { avatar.classList.add('sprinkle'); say(avatar, t('sc.yemek.1'), 2000); for (let i = 0; i < 14; i++) later(i * 90, () => burst(150, innerHeight - 110, ['·', '✦', '·'], 1)); });
      later(2600, () => say(dev, t('sc.yemek.2'), 1500));
      later(3200, () => { avatar.innerHTML = AVA({ mood: 'wink' }) + held('🧂', 'salt'); say(avatar, t('sc.yemek.3'), 1400); });
      later(4800, () => { move(avatar, 30, -140, 1000); move(dev, 200, W + 40, 900); plate.classList.add('fade'); });
      return 6000;
    },
    alarm() {
      const bed = mk('<div class="emo big2">🛏️</div>', { left: 30, bottom: 10, w: 120, cls: 'popin' });
      const avatar = mk(AVA({ mood: 'sleep' }), { left: 58, bottom: 34, w: 70, cls: 'popin lying' });
      const clock = mk('<div class="emo">⏰</div>', { left: 150, bottom: 30, w: 50, cls: 'popin ringing' });
      later(600, () => { for (let i = 0; i < 6; i++) later(i * 140, () => sfx('beep')); say(clock, t('sc.alarm.ring'), 1200); });
      later(1800, () => { clock.classList.remove('ringing'); clock.classList.add('smack'); sfx('tap'); say(avatar, t('sc.alarm.avatar'), 1800); });
      later(3600, () => { clock.classList.remove('smack'); clock.classList.add('ringing'); for (let i = 0; i < 6; i++) later(i * 140, () => sfx('beep')); });
      later(4300, () => { clock.classList.add('fly'); sfx('whoosh'); say(avatar, t('sc.alarm.day'), 1600); });
      later(6000, () => [bed, avatar, clock].forEach((e) => e.classList.add('fade')));
      return 6600;
    },
    cay() {
      const W = innerWidth;
      const cam = mk(TEAM('kamera') + held('🫖', 'big'), { w: 74 }); move(cam, -110, 40, 1000);
      const avatar = mk(AVA({ mood: 'happy' }), { w: 84 }); move(avatar, W + 40, 190, 1100, 300);
      later(1200, () => { say(cam, t('sc.cay.1'), 1800); burst(110, innerHeight - 160, ['☕', '♨️'], 4); });
      later(2700, () => say(avatar, t('sc.cay.2'), 1900, 'wide'));
      later(4300, () => { say(cam, t('sc.cay.3'), 1400); });
      later(5600, () => { move(cam, 40, -120, 900); move(avatar, 190, W + 40, 900); });
      return 6700;
    },
    yazici() {
      const W = innerWidth;
      const pr = mk('<div class="printer"><div class="bed"><span class="obj">🦆</span></div></div>', { left: 120, bottom: 8, w: 110, cls: 'popin' });
      const avatar = mk(AVA({ mood: 'happy' }), { w: 84 }); move(avatar, -120, 20, 1000);
      later(1000, () => { pr.classList.add('printing'); say(avatar, t('sc.yazici.1'), 2000, 'wide'); for (let i = 0; i < 10; i++) later(i * 220, () => sfx('tap')); });
      later(3400, () => {
        if (Math.random() < .5) { pr.classList.add('done'); sfx('ok'); say(pr, t('sc.yazici.ok'), 1600); avatar.innerHTML = AVA({ mood: 'proud', arms: 'up' }); }
        else { pr.classList.add('spaghetti'); sfx('no'); say(pr, t('sc.yazici.bad'), 1600); avatar.innerHTML = AVA({ mood: 'facepalm' }); }
      });
      later(5300, () => { move(avatar, 20, -140, 1000); pr.classList.add('fade'); });
      return 6500;
    },
    orkestra() {
      const W = innerWidth;
      const avatar = mk(AVA({ mood: 'proud', arms: 'up' }) + held('🪄', 'baton'), { w: 86 }); move(avatar, -120, 20, 900);
      const cam = mk(TEAM('kamera', 'focus') + held('🎻'), { w: 70 }); move(cam, W + 30, 130, 1000, 150);
      const dev = mk(TEAM('yazilim', 'focus') + held('🎺'), { w: 70 }); move(dev, W + 90, 210, 1100, 250);
      later(1200, () => { avatar.classList.add('conduct'); say(avatar, t('sc.orkestra.1'), 2000); for (let i = 0; i < 8; i++) later(i * 300, () => { sfx(i % 2 ? 'beep' : 'ding2'); burst(170, innerHeight - 140, ['🎵', '🎶'], 1); }); });
      later(3700, () => say(dev, t('sc.orkestra.2'), 1600, 'wide'));
      later(5200, () => { move(avatar, 20, -140, 900); move(cam, 130, W + 30, 900); move(dev, 210, W + 90, 900); });
      return 6300;
    },
    robot() {
      const W = innerWidth;
      const ring = mk('<div class="ring"></div>', { left: 60, bottom: 6, w: 200, cls: 'popin' });
      const r1 = mk('<div class="emo">🤖</div>', { left: 70, bottom: 14, w: 50 }), r2 = mk('<div class="emo flip">🤖</div>', { left: 200, bottom: 14, w: 50 });
      const avatar = mk(AVA({ mood: 'happy' }) + held('🎮'), { w: 74 }); move(avatar, -110, -6, 900);
      later(900, () => { say(avatar, t('sc.robot.1'), 1500); });
      later(2200, () => { r1.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(60px)' }], { duration: 400, fill: 'forwards' }); r2.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-20px)' }, { transform: 'translateX(120px) rotate(200deg)' }], { duration: 900, fill: 'forwards', delay: 300 }); later(500, () => sfx('drum')); });
      later(3400, () => { say(avatar, t('sc.robot.2'), 1700); avatar.innerHTML = AVA({ mood: 'dance' }) + held('🎮'); sfx('ok'); });
      later(5000, () => { [ring, r1, r2].forEach((e) => e.classList.add('fade')); move(avatar, -6, -140, 900); });
      return 6100;
    },
    defile() {
      const W = innerWidth;
      const avatar = mk(AVA({ mood: 'cool', outfit: 'suit' }), { w: 86, cls: 'catwalk' }); move(avatar, -120, W + 40, 4200, 0, 'linear');
      const cam = mk(TEAM('kamera', 'shock') + held('📸'), { w: 70, bottom: 0 }); move(cam, W + 30, W - 110, 700, 0, 'ease-out');
      for (let i = 0; i < 5; i++) later(800 + i * 600, () => { const f = document.createElement('div'); f.className = 'flash soft'; document.body.appendChild(f); setTimeout(() => f.remove(), 200); sfx('shutter'); });
      later(1300, () => say(avatar, t('sc.defile'), 1800, 'wide'));
      later(4300, () => move(cam, W - 110, W + 30, 700));
      return 5200;
    },
    jordan() {
      const W = innerWidth;
      const box = mk('<div class="shoebox">' + t('sc.jordan.box') + '<br><small>?</small></div>', { left: 120, bottom: 10, w: 90, cls: 'popin' });
      const avatar = mk(AVA({ mood: 'shock' }), { w: 84 }); move(avatar, -120, 20, 900);
      later(1100, () => { box.classList.add('open'); sfx('pop'); rain(['👟', '👟', '✨'], 14); avatar.innerHTML = AVA({ mood: 'love' }); say(avatar, t('sc.jordan.1'), 1800); });
      later(3000, () => { avatar.innerHTML = AVA({ mood: 'dance' }); avatar.classList.add('dancing'); say(avatar, t('sc.jordan.2'), 1500); });
      later(4800, () => { avatar.classList.remove('dancing'); move(avatar, 20, -140, 900); box.classList.add('fade'); });
      return 5900;
    },
    thy() {
      const W = innerWidth;
      const pl = mk(`<div class="plane">✈️<span class="win">${AVA({ mood: 'happy', prop: 'none' })}</span></div>`, { top: 80, w: 120 });
      pl.animate([{ transform: 'translate(-150px,30px) rotate(-6deg)' }, { transform: `translate(${W + 40}px,-20px) rotate(-6deg)` }], { duration: 5200, fill: 'both', easing: 'ease-in-out' });
      later(300, () => { sfx('ding2'); });
      later(900, () => say(pl, t('sc.thy.1'), 2400, 'wide'));
      later(3500, () => say(pl, t('sc.thy.2'), 1500, 'wide'));
      return 5400;
    },
    futbol() {
      const W = innerWidth;
      const dev = mk(TEAM('yazilim'), { w: 66 }); move(dev, -100, 10, 800);
      const avatar = mk(AVA({ mood: 'happy' }), { w: 80 }); move(avatar, W / 2 - 40, W / 2 - 40, 10, 0, 'linear', false); avatar.classList.add('popin');
      const cam = mk(TEAM('kamera'), { w: 66 }); move(cam, W + 40, Math.min(W - 90, 280), 800);
      const ball = mk('<div class="emo">⚽</div>', { left: 60, bottom: 8, w: 34 });
      const pass = (x0, x1, t) => later(t, () => { ball.animate([{ transform: `translate(${x0}px,0)` }, { transform: `translate(${(x0 + x1) / 2}px,-50px) rotate(360deg)` }, { transform: `translate(${x1}px,0) rotate(720deg)` }], { duration: 600, fill: 'forwards' }); sfx('tap'); });
      pass(0, W / 2 - 80, 900); pass(W / 2 - 80, Math.min(W - 90, 280) - 60, 1700);
      later(1100, () => say(avatar, t('sc.futbol.1'), 1500));
      later(2600, () => { say(cam, t('sc.futbol.2'), 1500); sfx('ok'); confetti(30); });
      later(4300, () => { [dev, avatar, cam, ball].forEach((e) => e.classList.add('fade')); });
      return 5000;
    },
    tombala() {
      const bag = mk('<div class="emo big2">👜</div>', { left: 20, bottom: 10, w: 70, cls: 'popin shakebag' });
      const avatar = mk(AVA({ mood: 'happy', prop: 'santa' }), { w: 84 }); move(avatar, innerWidth + 40, 150, 1000);
      [23, 7, 51, 90].forEach((n, i) => later(900 + i * 700, () => { const b = mk(`<div class="numball">${n}</div>`, { left: 60, bottom: 60, w: 40, cls: 'popin' }); b.animate([{ transform: 'translateY(0)' }, { transform: `translate(${40 + i * 30}px,-${80 + i * 20}px)` }], { duration: 500, fill: 'forwards' }); sfx('tap'); }));
      later(3700, () => { avatar.innerHTML = AVA({ mood: 'dance', prop: 'santa' }); say(avatar, t('sc.tombala'), 1600); sfx('ok'); confetti(40); });
      later(5200, () => [bag, avatar].forEach((e) => e.classList.add('fade')));
      return 5800;
    },
    kardan() {
      const W = innerWidth;
      const man = mk('<div class="emo big2">⛄</div>', { left: 110, bottom: 8, w: 70, cls: 'grow' });
      const avatar = mk(AVA({ mood: 'happy', prop: 'santa' }), { w: 80 }); move(avatar, -110, 20, 900);
      const dev = mk(TEAM('yazilim'), { w: 66 }); move(dev, W + 40, 210, 900, 200);
      later(1000, () => say(avatar, t('sc.kardan.1'), 2000, 'wide'));
      later(2600, () => { const sb = mk('<div class="emo">⚪</div>', { left: 210, bottom: 70, w: 30 }); sb.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-110px,-40px)' }, { transform: 'translate(-180px,10px)' }], { duration: 600, fill: 'forwards' }); sfx('whoosh'); later(600, () => { sb.remove(); sfx('pop'); burst(60, innerHeight - 120, ['❄️', '💥'], 6); avatar.innerHTML = AVA({ mood: 'shock', prop: 'santa' }); say(avatar, t('sc.kardan.2'), 1600, 'wide'); }); });
      later(4700, () => { move(avatar, 20, -140, 900); move(dev, 210, W + 40, 900); man.classList.add('fade'); });
      return 5900;
    },
    kebap() {
      const W = innerWidth;
      const grill = mk('<div class="grill">🍢🍢🍢</div>', { left: 100, bottom: 8, w: 110, cls: 'popin' });
      const avatar = mk(AVA({ mood: 'happy' }) + held('🪭', 'fan'), { w: 84 }); move(avatar, -120, 10, 900);
      later(1000, () => { avatar.classList.add('fanning'); say(avatar, t('sc.kebap.1'), 1800); for (let i = 0; i < 8; i++) later(i * 250, () => burst(160, innerHeight - 90, ['💨', '🔥'], 1)); });
      later(3000, () => { const g = mk('<div class="emo">' + t('sc.kebap.guest') + '</div>', { left: W, bottom: 70, w: 40 }); g.animate([{ transform: 'translateX(0)' }, { transform: `translateX(-${W - 200}px)` }], { duration: 900, fill: 'forwards' }); later(900, () => say(g, t('sc.kebap.2'), 1000)); later(1500, () => { say(avatar, t('sc.kebap.3'), 1500); g.animate([{ transform: `translateX(-${W - 200}px)` }, { transform: 'translateX(40px)' }], { duration: 500, fill: 'forwards' }); }); });
      later(5400, () => { avatar.classList.remove('fanning'); move(avatar, 10, -140, 900); grill.classList.add('fade'); });
      return 6500;
    },
    kalp() {
      const W = innerWidth;
      const avatar = mk(AVA({ mood: 'love' }), { w: 84 }); move(avatar, -120, 20, 900);
      const bal = mk('<div class="balloon">❤️</div>', { left: 70, bottom: 120, w: 60, cls: 'popin float' });
      const dev = mk(TEAM('yazilim', 'focus') + held('📌'), { w: 68 }); move(dev, W + 40, 120, 1600, 600);
      later(1000, () => say(avatar, t('sc.kalp.1'), 1600));
      later(2400, () => { bal.classList.remove('float'); bal.classList.add('popit'); sfx('pop'); say(dev, t('sc.kalp.2'), 1200); });
      later(3200, () => { avatar.innerHTML = AVA({ mood: 'cry' }); say(avatar, t('sc.kalp.3'), 1800, 'wide'); });
      later(5000, () => { move(avatar, 20, -140, 900); move(dev, 120, W + 40, 900); });
      return 6100;
    },
    atli() {
      const W = innerWidth;
      const yurt = mk('<div class="emo big2">⛺</div>', { left: 10, bottom: 8, w: 70, cls: 'popin' });
      const rider = mk(`<div class="rider"><span class="emo big2 flip">🐎</span><span class="on">${AVA({ mood: 'proud', prop: 'none' })}</span></div>`, { bottom: 6, w: 110 });
      rider.animate([{ transform: `translateX(${W + 20}px)` }, { transform: 'translateX(-160px)' }], { duration: 4200, fill: 'both', easing: 'linear' });
      for (let i = 0; i < 12; i++) later(i * 320, () => sfx('drum'));
      later(900, () => say(rider, t('sc.atli'), 2200, 'wide'));
      later(4500, () => yurt.classList.add('fade'));
      return 5000;
    },
    telsiz() {
      const ant = mk(PROPS.antenna, { left: 8, bottom: 0, w: 46, cls: 'popin' });
      const avatar = mk(AVA({ mood: 'happy', prop: 'headphones' }), { w: 84 }); move(avatar, -120, 52, 1100);
      later(1300, () => { const w = document.createElement('div'); w.className = 'rwaves'; ant.appendChild(w); say(avatar, t('sc.telsiz'), 2400, 'wide'); [0, 1, 2, 3, 4, 5, 6].forEach((i) => later(i * 160 + (i > 3 ? 300 : 0), () => sfx('beep'))); });
      later(4300, () => { move(avatar, 52, -140, 1100); ant.classList.add('fade'); });
      return 5600;
    }
  };
  const SCENE_BY_CAT = { gundelik: ['kahve', 'yemek', 'alarm', 'cay', 'robot'], yemek: ['yemek', 'kebap', 'cay', 'kahve'], teknoloji: ['tamir', 'yazici', 'orkestra', 'robot', 'drone'], stil: ['reklam', 'defile'], is: ['reklam', 'kahve', 'yazici', 'futbol'], yilbasi: ['drone', 'tombala', 'kardan'], ask: ['serenat', 'kalp', 'kardan'], huy: ['alarm', 'robot', 'serenat', 'futbol', 'kebap'], genel: ['kahve', 'drone', 'kardan', 'tombala', 'orkestra'] };
  const ALLOWED = [...new Set(Object.values(SCENE_BY_CAT).flat())];
  function scheduleAmbient(cat, delay = 900) {
    if (delay === 900) clearAmbient(true);
    AMB.cat = cat; clearTimeout(AMB.t);
    AMB.t = setTimeout(() => {
      if (state.locked || !$('#s-quiz').classList.contains('active')) return;
      const safe = (n) => !!SCENES[n];
      let opts = (SCENE_BY_CAT[cat] || []).filter((n) => n !== AMB.last && safe(n));
      if (!opts.length) opts = ALLOWED.filter((n) => n !== AMB.last && safe(n));
      if (!opts.length) return;
      const forced = new URLSearchParams(location.search).get('sahne');
      const name = forced && SCENES[forced] ? forced : pick(opts); AMB.last = name;
      const dur = SCENES[name]();
      // cevap gelmezse sahneler art arda devam eder
      later(dur, () => { const el = $('#ambient'); if (el) el.innerHTML = ''; if (!state.locked) scheduleAmbient(cat, 700); });
    }, delay);
  }

  // ---------- sonuç: ekip ağacı kurup süs topunu asıyor ----------
  function buildScene(score) {
    const box = $('#tree'); const svg = box.querySelector('svg'); if (!svg) return;
    box.classList.add('building'); box.classList.remove('assemble', 'lit');
    box.querySelectorAll('.tscene').forEach((e) => e.remove());
    const sc = document.createElement('div'); sc.className = 'tscene'; box.appendChild(sc);
    const run = () => {
      const W = box.clientWidth, H = box.clientHeight;
      const dev = mk(TEAM('yazilim'), { w: 70, bottom: 6 }, sc), cam = mk(TEAM('kamera'), { w: 72, bottom: 6 }, sc);
      const crate = mk('<div class="crate">' + t('build.crate') + '</div>', { w: 120, bottom: 40 }, sc);
      move(dev, -160, W / 2 - 110, 1500); move(cam, -90, W / 2 + 30, 1500); move(crate, -150, W / 2 - 60, 1500, 0, 'ease-in-out', false);
      later(1600, () => { crate.classList.add('open'); sfx('pop'); say(dev, t('build.manual'), 1500); });
      later(2300, () => {
        crate.remove(); box.classList.add('assemble');
        for (let i = 0; i < 12; i++) later(i * 120, () => sfx('tap'));
        const avatar = mk(AVA({ mood: 'happy', prop: 'solder' }), { w: 80, bottom: 6 }, sc); move(avatar, W + 20, W - 120, 900);
        later(1000, () => say(avatar, t('build.done'), 1500));
        later(2000, () => { box.classList.add('lit'); sfx('ok'); });
        // merdiven + süs topu
        const me = svg.querySelector('.orn.me'); const vb = svg.viewBox.baseVal;
        later(2700, () => {
          let px = W / 2, py = H * 0.8;
          if (me) { const c = me.querySelector('circle.bb') || me.querySelector('circle:nth-of-type(2)') || me.querySelector('circle'); px = (+c.getAttribute('cx') / vb.width) * W; py = (+c.getAttribute('cy') / vb.height) * H; }
          const ladH = Math.max(60, H - py - 10);
          const lad = document.createElement('div'); lad.className = 'ladder'; lad.style.left = (px + 26) + 'px'; lad.style.height = ladH + 'px'; sc.appendChild(lad);
          move(cam, W / 2 + 30, px + 34, 700); later(700, () => cam.classList.add('holding'));
          avatar.animate([{ transform: `translateX(${W - 120}px) translateY(0)` }, { transform: `translateX(${px + 6}px) translateY(0)`, offset: .4 }, { transform: `translateX(${px + 6}px) translateY(${-(ladH - 90)}px)` }], { duration: 1800, fill: 'both', easing: 'ease-in-out' });
          later(1900, () => {
            box.classList.add('hung'); sfx('ding2');
            const line = score >= TOTAL ? t('build.l1') : score >= 9 ? t('build.l2') : score >= 5 ? t('build.l3') : t('build.l4');
            say(avatar, line, 2200, 'wide'); if (score >= TOTAL) fireworks(4); if (score <= 4) avatar.innerHTML = AVA({ mood: 'facepalm' });
          });
          later(4300, () => { cam.classList.remove('holding'); say(cam, t('build.bill', { e: S('e') }), 1600); lad.classList.add('fade');
            later(900, () => { [dev, cam].forEach((e) => e.classList.add('bow')); avatar.animate([{ transform: `translateX(${px + 6}px) translateY(0)` }, { transform: `translateX(${W + 40}px) translateY(0)` }], { duration: 1200, fill: 'both' }); move(dev, W / 2 - 110, -160, 1200, 500); move(cam, px + 34, W + 60, 1200, 500); });
            later(2600, () => { sc.remove(); box.classList.remove('building'); });
          });
        });
      });
    };
    // kullanıcı ağacı görünce başlasın
    const io = new IntersectionObserver((ents) => { if (ents.some((e) => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: .35 });
    io.observe(box);
    setTimeout(() => { if (!box.classList.contains('assemble')) box.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 3200);
  }
})();
