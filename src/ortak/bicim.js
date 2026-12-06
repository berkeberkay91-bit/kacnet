// Biçimlendirme yardımcıları — tarayıcı ve Node ortak.

const nf2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const en2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const en0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** 41234.5 → "41.234,50 TL" */
export const tl = (x) => `${nf2.format(x)} TL`;
/** 41234.5 → "41.234,50" */
export const sayi = (x) => nf2.format(x);
/** 50000 → "50.000"; kuruşlu ise iki hane gösterir */
export const tam = (x) => (Number.isInteger(x) ? nf0.format(x) : nf2.format(x));
export const enSayi = (x) => en2.format(x);
export const enTam = (x) => (Number.isInteger(x) ? en0.format(x) : en2.format(x));

/** 0.2175 → "%21,75"; 0.15 → "%15" */
export function yuzde(oran, dil = 'tr') {
  const v = parseFloat((oran * 100).toPrecision(10));
  const hane = Number.isInteger(v) ? 0 : Number.isInteger(parseFloat((v * 10).toPrecision(10))) ? 1 : 2;
  const s = new Intl.NumberFormat(dil === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: hane, maximumFractionDigits: hane }).format(v);
  return dil === 'tr' ? `%${s}` : `${s}%`;
}

/** 0.00759 → "binde 7,59" */
export const binde = (oran) => `binde ${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(parseFloat((oran * 1000).toPrecision(10)))}`;

export const AY_DE = ["Ocak'ta", "Şubat'ta", "Mart'ta", "Nisan'da", "Mayıs'ta", "Haziran'da", "Temmuz'da", "Ağustos'ta", "Eylül'de", "Ekim'de", "Kasım'da", "Aralık'ta"];
export const AY_DAN = ["Ocak'tan", "Şubat'tan", "Mart'tan", "Nisan'dan", "Mayıs'tan", "Haziran'dan", "Temmuz'dan", "Ağustos'tan", "Eylül'den", "Ekim'den", "Kasım'dan", "Aralık'tan"];
export const AYLAR_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function kacis(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** "50.000", "50000", "50.000,75", "50000,5", "50000.5" → sayı; geçersizse NaN */
export function sayiOku(metin) {
  let s = String(metin ?? '').trim().replace(/\s|TL|₺/gi, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
}

/** ISO tarih (YYYY-AA-GG) → "7 Aralık 2026" */
export function tarihYaz(iso, dil = 'tr') {
  const [y, a, g] = iso.split('-').map(Number);
  const aylarTr = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  return dil === 'tr' ? `${g} ${aylarTr[a - 1]} ${y}` : `${AYLAR_EN[a - 1]} ${g}, ${y}`;
}
