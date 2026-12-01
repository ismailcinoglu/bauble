/* Yılbaşı Ağacı — oluşturma / düzenleme sihirbazı */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = new URL('.', location.href).href.replace(/[?#].*$/, '');
  const t = window.t;
  const MIN_Q = 6, MAX_Q = 15, START_Q = 10;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rid = () => 'q' + Math.random().toString(36).slice(2, 7);
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2400); }
  async function api(a, body) {
    const r = await fetch('api.php?a=' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ lang: window.LANG }, body || {})) });
    let j = null; try { j = await r.json(); } catch (e) {}
    return j || { ok: false, err: t('c.noserver') };
  }
  // şablon seti dile göre: tr → TEMPLATES, en → TEMPLATES_EN (templates_en.js)
  const tplSet = () => (window.LANG === 'en' ? window.TEMPLATES_EN : window.TEMPLATES);
  const tplCats = () => (window.LANG === 'en' ? window.TEMPLATE_CATS_EN : window.TEMPLATE_CATS);
  const tplById = (id) => window.TEMPLATES.concat(window.TEMPLATES_EN).find((x) => x.id === id);
  const nm = () => (S.n || '').trim() || t('c.you');
  const fill = (s, dogru) => window.fillName(s, nm(), dogru);
  const cueName = (k) => window.tl('cue.' + k, window.CUES[k].t);
  const titled = (k) => { const c = window.CUES[k]; return c && Object.assign({}, c, { t: cueName(k) }); }; // önizleme çaların başlığı dile göre

  // ---------- durum ----------
  let S = null;            // { n, look, th, qs, ph }
  let edit = null;         // düzenleme modu: { t, k }
  const blankState = () => ({ n: '', look: Object.assign({}, window.DEFAULT_LOOK), th: { k: 'mariah' }, qs: [], ph: [], lang: window.LANG });
  function fromTpl(x) {
    return { id: rid(), tpl: x.id, c: x.c, q: x.q, o: x.o.slice(), a: null, ok: Object.assign({}, x.ok), no: Object.assign({}, x.no) };
  }
  function starterQs() {
    // her kategoriden dengeli, rastgele START_Q soru
    const byCat = {}; tplSet().forEach((x) => (byCat[x.c] = byCat[x.c] || []).push(x));
    const cats = shuffle(Object.keys(byCat)); Object.keys(byCat).forEach((c) => (byCat[c] = shuffle(byCat[c])));
    const out = []; let i = 0;
    while (out.length < START_Q) { const c = cats[i++ % cats.length]; const x = byCat[c].pop(); if (x) out.push(fromTpl(x)); }
    return out;
  }
  // taslak: sayfa kapanırsa kaybolmasın (fotoğraflar hariç, çok yer kaplar)
  const DRAFT = 'nyt_draft';
  function saveDraft() { if (edit) return; store.set(DRAFT, JSON.stringify(Object.assign({}, S, { ph: [], lang: window.LANG }))); }

  // ---------- karşılama ----------
  let drawHero = () => {};
  (function hero() {
    const box = $('#heroTree'); if (!box) return;
    const names = t('hero.names');
    const orns = window.ORNAMENTS.map((o) => o.id);
    const entries = names.map((n, i) => ({ id: 'h' + i, n, s: [12, 10, 9, 9, 7, 6, 6, 5, 4, 3, 2, 0, 0, 1][i], t: i, o: orns[(i * 5) % orns.length] }));
    let k = 0;
    const draw = () => { const look = k % 2 ? window.randomLook() : window.DEFAULT_LOOK; box.innerHTML = window.drawTree({ entries, total: 12, look, name: t('hero.name'), title: t('hero.title'), say: t('hero.say')[k % 3] }); k++; };
    drawHero = draw; draw(); setInterval(() => { if (!$('#v-home').classList.contains('hidden')) draw(); }, 4200);
  })();
  function mine() { try { return JSON.parse(store.get('nyt_mine') || '[]'); } catch (e) { return []; } }
  function renderMine() {
    const list = mine();
    $('#mineCard').classList.toggle('hidden', !list.length);
    $('#mineList').innerHTML = list.map((m) => `<div class="mine"><b>${esc(m.n)}</b><a href="${esc(BASE + m.t)}" target="_blank" rel="noopener">${t('mine.open')}</a><a href="${esc(BASE + '#duzenle=' + m.t + '.' + m.k)}" class="ed">${t('mine.edit')}</a></div>`).join('');
  }

  // ---------- görünüm ----------
  let step = 1;
  function view(v) { syncSw(); $('#v-home').classList.toggle('hidden', v !== 'home'); $('#v-make').classList.toggle('hidden', v !== 'make'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function go(n, force) {
    if (!force) for (let s = step; s < n; s++) { const e = check(s); if (e) { toast(e); if (s !== step) go(s, true); return; } }
    step = n;
    $$('.step').forEach((el) => el.classList.toggle('hidden', el.id !== 'st' + n));
    $$('#steps button').forEach((b) => { const s = +b.dataset.s; b.classList.toggle('on', s === n); b.classList.toggle('done', s < n); });
    if (n === 2) renderQs();
    if (n === 3) renderThemes();
    if (n === 4) renderPublish();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function check(s) {
    if (s === 1) { if ((S.n || '').trim().length < 2) { $('#ownerName').focus(); return t('c.needName'); } }
    if (s === 2) {
      if (S.qs.length < MIN_Q) return t('c.minq', { n: MIN_Q });
      if (S.qs.length > MAX_Q) return t('c.maxq', { n: MAX_Q });
      const miss = S.qs.findIndex((q) => q.a == null);
      if (miss >= 0) { if (step === 2) flashQ(miss); return t('c.pick', { n: miss + 1 }); }
      const empty = S.qs.findIndex((q) => !q.q.trim() || q.o.some((o) => !o.trim()));
      if (empty >= 0) { if (step === 2) flashQ(empty); return t('c.empty', { n: empty + 1 }); }
    }
    return '';
  }
  $('#steps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.s, +b.dataset.s < step); });
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.next)));
  $('#goCreate').addEventListener('click', () => {
    edit = null; let d = null; try { d = JSON.parse(store.get(DRAFT) || 'null'); } catch (e) {}
    S = d && d.qs && d.qs.length ? Object.assign(blankState(), d, { ph: [], lang: window.LANG }) : Object.assign(blankState(), { qs: starterQs() });
    if (d && d.qs && d.qs.length) { if ((d.lang || 'tr') !== window.LANG) swapTplQs(); toast(t('c.draft')); }
    startMake();
  });
  function startMake() {
    $('#editBar').classList.toggle('hidden', !edit);
    $('#ownerName').value = S.n || '';
    renderLook(); renderPhotos(); view('make'); go(1, true);
  }

  // ---------- 1: karakter ----------
  const GROUPS = [['skin', 'sw'], ['hair', ''], ['hairColor', 'sw'], ['beard', ''], ['glasses', ''], ['outfit', ''], ['outfitColor', 'sw'], ['lashes', ''], ['lips', '']];
  const olabel = (g, o) => window.tl('char.' + g + '.' + o.id, o.label);
  const PREV_MOODS = [['happy', 'santa'], ['wink', 'santa'], ['cool', 'none'], ['dance', 'none'], ['angry', 'none'], ['cry', 'none']];
  function renderLook() {
    S.look = window.cleanLook(S.look);
    $('#lookOpts').innerHTML = GROUPS.map(([g, kind]) => { const label = t('grp.' + g); return `<div class="og"><span class="ol">${label}</span><div class="oc">${window.CHAR_OPTS[g].map((o) =>
      kind === 'sw' ? `<button class="sw${S.look[g] === o.id ? ' on' : ''}" data-g="${g}" data-v="${o.id}" title="${esc(olabel(g, o))}" aria-label="${esc(label + ': ' + olabel(g, o))}" style="--c:${o.c}"></button>`
        : `<button class="chip${S.look[g] === o.id ? ' on' : ''}" data-g="${g}" data-v="${o.id}">${esc(olabel(g, o))}</button>`).join('')}</div></div>`; }).join('');
    drawLook();
  }
  let pm = 0;
  function drawLook() {
    $('#lookPrev').innerHTML = window.charSVG(S.look, { mood: PREV_MOODS[pm % PREV_MOODS.length][0], prop: PREV_MOODS[pm % PREV_MOODS.length][1] });
    $('#moodPrev').innerHTML = PREV_MOODS.map(([m, p], i) => `<button class="mp${i === pm % PREV_MOODS.length ? ' on' : ''}" data-i="${i}" aria-label="${m}">${window.charSVG(S.look, { mood: m, prop: p })}</button>`).join('');
  }
  $('#lookOpts').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-g]'); if (!b) return;
    S.look[b.dataset.g] = b.dataset.v;
    $$(`#lookOpts [data-g="${b.dataset.g}"]`).forEach((x) => x.classList.toggle('on', x === b));
    drawLook(); saveDraft();
  });
  $('#moodPrev').addEventListener('click', (e) => { const b = e.target.closest('.mp'); if (b) { pm = +b.dataset.i; drawLook(); } });
  $('#randLook').addEventListener('click', () => { S.look = window.randomLook(); renderLook(); saveDraft(); });
  $('#ownerName').addEventListener('input', (e) => { S.n = e.target.value.replace(/\s+/g, ' ').slice(0, 20); saveDraft(); });

  // fotoğraflar
  const PSLOTS = ['ok', 'no', 'cool', 'think'], PEMO = { ok: '😄', no: '😤', cool: '😎', think: '🤔' };
  const photoSrc = (p) => p.src || (p.f ? 'img.php?f=' + encodeURIComponent(p.f) : '');
  function renderPhotos() {
    $('#photos').innerHTML = PSLOTS.map((m) => {
      const em = PEMO[m], label = t('ph.' + m), when = t('ph.' + m + 'w');
      const p = S.ph.find((x) => x.m === m);
      return `<label class="ps${p ? ' has' : ''}" data-m="${m}">${p ? `<img src="${esc(photoSrc(p))}" alt="">` : `<span class="em">${em}</span>`}
        <b>${label}</b><small>${when}</small><input type="file" accept="image/*" data-m="${m}" hidden>${p ? `<button class="x" data-m="${m}" aria-label="${t('ph.remove')}">✕</button>` : ''}</label>`;
    }).join('');
    if (S.ph.length) $('#photoBox').open = true;
  }
  $('#photos').addEventListener('click', (e) => {
    const x = e.target.closest('.x'); if (!x) return; e.preventDefault();
    S.ph = S.ph.filter((p) => p.m !== x.dataset.m); renderPhotos();
  });
  $('#photos').addEventListener('change', async (e) => {
    const inp = e.target; const f = inp.files && inp.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) return toast(t('ph.notimg'));
    try {
      const d = await squarePhoto(f);
      S.ph = S.ph.filter((p) => p.m !== inp.dataset.m).concat([{ m: inp.dataset.m, d, src: d }]);
      renderPhotos();
    } catch (err) { toast(t('ph.fail')); }
  });
  // ortadan kare kırp, 360 px'e küçült
  function squarePhoto(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        const s = Math.min(img.naturalWidth, img.naturalHeight), out = 360;
        const c = document.createElement('canvas'); c.width = c.height = out;
        const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out, out);
        // yüz genelde üst-orta bölgede: dikey fotoğrafta biraz yukarıdan kırp
        const sx = (img.naturalWidth - s) / 2, sy = img.naturalHeight > img.naturalWidth ? (img.naturalHeight - s) * 0.3 : 0;
        ctx.drawImage(img, sx, sy, s, s, 0, 0, out, out);
        URL.revokeObjectURL(url);
        let d = c.toDataURL('image/webp', 0.85); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', 0.86);
        res(d);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(); };
      img.src = url;
    });
  }

  // ---------- 2: sorular ----------
  let openMusic = null, openEdit = null;
  function renderQs() {
    const done = S.qs.filter((q) => q.a != null).length, n = S.qs.length;
    $('#qStatus').innerHTML = `<b>${t('q.st.n', { n })}</b> · ${done === n && n ? t('q.st.all') : `<span class="warn">${t('q.st.part', { done, n })}</span>`}` + (n < MIN_Q ? ` · <span class="warn">${t('q.st.min', { n: MIN_Q })}</span>` : '');
    $('#addTpl').disabled = $('#addOwn').disabled = n >= MAX_Q;
    $('#qList').innerHTML = S.qs.map((q, i) => qCard(q, i)).join('');
    // cevap işaretlendikçe ağaç kat kat büyür; hepsi bitince yıldız yanar
    const ready = n >= MIN_Q && done === n;
    $('#growTree').innerHTML = window.drawTree({ total: Math.max(n, 1), progress: n ? (ready ? 1 : Math.min(.99, done / n)) : 0, entries: [], look: S.look, name: nm(), title: ready ? t('grow.ready') : t('grow.n', { done, n }), say: t('grow.say')[ready ? 0 : done ? 1 : 2] });
    if (ready && !renderQs.wasReady) { renderQs.wasReady = true; if (step === 2) toast(t('grow.toast')); }
    if (!ready) renderQs.wasReady = false;
  }
  const cueTitle = (r) => (r.yt ? t('q.ytCue') : window.CUES[r.cue] ? cueName(r.cue) : t('q.randSound'));
  function qCard(q, i) {
    const dogru = q.a != null ? q.o[q.a] : '…';
    const editing = openEdit === q.id, music = openMusic === q.id;
    let h = `<div class="q card${q.a == null ? ' need' : ''}" data-id="${q.id}"><div class="qtop"><span class="qn">${i + 1}</span>`;
    h += editing ? `<textarea class="qt" maxlength="140" rows="2" data-f="q">${esc(fill(q.q))}</textarea>` : `<p class="qt">${esc(fill(q.q))}</p>`;
    h += `</div><div class="qo">${q.o.map((o, k) => editing
      ? `<div class="oe${q.a === k ? ' on' : ''}"><button class="tick" data-k="${k}" aria-label="${t('q.correct')}">${q.a === k ? '✅' : '◯'}</button><input maxlength="60" data-f="o" data-k="${k}" value="${esc(o)}" placeholder="${t('q.opt', { n: k + 1 })}"></div>`
      : `<button class="o${q.a === k ? ' on' : ''}" data-k="${k}">${q.a === k ? '✅ ' : ''}${esc(o)}</button>`).join('')}</div>`;
    if (music) h += musicPanel(q, dogru);
    h += `<div class="qact"><button class="mini${editing ? ' on' : ''}" data-act="edit">${editing ? t('q.done') : t('q.edit')}</button>${q.tpl ? '<button class="mini" data-act="swap">' + t('q.swap') + '</button>' : ''}<button class="mini${music ? ' on' : ''}" data-act="music">${t('q.sound')}</button><button class="mini del" data-act="del" aria-label="${t('q.del')}">🗑</button></div></div>`;
    return h;
  }
  function musicPanel(q, dogru) {
    const side = (s, label, lib) => {
      const r = q[s] || {};
      const opts = lib.map((k) => `<option value="${k}"${!r.yt && r.cue === k ? ' selected' : ''}>${esc(cueName(k))}</option>`).join('');
      return `<div class="mside" data-side="${s}"><span class="ml">${label}</span>
        <div class="mrow"><select data-f="cue">${!r.yt && r.cue && !lib.includes(r.cue) && window.CUES[r.cue] ? `<option value="${r.cue}" selected>${esc(cueName(r.cue))}</option>` : ''}${opts}<option value="__yt"${r.yt ? ' selected' : ''}>${t('q.ownYt')}</option></select><button class="chip" data-act="try" data-side="${s}">▶︎</button></div>
        <div class="mrow ytrow${r.yt ? '' : ' hidden'}"><input data-f="yt" placeholder="${t('q.ytLink')}" value="${r.yt ? 'https://youtu.be/' + r.yt : ''}" inputmode="url"><label class="sec">${t('q.sec')} <input data-f="s" value="${r.yt ? window.fmtSec(r.s) : ''}" placeholder="0:30" inputmode="numeric"></label></div>
        <input class="say" data-f="say" maxlength="120" value="${esc(r.say ? fill(r.say, dogru) : '')}" placeholder="${t('q.sayPh')}"></div>`;
    };
    return `<div class="music">${side('ok', t('q.sideOk'), window.LIB.ok)}${side('no', t('q.sideNo'), window.LIB.no)}</div>`;
  }
  function flashQ(i) { const el = $$('#qList .q')[i]; if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }
  const qOf = (el) => S.qs.find((q) => q.id === el.closest('.q').dataset.id);
  $('#qList').addEventListener('click', (e) => {
    const card = e.target.closest('.q'); if (!card) return;
    const q = qOf(card);
    const opt = e.target.closest('button.o, button.tick');
    if (opt) { q.a = +opt.dataset.k; renderQs(); saveDraft(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'edit') { openEdit = openEdit === q.id ? null : q.id; renderQs(); if (openEdit) $(`.q[data-id="${q.id}"] textarea`).focus(); }
    else if (act === 'music') { openMusic = openMusic === q.id ? null : q.id; renderQs(); }
    else if (act === 'del') { if (S.qs.length <= MIN_Q && !confirm(t('q.confirmDel', { n: MIN_Q }))) return; S.qs = S.qs.filter((x) => x !== q); renderQs(); saveDraft(); }
    else if (act === 'swap') {
      const used = new Set(S.qs.map((x) => x.tpl));
      const pool = tplSet().filter((x) => !used.has(x.id) && x.c === q.c); const any = tplSet().filter((x) => !used.has(x.id));
      const pick = (pool.length ? pool : any)[Math.floor(Math.random() * (pool.length ? pool : any).length)];
      if (!pick) return toast(t('q.noMoreTpl'));
      const nq = fromTpl(pick); nq.id = q.id; S.qs[S.qs.indexOf(q)] = nq; renderQs(); saveDraft();
    } else if (act === 'try') {
      const r = q[b.dataset.side];
      if (r.yt) preview({ ids: [r.yt], s: r.s || 0, d: r.d || 8, t: t('cue.customShort') });
      else preview(titled(window.CUES[r.cue] ? r.cue : window.defaultCue(b.dataset.side, q.id + q.q)));
    }
  });
  // düzenleme alanları
  $('#qList').addEventListener('input', (e) => {
    const el = e.target, f = el.dataset.f; if (!f) return;
    const q = qOf(el);
    if (f === 'q') { q.q = el.value; delete q.tpl; }
    else if (f === 'o') { q.o[+el.dataset.k] = el.value; }
    else if (f === 'say') { const side = el.closest('.mside').dataset.side; q[side].say = el.value; }
    else if (f === 'yt' || f === 's') {
      const side = el.closest('.mside').dataset.side, box = el.closest('.mside');
      const p = window.ytParse($('[data-f="yt"]', box).value); const secIn = $('[data-f="s"]', box);
      if (p) { if (f === 'yt' && p.s && !secIn.value) secIn.value = window.fmtSec(p.s); q[side] = Object.assign({}, q[side], { yt: p.id, s: window.parseSec(secIn.value), d: 8 }); delete q[side].cue; }
    }
    saveDraft();
  });
  $('#qList').addEventListener('change', (e) => {
    const el = e.target; if (el.dataset.f !== 'cue') return;
    const q = qOf(el), side = el.closest('.mside').dataset.side, box = el.closest('.mside');
    if (el.value === '__yt') { $('.ytrow', box).classList.remove('hidden'); $('[data-f="yt"]', box).focus(); }
    else { $('.ytrow', box).classList.add('hidden'); q[side] = Object.assign({}, q[side], { cue: el.value }); delete q[side].yt; delete q[side].s; delete q[side].d; preview(titled(el.value)); }
    saveDraft();
  });
  $('#qList').addEventListener('focusout', (e) => { if (e.target.dataset.f === 'q') { const q = qOf(e.target); q.q = e.target.value.trim(); } });
  $('#addOwn').addEventListener('click', () => {
    if (S.qs.length >= MAX_Q) return;
    const q = { id: rid(), c: 'genel', q: '', o: ['', '', '', ''], a: null, ok: { m: 'happy', p: 'none' }, no: { m: 'facepalm', p: 'none' } };
    q.ok.cue = window.defaultCue('ok', q.id); q.no.cue = window.defaultCue('no', q.id);
    S.qs.push(q); openEdit = q.id; renderQs();
    const card = $(`.q[data-id="${q.id}"]`); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('textarea', card).placeholder = t('q.ph', { name: nm() }); $('textarea', card).focus();
  });

  // hazır soru galerisi
  let tab = tplCats()[0].id;
  $('#addTpl').addEventListener('click', () => { if (S.qs.length >= MAX_Q) return; renderTpl(); $('#tplSheet').classList.remove('hidden'); document.body.classList.add('noscroll'); });
  const closeSheet = () => { $('#tplSheet').classList.add('hidden'); document.body.classList.remove('noscroll'); renderQs(); };
  $('#tplClose').addEventListener('click', closeSheet);
  $('#tplSheet').addEventListener('click', (e) => { if (e.target.id === 'tplSheet') closeSheet(); });
  function renderTpl() {
    if (!tplCats().some((c) => c.id === tab)) tab = tplCats()[0].id;
    $('#tplTabs').innerHTML = tplCats().map((c) => `<button class="chip${c.id === tab ? ' on' : ''}" data-c="${c.id}">${esc(c.label)}</button>`).join('');
    const used = new Set(S.qs.map((q) => q.tpl));
    $('#tplList').innerHTML = `<p class="muted small center">${t('tpl.count', { n: S.qs.length, max: MAX_Q })}</p>` + tplSet().filter((x) => x.c === tab).map((x) =>
      `<button class="tpl${used.has(x.id) ? ' used' : ''}" data-t="${x.id}"><b>${esc(fill(x.q))}</b><small>${x.o.map(esc).join(' · ')}</small><span>${used.has(x.id) ? t('tpl.used') : t('tpl.add')}</span></button>`).join('');
  }
  $('#tplTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { tab = b.dataset.c; renderTpl(); } });
  $('#tplList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const ex = S.qs.find((q) => q.tpl === b.dataset.t);
    if (ex) { S.qs = S.qs.filter((q) => q !== ex); }
    else { if (S.qs.length >= MAX_Q) return toast(t('q.maxToast', { n: MAX_Q })); S.qs.push(fromTpl(tplById(b.dataset.t))); }
    renderTpl(); saveDraft();
  });

  // ---------- 3: tema şarkısı ----------
  function renderThemes() {
    $('#themeList').innerHTML = window.THEMES.map((k) => `<button class="th${!S.th.yt && S.th.k === k ? ' on' : ''}" data-k="${k}"><span>${!S.th.yt && S.th.k === k ? '✅' : '▶︎'}</span>${esc(cueName(k))}</button>`).join('');
    $('#themeUrl').value = S.th.yt ? 'https://youtu.be/' + S.th.yt : '';
    $('#themeSec').value = S.th.yt ? window.fmtSec(S.th.s) : '';
    $('#themeErr').textContent = '';
    $('.ytbox').classList.toggle('on', !!S.th.yt);
  }
  $('#themeList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    S.th = { k: b.dataset.k }; renderThemes(); saveDraft();
    const c = window.CUES[b.dataset.k]; preview({ ids: c.ids, s: c.s, d: 14, t: cueName(b.dataset.k) });
  });
  function themeFromInput() {
    const v = $('#themeUrl').value.trim();
    if (!v) { if (S.th.yt) { S.th = { k: 'mariah' }; } $('#themeErr').textContent = ''; return null; }
    const p = window.ytParse(v);
    if (!p) { $('#themeErr').textContent = t('th.err'); return null; }
    if (p.s && !$('#themeSec').value) $('#themeSec').value = window.fmtSec(p.s);
    $('#themeErr').textContent = '';
    S.th = { yt: p.id, s: window.parseSec($('#themeSec').value), t: t('theme.custom') };
    $$('#themeList .th').forEach((x) => { x.classList.remove('on'); x.firstChild.textContent = '▶︎'; });
    $('.ytbox').classList.add('on'); saveDraft();
    return S.th;
  }
  $('#themeUrl').addEventListener('input', themeFromInput);
  $('#themeSec').addEventListener('input', themeFromInput);
  $('#themeTry').addEventListener('click', () => { const th = themeFromInput(); if (th) preview({ ids: [th.yt], s: th.s, d: 15, t: t('theme.custom') }); else if (!$('#themeUrl').value.trim()) toast(t('th.paste')); });

  // ---------- önizleme çalar (YouTube) ----------
  let yt = null, ytReady = false, pending = null, stopT = null;
  function loadYT() {
    if (window.YT && window.YT.Player) return onYT();
    if (loadYT.started) return; loadYT.started = true;
    window.onYouTubeIframeAPIReady = onYT;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
  }
  function onYT() {
    if (yt) return;
    yt = new YT.Player('pvYt', { width: 128, height: 72, playerVars: { playsinline: 1, controls: 0, rel: 0, modestbranding: 1, origin: location.origin }, events: {
      onReady: () => { ytReady = true; if (pending) { const p = pending; pending = null; preview(p); } },
      onError: () => toast(t('yt.fail'))
    } });
  }
  function preview(c) {
    if (!c) return;
    $('#pv').classList.remove('hidden'); $('#pvTitle').textContent = c.t || '';
    if (!ytReady) { pending = c; loadYT(); return; }
    try { yt.unMute(); yt.setVolume(90); yt.loadVideoById({ videoId: c.ids[0], startSeconds: +c.s || 0 }); } catch (e) {}
    clearTimeout(stopT); stopT = setTimeout(stopPreview, ((+c.d || 8) + 1) * 1000);
  }
  function stopPreview() { clearTimeout(stopT); try { yt && yt.pauseVideo(); } catch (e) {} $('#pv').classList.add('hidden'); }
  $('#pvStop').addEventListener('click', stopPreview);

  // ---------- 4: yayınla ----------
  function payload() {
    return {
      n: S.n.trim(), lang: window.LANG, look: window.cleanLook(S.look), th: S.th,
      qs: S.qs.map((q) => ({ id: q.id, c: q.c, q: q.q.trim(), o: q.o.map((o) => o.trim()), a: q.a, ok: q.ok, no: q.no })),
      ph: S.ph.map((p) => (p.f ? { m: p.m, f: p.f } : { m: p.m, d: p.d }))
    };
  }
  function renderPublish() {
    $('#pubChar').innerHTML = window.charSVG(S.look, { mood: 'happy', prop: 'santa' });
    $('#pubTitle').textContent = t('pub.title', { in: window.trSuffix(nm(), 'in') });
    const th = S.th.yt ? t('pub.thYt') : window.CUES[S.th.k] ? cueName(S.th.k) : undefined;
    $('#pubSummary').textContent = t('pub.sum', { q: t('pub.q', { n: S.qs.length }), ph: S.ph.length ? t('pub.ph', { n: S.ph.length }) : '', th });
    $('#publish').textContent = edit ? t('pub.save') : t('pub.go');
    $('#pubErr').textContent = '';
    if (edit) { showLinks(edit.t, edit.k, true); loadEntries(); }
  }
  $('#publish').addEventListener('click', async () => {
    for (let s = 1; s <= 2; s++) { const e = check(s); if (e) { toast(e); go(s, true); return; } }
    const btn = $('#publish'); btn.disabled = true; const old = btn.textContent; btn.textContent = t('pub.saving');
    const r = edit ? await api('save', { t: edit.t, k: edit.k, tree: payload() }) : await api('create', { tree: payload(), hp: $('#hp').value });
    btn.disabled = false; btn.textContent = old;
    if (!r.ok) { $('#pubErr').textContent = r.err || t('pub.err'); return; }
    if (edit) { S.ph = r.tree.ph.map((p) => ({ m: p.m, f: p.f })); toast(t('pub.savedToast')); remember(edit.t, edit.k); uploadOg(); return; }
    store.del(DRAFT);
    edit = { t: r.t, k: r.k }; syncSw(); remember(r.t, r.k);
    history.replaceState(null, '', '#duzenle=' + r.t + '.' + r.k);
    $('#editBar').classList.remove('hidden'); fillEditBar();
    showLinks(r.t, r.k, false);
    // yeni ağaçta fotoğraflar sunucuda dosya adı aldı; önizleme görseli için onları kullan
    const own = await api('own', { t: r.t, k: r.k }); if (own.ok) S.ph = own.tree.ph.map((p) => ({ m: p.m, f: p.f }));
    uploadOg();
    $('#publish').textContent = t('pub.save');
    toast(t('pub.live'));
  });
  // önizleme: taslağı yeni sekmede oyna (fotoğraflar hariç, hiçbir şey kaydedilmez)
  $('#previewBtn').addEventListener('click', () => {
    for (let s = 1; s <= 2; s++) { const e = check(s); if (e) { toast(e); go(s, true); return; } }
    const f = document.createElement('form'); f.method = 'post'; f.action = 'play.php?onizle=1'; f.target = '_blank';
    const i = document.createElement('input'); i.type = 'hidden'; i.name = 'tree'; i.value = JSON.stringify(Object.assign(payload(), { ph: [] }));
    f.appendChild(i); document.body.appendChild(f); f.submit(); f.remove();
  });
  function remember(t, k) { const list = mine().filter((m) => m.t !== t); list.unshift({ t, k, n: S.n.trim(), ct: Date.now() }); store.set('nyt_mine', JSON.stringify(list.slice(0, 20))); }
  function showLinks(slug, k, quiet) {
    const share = BASE + slug, editU = BASE + '#duzenle=' + slug + '.' + k;
    $('#linksCard').classList.remove('hidden'); $('#dangerCard').classList.remove('hidden');
    $('#linksCard h3').textContent = quiet ? t('pub.links') : t('pub.ready');
    $('#shareUrl').value = share; $('#editUrl').value = editU; $('#pubOpen').href = share;
    const msg = t('pub.wa', { in: window.trSuffix(nm(), 'in'), url: share + '?k=wa' });
    $('#pubWa').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    $('#pubShare').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: t('pub.shareTitle', { in: window.trSuffix(nm(), 'in') }), text: msg, url: share }); } catch (e) {} } else copy(msg); };
    $('#pubStory').onclick = async (ev) => {
      const ph = S.ph.find((p) => p.m === 'cool') || S.ph.find((p) => p.m === 'ok');
      const tree = window.drawTree({ entries: LAST_E || [], total: S.qs.length, look: S.look, name: nm(), title: t('pub.treeTitle'), say: t('pub.treeSay') });
      const r = await window.shareStory({ kind: 'owner', owner: nm(), look: S.look, url: share, total: S.qs.length, photo: ph ? photoSrc(ph) : null, tree }, ev.currentTarget);
      if (r === 'shared' || r === 'downloaded') window.nytEv('so');
      if (r === 'downloaded') toast(t('toast.dlOwner'));
      else if (r === 'shared') toast(t('toast.linkCopied'));
    };
    $('#pubWa').onclick = () => window.nytEv('w');
    if (!quiet) $('#linksCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function copy(txt) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(t('toast.copied')), () => { prompt(t('prompt.copy'), txt); }); }
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy($('#' + b.dataset.copy).value)));
  $$('.linkbox input').forEach((i) => i.addEventListener('focus', () => i.select()));

  async function loadEntries() {
    if (!edit) return;
    const r = await api('own', { t: edit.t, k: edit.k }); if (!r.ok) return;
    T_TTL = r.tree.ttl || T_TTL; renderEntries(r.e, r.tree.exp);
  }
  let EXP = 0, LAST_E = null, T_TTL = 72;
  function renderEntries(e, exp) {
    LAST_E = e;
    if (exp) EXP = exp;
    $('#entriesCard').classList.remove('hidden');
    const h = EXP ? Math.max(0, Math.floor((EXP * 1000 - Date.now()) / 3600000)) : null;
    $('#meltNote').textContent = h != null ? t('ent.melt', { ttl: T_TTL, h }) : '';
    $('#entCount').textContent = t('ent.count', { n: e.length });
    $('#boardStory').classList.toggle('hidden', !e.length);
    $('#purgeBtn').classList.toggle('hidden', e.length < 5);
    const total = S.qs.length;
    $('#entList').innerHTML = e.length ? e.map((x) => `<div class="ent"><b>${esc(x.n)}</b><span>${x.s}/${total}</span><small>${new Date(x.t * 1000).toLocaleDateString(t('ent.locale'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small><button class="mini del" data-id="${x.id}" aria-label="${t('ent.rm')}">🗑</button></div>`).join('')
      : '<p class="muted">' + t('ent.none') + '</p>';
  }
  $('#purgeBtn').addEventListener('click', async () => {
    if (!edit || !confirm(t('ent.purgeConfirm'))) return;
    const r = await api('delentry', { t: edit.t, k: edit.k, since: Math.floor(Date.now() / 1000) - 3600 });
    if (r.ok) { renderEntries(r.e); toast(t('ent.purged', { n: r.removed })); }
  });
  $('#boardStory').addEventListener('click', async (ev) => {
    if (!edit) return;
    const ph = S.ph.find((p) => p.m === 'cool') || S.ph.find((p) => p.m === 'ok');
    const e = LAST_E || [];
    const tree = window.drawTree({ entries: e, total: S.qs.length, look: S.look, name: nm(), title: t('ent.bTitle', { n: e.length }), say: e.length ? t('ent.bSay') : t('ent.bSay0') });
    const r = await window.shareStory({ kind: 'board', owner: nm(), look: S.look, url: BASE + edit.t, total: S.qs.length, entries: e, photo: ph ? photoSrc(ph) : null, tree }, ev.currentTarget);
    if (r === 'shared' || r === 'downloaded') window.nytEv('sb');
    if (r === 'downloaded') toast(t('toast.dlBoard'));
    else if (r === 'shared') toast(t('toast.linkCopied'));
  });
  // WhatsApp/Instagram link önizlemesi: isimli, karikatürlü görsel (sahibin tarayıcısında çizilir)
  async function uploadOg() {
    if (!edit || !window.makeOg) return;
    try {
      const ph = S.ph.find((p) => p.m === 'cool') || S.ph.find((p) => p.m === 'ok');
      const tree = window.drawTree({ entries: LAST_E || [], total: S.qs.length, look: S.look, name: nm(), title: t('pub.treeTitle'), say: t('pub.treeSay') });
      const blob = await window.makeOg({ owner: nm(), total: S.qs.length, tree, look: S.look, photo: ph ? photoSrc(ph) : null });
      const og = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
      await api('og', { t: edit.t, k: edit.k, og });
    } catch (e) {}
  }
  $('#entList').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-id]'); if (!b || !confirm(t('ent.confirm'))) return;
    const r = await api('delentry', { t: edit.t, k: edit.k, id: b.dataset.id }); if (r.ok) renderEntries(r.e);
  });
  $('#delTree').addEventListener('click', async () => {
    if (!edit || !confirm(t('ent.delConfirm'))) return;
    const r = await api('deltree', { t: edit.t, k: edit.k });
    if (!r.ok) return toast(r.err || t('ent.delFail'));
    store.set('nyt_mine', JSON.stringify(mine().filter((m) => m.t !== edit.t)));
    edit = null; syncSw(); history.replaceState(null, '', location.pathname); toast(t('ent.deleted')); renderMine(); view('home');
  });
  function fillEditBar() { $('#editName').textContent = t('edit.title', { in: window.trSuffix(nm(), 'in') }); $('#editOpen').href = BASE + edit.t; }

  // ---------- dil (TR | EN) ----------
  // ağaç dili = arayüz dili. Yeni ağaçta değiştirince hazır sorular yeni dilin setinden yenilenir (kendi yazdıkların kalır).
  function swapTplQs() {
    const used = new Set();
    S.qs = S.qs.map((q) => {
      if (!q.tpl) return q;
      const free = tplSet().filter((x) => !used.has(x.id)), same = free.filter((x) => x.c === q.c), pool = same.length ? same : free;
      const x = pool[Math.floor(Math.random() * pool.length)]; if (!x) return q;
      used.add(x.id); const nq = fromTpl(x); nq.id = q.id; return nq;
    });
  }
  function metaSet() {
    document.title = t('meta.title'); document.documentElement.lang = window.LANG;
    const m = (sel, v) => { const e = $(sel); if (e) e.setAttribute('content', v); };
    m('meta[name="description"]', t('meta.desc')); m('meta[property="og:title"]', t('meta.ogTitle')); m('meta[property="og:description"]', t('meta.ogDesc'));
  }
  const syncSw = () => { $('#langSw').classList.toggle('hidden', !!edit); $$('#langSw button').forEach((b) => b.classList.toggle('on', b.dataset.lang === window.LANG)); };
  function setLang(l, quiet) {
    if (l !== 'en' && l !== 'tr') return;
    const changed = l !== window.LANG;
    window.LANG = l; if (!quiet) store.set('nyt_lang', l);
    window.applyI18n(); metaSet(); syncSw(); renderMine(); drawHero();
    if (!changed || !S) return;
    if (!edit) { swapTplQs(); S.lang = l; saveDraft(); }
    renderLook(); renderPhotos();
    if (step === 2) renderQs(); if (step === 3) renderThemes(); if (step === 4) renderPublish();
    if (edit) { fillEditBar(); if (LAST_E) renderEntries(LAST_E); }
    if (!$('#tplSheet').classList.contains('hidden')) renderTpl();
  }
  $('#langSw').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
  window.applyI18n(); metaSet(); syncSw();

  // ---------- açılış: düzenleme linki mi? ----------
  async function boot() {
    const kp = location.hash.match(/kopya=([a-hjkmnp-z2-9]{7})/);
    if (kp) { history.replaceState(null, '', location.pathname); if (await remix(kp[1])) return; }
    const m = location.hash.match(/duzenle=([a-hjkmnp-z2-9]{7})\.([a-f0-9]{32})/);
    if (!m) { renderMine(); view('home'); return; }
    const r = await api('own', { t: m[1], k: m[2] });
    if (!r.ok) { toast(t('boot.gone')); store.set('nyt_mine', JSON.stringify(mine().filter((x) => x.t !== m[1]))); history.replaceState(null, '', location.pathname); renderMine(); view('home'); return; }
    edit = { t: m[1], k: m[2] };
    const tr = r.tree;
    setLang(tr.lang === 'en' ? 'en' : 'tr', true); // düzenlemede arayüz ağacın diline geçer
    S = { n: tr.n, lang: window.LANG, look: tr.look, th: tr.th, ph: tr.ph.map((p) => ({ m: p.m, f: p.f })), qs: tr.qs.map((q) => Object.assign({}, q, { ok: Object.assign({}, q.ok), no: Object.assign({}, q.no), o: q.o.slice() })) };
    T_TTL = tr.ttl || T_TTL; remember(edit.t, edit.k); startMake(); fillEditBar(); go(4, true); renderEntries(r.e, tr.exp);
    if (!tr.og) setTimeout(uploadOg, 600); // AI ile kurulan ağaçlar önizleme görselini burada alır
  }
  // "Bu soruları kendime uyarla": başkasının ağacındaki hazır soruları al, cevapları kişi kendisi seçsin
  async function remix(slug) {
    let tr = null;
    try { const html = await fetch(slug, { credentials: 'same-origin' }).then((r) => (r.ok ? r.text() : '')); const mm = html.match(/<script type="application\/json" id="treeData">([\s\S]*?)<\/script>/); if (mm) tr = JSON.parse(mm[1]); } catch (e) {}
    if (!tr || !tr.qs) { toast(t('remix.gone')); return false; }
    setLang(tr.lang === 'en' ? 'en' : 'tr', true); // arayüz kaynak ağacın diline geçer
    const byText = {}; tplSet().forEach((x) => (byText[x.q] = x));
    const got = [];
    tr.qs.forEach((q) => { const tp = byText[q.q]; if (tp && got.length < MAX_Q) { const nq = fromTpl(tp); ['ok', 'no'].forEach((sd) => { if (q[sd] && (q[sd].yt || q[sd].cue)) nq[sd] = Object.assign({}, nq[sd], q[sd]); }); got.push(nq); } });
    const used = new Set(got.map((q) => q.tpl));
    for (const x of shuffle(tplSet())) { if (got.length >= START_Q) break; if (!used.has(x.id)) { got.push(fromTpl(x)); used.add(x.id); } }
    edit = null;
    S = Object.assign(blankState(), { qs: got, th: tr.th && (tr.th.k || tr.th.yt) ? Object.assign({}, tr.th) : { k: 'mariah' }, lang: window.LANG });
    startMake();
    toast(t('remix.ok'));
    return true;
  }
  window.addEventListener('hashchange', boot);
  boot();
  // anonim ziyaret sayacı (ana sayfa): nereden gelindi bilgisi için referrer gönderilir
  try { const q = new URLSearchParams(location.search); if (navigator.sendBeacon) navigator.sendBeacon('api.php?a=ev&e=pv&pg=home&r=' + encodeURIComponent(document.referrer || '') + '&k=' + encodeURIComponent(q.get('k') || '')); } catch (e) {}

  // kar
  (function snow() {
    const cv = $('#snow'); const ctx = cv.getContext('2d'); let W, H; const flakes = [];
    const rs = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; rs(); addEventListener('resize', rs);
    for (let i = 0; i < 60; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + .8, v: Math.random() * .6 + .3, w: Math.random() * 6 });
    (function tick() { ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (const f of flakes) { f.y += f.v; f.w += .02; f.x += Math.sin(f.w) * .3; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); } requestAnimationFrame(tick); })();
  })();
})();
