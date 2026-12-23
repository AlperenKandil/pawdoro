# Pawdoro

| | |
|---|---|
| Canlı site | https://alperenkandil.github.io/pawdoro/ |
| GitHub | https://github.com/AlperenKandil/pawdoro |
| Öğrenci | Alperen Kandil |

Ders çalışan öğrenciler için atmosferik bir pomodoro sitesi. Ekranda piksel sanatla çizilmiş bir oda var: yağmurlu, neon ışıklı bir şehre bakan pencere, masada eski bir monitör, raf, yatak ve bir kedi. Sayaç başlamadan önce bir kız yatakta telefonuna bakıyor, kedi sandalyede uyuyor. Sayacı başlatınca kız kalkıp masaya oturuyor ve bilgisayarda çalışmaya başlıyor; kedi yatağa geçiyor. Mola gelince yağmur diniyor, pencereden şafak vuruyor, kız gerinip başını masaya koyuyor, kedi kıvrılıp uyuyor. Yağmur, rüzgâr ve şömine sesleri tarayıcıda üretiliyor. Görevlerini yazıyorsun, her biten pomodoro seçili göreve sayılıyor ve istatistik sayfasında grafiğe dönüşüyor.

**Amacı:** öğrencinin odaklanarak, molalarını kaçırmadan ders çalışması ve ne kadar çalıştığını görmesi.

CEN303 Web Mobil Programlama final projesi. Framework ve kütüphane yok; yalnızca HTML, CSS ve JavaScript.

## Sayfalar

1. **Oda** (`index.html`): piksel sahne, oturum kurulumu (hazır süreler 25+5, 50+10, 90+15 ya da elle süre; molanın kendiliğinden başlaması), pomodoro sayacı (çalışma, kısa mola, uzun mola), görev seçimi, ses karıştırıcı, bir turun üç adımını anlatan kartlar.
2. **Görevler** (`gorevler.html`): görev ekleme formu (pomodoro tahmini 1–8 piksel blokla seçilir); "+ Yeni ders ekle" ile kendi dersini adı ve rengiyle ekleme (`js/gorevler.js:349`); son güne göre gruplanan (Süresi geçti, Bugün, Yarın, Bu hafta, Daha sonra, Son günü yok), arama, ders ve durum süzgeçli görev listesi; üstte bekleyen görev, kalan süre ve molalar dahil bitiş saati ("molalarla 23.40 gibi biter", `js/gorevler.js:207`; 12 saatten uzunsa saat yazılmaz). Her satırda "Çalış" (görevi seçip odaya geçer, `js/gorevler.js:444`), "Düzenle" (aynı form düzenleme hâline geçer, `js/gorevler.js:421`) ve sil düğmesi var; silinen görevler 7 saniye içinde geri alınabilir (`js/ortak.js:393`).
3. **İstatistik** (`istatistik.html`): toplam süre, günlük ortalama, üst üste gün; önceki dönemle kıyas cümlesi (`js/istatistik.js:111`); günlük çubuk grafik, son 16 haftayı gösteren çalışma takvimi (`js/istatistik.js:135`) ve ders dağılımı; seçili aralıkta biten görev sayısı. Çalışma kaydı odada her çalışma bitince yazılır (molalar ve sıfırlanan turlar sayılmaz; "Bitir" ile erken bitirilen çalışma, çalışılan dakika kadar yazılır); görev, Görevler'de tik atılınca bitiş tarihiyle sayılır (`js/istatistik.js:176`). Tik atılınca, görevin sayaçla yapılmamış pomodoroları (tahmin eksi yapılan) bitiş gününe çalışma olarak eklenir; böylece toplam süre ve günlük ortalama da artar. Tik kaldırılınca yalnızca bu eklenenler silinir (`js/gorevler.js:379`). "Biten görevler" bölümü bitenleri bitiş gününe göre gruplar; her görevin yanında o göreve yazılan toplam süre durur (sayaçla çalışılanlar ve tik atılınca eklenenler) (`js/istatistik.js:206`). En altta onay soran "İstatistiği sıfırla" düğmesi (`js/istatistik.js:295`).
4. **Ayarlar** (`ayarlar.html`): süre ve günlük hedef formu, masaüstü bildirimi izni (`js/ayarlar.js:44`), eklenen dersleri silme, bütün veriyi JSON dosyası olarak indirme ve geri yükleme (`js/yedek.js:91`), verileri silme.

