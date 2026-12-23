/*
 * istatistik.js – Çalışma geçmişinden özet, günlük çubuk grafik, çalışma takvimi ve ders dağılımı.
 * Grafik kütüphanesiz çizilir: SVG öğeleri createElementNS ile tek tek oluşturulur.
 */

const SVG = 'http://www.w3.org/2000/svg';
let dersler = [];

function svgOgesi(etiket, nitelikler, metin) {
  const oge = document.createElementNS(SVG, etiket);
  Object.entries(nitelikler).forEach(([ad, deger]) => oge.setAttribute(ad, deger));
  if (metin !== undefined) oge.textContent = metin;
  return oge;
}

// Bugünden geriye "gunSayisi" günün anahtarları, eskiden yeniye
function sonGunler(gunSayisi) {
  return Array.from({ length: gunSayisi }, (_, i) => {
    const gun = new Date();
    gun.setDate(gun.getDate() - (gunSayisi - 1 - i));
    return gunAnahtari(gun);
  });
}

// Bugünden (ya da bugün boşsa dünden) geriye kaç gün üst üste çalışılmış
function seriHesapla(oturumlar) {
  const gunler = new Set(oturumlar.map((o) => gunAnahtari(o.zaman)));
  const gun = new Date();
  if (!gunler.has(gunAnahtari(gun))) gun.setDate(gun.getDate() - 1);
  let seri = 0;
  while (gunler.has(gunAnahtari(gun))) {
    seri += 1;
    gun.setDate(gun.getDate() - 1);
  }
  return seri;
}

function grafikCiz(gunler, dakikalar, hedefDakika) {
  const svg = document.getElementById('gun-grafigi');
  const g = Math.max(300, svg.clientWidth || 640);   // ekrandaki genişlik; yükseklik ve yazılar hep aynı boyda kalır
  const y = 260;
  const alt = 30;
  const ust = 24;   // en uzun çubuğun üstündeki süre yazısına yer
  svg.setAttribute('viewBox', '0 0 ' + g + ' ' + y);
  svg.replaceChildren();

  const enCok = Math.max(hedefDakika, ...dakikalar, 30);
  const olcek = (y - alt - ust) / enCok;
  const aralik = g / gunler.length;
  const cubukG = Math.min(44, aralik * 0.62);

  const enUzun = dakikalar.indexOf(Math.max(...dakikalar));

  // Hedef çizgisi
  const hedefY = y - alt - hedefDakika * olcek;
  svg.appendChild(svgOgesi('line', { x1: 0, x2: g, y1: hedefY, y2: hedefY, class: 'grafik__hedef' }));

  gunler.forEach((gun, i) => {
    const x = i * aralik + (aralik - cubukG) / 2;
    const boy = dakikalar[i] * olcek;
    const tarih = new Date(gun + 'T00:00');
    const cubuk = svgOgesi('rect', {
      x, y: y - alt - boy, width: cubukG, height: Math.max(boy, 0), rx: 3,
      class: dakikalar[i] >= hedefDakika ? 'grafik__cubuk grafik__cubuk--hedef' : 'grafik__cubuk'
    });
    cubuk.appendChild(svgOgesi('title', {}, tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ': ' + sureYaz(dakikalar[i])));
    svg.appendChild(cubuk);

    // Süre çubuğun üstünde yazar; 30 günlükte çubuklar dar olduğu için yalnızca en uzun günde
    if (dakikalar[i] && (gunler.length <= 7 || i === enUzun)) {
      const orta = Math.min(g - 22, Math.max(22, x + cubukG / 2));
      svg.appendChild(svgOgesi('text', { x: orta, y: y - alt - boy - 6, class: 'grafik__deger' }, kisaSure(dakikalar[i])));
    }

    // 30 günlükte her etiket sığmaz; beş günde bir yazılır
    if (gunler.length <= 7 || i % 5 === 0 || i === gunler.length - 1) {
      const etiket = gunler.length <= 7
        ? tarih.toLocaleDateString('tr-TR', { weekday: 'short' })
        : String(tarih.getDate());
      svg.appendChild(svgOgesi('text', { x: x + cubukG / 2, y: y - 8, class: 'grafik__etiket' }, etiket));
    }
  });
}

