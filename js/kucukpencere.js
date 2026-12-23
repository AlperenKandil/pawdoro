/*
 * kucukpencere.js – Sayacı küçük, her şeyin üstünde duran bir pencerede gösterir.
 * Tarayıcının Document Picture-in-Picture API'si kullanılır (Chrome ve Edge 116+).
 * Bu API'yi desteklemeyen tarayıcılarda düğme hiç görünmez.
 *
 * Küçük pencere sayacı kendisi saymaz: her 250 ms'de ana sayfadaki sayaçtan
 * süreyi, türü ve düğme yazısını okuyup kopyalar. Düğmesine basınca ana
 * sayfadaki Başlat/Duraklat düğmesine basılmış olur. Böylece iki sayaç
 * birbirinden hiç ayrılamaz.
 */

const KucukPencere = {
  pencere: null,
  zamanlayici: 0,
  ogeler: null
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

function kucukPencereyiKur(belge) {
  const kutu = belge.createElement('div');
  kutu.className = 'mini';

  const tur = belge.createElement('p');
  tur.className = 'mini__tur';

  const sure = belge.createElement('p');
  sure.className = 'mini__sayac';
  sure.setAttribute('role', 'timer');
  sure.setAttribute('aria-label', 'Kalan süre');

  const cubuk = belge.createElement('div');
  cubuk.className = 'mini__cubuk';
  const dolgu = belge.createElement('span');
  cubuk.appendChild(dolgu);

  const dugme = belge.createElement('button');
  dugme.type = 'button';
  dugme.className = 'dugme mini__dugme';
  dugme.addEventListener('click', () => document.getElementById('baslat').click());

  kutu.append(tur, sure, cubuk, dugme);
  belge.body.className = 'mini-govde';
  belge.body.appendChild(kutu);
  KucukPencere.ogeler = { tur, sure, dolgu, dugme };
}

// Ana sayfadaki sayacın o anki hâlini küçük pencereye kopyala
function kucukPencereyiGuncelle() {
  const o = KucukPencere.ogeler;
  if (!o) return;
  o.sure.textContent = document.getElementById('sayac').textContent;
  o.tur.textContent = document.getElementById('oda-baslik').textContent;
  o.dugme.textContent = document.getElementById('baslat').textContent;
  o.dolgu.style.transform = document.getElementById('ilerleme-cubugu').style.transform;
  KucukPencere.pencere.document.body.dataset.mod = document.body.dataset.mod;
}

async function kucukPencereyiAc() {
  const acDugmesi = document.getElementById('mini-dugmesi');
  if (KucukPencere.pencere) {           // zaten açıksa düğme pencereyi kapatır
    KucukPencere.pencere.close();
    return;
  }
  try {
    const pencere = await documentPictureInPicture.requestWindow({ width: 280, height: 170 });
    KucukPencere.pencere = pencere;
    stilleriKopyala(pencere.document);
    kucukPencereyiKur(pencere.document);
    kucukPencereyiGuncelle();
    KucukPencere.zamanlayici = setInterval(kucukPencereyiGuncelle, 250);
    acDugmesi.setAttribute('aria-pressed', 'true');

    // Kullanıcı küçük pencereyi kendi kapatırsa temizle
    pencere.addEventListener('pagehide', () => {
      clearInterval(KucukPencere.zamanlayici);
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
