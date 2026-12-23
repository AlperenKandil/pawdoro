/*
 * sahne.js – Piksel oda. Sahnenin her hâli ayrı bir resimdir (PixelLab ile üretildi):
 *   bos     : img/oda-bekleme.png   sayaç başlamadı; kız yatakta telefona bakıyor, kedi sandalyede uyuyor
 *   calisma : img/oda-gece-kiz.png  kız masada yazıyor, kedi yatakta oturuyor
 *   mola    : img/oda-mola.png      şafak; kız başını masaya koymuş, kedi uyuyor
 * Durum değişince yeni resim eskisinin üstünde yavaşça belirir (çapraz geçiş).
 * Sayaç başlamadan önce ve çalışma sırasında resmin üstünde döngü hâlinde bir video
 * oynar (videoyuGuncelle). Başlat'a basınca önce başlangıç videosu bir kez oynar (kız
 * yataktan kalkıp masaya oturur, kedi yatağa geçer), bitince çalışma döngüsü başlar.
 * Mola başlayınca ikinci bir video bir kez oynar (kız gerinip başını koyar, kedi
 * kıvrılır), ardından nefes alma döngüsü başlar (molaVideosunuGuncelle).
 * Kütüphane yok. Canvas resimlerle aynı boyda (344 × 192); CSS onu
 * "image-rendering: pixelated" ile büyütür, pikseller keskin kalır.
 */

const SAHNE = { g: 344, y: 192 };

const RESIMLER = {
  bos: 'img/oda-bekleme.png',
  calisma: 'img/oda-gece-kiz.png',
  mola: 'img/oda-mola.png'
};

// Ekran okuyucuya sahnede o an ne olduğunu söyler
const ACIKLAMALAR = {
  bos: 'Gece odası: kız yatakta telefonuna bakıyor, kedi sandalyede uyuyor.',
  calisma: 'Yağmurlu gece: kız masada bilgisayarda çalışıyor, kedi yatağın üstünde.',
  mola: 'Şafak: kız başını masaya koymuş dinleniyor, kedi yatakta uyuyor.'
};

// Geçiş süreleri (saniye): oturmak kısa, şafağın doğması uzun sürer
const GECIS_SURESI = { bos: 1.2, calisma: 1.2, mola: 2.4 };

const Sahne = {
  kalem: null,
  resimler: {},          // durum adı → Image
  hazir: false,
  videoIzni: false,   // öbür sayfalar önbelleğe inene kadar video istenmez
  hareketYok: false,
  durum: 'bos',          // şu an gösterilen (ya da geçilen) durum
  onceki: 'bos',         // geçişte altta kalan durum
  gecis: 1,              // 0 → 1: yeni resmin görünürlüğü
  video: null,           // çalışma sahnesinin döngü videosu
  videoZamanlayici: 0,
  beklemeVideo: null,    // sayaç başlamadan önceki döngü videosu
  beklemeZamanlayici: 0,
  baslaVideo: null,      // Başlat'a basınca bir kez oynayan geçiş videosu
  baslaZamanlayici: 0,
  molaVideo: null,       // molanın bir kez oynayan geçiş videosu
  molaDongu: null,       // geçişten sonra dönen nefes videosu
  molaZamanlayici: 0,
  hazirlaZamanlayici: 0,
  kare: 0                // geçişin requestAnimationFrame numarası
};

// Döngü videoları: bekleme videosu sayaç başlamadan, gece videosu çalışırken görünür.
// Durum değişince biri yavaşça kaybolur, diğeri belirir (CSS opacity geçişi).
// eski: bir önceki durum. Bekleme → çalışma geçişinde önce başlangıç videosu oynar.
function videoyuGuncelle(eski) {
  if (!Sahne.videoIzni) return;
  donguVideosunuAyarla(Sahne.beklemeVideo, 'bos', 'beklemeZamanlayici');
  const basla = Sahne.baslaVideo;
  if (basla && eski === 'bos' && Sahne.durum === 'calisma' && !Sahne.hareketYok) {
    clearTimeout(Sahne.baslaZamanlayici);
    basla.currentTime = 0;
    basla.play().catch(calismaDongusunuBaslat);   // oynatılamazsa doğrudan döngüye geç
    basla.classList.add('oynuyor');
    return;   // gece döngüsü, geçiş videosu bitince başlar
  }
  baslaVideosunuGizle();
  donguVideosunuAyarla(Sahne.video, 'calisma', 'videoZamanlayici');
}

// Başlangıç videosu bitti: gece döngüsü onun üstünde belirir, sonra geçiş videosu kapanır
function calismaDongusunuBaslat() {
  if (Sahne.durum !== 'calisma') return;
  Sahne.video.currentTime = 0;
  donguVideosunuAyarla(Sahne.video, 'calisma', 'videoZamanlayici');
  baslaVideosunuGizle();
}

