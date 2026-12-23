/*
 * oda.js – Ana sayfa: pomodoro sayacı, piksel sahne (sahne.js) ve ses karıştırıcı.
 *
 * Sayacın durumu localStorage'da tutulur. Böylece başka sayfaya geçip dönünce
 * ya da sayfayı yenileyince sayaç kaldığı yerden devam eder.
 * Süre, "bitiş anı - şimdi" diye hesaplanır; setInterval kaysa bile sayaç doğru kalır.
 * Site iki sekmede açıksa ikisi aynı kaydı izler; biten çalışma yalnızca bir kez yazılır.
 */

let ayarlar = ayarlariOku();
let sayac = null;
let molaOnerileri = [];

/* ---------- Sayaç durumu ---------- */

function sayaciKaydet() {
  depoyaYaz(DEPO.sayac, sayac);
}

function kalanMs() {
  return sayac.calisiyor ? Math.max(0, sayac.bitis - Date.now()) : sayac.kalanMs;
}

// Tur başlamadıysa süresini ayarlardaki yeni süreye çeker
function baslamamisTuruYenile() {
  if (turBasladiMi(sayac)) return;
  sayac.sureMs = ayarlar[sayac.mod] * 60000;
  sayac.kalanMs = sayac.sureMs;
}

/* ---------- Ekran ---------- */

function ekraniGuncelle() {
  const kalan = kalanMs();
  const metin = saatYaz(kalan);
  document.getElementById('sayac').textContent = metin;
  document.title = (sayac.calisiyor ? metin + ' ' : '') + MOD_ADLARI[sayac.mod] + ' | Pawdoro';

  const gecen = 1 - kalan / sayac.sureMs;
  document.getElementById('ilerleme-cubugu').style.transform = 'scaleX(' + Math.min(1, Math.max(0, gecen)) + ')';
}

// Mod değişince oda da değişir: çalışırken gece ve yağmur, molada şafak (sahne.js)
function moduGoster(ilk) {
  const molada = sayac.mod !== 'calisma';

  // Piksel sahneye ne olduğunu söyle: çalışma başlamadıysa kız yatakta bekler,
  // Başlat'a basılınca (ya da duraklatılmışsa) masadadır. "Çalışma" türüne tıklamak tek başına başlatmaz.
  if (Sahne.kalem) sahneDurumu(molada ? 'mola' : turBasladiMi(sayac) ? 'calisma' : 'bos', ilk === true);
  document.body.dataset.mod = molada ? 'mola' : 'calisma';
  document.getElementById('oda-baslik').textContent = MOD_ADLARI[sayac.mod];

  // Tür düğmelerle elle de seçilebilir; seçilmezse sıra kendiliğinden ilerler
  document.querySelectorAll('.mod').forEach((dugme) => {
    const secili = dugme.dataset.mod === sayac.mod;
    dugme.classList.toggle('aktif', secili);
    dugme.setAttribute('aria-pressed', String(secili));
  });
  // Molada az önce biten tur, çalışmada sıradaki tur yazar
  const biten = molada && sayac.dongu > 0 ? sayac.dongu - 1 : sayac.dongu;
  const tur = (biten % ayarlar.uzunMolaAraligi) + 1;
  document.getElementById('evre').textContent = 'Tur ' + tur + ' / ' + ayarlar.uzunMolaAraligi;
  // Molada "Sıfırla"nın yerini "Molayı atla" alır; ikisi birden panele sığmıyor
  document.getElementById('atla').hidden = !molada;
  // Çalışırken aynı yerde "Bitir" durur: yanlışlıkla sıfırlayıp dakikaları kaybetmek zorlaşır
  document.getElementById('sifirla').hidden = molada || sayac.calisiyor;
  document.getElementById('bitir').hidden = molada || !sayac.calisiyor;

  // Sayaç çalışırken kurulum gizlenir; duraklatınca ya da sıfırlayınca geri gelir
  document.getElementById('kurulum').hidden = sayac.calisiyor;

  const baslat = document.getElementById('baslat');
  if (sayac.calisiyor) baslat.textContent = 'Duraklat';
  else baslat.textContent = turBasladiMi(sayac) ? 'Devam et' : 'Başlat';
  baslat.classList.toggle('dugme--duraklat', sayac.calisiyor);   // çalışırken düğme pembe olur

  const oneri = document.getElementById('mola-onerisi');
  oneri.hidden = !molada || !molaOnerileri.length;
  if (molada && molaOnerileri.length && !oneri.textContent) {
    oneri.textContent = molaOnerileri[Math.floor(Math.random() * molaOnerileri.length)];
  }
  if (!molada) oneri.textContent = '';
  notlariGoster(!molada && turBasladiMi(sayac));   // notlar.js
  saatiCalistir(!molada && sayac.calisiyor);       // ses.js: tik tak yalnızca çalışırken

  ekraniGuncelle();
}