// Çubuğun üstüne sığacak kadar kısa süre: "45 dk", "1,7 sa"
function kisaSure(dakika) {
  return dakika < 60 ? Math.round(dakika) + ' dk' : (dakika / 60).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' sa';
}

// Grafiğe dokununca o günün süresi altta yazar (telefonda fareyle üstüne gelme yok)
function grafikGununuYaz(olay) {
  const cerceve = olay.currentTarget.getBoundingClientRect();
  const gunler = sonGunler(Number(document.getElementById('aralik').value));
  const sira = Math.min(gunler.length - 1, Math.max(0, Math.floor((olay.clientX - cerceve.left) / cerceve.width * gunler.length)));
  const dakika = oturumlariOku().filter((o) => gunAnahtari(o.zaman) === gunler[sira]).reduce((t, o) => t + o.dakika, 0);
  document.getElementById('grafik-gun').textContent =
    new Date(gunler[sira] + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) + ': ' +
    (dakika ? sureYaz(dakika) : 'çalışma yok');
}

// Grafiğin ekran okuyucu için yazılı özeti
function grafikAciklamasi(gunler, dakikalar) {
  const dolu = gunler
    .map((gun, i) => ({ gun, dakika: dakikalar[i] }))
    .filter((g) => g.dakika)
    .map((g) => new Date(g.gun + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' ' + sureYaz(g.dakika));
  return dolu.length ? 'Günlere göre çalışma: ' + dolu.join(', ') + '.' : 'Bu aralıkta çalışma yok.';
}

// "Önceki 7 güne göre 1 sa daha fazla": aynı uzunluktaki bir önceki dönemle kıyas
function kiyasYaz(tumOturumlar, gunSayisi, toplam) {
  const onceki = sonGunler(gunSayisi * 2).slice(0, gunSayisi);
  const oncekiToplam = tumOturumlar.filter((o) => onceki.includes(gunAnahtari(o.zaman))).reduce((t, o) => t + o.dakika, 0);
  const oge = document.getElementById('ozet-kiyas');
  oge.hidden = !oncekiToplam;   // kıyaslanacak dönem yoksa cümle de yok
  if (!oncekiToplam) return;
  const fark = toplam - oncekiToplam;
  oge.textContent = 'Önceki ' + gunSayisi + (fark
    ? ' güne göre ' + sureYaz(Math.abs(fark)) + (fark > 0 ? ' daha fazla' : ' daha az') + ' çalıştın.'
    : ' günle aynı süre çalıştın.');
}

/* ---------- Çalışma takvimi ---------- */

const TAKVIM_HAFTA = 16;

// 0 boş, 4 günlük hedefe ulaşılmış; aradakiler hedefin dörtte biri ve yarısıyla ayrılır
function takvimDuzeyi(dakika, hedef) {
  if (!dakika) return 0;
  const oran = dakika / hedef;
  return oran >= 1 ? 4 : oran >= 0.5 ? 3 : oran >= 0.25 ? 2 : 1;
}

// Son 16 hafta: her sütun bir hafta, her kare bir gün (üstte pazartesi)
function takvimiYaz(oturumlar, hedef) {
  const gunluk = {};
  oturumlar.forEach((o) => {
    const gun = gunAnahtari(o.zaman);
    gunluk[gun] = (gunluk[gun] || 0) + o.dakika;
  });

  const bugun = new Date();
  const haftaGunu = (bugun.getDay() + 6) % 7;   // pazartesi 0, pazar 6
  const gun = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - haftaGunu - (TAKVIM_HAFTA - 1) * 7);
  const kareler = [];
  const aylar = [];
  let doluGun = 0;
  let toplam = 0;

  for (let i = 0; i < TAKVIM_HAFTA * 7 - (6 - haftaGunu); i++) {
    // Ay adı, ayın ilk gününün düştüğü haftanın üstüne yazılır
    if (gun.getDate() === 1) {
      const ay = ogeOlustur('span', '', gun.toLocaleDateString('tr-TR', { month: 'short' }));
      ay.style.gridColumn = String(Math.floor(i / 7) + 1);
      aylar.push(ay);
    }
    const dakika = gunluk[gunAnahtari(gun)] || 0;
    if (dakika) { doluGun += 1; toplam += dakika; }
    const kare = ogeOlustur('span', 'takvim__gun');
    kare.dataset.duzey = String(takvimDuzeyi(dakika, hedef));
    kare.title = gun.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) + ': ' + (dakika ? sureYaz(dakika) : 'çalışma yok');
    kareler.push(kare);
    gun.setDate(gun.getDate() + 1);
  }

  document.getElementById('takvim-aylar').replaceChildren(...aylar);
  const takvim = document.getElementById('takvim');
  takvim.replaceChildren(...kareler);
  const ozet = doluGun ? 'Son ' + TAKVIM_HAFTA + ' haftada ' + doluGun + ' gün, toplam ' + sureYaz(toplam) + ' çalıştın.'
    : 'Çalıştığın günler burada renklenir.';
  takvim.setAttribute('aria-label', ozet);
  document.getElementById('takvim-ozet').textContent = ozet;
}