## Gereksinimler ve yerleri

| Gereksinim | Dosya ve satır |
|---|---|
| En az 3 sayfa, ortak menü | 4 sayfa (`index.html`, `gorevler.html`, `istatistik.html`, `ayarlar.html`); menü `index.html:69` |
| Anlamsal etiketler | `header` `37`, `nav` `69`, `main` `80`, `section` `81`, `article` `234`, `footer` `253` (`index.html`) |
| Görsellerde alt metni | `index.html:235` ve sonraki iki kart; sahnenin açıklaması `aria-label` ile `index.html:83` |
| meta viewport | `index.html:5` |
| Form ve HTML doğrulama nitelikleri | `gorevler.html:50`; `required` ve `minlength` `53`, `required` seçim `61`, `type="date"` `78`; ayarlarda `type="number"`, `min`, `max` `ayarlar.html:56` |
| JS ile form doğrulama, preventDefault | kurallar `js/gorevler.js:34`, `preventDefault` `485`; `js/ayarlar.js:59` |
| Hata mesajı alanın yanında, başarı mesajı | hata `js/gorevler.js:19`; başarı `gorevler.html:101` ve `ayarlar.html:93` |
| Tek CSS dosyası, `:root` değişkenleri | `css/style.css:16` |
| Grid | `css/style.css:1374` (`.karistirici`), `1556` (`.tur__liste`), `1917` (`.gorev`), `2119` (`.ozet__liste`) |
| Flexbox | `css/style.css:182` (menü), `1362` (`.sesler__ust`), `936` (`.sayac-dugmeleri`) |
| En az 2 kırılma noktası | `css/style.css:2549` (640px, tablet), `2590` (760px altı, hamburger menü), `2665` (960px, masaüstü: sahne tam ekran) |
| Mobil menü | CSS `css/style.css:238`, `2590`; JS `js/ortak.js:448` |
| Geçiş ve animasyon | logo animasyonu `css/style.css:160`, video geçişi `594`, bildirimin kayarak gelmesi `491` |
| :hover ve :focus | `css/style.css:316` (`.dugme:hover`), `116` (`.atla:focus`), `384` (form alanları) |
| addEventListener, 3+ olay türü | `submit` `js/gorevler.js:484`, `focusout` `528`, `change` `533`, `click` `537`, `input` `558`, `keydown` `js/oda.js:362` |
| JSON'dan ve diziden createElement | görev satırı `js/gorevler.js:130`, gruplar `242`; ders seçenekleri `data/oda.json`'dan `298`; ortak yardımcı `js/ortak.js:289` |
| Arama ve filtre | `js/gorevler.js:121` (arama, ders, durum); arama kutusu `gorevler.html:109` |
| classList | `js/ortak.js:454` (menü), `js/gorevler.js:134` (biten görev) |
| fetch + async/await | `data/oda.json` `js/ortak.js:262`; dış API `js/radyo.js:31` (Radio Browser, anahtarsız) |
| Yükleniyor ve hata durumu | `js/ortak.js:322`; kullanıldığı yer `js/gorevler.js:628`, `js/istatistik.js:279` |
| localStorage | okuma `js/ortak.js:67`, yazma `77`: ayarlar, görevler, çalışma geçmişi, sayaç durumu, ses seviyeleri, eklenen dersler, çalışırken alınan notlar, bildirim tercihi (`js/ayarlar.js:50`), radyo istasyonu (`js/radyo.js:186`) |
| Güvenlik: textContent, innerHTML yok | Bütün metinler `textContent` ile yazılır; projede `innerHTML` kullanılmaz. Görev adına HTML kodu yazmak denendi, düz metin olarak göründü. Dış API'den gelen istasyon adları da `textContent` ile yazılır (`js/radyo.js:74`). |

