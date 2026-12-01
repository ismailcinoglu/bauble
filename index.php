<?php
// Ana sayfa: oluşturucu. Adresler kuruluma göre otomatik (sabit alan adı yok).
define('NYT', 1);
require __DIR__ . '/inc.php';
header('Content-Type: text/html; charset=utf-8');
$h = fn($x) => htmlspecialchars((string)$x, ENT_QUOTES, 'UTF-8');
$B = baseUrl();
?>
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Kendi yılbaşı ağacı testini yap 🎄 Arkadaşların seni ne kadar tanıyor?</title>
<meta name="description" content="2 dakikada kendi “Beni ne kadar tanıyorsun?” yılbaşı testini yap. Karikatürünü çiz, komik soruları seç, linki paylaş: her doğru cevap arkadaşının süs topunu ağacında bir dal yukarı taşır.">
<meta property="og:title" content="Yılbaşı ağacında senin yerin neresi? 🎄 Kendi testini yap">
<meta property="og:description" content="Karikatürünü çiz, soruları seç, linki paylaş. Arkadaşların ağacında hangi dala çıkacak? 👑">
<meta property="og:image" content="<?= $h($B) ?>assets/og.png">
<meta property="og:url" content="<?= $h($B) ?>">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d1b3e">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css?v=6">
<link rel="stylesheet" href="assets/create.css?v=6">
</head>
<body class="mk">
<canvas id="snow" aria-hidden="true"></canvas>
<div class="langsw" id="langSw" role="group" aria-label="Language"><button type="button" data-lang="tr" lang="tr">TR</button><button type="button" data-lang="en" lang="en">EN</button></div>

