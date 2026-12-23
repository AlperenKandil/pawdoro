/*
 * yedek.js – Ayarlar sayfasındaki "Yedek" ve "Derslerin" bölümleri.
 * Yedek: ayarlar, görevler, çalışma geçmişi, notlar ve eklenen dersler tek bir JSON dosyasına
 * yazılır; aynı dosya başka bir tarayıcıda geri yüklenir.
 *
 * Güvenlik: yüklenen dosyaya güvenilmez. Yalnızca bilinen alanlar, beklenen türde ve
 * uzunluktaysa alınır; geri kalan her şey atılır. Metinler yine textContent ile yazılır.
 */

const EN_BUYUK_YEDEK = 5 * 1024 * 1024;   // 5 MB

function tarihMi(deger) {
  return typeof deger === 'string' && !Number.isNaN(Date.parse(deger));
}

function kimlikMi(deger) {
  return typeof deger === 'string' && /^[\w-]{1,40}$/.test(deger);
}

function tamSayiMi(deger, en, enCok) {
  return Number.isInteger(deger) && deger >= en && deger <= enCok;
}

function metinMi(deger, en, enCok) {
  return typeof deger === 'string' && deger.trim().length >= en && deger.length <= enCok;
}

/* ---------- Dosyadaki kayıtları ayıklama ---------- */

function gorevAyikla(g) {
  if (!g || !kimlikMi(g.id) || !metinMi(g.ad, 3, 60) || !kimlikMi(g.ders)) return null;
  if (!tamSayiMi(g.tahmin, 1, 8) || !tamSayiMi(g.yapilan, 0, 999)) return null;
  const temiz = {
    id: g.id, ad: g.ad.trim(), ders: g.ders, tahmin: g.tahmin, yapilan: g.yapilan,
    tarih: /^\d{4}-\d{2}-\d{2}$/.test(g.tarih) && tarihMi(g.tarih) ? g.tarih : '',
    bitti: g.bitti === true
  };
  if (temiz.bitti && tarihMi(g.bitisZamani)) temiz.bitisZamani = g.bitisZamani;
  if (temiz.bitti && tamSayiMi(g.elleEklenen, 1, 8)) temiz.elleEklenen = g.elleEklenen;
  return temiz;
}

function oturumAyikla(o) {
  if (!o || !tarihMi(o.zaman) || !tamSayiMi(o.dakika, 1, 90) || !kimlikMi(o.ders)) return null;
  const temiz = { zaman: o.zaman, dakika: o.dakika, gorevId: kimlikMi(o.gorevId) ? o.gorevId : '', ders: o.ders };
  if (o.elle === true) temiz.elle = true;
  return temiz;
}

