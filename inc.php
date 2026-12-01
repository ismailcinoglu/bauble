<?php
// Yılbaşı Ağacı (genel uygulama) — ortak yardımcılar. Doğrudan erişime kapalı (.htaccess).
if (!defined('NYT')) { http_response_code(404); exit; }

const MIN_Q = 6;
const MAX_Q = 15;
const MAX_ENTRIES = 1000;     // ağaç başına süs topu
const MAX_TREES = 8000;       // toplam ağaç
const TTL_HOURS = 72;         // son hareketten bu kadar saat sonra ağaç her şeyiyle silinir
const SLUG_RE = '/^[a-hjkmnp-z2-9]{7}$/';
const MOODS = ['happy', 'wink', 'sad', 'cry', 'shock', 'facepalm', 'angry', 'cool', 'dance', 'love', 'sleep', 'proud', 'neutral'];
const PROPS = ['santa', 'kavuk', 'crown', 'pilot', 'headphones', 'phone', 'solder', 'tea', 'orange', 'flag', 'none'];
const PHOTO_MOODS = ['ok', 'no', 'cool', 'think'];
const LANGS = ['tr', 'en'];
date_default_timezone_set('Europe/Istanbul');
@ini_set('display_errors', '0');
const IMG_BUDGET = 1500000000; // fotoğraf + önizleme görselleri için toplam disk bütçesi (1,5 GB)

