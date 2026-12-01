/* Yılbaşı Ağacı — oyun ve oluşturucu için ortak yardımcılar */
(function () {
  'use strict';
  const W = window;

  // ---------- Türkçe ekler: Ayşe'nin, Mert'in, Burak'ı, Oğuz'a … ----------
  const VOW = 'aeıioöuü';
  function harmony(name) {
    const low = name.replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');
    let v = 'e'; for (const ch of low) if (VOW.includes(ch)) v = ch;
    const last = low.slice(-1);
    return { v, vowelEnd: VOW.includes(last), hard: 'fstkçşhp'.includes(last),
      four: { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[v], two: 'aıou'.includes(v) ? 'a' : 'e' };
  }
  // İngilizcede: 'in' → iyelik (Burak's, James'), diğer ekler düz isim
  W.trSuffix = function (name, type) {
    if (W.LANG === 'en') return type === 'in' ? name + (/s$/i.test(name) ? "'" : "'s") : type === 'mi' ? '' : name;
    const h = harmony(name);
    switch (type) {
      case 'in': return name + "'" + (h.vowelEnd ? 'n' : '') + h.four + 'n';
      case 'i': return name + "'" + (h.vowelEnd ? 'y' : '') + h.four;
      case 'e': return name + "'" + (h.vowelEnd ? 'y' : '') + h.two;
      case 'de': return name + "'" + (h.hard ? 't' : 'd') + h.two;
      case 'den': return name + "'" + (h.hard ? 't' : 'd') + h.two + 'n';
      case 'mi': return 'm' + h.four; // soru eki: "Yoksa sen Ayşe misin?"
    }
    return name;
  };
  // {isim}, {isim:in}, {isim:e}, {dogru} yer tutucularını doldur
  W.fillName = function (str, name, dogru) {
    return String(str || '')
      .replace(/\{isim(?::(in|i|e|de|den))?\}/g, (_, t) => (t ? W.trSuffix(name, t) : name))
      .replace(/\{dogru\}/g, dogru != null ? dogru : '');
  };

  // ---------- YouTube linki → { id, s } ----------
  W.ytParse = function (url) {
    url = String(url || '').trim();
    let id = '', s = 0;
    if (/^[A-Za-z0-9_-]{11}$/.test(url)) return { id: url, s: 0 };
    try {
      const u = new URL(url.includes('://') ? url : 'https://' + url);
      const h = u.hostname.replace(/^www\.|^m\.|^music\./, '');
      if (h === 'youtu.be') id = u.pathname.slice(1, 12);
      else if (/(^|\.)youtube(-nocookie)?\.com$/.test(h)) {
        id = u.searchParams.get('v') || (u.pathname.match(/\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/) || [])[1] || '';
      }
      const t = u.searchParams.get('t') || u.searchParams.get('start') || '';
      if (t) { const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); if (m) s = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); }
    } catch (e) { return null; }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? { id, s } : null;
  };
  // "1:25" veya "85" → saniye
  W.parseSec = function (v) {
    v = String(v || '').trim().replace(',', '.'); if (!v) return 0;
    if (v.includes(':')) return v.split(':').reduce((a, x) => a * 60 + (parseFloat(x) || 0), 0);
    return Math.max(0, parseFloat(v) || 0);
  };
  W.fmtSec = (s) => { s = Math.round(+s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // ---------- müzik kütüphanesi grupları (oluşturucudaki seçim listeleri için) ----------
  W.LIB = {
    ok: ['champions', 'mission', 'hallelujah', 'mario', 'tada', 'kaching', 'airhorn', 'wow', 'gol', 'saltbae', 'iceice', 'pinkpanther', 'toosexy', 'tokyodrift', 'tunak', 'simarik', 'abba', 'sirius', 'topgun', 'starwars', 'macgyver', 'careless', 'mariah', 'jingle8bit', 'yeniyil', 'tombala', 'beethoven', 'miles', 'gulumse', 'hadibakalim', 'orchestra', 'shower', 'cay', 'sailing', 'runway', 'koto', 'ukulele', 'spa', 'thy', 'sirtaki', 'adana', 'tamirci', 'bob', 'piyango'],
    no: ['sadtrombone', 'buzzer', 'bruh', 'ohno', 'kmoi', 'coffin', 'flatline', 'titanic', 'funeral', 'crickets', 'dundun', 'psycho', 'winerror', 'glass', 'curb', 'bennyhill', 'elevator', 'stomach', 'clocksnore', 'iphonealarm', 'shutdown', 'modem', 'static', 'turbulence', 'whistle', 'soclose', 'arabesk', 'affet', 'ferdi', 'piano', 'ugly', 'bingosong', 'nokia', 'whatsapp', 'ding', 'charging', 'kurbaga', 'veysel', 'cabin', 'morse']
  };
  // tema şarkısı: girişte ve finalde döner
  W.THEMES = ['mariah', 'jingle8bit', 'yeniyil', 'champions', 'simarik', 'hadibakalim', 'gulumse', 'abba', 'tunak', 'iceice', 'toosexy', 'sirius', 'tokyodrift', 'starwars', 'careless', 'sailing', 'piyango', 'tombala'];
  W.DEFAULT_OK = ['tada', 'mario', 'hallelujah', 'kaching', 'wow', 'airhorn', 'champions', 'gol'];
  W.DEFAULT_NO = ['sadtrombone', 'buzzer', 'bruh', 'ohno', 'kmoi', 'coffin', 'flatline', 'dundun'];
  const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const pickBy = (arr, seed) => arr[hash(seed) % arr.length];
  W.defaultSay = (side, seed) => pickBy(W.t(side === 'ok' ? 'say.ok' : 'say.no'), seed + side); // metinler i18n.js'te
  W.defaultCue = (side, seed) => pickBy(side === 'ok' ? W.DEFAULT_OK : W.DEFAULT_NO, seed + side + 'c');

  // eksik kategoriler için fon müziği
  if (W.BG) { W.BG.yemek = W.BG.yemek || W.BG.gundelik; W.BG.huy = W.BG.huy || W.BG.gundelik; W.BG.genel = W.BG.genel || W.BG.yilbasi; }

  // ağaç → oyun motoru soruları (özel YouTube kesitleri CUES'a eklenir)
  W.engineQuestions = function (T) {
    return T.qs.map((q) => {
      const dogru = q.o[q.a];
      const side = (s) => {
        const x = q[s] || {}, r = { m: x.m || (s === 'ok' ? 'happy' : 'facepalm'), p: x.p || 'none' };
        r.say = W.fillName(x.say || W.defaultSay(s, q.id + q.q), T.n, dogru);
        if (x.yt) { const key = 'x' + q.id + s; W.CUES[key] = { ids: [x.yt], s: +x.s || 0, d: +x.d || 8, t: W.t('cue.custom') }; r.cue = key; }
        else r.cue = (x.cue && W.CUES[x.cue]) ? x.cue : W.defaultCue(s, q.id + q.q);
        return r;
      };
      return { id: q.id, c: q.c || 'genel', q: W.fillName(q.q, T.n), o: q.o.slice(), a: q.a, ok: side('ok'), no: side('no') };
    });
  };
  // tema şarkısı → fon ayarı
  W.themeCfg = function (th) {
    th = th || {};
    if (th.yt) return { ids: [th.yt], s: +th.s || 0, vol: 70, t: (th.t && !(W.LANG === 'en' && th.t === 'Özel şarkı')) ? th.t : W.t('theme.custom') };
    const k = W.CUES[th.k] ? th.k : 'mariah', c = W.CUES[k];
    return { ids: c.ids, s: c.s, vol: 70, t: W.tl('cue.' + k, c.t) };
  };

  // sonuç dereceleri (soru sayısına göre oranla)
  W.tierFor = function (score, total, name) {
    const N = name, f = score / total;
    const v = { n: N, in: W.trSuffix(N, 'in'), i: W.trSuffix(N, 'i'), e: W.trSuffix(N, 'e') };
    const mk = (k, cue, m, p) => ({ cue, m, p, title: W.t('tier.' + k + '.title'), text: W.t('tier.' + k + '.text', v) });
    if (score >= total) return mk(1, 'champions', 'proud', 'crown');
    if (f >= 0.75) return mk(2, 'simarik', 'dance', 'santa');
    if (f >= 0.4) return mk(3, W.LANG === 'en' ? 'careless' : 'hadibakalim', 'wink', 'santa');
    return mk(4, 'titanic', 'facepalm', 'santa');
  };
  // anonim sayaç (paylaşım/tıklama): kişisel veri gönderilmez
  W.nytEv = function (e) { try { const u = 'api.php?a=ev&e=' + encodeURIComponent(e); if (navigator.sendBeacon) navigator.sendBeacon(u); else fetch(u, { method: 'POST', keepalive: true }); } catch (x) {} };
  document.addEventListener('click', (ev) => { const a = ev.target.closest && ev.target.closest('[data-ev]'); if (a) W.nytEv(a.dataset.ev); }, true);
  // Instagram link çıkartması için: linki panoya koy (paylaşım menüsü açılmadan, aynı dokunuşta)
  W.copyQuiet = function (t) { try { if (navigator.clipboard) return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) {} return Promise.resolve(false); };
  // kurulum ayarı (config.php → #siteCfg JSON): marka adı, bağlantısı, etiket adı
  let SC = {}; try { SC = JSON.parse(document.getElementById('siteCfg').textContent) || {}; } catch (e) {}
  W.SITE = { brand: SC.brand || '', url: SC.url || '', handle: SC.handle || '', repo: SC.repo || '' };
  W.HC_URL = W.SITE.url || W.SITE.repo;
  W.HC_IG = W.SITE.handle;
  document.querySelectorAll('a[data-ev="h"]').forEach((a) => { if (W.HC_URL) a.href = W.HC_URL; });
})();
