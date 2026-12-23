/*
 * radyo.js – Lofi radyo. İstasyon listesi Radio Browser API'sinden gelir
 * (https://www.radio-browser.info, ücretsiz, anahtar gerektirmez).
 *
 * Akış:
 *   1. "Radyoyu aç"a ilk basışta API'den "lofi" etiketli istasyonlar istenir (fetch + async/await).
 *   2. Yalnızca https yayınlar alınır; adında lofi, chill, study geçenler öne konur.
 *   3. Seçili istasyon bir <audio> öğesiyle çalınır. Yayın açılmazsa sıradakine geçilir.
 *   4. Hangi istasyonun çaldığı ve ses düzeyi localStorage'da hatırlanır.
 *
 * Güvenlik: İstasyon adları dışarıdan geldiği için ekrana yalnızca textContent ile yazılır.
 */

// API'nin birkaç eş sunucusu var; biri yanıt vermezse sıradakine geçilir
const RADYO_SUNUCULARI = ['de1', 'de2', 'fi1'];
const RADYO_SORGUSU = '/json/stations/bytag/lofi?hidebroken=true&order=clickcount&reverse=true&limit=60';
const RADYO_AZAMI = 15;   // listede tutulacak istasyon sayısı

const Radyo = {
  istasyonlar: [],
  sira: 0,
  caliyor: false,
  deneme: 0,              // art arda açılamayan yayın sayısı
  bekleme: 0,             // yayın 12 saniyede başlamazsa sıradakine geçme zamanlayıcısı
  oynatici: new Audio(),
  kayit: { sira: 0, ses: 50 }
};

/* ---------- İstasyonları getir ---------- */

async function istasyonlariGetir() {
  let sonHata = null;
  for (const sunucu of RADYO_SUNUCULARI) {
    try {
      const yanit = await fetch('https://' + sunucu + '.api.radio-browser.info' + RADYO_SORGUSU, {
        signal: AbortSignal.timeout(10000)
      });
      if (!yanit.ok) throw new Error('HTTP ' + yanit.status);
      return istasyonlariSec(await yanit.json());
    } catch (hata) {
      sonHata = hata;   // bu sunucu olmadı, sıradakini dene
    }
  }
  throw new Error('Radyo listesi alınamadı (' + sonHata.message + ').');
}

// Ham listeden çalınabilecek ve konuya uyan istasyonları seç
function istasyonlariSec(liste) {
  const konuyaUygun = /lo-?fi|chill|study|beats|hop|jazz/i;
  const gorulen = new Set();
  const uygun = liste.filter((ist) => {
    const ad = (ist.name || '').trim();
    const adres = ist.url_resolved || '';
    if (!ad || !adres.startsWith('https://') || gorulen.has(ad.toLowerCase())) return false;
    gorulen.add(ad.toLowerCase());
    return true;
  });
  // Adı konuya uyanlar önce gelir; kendi içlerinde API'nin sırası (en çok dinlenen) korunur
  uygun.sort((a, b) => Number(konuyaUygun.test(b.name)) - Number(konuyaUygun.test(a.name)));
  return uygun.slice(0, RADYO_AZAMI).map((ist) => ({
    ad: kisalt(ist.name.trim(), 48),
    adres: ist.url_resolved,
    ulke: ist.country || ''
  }));
}

// Bazı istasyonlar adına uzun etiket listesi yazıyor; ekranda kısa tut
function kisalt(metin, uzunluk) {
  return metin.length > uzunluk ? metin.slice(0, uzunluk - 1).trim() + '…' : metin;
}

/* ---------- Çalma ---------- */

function istasyonuYaz(metin) {
  document.getElementById('radyo-istasyon').textContent = metin;
}

function seciliIstasyon() {
  return Radyo.istasyonlar[Radyo.sira];
}

function istasyonuCal() {
  const ist = seciliIstasyon();
  if (!ist) return;
  istasyonuYaz(ist.ad + ' · bağlanıyor…');
  clearTimeout(Radyo.bekleme);
  Radyo.bekleme = setTimeout(yayinHatasi, 12000);   // bazı yayınlar hata vermeden takılı kalır
  Radyo.oynatici.src = ist.adres;
  Radyo.oynatici.play().catch((hata) => {
    // Tarayıcı izin vermediyse (sayfayla etkileşim yoksa) sıradakine geçmenin anlamı yok
    if (hata.name === 'NotAllowedError') radyoyuDurdur();
  });
}

// Yayın açılamadıysa sıradaki istasyona geç; hepsi denendiyse dur
function yayinHatasi() {
  clearTimeout(Radyo.bekleme);
  if (!Radyo.caliyor) return;
  Radyo.deneme++;
  if (Radyo.deneme >= Radyo.istasyonlar.length) {
    radyoyuDurdur();
    durumGoster(document.getElementById('radyo-durum'), 'hata',
      'Hiçbir radyo yayını açılamadı. İnternet bağlantını kontrol et.', radyoyuAc);
    return;
  }
  sonrakiIstasyon();
}

