/*
 * tasima.js – Sayaç panelini sahnenin üstünde sürükleyip taşıma (yalnızca geniş ekran).
 * Panel (.masa) sağ alt köşeye göre konumlanır (right / bottom). Böylece "+" ile açılan
 * çekmece her yerde yukarı doğru açılır. Tutamak (#panel-tutamak) fareyle ya da
 * parmakla sürüklenir; klavyede ok tuşları 20px taşır, Home köşeye geri getirir.
 * Konum kaydedilmez: sayfa yenilenince panel varsayılan köşeye döner.
 */

const TASIMA = {
  bosluk: 20,        // panelin sahne kenarına en yakın uzaklığı (px)
  ustBosluk: 72,     // üstteki menünün altında kalmasın
  adim: 20           // klavyeyle bir basışta taşınan miktar (px)
};

const Panel = {
  masa: null,
  cerceve: null,
  tutamak: null,
  sag: null,         // null: CSS'teki varsayılan köşe
  alt: null,
  surukleme: null    // { x, y, sag, alt }: sürükleme başladığı andaki değerler
};

// Geniş ekranda panel sahnenin üstünde durur; dar ekranda sayfanın akışındadır
function tasinabilirMi() {
  return window.matchMedia('(min-width: 960px)').matches;
}

// Panelin sahneden taşmaması için sağ ve alt uzaklığı sınırla
function sinirla(sag, alt) {
  const cerceve = Panel.cerceve.getBoundingClientRect();
  const masa = Panel.masa.getBoundingClientRect();
  const enFazlaSag = Math.max(TASIMA.bosluk, cerceve.width - masa.width - TASIMA.bosluk);
  const enFazlaAlt = Math.max(TASIMA.bosluk, cerceve.height - masa.height - TASIMA.ustBosluk);
  return {
    sag: Math.min(enFazlaSag, Math.max(TASIMA.bosluk, sag)),
    alt: Math.min(enFazlaAlt, Math.max(TASIMA.bosluk, alt))
  };
}

function konumuUygula() {
  const stil = Panel.masa.style;
  if (Panel.sag === null || !tasinabilirMi()) {
    stil.right = '';
    stil.bottom = '';
    stil.maxHeight = '';
    return;
  }
  const yer = sinirla(Panel.sag, Panel.alt);
  Panel.sag = yer.sag;
  Panel.alt = yer.alt;
  stil.right = yer.sag + 'px';
  stil.bottom = yer.alt + 'px';
  // Çekmece açılınca panel yukarı uzar; menünün altına girmesin
  const yukseklik = Panel.cerceve.getBoundingClientRect().height;
  stil.maxHeight = Math.max(160, yukseklik - yer.alt - TASIMA.ustBosluk) + 'px';
}

// Şu anki gerçek konumu (CSS varsayılanı dahil) piksel olarak oku
function simdikiKonum() {
  const cerceve = Panel.cerceve.getBoundingClientRect();
  const masa = Panel.masa.getBoundingClientRect();
  return { sag: cerceve.right - masa.right, alt: cerceve.bottom - masa.bottom };
}

function suruklemeBasla(olay) {
  if (!tasinabilirMi() || olay.button > 0) return;
  olay.preventDefault();
  const yer = simdikiKonum();
  Panel.surukleme = { x: olay.clientX, y: olay.clientY, sag: yer.sag, alt: yer.alt };
  Panel.tutamak.setPointerCapture(olay.pointerId);
  Panel.masa.classList.add('masa--tasiniyor');
}

function suruklemeDevam(olay) {
  const s = Panel.surukleme;
  if (!s) return;
  // Fare sağa gidince sağ uzaklık azalır, aşağı gidince alt uzaklık azalır
  Panel.sag = s.sag - (olay.clientX - s.x);
  Panel.alt = s.alt - (olay.clientY - s.y);
  konumuUygula();
}

function suruklemeBitir() {
  if (!Panel.surukleme) return;
  Panel.surukleme = null;
  Panel.masa.classList.remove('masa--tasiniyor');
}

function klavyeIleTasi(olay) {
  if (!tasinabilirMi()) return;
  if (olay.key === 'Home') {
    olay.preventDefault();
    varsayilanaDon();
    return;
  }
  const yon = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[olay.key];
  if (!yon) return;
  olay.preventDefault();
  const yer = Panel.sag === null ? simdikiKonum() : { sag: Panel.sag, alt: Panel.alt };
  Panel.sag = yer.sag + yon[0] * TASIMA.adim;
  Panel.alt = yer.alt + yon[1] * TASIMA.adim;
  konumuUygula();
}

function varsayilanaDon() {
  Panel.sag = null;
  Panel.alt = null;
  konumuUygula();
}

function paneliTasinabilirYap() {
  Panel.masa = document.querySelector('.sayfa-oda .masa');
  Panel.cerceve = document.querySelector('.sayfa-oda .oda__cerceve');
  Panel.tutamak = document.getElementById('panel-tutamak');
  if (!Panel.masa || !Panel.cerceve || !Panel.tutamak) return;

  // Eski sürümlerin kaydettiği konumu temizle
  localStorage.removeItem('odak-panel');

  Panel.tutamak.addEventListener('pointerdown', suruklemeBasla);
  Panel.tutamak.addEventListener('pointermove', suruklemeDevam);
  Panel.tutamak.addEventListener('pointerup', suruklemeBitir);
  Panel.tutamak.addEventListener('pointercancel', suruklemeBitir);
  Panel.tutamak.addEventListener('keydown', klavyeIleTasi);
  Panel.tutamak.addEventListener('dblclick', varsayilanaDon);
  // Pencere boyutu değişince panel sahnenin içinde kalsın
  window.addEventListener('resize', konumuUygula);
  konumuUygula();
}

document.addEventListener('DOMContentLoaded', paneliTasinabilirYap);