## Nasıl çalışıyor (kısa)

- **Sayaç** (`js/oda.js:20`): kalan süre "bitiş anı - şimdi" diye hesaplanır. Durum localStorage'da tutulduğu için başka sayfaya geçip dönünce sayaç kaldığı yerden devam eder; sayfa kapalıyken süre dolduysa açılınca çalışma kaydedilir.
- **İki sekme ve geç dönüş** (`js/ortak.js:202`): Süresi dolan turu, o an hangi sayfa açıksa o bitirir ve kaydeder. Site iki sekmede açıksa ikisi de aynı kaydı izler (`storage` olayı) ve biten çalışma yalnızca bir kez yazılır. Sayfa kapalıyken biten çalışma, sayfanın açıldığı ana değil gerçekten bittiği ana kaydedilir. Kimse yokken yeni çalışma kendiliğinden başlamaz; yoksa yapılmamış çalışma istatistiğe girerdi.
- **Kalan süre her sayfada** (`js/ortak.js:418`): Sayaç çalışırken öbür sayfaların üst çubuğunda kalan süre görünür, tıklayınca odaya döner. İzin verilirse, sekme arkadayken süre dolunca masaüstü bildirimi çıkar (`js/ortak.js:373`).
- **Yedek yükleme** (`js/yedek.js:65`): Dosyaya güvenilmez. Yalnızca bilinen alanlar, beklenen tür ve uzunluktaysa alınır; bozuk kayıtlar atlanır ve sayısı kullanıcıya söylenir.
- **Bozuk kayıt ve yavaş internet:** localStorage'daki veri okunurken türü ve aralığı denetlenir, bozuk kayıt sayfayı çökertmez (`js/ortak.js:89`). Google Fonts sayfayı bekletmez: `media="print"` ile yüklenir, `js/ortak.js:15` devreye alır.
- **Dosyadan açma:** `index.html` çift tıklanarak açılırsa tarayıcı `fetch` ile yerel dosya okumaya izin vermez. Site bunu ekranda açıklar ve yine çalışır; Görevler'de "Diğer" dersi ve kullanıcının eklediği dersler kullanılabilir. Tam sürüm için VS Code Live Server gerekir.
- **Piksel sahne** (`js/sahne.js`): Sahnenin her hâli ayrı bir resim (344 × 192): `img/oda-bekleme.png` (sayaç başlamadı: kız yatakta telefona bakıyor, kedi sandalyede uyuyor), `img/oda-gece-kiz.png` (kız çalışıyor, kedi yatakta), `img/oda-mola.png` (mola: şafak, kız başını masaya koymuş, kedi uyuyor; mola videosunun son karesinden küçültüldü). Canvas resimlerle aynı boyda; CSS onu `image-rendering: pixelated` ile büyütür (`css/style.css:582`). Dar ekranda sahne ekrana sığacak kadar büyür: genişliği görünür yüksekliğe göre hesaplanır (`css/style.css:574`). Geniş ekranda (960px ve üstü) sahne tam ekran olur: `object-fit: cover` ile görünür alanın tamamını kaplar, oran tutmazsa kenarlardan biraz kesilir; menü sahnenin üstünde yarı saydam durur (`css/style.css:2668`).
  - Resimler bir Promise içinde yüklenir (`js/sahne.js:223`); biri yüklenemezse sahnenin açıklamasına hata yazılır.
  - `oda.js` sayaç değişince `sahneDurumu()` çağırır (`js/sahne.js:197`). Yeni resim eskisinin üstüne her karede biraz daha opak çizilir: oturmak 1,2 saniye, şafak 2,4 saniye sürer (`js/sahne.js:162`, `174`).
  - **Bekleme döngüsü:** Sayaç başlamadan önce resmin üstünde döngü hâlinde bir video oynar (`index.html:84`, `img/video/bekleme-dongu-1440.webm`, 2560 × 1440): kız yatakta telefona bakıyor, kedi sandalyede uyuyor. İki PixVerse videosu birleştirildi: oda, 4K'ya büyütülmüş bir videodan; kız, yüzü bozulmasın diye 720p videodan alınıp 2 kat büyütüldü ve keskinleştirildi (yüz ve saç bölgesi daha güçlü). İki video OpenCV ile hizalandı, kız bölgesi yumuşak kenarlı bir maskeyle odaya yerleştirildi. Filigran ve monitör kodla temizlendi, kadraj geçiş videosuna hizalandı.
  - **Başlat geçişi:** Çalışma başlamadıysa kız yatakta bekler; "Çalışma" türüne tıklamak tek başına sahneyi değiştirmez. Başlat'a basınca kız yataktan kalkıp masaya oturur, kedi yatağa geçer (`index.html:85`, `img/video/basla-gecis-1440.webm`, 8 sn). Video bir kez ve tamamı oynar; bitince (`ended`) gece döngüsü başlar. "Molayı atla" ya da otomatik başlayan çalışma moladan doğrudan masaya geçer, bu video oynamaz (`js/oda.js:117`). Geçişteki küçük yapay zekâ bozulmaları bilerek bırakıldı.
  - **Gece döngüsü:** Çalışırken resmin tam üstünde döngü hâlinde bir video oynar (`index.html:86`, `img/video/gece-dongu-1440.webm`, 2560 × 1440). Video PixVerse ile `img/oda-gece-kiz.png` resminden üretildi; ilk karesi resimle aynı olduğu için belirmesi fark edilmez. `videoyuGuncelle()` (`js/sahne.js:59`) iki döngü videosunu yönetir: bekleme videosunu sayaç başlamadan, gece videosunu yalnızca çalışma sırasında gösterip oynatır, başka bir duruma geçince yavaşça gizler ve durdurur. Hareket azaltma tercihi açıksa video hiç oynamaz.
  - **Mola videoları:** Mola başlayınca geçiş videosu bir kez oynar: yağmur diner, şafak söker, kız gerinip başını masaya koyar, kedi kıvrılıp uyur (`index.html:87`, `img/video/mola-gecis-1080.webm`). Video bitince (`ended` olayı) üstünde nefes döngüsü belirir ve molanın sonuna kadar döner: kızın sırtı ve kedi yavaşça inip kalkar (`index.html:88`, `img/video/mola-nefes-1440.webm`, 2560 × 1440). Döngünün sonu ilk karelerle yarım saniye karıştırıldığı için başa dönüş görünmez. `molaVideosunuGuncelle()` (`js/sahne.js:111`) ve `donguyuBaslat()` (`js/sahne.js:134`) bu sırayı yönetir. Sayfa mola sırasında açılırsa geçiş atlanır, doğrudan döngü başlar.
  - **Videoların yüklenmesi** (`js/sahne.js:143`): Beş video birden inmez. Önce ekrandaki video iner, birazdan gerekecek olanlar arkada hazırlanır. Telefonda 720p kopyalar iner (`js/sahne.js:233`). Hareket azaltma açıksa hiç video inmez. Videolar inerken hat dolu olduğu için öbür sayfalar geç açılıyordu; artık `rel="prefetch"` ile önceden alınıyorlar (`index.html:16`), videolar onlar inince başlıyor (`js/sahne.js:276`).
  - **Video boyutu:** Beş video ffmpeg ile VP9 (crf 30) olarak yeniden sıkıştırıldı: toplam 142 MB'tan 17 MB'a indi, çözünürlük ve kare sayısı aynı kaldı. Telefon için 720p kopyaları PyAV ile üretildi: beşi toplam 6,6 MB.
  - Kız ve kedi bu proje için üretildi; bir oyunun ya da yayının karakteri değildir.
