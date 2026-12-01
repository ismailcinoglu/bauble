<?php
// Yılbaşı Ağacı — MCP sunucusu (Streamable HTTP, durumsuz, JSON yanıt)
// Adres: <kurulum adresi>/mcp  — ChatGPT (geliştirici modu) ve Claude (özel bağlayıcı) için
define('NYT', 1);
define('NYT_MCP', 1);
require __DIR__ . '/inc.php';
// eski PHP sürümleri için
if (!function_exists('array_is_list')) { function array_is_list(array $a) { return $a === [] || array_keys($a) === range(0, count($a) - 1); } }
if (!function_exists('str_starts_with')) { function str_starts_with($h, $n) { return strncmp($h, $n, strlen($n)) === 0; } }
if (!function_exists('str_contains')) { function str_contains($h, $n) { return $n === '' || strpos($h, $n) !== false; } }

const MCP_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER_INFO = ['name' => 'bauble', 'title' => 'Bauble · Yılbaşı Ağacı', 'version' => '1.0.0'];

header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') { http_response_code(204); exit; }
if ($method !== 'POST') {
  // sunucudan istemciye akış (SSE) sunmuyoruz
  http_response_code(405); header('Allow: POST'); header('Content-Type: application/json');
  echo json_encode(['jsonrpc' => '2.0', 'error' => ['code' => -32000, 'message' => 'Bu MCP sunucusu yalnızca POST kabul eder.'], 'id' => null]); exit;
}
$raw = file_get_contents('php://input', false, null, 0, 2000000);
$msg = json_decode((string)$raw, true);
header('Content-Type: application/json; charset=utf-8');
if (!is_array($msg)) { http_response_code(400); echo json_encode(['jsonrpc' => '2.0', 'error' => ['code' => -32700, 'message' => 'Parse error'], 'id' => null]); exit; }

@set_time_limit(25);
$batch = array_is_list($msg);
// toplu çağrı sınırı: tek istekte en fazla 5 işlem (kötüye kullanım ve uzun süren istekler için)
if ($batch && count($msg) > 5) { http_response_code(400); echo json_encode(['jsonrpc' => '2.0', 'id' => null, 'error' => ['code' => -32600, 'message' => 'En fazla 5 toplu çağrı']]); exit; }
$msgs = $batch ? $msg : [$msg];
$out = [];
foreach ($msgs as $m) { $r = handle($m); if ($r !== null) $out[] = $r; }
if (!$out) { http_response_code(202); exit; }   // yalnızca bildirim/yanıt geldi
echo json_encode($batch ? $out : $out[0], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
exit;

// ---------------------------------------------------------------------------
function rpcErr($id, $code, $text) { return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $text]]; }
function handle($m) {
  if (!is_array($m) || ($m['jsonrpc'] ?? '') !== '2.0') return rpcErr($m['id'] ?? null, -32600, 'Invalid Request');
  $id = $m['id'] ?? null; $isNote = !array_key_exists('id', $m);
  $method = (string)($m['method'] ?? '');
  if ($method === '') return null; // istemciden gelen bir yanıt; yok say
  $p = is_array($m['params'] ?? null) ? $m['params'] : [];
  switch ($method) {
    case 'initialize':
      $v = in_array($p['protocolVersion'] ?? '', MCP_VERSIONS, true) ? $p['protocolVersion'] : MCP_VERSIONS[0];
      return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['protocolVersion' => $v, 'capabilities' => ['tools' => ['listChanged' => false]], 'serverInfo' => SERVER_INFO, 'instructions' => instructions()]];
    case 'ping': return $isNote ? null : ['jsonrpc' => '2.0', 'id' => $id, 'result' => new stdClass()];
    case 'tools/list': return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => tools()]];
    case 'tools/call':
      $name = (string)($p['name'] ?? ''); $args = is_array($p['arguments'] ?? null) ? $p['arguments'] : [];
      try { $res = callTool($name, $args); }
      catch (NytError $e) { $res = toolError($e->getMessage()); }
      catch (Throwable $e) { error_log('nyt mcp: ' . $e->getMessage()); $res = toolError('Sunucuda beklenmedik bir hata oldu, biraz sonra tekrar dene.'); }
      if ($res === null) return rpcErr($id, -32602, "Unknown tool: $name");
      return ['jsonrpc' => '2.0', 'id' => $id, 'result' => $res];
    default:
      if ($isNote || str_starts_with($method, 'notifications/')) return null;
      return rpcErr($id, -32601, "Method not found: $method");
  }
}
function toolOk($text, $data) { return ['content' => [['type' => 'text', 'text' => $text]], 'structuredContent' => $data, 'isError' => false]; }
function toolError($text) { return ['content' => [['type' => 'text', 'text' => 'HATA: ' . $text]], 'isError' => true]; }
function catalog() { static $c = null; return $c ??= json_decode((string)file_get_contents(__DIR__ . '/catalog.json'), true); }

