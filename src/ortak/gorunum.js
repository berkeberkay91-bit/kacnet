// HTML parça üreticileri — statik sayfalar (Node) ve canlı hesaplayıcı (tarayıcı) aynı işlevleri kullanır.
import { AYLAR, yillikBordro, nettenBrute, ozet, asgariUcret } from './bordro.js';
import { sureHesapla, kidemTazminati, ihbarTazminati, issizlikOdenegi, fazlaMesai } from './tazminat.js';
import { zamUygula, zamOrani, reelZam, brutZamNetEtkisi, memurZammi } from './zam.js';
import { sayi, tl, yuzde, binde, enSayi, AYLAR_EN } from './bicim.js';

const SOZLUK = {
  tr: {
    ay: 'Ay', brut: 'Brüt', sgk: 'SGK primi', issizlik: 'İşsizlik', gv: 'Gelir vergisi', dv: 'Damga vergisi', net: 'Net maaş',
    dilim: 'Dilim', toplam: 'Toplam', maliyet: 'İşveren maliyeti',
  },
  en: {
    ay: 'Month', brut: 'Gross', sgk: 'Social security', issizlik: 'Unemployment', gv: 'Income tax', dv: 'Stamp tax', net: 'Net pay',
    dilim: 'Bracket', toplam: 'Total', maliyet: 'Employer cost',
  },
};

