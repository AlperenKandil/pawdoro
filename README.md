# Pawdoro

| | |
|---|---|
| Canlı site | https://alperenkandil.github.io/pawdoro/ |
| GitHub | https://github.com/AlperenKandil/pawdoro |
| Öğrenci | Alperen Kandil |

CEN303 Web Mobil Programlama final projesi. Yalnızca HTML, CSS ve JavaScript; framework ve kütüphane yok.

**Amacı:** Öğrencinin odaklanarak, molalarını kaçırmadan ders çalışması ve ne kadar çalıştığını görmesi.

Ekranda piksel bir oda var. Sayacı başlatınca kız masaya geçip çalışmaya başlıyor, mola gelince şafak söküyor.

## Sayfalar

1. **Oda** (`index.html`): pomodoro sayacı, görev seçimi, ortam sesleri, lofi radyo ve küçük pencere.
2. **Görevler** (`gorevler.html`): görev ekleme, düzenleme, arama ve filtreleme.
3. **İstatistik** (`istatistik.html`): toplam süre, günlük grafik, çalışma takvimi ve ders dağılımı.
4. **Ayarlar** (`ayarlar.html`): süreler, günlük hedef, bildirim, veri yedekleme ve silme.

## Gereksinimler ve yerleri

İki nokta üst üsteden sonraki sayı satır numarasıdır.

| Gereksinim | Dosya ve satır |
|---|---|
| **HTML** | |
| En az 3 sayfa, ortak menü | 4 sayfa; menü `index.html:69` |
| Anlamsal etiketler | `index.html`: header 37, nav 69, main 80, section 81, article 234, footer 253 |
| Alt metni | `index.html:235` |
| meta viewport | `index.html:5` |
| Doğrulama nitelikli form | `gorevler.html:53` (required, minlength), `ayarlar.html:56` (min, max) |
| **CSS** | |
| Tek stil dosyası, `:root` | `css/style.css:16` |
| Grid | `css/style.css:1374` |
| Flexbox | `css/style.css:182` |
| Kırılma noktaları | `css/style.css:2549` (640px), `css/style.css:2590` (760px altı), `css/style.css:2665` (960px) |
| Açılıp kapanan mobil menü | `css/style.css:2590`, `js/ortak.js:448` |
| Geçiş ve animasyon | `css/style.css:594`, `css/style.css:160` |
| :hover ve :focus | `css/style.css:316`, `css/style.css:116` |
| **JavaScript** | |
| En az 3 olay türü | `js/gorevler.js`: submit 484, change 533, click 537, input 558 |
| createElement ile liste | `js/gorevler.js:130`, `js/ortak.js:289` |
| Arama ve filtreleme | `js/gorevler.js:121` |
| classList | `js/ortak.js:454` |
| fetch, async/await | `js/ortak.js:262` (data/oda.json), `js/radyo.js:31` (dış API) |
| Yükleniyor ve hata durumu | `js/ortak.js:322` |
| localStorage | `js/ortak.js:67` (okuma), `js/ortak.js:77` (yazma) |
| Form doğrulama, preventDefault | `js/gorevler.js:34`, `js/gorevler.js:485` |
| Alan yanında hata, başarı mesajı | `js/gorevler.js:19`, `gorevler.html:101` |
| textContent, innerHTML yok | `js/ortak.js:289`; projede `innerHTML` hiç kullanılmaz |

## Nasıl çalışıyor

- **Sayaç:** Kalan süre "bitiş anı - şimdi" ile bulunur. Durum localStorage'da durduğu için sayfa değişince ya da yenilenince sayaç kaldığı yerden sürer (`js/oda.js:20`).
- **Bitir:** En az 10 dakika çalışıldıysa tur erken bitirilip geçen süre kaydedilir (`js/oda.js:127`).
- **Oda:** Her durumun bir resmi ve üstünde bir videosu var; sayaç değişince sahne de değişir (`js/sahne.js:197`).
- **Sesler:** Ses dosyası yok. Yağmur, rüzgâr, şömine, saat ve zil Web Audio API ile üretilir (`js/ses.js:41`).
- **Küçük pencere:** Sayaç, her şeyin üstünde duran bir pencerede de izlenir. Yalnızca Chrome ve Edge'de çalışır (`js/kucukpencere.js:262`).

## Veri ve API

- **`data/oda.json`:** ders listesi ve mola önerileri.
- **[Radio Browser API](https://www.radio-browser.info):** lofi radyo istasyonlarının listesi. Ücretsizdir, anahtar gerektirmez.

Yerelde VS Code Live Server ile açılmalı; çift tıklayınca tarayıcı `data/oda.json` dosyasını okutmaz.

## Ekran görüntüleri

Görüntüler örnek verilerle çekildi.

| Sayfa | Masaüstü | Telefon |
|---|---|---|
| Oda | <img src="img/ekran/oda-masaustu.png" alt="Oda sayfası, masaüstü" width="520"> | <img src="img/ekran/oda-telefon.png" alt="Oda sayfası, telefon" width="180"> |
| Görevler | <img src="img/ekran/gorevler-masaustu.png" alt="Görevler sayfası, masaüstü" width="520"> | <img src="img/ekran/gorevler-telefon.png" alt="Görevler sayfası, telefon" width="180"> |
| İstatistik | <img src="img/ekran/istatistik-masaustu.png" alt="İstatistik sayfası, masaüstü" width="520"> | <img src="img/ekran/istatistik-telefon.png" alt="İstatistik sayfası, telefon" width="180"> |
| Ayarlar | <img src="img/ekran/ayarlar-masaustu.png" alt="Ayarlar sayfası, masaüstü" width="520"> | <img src="img/ekran/ayarlar-telefon.png" alt="Ayarlar sayfası, telefon" width="180"> |

## Yapay zekâ kullanım beyanı

Bu projede yapay zekâ araçları yoğun olarak kullanıldı:

- **Kod ve metinler:** HTML, CSS, JavaScript ve bu README, **Claude Code** (Claude Opus) ile birlikte yazıldı. Konu, özellikler ve tasarım tercihleri öğrenciye aittir.
- **Tasarım:** Yerleşim ve renkler için Claude Code'un **frontend-design** ve **ui-ux-pro-max** eklentilerinden yararlanıldı.
- **Resimler:** Oda, kız, kedi, logo ve pati imleci **PixelLab** ile üretildi; bir kısmı Python ile düzenlendi.
- **Videolar:** **PixVerse** ile üretildi. Filigranları, Claude Code'un yazdığı Python betikleriyle temizlendi; aynı betiklerle hizalandı ve keskinleştirildi.