function instructions() {
  return <<<TXT
Bauble, açık kaynaklı "Beni ne kadar tanıyorsun?" yılbaşı ağacı testi uygulamasıdır. Kullanıcı kendisi hakkında 6-15 soruluk bir test kurar; arkadaşları oynar, her doğru cevap arkadaşın süs topunu kullanıcının ağacında bir dal yukarı taşır. Her cevapta komik bir YouTube ses kesiti çalar.

Kullanıcıyla kendi dilinde (genelde Türkçe) samimi ve kısa konuş. Test dili: varsayılan Türkçe; kullanıcı İngilizce bir test istiyorsa ya da İngilizce konuşuyorsa create_tree'de language:'en' ver ve soruları, şıkları, tepki mesajlarını İngilizce yaz (get_catalog language:'en' İngilizce şablonları getirir; {isim:in} İngilizcede Burak's gibi iyelik olur). Önerilen akış:
1. get_catalog'u çağır (ses kütüphanesi, tema şarkıları, karakter seçenekleri, hazır soru şablonları).
2. Kullanıcının adını sor. İstersen karikatürü için ten, saç, sakal, gözlük, kıyafet tercihlerini sor (zorunlu değil).
3. Soruları birlikte hazırla: hazır şablonlardan seç ya da kullanıcının hayatına göre komik, sevimli, kimseyi kırmayan yeni sorular yaz. Her soruda tam 4 şık olsun.
4. ÇOK ÖNEMLİ: Kullanıcı hakkında gerçeği sen bilemezsin. Her sorunun doğru şıkkını kullanıcıya sor ve onaylat; asla tahmin edip yazma.
5. Müzik: kütüphaneden anahtar seçebilir ya da kullanıcının istediği şarkıyı web'de arayıp YouTube linkini bulabilirsin. Nakaratın / en komik anın başladığı saniyeyi bilgine ya da zaman damgalı kaynaklara göre belirle, sonra check_youtube ile videonun gömülebilir olduğunu doğrula. Sesi dinleyemediğini dürüstçe söyle; check_youtube'un verdiği önizleme linkini kullanıcıya ver ki o saniyeyi kendisi dinleyip onaylasın.
6. create_tree ile ağacı oluştur. Ağaçlar son oynayandan 72 saat sonra kendiliğinden silinir; bunu kullanıcıya söyle. Kullanıcıya iki linki ver: paylaşım linki (arkadaşlara gönderilir) ve gizli düzenleme linki (kimseyle paylaşılmamalı; kaybolursa ağaç düzenlenemez). Fotoğraf eklemek isterse düzenleme linkinden siteye girip ekleyebileceğini söyle.
7. Sonradan değişiklik için kullanıcıdan düzenleme linkini iste; get_tree ile mevcut hâli oku, update_tree ile kaydet.
Sorularda ve tepki mesajlarında ismi elle eklemek yerine {isim}, {isim:in} (Ayşe'nin), {isim:i} (Ayşe'yi), {isim:e} (Ayşe'ye), {isim:de}, {isim:den} yer tutucularını kullanabilirsin; tepki mesajlarında {dogru} doğru şıkkın metnidir. Siyaset, din, cinsellik ve kırıcı içerik yazma.
TXT;
}