/** 12 aylık bordro tablosu. maliyetGoster: işveren maliyeti sütunu ekler. */
export function bordroTablosu(bordro, { dil = 'tr', maliyetGoster = false } = {}) {
  const s = SOZLUK[dil];
  const f = dil === 'tr' ? sayi : enSayi;
  const ayAd = dil === 'tr' ? AYLAR : AYLAR_EN;
  const satirlar = bordro.aylar.map((a, i) => {
    const dusus = i > 0 && a.net < bordro.aylar[i - 1].net - 0.005;
    return `<tr${dusus ? ' class="dusus"' : ''}><th scope="row">${ayAd[a.ay - 1]}</th><td>${f(a.brut)}</td><td>${f(a.sgkIsci)}</td><td>${f(a.issizlikIsci)}</td><td>${f(a.gv)}</td><td>${f(a.dv)}</td><td class="net">${f(a.net)}</td><td class="dilim">${yuzde(a.dilim, dil)}</td>${maliyetGoster ? `<td>${f(a.maliyet)}</td>` : ''}</tr>`;
  });
  const t = bordro.toplam;
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">${s.ay}</th><th scope="col">${s.brut}</th><th scope="col">${s.sgk}</th><th scope="col">${s.issizlik}</th><th scope="col">${s.gv}</th><th scope="col">${s.dv}</th><th scope="col">${s.net}</th><th scope="col">${s.dilim}</th>${maliyetGoster ? `<th scope="col">${s.maliyet}</th>` : ''}</tr></thead>
<tbody>${satirlar.join('')}</tbody>
<tfoot><tr><th scope="row">${s.toplam}</th><td>${f(t.brut)}</td><td>${f(t.sgkIsci)}</td><td>${f(t.issizlikIsci)}</td><td>${f(t.gv)}</td><td>${f(t.dv)}</td><td class="net">${f(t.net)}</td><td></td>${maliyetGoster ? `<td>${f(t.maliyet)}</td>` : ''}</tr></tfoot>
</table></div>`;
}

/** Büyük rakamlı özet kartları. kartlar: [{etiket, deger, not?, vurgu?}] */
export function ozetKartlari(kartlar) {
  return `<div class="kartlar">${kartlar
    .map((k) => `<div class="ozet${k.vurgu ? ' vurgu' : ''}"><span class="etiket">${k.etiket}</span><strong>${k.deger}</strong>${k.not ? `<small>${k.not}</small>` : ''}</div>`)
    .join('')}</div>`;
}

/** İki sütunlu basit döküm tablosu. satirlar: [[etiket, deger, sinif?]] */
export function dokumTablosu(satirlar) {
  return `<div class="tablo-kap"><table class="tablo iki"><tbody>${satirlar
    .map(([e, d, c]) => `<tr${c ? ` class="${c}"` : ''}><th scope="row">${e}</th><td>${d}</td></tr>`)
    .join('')}</tbody></table></div>`;
}

/** İşveren maliyeti dökümü (tek ay kaydı üzerinden). */
export function maliyetTablosu(p, a, { dil = 'tr' } = {}) {
  const tr = dil === 'tr';
  const f = tr ? tl : (x) => `${enSayi(x)} TRY`;
  const tesvikAd = tr ? { genel: 'imalat dışı sektörler', imalat: 'imalat sektörü' } : { genel: 'non-manufacturing', imalat: 'manufacturing' };
  const puanYaz = (puan) => parseFloat((puan * 100).toPrecision(6));
  return dokumTablosu([
    [tr ? 'Brüt maaş' : 'Gross salary', f(a.brut)],
    [`${tr ? 'SGK işveren payı' : 'Employer social security'} (${yuzde(p.sgk.isverenOran, dil)})`, f(a.isverenSgk)],
    [`${tr ? 'İşsizlik sigortası işveren payı' : 'Employer unemployment insurance'} (${yuzde(p.sgk.isverenIssizlikOran, dil)})`, f(a.isverenIssizlik)],
    [tr ? 'Toplam maliyet — teşviksiz' : 'Total cost — no incentive', f(a.maliyet), 'toplam'],
    ...Object.entries(a.tesvik).map(([ad, v]) => [
      tr ? `Toplam maliyet — ${puanYaz(v.puan)} puan teşvikli (${tesvikAd[ad] ?? ad})` : `Total cost — ${puanYaz(v.puan)}-point incentive (${tesvikAd[ad] ?? ad})`,
      f(v.maliyet),
    ]),
  ]);
}

/** Maaş hesaplayıcısının sonuç bölümü (brütten nete ya da netten brüte). */
export function maasSonucu(p, yil, { yon = 'brut', tutar, dil = 'tr', odak = '' }) {
  const tr = dil === 'tr';
  const f = tr ? tl : (x) => `${enSayi(x)} TRY`;
  const b = yon === 'net' ? nettenBrute(p, tutar) : yillikBordro(p, tutar);
  const o = ozet(b);
  const ilk = b.aylar[0];
  const son = b.aylar[11];
  const au = asgariUcret(p, 1);
  const maliyetNotu = tr ? 'teşviksiz, aylık' : 'no incentive, monthly';
  const kartlar =
    yon === 'net'
      ? [
          { etiket: tr ? 'Ocak brütü' : 'January gross', deger: f(ilk.brut), vurgu: true, not: tr ? `${f(tutar)} net için` : `for ${f(tutar)} net` },
          { etiket: tr ? 'Aralık brütü' : 'December gross', deger: f(son.brut) },
          { etiket: tr ? 'Yıllık ortalama brüt' : 'Average gross', deger: f(b.toplam.ortalamaBrut) },
          { etiket: tr ? 'Ortalama işveren maliyeti' : 'Average employer cost', deger: f(b.toplam.ortalamaMaliyet), not: maliyetNotu },
        ]
      : [
          { etiket: tr ? 'Ocak neti' : 'January net', deger: f(o.netOcak), vurgu: true },
          { etiket: tr ? 'Yıllık ortalama net' : 'Average net', deger: f(o.ortalamaNet) },
          { etiket: tr ? 'Aralık neti' : 'December net', deger: f(o.netAralik) },
          { etiket: tr ? 'İşveren maliyeti' : 'Employer cost', deger: f(ilk.maliyet), not: maliyetNotu },
        ];
  const asgariAlti = yon === 'net' ? tutar < au.net : tutar < au.brut;
  const uyari = asgariAlti
    ? `<p class="uyari">${
        tr
          ? `Girdiğiniz tutar asgari ücretin (${f(au.brut)} brüt, ${f(au.net)} net) altında. Tam zamanlı çalışana asgari ücretin altında ödeme yapılamaz; sonuç kısmi süreli çalışma varsayımıyla gösterilmiştir.`
          : `This amount is below the minimum wage (${f(au.brut)} gross, ${f(au.net)} net). Full-time employees cannot be paid less; the result assumes part-time work.`
      }</p>`
    : '';
  return `${uyari}${ozetKartlari(kartlar)}
<h2>${tr ? `${yil} yılı aylık bordro dökümü` : `Monthly payroll breakdown for ${yil}`}</h2>
${bordroTablosu(b, { dil, maliyetGoster: yon === 'net' || odak === 'maliyet' })}
<p class="not">${
    tr
      ? 'Renkli net tutarlar, net maaşın bir önceki aya göre düştüğü ayları gösterir. “Dilim” sütunu, o ayın sonunda ulaşılan gelir vergisi dilimidir.'
      : 'Highlighted net amounts mark months where net pay falls versus the previous month. “Bracket” is the income tax bracket reached by the end of that month.'
  }</p>
<h2>${tr ? 'İşverene maliyeti (Ocak)' : 'Employer cost (January)'}</h2>
${maliyetTablosu(p, ilk, { dil })}`;
}

const sureYaz = (s) => `${s.yil} yıl ${s.ay} ay ${s.gun} gün`;
const TARIH_HATASI = '<p class="uyari">İşten çıkış tarihi, işe giriş tarihinden sonra olmalıdır.</p>';

/** Kıdem tazminatı sonucu. */
export function kidemSonucu(p, yil, { giris, cikis, brut }) {
  const sure = sureHesapla(giris, cikis);
  if (!sure) return TARIH_HATASI;
  const k = kidemTazminati(p, { brut, sure });
  if (!k.hakVar) {
    return `<p class="uyari">Çalışma süresi ${sureYaz(sure)}. Kıdem tazminatına hak kazanmak için aynı işverende en az 1 tam yıl çalışmış olmak gerekir.</p>`;
  }
  const yilUyarisi = sure.cikisYil !== yil ? `<p class="uyari">Tavan olarak ${yil} yılının tutarı uygulanmıştır; çıkış tarihi başka bir yıldaysa o dönemin tavanı geçerlidir.</p>` : '';
  return `${ozetKartlari([
    { etiket: 'Net kıdem tazminatı', deger: tl(k.net), vurgu: true },
    { etiket: 'Brüt kıdem tazminatı', deger: tl(k.brutTazminat) },
    { etiket: 'Çalışma süresi', deger: sureYaz(sure) },
  ])}
${dokumTablosu([
    ['Giydirilmiş brüt ücret', tl(brut)],
    ['Çıkış tarihindeki kıdem tazminatı tavanı', tl(k.tavan)],
    ['Hesaba esas ücret', `${tl(k.esas)}${k.tavanUygulandi ? ' (tavan uygulandı)' : ''}`],
    [`Brüt kıdem tazminatı (${sureYaz(sure)})`, tl(k.brutTazminat)],
    [`Damga vergisi (${binde(p.damgaOrani)})`, `− ${tl(k.damga)}`],
    ['Net kıdem tazminatı', tl(k.net), 'toplam'],
  ])}${yilUyarisi}`;
}

/** İhbar tazminatı sonucu. */
export function ihbarSonucu(p, { giris, cikis, brut, gvOrani }) {
  const sure = sureHesapla(giris, cikis);
  if (!sure) return TARIH_HATASI;
  const k = ihbarTazminati(p, { brut, sure, gvOrani });
  return `${ozetKartlari([
    { etiket: 'Net ihbar tazminatı', deger: tl(k.net), vurgu: true },
    { etiket: 'Brüt ihbar tazminatı', deger: tl(k.brutTazminat) },
    { etiket: 'İhbar süresi', deger: `${k.hafta} hafta`, not: `${k.gun} gün` },
  ])}
${dokumTablosu([
    ['Çalışma süresi', sureYaz(sure)],
    ['İhbar süresi', `${k.hafta} hafta (${k.gun} gün)`],
    ['Günlük giydirilmiş brüt ücret', tl(brut / 30)],
    ['Brüt ihbar tazminatı', tl(k.brutTazminat)],
    [`Gelir vergisi (${yuzde(gvOrani)})`, `− ${tl(k.gv)}`],
    [`Damga vergisi (${binde(p.damgaOrani)})`, `− ${tl(k.damga)}`],
    ['Net ihbar tazminatı', tl(k.net), 'toplam'],
  ])}`;
}

/** İşsizlik ödeneği sonucu. */
export function issizlikSonucu(p, { ortalamaBrut, primGun }) {
  const k = issizlikOdenegi(p, { ortalamaBrut, primGun });
  if (!k.hakVar) {
    return '<p class="uyari">İşsizlik ödeneği için son 3 yılda en az 600 gün işsizlik sigortası primi ödenmiş ve son 120 gün hizmet akdine tabi olunmuş olması gerekir.</p>';
  }
  return `${ozetKartlari([
    { etiket: 'Aylık net işsizlik maaşı', deger: tl(k.net), vurgu: true },
    { etiket: 'Ödeme süresi', deger: `${k.sureGun} gün`, not: `${k.sureGun / 30} ay` },
    { etiket: 'Toplam net ödeme', deger: tl(k.toplamNet) },
  ])}
${dokumTablosu([
    ['Son 4 ayın ortalama brüt ücreti', tl(ortalamaBrut)],
    [`Hesaplanan ödenek (${yuzde(p.issizlikOdenegi.oran)})`, tl(ortalamaBrut * p.issizlikOdenegi.oran)],
    [`Üst sınır (brüt asgari ücretin ${yuzde(p.issizlikOdenegi.tavanOrani)}'i)`, `${tl(k.tavan)}${k.tavanUygulandi ? ' (üst sınır uygulandı)' : ''}`],
    ['Brüt aylık ödenek', tl(k.brutOdenek)],
    [`Damga vergisi (${binde(p.damgaOrani)})`, `− ${tl(k.damga)}`],
    ['Net aylık ödenek', tl(k.net), 'toplam'],
  ])}`;
}

/** Fazla mesai ücreti sonucu. */
export function mesaiSonucu({ brut, saat, carpan }) {
  const k = fazlaMesai({ brut, saat, carpan });
  return `${ozetKartlari([
    { etiket: 'Brüt fazla mesai ücreti', deger: tl(k.brutUcret), vurgu: true, not: `${sayi(saat)} saat için` },
    { etiket: 'Normal saatlik ücret', deger: tl(k.saatlik), not: 'aylık brüt ÷ 225' },
    { etiket: 'Zamlı saatlik ücret', deger: tl(k.zamliSaatlik), not: `${sayi(carpan)} katı` },
  ])}`;
}

/** Yüzde puanını yazıya çevirir: 12.5 → "%12,5". */
const puan = (x) => yuzde(Math.round(x * 100) / 10000);

/**
 * Zam sonucu: tutara yüzde zam uygulanır. tur 'brut' ise zammın net maaşa etkisi de gösterilir;
 * enflasyon verilirse reel zam eklenir.
 */
export function zamSonucu(p, yil, { maas, oran, tur = 'brut', enflasyon = null, ad = 'maas' }) {
  const e0 = ZAM_ADLARI[ad] ?? ZAM_ADLARI.maas;
  const z = zamUygula(maas, oran);
  const reel = enflasyon === null ? null : reelZam(oran, enflasyon);
  const reelSatiri = reel === null ? [] : [[`Enflasyona göre reel zam (enflasyon ${puan(enflasyon)})`, puan(reel)]];
  const reelNotu =
    reel === null
      ? ''
      : `<p class="not">${
          reel < 0
            ? `Zam enflasyonun altında kaldığı için alım gücü ${puan(-reel)} azalır.`
            : `Zam enflasyonun üstünde olduğu için alım gücü ${puan(reel)} artar.`
        }</p>`;
  if (tur !== 'brut') {
    return `${ozetKartlari([
      { etiket: e0.yeni, deger: tl(z.yeni), vurgu: true, not: `${puan(oran)} ${e0.ile}` },
      { etiket: 'Aylık artış', deger: tl(z.artis) },
      { etiket: 'Yıllık artış', deger: tl(z.artis * 12) },
    ])}
${dokumTablosu([[e0.eski, tl(maas)], [`${e0.tutar} (${puan(oran)})`, `+ ${tl(z.artis)}`], [e0.yeni, tl(z.yeni), 'toplam'], ...reelSatiri])}${reelNotu}`;
  }
  const e = brutZamNetEtkisi(p, maas, oran);
  return `${ozetKartlari([
    { etiket: 'Zamlı brüt maaş', deger: tl(e.yeniBrut), vurgu: true, not: `${puan(oran)} zam ile` },
    { etiket: 'Zamlı net maaş (Ocak)', deger: tl(e.netSonra), not: `önce ${tl(e.netOnce)}` },
    { etiket: 'Net maaştaki artış', deger: puan(e.netOran), not: `ayda ${tl(e.netArtis)}` },
  ])}
${dokumTablosu([
    ['Mevcut brüt maaş', tl(maas)],
    [`Zam tutarı (${puan(oran)})`, `+ ${tl(e.brutArtis)}`],
    ['Zamlı brüt maaş', tl(e.yeniBrut), 'toplam'],
    ['Ocak neti — zamdan önce', tl(e.netOnce)],
    ['Ocak neti — zamdan sonra', tl(e.netSonra)],
    ['Yıllık ortalama net — zamdan önce', tl(e.ortNetOnce)],
    ['Yıllık ortalama net — zamdan sonra', tl(e.ortNetSonra)],
    ['Yıllık ortalama netteki artış', puan(e.ortNetOran)],
    ...reelSatiri,
  ])}
<p class="not">Net tutarlar ${yil} yılı vergi ve prim parametreleriyle hesaplanmıştır. Brüt maaş arttıkça üst gelir vergisi dilimine daha erken girildiği için yıllık ortalama netteki artış, brüt zam oranından farklı olabilir.</p>${reelNotu}`;
}

/** Düz yüzde zam sonucunda kullanılan adlandırmalar (maaş, kira, emekli aylığı). */
const ZAM_ADLARI = {
  maas: { eski: 'Mevcut maaş', yeni: 'Zamlı maaş', tutar: 'Zam tutarı', ile: 'zam ile' },
  kira: { eski: 'Mevcut kira', yeni: 'Yeni kira', tutar: 'Artış tutarı', ile: 'artış ile' },
  emekli: { eski: 'Mevcut emekli aylığı', yeni: 'Zamlı emekli aylığı', tutar: 'Zam tutarı', ile: 'zam ile' },
};

/** Memur ve memur emeklisi zammı sonucu: enflasyon farkı + toplu sözleşme zammı. */
export function memurZamSonucu({ maas, oncekiTs, enflasyon, yeniTs }) {
  const m = memurZammi({ oncekiTs, enflasyon, yeniTs });
  const z = zamUygula(maas, m.toplam);
  return `${ozetKartlari([
    { etiket: 'Zamlı maaş', deger: tl(z.yeni), vurgu: true, not: `toplam ${puan(m.toplam)} zam ile` },
    { etiket: 'Toplam zam oranı', deger: puan(m.toplam) },
    { etiket: 'Aylık artış', deger: tl(z.artis) },
  ])}
${dokumTablosu([
    ['Mevcut maaş', tl(maas)],
    [`Geçen dönemin enflasyonu`, puan(enflasyon)],
    [`Geçen dönemin toplu sözleşme zammı`, puan(oncekiTs)],
    ['Enflasyon farkı', m.fark > 0 ? puan(m.fark) : 'yok (enflasyon zammı aşmadı)'],
    ['Yeni dönemin toplu sözleşme zammı', puan(yeniTs)],
    ['Toplam zam oranı (bileşik)', puan(m.toplam)],
    ['Zamlı maaş', tl(z.yeni), 'toplam'],
  ])}`;
}

/** İki maaş arasındaki zam oranı sonucu. */
export function zamOraniSonucu({ eski, yeni, enflasyon = null }) {
  const oran = zamOrani(eski, yeni);
  const fark = yeni - eski;
  const azalis = oran < 0;
  const reel = enflasyon === null ? null : reelZam(oran, enflasyon);
  return `${ozetKartlari([
    { etiket: azalis ? 'Azalış oranı' : 'Zam oranı', deger: puan(Math.abs(oran)), vurgu: true },
    { etiket: azalis ? 'Aylık azalış' : 'Aylık artış', deger: tl(Math.abs(fark)) },
    ...(reel === null ? [] : [{ etiket: 'Reel zam', deger: puan(reel), not: `enflasyon ${puan(enflasyon)}` }]),
  ])}
${dokumTablosu([
    ['Eski maaş', tl(eski)],
    ['Yeni maaş', tl(yeni)],
    ['Fark', `${fark < 0 ? '−' : '+'} ${tl(Math.abs(fark))}`],
    [azalis ? 'Azalış oranı' : 'Zam oranı', puan(Math.abs(oran)), 'toplam'],
  ])}`;
}