<main id="app">
  <!-- KARŞILAMA -->
  <section id="v-home" class="view">
    <div class="card hero">
      <p class="gift" data-i18n="h.gift">🎄 Ücretsiz · üyeliksiz · reklamsız</p>
      <div class="herotree" id="heroTree" aria-hidden="true"></div>
      <h1 data-i18n-html="h.h1">Yılbaşı ağacında <span class="hl">senin</span> yerin neresi? 🎄</h1>
      <p class="lead" data-i18n-html="h.lead">Arkadaşların seni ne kadar tanıyor? <b>2 dakikada</b> kendi testini yap: karikatürünü çiz, komik soruları seç, linki paylaş. Her doğru cevap süs topunu bir dal yukarı taşır 👑</p>
      <button class="btn big" id="goCreate" data-i18n="h.go">Ağacımı oluştur ✨</button>
      <ul class="how">
        <li data-i18n-html="h.how1"><span>1</span>Karikatürünü çiz (istersen fotoğrafını ekle)</li>
        <li data-i18n-html="h.how2"><span>2</span>Hazır komik sorulardan seç ya da kendin yaz</li>
        <li data-i18n-html="h.how3"><span>3</span>Doğru cevapları işaretle, müziği seç, yayınla</li>
      </ul>
      <p class="muted small" data-i18n-html="h.note">Üyelik yok. İki link alırsın: biri paylaşmak, biri gizlice düzenlemek için.<br>⛄ Gizliliğin için ağaçlar, son oynayandan 72 saat (3 gün) sonra her şeyiyle kendiliğinden erir.</p>
    </div>
    <div class="card ai">
      <h3 data-i18n="ai.h">🤖 ChatGPT ya da Claude ile kur</h3>
      <p class="small" data-i18n="ai.p">Yapay zekâ senin için soruları yazsın, istediğin şarkıyı bulup nakaratın saniyesini işaretlesin, ağacı kursun. Bu adresi bağlayıcı olarak ekle:</p>
      <div class="linkbox"><input id="mcpUrl" readonly value="<?= $h($B) ?>mcp"><button class="chip" data-copy="mcpUrl" data-i18n="copy">Kopyala</button></div>
      <details class="small"><summary data-i18n-html="ai.how"><b>Nasıl eklenir?</b></summary>
        <p data-i18n-html="ai.claude"><b>Claude:</b> Ayarlar → Bağlayıcılar → Özel bağlayıcı ekle → adı “Yılbaşı Ağacı”, adresi yukarıdaki link. Ücretsiz planda da çalışır.</p>
        <p data-i18n-html="ai.gpt"><b>ChatGPT:</b> Ayarlar → Uygulamalar → Gelişmiş ayarlar → Geliştirici modu açık → Uygulama oluştur → adres yukarıdaki link, kimlik doğrulama yok.</p>
        <p data-i18n-html="ai.say">Sonra şunu yaz: <i>“Yılbaşı Ağacı ile benim için test hazırla.”</i></p>
      </details>
    </div>
    <div class="card hidden" id="mineCard">
      <h3 data-i18n="mine.h">Senin ağaçların 🎄</h3>
      <div id="mineList"></div>
      <p class="muted small" data-i18n="mine.note">Bu liste sadece bu cihazda saklanır.</p>
    </div>
  </section>

  <!-- SİHİRBAZ -->
  <section id="v-make" class="view hidden">
    <div class="editbar hidden" id="editBar"><span data-i18n="edit.mode">✏️ Düzenleme modu · </span><b id="editName"></b> <a id="editOpen" target="_blank" rel="noopener" data-i18n="edit.open">ağacı aç ↗</a></div>
    <nav class="steps" id="steps">
      <button data-s="1" class="on" data-i18n-html="step.1"><i>1</i>Sen</button>
      <button data-s="2" data-i18n-html="step.2"><i>2</i>Sorular</button>
      <button data-s="3" data-i18n-html="step.3"><i>3</i>Müzik</button>
      <button data-s="4" data-i18n-html="step.4"><i>4</i>Paylaş</button>
    </nav>

    <!-- 1: SEN -->
    <div class="step" id="st1">
      <div class="card">
        <label class="lbl" for="ownerName" data-i18n-html="me.label">Adın ne? <small>Soruların hepsinde bu isim geçecek</small></label>
        <input id="ownerName" maxlength="20" autocomplete="given-name" placeholder="Örn. Ayşe" data-i18n-ph="me.ph">
      </div>
      <div class="card charcard">
        <div class="charhead"><h3 data-i18n="me.char">Karikatürün</h3><button class="chip" id="randLook" data-i18n="me.rand">🎲 Rastgele</button></div>
        <div class="charwrap"><div class="char" id="lookPrev"></div><div class="moods" id="moodPrev"></div></div>
        <div id="lookOpts"></div>
      </div>
      <div class="card">
        <details id="photoBox">
          <summary data-i18n-html="me.photos"><b>📸 Kendi fotoğraflarını ekle</b> <small>(isteğe bağlı)</small></summary>
          <p class="muted small" data-i18n="me.photosNote">Oyun sırasında karikatürünün yanında çıkartma gibi fırlar. Yüzün ortada olsun; kare kırpılır.</p>
          <div class="photos" id="photos"></div>
        </details>
      </div>
      <button class="btn big" data-next="2" data-i18n="me.next">Sorulara geç ➜</button>
    </div>

    <!-- 2: SORULAR -->
    <div class="step hidden" id="st2">
      <div class="card qhead">
        <div class="grow" id="growTree" aria-hidden="true"></div>
        <p class="lead" id="qStatus"></p>
        <p class="muted small" data-i18n-html="qs.note">Her sorunun <b>senin için doğru olan</b> şıkkına dokun ✅. Kalanlar yanlış sayılır. Soru sırası oyunda karışık gelir.</p>
        <div class="row2">
          <button class="btn" id="addTpl" data-i18n="qs.addTpl">➕ Hazır soru</button>
          <button class="btn ghost" id="addOwn" data-i18n="qs.addOwn">✍️ Kendi sorum</button>
        </div>
      </div>
      <div id="qList"></div>
      <button class="btn big" data-next="3" data-i18n="qs.next">Müziğe geç ➜</button>
    </div>

    <!-- 3: MÜZİK -->
    <div class="step hidden" id="st3">
      <div class="card">
        <h3 data-i18n="mu.h">🎶 Tema şarkın</h3>
        <p class="muted small" data-i18n="mu.note">Girişte ve sonuç ekranında döner. Her cevabın komik sesi ayrıca var; sorulardaki 🎵 düğmesiyle değiştirebilirsin.</p>
        <div class="themes" id="themeList"></div>
        <div class="ytbox">
          <label class="lbl" for="themeUrl" data-i18n="mu.own">…ya da kendi YouTube şarkın</label>
          <input id="themeUrl" placeholder="YouTube linkini yapıştır" data-i18n-ph="mu.ph" inputmode="url">
          <div class="row2 tight"><label class="sec"><span data-i18n="mu.start">Başlangıç</span> <input id="themeSec" placeholder="0:45" inputmode="numeric"></label><button class="chip" id="themeTry" data-i18n="mu.try">▶︎ Dinle</button></div>
          <p class="err small" id="themeErr"></p>
        </div>
      </div>
      <button class="btn big" data-next="4" data-i18n="mu.next">Son adım ➜</button>
    </div>

    <!-- 4: PAYLAŞ -->
    <div class="step hidden" id="st4">
      <div class="card" id="pubCard">
        <div class="pubprev"><div class="char" id="pubChar"></div><div><h3 id="pubTitle"></h3><p class="muted" id="pubSummary"></p></div></div>
        <input class="hp" id="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn ghost" id="previewBtn" data-i18n="pub.try">👀 Önce bir dene (önizleme)</button>
        <button class="btn big" id="publish" data-i18n="pub.go">Ağacımı yayınla 🎄</button>
        <p class="err" id="pubErr"></p>
      </div>
      <div class="card hidden" id="linksCard">
        <h3 data-i18n="pub.ready">🎉 Ağacın hazır!</h3>
        <label class="lbl" data-i18n-html="pub.shareLbl">🔗 Paylaşım linki <small>arkadaşlarına bunu gönder</small></label>
        <div class="linkbox"><input id="shareUrl" readonly><button class="chip" data-copy="shareUrl" data-i18n="copy">Kopyala</button></div>
        <button class="btn big story" id="pubStory" data-i18n="pub.story">📸 Hikâye / durum görseli</button>
        <div class="row3">
          <a class="btn wa" id="pubWa" target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn" id="pubShare" data-i18n="pub.share">Paylaş</button>
          <a class="btn ghost" id="pubOpen" target="_blank" rel="noopener" data-i18n="pub.open">Aç ↗</a>
        </div>
        <label class="lbl secret" data-i18n-html="pub.secret">🔒 Gizli düzenleme linki <small>kimseyle paylaşma; kaybedersen ağacını düzenleyemezsin</small></label>
        <div class="linkbox"><input id="editUrl" readonly><button class="chip" data-copy="editUrl" data-i18n="copy">Kopyala</button></div>
        <p class="muted small" data-i18n="pub.melt">⛄ Son oynayandan 72 saat (3 gün) sonra ağaç her şeyiyle silinir; her yeni oyuncu süreyi sıfırlar.</p>
        <p class="muted small" data-i18n="pub.saved">Bu cihazda “Senin ağaçların” listesine de kaydettik. Düzenleme linkini kendine mesaj olarak göndermeni öneririz.</p>
      </div>
      <div class="card hidden" id="entriesCard">
        <h3><span data-i18n="ent.h">🎄 Ağacındakiler</span> · <span id="entCount"></span></h3>
        <p class="muted small" id="meltNote"></p>
        <button class="btn story hidden" id="boardStory" data-i18n="ent.board">📸 “Kim nerede?” görselini paylaş</button>
        <div id="entList"></div>
        <button class="btn ghost hidden" id="purgeBtn" data-i18n="ent.purge">🧹 Son 1 saatte gelenleri temizle</button>
      </div>
      <div class="card hidden" id="dangerCard">
        <button class="btn danger" id="delTree" data-i18n="ent.del">Ağacı tamamen sil</button>
      </div>
    </div>
  </section>

  <p class="foot sign"><a href="<?= $h(brandUrl()) ?>" target="_blank" rel="noopener" data-ev="h" data-i18n="foot.gift">🎄 Bauble ile yapıldı · açık kaynak</a> · <a href="gizlilik.php" data-href-tr="gizlilik.php" data-href-en="gizlilik.php#en" data-i18n="foot.privacy">Gizlilik</a></p>
