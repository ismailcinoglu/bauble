<?php
// Ağaç sahibinin yüklediği çıkartma fotoğraflarını sunar (veri klasörü web'e kapalı)
define('NYT', 1);
require __DIR__ . '/inc.php';
$f = (string)($_GET['f'] ?? '');
if (preg_match('/^[a-hjkmnp-z2-9]{7}_og\.jpg$/', $f)) $m = [1 => 'jpeg', 'og' => 1];
elseif (!preg_match('/^[a-hjkmnp-z2-9]{7}_[a-f0-9]{8}\.(webp|png)$/', $f, $m)) { http_response_code(404); exit; }
$p = dataDir() . '/img/' . $f;
if (!is_file($p)) { http_response_code(404); exit; }
header('Content-Type: image/' . $m[1]);
header('Content-Length: ' . filesize($p));
header(isset($m['og']) ? 'Cache-Control: public, max-age=3600' : 'Cache-Control: private, max-age=3600'); // silinen ağacın fotoğrafı önbellekte uzun kalmasın
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'");
header('X-Robots-Tag: noindex');
readfile($p);
