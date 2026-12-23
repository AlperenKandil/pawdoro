/*
 * ayarlar.js – Süre ayarları formu: JavaScript ile doğrulama, localStorage'a kayıt.
 * Ayrıca masaüstü bildirimi izni ve bütün verileri silme. Yedek ve dersler: yedek.js
 */

// Kurallar (SINIRLAR) ve hata mesajları ortak.js'de: Oda'daki çekmeceyle aynı
function alaniDenetle(id) {
  const alan = document.getElementById(id);
  const mesaj = sureHatasi(id, alan.value, document.getElementById('kisaMola').value);
  document.getElementById(id + '-hata').textContent = mesaj;
  alan.setAttribute('aria-invalid', mesaj ? 'true' : 'false');
  return !mesaj;
}

function formuDoldur(ayarlar) {
  Object.keys(SINIRLAR).forEach((id) => {
    document.getElementById(id).value = ayarlar[id];
    document.getElementById(id + '-hata').textContent = '';
    document.getElementById(id).setAttribute('aria-invalid', 'false');
  });
}

function sonucGoster(mesaj) {
  const sonuc = document.getElementById('ayar-sonuc');
  sonuc.textContent = mesaj;
  sonuc.hidden = false;
}

/* ---------- Masaüstü bildirimi ---------- */

function bildirimDurumunuYaz() {
  const kutu = document.getElementById('bildirim-ac');
  const not = document.getElementById('bildirim-not');
  const destek = 'Notification' in window;
  const engelli = destek && Notification.permission === 'denied';
  kutu.disabled = !destek || engelli;
  kutu.checked = destek && Notification.permission === 'granted' && ayarlariOku().bildirim;
  if (!destek) not.textContent = 'Bu tarayıcı masaüstü bildirimini desteklemiyor.';
  else if (engelli) not.textContent = 'Bildirimler tarayıcıda engelli. Adres çubuğundaki site ayarlarından izin ver.';
  else not.textContent = 'Başka bir sekmedeyken süre dolarsa haber verir.';
}

// Tarayıcı, izin penceresini yalnızca kullanıcı bir şeye tıkladığında açar
async function bildirimiDegistir(olay) {
  const ayarlar = ayarlariOku();
  ayarlar.bildirim = olay.target.checked;
  if (ayarlar.bildirim && Notification.permission !== 'granted') {
    ayarlar.bildirim = (await Notification.requestPermission()) === 'granted';
  }
  depoyaYaz(DEPO.ayarlar, ayarlar);
  bildirimDurumunuYaz();
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('ayarlar-formu');
  formuDoldur(ayarlariOku());

  form.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const sonuclar = Object.keys(SINIRLAR).map(alaniDenetle);
    const ilkHatali = Object.keys(SINIRLAR)[sonuclar.indexOf(false)];
    if (ilkHatali) {
      document.getElementById(ilkHatali).focus();
      document.getElementById('ayar-sonuc').hidden = true;
      return;
    }

    const yeni = ayarlariOku(); // otomatik başlatma seçenekleri korunsun
    Object.keys(SINIRLAR).forEach((id) => { yeni[id] = Number(document.getElementById(id).value); });
    depoyaYaz(DEPO.ayarlar, yeni);
    sonucGoster('Kaydedildi. Çalışma ' + yeni.calisma + ' dakika, kısa mola ' + yeni.kisaMola + ' dakika.');
  });

  // Yazarken eski hata mesajı silinir, alan terk edilince yeniden denetlenir
  form.addEventListener('input', (olay) => {
    if (SINIRLAR[olay.target.id]) document.getElementById(olay.target.id + '-hata').textContent = '';
  });
  form.addEventListener('focusout', (olay) => {
    if (SINIRLAR[olay.target.id]) alaniDenetle(olay.target.id);
  });

  document.getElementById('varsayilan').addEventListener('click', () => {
    // Yalnızca bu formdaki süreler sıfırlanır; otomatik başlatma ve bildirim seçimi kalır
    const yeni = ayarlariOku();
    Object.keys(SINIRLAR).forEach((id) => { yeni[id] = VARSAYILAN_AYARLAR[id]; });
    depoyaYaz(DEPO.ayarlar, yeni);
    formuDoldur(yeni);
    sonucGoster('Varsayılan süreler geri yüklendi: 25 dakika çalışma, 5 dakika mola.');
  });

  document.getElementById('bildirim-ac').addEventListener('change', bildirimiDegistir);
  bildirimDurumunuYaz();

  document.getElementById('verileri-sil').addEventListener('click', () => {
    if (!confirm('Bütün görevlerin, notların ve çalışma geçmişin silinsin mi? Bu geri alınamaz.')) return;
    localStorage.removeItem(DEPO.gorevler);
    localStorage.removeItem(DEPO.oturumlar);
    localStorage.removeItem(DEPO.sayac);
    localStorage.removeItem(DEPO.notlar);
    bildirimGoster('Görevler, notlar ve geçmiş silindi.');
  });
});
