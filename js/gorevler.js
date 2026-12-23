/*
 * gorevler.js – Görev formu (JavaScript ile doğrulama) ve görev listesi.
 * Liste localStorage'daki görevlerden createElement ile kurulur ve son güne göre
 * gruplanır (Bugün, Yarın, Bu hafta…); arama, ders ve durum seçimi birlikte süzer.
 * Aynı form görev düzenlemek için de kullanılır. Silinen görev geri alınabilir.
 * Pomodoro tahmini 1–8 arası piksel bloklarla seçilir (radyo düğmeleri).
 */

const secim = { arama: '', ders: '', durum: 'bekleyen' };
let dersler = [];
let duzenlenen = null;   // düzenlenen görev; yeni görev eklerken null

function dersBul(id) {
  return dersler.find((d) => d.id === id) || DIGER_DERS;
}

/* ---------- Doğrulama ---------- */

function hataYaz(alan, mesaj) {
  document.getElementById(alan.id + '-hata').textContent = mesaj;
  alan.setAttribute('aria-invalid', mesaj ? 'true' : 'false');
  return !mesaj;
}

// Alanın değeri: tahmin bir radyo grubu olduğu için seçili olanın değeri okunur
function degerOku(id) {
  if (id === 'gorev-tahmin') {
    const secili = document.querySelector('input[name="tahmin"]:checked');
    return secili ? secili.value : '';
  }
  return document.getElementById(id).value.trim();
}

const KURALLAR = {
  'gorev-adi': (deger) => {
    if (!deger) return 'Ne çalışacağını yaz.';
    if (deger.length < 3) return 'Görev adı en az 3 harf olmalı.';
    return '';
  },
  'gorev-ders': (deger) => {
    if (deger === YENI_DERS) return 'Önce yeni dersi ekle ya da listeden bir ders seç.';
    return deger ? '' : 'Bir ders seç.';
  },
  'gorev-tahmin': (deger) => {
    const sayi = Number(deger);
    if (!deger) return 'Kaç pomodoro süreceğini yaz.';
    if (!Number.isInteger(sayi) || sayi < 1 || sayi > 8) return '1 ile 8 arasında tam sayı yaz.';
    return '';
  },
  'gorev-tarih': (deger) => {
    if (!deger) return ''; // isteğe bağlı
    if (duzenlenen && deger === duzenlenen.tarih) return ''; // düzenlerken eski gün kalabilir
    if (deger < gunAnahtari(Date.now())) return 'Son gün geçmişte olamaz.';
    return '';
  }
};

function alaniDenetle(id) {
  return hataYaz(document.getElementById(id), KURALLAR[id](degerOku(id)));
}

/* ---------- Pomodoro tahmini: 8 piksel blok ---------- */

const EN_COK_TAHMIN = 8;

function tahminBloklariniKur() {
  const kutu = document.getElementById('tahmin-bloklar');
  for (let i = 1; i <= EN_COK_TAHMIN; i++) {
    const etiket = ogeOlustur('label', 'tahmin__blok');
    const radyo = ogeOlustur('input');
    radyo.type = 'radio';
    radyo.name = 'tahmin';
    radyo.value = String(i);
    radyo.required = true;
    radyo.defaultChecked = i === 2;   // form sıfırlanınca da 2'ye döner
    etiket.append(radyo, ogeOlustur('span', 'gorunmez', i + ' pomodoro'));
    kutu.appendChild(etiket);
  }
  tahminiGoster();
}

// Seçilen sayıya kadar olan bloklar dolar; altındaki yazı toplam süreyi söyler
function tahminiGoster() {
  const sayi = Number(degerOku('gorev-tahmin')) || 0;
  document.querySelectorAll('.tahmin__blok').forEach((blok, i) => {
    blok.classList.toggle('tahmin__blok--dolu', i < sayi);
  });
  const dakika = sayi * ayarlariOku().calisma;
  document.getElementById('gorev-tahmin-ipucu').textContent =
    sayi ? sayi + ' pomodoro, yaklaşık ' + sureYaz(dakika) : 'Bir blok seç';
}

