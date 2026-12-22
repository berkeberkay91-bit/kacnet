// Tutar ve oran listeleri.
// İki ayrı liste vardır:
//  - TABLO listeleri (brutTutarlar, netTutarlar, ZAM_ORANLARI, GENEL_ZAM_ORANLARI): tablo sayfalarındaki
//    satırlar. Her satırın ayrı sayfası YOKTUR; rakam tabloda durur, ayrıntı canlı hesaplayıcıda açılır.
//  - SAYFA listeleri (brutSayfalari, netSayfalari, GENEL_ZAM_SAYFALARI): kendi sayfası olan az sayıda tutar.
// Eskiden her satır için ayrı sayfa üretiliyordu (yaklaşık 520 sayfa). Aynı kalıbın rakamı değişmiş
// yüzlerce kopyası arama motorlarınca "kopya içerik" sayıldığı için yalnızca en çok aranan tutarlar
// sayfa olarak bırakıldı; kaldırılan adresler hesaplayıcıya yönlendirilir (bkz. yonlendirmeler()).

function aralik(bas, son, adim) {
  const liste = [];
  for (let x = bas; x <= son; x += adim) liste.push(x);
  return liste;
}

const BRUT_LISTE = [
  ...aralik(34000, 100000, 500),
  ...aralik(101000, 150000, 1000),
  ...aralik(155000, 300000, 5000),
  ...aralik(325000, 500000, 25000),
  ...aralik(550000, 1000000, 50000),
];

export function brutTutarlar(asgariBrut) {
  return [...new Set([asgariBrut, ...BRUT_LISTE])].filter((x) => x >= asgariBrut).sort((a, b) => a - b);
}

const NET_LISTE = [
  ...aralik(29000, 80000, 500),
  ...aralik(81000, 120000, 1000),
  ...aralik(125000, 250000, 5000),
  ...aralik(275000, 500000, 25000),
];

export function netTutarlar(asgariNet) {
  return NET_LISTE.filter((x) => x >= asgariNet);
}

/**
 * Yeni yılın asgari ücretinin altında kaldığı için artık üretilmeyen tutarlar. Eski adresleri
 * (geçen yılın asgari ücret sayfası dâhil) boşa düşmesin diye asgari ücret sayfasına yönlendirilir.
 */
export function altindaKalanlar(asgariBrut, asgariNet, eskiAsgariBrutler = []) {
  return {
    brut: [...new Set([...eskiAsgariBrutler, ...BRUT_LISTE])].filter((x) => x < asgariBrut),
    net: NET_LISTE.filter((x) => x < asgariNet),
  };
}

/** Kendi sayfası olan brüt tutarlar: asgari ücret ve en çok aranan yuvarlak tutarlar. */
export const POPULER_BRUT = [40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 90000, 100000, 150000];
export function brutSayfalari(asgariBrut) {
  return [...new Set([asgariBrut, ...POPULER_BRUT])].filter((x) => x >= asgariBrut).sort((a, b) => a - b);
}

/** Kendi sayfası olan net tutarlar. */
export const POPULER_NET = [30000, 35000, 40000, 45000, 50000, 55000, 60000, 70000, 80000, 90000, 100000, 150000];
export function netSayfalari(asgariNet) {
  return POPULER_NET.filter((x) => x >= asgariNet);
}

/** Asgari ücret zam senaryosu tablosundaki yüzde satırları (ayrı sayfaları yoktur). */
export const ZAM_ORANLARI = aralik(10, 60, 1);

/** Zam aracının bildiği yüzde listesi (eski "yüzde N zam hesaplama" adresleri bunlardır). */
export const GENEL_ZAM_ORANLARI = [...aralik(5, 60, 1), 65, 70, 75, 80, 90, 100];
/** Kendi sayfası olan zam oranları. */
export const GENEL_ZAM_SAYFALARI = [10, 20, 25, 30, 40, 50];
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