// ---------- kurulum ayarları (config.php) ----------
function cfg($k = null) {
  static $c = null;
  if ($c === null) {
    $f = __DIR__ . '/config.php'; $c = is_file($f) ? (array)(include $f) : [];
    $c += ['brand_name' => '', 'brand_url' => '', 'brand_handle' => '', 'contact_email' => '', 'data_controller' => '', 'repo_url' => 'https://github.com/ismailcinoglu/bauble'];
  }
  return $k === null ? $c : (string)($c[$k] ?? '');
}
// sayfalara gömülen ayar (JSON, satır içi betik değil): marka adı, bağlantısı, etiket adı
function siteCfgJson() {
  return json_encode(['brand' => cfg('brand_name'), 'url' => cfg('brand_url'), 'handle' => cfg('brand_handle'), 'repo' => cfg('repo_url')], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
}
function brandUrl() { return cfg('brand_url') ?: cfg('repo_url'); }
function baseUrl() {
  $scheme = (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || !empty($_SERVER['HTTPS'])) ? 'https' : 'http';
  return $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/';
}
function basePath() { return rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/'; }

// ---------- hata kaydı: nyt-data/err.log (yönetim sayfasında görünür) ----------
function nytLog($msg) {
  static $n = 0; if (++$n > 20) return; // tek istekte taşmasın
  try { $f = dataDir() . '/err.log'; } catch (Throwable $e) { return; }
  if (@filesize($f) > 300000) @rename($f, $f . '.1');
  $where = ($_SERVER['REQUEST_METHOD'] ?? '') . ' ' . preg_replace('/[?#].*/', '', (string)($_SERVER['REQUEST_URI'] ?? '')) . ' a=' . preg_replace('/[^a-z_]/', '', (string)($_GET['a'] ?? ''));
  @file_put_contents($f, date('Y-m-d H:i:s') . ' | ' . $where . ' | ' . substr(preg_replace('/\s+/', ' ', (string)$msg), 0, 600) . "\n", FILE_APPEND | LOCK_EX);
}
set_error_handler(function ($no, $str, $file, $line) {
  if (!(error_reporting() & $no)) return false; // @ ile susturulanlar
  nytLog("PHP[$no] $str @ " . basename($file) . ":$line"); return false;
});
register_shutdown_function(function () {
  $e = error_get_last();
  if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) nytLog('FATAL ' . $e['message'] . ' @ ' . basename($e['file']) . ':' . $e['line']);
});

// ---------- ziyaret kaydı (anonim): nyt-data/v/YYYY-MM-DD.log, 60 gün saklanır ----------
// Satır: zaman, olay, sayfa, günlük ziyaretçi özeti (gün değişince çözülemez), ülke, şehir, cihaz, tarayıcı, kaynak, kısaltılmış IP, bot
// Cloudflare'in yayınladığı IP blokları (cloudflare.com/ips). CF-* başlıklarına yalnızca istek gerçekten
// Cloudflare'den geldiyse güvenilir; sunucuya doğrudan gelen biri bu başlıkları uydurup hız sınırını atlatamaz.
const CF_NETS = ['173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20',
  '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32'];
function ipInNet($ip, $net) {
  [$sub, $bits] = explode('/', $net); $a = @inet_pton($ip); $b = @inet_pton($sub);
  if ($a === false || $b === false || strlen($a) !== strlen($b)) return false;
  $bits = (int)$bits; $bytes = intdiv($bits, 8); $rem = $bits % 8;
  if (substr($a, 0, $bytes) !== substr($b, 0, $bytes)) return false;
  if ($rem === 0) return true;
  $mask = chr((0xFF << (8 - $rem)) & 0xFF);
  return (($a[$bytes] & $mask) === ($b[$bytes] & $mask));
}
function viaCloudflare() {
  static $v = null; if ($v !== null) return $v;
  $ra = (string)($_SERVER['REMOTE_ADDR'] ?? '');
  foreach (CF_NETS as $n) if (ipInNet($ra, $n)) return $v = true;
  return $v = false;
}
// Sunucu mod_remoteip ile REMOTE_ADDR'ı zaten gerçek ziyaretçiye çevirmişse o kullanılır; değilse CF başlığı (yalnızca CF'den geliyorsa)
function clientIp() { return (string)(viaCloudflare() && !empty($_SERVER['HTTP_CF_CONNECTING_IP']) ? $_SERVER['HTTP_CF_CONNECTING_IP'] : ($_SERVER['REMOTE_ADDR'] ?? '')); }
function cfHeader($k) { return viaCloudflare() || !empty($_SERVER['HTTP_CF_RAY']) && clientIp() === ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '') ? (string)($_SERVER[$k] ?? '') : ''; }
function maskIp($ip) {
  if (strpos($ip, ':') !== false) { $p = explode(':', $ip); return ($p[0] ?? '') . ':' . ($p[1] ?? '') . ':x:x'; }
  $p = explode('.', $ip); return count($p) === 4 ? "$p[0].$p[1].x.x" : '?';
}
// [cihaz, tarayıcı, bot adı ya da '']
function uaInfo($ua) {
  $u = strtolower((string)$ua);
  $bots = ['/^whatsapp\//' => 'WhatsApp önizleme', '/facebookexternalhit|facebot|meta-externalagent/' => 'Facebook/Instagram önizleme', '/telegrambot/' => 'Telegram önizleme',
    '/twitterbot/' => 'X önizleme', '/slackbot/' => 'Slack önizleme', '/discordbot/' => 'Discord önizleme', '/linkedinbot/' => 'LinkedIn önizleme', '/applebot/' => 'Apple önizleme',
    '/skypeuripreview|iframely|embedly|redditbot|pinterest/' => 'Diğer önizleme', '/googlebot|google-inspectiontool|adsbot/' => 'Google bot', '/bingbot|yandex|baidu|duckduck/' => 'Arama botu',
    '/bot\b|bot\/|crawl|spider|preview|curl|wget|python|httpclient|headless|go-http|java\/|axios|node-fetch/' => 'Diğer bot'];
  $bot = ''; foreach ($bots as $re => $n) if (preg_match($re, $u)) { $bot = $n; break; }
  if ($u === '') $bot = 'Diğer bot';
  $dev = preg_match('/iphone|ipod/', $u) ? 'iPhone' : (preg_match('/ipad/', $u) ? 'iPad' : (preg_match('/android/', $u) ? 'Android' : (preg_match('/macintosh|mac os x/', $u) ? 'Mac' : (preg_match('/windows/', $u) ? 'Windows' : (preg_match('/linux|cros/', $u) ? 'Linux' : 'Diğer')))));
  $br = preg_match('/instagram/', $u) ? 'Instagram içi' : (preg_match('/fban|fbav|fb_iab/', $u) ? 'Facebook içi' : (preg_match('/bytedancewebview|musical_ly|tiktok/', $u) ? 'TikTok içi' : (preg_match('/snapchat/', $u) ? 'Snapchat içi'
    : (preg_match('/edg\//', $u) ? 'Edge' : (preg_match('/samsungbrowser/', $u) ? 'Samsung' : (preg_match('/opr\/|opera/', $u) ? 'Opera' : (preg_match('/crios|chrome/', $u) ? 'Chrome' : (preg_match('/fxios|firefox/', $u) ? 'Firefox' : (preg_match('/safari/', $u) ? 'Safari' : 'Diğer')))))))));
  return [$dev, $br, $bot];
}
function srcOf($ref, $ua, $k) {
  $tags = ['wa' => 'WhatsApp', 'qr' => 'QR kod', 'ig' => 'Instagram hikâye'];
  if (isset($tags[$k])) return $tags[$k];
  $u = strtolower((string)$ua);
  if (strpos($u, 'instagram') !== false) return 'Instagram';
  if (preg_match('/fban|fbav/', $u)) return 'Facebook';
  if (preg_match('/bytedancewebview|musical_ly|tiktok/', $u)) return 'TikTok';
  if (strpos($u, 'snapchat') !== false) return 'Snapchat';
  $h = strtolower((string)parse_url((string)$ref, PHP_URL_HOST)); $h = preg_replace('/^www\./', '', $h);
  if ($h === '') return 'Doğrudan / mesaj';
  $map = ['instagram' => 'Instagram', 'facebook' => 'Facebook', 'fb.' => 'Facebook', 'whatsapp' => 'WhatsApp', 'google.' => 'Google', 't.co' => 'X', 'twitter' => 'X', 'x.com' => 'X',
    'tiktok' => 'TikTok', 'youtube' => 'YouTube', 'linkedin' => 'LinkedIn', 'chatgpt' => 'ChatGPT', 'openai' => 'ChatGPT', 'claude.ai' => 'Claude', 'bing.' => 'Bing', 'yandex' => 'Yandex', 'telegram' => 'Telegram', 't.me' => 'Telegram'];
  foreach ($map as $k2 => $n) if (strpos($h, $k2) !== false) return $n;
  if ($h === strtolower(preg_replace('/^www\./', '', (string)($_SERVER['HTTP_HOST'] ?? '')))) return strpos((string)$ref, basePath()) !== false ? 'Site içi' : $h;
  return substr($h, 0, 40);
}
function visitLog($ev, $page = '', $ref = null, $k = '') {
  try { $d = dataDir() . '/v'; } catch (Throwable $e) { return; }
  if (!is_dir($d)) @mkdir($d, 0755, true);
  $f = "$d/" . date('Y-m-d') . '.log';
  if (@filesize($f) > 12000000) return; // günlük üst sınır (disk dolmasın)
  $ip = clientIp(); $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
  [$dev, $br, $bot] = uaInfo($ua);
  $clean = fn($x) => str_replace(["\t", "\n", "\r"], ' ', substr((string)$x, 0, 60));
  $city = cfHeader('HTTP_CF_IPCITY');
  $row = [time(), $ev, $page, substr(hash('sha256', $ip . '|' . $ua . '|' . date('Y-m-d') . '|' . secret()), 0, 12), strtoupper(substr(cfHeader('HTTP_CF_IPCOUNTRY'), 0, 2)),
    $clean($city), $dev, $br, $clean(srcOf($ref ?? ($_SERVER['HTTP_REFERER'] ?? ''), $ua, $k)), maskIp($ip), $bot];
  @file_put_contents($f, implode("\t", array_map($clean, $row)) . "\n", FILE_APPEND | LOCK_EX);
}