function gunlukYaz() {
  const bugun = gunAnahtari(Date.now());
  const sayi = oturumlariOku().filter((o) => gunAnahtari(o.zaman) === bugun).length;
  const metin = 'Bugün ' + sayi + ' / ' + ayarlar.gunlukHedef + ' pomodoro';
  document.getElementById('gunluk').textContent = sayi >= ayarlar.gunlukHedef ? metin + '. Hedefe ulaştın.' : metin;
}

/* ---------- Sayaç işlemleri ---------- */

function baslatDuraklat() {
  if (sayac.calisiyor) {
    sayac.kalanMs = kalanMs();
    sayac.calisiyor = false;
    sayac.bitis = null;
  } else {
    if (!turBasladiMi(sayac)) {
      sayac.dongu = sayaciOku().dongu;   // sayfa uzun süre açık kaldıysa turlar baştan sayılır
      if (!seciliGorev()) sayac.gorevId = '';   // görev bitmiş ya da silinmiş
    }
    sayac.bitis = Date.now() + sayac.kalanMs;
    sayac.calisiyor = true;
  }
  sayaciKaydet();
  moduGoster();
}

// Molayı beklemeden bitirir; sıradaki çalışma hemen başlar. Ara durum (kız yatakta)
// gösterilmediği için sahne moladan doğrudan masaya geçer.
function molayiAtla() {
  if (sayac.mod === 'calisma') return;
  turuKur(sayac, 'calisma', ayarlar.calisma);
  baslatDuraklat();
}

// Bundan kısa çalışma bir pomodoro sayılmaz (en kısa çalışma ayarıyla aynı)
const EN_KISA_CALISMA = SINIRLAR.calisma.en;

// Çalışmayı süresi dolmadan bitirir: geçen dakikalar geçmişe ve göreve yazılır, mola gelir
function erkenBitir() {
  if (!sayac.calisiyor || sayac.mod !== 'calisma') return;
  const dakika = Math.floor((sayac.sureMs - kalanMs()) / 60000);
  if (dakika < EN_KISA_CALISMA) {
    bildirimGoster(EN_KISA_CALISMA + ' dakikadan kısa çalışma kaydedilmez. Sayaç sürüyor.');
    return;
  }
  const onceki = Object.assign({}, sayac);
  sayac.sureMs = dakika * 60000;   // geçmişe planlanan değil, çalışılan süre yazılsın
  sayac.bitis = Date.now();
  const bitis = sayac.bitis;
  sayaciKaydet();
  turuBitir(bitis, true);   // ortak.js
  turSonrasiniGoster();
  document.getElementById('baslat').focus();   // basılan düğme gizlendi, klavye odağı kaybolmasın
  bildirimGoster(dakika + ' dakika kaydedildi. Mola zamanı.', () => erkenBitirmeyiGeriAl(onceki, bitis));
}

// Yazılan kaydı siler, görevin sayısını düşürür; sayaç hiç durmamış gibi sürer
function erkenBitirmeyiGeriAl(onceki, bitis) {
  const zaman = new Date(bitis).toISOString();
  const oturumlar = oturumlariOku();
  const kayit = oturumlar.find((o) => o.zaman === zaman && !o.elle);
  if (kayit) {
    depoyaYaz(DEPO.oturumlar, oturumlar.filter((o) => o !== kayit));
    const gorevler = gorevleriOku();
    const gorev = gorevler.find((g) => g.id === kayit.gorevId);
    if (gorev && gorev.yapilan > 0) {
      gorev.yapilan -= 1;
      gorevleriYaz(gorevler);
    }
  }
  sayac = onceki;
  sayaciKaydet();
  turSonrasiniGoster();
}

