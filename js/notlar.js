/*
 * notlar.js – "Aklıma geldi": çalışırken akla gelen şey tek satır yazılır, molada karta düşer.
 * Böylece düşünce unutulmaz ama çalışma da bölünmez.
 *
 * Çalışma sürerken yalnızca yazma satırı, mola verince ya da tur başlamadan önce yalnızca
 * liste görünür. Her not silinebilir ya da Görevler sayfasında göreve dönüştürülebilir.
 * Notlar localStorage'da durur (ortak.js: notlariOku, notuSil) ve textContent ile yazılır.
 */

// Notu listenin sonuna ekler. Yazabildiyse true döner
function notEkle(metin) {
  const not = { id: Date.now().toString(36), metin: metin.trim().slice(0, 60) };
  return depoyaYaz(DEPO.notlar, notlariOku().concat(not));
}

function notOgesi(not) {
  const oge = ogeOlustur('li', 'not');
  // Adreste notun metni değil yalnızca kimliği gider
  const gorevYap = ogeOlustur('a', 'not__gorev', 'Görev yap');
  gorevYap.href = 'gorevler.html?not=' + encodeURIComponent(not.id);
  gorevYap.setAttribute('aria-label', 'Görev yap: ' + not.metin);
  const sil = ogeOlustur('button', 'gorev__sil', '×');
  sil.type = 'button';
  sil.dataset.id = not.id;
  sil.setAttribute('aria-label', 'Notu sil: ' + not.metin);
  oge.append(ogeOlustur('span', 'not__metin', not.metin), gorevYap, sil);
  return oge;
}

// oda.js sayaç değişince çağırır. calisiliyor: çalışma turu başladı ve bitmedi
function notlariGoster(calisiliyor) {
  const form = document.getElementById('not-formu');
  const alan = document.getElementById('not-alani');
  const kart = document.getElementById('notlar');
  const yaziliyordu = !form.hidden && form.contains(document.activeElement);

  // Tur biterken yarım kalan yazı kaybolmasın
  if (!calisiliyor && alan.value.trim() && notEkle(alan.value)) alan.value = '';

  const notlar = notlariOku();
  form.hidden = !calisiliyor;
  kart.hidden = calisiliyor || !notlar.length;
  document.getElementById('not-listesi').replaceChildren(...notlar.map(notOgesi));
  // Yazarken tur bittiyse odak karta geçer; yoksa basılan boşluk tuşu molayı duraklatırdı
  if (yaziliyordu && !calisiliyor) kart.focus();
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('not-formu');
  const alan = document.getElementById('not-alani');
  const hata = document.getElementById('not-hata');
  const kart = document.getElementById('notlar');

  form.addEventListener('submit', (olay) => {
    olay.preventDefault();
    hata.textContent = alan.value.trim() ? '' : 'Önce aklına geleni yaz.';
    alan.setAttribute('aria-invalid', String(Boolean(hata.textContent)));
    alan.focus();
    if (hata.textContent || !notEkle(alan.value)) return;
    alan.value = '';
    bildirimGoster('Not alındı. Molada karşına çıkacak.');
  });
  alan.addEventListener('input', () => {
    hata.textContent = '';
    alan.setAttribute('aria-invalid', 'false');
  });

  document.getElementById('not-listesi').addEventListener('click', (olay) => {
    const sil = olay.target.closest('.gorev__sil');
    if (!sil) return;
    notuSil(sil.dataset.id);
    notlariGoster(false);
    // Liste yeniden yazıldı; odak kaybolmasın
    (kart.querySelector('.gorev__sil') || document.getElementById('baslat')).focus();
  });

  // Not başka sekmede eklenir, silinir ya da göreve dönüşürse liste yenilensin
  window.addEventListener('storage', (olay) => {
    if (olay.key === DEPO.notlar) notlariGoster(!form.hidden);
  });
});
