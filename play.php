<?php
// Bir ağacın oyun sayfası: <kurulum adresi>/<kod>
define('NYT', 1);
require __DIR__ . '/inc.php';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private, no-cache');
header('X-Robots-Tag: noindex, nofollow, noarchive');

$base = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/';
$t = (string)($_GET['t'] ?? '');
// sayfa metinleri (ağacın diline göre); {a} biçimindeki yer tutucular strtr ile doldurulur
$STR = [
  'tr' => [
    'title' => '{gen} yılbaşı ağacında senin yerin neresi? 🎄',
    'desc' => '{total} soru, {total} dal. {n} hakkında ne kadar bilgilisin? Her doğru cevap süs topunu bir dal yukarı taşır. Sesi aç!',
    'ogdesc' => '{total} soru, {total} dal. Tepeye çıkabilecek misin? 👑 Sesi aç!',
    'site' => (cfg('brand_name') ?: 'Bauble') . ' · Yılbaşı Ağacı', 'locale' => 'tr_TR',
    'pvbar' => '👀 Önizleme · İstediğin kadar dene, hiçbir şey kaydedilmez',
    'h1' => ' yılbaşı ağacında senin yerin neresi? 🎄', 'pill' => 'Yılbaşı modu: Kar, ışık, kahkaha ❄️✨', 'loading' => 'Ağaç yükleniyor…',
    'lead' => '{n} hakkında <b>{total} soru</b>. Her doğru cevap süs topunu bir dal yukarı taşır. Tepeye sadece {total}/{total} yapan çıkar 👑',
    'nameph' => 'Süs topuna adını yaz', 'namearia' => 'Adın', 'pick' => 'Süsünü seç 👇', 'pickaria' => 'Süsün', 'start' => 'Hadi 🎄', 'hint' => '🔊 Sesi aç! Her cevaba özel bir müzik çalıyor.',
    'seetree' => 'Ağaçta kimler var 🎄', 'replay' => 'Tekrar oyna (ağaçtaki yerin değişmez)',
    'qcount' => 'SORU 1 / {total}', 'branch' => '🎄 Dal 0', 'bubble' => 'Hadi bakalım, beni ne kadar tanıyorsun? 😏', 'next' => 'Sonraki soru ➜',
    'wa' => 'WhatsApp\'ta paylaş', 'story' => '📸 Hikâyende paylaş', 'copy' => 'Linki kopyala',
    'mkhead' => 'Sıra sende! 🎄', 'mksub' => 'Kendi ağacını 1 dakikada kur, arkadaşların senin ağacına çıksın. Ücretsiz, üyeliksiz 🎁', 'mkbtn' => '✨ Kendi ağacımı yap', 'remix' => '🔁 Bu soruları kendime uyarla',
    'treeh' => '{gen} ağacı · ', 'home' => 'Başa dön',
    'fm' => 'Müzik', 'fmname' => '{n} FM', 'fmtap' => '▶︎ Dokun, müzik çalsın', 'fmmute' => 'Sesi kapat',
    'mk' => '🎄 Sen de kendi ağacını yap', 'gift' => cfg('brand_name') ? '🎁 ' . trSuffix(cfg('brand_name'), 'den') . ' yılbaşı hediyesi' : '🎄 Bauble ile yapıldı · açık kaynak', 'privacy' => 'Gizlilik', 'privacyHref' => 'gizlilik.php', 'mkQuery' => '',
    'noTitle' => 'Ağaç bulunamadı 🎄', 'melted' => 'Bu ağaç eridi ⛄', 'meltedP' => 'Ağaçlar, son oynayandan {ttl} saat sonra kendiliğinden silinir (ya da sahibi kaldırmış olabilir).', 'mkOwn' => 'Kendi ağacını yap ✨',
    'prevFail' => 'Önizleme açılamadı: ',
  ],
  'en' => [
    'title' => 'Where do you rank on {gen} New Year tree? 🎄',
    'desc' => '{total} questions, {total} branches. How well do you know {n}? Every right answer moves your ornament one branch up the tree. Turn the sound on!',
    'ogdesc' => '{total} questions, {total} branches. Can you reach the top? 👑 Turn the sound on!',
    'site' => (cfg('brand_name') ?: 'Bauble') . ' · New Year Tree', 'locale' => 'en_US',
    'pvbar' => '👀 Preview · Play as much as you like, nothing is saved',
    'h1' => ' New Year tree: where do you rank? 🎄', 'pill' => 'New Year mode: snow, lights, laughs ❄️✨', 'loading' => 'Loading the tree…',
    'lead' => '{total} questions about {n}. Every right answer moves your ornament one branch up. Only a perfect {total}/{total} reaches the top 👑',
    'nameph' => 'Write your name on the ornament', 'namearia' => 'Your name', 'pick' => 'Pick your ornament 👇', 'pickaria' => 'Your ornament', 'start' => 'Let\'s go 🎄', 'hint' => '🔊 Turn the sound on! Every answer plays its own music.',
    'seetree' => 'See who\'s on the tree 🎄', 'replay' => 'Play again (your place on the tree won\'t change)',
    'qcount' => 'QUESTION 1 / {total}', 'branch' => '🎄 Branch 0', 'bubble' => 'Come on then, how well do you know me? 😏', 'next' => 'Next question ➜',
    'wa' => 'Share on WhatsApp', 'story' => '📸 Share to your story', 'copy' => 'Copy link',
    'mkhead' => 'Your turn! 🎄', 'mksub' => 'Build your own tree in a minute and let your friends climb it. Free, no sign-up 🎁', 'mkbtn' => '✨ Make my own tree', 'remix' => '🔁 Remix these questions for me',
    'treeh' => '{gen} tree · ', 'home' => 'Back to start',
    'fm' => 'Music', 'fmname' => '{n} FM', 'fmtap' => '▶︎ Tap to play music', 'fmmute' => 'Mute',
    'mk' => '🎄 Make your own tree too', 'gift' => cfg('brand_name') ? '🎁 A New Year gift from ' . cfg('brand_name') : '🎄 Made with Bauble · open source', 'privacy' => 'Privacy', 'privacyHref' => 'gizlilik.php#en', 'mkQuery' => '?lang=en',
    'noTitle' => 'Tree not found 🎄', 'melted' => 'This tree has melted ⛄', 'meltedP' => 'Trees are deleted automatically {ttl} hours after the last player (or the owner may have removed it).', 'mkOwn' => 'Make your own tree ✨',
    'prevFail' => 'Couldn\'t open the preview: ',
  ],
];
// ağaç yokken dil: ?lang= > tarayıcı dili (Accept-Language)
$lang = in_array($_GET['lang'] ?? '', LANGS, true) ? $_GET['lang'] : (preg_match('/^\s*tr/i', (string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '')) ? 'tr' : 'en');
if (!isset($_SERVER['HTTP_ACCEPT_LANGUAGE']) && !isset($_GET['lang'])) $lang = 'tr';
// önizleme: oluşturucu taslağı POST eder, hiçbir şey kaydedilmez
$preview = isset($_GET['onizle']) && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
// önizleme yalnızca kendi sitemizden gönderilebilir: başka bir site bizim adresimizde içerik gösteremesin
if ($preview) {
  $sfs = (string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''); $org = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
  $host = (string)($_SERVER['HTTP_HOST'] ?? '');
  $same = $sfs !== '' ? in_array($sfs, ['same-origin', 'none'], true) : ($org === '' || parse_url($org, PHP_URL_HOST) === $host);
  if (!$same) { http_response_code(403); exit('403'); }
}
if ($preview) {
  define('NYT_THROW', 1);
  $in = json_decode((string)($_POST['tree'] ?? ''), true);
  if (is_array($in)) { $in['ph'] = []; if (in_array($in['lang'] ?? '', LANGS, true)) $lang = $in['lang']; $GLOBALS['NYT_LANG'] = $lang; }
  try { $tree = ['id' => 'onizle', 'ct' => time(), 'ut' => time()] + cleanTree($in, 'onizle'); }
  catch (NytError $e) { http_response_code(400); echo '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><p style="font:18px sans-serif;padding:24px">' . htmlspecialchars($STR[$lang]['prevFail'] . $e->getMessage()) . '</p>'; exit; }
} else $tree = loadTree($t);
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$v = '6';

