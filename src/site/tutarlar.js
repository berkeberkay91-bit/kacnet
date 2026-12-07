// Tutar başına sayfa üretilecek brüt ve net tutar listeleri.
// Aralıklar Google otomatik tamamlamada görülen sorgu yoğunluğuna göre seçildi:
// 30–100 bin arası sık (500'lük adım), yukarı çıktıkça seyrek.

function aralik(bas, son, adim) {
  const liste = [];
  for (let x = bas; x <= son; x += adim) liste.push(x);
  return liste;
}

export function brutTutarlar(asgariBrut) {
  const ham = [
    asgariBrut,
    ...aralik(34000, 100000, 500),
    ...aralik(101000, 150000, 1000),
    ...aralik(155000, 300000, 5000),
    ...aralik(325000, 500000, 25000),
    ...aralik(550000, 1000000, 50000),
  ];
  return [...new Set(ham)].filter((x) => x >= asgariBrut).sort((a, b) => a - b);
}

export function netTutarlar(asgariNet) {
  const ham = [
    ...aralik(29000, 80000, 500),
    ...aralik(81000, 120000, 1000),
    ...aralik(125000, 250000, 5000),
    ...aralik(275000, 500000, 25000),
  ];
  return [...new Set(ham)].filter((x) => x >= asgariNet).sort((a, b) => a - b);
}

/** Zam senaryosu sayfaları için yüzde listesi. */
export const ZAM_ORANLARI = aralik(10, 60, 1);

/** Genel "yüzde N zam hesaplama" sayfaları için yüzde listesi. */
export const GENEL_ZAM_ORANLARI = [...aralik(5, 60, 1), 65, 70, 75, 80, 90, 100];
export const genelZamYolu = (n) => `/yuzde-${n}-zam-hesaplama/`;

export const brutYolu =(x) => `/${String(x).replace('.', '-')}-tl-brut-kac-net/`;
export const netYolu = (x) => `/${String(x).replace('.', '-')}-tl-net-kac-brut/`;
export const zamYolu = (n) => `/asgari-ucrete-yuzde-${n}-zam/`;

/** Listede verilen tutarın çevresindeki komşular (kendisi hariç). */
export function komsular(liste, tutar, adet = 4) {
  const i = liste.indexOf(tutar);
  if (i < 0) return [];
  return [...liste.slice(Math.max(0, i - adet), i), ...liste.slice(i + 1, i + 1 + adet)];
}