- **Aklıma geldi** (`js/notlar.js`): Çalışırken akla gelen şey paneldeki tek satıra yazılır (`index.html:171`), molada "Çalışırken aklına gelenler" kartında çıkar (`js/notlar.js:31`). Boş not alanın altında hata verir. Tur biterken yarım kalan yazı da kaydedilir. Her not silinebilir ya da "Görev yap" ile Görevler formuna aktarılır (`js/gorevler.js:231`); görev eklenince not silinir. Notlar yedeğe girer.
- **Kediyi sev** (`js/kedi.js:9`): Kediye tıklayınca piksel bir kalp çıkar ve kedi mırlar. Kedinin üstünde görünmez bir düğme durur (`index.html:92`), klavyeyle de çalışır. Yeri resmin yüzdesi olarak yazıldığı için her ekranda kediye denk gelir (`css/style.css:648`); geçiş videolarında kedi yürüdüğü için gizlenir. Mırlama da ses dosyası değildir, gürültüden üretilir (`js/ses.js:133`).
- **Sesler** (`js/ses.js:41`): ses dosyası yok. Rastgele sayılarla dolu bir arabellek beyaz gürültüdür; filtreden geçince yağmura, yavaşça açılıp kısılınca rüzgâra, kalın uğultu ve rastgele tıklamalarla şömineye benzer. Ses kapalıyken bir çubuk oynatılınca sesler kendiliğinden açılır. Saat, iki saniyelik döngüde bir tik ve bir tak çalar; başta kapalıdır ve yalnızca çalışma sürerken duyulur (`js/ses.js:120`). Zilin düzeyi ayrı bir çubukla ayarlanır, "Zili dene" ile dinlenir; öbür sayfalarda da aynı düzeyde çalar (`js/ses.js:156`). Zil iki sinüs tonudur (`js/ses.js:162`).
- **Grafik** (`js/istatistik.js:38`): kütüphane yok; SVG çubukları `createElementNS` ile tek tek çizilir. Süre çubuğun üstünde yazar; bir güne dokununca o günün süresi altta görünür.
- **Logo** (`img/logo-kedi.png`, `css/style.css` `.logo__kedi`): PixelLab ile üretilen 32×32 piksel kedi; 32 karelik animasyonda kuyruğunu sallar ve bir kez göz kırpar. Kuyruk Python ile yeniden çizildi: kökü sabit durur, dalga kökten uca gecikmeyle ilerler. Kareler tek bir yatay resimde yan yana durur; CSS `steps(32)` animasyonu arka planı kare kare kaydırır (JS yok). Hareket azaltma açıksa kedi durur. Sekme simgesi ilk karedir (`img/logo-ikon.png`).
- **Kedi patisi imleç** (`css/style.css:46`, `268`): Fare imleci PixelLab ile üretilen 32×32 piksel bir kedi patisi (`img/pati.png`); CSS'e PNG olarak gömülü. Düğme ve linklerde patinin dış kenarı amber olur, basılı tutarken pati dikeyde sıkışır ve parmak uçlarından dört küçük tırnak çıkar (`css/style.css:284`). Bu iki hâl orijinal patiden Python ile üretildi. Tıklama noktası patinin üst ortası. Yazı alanlarında normal yazı imleci kalır; tarayıcı özel imleci desteklemezse normal imleç görünür.
- **Lofi radyo** (`js/radyo.js`): Oda sayfasının üst çubuğundaki nota ikonuna basınca altında küçük bir panel açılır (`index.html:43`, `js/radyo.js:161`, `css/style.css:1420`); dışarı tıklayınca ya da Escape'e basınca kapanır, radyo çalmaya devam eder. Çalarken ikon amber yanar ve küçük çubuklar oynar. "Radyoyu aç"a ilk basışta Radio Browser API'sinden "lofi" etiketli istasyonlar istenir (`js/radyo.js:31`). Sunuculardan biri 10 saniyede yanıt vermezse sıradaki denenir. Yalnızca https yayınlar alınır, adında lofi, chill, study geçenler öne konur (`js/radyo.js:48`). Yayın bir `<audio>` ile çalınır; açılmazsa ya da 12 saniyede başlamazsa sıradaki istasyona geçilir (`js/radyo.js:96`). Yüklenirken "Lofi radyolar aranıyor…", hata olursa "Tekrar dene" düğmesi görünür.
- **Küçük pencere** (`js/kucukpencere.js`): Panelin pencere simgeli düğmesi odanın minyatürünü her şeyin üstünde duran küçük bir pencerede açar. İçinde odanın canlı videosu, kalan süre, seçili görev ve tur noktaları var; oradan sayaç durdurulur, mola atlanır, not alınır, kedi sevilir. Tur bitince çerçeve üç kez parlar. Tarayıcının Document Picture-in-Picture API'si kullanılır (Chrome ve Edge); desteklemeyen tarayıcılarda düğme hiç görünmez. Küçük pencere kendisi saymaz: yazıları ana sayfadan okur, düğmeleri ana sayfadakilere basar (`js/kucukpencere.js:226`). Zamanlayıcısı küçük pencereye aittir, çünkü tarayıcı arkada kalan sekmenin zamanlayıcılarını yavaşlatır. Videolar iki `<video>` arasında yumuşak geçişle değişir (`js/kucukpencere.js:166`). Pencere boyutuna göre düzen de değişir (`css/style.css:1191`). Sitenin stil dosyaları yeni pencereye de bağlanır (`js/kucukpencere.js:33`).

