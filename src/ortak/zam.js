// Zam hesapları: yüzde zam uygulama, iki tutar arasındaki zam oranı, enflasyona göre reel zam.
// Yüzdeler "25" biçiminde (yüzde puanı) alınır ve döndürülür.
import { yuvarla, yillikBordro } from './bordro.js';

/** Tutara yüzde zam uygular. */
export function zamUygula(tutar, yuzde) {
  const yeni = yuvarla(tutar * (1 + yuzde / 100));
  return { yeni, artis: yuvarla(yeni - tutar) };
}

/** Eski ve yeni tutar arasındaki zam oranı (yüzde puanı). */
export function zamOrani(eski, yeni) {
  return ((yeni - eski) / eski) * 100;
}

/** Enflasyondan arındırılmış (reel) zam oranı (yüzde puanı). */
export function reelZam(zamYuzde, enflasyonYuzde) {
  return ((1 + zamYuzde / 100) / (1 + enflasyonYuzde / 100) - 1) * 100;
}

/** Enflasyon farkı: enflasyon toplu sözleşme zammını aştıysa aradaki bileşik fark, aşmadıysa 0 (yüzde puanı). */
export function enflasyonFarki(tsYuzde, enflasyonYuzde) {
  return Math.max(0, reelZam(enflasyonYuzde, tsYuzde));
}

/**
 * Memur ve memur emeklisi zammı: geçen dönemin enflasyon farkı ile yeni dönemin toplu sözleşme
 * zammı bileşik uygulanır. Bütün değerler yüzde puanıdır.
 */
export function memurZammi({ oncekiTs, enflasyon, yeniTs }) {
  const fark = enflasyonFarki(oncekiTs, enflasyon);
  return { fark, toplam: ((1 + fark / 100) * (1 + yeniTs / 100) - 1) * 100 };
}

/**
 * Brüt maaşa yapılan zammın net maaşa etkisi. Vergi dilimleri nedeniyle net artış oranı
 * brüt zam oranından farklı çıkar. Net tutarlar Ocak ayı ve yıllık ortalama olarak verilir.
 */
export function brutZamNetEtkisi(p, brut, yuzde) {
  const { yeni, artis } = zamUygula(brut, yuzde);
  const once = yillikBordro(p, brut);
  const sonra = yillikBordro(p, yeni);
  const ort = (b) => yuvarla(b.toplam.net / 12);
  const netOnce = once.aylar[0].net;
  const netSonra = sonra.aylar[0].net;
  return {
    yeniBrut: yeni,
    brutArtis: artis,
    netOnce,
    netSonra,
    netArtis: yuvarla(netSonra - netOnce),
    netOran: zamOrani(netOnce, netSonra),
    ortNetOnce: ort(once),
    ortNetSonra: ort(sonra),
    ortNetOran: zamOrani(ort(once), ort(sonra)),
  };
}
