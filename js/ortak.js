/*
 * ortak.js – Pawdoro'nun bütün sayfalarının paylaştığı kod.
 * - localStorage: ayarlar, görevler, çalışma oturumları, sayaç durumu
 * - Süresi dolan turu bitirme: hangi sayfa açıksa o kaydeder
 * - data/oda.json dosyasını okur (fetch + async/await)
 * - Mobil menü, durum mesajları, kısa bildirimler (geri alma düğmesiyle)
 * - Oda dışındaki sayfalarda üst çubukta kalan süre, masaüstü bildirimi
 *
 * Güvenlik: innerHTML hiç kullanılmaz. Metinler textContent ile yazılır.
 */

// Google Fonts sayfayı bekletmeden yüklenir (HTML'de media="print"). İndikten sonra
// devreye girer, böylece yavaş gelen yazı tipi kalan scriptleri bekletemez
const yaziTipleri = document.getElementById('yazi-tipleri');
function yaziTipleriniAc() {
  yaziTipleri.media = 'all';
}
if (yaziTipleri.sheet) yaziTipleriniAc();
else yaziTipleri.addEventListener('load', yaziTipleriniAc);

const DEPO = {
  ayarlar: 'odak-ayarlar',
  gorevler: 'odak-gorevler',
  oturumlar: 'odak-oturumlar',
  sayac: 'odak-sayac',
  sesler: 'odak-sesler',
  radyo: 'odak-radyo',
  dersler: 'odak-dersler',  // kullanıcının eklediği dersler
  notlar: 'odak-notlar'     // çalışırken alınan kısa notlar
};

const VARSAYILAN_AYARLAR = {
  calisma: 25,     // dakika
  kisaMola: 5,
  uzunMola: 15,
  uzunMolaAraligi: 4,  // kaç çalışmada bir uzun mola
  gunlukHedef: 8,      // günde kaç çalışma (pomodoro)
  otomatikMola: true,     // çalışma bitince mola kendiliğinden başlar
  otomatikCalisma: false, // mola bitince çalışma kendiliğinden başlar
  bildirim: false         // süre dolunca masaüstü bildirimi (Ayarlar'dan açılır)
};

// Sürelerin izin verilen aralığı: Oda'daki çekmece ve Ayarlar aynı kuralları kullanır
const SINIRLAR = {
  calisma: { en: 10, enCok: 90, ad: 'Çalışma süresi', birim: ' dakika' },
  kisaMola: { en: 1, enCok: 15, ad: 'Kısa mola', birim: ' dakika' },
  uzunMola: { en: 5, enCok: 45, ad: 'Uzun mola', birim: ' dakika' },
  uzunMolaAraligi: { en: 2, enCok: 8, ad: 'Uzun mola aralığı', birim: ' pomodoro' },
  gunlukHedef: { en: 1, enCok: 16, ad: 'Günlük hedef', birim: ' pomodoro' }
};

// Alana yazılan değeri denetler; hata mesajını, sorun yoksa boş metin döndürür
function sureHatasi(ayar, metin, kisaMola) {
  const sinir = SINIRLAR[ayar];
  const sayi = Number(metin);
  if (!metin.trim()) return sinir.ad + ' boş olamaz.';
  if (!Number.isInteger(sayi)) return 'Tam sayı yaz.';
  if (sayi < sinir.en || sayi > sinir.enCok) {
    return sinir.ad + ' ' + sinir.en + ' ile ' + sinir.enCok + sinir.birim + ' arasında olmalı.';
  }
  if (ayar === 'uzunMola' && sayi <= Number(kisaMola)) return 'Uzun mola kısa moladan uzun olmalı.';
  return '';
}

/* ---------- localStorage ---------- */

function depodanOku(anahtar, varsayilan) {
  try {
    const metin = localStorage.getItem(anahtar);
    return metin === null ? varsayilan : JSON.parse(metin);
  } catch (hata) {
    return varsayilan; // bozuk JSON sayfayı çökertmesin
  }
}

// Yazabildiyse true döner
function depoyaYaz(anahtar, deger) {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger));
    return true;
  } catch (hata) {
    // Depo doluysa ya da tarayıcı izin vermiyorsa kullanıcı bilsin
    bildirimGoster('Kaydedilemedi: tarayıcı deposu dolu ya da kapalı.');
    return false;
  }
}