### Oturum kurulumu

Başlatmadan önce çalışma, kısa mola, uzun mola süresi ve uzun molanın kaç pomodoroda bir geleceği seçilir (`index.html:107`, `js/oda.js:217`, `247`). Elle yazılan süreler JavaScript ile, Ayarlar sayfasıyla aynı kurallara göre denetlenir (`js/ortak.js:53`); çalışma 10–90, kısa mola 1–15, uzun mola 5–45 dakika, tur sayısı 2–8 olmalı, hata alanın altında görünür. Çalışma bitince mola kendiliğinden başlar (`js/ortak.js:202`); istenirse mola bitince çalışma da kendiliğinden başlar. Yarıda duran bir tur varken süre değiştirilirse o tur bozulmaz, yeni süre sıradaki turda geçerli olur. Yarıda kalan tur sıfırlanırsa ya da tür değiştirilirse "Geri al" ile kaldığı yere dönülür. Üç saatten uzun aradan sonra turlar 1'den başlar. Sayaç çalışırken kurulum gizlenir. Sayaç çalışma ve molaları bu sırayla kendisi yürütür; panelde "Tur 2 / 4" gibi hangi turda olunduğu yazar. Tür, paneldeki Çalışma, Kısa mola ve Uzun mola düğmeleriyle elle de seçilebilir (`index.html:159`, `css/style.css:761`, `js/oda.js:44`, `395`). Çalışırken "Sıfırla"nın yerinde "Bitir" durur: en az 10 dakika çalışıldıysa geçen süreyi geçmişe ve göreve yazar, molaya geçer; "Geri al" ile kaldığı yerden sürer (`js/oda.js:127`, `js/oda.js:146`). Molada aynı yere "Molayı atla" düğmesi gelir (`js/oda.js:117`).

