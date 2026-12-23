/*
 * kedi.js – Kediyi sev: kediye tıklayınca piksel bir kalp çıkar ve kedi mırlar.
 *
 * Kedinin üstünde görünmez bir düğme durur, bu yüzden Tab ve Enter ile de çalışır.
 * Kedinin yeri sahneye göre değişir: sahne.js düğmeye data-yer yazar, CSS onu oraya
 * koyar. Geçiş videolarında kedi yürüdüğü için düğme gizlenir (style.css, "Kediyi sev").
 */

function kalpCikar(kedi) {
  const kalp = ogeOlustur('span', 'kalp');
  // Üst üste tıklanınca kalpler aynı yerden çıkmasın
  kalp.style.left = 25 + Math.random() * 50 + '%';
  kedi.append(kalp);
  setTimeout(() => kalp.remove(), 1200);
}

document.addEventListener('DOMContentLoaded', () => {
  const kedi = document.getElementById('kedi');
  kedi.addEventListener('click', () => {
    kalpCikar(kedi);
    mirla();   // ses.js
  });
});
