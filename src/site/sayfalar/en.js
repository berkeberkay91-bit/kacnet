// İngilizce sayfalar: Türkiye maaş hesaplayıcısı ve asgari ücret.
import { yillikBordro, asgariUcret, ozet } from '../../ortak/bordro.js';
import { enSayi, enTam, yuzde, tarihYaz } from '../../ortak/bicim.js';
import { ozetKartlari, maliyetTablosu, dokumTablosu } from '../../ortak/gorunum.js';
import { maasFormu } from './maas.js';
import { gecmisTablosu } from './asgari.js';

const try_ = (x) => `${enSayi(x)} TRY`;
const usd = (x) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
const permille = (oran) => `${parseFloat((oran * 100).toPrecision(6))}%`;

function hesaplayici(B) {
  const { p, yil, u, kur } = B;
  const au = asgariUcret(p, 1);
  const d = p.gelirVergisi;
  let alt = 0;
  const dilimSatirlari = d
    .map((x) => {
      const aralik = x.ust === null ? `Over ${enTam(alt)}` : `${enTam(alt)} – ${enTam(x.ust)}`;
      alt = x.ust ?? alt;
      return `<tr><th scope="row">${aralik} TRY</th><td>${yuzde(x.oran, 'en')}</td></tr>`;
    })
    .join('');
  const ornekler = [50000, 75000, 100000, 150000, 200000, 300000, 500000];
  const ornekSatirlari = ornekler
    .map((brut) => {
      const b = yillikBordro(p, brut);
      const o = ozet(b);
      return `<tr><th scope="row">${enTam(brut)}</th><td class="net">${enSayi(o.netOcak)}</td><td>${enSayi(o.ortalamaNet)}</td><td>${enSayi(o.netAralik)}</td><td>${enSayi(b.aylar[0].maliyet)}</td>${kur ? `<td>${usd(o.ortalamaNet / kur.usd)}</td>` : ''}</tr>`;
    })
    .join('');
  return {
    yol: '/en/',
    dil: 'en',
    kurlu: true,
    betik: true,
    alternatif: { tr: '/' },
    baslik: `Turkey Salary Calculator ${yil}: Gross to Net`,
    aciklama: `Calculate net salary in Turkey for ${yil}: month-by-month net pay, social security, income tax, stamp tax and total employer cost, using the official ${yil} rates. Net-to-gross also supported.`,
    icerik: `<h1>Turkey salary calculator <span class="yil">${yil}</span></h1>
<p class="giris">Enter a monthly gross salary in Turkish lira to see the net pay for each month of ${yil}, every deduction, and the total cost to the employer. Switch to “Net to gross” to find the gross salary needed for a target net.</p>
${maasFormu(B, { yon: 'brut', tutar: 100000, dil: 'en' })}
<h2>Why net pay changes during the year</h2>
<p>Turkish income tax is withheld on a <strong>cumulative</strong> basis. Each month's taxable income is added to the total since January, and once that running total crosses a bracket threshold the excess is taxed at the next rate. A fixed gross salary therefore produces a lower net later in the year. Contracts agreed on a net basis work the other way round: the employer must raise the gross to keep the net unchanged, so the employer's cost rises towards December.</p>
<h2>How net salary is calculated in Turkey</h2>
<ol>
<li><strong>Social security (SGK), employee share:</strong> ${yuzde(p.sgk.isciOran, 'en')} of gross, capped at a monthly earnings ceiling of ${try_(au.sgkTavani)} (${p.sgk.tavanCarpani} × the gross minimum wage).</li>
<li><strong>Unemployment insurance, employee share:</strong> ${yuzde(p.sgk.isciIssizlikOran, 'en')} of the same base.</li>
<li><strong>Income tax base:</strong> gross minus the two contributions above.</li>
<li><strong>Income tax:</strong> the progressive scale below, applied to the cumulative base.</li>
<li><strong>Minimum wage exemption:</strong> the income tax and stamp tax that would fall on the minimum wage are deducted for every employee, whatever their salary. This is why a minimum-wage earner pays neither tax.</li>
<li><strong>Stamp tax:</strong> ${permille(p.damgaOrani)} of gross, less the exempt amount.</li>
</ol>
<h2>${yil} income tax brackets for employment income</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Cumulative taxable income</th><th scope="col">Rate</th></tr></thead><tbody>${dilimSatirlari}</tbody></table></div>
<h2>Employer cost</h2>
<p>On top of the gross salary the employer pays ${yuzde(p.sgk.isverenOran, 'en')} social security and ${yuzde(p.sgk.isverenIssizlikOran, 'en')} unemployment insurance, both capped at the same ceiling. Employers who pay their premiums on time receive a reduction on the social security share: ${parseFloat((p.sgk.tesvikPuani.genel * 100).toPrecision(6))} percentage points outside manufacturing and ${parseFloat((p.sgk.tesvikPuani.imalat * 100).toPrecision(6))} points in manufacturing.</p>
<h2>Sample salaries (${yil})</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Gross (TRY)</th><th scope="col">January net</th><th scope="col">Average net</th><th scope="col">December net</th><th scope="col">Employer cost</th>${kur ? '<th scope="col">Average net (USD)</th>' : ''}</tr></thead><tbody>${ornekSatirlari}</tbody></table></div>
<p class="not">Amounts in Turkish lira per month; employer cost is shown without incentives.${kur ? ` USD at the ${kur.kaynak} rate of ${tarihYaz(kur.tarih, 'en')} (1 USD = ${usd(kur.usd)} TRY).` : ''}</p>
<h2>What is not included</h2>
<p>The calculator assumes a full-time employee who is not retired and works for one employer all year. Private pension (BES) deductions, the disability allowance, meal and transport benefits, bonuses and sector-specific incentives are not included. See also the <a href="${u('/en/turkey-minimum-wage/')}">Turkey minimum wage ${yil}</a> page.</p>`,
  };
}