function dersAyikla(d) {
  if (!d || !kimlikMi(d.id) || !metinMi(d.ad, 2, 30) || !/^#[0-9a-fA-F]{6}$/.test(d.renk)) return null;
  return { id: d.id, ad: d.ad.trim(), renk: d.renk };
}

function notAyikla(n) {
  return n && kimlikMi(n.id) && metinMi(n.metin, 1, 60) ? { id: n.id, metin: n.metin.trim() } : null;
}

function ayarlariAyikla(a) {
  // Bildirim izni tarayıcıya özel, yedekten gelmez
  return Object.assign(ayarlariTemizle(a), { bildirim: ayarlariOku().bildirim });
}

// Dosya metnini okur; bizim yedeğimiz değilse anlaşılır bir hata fırlatır
function yedegiCoz(metin) {
  let veri;
  try {
    veri = JSON.parse(metin);
  } catch (hata) {
    throw new Error('Dosya okunamadı. Pawdoro\'dan indirdiğin .json dosyasını seç.');
  }
  if (!veri || veri.uygulama !== 'pawdoro' || !Array.isArray(veri.gorevler) || !Array.isArray(veri.oturumlar)) {
    throw new Error('Bu bir Pawdoro yedeği değil.');
  }
  const gelenDersler = Array.isArray(veri.dersler) ? veri.dersler : [];
  const gelenNotlar = Array.isArray(veri.notlar) ? veri.notlar : [];   // eski yedeklerde not yok
  const sonuc = {
    ayarlar: ayarlariAyikla(veri.ayarlar),
    gorevler: veri.gorevler.map(gorevAyikla).filter(Boolean),
    oturumlar: veri.oturumlar.map(oturumAyikla).filter(Boolean),
    dersler: gelenDersler.map(dersAyikla).filter(Boolean),
    notlar: gelenNotlar.map(notAyikla).filter(Boolean)
  };
  sonuc.atlanan = veri.gorevler.length + veri.oturumlar.length + gelenDersler.length + gelenNotlar.length -
    sonuc.gorevler.length - sonuc.oturumlar.length - sonuc.dersler.length - sonuc.notlar.length;
  return sonuc;
}

/* ---------- İndirme ve yükleme ---------- */

function yedegiIndir() {
  const veri = {
    uygulama: 'pawdoro', surum: 1, tarih: new Date().toISOString(),
    ayarlar: ayarlariOku(), gorevler: gorevleriOku(), oturumlar: oturumlariOku(), dersler: ozelDersleriOku(),
    notlar: notlariOku()
  };
  const adres = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' }));
  const baglanti = ogeOlustur('a');
  baglanti.href = adres;
  baglanti.download = 'pawdoro-yedek-' + gunAnahtari(Date.now()) + '.json';
  baglanti.click();
  URL.revokeObjectURL(adres);
  bildirimGoster('Yedek indirildi.');
}

function yedekSonucu(mesaj, hataMi) {
  document.getElementById('yedek-hata').textContent = hataMi ? mesaj : '';
  const sonuc = document.getElementById('yedek-sonuc');
  sonuc.textContent = hataMi ? '' : mesaj;
  sonuc.hidden = hataMi || !mesaj;
}

// Beş kaydın hepsi yazılır ya da hiçbiri: biri sığmazsa eskileri geri konur
function yedegiYaz(yedek) {
  const adlar = ['ayarlar', 'gorevler', 'oturumlar', 'dersler', 'notlar'];
  const eski = adlar.map((ad) => localStorage.getItem(DEPO[ad]));
  if (adlar.every((ad) => depoyaYaz(DEPO[ad], yedek[ad]))) return;
  adlar.forEach((ad) => localStorage.removeItem(DEPO[ad]));
  adlar.forEach((ad, i) => { if (eski[i] !== null) localStorage.setItem(DEPO[ad], eski[i]); });
  throw new Error('Yedek tarayıcının deposuna sığmadı. Eski kayıtların olduğu gibi duruyor.');
}

async function yedegiYukle(dosya) {
  yedekSonucu('', false);
  try {
    if (dosya.size > EN_BUYUK_YEDEK) throw new Error('Dosya çok büyük (en fazla 5 MB).');
    const yedek = yedegiCoz(await dosya.text());
    const icerik = yedek.gorevler.length + ' görev, ' + yedek.oturumlar.length + ' çalışma kaydı';
    if (!confirm('Yedekte ' + icerik + ' var. Bu tarayıcıdaki görevlerin ve geçmişin yerine bunlar geçsin mi?')) return;

    yedegiYaz(yedek);
    formuDoldur(yedek.ayarlar);
    dersListesiniYaz();
    yedekSonucu('Yüklendi: ' + icerik + '.' + (yedek.atlanan ? ' Bozuk olan ' + yedek.atlanan + ' kayıt atlandı.' : ''), false);
  } catch (hata) {
    yedekSonucu(hata.message, true);
  }
}

/* ---------- Eklenen dersler ---------- */

function dersListesiniYaz() {
  const ozel = ozelDersleriOku();
  document.getElementById('ders-listesi').replaceChildren(...ozel.map((ders) => {
    const oge = ogeOlustur('li', 'ders-satiri');
    oge.style.setProperty('--ders-renk', ders.renk);
    const sil = ogeOlustur('button', 'gorev__sil', '×');
    sil.type = 'button';
    sil.dataset.id = ders.id;
    sil.setAttribute('aria-label', ders.ad + ' dersini sil');
    oge.append(ogeOlustur('span', 'ders-satiri__ad', ders.ad), sil);
    return oge;
  }));
  document.getElementById('ders-bos').hidden = ozel.length > 0;
}

function dersiSil(id) {
  const onceki = ozelDersleriOku();
  const silinen = onceki.find((d) => d.id === id);
  if (!silinen) return;
  depoyaYaz(DEPO.dersler, onceki.filter((d) => d.id !== id));
  dersListesiniYaz();
  bildirimGoster('Silindi: ' + silinen.ad, () => {
    depoyaYaz(DEPO.dersler, onceki);
    dersListesiniYaz();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('yedek-indir').addEventListener('click', yedegiIndir);
  const secici = document.getElementById('yedek-dosya');
  secici.addEventListener('change', async () => {
    if (secici.files[0]) await yedegiYukle(secici.files[0]);
    secici.value = '';   // aynı dosya yeniden seçilebilsin
  });
  document.getElementById('ders-listesi').addEventListener('click', (olay) => {
    const sil = olay.target.closest('.gorev__sil');
    if (sil) dersiSil(sil.dataset.id);
  });
  dersListesiniYaz();
});
