/*
 * kucukpencere.js – Odanın minyatürü: her şeyin üstünde duran küçük pencere.
 * Tarayıcının Document Picture-in-Picture API'si kullanılır (Chrome ve Edge 116+).
 * Bu API'yi desteklemeyen tarayıcılarda düğme hiç görünmez.
 *
 * Pencerede canlı oda, kalan süre, seçili görev ve kaçıncı turda olunduğu görünür.
 * Oradan sayaç durdurulur, mola atlanır, not alınır ve kedi sevilir.
 *
 * Küçük pencere sayacı kendisi saymaz: düğmeleri ana sayfadakilere basar, yazıları
 * oradan okur. Böylece iki sayaç birbirinden ayrılamaz. Zamanlayıcı küçük pencereye
 * aittir; çünkü ana sekme arkada kalınca tarayıcı onun zamanlayıcılarını yavaşlatır.
 */

const KucukPencere = {
  pencere: null,
  ogeler: null,
  durum: '',        // sahnede gösterilen durum: bos, calisma, mola
  sirada: null      // yüklenmekte olan video
};

// Sahne videoları (index.html'deki öğelerin kimlikleri). gecis: önce bir kez oynayan video
const MINI_VIDEOLAR = {
  bos: { dongu: 'bekleme-video' },
  calisma: { dongu: 'sahne-video', gecis: 'basla-video' },
  mola: { dongu: 'mola-dongu', gecis: 'mola-video' }
};

function kucukPencereDestekleniyorMu() {
  return 'documentPictureInPicture' in window;
}

// Ana sayfanın stil dosyalarını (site CSS'i ve Google Fonts) küçük pencereye de bağla
function stilleriKopyala(hedef) {
  document.querySelectorAll('link[rel="stylesheet"]').forEach((baglanti) => {
    const kopya = hedef.createElement('link');
    kopya.rel = 'stylesheet';
    kopya.href = baglanti.href;   // href mutlak adres döndürür, yeni pencerede de çalışır
    hedef.head.appendChild(kopya);
  });
}

/* ---------- Pencerenin içi ---------- */

function miniDugme(sinif, yazi, tiklaninca) {
  const dugme = ogeOlustur('button', sinif, yazi);
  dugme.type = 'button';
  dugme.addEventListener('click', tiklaninca);
  return dugme;
}

function miniSahneyiKur() {
  const sahne = ogeOlustur('div', 'mini__sahne');
  const katman = ogeOlustur('div', 'mini__katman');   // 344 × 192 oranında; kedinin yeri buna göre
  const resim = ogeOlustur('img');
  resim.alt = '';
  const videolar = [0, 1].map(() => {
    const video = ogeOlustur('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    return video;
  });
  const kedi = miniDugme('kedi', '', () => {
    kalpCikar(kedi);   // kedi.js
    mirla();           // ses.js
  });
  kedi.setAttribute('aria-label', 'Kediyi sev');
  katman.append(resim, ...videolar, kedi);
  sahne.append(katman);
  return { sahne, resim, videolar, kedi };
}

function miniNotFormunuKur() {
  const form = ogeOlustur('form', 'mini__not');
  const alan = ogeOlustur('input');
  alan.type = 'text';
  alan.maxLength = 60;
  alan.placeholder = 'Yaz, Enter\'a bas';
  alan.setAttribute('aria-label', 'Aklına gelen şey');
  form.noValidate = true;
  form.hidden = true;
  form.append(alan);
  form.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const yazildi = alan.value.trim() && notEkle(alan.value);   // notlar.js
    alan.setAttribute('aria-invalid', String(!yazildi));
    if (!yazildi) return;
    alan.value = '';
    miniNotuAc(false);
    miniMesaj('Not alındı, molada çıkacak');
  });
  return { form, alan };
}

function miniNotuAc(acik) {
  const o = KucukPencere.ogeler;
  o.form.hidden = !acik;
  o.bilgi.hidden = acik;
  o.not.setAttribute('aria-expanded', String(acik));
  if (acik) o.alan.focus();
  else o.not.focus();
}

// Görev adının yerinde iki saniye kısa bir mesaj gösterir
function miniMesaj(metin) {
  const o = KucukPencere.ogeler;
  o.mesajBitis = Date.now() + 2000;
  o.gorev.textContent = metin;
}

