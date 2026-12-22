// İngilizce sayfalar: Türkiye maaş hesaplayıcısı ve asgari ücret.
import { yillikBordro, asgariUcret, ozet } from '../../ortak/bordro.js';
import { enSayi, enTam, yuzde, tarihYaz } from '../../ortak/bicim.js';
import { ozetKartlari, maliyetTablosu, dokumTablosu } from '../../ortak/gorunum.js';
import { maasFormu } from './maas.js';
import { gecmisTablosu, aciklananAsgari } from './asgari.js';
import { epostaBaglantisi } from './kurumsal.js';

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
  const acik = aciklananAsgari(B.S.P, p, yil);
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
    aciklama: `${acik ? `Turkey's ${acik.yil} minimum wage: ${enSayi(acik.au.net)} TRY net, ${enSayi(acik.au.brut)} TRY gross. ` : ''}Turkey's minimum wage in ${yil} is ${enSayi(au.net)} TRY net and ${enSayi(au.brut)} TRY gross per month. Deductions, employer cost, USD and EUR equivalents and the minimum wage history since 2016.`,
    icerik: `<h1>Turkey minimum wage <span class="yil">${yil}</span></h1>
<p class="yanit"><strong>In ${yil} the monthly minimum wage in Turkey is ${try_(au.net)} net and ${try_(au.brut)} gross.</strong> The minimum wage is exempt from income tax and stamp tax, so the net amount is the same every month. It costs an employer ${try_(ilk.maliyet)} per month before incentives.</p>
${acik ? `<p class="yanit"><strong>From 1 January ${acik.yil} the minimum wage will be ${try_(acik.au.net)} net and ${try_(acik.au.brut)} gross per month</strong>, an increase of ${yuzde(acik.oran, 'en')}. The employer cost will be ${try_(acik.kayit.maliyet)} before incentives, at current contribution rates.${acik.kaynak ? ` Source: <a href="${acik.kaynak}" rel="nofollow noopener">Ministry of Labour and Social Security</a>${acik.tarih ? `, announced on ${tarihYaz(acik.tarih, 'en')}` : ''}.` : ''} All other figures on this page are for ${yil}.</p>` : ''}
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
<h2>How the minimum wage is set</h2>
<p>The minimum wage is determined by the Minimum Wage Determination Commission, a fifteen-member body with five representatives each from workers, employers and the government. Its decision is published in the Official Gazette and is final. There is a single national rate: it does not vary by sector, region or age, and no employment contract may set pay below it.</p>
<h2>Why no tax is withheld</h2>
<p>Since 2022 the minimum wage has been exempt from income tax and stamp tax, so the only deductions are the employee's social security (${yuzde(p.sgk.isciOran, 'en')}) and unemployment insurance (${yuzde(p.sgk.isciIssizlikOran, 'en')}) contributions. The same exemption applies to every employee up to the amount of the minimum wage, which is why a rise in the minimum wage also increases the net pay of people who earn more. The social security earnings ceiling is tied to it as well: ${p.sgk.tavanCarpani} times the gross minimum wage, or ${try_(au.sgkTavani)} per month in ${yil}.</p>
<h2>Minimum wage history</h2>
${gecmisTablosu(B, 'en')}
<p>For any other salary, use the <a href="${u('/en/')}">Turkey salary calculator</a>.</p>`,
  };
}

const KIRINTI_EN = [['/en/', 'Salary calculator']];
const PRIVACY_UPDATED = '2026-12-21';

function aboutEn(B) {
  const { S, u } = B;
  return {
    yol: '/en/about/',
    dil: 'en',
    alternatif: { tr: '/hakkinda/' },
    kirinti: KIRINTI_EN,
    baslik: `About ${S.siteAdi}`,
    aciklama: `${S.siteAdi} is an independent salary calculator for Turkey: gross-to-net pay for every month of the year, minimum wage and severance figures, all based on official rates.`,
    icerik: `<h1>About ${S.siteAdi}</h1>
<p>${S.siteAdi} is an independent calculator site that answers one of the most common questions in Turkish working life: how much of a gross salary actually reaches the employee, month by month.</p>
<h2>Who runs the site?</h2>
<p>${S.siteAdi} is an independent, personal project. It is not operated by a company, a bank, an accounting firm or a public body, and no institution directs its content. The entire code base and the data behind the calculations are open source; anyone can inspect how each figure is produced in the <a href="${S.depoUrl}" rel="noopener">source code repository</a>.</p>
<h2>What makes it different?</h2>
<ul>
<li><strong>All twelve months are shown.</strong> Turkish income tax is withheld on a cumulative basis, so the net pay for a fixed gross salary changes during the year. Instead of a single number the site shows every month and marks the months in which the tax bracket changes.</li>
<li><strong>Figures come from official sources.</strong> Minimum wage, contribution rates, tax brackets and ceilings are taken from the Official Gazette, the Social Security Institution and the Ministry of Labour and Social Security. The full list is on the <a href="${u('/yontem-ve-kaynaklar/')}">methods and sources</a> page (in Turkish).</li>
<li><strong>The engine is tested.</strong> The calculation engine cannot be published unless it reproduces the official net minimum wage and employer cost to the last kuruş; automated tests run on every update.</li>
<li><strong>Your input stays with you.</strong> Calculations run in your browser; the amounts you type are not sent to the site.</li>
</ul>
<h2>How are the figures kept up to date?</h2>
<p>Payroll parameters change a few times a year: the minimum wage and tax brackets at year end, the severance pay ceiling in January and July. In those periods the official sources are checked and changed figures are entered only from the official text; press estimates are never used. Currency equivalents on the minimum wage page are refreshed daily with the central bank rate. The “data version” date at the bottom of every page shows which data set is in use; it is currently ${tarihYaz(S.P.surum, 'en')}.</p>
<h2>How is the site funded?</h2>
<p>The site is free to use and requires no registration. ${S.adsensePubId ? `Its costs are covered by the advertisements shown on its pages. Advertisers have no influence on the calculations or the content; see the <a href="${u('/en/privacy/')}">privacy</a> page for details on ads and cookies.` : `It carries no advertising; see the <a href="${u('/en/privacy/')}">privacy</a> page for details.`}</p>
<h2>Limits of responsibility</h2>
<p>Results are for information only and do not replace an official payslip or professional accounting or legal advice. Individual circumstances such as private pension deductions, incentives, the disability allowance or collective agreement terms can change the outcome.</p>
<h2>Contact</h2>
<p>To report an error or suggest a tool, see the <a href="${u('/en/contact/')}">contact</a> page.</p>`,
  };
}

function contactEn(B) {
  const { S, u } = B;
  const eposta = epostaBaglantisi(S);
  return {
    yol: '/en/contact/',
    dil: 'en',
    alternatif: { tr: '/iletisim/' },
    kirinti: KIRINTI_EN,
    baslik: 'Contact',
    aciklama: `How to contact ${S.siteAdi}: report a calculation error, suggest a tool or ask about the site.`,
    icerik: `<h1>Contact</h1>