function baslaVideosunuGizle() {
  const basla = Sahne.baslaVideo;
  if (!basla || !basla.classList.contains('oynuyor')) return;
  clearTimeout(Sahne.baslaZamanlayici);
  // Üstteki video tam belirene kadar bekle, sonra gizle ve durdur
  Sahne.baslaZamanlayici = setTimeout(() => {
    basla.classList.remove('oynuyor');
    // Aynı zamanlayıcıda tutulur: Başlat'a yeniden basılırsa bu durdurma da iptal olur
    Sahne.baslaZamanlayici = setTimeout(() => basla.pause(), 1300);
  }, 1300);
}

function donguVideosunuAyarla(video, durum, zamanlayici) {
  if (!video) return;
  const goster = Sahne.durum === durum && !Sahne.hareketYok;
  clearTimeout(Sahne[zamanlayici]);
  if (goster) {
    video.play().catch(() => {});   // oynatılamazsa sahnedeki resim görünmeye devam eder
    video.classList.add('oynuyor');
  } else {
    video.classList.remove('oynuyor');
    // Kaybolma geçişi bitince durdur, boşuna işlemci harcamasın
    Sahne[zamanlayici] = setTimeout(() => video.pause(), 1300);
  }
}

// Mola videoları: mola başlayınca geçiş videosu baştan bir kez oynar (kız gerinip
// başını koyar). Bitince nefes döngüsü onun üstünde belirir ve molanın sonuna kadar
// döner. ilk: sayfa mola sırasında açıldıysa geçiş atlanır, doğrudan döngü başlar.
function molaVideosunuGuncelle(ilk) {
  if (!Sahne.videoIzni) return;
  const gecis = Sahne.molaVideo;
  const dongu = Sahne.molaDongu;
  if (!gecis || !dongu) return;
  const goster = Sahne.durum === 'mola' && !Sahne.hareketYok;
  clearTimeout(Sahne.molaZamanlayici);
  if (goster) {
    if (ilk) {
      donguyuBaslat();
    } else {
      dongu.classList.remove('oynuyor');
      gecis.currentTime = 0;
      gecis.play().catch(() => {});   // oynatılamazsa sahnedeki resim görünür
      gecis.classList.add('oynuyor');
    }
  } else if (gecis.classList.contains('oynuyor') || dongu.classList.contains('oynuyor')) {
    gecis.classList.remove('oynuyor');
    dongu.classList.remove('oynuyor');
    Sahne.molaZamanlayici = setTimeout(() => { gecis.pause(); dongu.pause(); }, 1300);
  }
}

function donguyuBaslat() {
  if (Sahne.durum !== 'mola') return;
  Sahne.molaDongu.currentTime = 0;
  Sahne.molaDongu.play().catch(() => {});
  Sahne.molaDongu.classList.add('oynuyor');
}

// Beş video birden inmesin: HTML'de hepsi preload="none". Yalnızca o an görünen video
// iner; birazdan gerekecek olanlar kısa bir beklemeden sonra arkada hazırlanır.
function siradakiVideolariHazirla() {
  if (!Sahne.videoIzni) return;
  // Veri tasarrufu açıksa önceden indirme yapılmaz, video gerekince iner
  if (Sahne.hareketYok || (navigator.connection && navigator.connection.saveData)) return;
  const siradaki = {
    bos: [Sahne.baslaVideo, Sahne.video],
    calisma: [Sahne.molaVideo, Sahne.molaDongu],
    mola: [Sahne.molaDongu, Sahne.video]
  }[Sahne.durum];
  clearTimeout(Sahne.hazirlaZamanlayici);
  Sahne.hazirlaZamanlayici = setTimeout(() => {
    siradaki.forEach((video) => {
      if (!video || video.preload === 'auto') return;
      video.preload = 'auto';
      if (video.paused && video.readyState === 0) video.load();
    });
  }, 1500);
}

function ciz() {
  if (!Sahne.hazir) return;
  const k = Sahne.kalem;
  k.globalAlpha = 1;
  k.drawImage(Sahne.resimler[Sahne.onceki], 0, 0);
  if (Sahne.gecis > 0) {
    k.globalAlpha = Sahne.gecis;
    k.drawImage(Sahne.resimler[Sahne.durum], 0, 0);
    k.globalAlpha = 1;
  }
}

function guncelle(sn) {
  if (Sahne.gecis < 1) {
    Sahne.gecis = Math.min(1, Sahne.gecis + sn / GECIS_SURESI[Sahne.durum]);
    if (Sahne.gecis >= 1) Sahne.onceki = Sahne.durum; // geçiş bitti, artık tek resim var
  }
}

