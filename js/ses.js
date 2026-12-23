/*
 * ses.js – Odanın sesleri. Ses dosyası yok; hepsi Web Audio API ile gürültüden üretilir.
 *
 * Fikir: rastgele sayılarla doldurulmuş bir ses arabelleği "beyaz gürültü"dür (cızırtı).
 * Bunu filtreden geçirince başka seslere benzer:
 *   yağmur  = beyaz gürültü, yalnızca tiz ve orta sesler geçer (bant filtresi)
 *   rüzgâr  = kalın gürültü, yavaşça açılıp kısılır
 *   şömine  = çok kalın uğultu + arada rastgele çıtırtılar
 *   saat    = saniyede bir çok kısa bir tıkırtı; biri tiz (tik), biri kalın (tak)
 */

const Ses = {
  baglam: null,   // AudioContext; tarayıcı kuralı gereği ilk tıklamada oluşturulur
  kanallar: {},   // her sesin ses düzeyi düğümü (GainNode)
  acik: false,
  saatIsliyor: false,   // çalışma sürüyor mu; tik tak yalnızca o zaman duyulur
  mirliyor: false   // kedi mırlarken ikinci kez başlamasın
};

// Verilen süre boyunca rastgele değerlerle dolu, döngüde çalınacak bir arabellek
function gurultuArabellegi(baglam, saniye, uret) {
  const arabellek = baglam.createBuffer(1, baglam.sampleRate * saniye, baglam.sampleRate);
  const veri = arabellek.getChannelData(0);
  let onceki = 0;
  for (let i = 0; i < veri.length; i++) {
    const deger = uret(i, onceki);
    veri[i] = deger;
    onceki = deger;
  }
  return arabellek;
}

function dongudeCal(baglam, arabellek, hedef) {
  const kaynak = baglam.createBufferSource();
  kaynak.buffer = arabellek;
  kaynak.loop = true;
  kaynak.connect(hedef);
  kaynak.start();
}

function sesleriKur() {
  const baglam = new AudioContext();
  Ses.baglam = baglam;

  const beyaz = gurultuArabellegi(baglam, 3, () => Math.random() * 2 - 1);
  // Kahverengi gürültü: her değer bir öncekinin biraz kaymışı → daha kalın, uğultulu ses
  const kahverengi = gurultuArabellegi(baglam, 4, (i, onceki) => Math.max(-1, Math.min(1, onceki + (Math.random() * 2 - 1) * 0.04)));
  // Çıtırtı: neredeyse sessiz, arada bir kısa ve sert tıklama
  const citirti = gurultuArabellegi(baglam, 5, () => (Math.random() < 0.0004 ? Math.random() * 2 - 1 : 0));

  // Yağmur
  const yagmur = baglam.createGain();
  const yagmurFiltre = baglam.createBiquadFilter();
  yagmurFiltre.type = 'bandpass';
  yagmurFiltre.frequency.value = 1400;
  yagmurFiltre.Q.value = 0.6;
  dongudeCal(baglam, beyaz, yagmurFiltre);
  yagmurFiltre.connect(yagmur);

  // Rüzgâr: ses düzeyi 0,1 Hz'lik yavaş bir dalgayla (LFO) inip kalkar
  const ruzgar = baglam.createGain();
  const ruzgarDalga = baglam.createGain();
  ruzgarDalga.gain.value = 0.6;
  const lfo = baglam.createOscillator();
  const lfoGucu = baglam.createGain();
  lfo.frequency.value = 0.1;
  lfoGucu.gain.value = 0.4;
  lfo.connect(lfoGucu).connect(ruzgarDalga.gain);
  lfo.start();
  const ruzgarFiltre = baglam.createBiquadFilter();
  ruzgarFiltre.type = 'lowpass';
  ruzgarFiltre.frequency.value = 500;
  dongudeCal(baglam, kahverengi, ruzgarFiltre);
  ruzgarFiltre.connect(ruzgarDalga).connect(ruzgar);

  // Şömine: kalın uğultu ve çıtırtılar
  const somine = baglam.createGain();
  const ugultuFiltre = baglam.createBiquadFilter();
  ugultuFiltre.type = 'lowpass';
  ugultuFiltre.frequency.value = 180;
  dongudeCal(baglam, kahverengi, ugultuFiltre);
  ugultuFiltre.connect(somine);
  const citirtiFiltre = baglam.createBiquadFilter();
  citirtiFiltre.type = 'highpass';
  citirtiFiltre.frequency.value = 1800;
  dongudeCal(baglam, citirti, citirtiFiltre);
  citirtiFiltre.connect(somine);

  // Saat: iki saniyelik döngüde bir tik, bir tak. Tıkırtı 0,03 saniyede söner
  const tikTak = gurultuArabellegi(baglam, 2, (i) => {
    const t = (i % baglam.sampleRate) / baglam.sampleRate;
    if (t > 0.03) return 0;
    const ton = i < baglam.sampleRate ? 2600 : 1900;
    return (Math.sin(2 * Math.PI * ton * t) * 0.6 + (Math.random() * 2 - 1) * 0.4) * Math.exp(-t / 0.005);
  });
  const saat = baglam.createGain();
  saat.gain.value = 0;
  const saatKapisi = baglam.createGain();
  saatKapisi.gain.value = Ses.saatIsliyor ? 1 : 0;
  dongudeCal(baglam, tikTak, saatKapisi);
  saatKapisi.connect(saat);

  // Ana ses düzeyi: açıp kapatırken yumuşak geçiş için
  const ana = baglam.createGain();
  ana.gain.value = 0;
  ana.connect(baglam.destination);
  [yagmur, ruzgar, somine, saat].forEach((kanal) => kanal.connect(ana));

  Ses.kanallar = { yagmur, ruzgar, somine, saat, saatKapisi, ana };
}