function asgariUcretEn(B) {
  const { p, yil, u, kur } = B;
  const au = asgariUcret(p, 1);
  const ilk = yillikBordro(p, au.brut).aylar[0];
  const doviz = kur
    ? `<h2>Minimum wage in US dollars and euros</h2>
${dokumTablosu([
        ['Net minimum wage', `${usd(au.net / kur.usd)} USD · ${usd(au.net / kur.eur)} EUR`],
        ['Gross minimum wage', `${usd(au.brut / kur.usd)} USD · ${usd(au.brut / kur.eur)} EUR`],
        ['Employer cost (no incentive)', `${usd(ilk.maliyet / kur.usd)} USD · ${usd(ilk.maliyet / kur.eur)} EUR`],
      ])}
<p class="not">Converted at the ${kur.kaynak} rate of ${tarihYaz(kur.tarih, 'en')}: 1 USD = ${usd(kur.usd)} TRY, 1 EUR = ${usd(kur.eur)} TRY. Updated automatically.</p>`
    : '';
  return {
    yol: '/en/turkey-minimum-wage/',
    dil: 'en',
    kurlu: true,
    alternatif: { tr: '/asgari-ucret/' },
    kirinti: [['/en/', 'Salary calculator']],
    baslik: `Turkey Minimum Wage ${yil}: Net, Gross and Employer Cost`,
    aciklama: `Turkey's minimum wage in ${yil} is ${enSayi(au.net)} TRY net and ${enSayi(au.brut)} TRY gross per month. Deductions, employer cost, USD and EUR equivalents and the minimum wage history since 2016.`,
    icerik: `<h1>Turkey minimum wage <span class="yil">${yil}</span></h1>
<p class="yanit"><strong>In ${yil} the monthly minimum wage in Turkey is ${try_(au.net)} net and ${try_(au.brut)} gross.</strong> The minimum wage is exempt from income tax and stamp tax, so the net amount is the same every month. It costs an employer ${try_(ilk.maliyet)} per month before incentives.</p>
${ozetKartlari([
      { etiket: 'Net minimum wage', deger: try_(au.net), vurgu: true },
      { etiket: 'Gross minimum wage', deger: try_(au.brut) },
      { etiket: 'Employer cost', deger: try_(ilk.maliyet), not: 'no incentive, monthly' },
      { etiket: 'Daily gross', deger: try_(au.brut / 30) },
    ])}
<h2>Deductions from the minimum wage</h2>
${dokumTablosu([
      ['Gross minimum wage', try_(au.brut)],
      [`Social security, employee share (${yuzde(p.sgk.isciOran, 'en')})`, `− ${try_(au.sgk)}`],
      [`Unemployment insurance, employee share (${yuzde(p.sgk.isciIssizlikOran, 'en')})`, `− ${try_(au.issizlik)}`],
      ['Income tax (exempt)', try_(0)],
      ['Stamp tax (exempt)', try_(0)],
      ['Net minimum wage', try_(au.net), 'toplam'],
    ])}
<h2>Cost to the employer</h2>
${maliyetTablosu(p, ilk, { dil: 'en' })}
${doviz}
<h2>Minimum wage history</h2>
${gecmisTablosu(B, 'en')}
<p>For any other salary, use the <a href="${u('/en/')}">Turkey salary calculator</a>.</p>`,
  };
}

export function uret(B) {
  return [hesaplayici(B), asgariUcretEn(B)];
}