// ---------- istatistik: kişisel veri yok, yalnızca günlük sayaçlar ----------
// c=web'den ağaç, m=AI(MCP)'den ağaç, p=oyuna başlama, f=yeni oyuncu bitirdi, r=tekrar oynama,
// s=oyuncu hikâyesi, so=sahip davet hikâyesi, sb=sahip "kim nerede" hikâyesi, w=WhatsApp,
// h=marka bağlantısı tıklaması, k=ağaçtan "kendi ağacını yap" tıklaması, cp=link kopyalama, en=İngilizce ağaç
const STAT_KEYS = ['c', 'm', 'p', 'f', 'r', 's', 'so', 'sb', 'w', 'h', 'k', 'cp', 'en'];
function nytStat($k, $n = 1) {
  if (!in_array($k, STAT_KEYS, true)) return;
  if ($k !== 'en') visitLog($k);
  $day = date('Y-m-d');
  // update() hata verirse isteği bitirir; sayaç asla oyunu bozmasın diye ayrı ve sessiz yazılır
  try { $f = dataDir() . '/stats.json'; } catch (Throwable $e) { return; }
  $h = @fopen($f, 'c+'); if (!$h) return;
  if (@flock($h, LOCK_EX)) {
    $d = json_decode((string)stream_get_contents($h), true); if (!is_array($d)) $d = [];
    $d[$day][$k] = ($d[$day][$k] ?? 0) + $n;
    if (count($d) > 400) { ksort($d); $d = array_slice($d, -400, null, true); }
    ftruncate($h, 0); rewind($h); fwrite($h, json_encode($d)); fflush($h); flock($h, LOCK_UN);
  }
  fclose($h);
}

// Veri web kökünün DIŞINDA durur (varsayılan: uygulama klasörünün iki üstünde nyt-data); NYT_DATA ortam değişkeniyle değiştirilebilir.
function dataDir() {
  static $d = null; if ($d) return $d;
  $cands = [getenv('NYT_DATA') ?: '', dirname(__DIR__, 2) . '/nyt-data', __DIR__ . '/data'];
  foreach ($cands as $c) {
    if ($c === '') continue;
    if (!is_dir($c)) @mkdir($c, 0755, true);
    if (is_dir($c) && is_writable($c)) { $d = $c; break; }
  }
  if (!$d) { out(['ok' => false, 'err' => 'Sunucu depolama hatası'], 500); }
  foreach (['t', 'e', 'img'] as $s) if (!is_dir("$d/$s")) @mkdir("$d/$s", 0755, true);
  if (!file_exists("$d/.htaccess")) @file_put_contents("$d/.htaccess", "Require all denied\n");
  return $d;
}
// yönetim anahtarı kodda değil, veri klasöründe üretilir (nyt-data/admin.key)
function adminKey() {
  $f = dataDir() . '/admin.key';
  if (!is_file($f)) { @file_put_contents($f, bin2hex(random_bytes(12)), LOCK_EX); @chmod($f, 0600); }
  return trim((string)@file_get_contents($f));
}
function isAdmin($in) { $k = adminKey(); return strlen($k) >= 16 && hash_equals($k, (string)($in['key'] ?? '')); }
function secret() {
  $f = dataDir() . '/secret.php';
  if (!file_exists($f)) { @file_put_contents($f, "<?php return '" . bin2hex(random_bytes(24)) . "';\n", LOCK_EX); @chmod($f, 0600); }
  return (string)(include $f);
}