// Resimler arası geçişi kare kare çizer, geçiş bitince durur
function gecisiCiz() {
  cancelAnimationFrame(Sahne.kare);
  let onceki = performance.now();
  function kare(simdi) {
    guncelle(Math.max(0, Math.min(0.05, (simdi - onceki) / 1000)));   // ilk karede fark eksi çıkabilir
    onceki = simdi;
    ciz();
    if (Sahne.gecis < 1) Sahne.kare = requestAnimationFrame(kare);
  }
  Sahne.kare = requestAnimationFrame(kare);
}

/* ---------- Dışarıya açık işlevler ---------- */

// oda.js sayaç değişince çağırır. ilk: sayfa açılırken (geçişsiz yerleştir)
function sahneDurumu(yeni, ilk) {
  if (!RESIMLER[yeni]) return;
  document.getElementById('sahne').setAttribute('aria-label', ACIKLAMALAR[yeni]);
  document.getElementById('kedi').dataset.yer = yeni;   // tıklanabilir alan kediyle gelsin (kedi.js)
  if (ilk || Sahne.hareketYok) {
    Sahne.durum = yeni;
    Sahne.onceki = yeni;
    Sahne.gecis = 1;
    ciz();
    videoyuGuncelle();
    molaVideosunuGuncelle(ilk);
    siradakiVideolariHazirla();
    return;
  }
  if (yeni === Sahne.durum) return;
  const eski = Sahne.durum;
  // Geçiş yarıdaysa, o an daha çok görünen resimden devam et
  Sahne.onceki = Sahne.gecis >= 0.5 ? Sahne.durum : Sahne.onceki;
  Sahne.durum = yeni;
  Sahne.gecis = 0;
  gecisiCiz();
  videoyuGuncelle(eski);
  molaVideosunuGuncelle(false);
  siradakiVideolariHazirla();
}

function resimYukle(adres) {
  return new Promise((tamam, hata) => {
    const resim = new Image();
    resim.onload = () => tamam(resim);
    resim.onerror = () => hata(new Error(adres + ' yüklenemedi'));
    resim.src = adres;
  });
}

// Telefonda 1440p'nin farkı görünmez: dokunmatik dar ekranda 720p kopyalar iner. Bilgisayarda pencere daralsa da büyükler kalır
function kucukVideolariSec() {
  if (!window.matchMedia('(max-width: 759px) and (pointer: coarse)').matches) return;
  document.querySelectorAll('.sahne-video').forEach((video) => {
    video.src = video.getAttribute('src').replace(/-(1440|1080)\.webm/, '-720.webm');
  });
}

async function sahneyiBaslat() {
  kucukVideolariSec();
  const tuval = document.getElementById('sahne');
  tuval.width = SAHNE.g;
  tuval.height = SAHNE.y;
  Sahne.kalem = tuval.getContext('2d');
  Sahne.kalem.imageSmoothingEnabled = false;
  Sahne.hareketYok = hareketAzaltilsinMi();
  Sahne.video = document.getElementById('sahne-video');
  Sahne.beklemeVideo = document.getElementById('bekleme-video');
  Sahne.baslaVideo = document.getElementById('basla-video');
  Sahne.baslaVideo.addEventListener('ended', calismaDongusunuBaslat);
  Sahne.molaVideo = document.getElementById('mola-video');
  Sahne.molaDongu = document.getElementById('mola-dongu');
  Sahne.molaVideo.addEventListener('ended', donguyuBaslat);

  try {
    const adlar = Object.keys(RESIMLER);
    const yuklenen = await Promise.all(adlar.map((ad) => resimYukle(RESIMLER[ad])));
    adlar.forEach((ad, i) => { Sahne.resimler[ad] = yuklenen[i]; });
    Sahne.hazir = true;
  } catch (hata) {
    tuval.setAttribute('aria-label', 'Oda resmi yüklenemedi: ' + hata.message);
    return;
  }

  ciz();
  await sayfalariBekle();
  Sahne.videoIzni = true;
  videoyuGuncelle();
  molaVideosunuGuncelle(true);
  siradakiVideolariHazirla();
}

// index.html'deki prefetch bağlantılarının inmesini bekler, en çok 3 saniye. Videolar aynı
// anda başlasaydı hattı doldurur, menüden geçilen sayfa saniyelerce beklerdi.
async function sayfalariBekle() {
  const baglantilar = [...document.querySelectorAll('link[rel="prefetch"]')];
  if (!baglantilar.length || !baglantilar[0].relList.supports('prefetch')) return;
  const son = performance.now() + 3000;
  while (performance.now() < son && baglantilar.some((b) => !performance.getEntriesByName(b.href).length)) {
    await new Promise((tamam) => setTimeout(tamam, 50));
  }
}