/* ---------- Son güne göre gruplar ---------- */

const GRUPLAR = [
  { ad: 'Süresi geçti', uygun: (fark) => fark < 0 },
  { ad: 'Bugün', uygun: (fark) => fark === 0 },
  { ad: 'Yarın', uygun: (fark) => fark === 1 },
  { ad: 'Bu hafta', uygun: (fark) => fark >= 2 && fark <= 7 },
  { ad: 'Daha sonra', uygun: (fark) => fark > 7 },
  { ad: 'Son günü yok', uygun: (fark) => fark === null }
];

// Bugünden son güne kaç gün var (son gün yoksa null)
function gunFarki(tarih) {
  if (!tarih) return null;
  const bugun = new Date(gunAnahtari(Date.now()) + 'T00:00');
  return Math.round((new Date(tarih + 'T00:00') - bugun) / 86400000);
}

function sonGunYazisi(fark, tarih) {
  if (fark === null) return '';
  if (fark === 0) return 'bugün';
  if (fark === 1) return 'yarın';
  if (fark < 0) return -fark + ' gün geçti';
  return new Date(tarih + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
}

/* ---------- Liste ---------- */

function suzulmusGorevler() {
  const aranan = sadelestir(secim.arama.trim());
  return gorevleriOku()
    .filter((g) => (secim.durum === 'hepsi' ? true : secim.durum === 'biten' ? g.bitti : !g.bitti))
    .filter((g) => !secim.ders || g.ders === secim.ders)
    .filter((g) => !aranan || sadelestir(g.ad).includes(aranan))
    .sort((a, b) => (a.tarih || '9999').localeCompare(b.tarih || '9999'));
}

function gorevOlustur(gorev) {
  const ders = dersBul(gorev.ders);
  const fark = gunFarki(gorev.tarih);
  const oge = ogeOlustur('li', 'gorev');
  oge.classList.toggle('gorev--bitti', gorev.bitti);
  oge.classList.toggle('gorev--gecikti', !gorev.bitti && fark !== null && fark < 0);
  oge.style.setProperty('--ders-renk', ders.renk);

  const kutu = ogeOlustur('input', 'gorev__kutu');
  kutu.type = 'checkbox';
  kutu.checked = gorev.bitti;
  kutu.id = 'gorev-' + gorev.id;
  kutu.dataset.id = gorev.id;

  const yazi = ogeOlustur('label', 'gorev__yazi');
  yazi.htmlFor = kutu.id;
  yazi.appendChild(ogeOlustur('span', 'gorev__ad', gorev.ad));
  const alt = ogeOlustur('span', 'gorev__alt');
  alt.appendChild(ogeOlustur('span', 'gorev__ders', ders.ad));
  const sonGun = sonGunYazisi(fark, gorev.tarih);
  if (sonGun) alt.appendChild(ogeOlustur('span', 'gorev__tarih', sonGun));
  yazi.appendChild(alt);

  // Pomodoro ilerlemesi: dolu bloklar yapılanlar, sağdaki sayı yapılan / tahmin
  const ilerleme = ogeOlustur('span', 'gorev__pomodoro');
  ilerleme.setAttribute('role', 'img');
  ilerleme.setAttribute('aria-label', gorev.tahmin + ' pomodorodan ' + gorev.yapilan + ' tanesi yapıldı');
  const bloklar = ogeOlustur('span', 'gorev__bloklar');
  for (let i = 0; i < Math.max(gorev.tahmin, gorev.yapilan); i++) {
    bloklar.appendChild(ogeOlustur('span', i < gorev.yapilan ? 'blok blok--dolu' : 'blok'));
  }
  ilerleme.append(bloklar, ogeOlustur('span', 'gorev__sayi', gorev.yapilan + '/' + gorev.tahmin));

  const eylemler = ogeOlustur('span', 'gorev__eylemler');
  if (!gorev.bitti) {
    eylemler.append(
      eylemDugmesi('Çalış', 'calis', gorev, 'Bu görevi seçip odaya git'),
      eylemDugmesi('Düzenle', 'duzenle', gorev, 'Görevi düzenle')
    );
  }
  const sil = ogeOlustur('button', 'gorev__sil', '×');
  sil.type = 'button';
  sil.dataset.id = gorev.id;
  sil.setAttribute('aria-label', gorev.ad + ' görevini sil');
  sil.title = 'Sil';

  eylemler.appendChild(sil);
  oge.append(kutu, yazi, ilerleme, eylemler);
  return oge;
}

function eylemDugmesi(yazi, eylem, gorev, ipucu) {
  const dugme = ogeOlustur('button', 'gorev__eylem', yazi);
  dugme.type = 'button';
  dugme.dataset.eylem = eylem;
  dugme.dataset.id = gorev.id;
  dugme.title = ipucu;
  dugme.setAttribute('aria-label', yazi + ': ' + gorev.ad);
  return dugme;
}

// Üstteki özet cümle: bekleyen görev sayısı ve kalan pomodoroların süresi
function ozetiYaz() {
  const bekleyen = gorevleriOku().filter((g) => !g.bitti);
  const kalan = bekleyen.reduce((top, g) => top + Math.max(0, g.tahmin - g.yapilan), 0);
  const ozet = document.getElementById('gorev-ozet');
  if (!bekleyen.length) {
    ozet.textContent = 'Bekleyen görev yok. Aşağıya ne çalışacağını yaz.';
    return;
  }
  ozet.textContent = bekleyen.length + ' görev bekliyor. Kalan ' + kalan + ' pomodoro, yaklaşık ' +
    sureYaz(kalan * ayarlariOku().calisma) + '.' + bitisSaatiYaz(kalan);
}

const EN_UZUN_PLAN = 12 * 60 * 60 * 1000;   // bundan uzunu tek oturuşta bitmez, saat yazmak yanıltır

// Kalan pomodorolar aradaki molalarla birlikte ne zaman biter? Süren tur varsa kalanından sayılır
function bitisSaatiYaz(kalan) {
  if (!kalan) return '';
  const s = sayaciOku();
  const ayar = ayarlariOku();
  const suren = turBasladiMi(s);
  const surenKalan = s.calisiyor ? Math.max(0, s.bitis - Date.now()) : s.kalanMs;
  // İlk pomodoro: süren çalışmanın kalanı, moladaysa molanın kalanı + tam bir çalışma
  let ms = suren ? surenKalan : 0;
  if (!suren || s.mod !== 'calisma') ms += ayar.calisma * 60000;
  // Her pomodorodan önceki mola: birkaç turda bir uzun
  for (let i = 1; i < kalan; i += 1) {
    const mola = (s.dongu + i) % ayar.uzunMolaAraligi === 0 ? ayar.uzunMola : ayar.kisaMola;
    ms += (mola + ayar.calisma) * 60000;
  }
  if (ms > EN_UZUN_PLAN) return '';
  const bitis = new Date(Date.now() + ms);
  const saat = bitis.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const yarin = gunAnahtari(bitis) !== gunAnahtari(Date.now()) ? 'yarın ' : '';
  return (s.calisiyor ? ' Böyle devam edersen' : ' Şimdi başlarsan') + ' molalarla ' + yarin + saat + ' gibi biter.';
}

// Odadaki "Görev yap" bağlantısı notun kimliğini adreste getirir; not görev adına yazılır
let aktarilanNot = null;

function notuFormaAl() {
  const id = new URLSearchParams(location.search).get('not');
  if (!id) return;
  history.replaceState(null, '', location.pathname);   // sayfa yenilenince yeniden dolmasın
  aktarilanNot = notlariOku().find((n) => n.id === id) || null;
  if (!aktarilanNot) return;
  const alan = document.getElementById('gorev-adi');
  alan.value = aktarilanNot.metin;
  alan.focus();
}

function listeyiYaz() {
  const kap = document.getElementById('gorev-listesi');
  const bos = document.getElementById('gorev-bos');
  const gorevler = suzulmusGorevler();

  // Her görev ilk uyduğu gruba girer; boş gruplar yazılmaz
  const gruplar = GRUPLAR.map((grup) => ({ ad: grup.ad, uygun: grup.uygun, gorevler: [] }));
  gorevler.forEach((g) => {
    const fark = gunFarki(g.tarih);
    gruplar.find((grup) => grup.uygun(fark)).gorevler.push(g);
  });
  const bolumler = gruplar.filter((grup) => grup.gorevler.length).map((grup) => {
    const bolum = ogeOlustur('section', 'gorev-grubu');
    const baslik = ogeOlustur('h3', 'gorev-grubu__baslik', grup.ad);
    baslik.appendChild(ogeOlustur('span', 'gorev-grubu__sayi', String(grup.gorevler.length)));
    const liste = ogeOlustur('ul', 'gorevler');
    liste.append(...grup.gorevler.map(gorevOlustur));
    bolum.append(baslik, liste);
    return bolum;
  });
  kap.replaceChildren(...bolumler);
  ozetiYaz();

  bos.hidden = gorevler.length > 0;
  if (!gorevler.length) {
    if (!gorevleriOku().length) bos.textContent = 'Henüz görev yok. Yukarıdaki alana ilk görevini yaz.';
    else if (secim.arama) bos.textContent = '"' + secim.arama + '" ile eşleşen görev yok.';
    else if (secim.ders) {
      const tur = { biten: 'biten görev', hepsi: 'görev', bekleyen: 'bekleyen görev' }[secim.durum];
      bos.textContent = dersBul(secim.ders).ad + ' dersinde ' + tur + ' yok.';
    } else bos.textContent = secim.durum === 'biten' ? 'Biten görev yok.' : 'Bekleyen görev yok. Hepsini bitirmişsin.';
  }
}

// Ders listesindeki özel seçenek: seçilince yeni ders alanı açılır
const YENI_DERS = '__yeni__';

// Yeni derslerin renk seçenekleri: mevcut ders renkleriyle aynı yumuşak tonlar
const DERS_RENKLERI = ['#F3B562', '#7FB7BE', '#D98B73', '#A9C47F', '#B79FD6', '#E79AB8', '#8FA8E0', '#E6D27A'];

// Bir dersi hem formdaki seçim listesine hem süzgeç çiplerine ekler
function dersiArayuzeEkle(d) {
  const secimKutusu = document.getElementById('gorev-ders');
  const secenek = ogeOlustur('option', '', d.ad);
  secenek.value = d.id;
  // "+ Yeni ders ekle" her zaman listenin sonunda kalır
  secimKutusu.insertBefore(secenek, secimKutusu.querySelector('option[value="' + YENI_DERS + '"]'));

  const cip = ogeOlustur('button', 'cip', d.ad);
  cip.type = 'button';
  cip.dataset.ders = d.id;
  cip.setAttribute('aria-pressed', 'false');
  cip.style.setProperty('--ders-renk', d.renk);
  document.getElementById('ders-secimi').appendChild(cip);
}

function dersleriKur() {
  // "Tekrar dene" ile ikinci kez kurulabilir: önce eskileri temizle
  document.querySelectorAll('#gorev-ders option').forEach((s) => {
    if (s.value && s.value !== YENI_DERS) s.remove();
  });
  document.querySelectorAll('#ders-secimi .cip[data-ders]:not([data-ders=""])').forEach((c) => c.remove());
  document.getElementById('renk-secimi').replaceChildren();
  dersler.forEach(dersiArayuzeEkle);
  renkleriKur();
}

// Seçili dersin rengi, seçim listesinin solundaki küçük karede görünür
function dersRenginiGoster() {
  const id = document.getElementById('gorev-ders').value;
  const ders = dersler.find((d) => d.id === id);
  const kutu = document.getElementById('ders-kutusu');
  kutu.style.setProperty('--ders-renk', ders ? ders.renk : 'transparent');
  kutu.classList.toggle('ders-kutusu--renkli', Boolean(ders));
}

/* ---------- Yeni ders ---------- */

function renkleriKur() {
  const kap = document.getElementById('renk-secimi');
  DERS_RENKLERI.forEach((renk, i) => {
    const etiket = ogeOlustur('label', 'renk-secimi__renk');
    etiket.style.setProperty('--renk', renk);
    const radyo = ogeOlustur('input');
    radyo.type = 'radio';
    radyo.name = 'ders-renk';
    radyo.value = renk;
    radyo.defaultChecked = i === 0;
    etiket.append(radyo, ogeOlustur('span', 'gorunmez', (i + 1) + '. renk'));
    kap.appendChild(etiket);
  });
}

function yeniDersAlaniniAc(acik) {
  const alan = document.getElementById('yeni-ders');
  alan.hidden = !acik;
  if (acik) {
    // Kullanılmamış ilk rengi öner, adı temizle
    const kullanilan = dersler.map((d) => d.renk.toUpperCase());
    const oneri = DERS_RENKLERI.find((r) => !kullanilan.includes(r)) || DERS_RENKLERI[0];
    document.querySelector('input[name="ders-renk"][value="' + oneri + '"]').checked = true;
    document.getElementById('yeni-ders-adi').value = '';
    hataYaz(document.getElementById('yeni-ders-adi'), '');
    document.getElementById('yeni-ders-adi').focus();
  }
}

function yeniDersiKaydet() {
  const girdi = document.getElementById('yeni-ders-adi');
  const ad = girdi.value.trim();
  let hata = '';
  if (ad.length < 2) hata = 'Ders adı en az 2 harf olmalı.';
  else if (dersler.some((d) => sadelestir(d.ad) === sadelestir(ad))) hata = 'Bu ders zaten listede.';
  if (!hataYaz(girdi, hata)) {
    girdi.focus();
    return;
  }
  const renk = document.querySelector('input[name="ders-renk"]:checked').value;
  const ders = ozelDersEkle(ad, renk);
  dersler.push(ders);
  dersiArayuzeEkle(ders);

  // Yeni ders formda seçili olur, alan kapanır
  const secim = document.getElementById('gorev-ders');
  secim.value = ders.id;
  dersRenginiGoster();
  alaniDenetle('gorev-ders');
  yeniDersAlaniniAc(false);
  secim.focus();
  bildirimGoster('Ders eklendi: ' + ad);
}

/* ---------- Biten görevin pomodoroları ---------- */

// Görev bitince, sayaçla yapılmamış pomodorolar çalışma geçmişine eklenir (bitiş anına, ayarlardaki
// çalışma süresiyle). Böylece sayaç kullanmadan bitirilen görev de istatistikte görünür.
// Eklenen sayıyı döndürür.
function sayacsizPomodorolariEkle(gorev) {
  // Bu görev için süren tur bitince kendisi yazılacak; onu ikinci kez sayma
  const s = sayaciOku();
  const suren = s.gorevId === gorev.id && s.mod === 'calisma' && turBasladiMi(s) ? 1 : 0;
  const eksik = Math.max(gorev.tahmin - gorev.yapilan - suren, 0);
  if (!eksik) return 0;
  const kayit = { zaman: gorev.bitisZamani, dakika: ayarlariOku().calisma, gorevId: gorev.id, ders: gorev.ders, elle: true };
  depoyaYaz(DEPO.oturumlar, oturumlariOku().concat(Array.from({ length: eksik }, () => kayit)));
  gorev.elleEklenen = eksik;
  gorev.yapilan += eksik;
  return eksik;
}

// Tik kaldırılınca yalnızca bu şekilde eklenen kayıtlar silinir; sayaçla yapılanlar kalır
function sayacsizPomodorolariGeriAl(gorev) {
  if (!gorev.elleEklenen) return;
  depoyaYaz(DEPO.oturumlar, oturumlariOku().filter((o) => !(o.elle && o.gorevId === gorev.id)));
  gorev.yapilan = Math.max(gorev.yapilan - gorev.elleEklenen, 0);
  delete gorev.elleEklenen;
}

/* ---------- Kaydetme ve düzenleme ---------- */

function yeniGorevEkle(alanlar) {
  const gorevler = gorevleriOku();
  gorevler.push(Object.assign({ id: Date.now().toString(36), yapilan: 0, bitti: false }, alanlar));
  gorevleriYaz(gorevler);
}

function goreviGuncelle(id, alanlar) {
  const gorevler = gorevleriOku();
  const gorev = gorevler.find((g) => g.id === id);
  if (!gorev) return;   // bu sırada başka sekmede silinmiş olabilir
  // Dersi değişen görevin eski çalışmaları da yeni derse geçer
  if (gorev.ders !== alanlar.ders) {
    depoyaYaz(DEPO.oturumlar, oturumlariOku().map((o) => (o.gorevId === id ? Object.assign(o, { ders: alanlar.ders }) : o)));
  }
  Object.assign(gorev, alanlar);
  gorevleriYaz(gorevler);
}

// Formu düzenleme ya da ekleme hâline getirir. gorev null ise form boşalır
function duzenlemeyiAyarla(gorev) {
  const form = document.getElementById('gorev-formu');
  duzenlenen = gorev;
  if (gorev) aktarilanNot = null;   // not yerine var olan görev düzenleniyor
  form.reset();
  Object.keys(KURALLAR).forEach((id) => hataYaz(document.getElementById(id), ''));
  yeniDersAlaniniAc(false);
  document.getElementById('gorev-tarih').min = gorev ? '' : gunAnahtari(Date.now());
  if (gorev) {
    document.getElementById('gorev-adi').value = gorev.ad;
    document.getElementById('gorev-ders').value = dersler.some((d) => d.id === gorev.ders) ? gorev.ders : '';
    document.querySelector('input[name="tahmin"][value="' + gorev.tahmin + '"]').checked = true;
    document.getElementById('gorev-tarih').value = gorev.tarih;
  }
  document.getElementById('gorev-kaydet').textContent = gorev ? 'Değişikliği kaydet' : 'Görevi ekle';
  document.getElementById('duzenle-vazgec').hidden = !gorev;
  document.getElementById('gorev-adi-etiketi').textContent = gorev ? 'Görevi düzenle' : 'Ne çalışacaksın?';
  form.classList.toggle('yazici--duzenle', Boolean(gorev));
  tahminiGoster();
  dersRenginiGoster();
}

// Görevi odadaki sayaca seçer ve odaya geçer. Süren çalışma varsa kesilmez, görevi değişir.
function goreviCalis(id) {
  const sayac = sayaciOku();
  sayac.gorevId = id;
  depoyaYaz(DEPO.sayac, sayac);
  location.href = 'index.html';
}

// Süzgeçleri ilk hâline getirir: yeni eklenen görev listede mutlaka görünsün
function suzgeciSifirla() {
  secim.arama = '';
  document.getElementById('arama').value = '';
  secim.durum = 'bekleyen';
  document.querySelector('#durum-secimi input[value="bekleyen"]').checked = true;
  dersSuzgeciniSec('');
}

function dersSuzgeciniSec(ders) {
  secim.ders = ders;
  document.querySelectorAll('#ders-secimi .cip').forEach((c) => {
    c.classList.toggle('aktif', c.dataset.ders === ders);
    c.setAttribute('aria-pressed', String(c.dataset.ders === ders));
  });
}

// Liste yeniden yazılınca odak kaybolmasın: aynı sıradaki satıra, liste boşsa görev adına geçer
function satiraOdaklan(sira) {
  const kutular = document.querySelectorAll('.gorev__kutu');
  (kutular[Math.min(sira, kutular.length - 1)] || document.getElementById('gorev-adi')).focus();
}

function satirSirasi(oge) {
  return [...document.querySelectorAll('.gorev')].indexOf(oge.closest('.gorev'));
}

/* ---------- Olaylar ---------- */

function olaylariBagla() {
  const form = document.getElementById('gorev-formu');
  const sonuc = document.getElementById('gorev-sonuc');

  form.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const gecerli = Object.keys(KURALLAR).map(alaniDenetle);
    const ilkHatali = Object.keys(KURALLAR)[gecerli.indexOf(false)];
    if (ilkHatali) {
      document.getElementById(ilkHatali).focus();
      sonuc.hidden = true;
      return;
    }

    const alanlar = {
      ad: document.getElementById('gorev-adi').value.trim(),
      ders: document.getElementById('gorev-ders').value,
      tahmin: Number(degerOku('gorev-tahmin')),
      tarih: document.getElementById('gorev-tarih').value
    };
    if (duzenlenen) {
      goreviGuncelle(duzenlenen.id, alanlar);
      sonuc.textContent = 'Kaydedildi: "' + alanlar.ad + '".';
    } else {
      yeniGorevEkle(alanlar);
      if (aktarilanNot) notuSil(aktarilanNot.id);   // not artık görev oldu
      aktarilanNot = null;
      suzgeciSifirla();
      sonuc.textContent = 'Eklendi: "' + alanlar.ad + '". Listede "Çalış" düğmesine basınca odada bu görev seçili gelir.';
    }
    sonuc.hidden = false;
    duzenlemeyiAyarla(null);
    document.getElementById('gorev-adi').focus();
    listeyiYaz();
  });

  document.getElementById('duzenle-vazgec').addEventListener('click', () => {
    duzenlemeyiAyarla(null);
    document.getElementById('gorev-adi').focus();
  });

  // Hata görünürken yazdıkça yeniden denetlenir. Hata ancak alandan çıkınca silinseydi, düğmeye
  // basıldığı anda form kayar ve ilk tıklama boşa giderdi
  form.addEventListener('input', (olay) => {
    if (KURALLAR[olay.target.id] && olay.target.getAttribute('aria-invalid') === 'true') alaniDenetle(olay.target.id);
  });

  // Alanı terk edince o alan denetlenir
  form.addEventListener('focusout', (olay) => {
    if (KURALLAR[olay.target.id] && olay.target.value) alaniDenetle(olay.target.id);
  });

  // Ders listesi: "+ Yeni ders ekle" seçilince alan açılır, başka ders seçilince kapanır
  document.getElementById('gorev-ders').addEventListener('change', (olay) => {
    yeniDersAlaniniAc(olay.target.value === YENI_DERS);
    dersRenginiGoster();
  });
  document.getElementById('yeni-ders-kaydet').addEventListener('click', yeniDersiKaydet);
  document.getElementById('yeni-ders-vazgec').addEventListener('click', () => {
    yeniDersAlaniniAc(false);
    const secim = document.getElementById('gorev-ders');
    secim.value = '';
    dersRenginiGoster();
    secim.focus();
  });
  // Ders adında Enter ana formu göndermesin, dersi eklesin
  document.getElementById('yeni-ders-adi').addEventListener('keydown', (olay) => {
    if (olay.key !== 'Enter') return;
    olay.preventDefault();
    yeniDersiKaydet();
  });

  // Blok seçilince dolu bloklar ve süre yazısı güncellenir
  document.getElementById('tahmin-bloklar').addEventListener('change', () => {
    tahminiGoster();
    alaniDenetle('gorev-tahmin');
  });

  document.getElementById('arama').addEventListener('input', (olay) => {
    secim.arama = olay.target.value;
    listeyiYaz();
  });

  document.getElementById('durum-secimi').addEventListener('change', (olay) => {
    secim.durum = olay.target.value;   // radyo düğmesinin değeri: bekleyen, biten, hepsi
    listeyiYaz();
  });

  document.getElementById('ders-secimi').addEventListener('click', (olay) => {
    const cip = olay.target.closest('.cip');
    if (!cip) return;
    dersSuzgeciniSec(cip.dataset.ders);
    listeyiYaz();
  });

  // Listedeki kutu ve sil düğmeleri: tek dinleyici, olay yukarı kabarır
  const liste = document.getElementById('gorev-listesi');
  liste.addEventListener('change', (olay) => {
    if (!olay.target.matches('.gorev__kutu')) return;
    const gorevler = gorevleriOku();
    const gorev = gorevler.find((g) => g.id === olay.target.dataset.id);
    if (!gorev) {   // başka sekmede silinmiş
      listeyiYaz();
      return;
    }
    const sira = satirSirasi(olay.target);
    let mesaj = 'Yeniden bekliyor: ' + gorev.ad;
    gorev.bitti = olay.target.checked;
    // Bitiş tarihi istatistik sayfasında sayılır; tik kaldırılınca silinir
    if (gorev.bitti) {
      gorev.bitisZamani = new Date().toISOString();
      const eklenen = sayacsizPomodorolariEkle(gorev);
      mesaj = 'Bitti: ' + gorev.ad + (eklenen ? '. ' + eklenen + ' pomodoro istatistiğe eklendi.' : '');
    } else {
      delete gorev.bitisZamani;
      sayacsizPomodorolariGeriAl(gorev);
    }
    gorevleriYaz(gorevler);
    bildirimGoster(mesaj);
    listeyiYaz();
    satiraOdaklan(sira);
  });

  liste.addEventListener('click', (olay) => {
    const dugme = olay.target.closest('button');
    if (!dugme) return;
    const id = dugme.dataset.id;
    if (dugme.dataset.eylem === 'calis') goreviCalis(id);
    else if (dugme.dataset.eylem === 'duzenle') {
      duzenlemeyiAyarla(gorevleriOku().find((g) => g.id === id));
      sonuc.hidden = true;
      document.getElementById('gorev-adi').focus();
      form.scrollIntoView({ block: 'center', behavior: hareketAzaltilsinMi() ? 'auto' : 'smooth' });
    } else {
      if (duzenlenen && duzenlenen.id === id) duzenlemeyiAyarla(null);
      const sira = satirSirasi(dugme);
      goreviSil(id, listeyiYaz);
      satiraOdaklan(sira);
    }
  });

  // Sayaç başka sekmede bir pomodoro bitirirse liste güncellensin
  window.addEventListener('storage', (olay) => {
    if (olay.key === DEPO.gorevler) listeyiYaz();
  });
  window.addEventListener('turbitti', listeyiYaz);   // tur bu sayfadayken bitti
}

async function baslat() {
  const kutu = document.getElementById('gorev-durum');
  durumGoster(kutu, 'yukleniyor', 'Dersler yükleniyor…');
  try {
    const veri = await odaVerisiniGetir();
    dersler = veri.dersler;
    durumGizle(kutu);
    dersleriKur();
    listeyiYaz();
  } catch (hata) {
    // Ders listesi gelmese de sayfa çalışır: "Diğer" ve kullanıcının dersleri kullanılır
    dersler = [DIGER_DERS].concat(ozelDersleriOku());
    dersleriKur();
    listeyiYaz();
    durumGoster(kutu, 'hata', hata.message + ' Şimdilik "Diğer" dersini ya da kendi eklediğin dersleri kullanabilirsin.', baslat);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('gorev-tarih').min = gunAnahtari(Date.now());
  tahminBloklariniKur();
  olaylariBagla();
  notuFormaAl();
  baslat();
  setInterval(ozetiYaz, 60000);   // bitiş saati güncel kalsın
});