// Kayıtlı listeyi okur; liste değilse ya da içinde bozuk kayıt varsa onları atlar
function listeOku(anahtar, gecerliMi) {
  const liste = depodanOku(anahtar, []);
  return Array.isArray(liste) ? liste.filter((oge) => oge && gecerliMi(oge)) : [];
}

// Bilinmeyen alanları ve aralık dışı değerleri atar, eksikleri varsayılanla doldurur
function ayarlariTemizle(kayitli) {
  const temiz = Object.assign({}, VARSAYILAN_AYARLAR);
  if (!kayitli) return temiz;
  Object.entries(SINIRLAR).forEach(([ad, sinir]) => {
    const deger = kayitli[ad];
    if (Number.isInteger(deger) && deger >= sinir.en && deger <= sinir.enCok) temiz[ad] = deger;
  });
  ['otomatikMola', 'otomatikCalisma', 'bildirim'].forEach((ad) => {
    if (typeof kayitli[ad] === 'boolean') temiz[ad] = kayitli[ad];
  });
  return temiz;
}

function ayarlariOku() {
  return ayarlariTemizle(depodanOku(DEPO.ayarlar, null));
}

function gorevleriOku() {
  return listeOku(DEPO.gorevler, (g) => typeof g.id === 'string' && typeof g.ad === 'string' &&
    Number.isInteger(g.tahmin) && Number.isInteger(g.yapilan));
}

function gorevleriYaz(gorevler) {
  depoyaYaz(DEPO.gorevler, gorevler);
}

function oturumlariOku() {
  return listeOku(DEPO.oturumlar, (o) => Number.isFinite(o.dakika) && !Number.isNaN(Date.parse(o.zaman)));
}

// Çalışırken alınan notlar (notlar.js); Görevler sayfası da göreve dönüştürürken okur
function notlariOku() {
  return listeOku(DEPO.notlar, (n) => typeof n.id === 'string' && typeof n.metin === 'string');
}

function notuSil(id) {
  depoyaYaz(DEPO.notlar, notlariOku().filter((n) => n.id !== id));
}

/* ---------- Sayaç kaydı ---------- */

const MOD_ADLARI = { calisma: 'Çalışma zamanı', kisaMola: 'Kısa mola', uzunMola: 'Uzun mola' };

// Son çalışmanın üstünden bu kadar geçtiyse yeni bir oturum sayılır: "Tur 1"den başlar
const OTURUM_ARASI = 3 * 60 * 60 * 1000;

// Sayacın localStorage'daki hâli. sureMs: bu turun tam süresi, kalanMs: dururken kalan,
// bitis: çalışırken bitiş anı, dongu: bu oturumda biten çalışma sayısı, sonCalisma: en son
// çalışmanın bittiği an. Kayıt yoksa ya da bozuksa başlamamış bir çalışma döner.
function sayaciOku() {
  const ayar = ayarlariOku();
  const s = depodanOku(DEPO.sayac, null);
  const saglam = s && MOD_ADLARI[s.mod] && Number.isInteger(s.dongu) &&
    (s.calisiyor ? Number.isFinite(s.bitis) : Number.isFinite(s.kalanMs));
  if (!saglam) {
    const sureMs = ayar.calisma * 60000;
    return { mod: 'calisma', calisiyor: false, sureMs, kalanMs: sureMs, bitis: null, dongu: 0, sonCalisma: 0, gorevId: '' };
  }
  if (!(s.sureMs > 0)) s.sureMs = ayar[s.mod] * 60000;
  if (s.mod === 'calisma' && !turBasladiMi(s) && Date.now() - (s.sonCalisma || 0) > OTURUM_ARASI) s.dongu = 0;
  return s;
}

// Tur başladı mı: çalışıyor ya da yarıda duraklatılmış
function turBasladiMi(s) {
  return s.calisiyor || s.kalanMs < s.sureMs;
}

// Sayacı verilen türün başına getirir. baslangic verilirse o andan beri çalışıyor sayılır.
function turuKur(s, mod, sureDakika, baslangic) {
  s.mod = mod;
  s.sureMs = sureDakika * 60000;
  s.kalanMs = s.sureMs;
  s.calisiyor = baslangic !== undefined;
  s.bitis = s.calisiyor ? baslangic + s.sureMs : null;
}