function sonrakiIstasyon() {
  if (!Radyo.istasyonlar.length) return;
  Radyo.sira = (Radyo.sira + 1) % Radyo.istasyonlar.length;
  kaydet();
  if (Radyo.caliyor) istasyonuCal();
  else istasyonuYaz('Sıradaki: ' + seciliIstasyon().ad);
}

async function radyoyuAc() {
  const durum = document.getElementById('radyo-durum');
  if (!Radyo.istasyonlar.length) {
    durumGoster(durum, 'yukleniyor', 'Lofi radyolar aranıyor…');
    try {
      Radyo.istasyonlar = await istasyonlariGetir();
    } catch (hata) {
      durumGoster(durum, 'hata', hata.message, radyoyuAc);
      return;
    }
    if (!Radyo.istasyonlar.length) {
      durumGoster(durum, 'hata', 'Şu an çalınabilecek bir lofi radyo bulunamadı.', radyoyuAc);
      return;
    }
    Radyo.sira = Radyo.kayit.sira % Radyo.istasyonlar.length;
  }
  durumGizle(durum);
  Radyo.caliyor = true;
  Radyo.deneme = 0;
  dugmeyiGuncelle();
  istasyonuCal();
}

function radyoyuDurdur() {
  Radyo.caliyor = false;
  clearTimeout(Radyo.bekleme);
  Radyo.oynatici.pause();
  Radyo.oynatici.removeAttribute('src');   // canlı yayını kes, arkada indirmeye devam etmesin
  Radyo.oynatici.load();
  dugmeyiGuncelle();
  const ist = seciliIstasyon();
  istasyonuYaz(ist ? 'Durdu: ' + ist.ad : 'Kapalı.');
}

function dugmeyiGuncelle() {
  const dugme = document.getElementById('radyo-cal');
  dugme.textContent = Radyo.caliyor ? 'Radyoyu kapat' : 'Radyoyu aç';
  dugme.setAttribute('aria-pressed', String(Radyo.caliyor));
  document.querySelector('.radyo').classList.toggle('caliyor', Radyo.caliyor);
  document.getElementById('radyo-ikon').classList.toggle('caliyor', Radyo.caliyor);
}

/* ---------- Üst çubuktaki açılır panel ---------- */

function paneliAyarla(acik) {
  const ikon = document.getElementById('radyo-ikon');
  document.getElementById('radyo-panel').hidden = !acik;
  ikon.setAttribute('aria-expanded', String(acik));
  if (acik) document.getElementById('radyo-cal').focus();
}

function paneliBagla() {
  const ikon = document.getElementById('radyo-ikon');
  const kap = document.getElementById('radyo-ust');
  ikon.addEventListener('click', () => paneliAyarla(ikon.getAttribute('aria-expanded') !== 'true'));
  // Dışarı tıklayınca ya da Escape'e basınca kapanır; radyo çalmaya devam eder
  document.addEventListener('click', (olay) => {
    if (ikon.getAttribute('aria-expanded') === 'true' && !kap.contains(olay.target)) paneliAyarla(false);
  });
  document.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape' && ikon.getAttribute('aria-expanded') === 'true') {
      paneliAyarla(false);
      ikon.focus();
    }
  });
}

/* ---------- Kayıt ---------- */

function kaydet() {
  Radyo.kayit.sira = Radyo.sira;
  depoyaYaz(DEPO.radyo, Radyo.kayit);
}

/* ---------- Başlat ---------- */

function radyoyuBaslat() {
  const cal = document.getElementById('radyo-cal');
  if (!cal) return;   // radyo yalnızca oda sayfasında var
  Radyo.kayit = Object.assign({ sira: 0, ses: 50 }, depodanOku(DEPO.radyo, {}));
  paneliBagla();

  const sesAyari = document.getElementById('radyo-ses');
  sesAyari.value = Radyo.kayit.ses;
  Radyo.oynatici.volume = Radyo.kayit.ses / 100;
  sesAyari.addEventListener('input', () => {
    Radyo.kayit.ses = Number(sesAyari.value);
    Radyo.oynatici.volume = Radyo.kayit.ses / 100;
    kaydet();
  });

  cal.addEventListener('click', () => {
    if (Radyo.caliyor) radyoyuDurdur();
    else radyoyuAc();
  });
  document.getElementById('radyo-sonraki').addEventListener('click', () => {
    if (!Radyo.istasyonlar.length) { radyoyuAc(); return; }
    Radyo.deneme = 0;
    sonrakiIstasyon();
  });

  // Yayın gerçekten başlayınca istasyon adını yaz
  Radyo.oynatici.addEventListener('playing', () => {
    clearTimeout(Radyo.bekleme);
    Radyo.deneme = 0;
    const ist = seciliIstasyon();
    istasyonuYaz(ist.ad + (ist.ulke ? ' · ' + ist.ulke : ''));
  });
  Radyo.oynatici.addEventListener('waiting', () => {
    if (Radyo.caliyor && seciliIstasyon()) istasyonuYaz(seciliIstasyon().ad + ' · yükleniyor…');
  });
  Radyo.oynatici.addEventListener('error', yayinHatasi);
}

document.addEventListener('DOMContentLoaded', radyoyuBaslat);