// Turu baştan kurar. Yarıda kalan bir tur varsa "Geri al" ile kaldığı yere dönülür.
function moduDegistir(mod) {
  const yarida = turBasladiMi(sayac) ? Object.assign({}, sayac, { kalanMs: kalanMs() }) : null;
  turuKur(sayac, mod, ayarlar[mod]);
  sayaciKaydet();
  moduGoster();
  if (!yarida) return;
  const mesaj = yarida.mod === 'calisma'
    ? 'Yarıda kalan tur silindi (' + saatYaz(yarida.kalanMs) + ' kalmıştı).'
    : 'Mola yarıda kesildi.';
  bildirimGoster(mesaj, () => {
    sayac = yarida;
    if (sayac.calisiyor) sayac.bitis = Date.now() + sayac.kalanMs;
    sayaciKaydet();
    moduGoster();
  });
}

function tik() {
  if (!sayac.calisiyor || kalanMs() > 0) {
    ekraniGuncelle();
    return;
  }
  turuBitir(sayac.bitis);   // ortak.js; başka sekme bitirdiyse yalnızca onun kaydı okunur
  turSonrasiniGoster();
}

function turSonrasiniGoster() {
  sayac = sayaciOku();
  gorevSeceneginiDoldur();
  gunlukYaz();
  moduGoster();
}

/* ---------- Oturum kurulumu ---------- */

// Başlamadan önce süreler buradan seçilir. Sayaç çalışırken kurulum gizlenir.
// Kurallar ortak.js'deki SINIRLAR'dan gelir. Burada: hangi alan hangi ayar
const KURULUM_ALANLARI = {
  'kur-calisma': 'calisma',
  'kur-mola': 'kisaMola',
  'kur-uzun': 'uzunMola',
  'kur-aralik': 'uzunMolaAraligi'
};

function kurulumAlaniniDenetle(id) {
  const alan = document.getElementById(id);
  const mesaj = sureHatasi(KURULUM_ALANLARI[id], alan.value, document.getElementById('kur-mola').value);
  document.getElementById(id + '-hata').textContent = mesaj;
  alan.setAttribute('aria-invalid', mesaj ? 'true' : 'false');
  return !mesaj;
}

function kurulumuGoster() {
  Object.entries(KURULUM_ALANLARI).forEach(([id, ayar]) => { document.getElementById(id).value = ayarlar[ayar]; });
  document.getElementById('oto-mola').checked = ayarlar.otomatikMola;
  document.getElementById('oto-calisma').checked = ayarlar.otomatikCalisma;
  document.querySelectorAll('.hazir').forEach((dugme) => {
    const secili = Number(dugme.dataset.calisma) === ayarlar.calisma &&
      Number(dugme.dataset.mola) === ayarlar.kisaMola && Number(dugme.dataset.uzun) === ayarlar.uzunMola;
    dugme.classList.toggle('aktif', secili);
    dugme.setAttribute('aria-pressed', String(secili));
  });
  document.getElementById('kurulum-ozet').textContent =
    ayarlar.calisma + ' dakika çalışma, ' + ayarlar.kisaMola + ' dakika mola. Her ' +
    ayarlar.uzunMolaAraligi + ' pomodoroda bir ' + ayarlar.uzunMola + ' dakika uzun mola.';
}

// Yeni süreleri kaydeder. Tur başlamadıysa ekrandaki süre de değişir; yarıda duran tura dokunulmaz
function kurulumuKaydet(yeni) {
  Object.assign(ayarlar, yeni);
  ayarlar.otomatikMola = document.getElementById('oto-mola').checked;
  ayarlar.otomatikCalisma = document.getElementById('oto-calisma').checked;
  depoyaYaz(DEPO.ayarlar, ayarlar);
  if (turBasladiMi(sayac)) bildirimGoster('Kaydedildi. Yeni süreler sıradaki turda geçerli olur.');
  else {
    baslamamisTuruYenile();
    sayaciKaydet();
  }
  kurulumuGoster();
  moduGoster();
}

