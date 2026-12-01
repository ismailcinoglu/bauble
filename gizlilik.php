<?php
define('NYT', 1);
require __DIR__ . '/inc.php';
header('Content-Type: text/html; charset=utf-8');
$h = fn($x) => htmlspecialchars((string)$x, ENT_QUOTES, 'UTF-8');
$brand = cfg('brand_name'); $mail = cfg('contact_email'); $ctrl = cfg('data_controller');
?>
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Gizlilik · Yılbaşı Ağacı 🎄</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0d1b3e">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css?v=6">
<style>
.legal{line-height:1.5}
.legal h1{font-size:28px;margin:4px 0 6px}
.legal h2{font-size:20px;margin:18px 0 4px}
.legal p,.legal li{margin:6px 0}
.legal ul{padding-left:20px}
.legal a{color:var(--red);font-weight:700}
</style>
</head>
<body>
<main id="app">
  <section class="screen active">
    <div class="card legal">
      <h1>🎄 Gizlilik notu</h1>
      <p>Bu yılbaşı ağacı testi <?= $brand ? $h($brand) . ' tarafından sunulan' : 'açık kaynaklı Bauble ile yapılmış' ?> ücretsiz bir oyundur. Üyelik yok; e-posta, telefon ya da gerçek ad soyad istemiyoruz. Yine de çalışabilmek için birkaç küçük bilgi tutuyoruz. Hepsi aşağıda.</p>

      <h2>Ne tutuluyor?</h2>
      <ul>
        <li><b>Ağaç sahibi:</b> yazdığın ad, karakterinin görünümü, soruların ve seçtiğin müzikler. Fotoğraf eklemek tamamen isteğe bağlı; eklersen küçültülüp yeniden kaydedilir. Fotoğraf bilgileri (konum vb.) silinir.</li>
        <li><b>Oynayanlar:</b> süs topuna yazılan ad ve puan.</li>
        <li><b>Kötüye kullanımı önlemek için:</b> IP adresinin gizli bir anahtarla şifrelenmiş takma adı (adresin kendisi değil; ağacı kuranda ve oynayanlarda tutulur) ve tarayıcıda 1 yıllık bir cihaz kimliği çerezi (<code>nyt_dev</code>). Bu kimlik, tekrar oynadığında ağaçtaki yerinin değişmemesi içindir; oynadığın ağaçlarda aynıdır ve ağaçla birlikte silinir.</li>
        <li><b>Senin cihazında:</b> taslağın ve “Senin ağaçların” listesi tarayıcında saklanır. Bize gelmez.</li>
        <li><b>İstatistik:</b> günde kaç ağaç kurulduğu, kaç kişinin oynadığı gibi isimsiz sayılar. Ziyaretler için de ülke/şehir, cihaz ve tarayıcı türü, hangi siteden gelindiği ve IP adresinin kısaltılmış hâli (son iki hanesi silinmiş, ör. 88.230.x.x) tutulur. Ziyaretçiyi ayırt eden özet her gün değişir, yani günler arasında seni takip etmez. Bu kayıtlar 60 gün sonra silinir. Kim olduğun bu sayılarda yer almaz.</li>
      </ul>
      <p>Reklam ya da takip çerezi kullanmıyoruz. Bilgiler satılmaz ve kimseyle paylaşılmaz.</p>

      <h2>Ne zaman silinir?</h2>
      <p>Bir ağaç; fotoğrafları, soruları ve ağaçtaki herkesle birlikte <b>son hareketten 72 saat sonra kendiliğinden silinir</b>. Hareket; oluşturma, düzenleme ya da birinin oynaması demek. Ağaç sahibi düzenleme linkinden ağacı ya da ağaçtaki birini istediği an silebilir.</p>

      <h2>Kullandığımız hizmetler</h2>
      <p>Müzikler <b>YouTube</b> oynatıcısıyla çalar; YouTube kendi çerezlerini kullanabilir. Yazı tipi <b>Google Fonts</b>'tan gelir. Site, barındırma sağlayıcısı (ve varsa CDN, ör. Cloudflare) üzerinden yayınlanır. Bu hizmetlerin sunucuları yurt dışında olabilir.</p>

      <h2>Bir ricamız</h2>
      <p>Başkasının fotoğrafını ondan izin almadan yükleme. Sorularına da kimsenin özel bilgisini yazma 🙏</p>

      <h2>İletişim</h2>
      <p>Silinmesini istediğin bir şey varsa ya da kişisel verilerinle ilgili hakların (ör. 6698 sayılı KVKK) hakkında bir sorun olursa <?= $mail ? '<a href="mailto:' . $h($mail) . '">' . $h($mail) . '</a> adresine yaz.' : 'bu siteyi işletenle iletişime geç.' ?><?= $ctrl ? ' Veri sorumlusu: ' . $h($ctrl) . '.' : '' ?></p>

      <a class="btn big" href="./">🎄 Ağacına dön</a>
    </div>

    <div class="card legal" id="en" lang="en">
      <h1>🎄 Privacy note</h1>
      <p>This New Year tree quiz is a free game <?= $brand ? 'offered by ' . $h($brand) : 'made with the open-source Bauble' ?>. There are no accounts, and we don't ask for your email, phone number or real full name. We still keep a few small pieces of information so it can work. Here they all are.</p>

      <h2>What do we store?</h2>
      <ul>
        <li><b>Tree owners:</b> the name you type, how your caricature looks, your questions and your music choices. Adding photos is entirely optional; if you do, they are shrunk and re-saved, and photo metadata (location etc.) is removed.</li>
        <li><b>Players:</b> the name written on the ornament and the score.</li>
        <li><b>To prevent abuse:</b> a pseudonym of the IP address created with a secret key (not the address itself; kept for tree owners and players) and a 1-year device ID cookie in your browser (<code>nyt_dev</code>). It makes sure your place on a tree doesn't change if you play again; it is the same across the trees you play and is deleted with each tree.</li>
        <li><b>On your device:</b> your draft, your “Your trees” list and your language choice are stored in your browser. They never reach us.</li>
        <li><b>Statistics:</b> anonymous counts such as how many trees were made per day or how many people played. For visits we also keep country/city, device and browser type, which site you came from and a shortened IP address (last two parts removed, e.g. 88.230.x.x). The visitor fingerprint changes every day, so you can't be followed across days. These records are deleted after 60 days. Nothing in them says who you are.</li>
      </ul>
      <p>We don't use advertising or tracking cookies. Your information is not sold and not shared with anyone.</p>

      <h2>When is it deleted?</h2>
      <p>A tree, together with its photos, questions and everyone on it, is <b>deleted automatically 72 hours after its last activity</b>. Activity means creating, editing or someone playing it. The tree owner can delete the tree, or anyone on it, at any time from the edit link.</p>

      <h2>Services we use</h2>
      <p>Music plays through the <b>YouTube</b> player, and YouTube may use its own cookies. The font comes from <b>Google Fonts</b>. The site is served by its hosting provider (and possibly a CDN such as Cloudflare). These services may use servers abroad.</p>

      <h2>A small request</h2>
      <p>Please don't upload someone else's photo without their permission, and don't put anyone's private information in your questions 🙏</p>

      <h2>Contact</h2>
      <p>If you want something deleted, or have a question about your data rights (e.g. under GDPR or Turkey's KVKK), <?= $mail ? 'write to <a href="mailto:' . $h($mail) . '">' . $h($mail) . '</a>.' : 'contact the operator of this site.' ?><?= $ctrl ? ' Data controller: ' . $h($ctrl) . '.' : '' ?></p>

      <a class="btn big" href="./?lang=en">🎄 Back to your tree</a>
    </div>
    <p class="foot sign"><a href="<?= $h(brandUrl()) ?>" target="_blank" rel="noopener"><?= $brand ? '🎁 ' . $h($brand) : '🎄 Bauble · open source' ?></a></p>
  </section>
</main>
</body>
</html>