// Aralıkta tamamlanan görevler: Görevler sayfasında tik atılınca bitiş tarihi kaydedilir
function bitenGorevler(gunler) {
  return gorevleriOku().filter((g) => g.bitti && g.bitisZamani && gunler.includes(gunAnahtari(g.bitisZamani)));
}

function dagilimYaz(oturumlar, bitenler) {
  const liste = document.getElementById('ders-dagilimi');
  const toplamlar = {};
  // Silinmiş derslerin kayıtları tek bir "Diğer" satırında toplanır
  const ekle = (id) => (toplamlar[dersler.some((d) => d.id === id) ? id : DIGER_DERS.id] ||= { dakika: 0, gorev: 0 });
  oturumlar.forEach((o) => { ekle(o.ders).dakika += o.dakika; });
  bitenler.forEach((g) => { ekle(g.ders).gorev += 1; });
  const enCok = Math.max(...Object.values(toplamlar).map((t) => t.dakika), 1);

  const satirlar = Object.entries(toplamlar)
    .sort((a, b) => b[1].dakika - a[1].dakika || b[1].gorev - a[1].gorev)
    .map(([id, t]) => {
      const ders = dersler.find((d) => d.id === id) || DIGER_DERS;
      const parcalar = [];
      if (t.dakika) parcalar.push(sureYaz(t.dakika));
      if (t.gorev) parcalar.push(t.gorev + ' görev');
      const oge = ogeOlustur('li', 'dagilim__satir');
      oge.style.setProperty('--ders-renk', ders.renk);
      oge.style.setProperty('--oran', String(t.dakika / enCok));
      oge.append(ogeOlustur('span', 'dagilim__ad', ders.ad), ogeOlustur('span', 'dagilim__cubuk'), ogeOlustur('span', 'dagilim__sure', parcalar.join(', ')));
      return oge;
    });
  liste.replaceChildren(...satirlar);
}