// Biten çalışmayı, bittiği anla birlikte geçmişe ve seçili göreve yazar
function calismayiKaydet(s) {
  const zaman = new Date(s.bitis).toISOString();
  const gorevler = gorevleriOku();
  const gorev = gorevler.find((g) => g.id === s.gorevId);
  const oturumlar = oturumlariOku();
  // Aynı bitiş anı zaten yazıldıysa başka bir sekme kaydetmiştir
  if (oturumlar.some((o) => o.zaman === zaman && !o.elle)) return gorev;

  // Önce geçmiş yazılır: aynı anda bakan ikinci sekme kaydı görür ve görevi bir daha artırmaz
  oturumlar.push({
    zaman,
    dakika: Math.round(s.sureMs / 60000),
    gorevId: gorev ? gorev.id : '',
    ders: gorev ? gorev.ders : DIGER_DERS.id
  });
  depoyaYaz(DEPO.oturumlar, oturumlar);
  if (gorev) {
    gorev.yapilan += 1;
    gorevleriYaz(gorevler);
  }
  return gorev;
}

// Süre bu kadar önce dolduysa sayfa kapalıydı ya da bilgisayar uykudaydı
const GEC_KALMA_SINIRI = 90 * 1000;

// Süresi dolan turu bitirir: çalışmayı kaydeder, sıradaki tura geçer, haber verir.
// Oda da öbür sayfalar da bunu çağırır. Başka sekme bitirdiyse hiçbir şey yapmaz.
// sessiz: tur elle bitirildiyse zil çalmaz, haberi çağıran verir.
function turuBitir(bitis, sessiz) {
  const s = sayaciOku();
  if (!s.calisiyor || s.bitis !== bitis) return;
  const ayar = ayarlariOku();
  const gecKaldi = Date.now() - bitis > GEC_KALMA_SINIRI;

  if (s.mod === 'calisma') {
    const gorev = calismayiKaydet(s);
    if (gorev && gorev.bitti) s.gorevId = '';   // görev bu arada bitti; sıradaki tur ona yazılmasın
    s.dongu += 1;
    s.sonCalisma = bitis;
    const mola = s.dongu % ayar.uzunMolaAraligi === 0 ? 'uzunMola' : 'kisaMola';
    // Geç kalındıysa mola da çalışmanın bittiği anda başlamış sayılır
    turuKur(s, mola, ayar[mola], ayar.otomatikMola ? (gecKaldi ? bitis : Date.now()) : undefined);
    depoyaYaz(DEPO.sayac, s);
    if (gecKaldi) {
      const saat = new Date(bitis).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      bildirimGoster('Çalışman sen yokken bitti ve ' + saat + ' saatiyle kaydedildi.');
    } else if (!sessiz) {
      haberVer('Mola zamanı', gorev ? '"' + gorev.ad + '" için bir pomodoro daha bitti. Mola zamanı.' : 'Çalışma bitti. Mola zamanı.');
    }
    return;
  }

  // Sen yokken çalışma kendiliğinden başlamaz; yoksa yapılmamış çalışma kaydedilirdi
  const basla = ayar.otomatikCalisma && !gecKaldi;
  turuKur(s, 'calisma', ayar.calisma, basla ? Date.now() : undefined);
  depoyaYaz(DEPO.sayac, s);
  if (!gecKaldi) haberVer('Mola bitti', basla ? 'Mola bitti. Çalışma başladı.' : 'Mola bitti. Hazır olunca başlat.');
}

function haberVer(baslik, mesaj) {
  zilCal();   // ses.js
  bildirimGoster(mesaj);
  masaustuBildirimi(baslik, mesaj);
}

function saatYaz(ms) {
  const toplamSaniye = Math.ceil(ms / 1000);
  const dakika = Math.floor(toplamSaniye / 60);
  const saniye = toplamSaniye % 60;
  return String(dakika).padStart(2, '0') + ':' + String(saniye).padStart(2, '0');
}

/* ---------- Veri ---------- */

const DIGER_DERS = { id: 'diger', ad: 'Diğer', renk: '#A99E8F' };

let veriSozu = null;