function kucukPencereyiKur(belge) {
  const { sahne, resim, videolar, kedi } = miniSahneyiKur();
  const { form, alan } = miniNotFormunuKur();

  const cubuk = ogeOlustur('div', 'mini__cubuk');
  const dolgu = ogeOlustur('span');
  cubuk.append(dolgu);

  const gorev = ogeOlustur('p', 'mini__gorev');
  gorev.setAttribute('role', 'status');
  const turlar = ogeOlustur('p', 'mini__turlar');
  turlar.setAttribute('role', 'img');
  const bilgi = ogeOlustur('div', 'mini__bilgi');
  bilgi.append(gorev, turlar);

  const sure = ogeOlustur('p', 'mini__sayac');
  sure.setAttribute('role', 'timer');
  sure.setAttribute('aria-label', 'Kalan süre');
  const not = miniDugme('dugme dugme--ikincil', 'Not', () => miniNotuAc(KucukPencere.ogeler.form.hidden));
  not.title = 'Aklına geleni yaz, molada bak';
  not.setAttribute('aria-expanded', 'false');
  const atla = miniDugme('dugme dugme--ikincil', 'Molayı atla', () => anaDugmeyeBas('atla'));
  const baslat = miniDugme('dugme', '', () => anaDugmeyeBas('baslat'));
  const alt = ogeOlustur('div', 'mini__alt');
  alt.append(sure, not, atla, baslat);

  const panel = ogeOlustur('div', 'mini__panel');
  panel.append(cubuk, bilgi, form, alt);
  const kutu = ogeOlustur('div', 'mini');
  kutu.append(sahne, panel);

  belge.documentElement.lang = 'tr';
  belge.title = 'Pawdoro';
  belge.body.className = 'mini-govde';
  belge.body.append(kutu);
  KucukPencere.ogeler = { kutu, resim, videolar, kedi, dolgu, gorev, turlar, bilgi, form, alan, sure, not, atla, baslat, mesajBitis: 0 };

  // Boşluk ana sayfadaki gibi başlatır ve duraklatır, Esc not alanını kapatır
  belge.addEventListener('keydown', (olay) => {
    if (olay.key === ' ' && olay.target === belge.body) {
      olay.preventDefault();
      anaDugmeyeBas('baslat');
    }
    if (olay.key === 'Escape' && !form.hidden) miniNotuAc(false);
  });
}

function anaDugmeyeBas(id) {
  document.getElementById(id).click();
  kucukPencereyiGuncelle();
}

/* ---------- Canlı sahne ---------- */

// Videoyu arkadaki öğede hazırlar, oynamaya başlayınca öne alır; arada boşluk görünmez
function miniVideoOynat(kimlik, dongu, bitince) {
  const { videolar } = KucukPencere.ogeler;
  const yeni = videolar.find((v) => !v.classList.contains('onde')) || videolar[0];
  const eski = videolar.find((v) => v !== yeni);
  // Küçük pencereye 720p kopyalar yeter
  yeni.src = document.getElementById(kimlik).src.replace(/-(1440|1080)\.webm/, '-720.webm');
  yeni.loop = dongu;
  yeni.onended = bitince || null;
  yeni.onerror = bitince || null;
  KucukPencere.sirada = yeni;
  yeni.onplaying = () => {
    if (KucukPencere.sirada !== yeni) return;   // bu arada durum yine değişti
    yeni.classList.add('onde');
    eski.classList.remove('onde');
    eski.onended = null;
    eski.pause();
  };
  yeni.play().catch(() => {});   // oynatılamazsa alttaki resim görünür
}

function miniSahneyiGuncelle() {
  const yeni = Sahne.durum;   // sahne.js
  if (yeni === KucukPencere.durum) return;
  const o = KucukPencere.ogeler;
  const eski = KucukPencere.durum;
  KucukPencere.durum = yeni;
  o.kedi.dataset.yer = yeni;
  o.kedi.hidden = false;
  o.resim.src = new URL(RESIMLER[yeni], location.href).href;
  if (Sahne.hareketYok) return;

  const { dongu, gecis } = MINI_VIDEOLAR[yeni];
  // Geçiş yalnızca ana sahnedeki sırayla oynar: yataktan masaya, masadan molaya
  if (gecis && eski === (yeni === 'mola' ? 'calisma' : 'bos')) {
    o.kedi.hidden = true;   // geçişte kedi yürüyor
    miniVideoOynat(gecis, false, () => {
      if (KucukPencere.durum !== yeni) return;
      o.kedi.hidden = false;
      miniVideoOynat(dongu, true);
    });
  } else {
    miniVideoOynat(dongu, true);
  }
}