if (!$tree) {
  http_response_code(404);
  $M = $STR[$lang];
  echo '<!DOCTYPE html><html lang="' . $lang . '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $h($M['noTitle']) . '</title>'
    . '<link rel="stylesheet" href="' . $h($base) . 'assets/style.css?v=' . $v . '"><body><main id="app"><section class="screen active"><div class="card form" style="margin-top:20vh">'
    . '<p class="lead">' . $h($M['melted']) . '</p><p>' . $h(strtr($M['meltedP'], ['{ttl}' => TTL_HOURS])) . '</p><a class="btn big" href="' . $h($base . $M['mkQuery']) . '">' . $h($M['mkOwn']) . '</a></div></section></main></body></html>';
  exit;
}

$lang = ($tree['lang'] ?? 'tr') === 'en' ? 'en' : 'tr';
$M = $STR[$lang];
if (!$preview) visitLog('pv', 'tree', null, preg_match('/^(wa|qr|ig)$/', (string)($_GET['k'] ?? '')) ? $_GET['k'] : '');
$N = $tree['n'];
$gen = trSuffix($N, 'in', $lang);
$total = count($tree['qs']);
$sub = ['{gen}' => $gen, '{n}' => $N, '{total}' => $total];
$title = strtr($M['title'], $sub);
$scheme = (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || !empty($_SERVER['HTTPS'])) ? 'https' : 'http';
$origin = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
$url = $origin . $base . $tree['id'];
$json = json_encode(publicTree($tree) + ($preview ? ['preview' => true] : []), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
$hc = brandUrl();
$mkHref = $h($base . $M['mkQuery']);
$foot = '<p class="foot sign"><a href="' . $mkHref . '" class="mk" data-ev="k">' . $h($M['mk']) . '</a><br><a href="' . $h($hc) . '" target="_blank" rel="noopener" data-ev="h">' . $h($M['gift']) . '</a> · <a href="' . $h($M['privacyHref']) . '">' . $h($M['privacy']) . '</a></p>';
$ogv = $preview ? 0 : ogVersion($tree['id']);
$ogImg = $ogv ? $origin . $base . 'img.php?f=' . $tree['id'] . '_og.jpg&v=' . $ogv : $origin . $base . 'assets/og.png';
?>
<!DOCTYPE html>
<html lang="<?= $lang ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noarchive">
<base href="<?= $h($base) ?>">
<title><?= $h($title) ?></title>
<meta name="description" content="<?= $h(strtr($M['desc'], $sub)) ?>">
<meta property="og:title" content="<?= $h($title) ?>">
<meta property="og:description" content="<?= $h(strtr($M['ogdesc'], $sub)) ?>">
<meta property="og:image" content="<?= $h($ogImg) ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:site_name" content="<?= $h($M['site']) ?>">
<meta property="og:locale" content="<?= $M['locale'] ?>">
<meta property="og:url" content="<?= $h($url) ?>">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d1b3e">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css?v=<?= $v ?>">
</head>
<body>
<?php if ($preview): ?><div class="pvbar"><?= $h($M['pvbar']) ?></div><?php endif; ?>
<canvas id="snow" aria-hidden="true"></canvas>
<canvas id="confetti" aria-hidden="true"></canvas>

<main id="app">
  <!-- GİRİŞ -->
  <section id="s-intro" class="screen active">
    <div class="card hero">
      <div class="introtree" id="introTree" aria-hidden="true"></div>
      <div class="char hidden" id="introChar"></div>
      <h1><span class="hl"><?= $h($N) ?></span><?= $h(mb_substr($gen, mb_strlen($N)) . $M['h1']) ?></h1>
      <p class="pill"><?= $h($M['pill']) ?></p>
      <p class="stats" id="introStats"><?= $h($M['loading']) ?></p>
      <p class="melt" id="meltInfo"></p>
    </div>
    <div class="ball-hang" aria-hidden="true"><span class="string"></span><span class="ball" id="introBall"></span></div>
    <div class="card form" id="introForm">
      <p class="lead"><?= strtr($M['lead'], ['{n}' => $h($N), '{total}' => $total]) ?></p>
      <input id="nameInput" maxlength="20" autocomplete="nickname" placeholder="<?= $h($M['nameph']) ?>" aria-label="<?= $h($M['namearia']) ?>">
      <p class="pickl"><?= $h($M['pick']) ?></p>
      <div class="ornpick" id="ornPick" role="radiogroup" aria-label="<?= $h($M['pickaria']) ?>"></div>
      <button class="btn big" id="startBtn"><?= $h($M['start']) ?></button>
      <p class="hint"><?= $h($M['hint']) ?></p>
    </div>
    <div class="card form hidden" id="introDone">
      <p class="lead" id="doneText"></p>
      <button class="btn big" id="seeTreeBtn"><?= $h($M['seetree']) ?></button>
      <button class="btn ghost" id="replayBtn"><?= $h($M['replay']) ?></button>
    </div>
    <?= $foot ?>
  </section>

  <!-- QUIZ -->
  <section id="s-quiz" class="screen">
    <div class="topbar">
      <span class="qcount" id="qCount"><?= $h(strtr($M['qcount'], $sub)) ?></span>
      <span class="branch" id="branch"><?= $h($M['branch']) ?></span>
    </div>
    <div class="dots" id="dots"></div>
    <div class="stage"><img class="sticker none" id="sticker" alt="">
      <div class="char small" id="quizChar"></div>
      <div class="bubble" id="bubble"><?= $h($M['bubble']) ?></div>
    </div>
    <div class="card qcard">
      <h2 id="qText"></h2>
      <div class="opts" id="opts"></div>
      <button class="btn big hidden" id="nextBtn"><?= $h($M['next']) ?></button>
    </div>
  </section>

  <!-- SONUÇ -->
  <section id="s-result" class="screen">
    <div class="card result">
      <div class="reswrap"><div class="char" id="resChar"></div><img class="sticker res none" id="resSticker" alt=""></div>
      <p class="score" id="resScore"></p>
      <h2 id="resTitle"></h2>
      <p id="resText"></p>
    </div>
    <div class="share">
      <a class="btn wa" id="waBtn" target="_blank" rel="noopener"><?= $h($M['wa']) ?></a>
      <button class="btn story" id="shareBtn"><?= $h($M['story']) ?></button>
      <button class="btn ghost" id="copyBtn"><?= $h($M['copy']) ?></button>
    </div>
    <div class="card mkcard">
      <p class="mkhead"><?= $h($M['mkhead']) ?></p>
      <p class="mksub"><?= $h($M['mksub']) ?></p>
      <a class="btn big mkbtn" href="./<?= $M['mkQuery'] ?>" data-ev="k"><?= $h($M['mkbtn']) ?></a>
      <a class="btn ghost remix" id="remixBtn" href="./<?= $M['mkQuery'] ?>" data-ev="k"><?= $h($M['remix']) ?></a>
    </div>
    <div class="card treecard">
      <h3><?= $h(strtr($M['treeh'], $sub)) ?><span id="treeCount"></span></h3>
      <div id="tree"></div>
      <div id="board"></div>
    </div>
    <button class="btn ghost" id="homeBtn"><?= $h($M['home']) ?></button>
    <?= $foot ?>
  </section>
</main>

<!-- FM: YouTube oynatıcı -->
<aside id="fm" class="fm hidden" aria-label="<?= $h($M['fm']) ?>">
  <div class="fm-head"><span class="fm-dot"></span><?= $h(strtr($M['fmname'], ['{n}' => $N])) ?> <span id="fmTitle"></span></div>
  <div class="fm-tv"><div id="ytbox"></div><button id="fmTap" class="fm-tap hidden"><?= $h($M['fmtap']) ?></button></div>
  <button id="fmMute" class="fm-mute" aria-label="<?= $h($M['fmmute']) ?>">🔊</button>
</aside>

<div id="toast" class="toast"></div>

<script type="application/json" id="treeData"><?= $json ?></script>
<script type="application/json" id="siteCfg"><?= siteCfgJson() ?></script>
<script src="assets/data.js?v=<?= $v ?>"></script>
<script src="assets/common.js?v=<?= $v ?>"></script>
<script src="assets/i18n.js?v=<?= $v ?>"></script>
<script src="assets/char.js?v=<?= $v ?>"></script>
<script src="assets/team.js?v=<?= $v ?>"></script>
<script src="assets/tree.js?v=<?= $v ?>"></script>
<script src="assets/qrcode.js?v=<?= $v ?>"></script>
<script src="assets/story.js?v=<?= $v ?>"></script>
<script src="assets/app.js?v=<?= $v ?>"></script>
<script src="https://www.youtube.com/iframe_api" async></script>
</body>
</html>