// Biten görevler bitiş gününe göre gruplanır; her görevin yanında ona harcanan toplam süre yazar
function bitenleriYaz(bitenler, tumOturumlar) {
  const kap = document.getElementById('biten-gunler');
  const sure = {};
  tumOturumlar.forEach((o) => { if (o.gorevId) sure[o.gorevId] = (sure[o.gorevId] || 0) + o.dakika; });

  const gunler = {};
  bitenler.forEach((g) => { (gunler[gunAnahtari(g.bitisZamani)] ||= []).push(g); });
  const bugun = gunAnahtari(new Date());
  const dun = new Date(); dun.setDate(dun.getDate() - 1);

  const gruplar = Object.keys(gunler).sort().reverse().map((gun) => {
    const liste = gunler[gun].sort((a, b) => b.bitisZamani.localeCompare(a.bitisZamani));
    const toplam = liste.reduce((t, g) => t + (sure[g.id] || 0), 0);
    const ad = gun === bugun ? 'Bugün'
      : gun === gunAnahtari(dun) ? 'Dün'
      : new Date(gun + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

    const grup = ogeOlustur('section', 'biten-gun');
    const baslik = ogeOlustur('h3', 'biten-gun__baslik', ad);
    baslik.appendChild(ogeOlustur('span', 'biten-gun__toplam', liste.length + ' görev, ' + sureYaz(toplam)));
    const ul = ogeOlustur('ul', 'biten-liste');
    liste.forEach((g) => {
      const ders = dersler.find((d) => d.id === g.ders) || DIGER_DERS;
      const li = ogeOlustur('li', 'biten');
      li.style.setProperty('--ders-renk', ders.renk);
      const bilgi = ogeOlustur('div', 'biten__bilgi');
      bilgi.append(ogeOlustur('span', 'biten__ad', g.ad), ogeOlustur('span', 'biten__ders', ders.ad));
      const dk = sure[g.id] || 0;
      const sil = ogeOlustur('button', 'gorev__sil', '×');
      sil.type = 'button';
      sil.dataset.id = g.id;
      sil.setAttribute('aria-label', g.ad + ' görevini sil');
      sil.title = 'Görevi sil (çalışma süresi istatistikte kalır)';
      li.append(bilgi, ogeOlustur('span', 'biten__sure', dk ? sureYaz(dk) : 'süre yok'), sil);
      ul.appendChild(li);
    });
    grup.append(baslik, ul);
    return grup;
  });
  kap.replaceChildren(...gruplar);
  document.getElementById('biten-bos').hidden = bitenler.length > 0;
}

function istatistikYaz() {
  const gunSayisi = Number(document.getElementById('aralik').value);
  const ayarlar = ayarlariOku();
  const gunler = sonGunler(gunSayisi);
  const tumOturumlar = oturumlariOku();
  const oturumlar = tumOturumlar.filter((o) => gunler.includes(gunAnahtari(o.zaman)));

  const dakikalar = gunler.map((gun) => oturumlar.filter((o) => gunAnahtari(o.zaman) === gun).reduce((t, o) => t + o.dakika, 0));
  const toplam = dakikalar.reduce((t, d) => t + d, 0);

  document.getElementById('ozet-toplam').textContent = sureYaz(toplam);
  document.getElementById('ozet-sayi').textContent = String(oturumlar.length);
  document.getElementById('ozet-ortalama').textContent = sureYaz(toplam / gunSayisi);
  document.getElementById('ozet-seri').textContent = seriHesapla(tumOturumlar) + ' gün';
  const bitenler = bitenGorevler(gunler);
  document.getElementById('ozet-biten').textContent = String(bitenler.length);

  const hedef = ayarlar.gunlukHedef * ayarlar.calisma;
  grafikCiz(gunler, dakikalar, hedef);
  document.getElementById('gun-grafigi').setAttribute('aria-label', grafikAciklamasi(gunler, dakikalar));
  document.getElementById('grafik-notu').textContent =
    'Kesikli çizgi günlük hedefin: ' + sureYaz(hedef) + '. Süresini görmek için bir güne dokun.';
  document.getElementById('grafik-gun').textContent = '';
  kiyasYaz(tumOturumlar, gunSayisi, toplam);
  takvimiYaz(tumOturumlar, hedef);
  dagilimYaz(oturumlar, bitenler);
  bitenleriYaz(bitenler, tumOturumlar);
  document.getElementById('ist-bos').hidden = oturumlar.length > 0 || bitenler.length > 0;
}

async function baslat() {
  const kutu = document.getElementById('ist-durum');
  durumGoster(kutu, 'yukleniyor', 'Dersler yükleniyor…');
  try {
    const veri = await odaVerisiniGetir();
    dersler = veri.dersler;
    durumGizle(kutu);
  } catch (hata) {
    // Ders adları gelmese de grafik çizilebilir; yalnızca uyarı gösterilir
    durumGoster(kutu, 'hata', hata.message + ' Ders adları yerine "Diğer" yazılıyor.', baslat);
  }
  istatistikYaz();
}

/* ---------- Sıfırlama: iki adımlı, önce onay sorulur ---------- */

function sifirlamaOnayi(acik) {
  const onay = document.getElementById('sifirla-onay');
  const ac = document.getElementById('sifirla-ac');
  onay.hidden = !acik;
  ac.hidden = acik;
  if (acik) {
    const sayi = oturumlariOku().length;
    const tarihli = gorevleriOku().filter((g) => g.bitisZamani).length;
    const parcalar = [];
    if (sayi) parcalar.push(sayi + ' çalışma kaydı');
    if (tarihli) parcalar.push(tarihli + ' görevin bitiş tarihi');
    document.getElementById('sifirla-sayi').textContent = parcalar.length
      ? parcalar.join(' ve ') + ' silinecek.'
      : 'Silinecek kayıt yok.';
    document.getElementById('sifirla-evet').disabled = parcalar.length === 0;
    document.getElementById('sifirla-vazgec').focus();
  } else {
    ac.focus();
  }
}

function istatistigiSifirla() {
  localStorage.removeItem(DEPO.oturumlar);
  // Görevler kalır, yalnızca bitiş tarihleri silinir
  gorevleriYaz(gorevleriOku().map(({ bitisZamani, ...gorev }) => gorev));
  sifirlamaOnayi(false);
  istatistikYaz();
  bildirimGoster('İstatistik sıfırlandı.');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('aralik').addEventListener('change', istatistikYaz);
  document.getElementById('gun-grafigi').addEventListener('click', grafikGununuYaz);
  // Biten görevi sil: görev listeden kalkar, çalıştığın süre toplamda kalır
  document.getElementById('biten-gunler').addEventListener('click', (olay) => {
    const sil = olay.target.closest('.gorev__sil');
    if (!sil) return;
    const sira = [...olay.currentTarget.querySelectorAll('.gorev__sil')].indexOf(sil);
    goreviSil(sil.dataset.id, istatistikYaz);
    // Liste yeniden yazıldı; odak sıradaki görevde kalsın
    const kalanlar = olay.currentTarget.querySelectorAll('.gorev__sil');
    (kalanlar[Math.min(sira, kalanlar.length - 1)] || document.getElementById('aralik')).focus();
  });
  document.getElementById('sifirla-ac').addEventListener('click', () => sifirlamaOnayi(true));
  document.getElementById('sifirla-vazgec').addEventListener('click', () => sifirlamaOnayi(false));
  document.getElementById('sifirla-evet').addEventListener('click', istatistigiSifirla);
  // Oda başka sekmede bir çalışma kaydederse sayfa kendiliğinden güncellenir
  window.addEventListener('storage', (olay) => {
    if (olay.key === DEPO.oturumlar || olay.key === DEPO.gorevler) istatistikYaz();
  });
  window.addEventListener('turbitti', istatistikYaz);   // tur bu sayfadayken bitti
  // Pencere boyu değişince grafik yeni genişliğe göre çizilir
  window.addEventListener('resize', () => {
    clearTimeout(istatistikYaz.zamanlayici);
    istatistikYaz.zamanlayici = setTimeout(istatistikYaz, 200);
  });
  baslat();
});
