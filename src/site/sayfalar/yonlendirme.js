// Kaldırılan tutar ve oran sayfalarının eski adresleri → yeni hedefleri.
// Bu adresler bir süre arama sonuçlarında ve paylaşılmış bağlantılarda yaşamaya devam eder;
// ziyaretçi 404 yerine aynı hesabı yapan canlı hesaplayıcıya düşer.
import { tam } from '../../ortak/bicim.js';
import { GENEL_ZAM_ORANLARI, GENEL_ZAM_SAYFALARI, ZAM_ORANLARI, brutYolu, netYolu, zamYolu, genelZamYolu } from '../tutarlar.js';

export function yonlendirmeler(B) {
  const brutVar = new Set(B.brutSayfa);
  const netVar = new Set(B.netSayfa);
  const alt = B.altindaKalan;
  return [
    ...alt.brut.map((x) => ({ yol: brutYolu(x), hedef: '/asgari-ucret/', baslik: `Asgari ücret ${B.yil}` })),
    ...alt.net.map((x) => ({ yol: netYolu(x), hedef: '/asgari-ucret/', baslik: `Asgari ücret ${B.yil}` })),
    ...B.brutlar.filter((x) => !brutVar.has(x)).map((x) => ({ yol: brutYolu(x), hedef: `/?brut=${x}`, baslik: `${tam(x)} TL brüt kaç net?` })),
    ...B.netler.filter((x) => !netVar.has(x)).map((x) => ({ yol: netYolu(x), hedef: `/netten-brute-maas-hesaplama/?net=${x}`, baslik: `${tam(x)} TL net kaç brüt?` })),
    ...ZAM_ORANLARI.map((n) => ({ yol: zamYolu(n), hedef: '/asgari-ucret-zam-senaryolari/', baslik: `Asgari ücret zam senaryoları` })),
    ...GENEL_ZAM_ORANLARI.filter((n) => !GENEL_ZAM_SAYFALARI.includes(n)).map((n) => ({ yol: genelZamYolu(n), hedef: `/zam-hesaplama/?oran=${n}`, baslik: `Yüzde ${n} zam hesaplama` })),
  ];
}