**Kontrol paneli:** Sayaç, tür seçimi ve düğmeler küçük bir panelde (`index.html:153`, `css/style.css:701`). Geniş ekranda (960px ve üstü) panel resmin sağ alt köşesinde, yatağın altındaki zemine binen ince bir şerit olur; kız ve kedi açıkta kalır; daha dar ekranlarda resmin hemen altında durur. Hangi göreve çalışıldığı sayacın üstündeki satırda hep yazar, tıklayınca seçim açılır (`js/oda.js:303`). Süre ayarları, görev seçimi ve günlük sayı ayar simgeli düğmeyle açılan çekmecede (`index.html:106`, `css/style.css:1226`). Ekrana sığmazsa çekmecenin içi kayar. Düğme `aria-expanded` ile açık/kapalı durumunu bildirir; açılınca odak çekmeceye geçer, Esc çekmeceyi kapatır (`js/oda.js:346`, `357`).

**Paneli taşıma** (`js/tasima.js`): Geniş ekranda panelin sol kenarındaki noktalı tutamak (`index.html:154`) fareyle ya da parmakla sürüklenir; Pointer Events ile yazıldı, kütüphane yok. Tutamak bir düğme olduğu için Tab ile seçilip ok tuşlarıyla 20px taşınabilir; Home ya da çift tıklama paneli köşeye döndürür. Panel sağ alt köşeye göre konumlandığı için çekmece her yerde yukarı açılır; sahneden ve üstteki menüden taşmaması için konum sınırlanır (`sinirla()`). Konum kaydedilmez; sayfa yenilenince panel varsayılan köşeye döner. Dar ekranda panel resmin altında durduğu için tutamak gizlidir.