// data/oda.json: dersler ve mola önerileri. Kullanıcının eklediği dersler listenin sonuna eklenir.
function odaVerisiniGetir() {
  if (!veriSozu) {
    veriSozu = (async () => {
      // Dosyaya çift tıklanınca (file://) tarayıcı fetch'e izin vermez; nedenini söyle
      if (location.protocol === 'file:') {
        throw new Error('Site dosyadan açıldığı için data/oda.json okunamadı. VS Code Live Server ile aç.');
      }
      let yanit;
      try {
        yanit = await fetch('data/oda.json');
      } catch (hata) {
        throw new Error('data/oda.json okunamadı. Bağlantını kontrol et.');   // tarayıcının İngilizce mesajı yerine
      }
      if (!yanit.ok) throw new Error('data/oda.json okunamadı (HTTP ' + yanit.status + ').');
      const veri = await yanit.json();
      veri.dersler = veri.dersler.concat(ozelDersleriOku());
      return veri;
    })();
    veriSozu.catch(() => { veriSozu = null; }); // hata olursa sonraki denemede yeniden iste
  }
  return veriSozu;
}

function ozelDersleriOku() {
  return listeOku(DEPO.dersler, (d) => typeof d.id === 'string' && typeof d.ad === 'string');
}

// Yeni ders: kimliği zamandan üretilir, adı ve rengiyle kaydedilir
function ozelDersEkle(ad, renk) {
  const ders = { id: 'ozel-' + Date.now().toString(36), ad, renk };
  depoyaYaz(DEPO.dersler, ozelDersleriOku().concat(ders));
  return ders;
}

/* ---------- Yardımcılar ---------- */

function ogeOlustur(etiket, sinif, metin) {
  const oge = document.createElement(etiket);
  if (sinif) oge.className = sinif;
  if (metin !== undefined) oge.textContent = metin;
  return oge;
}

// Yerel saate göre "2026-12-14" biçiminde gün anahtarı
function gunAnahtari(zaman) {
  const t = new Date(zaman);
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}

function sureYaz(dakika) {
  const tam = Math.round(dakika);   // önce yuvarla: 119,7 dakika "1 sa 60 dk" değil "2 sa"
  const saat = Math.floor(tam / 60);
  const kalan = tam % 60;
  if (!saat) return kalan + ' dk';
  return kalan ? saat + ' sa ' + kalan + ' dk' : saat + ' sa';
}

function sadelestir(metin) {
  return metin.toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c');
}

function hareketAzaltilsinMi() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---------- Durum mesajları ---------- */

function durumGoster(kutu, tur, mesaj, tekrarDene) {
  kutu.hidden = false;
  kutu.className = 'durum durum--' + tur;
  kutu.setAttribute('role', tur === 'hata' ? 'alert' : 'status');
  kutu.replaceChildren(ogeOlustur('p', '', mesaj));
  if (tekrarDene) {
    const dugme = ogeOlustur('button', 'dugme dugme--ikincil', 'Tekrar dene');
    dugme.type = 'button';
    dugme.addEventListener('click', tekrarDene);
    kutu.appendChild(dugme);
  }
}

function durumGizle(kutu) {
  kutu.hidden = true;
  kutu.replaceChildren();
}

// Bildirim kutusu sayfa açılırken kurulur; ekran okuyucular ancak önceden var olan
// bir role="status" kutusundaki değişikliği okur
function bildirimKutusu() {
  let kutu = document.querySelector('.bildirim');
  if (!kutu) {
    kutu = ogeOlustur('div', 'bildirim');
    kutu.setAttribute('role', 'status');
    document.body.appendChild(kutu);
  }
  return kutu;
}

// geriAl verilirse yanında "Geri al" düğmesi çıkar ve bildirim daha uzun durur
function bildirimGoster(mesaj, geriAl) {
  const kutu = bildirimKutusu();
  const kapat = () => kutu.classList.remove('gorunur');
  kutu.replaceChildren(ogeOlustur('span', '', mesaj));
  if (geriAl) {
    const dugme = ogeOlustur('button', 'bildirim__geri', 'Geri al');
    dugme.type = 'button';
    dugme.addEventListener('click', () => {
      kapat();
      geriAl();
    });
    kutu.appendChild(dugme);
  }
  delete kutu.dataset.tur;
  kutu.classList.add('gorunur');
  clearTimeout(bildirimGoster.zamanlayici);
  bildirimGoster.zamanlayici = setTimeout(kapat, geriAl ? 7000 : 3200);
}

