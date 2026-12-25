// Sıradaki Ocak/Temmuz zammının dayandığı enflasyon verisi (veri/enflasyon.json) ve ondan türeyen oranlar.
// Zam dönemi buradan okunur, sitenin `guncelYil` değerinden değil: vergi parametreleri yeni yıla
// geçtiğinde zam sayfaları hâlâ aynı Ocak zammını anlatmalıdır.
import { readFileSync } from 'node:fs';
import { memurZammi } from '../ortak/zam.js';

export const ENFLASYON = JSON.parse(readFileSync(new URL('../../veri/enflasyon.json', import.meta.url), 'utf8'));

// 8. Dönem Toplu Sözleşme (Kamu Görevlileri Hakem Kurulu kararı, Resmî Gazete 27.08.2025).
export const TOPLU_SOZLESME = { 2026: [11, 7], 2027: [5, 4] };

const ikiHane = (x) => Math.round(x * 100) / 100;

/** Zam döneminin özeti. Oranlar yüzde puanıdır. */
export function zamDonemi(E = ENFLASYON) {
  const { yil, ay } = E.donem;
  const ocak = ay === 'Ocak';
  const oncekiTs = ocak ? TOPLU_SOZLESME[yil - 1]?.[1] : TOPLU_SOZLESME[yil]?.[0];
  const yeniTs = TOPLU_SOZLESME[yil]?.[ocak ? 0 : 1];
  if (oncekiTs === undefined || yeniTs === undefined) throw new Error(`Toplu sözleşme oranı eksik: ${ay} ${yil}`);
  const birikenHam = ((1 + E.aylar.at(-1).yilIci / 100) / (1 + E.baz.yilIci / 100) - 1) * 100;
  const kesin = E.kesinOran !== null;
  const oran = kesin ? E.kesinOran : ikiHane(birikenHam);
  return {
    yil, ad: `${ay} ${yil}`, oncekiTs, yeniTs, kesin, oran, birikenHam,
    memur: memurZammi({ oncekiTs, yeniTs, enflasyon: oran }),
  };
}

/** Eksik ayın aylık enflasyonu verilen değer olursa altı aylık oran (yüzde puanı). */
export const senaryo = (d, aylik) => ikiHane(((1 + d.birikenHam / 100) * (1 + aylik / 100) - 1) * 100);
