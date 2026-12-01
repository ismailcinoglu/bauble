<?php
// Yılbaşı Ağacı — JSON API (veritabanı gerektirmez)
define('NYT', 1);
require __DIR__ . '/inc.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

$a  = $_GET['a'] ?? '';
$raw = file_get_contents('php://input', false, null, 0, 4000000);
$in = json_decode((string)$raw, true) ?: [];
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$t = (string)($in['t'] ?? $_GET['t'] ?? '');
// başka sitelerden ziyaretçinin tarayıcısıyla istek gönderilemesin (sayaç dışındaki POST'lar)
if ($post && $a !== 'ev') {
  $sfs = (string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''); $org = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
  $same = $sfs !== '' ? in_array($sfs, ['same-origin', 'none'], true) : ($org === '' || parse_url($org, PHP_URL_HOST) === ($_SERVER['HTTP_HOST'] ?? ''));
  if (!$same || stripos((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) out(['ok' => false, 'err' => 'geçersiz'], 403);
}
// istek dili (hata mesajları için): gövdede lang, yoksa ağaç taslağındaki lang
$GLOBALS['NYT_LANG'] = in_array($in['lang'] ?? ($in['tree']['lang'] ?? ''), LANGS, true) ? ($in['lang'] ?? $in['tree']['lang']) : 'tr';

switch ($a) {
  // ---------- oyun ----------
  case 'tree':
    if (!loadTree($t)) out(['ok' => false, 'err' => 'yok'], 404);
    out(['ok' => true, 'e' => publicEntries(readJson(entryFile($t), ['e' => []]))]);

  case 'start':
    if (!loadTree($t)) out(['ok' => false, 'err' => 'yok'], 404);
    if (!rateLimit('st:' . ipHash(), 120, 3600)) out(['ok' => false, 'err' => 'Çok hızlısın, biraz bekle 🙂'], 429);
    // biri oynamaya başladı: süre yeniden başlar (en fazla saatte bir yazılır)
    $ed = readJson(entryFile($t), []); if (time() - (int)($ed['la'] ?? 0) > 3600) touchTree($t);
    nytStat('p');
    $ts = time(); $rnd = bin2hex(random_bytes(6));
    out(['ok' => true, 'tok' => $ts . '.' . $rnd . '.' . hash_hmac('sha256', "$ts.$rnd.$t", secret())]);

  case 'submit':
    if (!$post) out(['ok' => false], 405);
    $tree = loadTree($t); if (!$tree) out(['ok' => false, 'err' => 'Ağaç bulunamadı'], 404);
    if (!rateLimit('sub:' . $t, 200, 3600)) out(['ok' => false, 'err' => 'Çok hızlısın, biraz bekle 🙂'], 429);
    $name = txt($in['name'] ?? '', 20);
    // puan istemciden alınmaz: cevaplar sunucudaki anahtarla puanlanır
    $tok = (string)($in['tok'] ?? ''); $tp = explode('.', $tok);
    if (count($tp) !== 3 || !hash_equals(hash_hmac('sha256', "$tp[0].$tp[1].$t", secret()), $tp[2])) out(['ok' => false, 'err' => 'Oyun oturumu geçersiz, baştan oyna 🙂'], 400);
    $total = count($tree['qs']);
    $age = time() - (int)$tp[0];
    if ($age < max(8, (int)round($total * 1.5))) out(['ok' => false, 'err' => 'Bu kadar hızlı olamaz 😏'], 400);
    if ($age > 7200) out(['ok' => false, 'err' => 'Oturum süresi doldu, baştan oyna 🙂'], 400);
    $key = []; foreach ($tree['qs'] as $q) $key[$q['id']] = $q['a'];
    $ans = $in['ans'] ?? null;
    if (!is_array($ans) || count($ans) !== $total) out(['ok' => false, 'err' => 'geçersiz'], 400);
    $seen = []; $score = 0;
    foreach ($ans as $pair) {
      if (!is_array($pair) || count($pair) !== 2) out(['ok' => false, 'err' => 'geçersiz'], 400);
      $qid = (string)$pair[0]; $k = (int)$pair[1];
      if (!isset($key[$qid]) || isset($seen[$qid]) || $k < 0 || $k > 3) out(['ok' => false, 'err' => 'geçersiz'], 400);
      $seen[$qid] = true; if ($key[$qid] === $k) $score++;
    }
    $dev = preg_replace('/[^a-zA-Z0-9]/', '', (string)($in['dev'] ?? ''));
    // tarayıcı verisi silinse de aynı cihaz tanınsın: çerez de tutulur
    $cdev = preg_replace('/[^a-zA-Z0-9]/', '', (string)($_COOKIE['nyt_dev'] ?? ''));
    if (strlen($cdev) >= 8) $dev = $cdev;
    $dev = substr($dev, 0, 40);
    $orn = preg_match('/^[a-z]{2,10}$/', (string)($in['orn'] ?? '')) ? $in['orn'] : '';
    if (strlen($dev) >= 8) setcookie('nyt_dev', $dev, ['expires' => time() + 31536000, 'path' => basePath(), 'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https', 'httponly' => true, 'samesite' => 'Lax']);
    if ($name === '' || strlen($dev) < 8) out(['ok' => false, 'err' => 'geçersiz'], 400);
    $ip = ipHash();
    $res = update(entryFile($t), ['e' => []], function (&$d) use ($name, $score, $dev, $ip, $tok, $orn) {
      $d['la'] = time(); // son yanıt: silme süresi buradan sayılır
      $norm = fn($s) => mb_strtolower(preg_replace('/\s+/u', '', $s));
      foreach ($d['e'] as $x) if (($x['tok'] ?? '') === $tok) return ['dup' => true, 'id' => $x['id'], 's' => $x['s'], 'n' => $x['n']];
      foreach ($d['e'] as $x) {
        // aynı cihaz VEYA aynı ağdan aynı isim = aynı kişi: ağaçtaki yeri asla değişmez
        if ($x['dev'] === $dev || ($norm($x['n']) === $norm($name) && ($x['ip'] ?? '') === $ip)) return ['dup' => true, 'id' => $x['id'], 's' => $x['s'], 'n' => $x['n']];
      }
      $recent = 0; $now = time();
      foreach ($d['e'] as $x) if (($x['ip'] ?? '') === $ip && $now - $x['t'] < 3600) $recent++;
      if ($recent >= 60) return ['err' => 'Çok hızlısın, biraz bekle 🙂'];
      if (count($d['e']) >= MAX_ENTRIES) return ['err' => 'Ağaç doldu 🎄'];
      $id = bin2hex(random_bytes(4));
      $d['e'][] = ['id' => $id, 'n' => $name, 's' => $score, 't' => $now, 'o' => $orn, 'dev' => $dev, 'ip' => $ip, 'tok' => $tok];
      return ['dup' => false, 'id' => $id, 's' => $score, 'n' => $name];
    });
    if (isset($res['err'])) out(['ok' => false, 'err' => $res['err']], 429);
    nytStat($res['dup'] ? 'r' : 'f');
    out(['ok' => true] + $res + ['e' => publicEntries(readJson(entryFile($t), ['e' => []]))]);

  case 'cues':
    out(['ok' => true, 'cues' => readJson(dataDir() . '/cues.json', new stdClass())]);

  // ---------- oluşturma / düzenleme (iki link: paylaşım + gizli düzenleme) ----------
  case 'create':
    if (!$post) out(['ok' => false], 405);
    if (!empty($in['hp'])) out(['ok' => false, 'err' => 'geçersiz'], 400); // bot tuzağı
    gc();
    $ip = ipHash();
    if (!rateLimit('c:' . $ip, 8, 3600) || !rateLimit('cd:' . $ip, 25, 86400)) out(['ok' => false, 'err' => 'Bugünlük bu kadar ağaç yeter 🙂 Biraz sonra tekrar dene.'], 429);
    if (count(glob(dataDir() . '/t/*.json')) >= MAX_TREES) out(['ok' => false, 'err' => 'Şu an yeni ağaç açılamıyor 🎄'], 503);
    $abc = 'abcdefghjkmnpqrstuvwyz23456789';
    do { $slug = ''; for ($i = 0; $i < 7; $i++) $slug .= $abc[random_int(0, strlen($abc) - 1)]; } while (file_exists(treeFile($slug)));
    $clean = cleanTree($in['tree'] ?? null, $slug);
    $key = bin2hex(random_bytes(16));
    $tree = ['id' => $slug, 'kh' => hash('sha256', $key . secret()), 'ct' => time(), 'ut' => time(), 'ip' => $ip] + $clean;
    writeJson(treeFile($slug), $tree);
    nytStat('c'); if (($tree['lang'] ?? 'tr') === 'en') nytStat('en');
    out(['ok' => true, 't' => $slug, 'k' => $key]);

  case 'own':
    if (!$post) out(['ok' => false], 405);
    $tree = loadTree($t);
    if (!ownerOk($tree, $in['k'] ?? '')) { out(['ok' => false, 'err' => 'Düzenleme linki geçersiz'], 403); }
    out(['ok' => true, 'tree' => publicTree($tree), 'e' => publicEntries(readJson(entryFile($t), ['e' => []]))]);

  case 'save':
    if (!$post) out(['ok' => false], 405);
    $tree = loadTree($t);
    if (!ownerOk($tree, $in['k'] ?? '')) out(['ok' => false, 'err' => 'Düzenleme linki geçersiz'], 403);
    if (!rateLimit('up:' . ipHash(), 60, 3600)) out(['ok' => false, 'err' => 'Biraz yavaş 🙂'], 429);
    if (!rateLimit('s:' . $t, 120, 3600)) out(['ok' => false, 'err' => 'Biraz yavaş 🙂'], 429);
    $clean = cleanTree($in['tree'] ?? null, $t, $tree);
    dropPhotos($clean['ph'], $tree);
    $tree = array_merge($tree, $clean, ['ut' => time()]);
    writeJson(treeFile($t), $tree);
    out(['ok' => true, 'tree' => publicTree($tree)]);

  case 'delentry':
    if (!$post) out(['ok' => false], 405);
    $tree = loadTree($t);
    if (!ownerOk($tree, $in['k'] ?? '')) out(['ok' => false, 'err' => 'yetki'], 403);
    $id = (string)($in['id'] ?? ''); $since = (int)($in['since'] ?? 0); // since: bu andan sonra gelenlerin hepsini sil (toplu temizlik)
    $n = update(entryFile($t), ['e' => []], function (&$d) use ($id, $since) { $b = count($d['e']); $d['e'] = array_values(array_filter($d['e'], fn($x) => $since > 0 ? $x['t'] < $since : $x['id'] !== $id)); return $b - count($d['e']); });
    out(['ok' => true, 'removed' => $n, 'e' => publicEntries(readJson(entryFile($t), ['e' => []]))]);

  case 'deltree':
    if (!$post) out(['ok' => false], 405);
    $tree = loadTree($t);
    if (!ownerOk($tree, $in['k'] ?? '') && !isAdmin($in)) out(['ok' => false, 'err' => 'yetki'], 403);
    if ($tree) deleteTree($t, $tree);
    out(['ok' => true]);

  // önizleme görseli (WhatsApp/Instagram link kartı): sahibin tarayıcısı çizer, sunucu yeniden kodlar
  case 'og':
    if (!$post) out(['ok' => false], 405);
    $tree = loadTree($t);
    if (!ownerOk($tree, $in['k'] ?? '')) out(['ok' => false, 'err' => 'yetki'], 403);
    if (!rateLimit('og:' . $t, 30, 3600) || !rateLimit('up:' . ipHash(), 60, 3600)) out(['ok' => false, 'err' => 'yavaş'], 429);
    $v = saveOg((string)($in['og'] ?? ''), $t);
    out(['ok' => (bool)$v, 'og' => $v]);

  // anonim sayaçlar (paylaşım, tıklama): kişisel veri tutulmaz
  case 'ev':
    $e = (string)($in['e'] ?? $_GET['e'] ?? '');
    if (in_array($e, ['s', 'so', 'sb', 'w', 'h', 'k', 'cp'], true) && rateLimit('ev:' . ipHash(), 200, 3600)) nytStat($e);
    // sayfa görüntüleme (ağaç sayfaları sunucuda kaydedilir; burası ana sayfa ve gizlilik için)
    if ($e === 'pv' && in_array($_GET['pg'] ?? '', ['home', 'priv'], true) && rateLimit('pv:' . ipHash(), 300, 3600)) visitLog('pv', $_GET['pg'], (string)($_GET['r'] ?? ''), (string)($_GET['k'] ?? ''));
    out(['ok' => true]);

  // ---------- yönetim (admin.html, nyt-data/admin.key) ----------
  case 'astats':
    if (!isAdmin($in)) out(['ok' => false, 'err' => 'yetki'], 403);
    $st = readJson(dataDir() . '/stats.json', []); krsort($st);
    $live = 0; $players = 0;
    foreach (glob(dataDir() . '/t/*.json') as $f) { $live++; $e = readJson(dataDir() . '/e/' . basename($f), ['e' => []]); $players += count($e['e'] ?? []); }
    $log = is_file(dataDir() . '/err.log') ? array_slice(file(dataDir() . '/err.log', FILE_IGNORE_NEW_LINES) ?: [], -40) : [];
    out(['ok' => true, 'days' => array_slice($st, 0, 90, true), 'live' => $live, 'players' => $players, 'log' => array_reverse($log), 'v' => visitReport($in['r'] ?? 7), 'cf' => viaCloudflare(), 'ra' => maskIp((string)($_SERVER['REMOTE_ADDR'] ?? ''))]);

  case 'savecues':
    if (!isAdmin($in)) out(['ok' => false, 'err' => 'yetki'], 403);
    $clean = [];
    foreach ((array)($in['cues'] ?? []) as $k => $c) {
      if (!preg_match('/^[a-z0-9]{1,20}$/', (string)$k)) continue;
      $row = ['s' => max(0, (float)($c['s'] ?? 0)), 'd' => min(30, max(1, (float)($c['d'] ?? 6)))];
      if (!empty($c['ids']) && is_array($c['ids'])) $row['ids'] = array_values(array_filter(array_map('ytId', $c['ids'])));
      $clean[$k] = $row;
    }
    writeJson(dataDir() . '/cues.json', $clean);
    out(['ok' => true, 'n' => count($clean)]);

  case 'atrees':
    if (!isAdmin($in)) out(['ok' => false, 'err' => 'yetki'], 403);
    $list = [];
    foreach (glob(dataDir() . '/t/*.json') as $f) {
      $tr = readJson($f, null); if (!$tr) continue;
      $e = readJson(entryFile($tr['id']), ['e' => []]);
      $list[] = ['id' => $tr['id'], 'n' => $tr['n'], 'q' => count($tr['qs']), 'e' => count($e['e']), 'ct' => $tr['ct'], 'ut' => $tr['ut'] ?? $tr['ct']];
    }
    usort($list, fn($x, $y) => $y['ct'] <=> $x['ct']);
    out(['ok' => true, 'trees' => array_slice($list, 0, 500), 'total' => count($list)]);

  default:
    out(['ok' => false, 'err' => 'bilinmeyen'], 404);
}