// Sekme arkadayken süre dolarsa haber verir. Ayarlar'dan açılır, tarayıcı izni gerekir.
function masaustuBildirimi(baslik, metin) {
  if (!ayarlariOku().bildirim || !('Notification' in window)) return;
  if (Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  try {
    const bildirim = new Notification(baslik, { body: metin, icon: 'img/logo-ikon.png', tag: 'pawdoro' });
    bildirim.addEventListener('click', () => {
      window.focus();
      bildirim.close();
    });
  } catch (hata) {
    // Bazı telefon tarayıcıları bu yolu desteklemez; zil ve sayfa içi bildirim yine çalışır
  }
}

/* ---------- Görev silme (Görevler ve İstatistik) ---------- */

let silinenler = [];   // "Geri al" ekrandayken art arda silinen görevler

// Görevi siler, "Geri al" ile aynı yerine koyar. Art arda silinenler birlikte geri gelir.
// yenile: listeyi yeniden yazan işlev
function goreviSil(id, yenile) {
  const gorevler = gorevleriOku();
  const sira = gorevler.findIndex((g) => g.id === id);
  if (sira < 0) return;
  const kutu = bildirimKutusu();
  if (!(kutu.classList.contains('gorunur') && kutu.dataset.tur === 'silme')) silinenler = [];
  silinenler.push({ sira, gorev: gorevler.splice(sira, 1)[0] });
  gorevleriYaz(gorevler);
  yenile();

  const mesaj = silinenler.length > 1 ? silinenler.length + ' görev silindi.' : 'Silindi: ' + silinenler[0].gorev.ad;
  bildirimGoster(mesaj, () => {
    const guncel = gorevleriOku();
    silinenler.reverse().forEach((s) => guncel.splice(s.sira, 0, s.gorev));   // son silinen önce döner
    silinenler = [];
    gorevleriYaz(guncel);
    yenile();
  });
  kutu.dataset.tur = 'silme';
}

/* ---------- Üst çubukta kalan süre ---------- */

// Oda dışındaki sayfalarda, sayaç çalışıyorsa menünün yanında kalan süre görünür.
// Tıklayınca odaya döner. Süre bu sayfadayken dolarsa tur burada bitirilir.
function sayacCipiniKur() {
  if (document.getElementById('sayac')) return;   // oda sayfasının kendi sayacı var
  const cip = ogeOlustur('a', 'ust-sayac');
  cip.href = 'index.html';
  cip.hidden = true;
  document.querySelector('.logo').after(cip);

  function guncelle() {
    const sayac = sayaciOku();
    cip.hidden = !sayac.calisiyor;
    if (!sayac.calisiyor) return;
    const kalan = sayac.bitis - Date.now();
    const metin = saatYaz(Math.max(0, kalan));
    cip.textContent = metin;
    cip.dataset.mod = sayac.mod === 'calisma' ? 'calisma' : 'mola';
    cip.setAttribute('aria-label', MOD_ADLARI[sayac.mod] + ', ' + metin + '. Odaya dön');
    // Oda başka sekmede açıksa turu o bitirir; ona kısa bir fırsat ver
    if (kalan < -2500) {
      turuBitir(sayac.bitis);
      // "storage" olayı aynı sekmede oluşmaz; sayfa listesini bu olayla yeniler
      window.dispatchEvent(new Event('turbitti'));
      guncelle();
    }
  }
  guncelle();
  setInterval(guncelle, 1000);
}

/* ---------- Mobil menü ---------- */

function mobilMenuyuHazirla() {
  const dugme = document.querySelector('.menu-dugmesi');
  const menu = document.getElementById('ana-menu');
  if (!dugme || !menu) return;

  function menuyuAyarla(acik) {
    menu.classList.toggle('acik', acik);
    dugme.setAttribute('aria-expanded', String(acik));
    dugme.setAttribute('aria-label', acik ? 'Menüyü kapat' : 'Menüyü aç');
  }

  dugme.addEventListener('click', () => menuyuAyarla(!menu.classList.contains('acik')));
  document.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape' && menu.classList.contains('acik')) {
      menuyuAyarla(false);
      dugme.focus();
    }
  });
  window.matchMedia('(min-width: 760px)').addEventListener('change', () => menuyuAyarla(false));
}

document.addEventListener('DOMContentLoaded', () => {
  mobilMenuyuHazirla();
  bildirimKutusu();
  sayacCipiniKur();
  const yil = document.getElementById('yil');
  if (yil) yil.textContent = new Date().getFullYear();
});