## Veri

`data/oda.json`: ders listesi (ad ve renk) ve mola önerileri.

[Radio Browser API](https://www.radio-browser.info): dünyadaki internet radyolarının ücretsiz listesi, anahtar gerektirmez. Lofi radyo istasyonları buradan gelir; müzik indirilmez, istasyonların kendi canlı yayını çalınır.

## Tasarım

- **Fikir:** cyberpunk "lofi" çalışma odası; piksel sanat, gece, neon şehir. Renkler masa lambasından alındı ("Lamba" paleti): zemin koyu kahve-mor (#16101C), ana vurgu lambanın amber ışığı (#F2B27A), ikinci vurgu lavanta (#A99BF5; mola ve seçili öğeler). Renkler `css/style.css:16` içindeki `:root` değişkenlerinde.
- **Yazı tipi:** Chakra Petch (Google Fonts) menü ve metinlerde; köşeli harfleri cyberpunk havasına uyuyor ama okunaklı. Sayaç paneli, mini pencere ve görevlerdeki pomodoro sayıları Jersey 10 (Google Fonts) ile piksel yazılır; Pixelify Sans'ta 2 ile 5 karıştığı için o yalnızca logoda kaldı (`css/style.css:697`). Hepsi Türkçe harfleri destekliyor. Sahnedeki tabela yazıları resmin parçası.
- **İmza an:** Başlamadan önce kız yatakta telefonuna bakıyor, kedi sandalyede uyuyor. "Başlat"a basınca kız kalkıp masaya oturuyor, kedi yatağa geçiyor. Mola başlayınca şafak vuruyor.
- Hareketi azaltma tercihi açıksa sahne tek kare olarak çizilir, resimler geçişsiz değişir.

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

- **Kod ve metinler:** HTML, CSS, JavaScript ve bu README, Anthropic'in **Claude Code** aracıyla (Claude Opus modelleri) birlikte yazıldı. Konu, özellikler, sahne akışı ve tasarım tercihleri öğrenciye aittir.
- **Tasarım planı:** Claude Code'un **frontend-design** ve **ui-ux-pro-max** eklentilerinden yararlanıldı (yerleşim ve renk paleti).
- **Piksel görseller:** oda, kız ve kedi resimleri, logo kedisi ve pati imleci **PixelLab** ile üretildi; bir kısmı Python ile düzenlendi (imlecin basılı hâli ve tırnakları gibi).
- **Videolar:** sayfadaki beş video (bekleme, başlangıç, çalışma, mola geçişi, mola döngüsü) **PixVerse** ile üretildi; filigran temizleme, hizalama, birleştirme ve keskinleştirme Claude Code'un yazdığı Python ve OpenCV betikleriyle yapıldı.

Her JavaScript dosyasının başında ne yaptığını anlatan Türkçe açıklama var.