</main>

<!-- hazır soru galerisi -->
<div class="sheet hidden" id="tplSheet" role="dialog" aria-modal="true" aria-label="Hazır sorular" data-i18n-aria="sheet.aria">
  <div class="sheet-in">
    <div class="sheet-head"><b data-i18n="sheet.title">Hazır sorular</b><button class="chip" id="tplClose" data-i18n="sheet.close">Kapat ✕</button></div>
    <div class="tabs" id="tplTabs"></div>
    <div class="tpllist" id="tplList"></div>
  </div>
</div>

<!-- önizleme çalar -->
<aside class="pv hidden" id="pv"><div id="pvYt"></div><span id="pvTitle"></span><button id="pvStop" aria-label="Durdur" data-i18n-aria="pv.stop">■</button></aside>
<div id="toast" class="toast"></div>

<script type="application/json" id="siteCfg"><?= siteCfgJson() ?></script>
<script src="assets/data.js?v=6"></script>
<script src="assets/common.js?v=6"></script>
<script src="assets/i18n.js?v=6"></script>
<script src="assets/char.js?v=6"></script>
<script src="assets/templates.js?v=6"></script>
<script src="assets/templates_en.js?v=6"></script>
<script src="assets/tree.js?v=6"></script>
<script src="assets/qrcode.js?v=6"></script>
<script src="assets/story.js?v=6"></script>
<script src="assets/create.js?v=6"></script>
</body>
</html>
