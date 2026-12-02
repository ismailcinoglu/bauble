# 🎄 Bauble

**A self-hosted “How well do you know me?” New Year tree quiz engine.**
**Kendi sunucunda çalışan “Beni ne kadar tanıyorsun?” yılbaşı ağacı test motoru.**

Every friend is a bauble. Every right answer moves it one branch higher. Who reaches the top of your tree? 👑
Her arkadaş bir süs topu. Her doğru cevap onu bir dal yukarı taşır. Ağacının tepesine kim çıkacak? 👑

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![PHP 8+](https://img.shields.io/badge/PHP-8.0%2B-777bb4) ![No database](https://img.shields.io/badge/database-none-lightgrey) ![No build step](https://img.shields.io/badge/build-none-lightgrey) ![TR · EN](https://img.shields.io/badge/lang-TR%20%C2%B7%20EN-red)

<p align="center">
  <img src="docs/home.jpg" width="190" alt="Home"> <img src="docs/intro.jpg" width="190" alt="Tree"> <img src="docs/quiz.jpg" width="190" alt="Question"> <img src="docs/result.jpg" width="190" alt="Result"> <img src="docs/story.jpg" width="190" alt="Story image">
</p>

> 🎅 **A free, just-for-fun holiday game for the New Year and Christmas season.** Made so friends, families and teams can laugh together over the holidays: build your *“How well do you know me?”* Christmas tree quiz, share it on Instagram, WhatsApp or Snapchat stories, and see who knows you best. No ads, no sign-up. Perfect for New Year's Eve parties, office year-end fun and the holiday group chat.
>
> 🎄 **Yılbaşı ve Noel dönemi için yapılmış, tamamen eğlence amaçlı ücretsiz bir oyun.** Arkadaşlar, aileler ve ekipler tatilde birlikte gülsün diye hazırlandı: kendi *“Beni ne kadar tanıyorsun?”* yılbaşı ağacı testini kur, Instagram, WhatsApp ya da Snapchat hikâyende paylaş, seni en iyi kimin tanıdığını gör. Reklam yok, üyelik yok. Yılbaşı gecesi partileri, ofiste yıl sonu eğlencesi ve tatil grup sohbetleri için birebir.

**[English](#english) · [Türkçe](#türkçe)**

---

## English

### What is it?
A **New Year / Christmas party game** built for the holiday season: a festive friendship quiz with a decorated tree, snow, Christmas music and a lot of jokes. It's here so people can have fun together at the end of the year.

Bauble lets anyone build a personal *“How well do you know me?”* quiz in about two minutes, with no account. The owner draws a caricature of themselves, picks funny questions, marks the right answers, chooses music and shares a link. Friends play, and their ornament lands on the owner's Christmas tree: one branch per correct answer, the top for a perfect score.

Plain PHP and vanilla JavaScript, JSON files instead of a database, no build step. Copy the folder onto almost any shared host and it runs.

### Features
- **Caricature editor**: skin, hair, hair colour, beard, glasses, outfit, colours, lashes and lipstick. The character reacts with moods (happy, wink, facepalm, crying, dancing…) and props (Santa hat, crown, tea, phone…). Optional photo stickers for the reactions.
- **Questions**: 56 Turkish and 48 English ready-made funny templates across 8 categories, plus your own questions. 6–15 questions, 4 options each. Turkish names get the correct suffixes automatically (*Ayşe'nin, Mert'in, Burak'ın*).
- **Sound and scenes**: a library of short YouTube clips for right and wrong answers, or your own YouTube link with a start second. A theme song for the intro and the result screen. Animated scenes, combos, confetti and screen-shaking reactions.
- **Fair scoring**: answers are scored on the server with HMAC-signed game tokens. Replaying never moves your ornament.
- **Built for sharing**:
  - 1080×1920 story images (Instagram, Snapchat, WhatsApp status) with a QR code.
  - A “Who's where?” leaderboard image for the owner.
  - A personalised 1200×630 link preview for each tree (*“Burak's New Year tree: where do you rank?”*).
  - A *“Remix these questions”* button that turns players into creators.
- **No accounts**: you get a share link and a secret edit link (`#edit` key, stored only as a salted hash).
- **Self-cleaning**: a tree, with its photos and players, is deleted 72 hours after the last activity. No cron needed.
- **AI connector (MCP)**: a built-in [Model Context Protocol](https://modelcontextprotocol.io) server at `/mcp`. People can ask ChatGPT or Claude to write questions, find a song and mark the chorus second, and build the tree for them.
- **Admin panel**:
  - Anonymous analytics: visitors, the funnel from opened to played to finished to created, countries, devices, sources, link-preview fetches and hourly traffic.
  - An error log, music clip tuning and a tree list.
- **Bilingual**: Turkish and English. A tree is played in the language it was created in.
- **Security**:
  - Strict CSP (no inline scripts) and escaping everywhere.
  - Rate limits per IP and per IPv6 /64, and a check that blocks cross-site requests.
  - Images are re-encoded with GD, with size caps and a total disk budget.
  - Cloudflare-aware IP trust, and data stored outside the web root.

### Requirements
- PHP **8.0+** with **GD** (WebP support recommended) and `json`. `curl` is optional (YouTube embed check in MCP).
- Apache with `mod_rewrite` and `mod_headers` (an `.htaccess` is included), or nginx (see below).
- HTTPS for production.

### Install
1. Copy the repository folder into your web root, e.g. `public_html/tree/`.
2. Make sure PHP can write the data folder. By default it is created **outside the web root**, two levels up: `public_html/tree` → `../nyt-data`. You can override this with the `NYT_DATA` environment variable. If neither location is writable, it falls back to `tree/data` and protects that folder with its own `.htaccess`.
3. Open `https://your-site/tree/`. That's it.
4. **Admin:** the admin key is generated on the first admin request (open `admin.html` once). Read it from `nyt-data/admin.key`, then open `https://your-site/tree/admin.html#k=YOUR_KEY`. Never share that link.

### Configuration: `config.php`
| Key | What it does |
|---|---|
| `brand_name` | Optional. Shows “🎁 A New Year gift from *Brand*” on pages, previews and stories. Empty means “Made with Bauble · open source”. |
| `brand_url` | Footer link (UTM parameters are welcome). Falls back to `repo_url`. |
| `brand_handle` | e.g. `@yourbrand`. Adds “tag us!” to story images. |
| `contact_email` / `data_controller` | Shown on the privacy page (`gizlilik.php`). Fill these in for GDPR/KVKK. |
| `repo_url` | Where the “open source” link points. |

Other limits (questions per tree, retention hours, max trees, image budget) are constants at the top of `inc.php`.

### nginx
```nginx
location /tree/ {
  rewrite ^/tree/([a-hjkmnp-z2-9]{7})/?$ /tree/play.php?t=$1 last;
  rewrite ^/tree/mcp/?$ /tree/mcp.php last;
  index index.php;
}
location ~ ^/tree/(inc|config)\.php$ { deny all; }
location ~ ^/tree/.*\.(md|zip)$ { deny all; }
```
Copy the `Content-Security-Policy` and other headers from `.htaccess` into your server block.

### Using it with ChatGPT / Claude (MCP)
Add `https://your-site/tree/mcp` as a custom connector (Claude: *Settings → Connectors → Add custom connector*; ChatGPT: *Developer mode → Create app*, no auth). Then say *“Build me a New Year tree quiz.”* The tools are `get_catalog`, `check_youtube`, `create_tree`, `get_tree` and `update_tree`. The assistant always asks you for the correct answers; it never guesses them.

If you use Cloudflare, add a WAF **Skip** rule for the `/tree/mcp` path, because bot protection can block AI providers.

### Privacy
There are no accounts and no ad or tracking cookies. The app stores:
- the owner's name, questions and optional photos;
- players' nicknames and scores;
- a keyed pseudonym of the IP address and a device-ID cookie (`nyt_dev`), so a replay can't change your place on a tree;
- anonymous visit statistics with a shortened IP (`88.230.x.x`). These are kept for 60 days.

Trees are deleted 72 h after the last activity. The bundled privacy page (`gizlilik.php`) explains this in TR and EN. Fill in `contact_email` and `data_controller`.

### Known limitation
For instant sound reactions, the correct answers are sent to the player's browser. Someone using developer tools can read them and cheat their way to the top of a friend's tree. The owner can remove any entry, or clear everyone from the last hour, with one click.

### Project layout
```
index.php      creator (wizard, edit view)      assets/create.js
play.php       game page (/tree/<slug>)         assets/app.js
api.php        JSON API                         inc.php (shared helpers, limits)
mcp.php        MCP server for ChatGPT / Claude  catalog.json (sounds, templates for AI)
img.php        serves photos / previews         gizlilik.php (privacy, TR + EN)
admin.html     admin panel                      config.php (your branding)
assets/        char.js (caricature), tree.js (tree SVG), story.js (story + preview images),
               i18n.js (TR/EN), templates*.js (questions), data.js (sound clips), qrcode.js
```
Code comments are mostly in Turkish. Contributions in either language are welcome.

### Credits and license
- MIT License. See [LICENSE](LICENSE).
- Music clips are embedded YouTube videos and belong to their owners. Bauble only stores video IDs and start times.
- QR code generator: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT).

---

## Türkçe

### Nedir?
Yılbaşı ve Noel dönemine özel bir **yılbaşı parti oyunu**: süslü ağaç, kar, yılbaşı şarkıları ve bolca espriyle dolu bir arkadaşlık testi. Yıl sonunda insanlar birlikte eğlensin diye yapıldı.

Bauble ile herkes, üyelik olmadan, yaklaşık iki dakikada kendine özel bir *“Beni ne kadar tanıyorsun?”* testi kurar. Ağaç sahibi karikatürünü çizer, komik soruları seçer, doğru cevapları işaretler, müziği seçer ve linki paylaşır. Arkadaşları oynar; süs topları sahibin yılbaşı ağacına asılır. Her doğru cevap bir dal yukarı, tam puan ise tepe demek.

Saf PHP ve düz JavaScript ile yazıldı. Veritabanı yerine JSON dosyaları kullanıyor, derleme adımı yok. Klasörü hemen her paylaşımlı hostinge kopyalaman yeterli.

### Özellikler
- **Karikatür editörü**: ten, saç, saç rengi, sakal, gözlük, kıyafet, renkler, kirpik ve ruj. Karakter ruh hâlleri (mutlu, göz kırpan, facepalm, ağlayan, dans eden…) ve aksesuarlarla (Noel şapkası, taç, çay, telefon…) tepki verir. Tepkiler için isteğe bağlı fotoğraf çıkartmaları eklenebilir.
- **Sorular**: 8 kategoride 56 Türkçe ve 48 İngilizce hazır komik şablon var, kendi sorunu da yazabilirsin. Test 6–15 sorudan oluşur, her soruda 4 şık bulunur. Türkçe ekler isme göre kendiliğinden gelir (*Ayşe'nin, Mert'in, Burak'ın*).
- **Ses ve sahneler**: doğru ve yanlış cevaplar için kısa YouTube kesitlerinden oluşan bir kütüphane var. İstersen kendi YouTube linkini başlangıç saniyesiyle ekleyebilirsin. Girişte ve sonuçta bir tema şarkısı çalar. Animasyonlu sahneler, seriler, konfeti ve ekranı sallayan tepkiler de var.
- **Adil puanlama**: cevaplar sunucuda, HMAC ile imzalanmış oyun jetonlarıyla puanlanır. Tekrar oynamak süs topunun yerini değiştirmez.
- **Paylaşım için tasarlandı**:
  - QR kodlu 1080×1920 hikâye görselleri (Instagram, Snapchat, WhatsApp durum).
  - Ağaç sahibi için “Kim nerede?” sıralama görseli.
  - Her ağaca özel 1200×630 link önizlemesi (*“Burak'ın ağacında senin yerin neresi?”*).
  - Oyuncuyu ağaç kurana çeviren *“Bu soruları kendime uyarla”* butonu.
- **Üyelik yok**: bir paylaşım linki ve bir gizli düzenleme linki alırsın. Düzenleme anahtarı sunucuda yalnızca tuzlu hash olarak tutulur.
- **Kendini temizler**: ağaç, fotoğrafları ve oyuncularıyla birlikte son hareketten 72 saat sonra silinir. Cron gerekmez.
- **AI bağlantısı (MCP)**: `/mcp` adresinde hazır bir [Model Context Protocol](https://modelcontextprotocol.io) sunucusu var. ChatGPT ya da Claude soruları yazar, şarkıyı bulup nakaratın saniyesini işaretler ve ağacı kurar.
- **Yönetim paneli**:
  - Anonim istatistikler: ziyaretçi, açtı → oynadı → bitirdi → kurdu hunisi, ülke, cihaz, kaynak, link önizlemeleri ve saat dağılımı.
  - Hata kaydı, müzik kesiti ayarları ve ağaç listesi.
- **İki dil**: Türkçe ve İngilizce. Ağaç hangi dilde kurulduysa o dilde oynanır.
- **Güvenlik**:
  - Sıkı CSP (satır içi betik yok) ve her yerde kaçışlama.
  - IP ve IPv6 /64 bazlı hız sınırları, başka sitelerden gelen istekleri engelleyen kontrol.
  - Görseller GD ile yeniden kodlanır; boyut sınırı ve toplam disk bütçesi var.
  - IP'ler Cloudflare'i bilerek doğrulanır, veriler web kökünün dışında tutulur.

### Gereksinimler
- **GD** (WebP desteği önerilir) ve `json` eklentileri olan PHP **8.0+**. `curl` isteğe bağlıdır (MCP'deki YouTube kontrolü için).
- `mod_rewrite` ve `mod_headers` açık Apache (`.htaccess` hazır) ya da nginx (yukarıdaki örnek).
- Canlı kullanım için HTTPS.

### Kurulum
1. Klasörü web köküne kopyala, örneğin `public_html/agac/`.
2. Veri klasörüne PHP'nin yazabildiğinden emin ol. Varsayılan olarak **web kökünün dışında**, iki üstte oluşur: `public_html/agac` → `../nyt-data`. Bu yeri `NYT_DATA` ortam değişkeniyle değiştirebilirsin. İkisine de yazılamazsa `agac/data` klasörünü kullanır ve onu kendi `.htaccess`'iyle korur.
3. `https://siten/agac/` adresini aç. Hepsi bu kadar.
4. **Yönetim:** yönetim anahtarı ilk yönetim isteğinde üretilir (`admin.html`'i bir kez açman yeterli). Anahtarı `nyt-data/admin.key` dosyasından oku ve `https://siten/agac/admin.html#k=ANAHTAR` adresini aç. Bu linki kimseyle paylaşma.

### Ayarlar: `config.php`
| Anahtar | Ne işe yarar |
|---|---|
| `brand_name` | İsteğe bağlı. Sayfalarda, önizlemelerde ve hikâyelerde “🎁 *Marka*'dan yılbaşı hediyesi” yazar. Boş bırakılırsa “Bauble ile yapıldı · açık kaynak” görünür. |
| `brand_url` | Alt bilgi bağlantısı (UTM parametreleri eklenebilir). Boşsa `repo_url` kullanılır. |
| `brand_handle` | Örneğin `@markan`. Hikâye görsellerine “etiketle!” çağrısı ekler. |
| `contact_email` / `data_controller` | Gizlilik sayfasında (`gizlilik.php`) görünür. KVKK/GDPR için doldur. |
| `repo_url` | “Açık kaynak” bağlantısının gittiği adres. |

Diğer sınırlar (soru sayısı, saklama süresi, en fazla ağaç sayısı, görsel bütçesi) `inc.php`'nin başındaki sabitlerde.

### ChatGPT / Claude ile kullanım (MCP)
`https://siten/agac/mcp` adresini özel bağlayıcı olarak ekle (Claude: *Ayarlar → Bağlayıcılar → Özel bağlayıcı ekle*; ChatGPT: *Geliştirici modu → Uygulama oluştur*, kimlik doğrulama yok). Sonra *“Benim için yılbaşı ağacı testi hazırla”* de. Araçlar: `get_catalog`, `check_youtube`, `create_tree`, `get_tree` ve `update_tree`. Asistan doğru cevapları her zaman sana sorar, asla tahmin etmez.

Cloudflare kullanıyorsan `/agac/mcp` yolu için bir WAF **Skip** kuralı ekle, yoksa bot koruması AI sağlayıcılarını engelleyebilir.

### Gizlilik
Üyelik yok; reklam ya da takip çerezi de yok. Uygulamanın tuttukları:
- ağaç sahibinin adı, soruları ve isteğe bağlı fotoğrafları;
- oyuncuların takma adı ve puanı;
- tekrar oynayınca yerin değişmesin diye IP'nin gizli anahtarla üretilmiş takma adı ve bir cihaz kimliği çerezi (`nyt_dev`);
- kısaltılmış IP'li (`88.230.x.x`) anonim ziyaret istatistikleri. Bunlar 60 gün saklanır.

Ağaçlar son hareketten 72 saat sonra silinir. Hazır gelen gizlilik sayfası (`gizlilik.php`) bunları Türkçe ve İngilizce anlatır; `contact_email` ve `data_controller` alanlarını doldurmayı unutma.

### Bilinen sınırlama
Seslerin anında çalabilmesi için doğru cevaplar oyuncunun tarayıcısına gönderilir. Geliştirici araçlarını bilen biri cevapları okuyup bir arkadaşının ağacında hileyle tepeye çıkabilir. Ağaç sahibi tek tıkla herhangi bir kaydı silebilir ya da son bir saatte gelen herkesi temizleyebilir.

### Lisans
MIT, bkz. [LICENSE](LICENSE). Müzik kesitleri gömülü YouTube videolarıdır ve sahiplerine aittir; Bauble yalnızca video kimliğini ve başlangıç saniyesini saklar.

---

<sub>Keywords / Anahtar kelimeler: New Year game, Christmas quiz, holiday party game, how well do you know me quiz, friendship test, Christmas tree game, New Year's Eve party, Instagram story quiz, yılbaşı oyunu, yılbaşı testi, yeni yıl oyunu, beni ne kadar tanıyorsun testi, arkadaşlık testi, yılbaşı ağacı, yılbaşı partisi oyunu, Noel oyunu.</sub>