class NytError extends RuntimeException {}
// hata mesajları Türkçe yazılır; istek dili 'en' ise ($GLOBALS['NYT_LANG']) İngilizcesi döner
const ERR_EN = [
  'Sunucu depolama hatası' => 'Server storage error', 'yazılamadı' => 'Could not write', 'geçersiz' => 'Invalid request', 'geçersiz soru' => 'Invalid question', 'geçersiz cevap' => 'Invalid answer',
  'İsmini yaz (en az 2 harf) 🙂' => 'Write your name (at least 2 letters) 🙂', 'Ağaç bulunamadı' => 'Tree not found', 'yok' => 'Not found',
  'Oyun oturumu geçersiz, baştan oyna 🙂' => 'This game session is invalid, play again 🙂', 'Bu kadar hızlı olamaz 😏' => 'That\'s too fast to be real 😏',
  'Oturum süresi doldu, baştan oyna 🙂' => 'Your session expired, play again 🙂', 'Çok hızlısın, biraz bekle 🙂' => 'Slow down a little 🙂', 'Ağaç doldu 🎄' => 'This tree is full 🎄',
  'Bugünlük bu kadar ağaç yeter 🙂 Biraz sonra tekrar dene.' => 'That\'s enough trees for now 🙂 Try again a bit later.', 'Şu an yeni ağaç açılamıyor 🎄' => 'We can\'t open new trees right now 🎄',
  'Düzenleme linki geçersiz' => 'Invalid edit link', 'Biraz yavaş 🙂' => 'Easy there 🙂', 'yetki' => 'Not allowed', 'yavaş' => 'Slow down', 'bilinmeyen' => 'Unknown request', 'İşlem yapılamadı' => 'Something went wrong'
];
function errText($m) {
  $m = (string)$m;
  if (($GLOBALS['NYT_LANG'] ?? 'tr') !== 'en') return $m;
  if (isset(ERR_EN[$m])) return ERR_EN[$m];
  if (preg_match('/^Soru sayısı (\d+)-(\d+) arası olmalı$/u', $m, $x)) return "You need between $x[1] and $x[2] questions";
  if (preg_match('/^(\d+)\. soruda boş alan var$/u', $m, $x)) return "Question $x[1] has an empty field";
  if (preg_match('/^(\d+)\. sorunun doğru cevabını seç ✅$/u', $m, $x)) return "Pick the right answer for question $x[1] ✅";
  return $m;
}
function out($d, $code = 200) {
  if (isset($d['err']) && is_string($d['err'])) $d['err'] = errText($d['err']);
  // MCP içinden çağrılınca JSON yazıp çıkmak yerine hata fırlat (mcp.php yakalar)
  if (defined('NYT_MCP') || defined('NYT_THROW')) throw new NytError((string)($d['err'] ?? errText('İşlem yapılamadı')), $code);
  http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function readJson($f, $def) { if (!is_file($f)) return $def; $j = json_decode((string)@file_get_contents($f), true); return is_array($j) ? $j : $def; }
function writeJson($f, $d) { $tmp = $f . '.' . bin2hex(random_bytes(3)) . '.tmp'; file_put_contents($tmp, json_encode($d, JSON_UNESCAPED_UNICODE), LOCK_EX); rename($tmp, $f); }
function update($f, $def, callable $fn) {
  $h = fopen($f, 'c+'); if (!$h) out(['ok' => false, 'err' => 'yazılamadı'], 500);
  flock($h, LOCK_EX);
  $d = json_decode(stream_get_contents($h), true); if (!is_array($d)) $d = $def;
  $res = $fn($d);
  ftruncate($h, 0); rewind($h); fwrite($h, json_encode($d, JSON_UNESCAPED_UNICODE)); fflush($h);
  flock($h, LOCK_UN); fclose($h);
  return $res;
}
// hız sınırı için kimlik: IPv6'da tüm /64 bloğu tek kişi sayılır (adres döndürerek sınır aşılamasın)
function rlIp() { $ip = clientIp(); if (strpos($ip, ':') !== false && ($b = @inet_pton($ip)) !== false && strlen($b) === 16) return inet_ntop(substr($b, 0, 8) . str_repeat("\0", 8)) . '/64'; return $ip; }
function ipHash() { return substr(hash('sha256', rlIp() . '|' . secret()), 0, 24); }
function validSlug($t) { return is_string($t) && preg_match(SLUG_RE, $t); }
function treeFile($t) { return dataDir() . "/t/$t.json"; }
function entryFile($t) { return dataDir() . "/e/$t.json"; }
function loadTree($t) {
  if (!validSlug($t)) return null;
  gc();
  $tree = readJson(treeFile($t), null);
  if ($tree && isExpired($tree)) { deleteTree($t, $tree); return null; }
  return $tree;
}
// ---------- saklama: son hareketten TTL_HOURS sonra sil ----------
// hareket = oluşturma, sahibin düzenlemesi, birinin oyuna başlaması ya da cevap göndermesi
function lastActivity($tree) { $e = readJson(entryFile($tree['id']), []); return max((int)($tree['ct'] ?? 0), (int)($tree['ut'] ?? 0), (int)($e['la'] ?? 0)); }
function expiresAt($tree) { return lastActivity($tree) + TTL_HOURS * 3600; }
function isExpired($tree) { return time() >= expiresAt($tree); }
function touchTree($t) { update(entryFile($t), ['e' => []], function (&$d) { $d['la'] = time(); }); }
function deleteTree($t, $tree) { dropPhotos([], $tree); @unlink(ogFile($t)); @unlink(treeFile($t)); @unlink(entryFile($t)); }
function ogFile($t) { return dataDir() . "/img/{$t}_og.jpg"; }
function ogVersion($t) { $f = ogFile($t); return is_file($f) ? filemtime($f) : 0; }
// toplu temizlik: cron gerektirmez, istekler sırasında en fazla 10 dakikada bir çalışır
function gc() {
  static $ran = false; if ($ran) return; $ran = true;
  $d = dataDir(); $mark = "$d/gc.txt";
  if (is_file($mark) && time() - filemtime($mark) < 600) return;
  @touch($mark);
  foreach (glob("$d/t/*.json") as $f) { $tr = readJson($f, null); if ($tr && !empty($tr['id']) && isExpired($tr)) deleteTree($tr['id'], $tr); }
  foreach (glob("$d/e/*.json") as $f) if (!is_file("$d/t/" . basename($f))) @unlink($f);
  foreach (glob("$d/img/*") as $f) if (!is_file(treeFile(substr(basename($f), 0, 7))) && time() - filemtime($f) > 3600) @unlink($f);
  foreach (glob("$d/v/*.log") ?: [] as $f) if (time() - filemtime($f) > 60 * 86400) @unlink($f);
  foreach (glob("$d/rl/*") ?: [] as $f) if (time() - filemtime($f) > 86400) @unlink($f);
  foreach (array_merge(glob("$d/t/*.tmp") ?: [], glob("$d/*.tmp") ?: []) as $f) if (time() - filemtime($f) > 600) @unlink($f);
  @unlink("$d/rl.json"); // eski tek dosyalı hız sınırı
}
// yönetim: son $days günün ziyaret kayıtlarını özetle
function visitReport($days) {
  $days = max(1, min(60, (int)$days)); $d = dataDir() . '/v';
  $R = ['pv' => 0, 'uniq' => 0, 'bots' => [], 'funnel' => [], 'cc' => [], 'city' => [], 'dev' => [], 'br' => [], 'src' => [], 'hour' => array_fill(0, 24, 0), 'pages' => [], 'ips' => [], 'recent' => []];
  $seen = []; $fun = ['home' => [], 'tree' => [], 'p' => [], 'f' => [], 'c' => []]; $ipSeen = [];
  $inc = function (&$a, $k, $n = 1) { if ($k === '' || $k === null) $k = '?'; $a[$k] = ($a[$k] ?? 0) + $n; };
  for ($i = $days - 1; $i >= 0; $i--) {
    $f = "$d/" . date('Y-m-d', time() - $i * 86400) . '.log'; if (!is_file($f)) continue;
    $h = @fopen($f, 'r'); if (!$h) continue;
    while (($line = fgets($h)) !== false) {
      $x = explode("\t", rtrim($line, "\n")); if (count($x) < 11) continue;
      [$ts, $ev, $pg, $vh, $cc, $city, $dev, $br, $src, $mip, $bot] = $x;
      $day = date('Y-m-d', (int)$ts); $key = $day . $vh;
      if ($ev === 'pv') {
        if ($bot !== '') { $inc($R['bots'], $bot); continue; }
        $R['pv']++; $R['hour'][(int)date('G', (int)$ts)]++; $inc($R['pages'], $pg);
        if (isset($fun[$pg])) $fun[$pg][$key] = 1;
        if (!isset($seen[$key])) { $seen[$key] = 1; $R['uniq']++; $inc($R['cc'], $cc); if ($city !== '') $inc($R['city'], ($cc ? "$cc · " : '') . $city); $inc($R['dev'], $dev); $inc($R['br'], $br); $inc($R['src'], $src); }
        $R['recent'][] = [(int)$ts, $pg, $cc, $city, $dev, $br, $src, $mip];
        if (count($R['recent']) > 60) array_shift($R['recent']);
      } elseif (isset($fun[$ev])) $fun[$ev][$key] = 1;
      if ($bot === '' || $ev !== 'pv') {
        $ip = &$R['ips'][$mip]; if (!$ip) $ip = ['n' => 0, 'c' => 0, 'f' => 0, 'cc' => $cc, 'v' => 0];
        $ip['n']++; if ($ev === 'c' || $ev === 'm') $ip['c']++; if ($ev === 'f') $ip['f']++;
        if (!isset($ipSeen[$mip][$key])) { $ipSeen[$mip][$key] = 1; $ip['v']++; }
        unset($ip);
      }
    }
    fclose($h);
  }
  foreach ($fun as $k => $set) $R['funnel'][$k] = count($set);
  foreach (['bots', 'cc', 'city', 'dev', 'br', 'src', 'pages'] as $k) { arsort($R[$k]); $R[$k] = array_slice($R[$k], 0, 30, true); }
  uasort($R['ips'], fn($a, $b) => $b['n'] <=> $a['n']); $R['ips'] = array_slice($R['ips'], 0, 25, true);
  $R['recent'] = array_reverse($R['recent']); $R['days'] = $days; $R['city_on'] = isset($_SERVER['HTTP_CF_IPCITY']);
  return $R;
}

// kısa, temiz metin
function txt($v, $max) {
  $s = trim(strip_tags((string)$v));
  $s = preg_replace('/[\x00-\x1F\x7F]/u', '', $s);
  $s = preg_replace('/\s+/u', ' ', $s);
  return mb_substr($s, 0, $max);
}
function ytId($v) { $v = (string)$v; return preg_match('/^[A-Za-z0-9_-]{11}$/', $v) ? $v : ''; }
function num($v, $min, $max, $def) { if (!is_numeric($v)) return $def; return max($min, min($max, round((float)$v * 2) / 2)); }

// Türkçe ek: Ayşe'nin, Mert'in, Burak'ın … İngilizcede ('en'): 'in' → Burak's / James', diğerleri düz isim
function trSuffix($name, $type, $lang = 'tr') {
  if ($lang === 'en') return $type === 'in' ? $name . (preg_match('/s$/i', $name) ? "'" : "'s") : $name;
  $low = mb_strtolower(str_replace(['I', 'İ'], ['ı', 'i'], $name));
  preg_match_all('/[aeıioöuü]/u', $low, $m); $v = end($m[0]) ?: 'e';
  $last = mb_substr($low, -1); $vowelEnd = in_array($last, ['a', 'e', 'ı', 'i', 'o', 'ö', 'u', 'ü'], true);
  $hard = in_array($last, ['f', 's', 't', 'k', 'ç', 'ş', 'h', 'p'], true);
  $four = ['a' => 'ı', 'ı' => 'ı', 'e' => 'i', 'i' => 'i', 'o' => 'u', 'u' => 'u', 'ö' => 'ü', 'ü' => 'ü'][$v];
  $two = in_array($v, ['a', 'ı', 'o', 'u'], true) ? 'a' : 'e';
  switch ($type) {
    case 'in': return $name . "'" . ($vowelEnd ? 'n' : '') . $four . 'n';
    case 'i': return $name . "'" . ($vowelEnd ? 'y' : '') . $four;
    case 'e': return $name . "'" . ($vowelEnd ? 'y' : '') . $two;
    case 'de': return $name . "'" . ($hard ? 't' : 'd') . $two;
    case 'den': return $name . "'" . ($hard ? 't' : 'd') . $two . 'n';
  }
  return $name;
}

// Ağaç verisini doğrula ve temizle. $old: düzenlemede eski kayıt (mevcut fotoğraflar için)
function cleanTree($in, $slug, $old = null) {
  if (!is_array($in)) out(['ok' => false, 'err' => 'geçersiz'], 400);
  // dil: tr (varsayılan) ya da en; gelmezse düzenlemede eski değer korunur
  $lang = in_array($in['lang'] ?? null, LANGS, true) ? $in['lang'] : (in_array($old['lang'] ?? null, LANGS, true) ? $old['lang'] : 'tr');
  $GLOBALS['NYT_LANG'] = $lang;
  $n = txt($in['n'] ?? '', 20);
  if (mb_strlen($n) < 2) out(['ok' => false, 'err' => 'İsmini yaz (en az 2 harf) 🙂'], 400);
  $look = [];
  foreach ((array)($in['look'] ?? []) as $k => $v) { if (preg_match('/^[a-zA-Z]{1,12}$/', (string)$k) && is_string($v) && preg_match('/^[a-z0-9]{1,12}$/', $v)) $look[$k] = $v; if (count($look) >= 12) break; }

  $customSong = $lang === 'en' ? 'Custom song' : 'Özel şarkı';
  $th = (array)($in['th'] ?? []);
  if (!empty($th['yt']) && ytId($th['yt'])) $theme = ['yt' => ytId($th['yt']), 's' => num($th['s'] ?? 0, 0, 36000, 0), 't' => txt($th['t'] ?? $customSong, 40) ?: $customSong];
  else $theme = ['k' => preg_match('/^[a-z0-9]{1,20}$/', (string)($th['k'] ?? '')) ? $th['k'] : 'mariah'];

  $qsIn = $in['qs'] ?? null;
  if (!is_array($qsIn) || count($qsIn) < MIN_Q || count($qsIn) > MAX_Q) out(['ok' => false, 'err' => 'Soru sayısı ' . MIN_Q . '-' . MAX_Q . ' arası olmalı'], 400);
  $qs = []; $ids = [];
  foreach (array_values($qsIn) as $i => $q) {
    if (!is_array($q)) out(['ok' => false, 'err' => 'geçersiz soru'], 400);
    $id = preg_match('/^[a-z0-9]{1,8}$/', (string)($q['id'] ?? '')) ? $q['id'] : 'q' . $i;
    if (isset($ids[$id])) $id = 'q' . $i . 'x';
    $ids[$id] = 1;
    $text = txt($q['q'] ?? '', 140);
    $o = array_map(fn($x) => txt($x, 60), array_slice(array_values((array)($q['o'] ?? [])), 0, 4));
    if ($text === '' || count($o) !== 4 || in_array('', $o, true)) out(['ok' => false, 'err' => ($i + 1) . '. soruda boş alan var'], 400);
    $a = $q['a'] ?? null;
    if (!is_int($a) && !(is_string($a) && ctype_digit($a))) out(['ok' => false, 'err' => ($i + 1) . '. sorunun doğru cevabını seç ✅'], 400);
    $a = (int)$a; if ($a < 0 || $a > 3) out(['ok' => false, 'err' => 'geçersiz cevap'], 400);
    $r = [];
    foreach (['ok', 'no'] as $side) {
      $x = (array)($q[$side] ?? []);
      $row = [];
      if (!empty($x['yt']) && ytId($x['yt'])) $row += ['yt' => ytId($x['yt']), 's' => num($x['s'] ?? 0, 0, 36000, 0), 'd' => num($x['d'] ?? 8, 2, 20, 8)];
      elseif (preg_match('/^[a-z0-9]{1,20}$/', (string)($x['cue'] ?? ''))) $row['cue'] = $x['cue'];
      if (in_array($x['m'] ?? '', MOODS, true)) $row['m'] = $x['m'];
      if (in_array($x['p'] ?? '', PROPS, true)) $row['p'] = $x['p'];
      $say = txt($x['say'] ?? '', 120); if ($say !== '') $row['say'] = $say;
      $r[$side] = $row;
    }
    $qs[] = ['id' => $id, 'c' => preg_match('/^[a-z]{1,12}$/', (string)($q['c'] ?? '')) ? $q['c'] : 'genel', 'q' => $text, 'o' => $o, 'a' => $a, 'ok' => $r['ok'], 'no' => $r['no']];
  }

  // fotoğraflar: en fazla 4; yeni olanlar data URL, eskiler dosya adıyla gelir
  $oldFiles = []; foreach (($old['ph'] ?? []) as $p) $oldFiles[$p['f']] = true;
  $ph = []; $used = [];
  foreach (array_slice((array)($in['ph'] ?? []), 0, 4) as $p) {
    if (!is_array($p) || !in_array($p['m'] ?? '', PHOTO_MOODS, true) || isset($used[$p['m']])) continue;
    if (!empty($p['f']) && isset($oldFiles[$p['f']])) { $ph[] = ['m' => $p['m'], 'f' => $p['f']]; $used[$p['m']] = 1; continue; }
    if (!empty($p['d'])) { $f = savePhoto((string)$p['d'], $slug); if ($f) { $ph[] = ['m' => $p['m'], 'f' => $f]; $used[$p['m']] = 1; } }
  }
  return ['n' => $n, 'look' => $look, 'th' => $theme, 'qs' => $qs, 'ph' => $ph, 'lang' => $lang];
}

// fotoğrafı GD ile yeniden kodla (içindeki her şey atılır), en fazla 400 px
function savePhoto($dataUrl, $slug) {
  if (!preg_match('#^data:image/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$#', $dataUrl, $m)) return null;
  if (strlen($m[2]) > 900000) return null;
  $bin = base64_decode($m[2], true); if ($bin === false || !function_exists('imagecreatefromstring')) return null;
  $info = @getimagesizefromstring($bin);
  // istemci 360 px kare gönderir: büyük boyut ya da beklenmeyen tür = sıkıştırma bombası riski, reddet
  if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || $info[0] < 32 || $info[1] < 32 || $info[0] > 1024 || $info[1] > 1024) return null;
  if (!imgBudgetOk()) return null;
  $src = @imagecreatefromstring($bin); if (!$src) return null;
  $w = imagesx($src); $h = imagesy($src); $s = min(1, 400 / max($w, $h));
  $nw = max(1, (int)round($w * $s)); $nh = max(1, (int)round($h * $s));
  $dst = imagecreatetruecolor($nw, $nh);
  imagealphablending($dst, false); imagesavealpha($dst, true);
  imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
  imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
  $webp = function_exists('imagewebp');
  $name = $slug . '_' . bin2hex(random_bytes(4)) . ($webp ? '.webp' : '.png');
  $path = dataDir() . '/img/' . $name;
  $ok = $webp ? imagewebp($dst, $path, 82) : imagepng($dst, $path, 7);
  clearstatcache(); if ($ok && filesize($path) > 160000) { @unlink($path); $ok = false; } // gürültü dolu dev görsel
  imagedestroy($src); imagedestroy($dst);
  return $ok ? $name : null;
}
// 1200×630 önizleme görseli: yalnızca JPEG/PNG/WebP kabul, GD ile yeniden kodlanır (içine gizli veri kalmaz)
function saveOg($dataUrl, $slug) {
  if (!preg_match('#^data:image/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$#', $dataUrl, $m)) return 0;
  if (strlen($m[2]) > 1400000 || !function_exists('imagecreatefromstring')) return 0;
  $bin = base64_decode($m[2], true); if ($bin === false) return 0;
  $info = @getimagesizefromstring($bin); if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || $info[0] !== 1200 || $info[1] !== 630) return 0;
  if (!imgBudgetOk()) return 0;
  $src = @imagecreatefromstring($bin); if (!$src) return 0;
  $dst = imagecreatetruecolor(1200, 630); imagecopy($dst, $src, 0, 0, 0, 0, 1200, 630);
  $ok = imagejpeg($dst, ogFile($slug), 84);
  clearstatcache(); if ($ok && filesize(ogFile($slug)) > 260000) { $ok = imagejpeg($dst, ogFile($slug), 62); clearstatcache(); if (filesize(ogFile($slug)) > 300000) { @unlink(ogFile($slug)); $ok = false; } }
  imagedestroy($src); imagedestroy($dst);
  clearstatcache(); return $ok ? ogVersion($slug) : 0;
}
function dropPhotos($keep, $old) {
  $k = []; foreach ($keep as $p) $k[$p['f']] = 1;
  foreach (($old['ph'] ?? []) as $p) if (!isset($k[$p['f']]) && preg_match('/^[a-z0-9]{7}_[a-f0-9]{8}\.(webp|png)$/', $p['f'])) @unlink(dataDir() . '/img/' . $p['f']);
}
// istemciye giden (gizli alanlar hariç) ağaç
function publicTree($t) { return ['id' => $t['id'], 'n' => $t['n'], 'look' => $t['look'], 'th' => $t['th'], 'qs' => $t['qs'], 'ph' => $t['ph'], 'ut' => $t['ut'] ?? 0, 'exp' => expiresAt($t), 'ttl' => TTL_HOURS, 'og' => ogVersion($t['id']), 'lang' => $t['lang'] ?? 'tr']; }
function publicEntries($d) {
  $e = array_map(fn($x) => ['id' => $x['id'], 'n' => $x['n'], 's' => $x['s'], 't' => $x['t'], 'o' => $x['o'] ?? ''], $d['e'] ?? []);
  usort($e, fn($a, $b) => $b['s'] <=> $a['s'] ?: $a['t'] <=> $b['t']);
  return $e;
}
// basit hız sınırı: $key başına pencere içinde en fazla $max
// her anahtar kendi küçük dosyasında (tek büyük dosya büyüyüp her isteği yavaşlatmasın); gc() eskileri siler
function rateLimit($key, $max, $win) {
  $now = time(); $dir = dataDir() . '/rl'; if (!is_dir($dir)) @mkdir($dir, 0755, true);
  $f = $dir . '/' . substr(hash('sha256', $key), 0, 32);
  $h = @fopen($f, 'c+'); if (!$h) return true;
  flock($h, LOCK_EX);
  $list = json_decode((string)stream_get_contents($h), true); if (!is_array($list)) $list = [];
  $list = array_values(array_filter($list, fn($t) => is_int($t) && $now - $t < $win));
  $ok = count($list) < $max; if ($ok) $list[] = $now;
  if (count($list) > 2000) $list = array_slice($list, -2000);
  ftruncate($h, 0); rewind($h); fwrite($h, json_encode($list)); fflush($h); flock($h, LOCK_UN); fclose($h);
  return $ok;
}
// görsel diski bütçesi: dolmuşsa yeni fotoğraf/önizleme kabul edilmez (oyun çalışmaya devam eder)
function imgBudgetOk() {
  static $ok = null; if ($ok !== null) return $ok;
  $mark = dataDir() . '/imgsize.txt';
  if (is_file($mark) && time() - filemtime($mark) < 300) $sum = (int)file_get_contents($mark);
  else { $sum = 0; foreach (glob(dataDir() . '/img/*') ?: [] as $x) $sum += (int)@filesize($x); @file_put_contents($mark, (string)$sum); }
  return $ok = $sum < IMG_BUDGET;
}
function ownerOk($t, $k) { return $t && is_string($k) && strlen($k) === 32 && hash_equals($t['kh'], hash('sha256', $k . secret())); }