// ---------------------------------------------------------------------------
function soundSchema($desc) {
  return ['type' => 'object', 'description' => $desc, 'properties' => [
    'library_key' => ['type' => 'string', 'description' => 'Ses kütüphanesindeki anahtar (get_catalog → sounds). youtube_url verilirse yok sayılır.'],
    'youtube_url' => ['type' => 'string', 'description' => 'Kendi YouTube kesiti: video linki ya da 11 karakterlik video id.'],
    'start' => ['type' => ['number', 'string'], 'description' => 'Başlangıç saniyesi ya da "1:25" biçimi.'],
    'duration' => ['type' => 'number', 'description' => 'Kaç saniye çalsın (2-20, varsayılan 8).'],
  ], 'additionalProperties' => false];
}
function treeProps() {
  return [
    'owner_name' => ['type' => 'string', 'description' => 'Ağaç sahibinin adı (2-20 karakter). Tüm sorularda bu isim geçer.'],
    'language' => ['type' => 'string', 'enum' => LANGS, 'description' => "Testin dili: 'tr' (varsayılan) ya da 'en'. 'en' İngilizce bir test kurar: oyun sayfası, tepkiler ve sonuç metinleri İngilizce olur; sorular da İngilizce yazılmalı."],
    'character' => ['type' => 'object', 'description' => 'Karikatür görünümü. Alanlar ve geçerli id\'ler get_catalog → character içinde. Verilmeyen alan varsayılan kalır.',
      'properties' => array_map(fn($opts) => ['type' => 'string', 'enum' => array_column($opts, 'id')], catalog()['character']), 'additionalProperties' => false],
    'theme_song' => ['type' => 'object', 'description' => 'Girişte ve sonuçta dönen tema şarkısı.', 'properties' => [
      'library_key' => ['type' => 'string', 'description' => 'get_catalog → themes içinden anahtar.'],
      'youtube_url' => ['type' => 'string', 'description' => 'Kendi şarkısı: YouTube linki.'],
      'start' => ['type' => ['number', 'string'], 'description' => 'Başlangıç saniyesi ya da "1:25".'],
      'title' => ['type' => 'string', 'description' => 'Şarkının adı (ekranda görünür).'],
    ], 'additionalProperties' => false],
    'questions' => ['type' => 'array', 'minItems' => MIN_Q, 'maxItems' => MAX_Q, 'description' => 'Tüm soru listesi (sıra oyunda karıştırılır). Doğru şıkları kullanıcı onaylamış olmalı.',
      'items' => ['type' => 'object', 'required' => ['question', 'options', 'correct_option'], 'additionalProperties' => false, 'properties' => [
        'question' => ['type' => 'string', 'description' => 'Soru metni (en fazla 140 karakter). {isim} yer tutucuları kullanılabilir.'],
        'options' => ['type' => 'array', 'minItems' => 4, 'maxItems' => 4, 'items' => ['type' => 'string'], 'description' => 'Tam 4 şık (her biri en fazla 60 karakter).'],
        'correct_option' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 3, 'description' => 'Kullanıcının onayladığı doğru şıkkın sırası (0-3).'],
        'category' => ['type' => 'string', 'description' => 'Fon müziği ve sahneler için kategori: gundelik, yemek, is, stil, teknoloji, yilbasi, ask, huy, genel.'],
        'template_id' => ['type' => 'string', 'description' => 'Hazır şablondan geldiyse id\'si (şablonun ses ve mesajları otomatik gelir).'],
        'right_sound' => soundSchema('Doğru cevapta çalacak ses.'),
        'wrong_sound' => soundSchema('Yanlış cevapta çalacak ses.'),
        'right_message' => ['type' => 'string', 'description' => 'Doğru cevapta ekranda çıkan komik laf (en fazla 120 karakter).'],
        'wrong_message' => ['type' => 'string', 'description' => 'Yanlış cevapta çıkan laf; {dogru} doğru şıkkın metni.'],
        'right_mood' => ['type' => 'string', 'enum' => catalog()['moods']], 'wrong_mood' => ['type' => 'string', 'enum' => catalog()['moods']],
        'prop' => ['type' => 'string', 'enum' => catalog()['props'], 'description' => 'Karakterin elindeki/başındaki aksesuar.'],
      ]]],
  ];
}
function tools() {
  $edit = ['type' => 'string', 'description' => 'Ağacın gizli düzenleme linki (…/#duzenle=kod.anahtar) ya da "kod.anahtar".'];
  $out = ['type' => 'object', 'properties' => ['share_url' => ['type' => 'string'], 'edit_url' => ['type' => 'string'], 'question_count' => ['type' => 'integer']]];
  return [
    ['name' => 'get_catalog', 'title' => 'Katalog', 'description' => 'Ses kütüphanesi (doğru/yanlış cevap sesleri), tema şarkıları, karakter seçenekleri ve hazır komik soru şablonlarını döndürür. Ağaç kurmadan önce bir kez çağır. language:\'en\' İngilizce şablonları getirir.',
      'inputSchema' => ['type' => 'object', 'properties' => ['language' => ['type' => 'string', 'enum' => LANGS, 'description' => "Şablonların dili: 'tr' (varsayılan) ya da 'en'."], 'include_templates' => ['type' => 'boolean', 'description' => 'Hazır soru şablonları da gelsin mi (varsayılan true).'], 'category' => ['type' => 'string', 'description' => 'Şablonları bu kategoriyle sınırla.']], 'additionalProperties' => false],
      'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
    ['name' => 'check_youtube', 'title' => 'YouTube kontrol', 'description' => 'Bir YouTube linkini çözer; başlığını, kanalını ve sitede gömülü çalınıp çalınamayacağını kontrol eder, verilen saniyeden başlayan önizleme linki üretir. Kendi şarkısı/sesi kullanılmadan önce çağır.',
      'inputSchema' => ['type' => 'object', 'required' => ['youtube_url'], 'properties' => ['youtube_url' => ['type' => 'string'], 'start' => ['type' => ['number', 'string'], 'description' => 'Başlangıç saniyesi ya da "1:25".']], 'additionalProperties' => false],
      'annotations' => ['readOnlyHint' => true, 'openWorldHint' => true]],
    ['name' => 'create_tree', 'title' => 'Ağaç oluştur', 'description' => 'Kullanıcının yılbaşı ağacı testini yayınlar ve paylaşım + gizli düzenleme linklerini döndürür. Yalnızca kullanıcı her sorunun doğru şıkkını onayladıktan sonra çağır. language:\'en\' İngilizce bir test kurar.',
      'inputSchema' => ['type' => 'object', 'required' => ['owner_name', 'questions'], 'properties' => treeProps(), 'additionalProperties' => false],
      'outputSchema' => $out,
      'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false, 'idempotentHint' => false, 'openWorldHint' => false]],
    ['name' => 'get_tree', 'title' => 'Ağacı oku', 'description' => 'Düzenleme linkiyle ağacın mevcut sorularını, ayarlarını ve ağaçta kimin hangi dalda olduğunu getirir.',
      'inputSchema' => ['type' => 'object', 'required' => ['edit_url'], 'properties' => ['edit_url' => $edit], 'additionalProperties' => false],
      'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
    ['name' => 'update_tree', 'title' => 'Ağacı güncelle', 'description' => 'Düzenleme linkiyle ağacı günceller. Yalnızca verilen alanlar değişir; questions verilirse soru listesinin TAMAMI onunla değiştirilir (önce get_tree ile oku). Fotoğraflar korunur.',
      'inputSchema' => ['type' => 'object', 'required' => ['edit_url'], 'properties' => ['edit_url' => $edit] + treeProps(), 'additionalProperties' => false],
      'outputSchema' => $out,
      'annotations' => ['readOnlyHint' => false, 'destructiveHint' => true, 'idempotentHint' => true, 'openWorldHint' => false]],
  ];
}

// ---------------------------------------------------------------------------
function callTool($name, $a) {
  switch ($name) {
    case 'get_catalog': return toolCatalog($a);
    case 'check_youtube': return toolYoutube($a);
    case 'create_tree': return toolCreate($a);
    case 'get_tree': return toolGet($a);
    case 'update_tree': return toolUpdate($a);
  }
  return null;
}
function toolCatalog($a) {
  $c = catalog();
  $lang = in_array($a['language'] ?? 'tr', LANGS, true) ? ($a['language'] ?? 'tr') : 'tr';
  $data = ['sounds' => $c['sounds'], 'themes' => $c['themes'], 'character' => $c['character'], 'default_character' => $c['default_character'], 'categories' => $lang === 'en' ? ($c['categories_en'] ?? $c['categories']) : $c['categories'],
    'limits' => ['min_questions' => MIN_Q, 'max_questions' => MAX_Q, 'options_per_question' => 4], 'language' => $lang];
  if (($a['include_templates'] ?? true) !== false) {
    $cat = (string)($a['category'] ?? '');
    $data['templates'] = array_values(array_filter($c['templates'], fn($t) => ($t['language'] ?? 'tr') === $lang && ($cat === '' || $t['category'] === $cat)));
  }
  return toolOk('Katalog: ' . count($c['sounds']['right']) . ' doğru sesi, ' . count($c['sounds']['wrong']) . ' yanlış sesi, ' . count($c['themes']) . ' tema şarkısı'
    . (isset($data['templates']) ? ', ' . count($data['templates']) . ' hazır soru' : '') . ".\n" . json_encode($data, JSON_UNESCAPED_UNICODE), $data);
}
function parseYt($v) {
  $v = trim((string)$v);
  if (preg_match('/^[A-Za-z0-9_-]{11}$/', $v)) return [$v, 0];
  if (!preg_match('~^(?:https?://)?(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)/~i', $v)) return null;
  $u = parse_url(str_contains($v, '://') ? $v : "https://$v"); if (!$u) return null;
  parse_str($u['query'] ?? '', $q);
  $id = '';
  if (stripos($u['host'] ?? '', 'youtu.be') !== false) $id = substr(ltrim($u['path'] ?? '', '/'), 0, 11);
  elseif (!empty($q['v'])) $id = (string)$q['v'];
  elseif (preg_match('~/(?:shorts|embed|live|v)/([A-Za-z0-9_-]{11})~', $u['path'] ?? '', $m)) $id = $m[1];
  if (!preg_match('/^[A-Za-z0-9_-]{11}$/', $id)) return null;
  $t = (string)($q['t'] ?? $q['start'] ?? '');
  $s = 0; if ($t !== '' && preg_match('/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/', $t, $m)) $s = (int)($m[1] ?? 0) * 3600 + (int)($m[2] ?? 0) * 60 + (int)($m[3] ?? 0);
  return [$id, $s];
}
function parseStart($v) {
  if (is_numeric($v)) return max(0, (float)$v);
  $v = trim((string)$v); if ($v === '') return null;
  if (preg_match('/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/', $v, $m)) return isset($m[3]) ? $m[1] * 3600 + $m[2] * 60 + $m[3] : $m[1] * 60 + $m[2];
  return null;
}
function toolYoutube($a) {
  if (!rateLimit('yt:' . ipHash(), 120, 3600)) throw new NytError('Çok fazla kontrol yapıldı, biraz sonra tekrar dene 🙂');
  $p = parseYt($a['youtube_url'] ?? ''); if (!$p) throw new NytError('Bu bir YouTube linki değil gibi. Örnek: https://www.youtube.com/watch?v=XXXXXXXXXXX');
  [$id, $s] = $p; $st = parseStart($a['start'] ?? ''); if ($st !== null) $s = $st;
  $info = ['video_id' => $id, 'start_seconds' => $s, 'preview_url' => "https://www.youtube.com/watch?v=$id&t=" . (int)$s . 's'];
  // oEmbed: 200 = gömülebilir, 401/403 = gömme kapalı, 404 = yok/gizli
  $code = 0; $body = '';
  if (function_exists('curl_init')) {
    $ch = curl_init('https://www.youtube.com/oembed?format=json&url=' . rawurlencode("https://www.youtube.com/watch?v=$id"));
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_USERAGENT => 'Bauble/1.0']);
    $body = (string)curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  }
  if ($code === 200 && ($j = json_decode($body, true))) {
    $info += ['found' => true, 'embeddable' => true, 'title' => $j['title'] ?? '', 'channel' => $j['author_name'] ?? ''];
    $txt = "✅ \"{$info['title']}\" ({$info['channel']}) bulundu, sitede çalınabilir. Başlangıç: " . fmtSec($s) . ". Önizleme: {$info['preview_url']} — sesi dinleyemediğin için kullanıcıdan bu saniyeyi kontrol etmesini iste.";
  } elseif (in_array($code, [401, 403], true)) {
    $info += ['found' => true, 'embeddable' => false];
    $txt = '❌ Video var ama sahibi başka sitelerde oynatılmasını kapatmış; bu link çalmaz. Aynı şarkının başka bir yüklemesini (ör. lyric video, resmi ses) ara.';
  } elseif ($code === 404 || $code === 400) {
    $info += ['found' => false, 'embeddable' => false];
    $txt = '❌ Video bulunamadı ya da gizli. Başka bir link dene.';
  } else {
    $info += ['found' => null, 'embeddable' => null];
    $txt = '⚠️ YouTube şu an kontrol edilemedi; link biçimi doğru. Önizleme: ' . $info['preview_url'];
  }
  return toolOk($txt, $info);
}
function fmtSec($s) { $s = (int)round($s); return intdiv($s, 60) . ':' . str_pad((string)($s % 60), 2, '0', STR_PAD_LEFT); }

// MCP girdisini sitenin ağaç biçimine çevir; $old verilirse eksik alanlar oradan gelir
function toTreeInput($a, $old = null) {
  $c = catalog();
  $lang = strtolower(trim((string)($a['language'] ?? '')));
  if ($lang !== '' && !in_array($lang, LANGS, true)) throw new NytError("language 'tr' ya da 'en' olmalı.");
  if ($lang === '') $lang = in_array($old['lang'] ?? '', LANGS, true) ? $old['lang'] : 'tr';
  $GLOBALS['NYT_LANG'] = $lang;
  $tpl = []; foreach ($c['templates'] as $t) $tpl[$t['id']] = $t;
  $look = $old['look'] ?? [];
  foreach ((array)($a['character'] ?? []) as $k => $v) if (isset($c['character'][$k]) && in_array($v, array_column($c['character'][$k], 'id'), true)) $look[$k] = $v;
  $th = $old['th'] ?? ['k' => 'mariah'];
  if (!empty($a['theme_song'])) {
    $t = $a['theme_song'];
    if (!empty($t['youtube_url'])) { $p = parseYt($t['youtube_url']); if (!$p) throw new NytError('Tema şarkısı linki YouTube linki değil.'); $st = parseStart($t['start'] ?? ''); $th = ['yt' => $p[0], 's' => $st ?? $p[1], 't' => $t['title'] ?? ($lang === 'en' ? 'Custom song' : 'Özel şarkı')]; }
    elseif (!empty($t['library_key'])) { if (!in_array($t['library_key'], array_column($c['themes'], 'key'), true) && !in_array($t['library_key'], $c['all_sound_keys'], true)) throw new NytError("Bilinmeyen tema anahtarı: {$t['library_key']}"); $th = ['k' => $t['library_key']]; }
  }
  $qs = $old['qs'] ?? [];
  if (isset($a['questions'])) {
    if (!is_array($a['questions'])) throw new NytError('questions bir liste olmalı');
    $qs = [];
    foreach (array_values($a['questions']) as $i => $q) {
      if (!is_array($q)) throw new NytError(($i + 1) . '. soru geçersiz');
      $t = $tpl[$q['template_id'] ?? ''] ?? null;
      $side = function ($k) use ($q, $t, $c, $i) {
        $snd = $q[$k . '_sound'] ?? null; $r = [];
        if (is_array($snd) && !empty($snd['youtube_url'])) {
          $p = parseYt($snd['youtube_url']); if (!$p) throw new NytError(($i + 1) . '. sorudaki YouTube linki geçersiz');
          $st = parseStart($snd['start'] ?? ''); $r = ['yt' => $p[0], 's' => $st ?? $p[1], 'd' => $snd['duration'] ?? 8];
        } elseif (is_array($snd) && !empty($snd['library_key'])) {
          if (!in_array($snd['library_key'], $c['all_sound_keys'], true)) throw new NytError("Bilinmeyen ses anahtarı: {$snd['library_key']}");
          $r = ['cue' => $snd['library_key']];
        } elseif ($t) $r = ['cue' => $t[$k]['sound']];
        $r['m'] = $q[$k . '_mood'] ?? ($t[$k]['mood'] ?? ($k === 'right' ? 'happy' : 'facepalm'));
        $r['p'] = $q['prop'] ?? ($t[$k]['prop'] ?? 'none');
        $msg = $q[$k . '_message'] ?? ($t[$k]['message'] ?? ''); if ($msg !== '') $r['say'] = $msg;
        return $r;
      };
      $qs[] = ['id' => 'm' . $i . substr(bin2hex(random_bytes(2)), 0, 3), 'c' => $q['category'] ?? ($t['category'] ?? 'genel'), 'q' => $q['question'] ?? '', 'o' => $q['options'] ?? [],
        'a' => $q['correct_option'] ?? null, 'ok' => $side('right'), 'no' => $side('wrong')];
    }
  }
  return ['n' => $a['owner_name'] ?? ($old['n'] ?? ''), 'lang' => $lang, 'look' => $look, 'th' => $th, 'qs' => $qs, 'ph' => array_map(fn($p) => ['m' => $p['m'], 'f' => $p['f']], $old['ph'] ?? [])];
}
function linksText($t, $k, $tree, $created) {
  $share = baseUrl() . $t; $edit = baseUrl() . '#duzenle=' . $t . '.' . $k;
  $data = ['share_url' => $share, 'edit_url' => $edit, 'question_count' => count($tree['qs'])];
  $txt = ($created ? "🎄 {$tree['n']} için ağaç yayında! (" : '✅ Kaydedildi (') . count($tree['qs']) . " soru)\n"
    . "Paylaşım linki (arkadaşlara gönder): $share\n"
    . "Gizli düzenleme linki (kimseyle paylaşma, kaybolursa ağaç düzenlenemez): $edit\n"
    . 'Önemli: ağaç, son oynayandan (ya da son düzenlemeden) ' . TTL_HOURS . " saat sonra her şeyiyle kendiliğinden silinir; kimse oynamazsa erir.\n"
    . 'Kullanıcıya iki linki de ver. Fotoğraf eklemek ya da karikatürü elle düzenlemek isterse düzenleme linkini tarayıcıda açabilir.';
  return toolOk($txt, $data);
}
function parseEdit($v) {
  if (preg_match('/([a-hjkmnp-z2-9]{7})\.([a-f0-9]{32})/', (string)$v, $m)) return [$m[1], $m[2]];
  throw new NytError('Düzenleme linki anlaşılamadı. Örnek: ' . baseUrl() . '#duzenle=abc2def.0123…');
}
function toolCreate($a) {
  // çağrılar ChatGPT/Claude sunucularından gelir (aynı IP'ler); kişi bazlı değil genel sınır
  if (!rateLimit('mcp:create', 300, 3600)) throw new NytError('Şu an çok yoğunuz, birkaç dakika sonra tekrar dene 🙂');
  if (!rateLimit('mcpc:' . ipHash(), 100, 3600)) throw new NytError('Şu an çok yoğunuz, birkaç dakika sonra tekrar dene 🙂');
  gc();
  if (count(glob(dataDir() . '/t/*.json')) >= MAX_TREES) throw new NytError('Şu an yeni ağaç açılamıyor.');
  $abc = 'abcdefghjkmnpqrstuvwyz23456789';
  do { $slug = ''; for ($i = 0; $i < 7; $i++) $slug .= $abc[random_int(0, strlen($abc) - 1)]; } while (file_exists(treeFile($slug)));
  $clean = cleanTree(toTreeInput($a), $slug);
  $key = bin2hex(random_bytes(16));
  $tree = ['id' => $slug, 'kh' => hash('sha256', $key . secret()), 'ct' => time(), 'ut' => time(), 'ip' => ipHash(), 'via' => 'mcp'] + $clean;
  writeJson(treeFile($slug), $tree);
  nytStat('m'); if (($tree['lang'] ?? 'tr') === 'en') nytStat('en');
  return linksText($slug, $key, $tree, true);
}
function toolGet($a) {
  [$t, $k] = parseEdit($a['edit_url'] ?? ''); $tree = loadTree($t);
  if (!ownerOk($tree, $k)) throw new NytError('Düzenleme linki geçersiz ya da ağaç silinmiş.');
  $e = publicEntries(readJson(entryFile($t), ['e' => []]));
  $data = ['owner_name' => $tree['n'], 'language' => $tree['lang'] ?? 'tr', 'share_url' => baseUrl() . $t, 'character' => $tree['look'],
    'theme_song' => !empty($tree['th']['yt']) ? ['youtube_url' => 'https://youtu.be/' . $tree['th']['yt'], 'start' => $tree['th']['s'], 'title' => $tree['th']['t'] ?? ''] : ['library_key' => $tree['th']['k'] ?? 'mariah'],
    'photos' => count($tree['ph'] ?? []), 'expires_at' => date('c', expiresAt($tree)),
    'questions' => array_map(fn($q) => ['question' => $q['q'], 'options' => $q['o'], 'correct_option' => $q['a'], 'category' => $q['c'],
      'right_sound' => !empty($q['ok']['yt']) ? ['youtube_url' => 'https://youtu.be/' . $q['ok']['yt'], 'start' => $q['ok']['s'], 'duration' => $q['ok']['d']] : ['library_key' => $q['ok']['cue'] ?? ''],
      'wrong_sound' => !empty($q['no']['yt']) ? ['youtube_url' => 'https://youtu.be/' . $q['no']['yt'], 'start' => $q['no']['s'], 'duration' => $q['no']['d']] : ['library_key' => $q['no']['cue'] ?? ''],
      'right_message' => $q['ok']['say'] ?? '', 'wrong_message' => $q['no']['say'] ?? '', 'right_mood' => $q['ok']['m'] ?? 'happy', 'wrong_mood' => $q['no']['m'] ?? 'facepalm', 'prop' => $q['ok']['p'] ?? 'none'], $tree['qs']),
    'players' => array_map(fn($x) => ['name' => $x['n'], 'score' => $x['s'], 'of' => count($tree['qs']), 'at' => date('c', $x['t'])], $e)];
  return toolOk("{$tree['n']} ağacı: " . count($tree['qs']) . ' soru, ' . count($e) . " kişi oynamış.\n" . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $data);
}
function toolUpdate($a) {
  [$t, $k] = parseEdit($a['edit_url'] ?? ''); $tree = loadTree($t);
  if (!ownerOk($tree, $k)) throw new NytError('Düzenleme linki geçersiz ya da ağaç silinmiş.');
  if (!rateLimit('s:' . $t, 120, 3600)) throw new NytError('Biraz yavaş 🙂 Birazdan tekrar dene.');
  $clean = cleanTree(toTreeInput($a, $tree), $t, $tree);
  $tree = array_merge($tree, $clean, ['ut' => time()]);
  writeJson(treeFile($t), $tree);
  return linksText($t, $k, $tree, false);
}