function kurulumuBagla() {
  document.querySelectorAll('.hazir').forEach((dugme) => {
    dugme.addEventListener('click', () => {
      Object.keys(KURULUM_ALANLARI).forEach((id) => {
        document.getElementById(id + '-hata').textContent = '';
        document.getElementById(id).setAttribute('aria-invalid', 'false');
      });
      kurulumuKaydet({
        calisma: Number(dugme.dataset.calisma),
        kisaMola: Number(dugme.dataset.mola),
        uzunMola: Number(dugme.dataset.uzun)
      });
    });
  });

  // Elle yazılan süre, alan terk edilince denetlenir; hepsi geçerliyse kaydedilir
  Object.keys(KURULUM_ALANLARI).forEach((id) => {
    document.getElementById(id).addEventListener('change', () => {
      const gecerli = Object.keys(KURULUM_ALANLARI).map(kurulumAlaniniDenetle).every(Boolean);
      if (!gecerli) return;
      const yeni = {};
      Object.entries(KURULUM_ALANLARI).forEach(([alan, ayar]) => { yeni[ayar] = Number(document.getElementById(alan).value); });
      kurulumuKaydet(yeni);
    });
  });

  ['oto-mola', 'oto-calisma'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => {
      ayarlar.otomatikMola = document.getElementById('oto-mola').checked;
      ayarlar.otomatikCalisma = document.getElementById('oto-calisma').checked;
      depoyaYaz(DEPO.ayarlar, ayarlar);
    });
  });
}

/* ---------- Görev seçimi ---------- */

// Seçili görev: bekliyorsa ya da süren tur ona aitse. Silinmiş ya da bitmişse undefined
function seciliGorev() {
  return gorevleriOku().find((g) => g.id === sayac.gorevId && (!g.bitti || turBasladiMi(sayac)));
}

function gorevSeceneginiDoldur() {
  const secim = document.getElementById('aktif-gorev');
  const secili = seciliGorev();
  const gorevler = gorevleriOku().filter((g) => !g.bitti || (secili && g.id === secili.id));
  secim.replaceChildren(secim.options[0], ...gorevler.map((g) => {
    const secenek = ogeOlustur('option', '', g.ad + ' (' + g.yapilan + '/' + g.tahmin + ')');
    secenek.value = g.id;
    return secenek;
  }));
  secim.value = secili ? secili.id : '';
  gorevSatiriniYaz();
}

// Sayacın üstündeki satır: hangi göreve çalışıldığı hep görünür, tıklayınca seçim açılır
function gorevSatiriniYaz() {
  const gorev = seciliGorev();
  const satir = document.getElementById('gorev-satiri');
  document.getElementById('gorev-satiri-ad').textContent = gorev ? gorev.ad : 'Görev seç';
  document.getElementById('gorev-satiri-sayi').textContent = gorev ? gorev.yapilan + '/' + gorev.tahmin : '';
  satir.classList.toggle('gorev-satiri--secili', Boolean(gorev));
  satir.title = gorev ? 'Görevi değiştir' : 'Hangi göreve çalışacağını seç';
}

/* ---------- Ses karıştırıcı ---------- */

function karistiriciyiBagla() {
  const dugme = document.getElementById('ses-dugmesi');
  const kayitli = depodanOku(DEPO.sesler, {});

  document.querySelectorAll('[data-ses]').forEach((kaydirici) => {
    if (kayitli[kaydirici.dataset.ses] !== undefined) kaydirici.value = kayitli[kaydirici.dataset.ses];
    kaydirici.addEventListener('input', () => {
      sesDuzeyiAyarla(kaydirici.dataset.ses, Number(kaydirici.value));
      kayitli[kaydirici.dataset.ses] = Number(kaydirici.value);
      depoyaYaz(DEPO.sesler, kayitli);
    });
    // Ses kapalıyken çubuğu oynatan duymak istiyordur: bırakınca sesler açılır
    kaydirici.addEventListener('change', () => {
      if (kaydirici.dataset.ses === 'zil') return;   // zil karıştırıcıdan bağımsız çalar
      if (!Ses.acik && Number(kaydirici.value) > 0) dugme.click();
    });
  });

  document.getElementById('zil-dene').addEventListener('click', zilCal);
  dugme.addEventListener('click', () => {
    const ac = !Ses.acik;
    sesleriAcKapa(ac);
    if (ac) document.querySelectorAll('[data-ses]').forEach((k) => sesDuzeyiAyarla(k.dataset.ses, Number(k.value)));
    dugme.textContent = ac ? 'Sesleri kapat' : 'Sesleri aç';
    dugme.setAttribute('aria-pressed', String(ac));
  });
}