/* ---------- Güncelleme ---------- */

// Her tur bir nokta: bitenler dolu, şimdiki çerçeveli
function miniTurlariYaz() {
  const { turlar } = KucukPencere.ogeler;
  const yazi = document.getElementById('evre').textContent;   // "Tur 2 / 4"
  if (turlar.getAttribute('aria-label') === yazi) return;
  const [simdiki, toplam] = yazi.match(/\d+/g).map(Number);
  turlar.setAttribute('aria-label', yazi);
  turlar.title = yazi;
  turlar.replaceChildren(...Array.from({ length: toplam }, (bos, i) => {
    return ogeOlustur('span', i + 1 < simdiki ? 'bitti' : i + 1 === simdiki ? 'simdi' : '');
  }));
}

function kucukPencereyiGuncelle() {
  const o = KucukPencere.ogeler;
  if (!o) return;
  tik();   // oda.js: ana sekme arkadayken de süre ilerlesin, tur zamanında bitsin
  const molada = sayac.mod !== 'calisma';
  const govde = KucukPencere.pencere.document.body;
  const mod = molada ? 'mola' : 'calisma';
  if (govde.dataset.mod && govde.dataset.mod !== mod) {
    // Tur değişti: çerçeve kısa bir süre parlar, göz ucuyla fark edilir
    o.kutu.classList.add('mini--parla');
    KucukPencere.pencere.setTimeout(() => o.kutu.classList.remove('mini--parla'), 2400);
  }
  govde.dataset.mod = mod;

  o.sure.textContent = document.getElementById('sayac').textContent;
  o.dolgu.style.transform = document.getElementById('ilerleme-cubugu').style.transform;
  o.baslat.textContent = document.getElementById('baslat').textContent;
  o.baslat.classList.toggle('dugme--duraklat', sayac.calisiyor);
  o.atla.hidden = !molada;
  o.not.hidden = molada || !turBasladiMi(sayac);
  if (o.not.hidden && !o.form.hidden) {
    // Tur yazarken bitti: yarım kalan not kaybolmasın
    if (o.alan.value.trim() && notEkle(o.alan.value)) o.alan.value = '';
    miniNotuAc(false);
    notlariGoster(false);
  }
  if (Date.now() > o.mesajBitis) {
    const gorev = seciliGorev();
    const metin = !molada && gorev ? gorev.ad : MOD_ADLARI[sayac.mod];
    if (o.gorev.textContent !== metin) o.gorev.textContent = metin;
    o.gorev.title = metin;
  }
  miniTurlariYaz();
  miniSahneyiGuncelle();
}

async function kucukPencereyiAc() {
  const acDugmesi = document.getElementById('mini-dugmesi');
  if (KucukPencere.pencere) {           // zaten açıksa düğme pencereyi kapatır
    KucukPencere.pencere.close();
    return;
  }
  try {
    const pencere = await documentPictureInPicture.requestWindow({ width: 336, height: 290 });
    KucukPencere.pencere = pencere;
    KucukPencere.durum = '';
    stilleriKopyala(pencere.document);
    kucukPencereyiKur(pencere.document);
    kucukPencereyiGuncelle();
    pencere.setInterval(kucukPencereyiGuncelle, 250);   // pencere kapanınca kendiliğinden durur
    acDugmesi.setAttribute('aria-pressed', 'true');

    // Kullanıcı küçük pencereyi kendi kapatırsa temizle
    pencere.addEventListener('pagehide', () => {
      KucukPencere.pencere = null;
      KucukPencere.ogeler = null;
      acDugmesi.setAttribute('aria-pressed', 'false');
    });
  } catch (hata) {
    bildirimGoster('Küçük pencere açılamadı: ' + hata.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const dugme = document.getElementById('mini-dugmesi');
  if (!dugme || !kucukPencereDestekleniyorMu()) return;   // desteklenmiyorsa düğme gizli kalır
  dugme.hidden = false;
  dugme.addEventListener('click', kucukPencereyiAc);
});
