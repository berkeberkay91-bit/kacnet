// Sayfa iskeleti: <head>, üst menü, kırıntı, alt bilgi. Bütün sayfalar buradan geçer.
import { kacis, tarihYaz } from '../ortak/bicim.js';

const MENU = {
  tr: [
    ['/', 'Brütten Nete'],
    ['/netten-brute-maas-hesaplama/', 'Netten Brüte'],
    ['/asgari-ucret/', 'Asgari Ücret'],
    ['/zam-hesaplama/', 'Zam Hesaplama'],
    ['/kidem-tazminati-hesaplama/', 'Kıdem Tazminatı'],
    ['/araclar/', 'Tüm Araçlar'],
    ['/rehber/', 'Rehber'],
  ],
  en: [
    ['/en/', 'Salary Calculator'],
    ['/en/turkey-minimum-wage/', 'Minimum Wage'],
    ['/en/about/', 'About'],
    ['/', 'Türkçe'],
  ],
};

export function sablonKur(S, varlik) {
  /** Site içi bağlantı (taban yolu eklenir). */
  const u = (yol = '/') => S.taban + yol.replace(/^\//, '');
  /** Mutlak adres (canonical, sitemap). */
  const tamUrl = (yol = '/') => S.siteUrl + yol;

  function sayfa({ yol, baslik, aciklama, icerik, dil = 'tr', kirinti = [], betik = false, dizinleme = true, alternatif = null }) {
    const tr = dil === 'tr';
    const kirintiTam = kirinti.length ? [['/', tr ? 'Ana sayfa' : 'Home'], ...kirinti] : [];
    const kirintiHtml = kirintiTam.length
      ? `<nav class="kirinti" aria-label="${tr ? 'Konum' : 'Breadcrumb'}">${kirintiTam.map(([y, ad]) => `<a href="${u(y)}">${kacis(ad)}</a>`).join(' › ')}</nav>`
      : '';
    const jsonld = kirintiTam.length
      ? `<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [...kirintiTam, [yol, baslik]].map(([y, ad], i) => ({ '@type': 'ListItem', position: i + 1, name: ad, item: tamUrl(y) })),
        })}</script>`
      : '';
    const alternatifHtml = alternatif
      ? Object.entries({ [dil]: yol, ...alternatif }).map(([d, y]) => `<link rel="alternate" hreflang="${d}" href="${tamUrl(y)}">`).join('\n')
      : '';
    const reklam = S.adsensePubId
      ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${kacis(S.adsensePubId)}" crossorigin="anonymous"></script>`
      : '';
    const olcum = S.gaOlcumId
      ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${kacis(S.gaOlcumId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${kacis(S.gaOlcumId)}');</script>`
      : '';
    // Birden çok mülk (ör. eski ve yeni adres) için kodlar virgülle ayrılarak verilebilir.
    const dogrulama = String(S.googleDogrulama || '').split(',').map((k) => k.trim()).filter(Boolean)
      .map((k) => `<meta name="google-site-verification" content="${kacis(k)}">`).join('');
    const menu = MENU[dil].map(([y, ad]) => `<a href="${u(y)}"${y === yol ? ' aria-current="page"' : ''}>${ad}</a>`).join('');
    const altBaglantilar = tr
      ? [['/araclar/', 'Tüm araçlar'], ['/rehber/', 'Rehber'], ['/brut-maas-tablosu/', 'Brüt–net tablosu'], ['/net-maas-tablosu/', 'Net–brüt tablosu'], ['/yontem-ve-kaynaklar/', 'Yöntem ve kaynaklar'], ['/hakkinda/', 'Hakkında'], ['/iletisim/', 'İletişim'], ['/gizlilik/', 'Gizlilik'], ['/en/', 'English']]
      : [['/en/', 'Salary calculator'], ['/en/turkey-minimum-wage/', 'Minimum wage'], ['/en/about/', 'About'], ['/en/contact/', 'Contact'], ['/en/privacy/', 'Privacy'], ['/yontem-ve-kaynaklar/', 'Sources (TR)'], ['/', 'Türkçe']];

    return `<!doctype html>
<html lang="${dil}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${kacis(baslik)} | ${S.siteAdi}</title>
<meta name="description" content="${kacis(aciklama)}">
${dizinleme ? `<link rel="canonical" href="${tamUrl(yol)}">` : '<meta name="robots" content="noindex">'}
${alternatifHtml}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${S.siteAdi}">
<meta property="og:title" content="${kacis(baslik)}">
<meta property="og:description" content="${kacis(aciklama)}">
<meta property="og:url" content="${tamUrl(yol)}">
<meta property="og:locale" content="${tr ? 'tr_TR' : 'en_US'}">
<meta name="theme-color" content="#0b6e4f">
<link rel="icon" href="${u('/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${u(`/${varlik}/stil.css`)}">
${dogrulama}${reklam}${olcum}${jsonld}
</head>
<body>
<header class="ust"><div class="kap"><a class="logo" href="${u(tr ? '/' : '/en/')}">Kaç<b>Net</b></a><nav class="menu" aria-label="${tr ? 'Ana menü' : 'Main menu'}">${menu}</nav></div></header>
<main class="kap">
${kirintiHtml}
${icerik}
</main>
<footer><div class="kap">
<nav class="alt-menu">${altBaglantilar.map(([y, ad]) => `<a href="${u(y)}">${ad}</a>`).join('')}</nav>
<p>${
      tr
        ? `${S.siteAdi} hesaplamaları bilgilendirme amaçlıdır; resmî bordro, mali müşavir ya da hukuk danışmanlığı yerine geçmez. Hesaplamalar ${S.yil} yılı resmî parametreleriyle yapılır. Veri sürümü: ${tarihYaz(S.P.surum)}.`
        : `${S.siteAdi} figures are for information only and do not replace an official payslip or professional advice. Calculations use the official ${S.yil} parameters. Data version: ${tarihYaz(S.P.surum, 'en')}.`
    }</p>
</div></footer>
${betik ? `<script type="module" src="${u(`/${varlik}/hesap.js`)}"></script>` : ''}
</body>
</html>
`;
  }

  /**
   * Kaldırılmış bir adresten yeni adrese yönlendirme sayfası. GitHub Pages sunucu taraflı (301)
   * yönlendirme desteklemediği için anında meta yenileme kullanılır; arama motorları bunu kalıcı
   * yönlendirme sayar. Sayfa dizine eklenmez ve site haritasına girmez.
   */
  function yonlendirme({ hedef, baslik }) {
    const adres = u(hedef);
    return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>${kacis(baslik)} | ${S.siteAdi}</title>
<link rel="canonical" href="${kacis(tamUrl(hedef.split('?')[0]))}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${kacis(adres)}">
<script>location.replace(${JSON.stringify(adres)})</script>
</head>
<body>
<p>Bu sayfa taşındı: <a href="${kacis(adres)}">${kacis(baslik)}</a></p>
</body>
</html>
`;
  }

  return { u, tamUrl, sayfa, yonlendirme };
}