/* ---------- Ek ayarlar çekmecesi ---------- */

// Çark düğmesi süre ayarlarını, görev seçimini ve günlük sayıyı açıp kapatır. Açılınca
// odak çekmeceye geçer; Esc kapatır ve odağı düğmeye geri verir. odak: odaklanacak alan
function cekmeceyiAc(acik, odak) {
  const dugme = document.getElementById('ek-ayar-dugmesi');
  const cekmece = document.getElementById('ek-ayarlar');
  cekmece.hidden = !acik;
  dugme.setAttribute('aria-expanded', String(acik));
  dugme.setAttribute('aria-label', acik ? 'Oturum ayarlarını kapat' : 'Oturum ayarları ve görev');
  if (!acik) return;
  const kurulumGizli = document.getElementById('kurulum').hidden;   // sayaç çalışırken
  (odak || cekmece.querySelector(kurulumGizli ? 'select' : '.hazir')).focus();
}

function cekmeceyiBagla() {
  const dugme = document.getElementById('ek-ayar-dugmesi');
  const acikMi = () => dugme.getAttribute('aria-expanded') === 'true';
  dugme.addEventListener('click', () => cekmeceyiAc(!acikMi()));
  document.getElementById('gorev-satiri').addEventListener('click', () => cekmeceyiAc(true, document.getElementById('aktif-gorev')));
  document.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape' && acikMi()) {
      cekmeceyiAc(false);
      dugme.focus();
    }
  });
}

/* ---------- Başlangıç ---------- */

async function molaOnerileriniGetir() {
  const kutu = document.getElementById('oda-durum');
  try {
    const veri = await odaVerisiniGetir();
    molaOnerileri = veri.molaOnerileri;
    durumGizle(kutu);
    moduGoster();
  } catch (hata) {
    durumGoster(kutu, 'hata', 'Mola önerileri yüklenemedi: ' + hata.message, molaOnerileriniGetir);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  sayac = sayaciOku();
  // Sayaç dururken ayarlar değiştiyse yeni süreyle başlasın
  baslamamisTuruYenile();

  document.getElementById('baslat').addEventListener('click', () => baslatDuraklat());
  document.getElementById('bitir').addEventListener('click', erkenBitir);
  document.getElementById('sifirla').addEventListener('click', () => moduDegistir(sayac.mod));
  document.getElementById('atla').addEventListener('click', molayiAtla);
  document.querySelectorAll('.mod').forEach((dugme) => {
    dugme.addEventListener('click', () => {
      if (dugme.dataset.mod !== sayac.mod) moduDegistir(dugme.dataset.mod);   // zaten seçiliyse sayaç sürsün
    });
  });

  document.getElementById('aktif-gorev').addEventListener('change', (olay) => {
    sayac.gorevId = olay.target.value;
    sayaciKaydet();
    gorevSatiriniYaz();
  });

  // Boşluk tuşu: bir alana yazı yazılmıyorsa sayacı başlatır ya da duraklatır
  document.addEventListener('keydown', (olay) => {
    if (olay.key === ' ' && olay.target === document.body) {
      olay.preventDefault();
      baslatDuraklat();
    }
  });

  // Başka sekmede ayarlar ya da görevler değişirse burası da güncellensin
  window.addEventListener('storage', (olay) => {
    if (olay.key === DEPO.ayarlar) {
      ayarlar = ayarlariOku();
      baslamamisTuruYenile();
      gunlukYaz();
      kurulumuGoster();
      moduGoster();
    }
    if (olay.key === DEPO.gorevler) gorevSeceneginiDoldur();
    if (olay.key === DEPO.oturumlar) gunlukYaz();
    // Öbür sekmede başlatılan ya da duraklatılan sayaç burada da aynı olur
    if (olay.key === DEPO.sayac) {
      sayac = sayaciOku();
      gorevSeceneginiDoldur();
      moduGoster();
    }
  });

  kurulumuBagla();
  kurulumuGoster();
  cekmeceyiBagla();
  gorevSeceneginiDoldur();
  gunlukYaz();
  moduGoster();
  tik(); // sayfa kapalıyken süre dolduysa hemen işlensin
  setInterval(tik, 250);

  karistiriciyiBagla();
  sahneyiBaslat();
  moduGoster(true);
  molaOnerileriniGetir();
});