// Kaydırıcı 0-100 arası; kulak sesi doğrusal duymadığı için karesini alırız
function sesDuzeyiAyarla(ad, yuzde) {
  if (!Ses.kanallar[ad]) return;
  const carpan = { yagmur: 0.5, ruzgar: 0.9, somine: 1.2, saat: 0.7 }[ad];
  Ses.kanallar[ad].gain.setTargetAtTime((yuzde / 100) ** 2 * carpan, Ses.baglam.currentTime, 0.1);
}

// Tik takı başlatır ya da susturur; çalışma başlayınca, duraklayınca ve molada çağrılır
function saatiCalistir(isliyor) {
  Ses.saatIsliyor = isliyor;
  if (Ses.kanallar.saatKapisi) Ses.kanallar.saatKapisi.gain.setTargetAtTime(isliyor ? 1 : 0, Ses.baglam.currentTime, 0.02);
}

function sesleriAcKapa(ac) {
  if (!Ses.baglam) sesleriKur();
  if (Ses.baglam.state === 'suspended') Ses.baglam.resume();
  Ses.acik = ac;
  Ses.kanallar.ana.gain.setTargetAtTime(ac ? 1 : 0, Ses.baglam.currentTime, 0.3);
}

// Kedinin mırlaması: kalın gürültü saniyede 25 kez açılıp kısılır, başta ve sonda yumuşar
function mirla() {
  if (Ses.mirliyor) return;   // üst üste tıklanınca sesler binmesin
  if (!Ses.baglam) sesleriKur();
  if (Ses.baglam.state === 'suspended') Ses.baglam.resume();
  const saniye = 1.6;
  const hiz = Ses.baglam.sampleRate;
  let uguldama = 0;
  const arabellek = gurultuArabellegi(Ses.baglam, saniye, (i) => {
    uguldama = uguldama * 0.97 + (Math.random() * 2 - 1) * 0.12;
    const titreme = 0.5 + 0.5 * Math.sin(2 * Math.PI * 25 * i / hiz);
    return uguldama * titreme * Math.sin(Math.PI * i / (hiz * saniye));
  });
  const kaynak = Ses.baglam.createBufferSource();
  const duzey = Ses.baglam.createGain();
  kaynak.buffer = arabellek;
  duzey.gain.value = 0.6;
  kaynak.connect(duzey).connect(Ses.baglam.destination);
  Ses.mirliyor = true;
  kaynak.addEventListener('ended', () => { Ses.mirliyor = false; });
  kaynak.start();
}

// Odadaki "Zil" çubuğunun kayıtlı değeri (0-100). Zil öbür sayfalarda da çaldığı için depodan okunur
function zilDuzeyi() {
  const kayitli = Number((depodanOku(DEPO.sesler, null) || {}).zil ?? 50);
  return Number.isFinite(kayitli) ? Math.min(100, Math.max(0, kayitli)) : 50;
}

// Sayaç bitince çalan zil: iki ince ton, yavaşça söner
function zilCal() {
  const guc = zilDuzeyi() / 100 * 0.5;
  if (guc === 0) return;
  // Tarayıcı, sayfaya hiç dokunulmadıysa ses çalmaz; zil sonradan geç çalmasın
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  if (!Ses.baglam) sesleriKur();
  if (Ses.baglam.state === 'suspended') Ses.baglam.resume();
  const simdi = Ses.baglam.currentTime;
  [880, 1320].forEach((frekans, sira) => {
    const osilator = Ses.baglam.createOscillator();
    const duzey = Ses.baglam.createGain();
    osilator.type = 'sine';
    osilator.frequency.value = frekans;
    duzey.gain.setValueAtTime(0, simdi + sira * 0.18);
    duzey.gain.linearRampToValueAtTime(guc, simdi + sira * 0.18 + 0.02);
    duzey.gain.exponentialRampToValueAtTime(0.001, simdi + sira * 0.18 + 1.8);
    osilator.connect(duzey).connect(Ses.baglam.destination);
    osilator.start(simdi + sira * 0.18);
    osilator.stop(simdi + sira * 0.18 + 2);
  });
}
