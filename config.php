<?php
// Bauble — kurulum ayarları / installation settings
// Boş bırakılan alanlar varsayılan "Bauble ile yapıldı · açık kaynak" görünümüne düşer.
// Empty fields fall back to the neutral "Made with Bauble · open source" look.
if (!defined('NYT')) { http_response_code(404); exit; }
return [
  'brand_name'      => '',   // ör. / e.g. "Acme Studio"  → "🎁 Acme Studio'dan yılbaşı hediyesi"
  'brand_url'       => '',   // alt bilgi bağlantısı / footer link, e.g. "https://acme.example/?utm_source=bauble"
  'brand_handle'    => '',   // hikâye görselinde etiket çağrısı / tag call on story images, e.g. "@acme"
  'contact_email'   => '',   // gizlilik sayfasındaki iletişim / contact on the privacy page
  'data_controller' => '',   // gizlilik sayfasında veri sorumlusu / data controller named on the privacy page
  'repo_url'        => 'https://github.com/ismailcinoglu/bauble',
];
