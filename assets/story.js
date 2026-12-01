/* Yılbaşı Ağacı — hikâye görseli (1080×1920): Instagram/Snapchat/WhatsApp durum için
   makeStory(o) → Promise<Blob>, shareStory(o) → paylaşım menüsü ya da indirme
   o: { kind:'player'|'owner'|'board', owner, look, url, total, player?, score?, title?, tree? (svg), photo? (url), entries? }
   makeOg(o) → 1200×630 JPEG Blob (WhatsApp/Instagram link önizlemesi) */
(function () {
  'use strict';
  const W = 1080, H = 1920, F = "'Baloo 2', system-ui, -apple-system, 'Segoe UI', sans-serif";
  const C = { night: '#0d1b3e', cream: '#fff8ec', ink: '#2a1d15', red: '#d7263d', gold: '#ffc93c', muted: '#7a6a5c', green: '#1f7a4c' };

  function svgImg(svg, w, h) {
    return new Promise((res, rej) => {
      svg = svg.replace(/<svg\b/, `<svg width="${w}" height="${h}"`);
      if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      const im = new Image(); im.onload = () => res(im); im.onerror = rej;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function urlImg(src) { return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // satır kaydırarak ortalı yazı; kullanılan yüksekliği döndürür
  function text(ctx, s, x, y, maxW, size, color, weight = 800, lh = 1.12, align = 'center') {
    ctx.font = `${weight} ${size}px ${F}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top';
    const words = String(s).split(' '); const lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * lh));
    return lines.length * size * lh;
  }
  const tagUrl = (u, k) => u + (u.indexOf('?') >= 0 ? '&' : '?') + 'k=' + k;
  function qr(ctx, url, x, y, size) {
    if (!window.qrcode) return;
    const q = window.qrcode(0, 'M'); q.addData(url); q.make();
    const n = q.getModuleCount(), pad = 2, cell = size / (n + pad * 2);
    ctx.fillStyle = '#fff'; rr(ctx, x, y, size, size, 18); ctx.fill();
    ctx.fillStyle = C.ink;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + pad) * cell), Math.floor(y + (r + pad) * cell), Math.ceil(cell), Math.ceil(cell));
  }
  function background(ctx) {
    const g = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 300, 1900);
    g.addColorStop(0, '#2d4f94'); g.addColorStop(.45, C.night); g.addColorStop(1, '#060e24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 140; i++) { ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, rnd() * 4 + 1.5, 0, 7); ctx.fill(); }
  }
  function pill(ctx, s, y) {
    ctx.font = `800 40px ${F}`; const w = ctx.measureText(s).width + 64, x = (W - w) / 2;
    ctx.fillStyle = '#2a1d15'; rr(ctx, x, y + 8, w, 72, 22); ctx.fill();
    ctx.fillStyle = C.gold; rr(ctx, x, y, w, 72, 22); ctx.fill();
    ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, W / 2, y + 38);
  }
  // alt kart: QR + link + marka imzası (config.php). Instagram'ın alttaki yanıt çubuğuna (≈ son 200 px) taşmaz.
  function footer(ctx, o, y, line1) {
    const fh = 320;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(ctx, 70, y + 12, W - 140, fh, 40); ctx.fill();
    ctx.fillStyle = C.cream; rr(ctx, 70, y, W - 140, fh, 40); ctx.fill();
    qr(ctx, tagUrl(o.url, 'qr'), W - 70 - 36 - 220, y + 36, 220);
    const tx = 116, tw = W - 140 - 36 - 220 - 80;
    const h = text(ctx, line1, tx, y + 36, tw, 48, C.ink, 800, 1.08, 'left');
    // link: Baloo '3x2' gibi dizileri çarpı işaretine çeviriyor; düz yazı tipiyle yaz
    ctx.font = `700 30px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`; ctx.fillStyle = C.red; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(o.url.replace(/^https?:\/\//, ''), tx, y + 48 + h, tw);
    text(ctx, window.t('story.scan'), tx, y + 104 + h, tw, 27, C.muted, 700, 1.1, 'left');
    // imza şeridi
    ctx.fillStyle = C.ink; ctx.save(); rr(ctx, 70, y, W - 140, fh, 40); ctx.clip(); ctx.fillRect(70, y + fh - 64, W - 140, 64); ctx.restore();
    text(ctx, window.t('story.strip'), W / 2, y + fh - 50, W - 180, 31, C.gold, 800);
  }
  async function treeBox(ctx, svg, tx, ty, tw, th) {
    try {
      const t = await svgImg(svg, tw, th);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 40; rr(ctx, tx, ty, tw, th, 40); ctx.fillStyle = '#5b3524'; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, tx, ty, tw, th, 40); ctx.clip(); ctx.drawImage(t, tx, ty, tw, th); ctx.restore();
      ctx.lineWidth = 10; ctx.strokeStyle = '#fff8ec'; rr(ctx, tx, ty, tw, th, 40); ctx.stroke();
    } catch (e) {}
  }
  async function photoBadge(ctx, src, cx, cy, r) {
    const p = await urlImg(src); if (!p) return;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy, r - 9, 0, 7); ctx.clip(); ctx.drawImage(p, cx - r + 9, cy - r + 9, (r - 9) * 2, (r - 9) * 2); ctx.restore();
  }

  const FOOT_Y = 1400; // alt kart buradan başlar (1720'de biter)
  window.makeStory = async function (o) {
    try { await document.fonts.load(`800 64px 'Baloo 2'`); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    background(ctx);
    const gen = window.trSuffix(o.owner, 'in');
    const charW = (w) => [w, Math.round(w * 296 / 232)];
    pill(ctx, window.t('story.pill'), 170);

    if (o.kind === 'player') {
      let y = 280;
      y += text(ctx, window.t('story.p.l1', { in: gen }), W / 2, y, 940, 66, '#fff', 800);
      const where = o.score >= o.total ? window.t('story.p.top') : o.score <= 0 ? window.t('story.p.bottom') : window.t('story.p.n', { n: o.score });
      y += text(ctx, where, W / 2, y + 2, 980, 96, C.gold, 800, 1.05) + 6;
      text(ctx, `${o.player} · ${o.score}/${o.total} · ${o.title || ''}`, W / 2, y + 4, 940, 38, 'rgba(255,255,255,.82)', 700);
      const th = 820, tw = Math.round(th * 600 / 900), ty = FOOT_Y - 36 - th;
      if (o.tree) await treeBox(ctx, o.tree, (W - tw) / 2, ty, tw, th);
      else { const [cw, ch] = charW(500); try { ctx.drawImage(await svgImg(window.charSVG(o.look, { mood: o.mood || 'happy', prop: o.prop || 'santa' }), cw, ch), (W - cw) / 2, FOOT_Y - 30 - ch, cw, ch); } catch (e) {} }
      if (o.photo) await photoBadge(ctx, o.photo, 170, ty + 90, 100);
      footer(ctx, o, FOOT_Y, window.t('story.p.foot'));
    } else if (o.kind === 'board') {
      // sahibin "kim nerede" hikâyesi: ağaç + ilk üç
      const es = (o.entries || []).slice().sort((a, b) => b.s - a.s || a.t - b.t);
      let y = 280;
      y += text(ctx, es.length ? window.t('story.b.n', { n: es.length }) : window.t('story.b.wait'), W / 2, y, 960, 72, '#fff', 800);
      y += text(ctx, window.t('story.b.who'), W / 2, y, 960, 92, C.gold, 800, 1.05);
      const th = 760, tw = Math.round(th * 600 / 900), tx = 70, ty = FOOT_Y - 36 - th;
      if (o.tree) await treeBox(ctx, o.tree, tx, ty, tw, th);
      // podyum
      const px = tx + tw + 34, pw = W - 70 - px; let py = ty + 10;
      const medals = ['👑', '🥈', '🥉'];
      es.slice(0, 3).forEach((e, i) => {
        ctx.fillStyle = i ? 'rgba(255,255,255,.12)' : 'rgba(255,201,60,.22)'; rr(ctx, px, py, pw, 148, 28); ctx.fill();
        text(ctx, medals[i], px + 52, py + 30, 90, 70, '#fff', 800, 1, 'center');
        text(ctx, e.n, px + 100, py + 22, pw - 116, 42, '#fff', 800, 1.05, 'left');
        text(ctx, window.t('story.b.pos', { s: e.s, total: o.total, pos: e.s >= o.total ? window.t('story.b.top') : e.s <= 0 ? window.t('story.b.bottom') : window.t('dal.n', { n: e.s }) }), px + 100, py + 84, pw - 116, 32, C.gold, 700, 1.05, 'left');
        py += 166;
      });
      if (es.length > 3) { text(ctx, window.t('story.b.more', { n: es.length - 3 }), px + pw / 2, py + 10, pw, 40, 'rgba(255,255,255,.85)', 800); py += 70; }
      text(ctx, es.length ? window.t('story.b.cta') : window.t('story.b.first'), px + pw / 2, Math.max(py + 20, ty + th - 200), pw, 38, '#fff', 700, 1.15);
      footer(ctx, o, FOOT_Y, window.t('story.foot'));
    } else {
      let y = 290;
      y += text(ctx, window.t('story.o.l1', { in: gen }), W / 2, y, 960, 72, '#fff', 800);
      y += text(ctx, window.t('story.o.l2'), W / 2, y, 980, 92, C.gold, 800, 1.05);
      const th = 790, tw = Math.round(th * 600 / 900), ty = FOOT_Y - 90 - th;
      if (o.tree) await treeBox(ctx, o.tree, (W - tw) / 2, ty, tw, th);
      else { const [cw, ch] = charW(600); try { ctx.drawImage(await svgImg(window.charSVG(o.look, { mood: 'wink', prop: 'santa' }), cw, ch), (W - cw) / 2, FOOT_Y - 90 - ch, cw, ch); } catch (e) {} }
      if (o.photo) await photoBadge(ctx, o.photo, 900, ty + 90, 100);
      text(ctx, window.t('story.o.sub', { n: o.total }), W / 2, FOOT_Y - 66, 960, 40, '#fff', 700);
      footer(ctx, o, FOOT_Y, window.t('story.foot'));
    }
    return new Promise((res) => cv.toBlob(res, 'image/png'));
  };

  // WhatsApp / Instagram / Telegram link önizlemesi (1200×630). Küçük kare kesitte de isim okunsun diye yazı ortada büyük.
  window.makeOg = async function (o) {
    try { await document.fonts.load(`800 64px 'Baloo 2'`); } catch (e) {}
    const OW = 1200, OH = 630;
    const cv = document.createElement('canvas'); cv.width = OW; cv.height = OH;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(OW * .4, 0, 40, OW * .5, OH * .4, 1100);
    g.addColorStop(0, '#2d4f94'); g.addColorStop(.5, C.night); g.addColorStop(1, '#060e24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, OW, OH);
    let seed = 11; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 70; i++) { ctx.beginPath(); ctx.arc(rnd() * OW, rnd() * OH, rnd() * 3 + 1, 0, 7); ctx.fill(); }
    // sağda ağaç (içinde sahibin karakteri)
    const th = 570, tw = Math.round(th * 600 / 900), tx = OW - tw - 40, ty = 30;
    if (o.tree) await treeBox(ctx, o.tree, tx, ty, tw, th);
    if (o.photo) await photoBadge(ctx, o.photo, tx + tw - 20, ty + 70, 66);
    // ağacın önünde büyük karakter: önizlemede ilk göze çarpan yüz olsun
    if (o.look && window.charSVG) { const cw = 270, ch = Math.round(cw * 296 / 232); try { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.drawImage(await svgImg(window.charSVG(o.look, { mood: 'wink', prop: 'santa' }), cw, ch), tx - 175, OH - ch - 6, cw, ch); ctx.restore(); } catch (e) {} }
    // solda yazı
    const lx = 60, lw = tx - lx - 200;
    const pillT = window.t('story.pill');
    ctx.font = `800 30px ${F}`; const pwid = ctx.measureText(pillT).width + 44;
    ctx.fillStyle = '#2a1d15'; rr(ctx, lx, 56, pwid, 54, 16); ctx.fill(); ctx.fillStyle = C.gold; rr(ctx, lx, 50, pwid, 54, 16); ctx.fill();
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(pillT, lx + 22, 79);
    const gen = window.trSuffix(o.owner, 'in');
    let y = 140;
    y += text(ctx, window.t('og.l1', { in: gen }), lx, y, lw, 64, '#fff', 800, 1.05, 'left');
    y += text(ctx, window.t('story.o.l2'), lx, y + 2, lw, 70, C.gold, 800, 1.02, 'left');
    text(ctx, window.t('og.sub', { n: o.total }), lx, y + 22, lw, 30, 'rgba(255,255,255,.85)', 700, 1.15, 'left');
    text(ctx, window.t('story.ogStrip'), lx, OH - 70, lw + 60, 28, 'rgba(255,255,255,.7)', 700, 1.1, 'left');
    return new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.86));
  };

  window.shareStory = async function (o, btn) {
    // Instagram'da 🔗 link çıkartmasına yapıştırabilsin diye linki aynı dokunuşta panoya koy
    if (window.copyQuiet && o.url) window.copyQuiet(tagUrl(o.url, 'ig'));
    const old = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = window.t('story.busy'); }
    try {
      const blob = await window.makeStory(o);
      const file = new File([blob], window.t('story.file'), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: window.t('story.shareTitle') }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = window.t('story.file');
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      return 'downloaded';
    } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
  };
})();