<p class="giris">If you have found an error in a calculation, would like to suggest a tool, or want to get in touch about the site, you can reach us in the following ways.</p>
${
      eposta
        ? `<h2>Email</h2>
<p class="yanit">${eposta}</p>
<p>You can write in English or Turkish. What you send is used only to reply to you.</p>`
        : ''
    }
<h2>Reporting an error</h2>
<p>Calculation errors can also be reported on the public <a href="${S.depoUrl}/issues" rel="noopener">issue tracker</a>. It helps if you include the page or tool you used, the amounts and dates you entered, the result the site showed and the result you expected, with an official source if you have one.</p>
<h2>What we cannot help with</h2>
<p>${S.siteAdi} is a calculator, not an accounting or legal advisory service. We cannot review an individual payslip or give an opinion on a dispute with an employer. For such matters please consult an accountant, a lawyer or the relevant institution.</p>
<p>More about the site is on the <a href="${u('/en/about/')}">about</a> page.</p>`,
  };
}

function privacyEn(B) {
  const { S, u } = B;
  const ads = S.adsensePubId
    ? `<h2>Advertising</h2>
<p>This site shows Google AdSense advertisements. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. You can opt out of personalised advertising in <a href="https://www.google.com/settings/ads" rel="nofollow noopener">Google Ads Settings</a>. You can read how Google uses data from partner sites <a href="https://policies.google.com/technologies/partner-sites" rel="nofollow noopener">here</a>.</p>`
    : `<h2>Advertising</h2>
<p>This site does not currently show advertisements. If that changes, this page will be updated and the cookies in use will be described here.</p>`;
  const analytics = S.gaOlcumId
    ? `<h2>Visit statistics</h2>
<p>Google Analytics is used to understand which pages are used. It produces aggregate statistics that do not identify you (page visited, approximate location, device type) and may use cookies to do so.</p>`
    : `<h2>Visit statistics</h2>
<p>This site does not currently use any visitor tracking tool.</p>`;
  return {
    yol: '/en/privacy/',
    dil: 'en',
    alternatif: { tr: '/gizlilik/' },
    kirinti: KIRINTI_EN,
    baslik: 'Privacy',
    aciklama: `${S.siteAdi} privacy notice: calculations run in your browser and the amounts you enter are not sent to a server. Cookies, advertising and personal data.`,
    icerik: `<h1>Privacy</h1>
<p class="not">Last updated: ${tarihYaz(PRIVACY_UPDATED, 'en')}</p>
<h2>What you enter</h2>
<p>All calculations run in your browser. The salaries, dates and other values you type into the calculators are not sent to a server, stored or shared with anyone. The amount you calculate is written only to the address bar so that you can share the page.</p>
<h2>Accounts and personal data</h2>
<p>The site has no accounts, forms or email sign-up; it does not ask for your name, email address or phone number.</p>
<h2>Cookies</h2>
<p>${S.siteAdi} itself sets no cookies and stores nothing in your browser that could identify you. The only services on the site that use cookies are the third-party services described below.</p>
<h2>Hosting</h2>
<p>The site consists of static files served through a content delivery service. The hosting provider may keep technical access logs such as IP addresses under its own policy for security purposes.</p>
${analytics}
${ads}
<h2>When you write to us</h2>
<p>If you contact us through the <a href="${u('/en/contact/')}">contact</a> page, your email address and message are used only to reply to you; they are not shared with third parties or used for marketing. Anything you post on the public issue tracker is visible to everyone there.</p>
<h2>Your rights</h2>
<p>${S.siteAdi} does not collect personal data from its visitors. If you have a question or request about personal data, including under the Turkish Personal Data Protection Law (KVKK, Law No. 6698), please use the <a href="${u('/en/contact/')}">contact</a> page. Data processed by the advertising and hosting providers in their own systems is subject to those providers' privacy policies.</p>
<h2>Changes</h2>
<p>This notice is updated when the services used on the site change; the date of the last update is shown at the top of the page.</p>`,
  };
}

export function uret(B) {
  return [hesaplayici(B), asgariUcretEn(B), aboutEn(B), contactEn(B), privacyEn(B)];
}
