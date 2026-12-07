// Maaş sayfaları: ana sayfa, netten brüte, işveren maliyeti, tutar başına sayfalar ve tablolar.
import { yillikBordro, nettenBrute, ozet, asgariUcret, AYLAR } from '../../ortak/bordro.js';
import { tl, tam, sayi, yuzde, binde, AY_DE } from '../../ortak/bicim.js';
import { bordroTablosu, ozetKartlari, maliyetTablosu, dokumTablosu, maasSonucu } from '../../ortak/gorunum.js';
import { brutYolu, netYolu, komsular } from '../tutarlar.js';
import { aciklananAsgari } from './asgari.js';

const POPULER_BRUT = [40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 90000, 100000, 150000];
const POPULER_NET = [30000, 35000, 40000, 45000, 50000, 55000, 60000, 70000, 80000, 90000, 100000, 150000];

// "%20'lik", "%40'lık": yüzde okunuşuna göre ek.
const likEki = (oran) => (Math.round(oran * 100) % 100 === 40 ? "'lık" : "'lik");
const puanYaz = (puan) => sayi(puan * 100).replace(',00', '');

/** Hesaplayıcı formu + sunucuda çizilmiş varsayılan sonuç (JS kapalıyken de içerik görünür). */
export function maasFormu(B, { yon = 'brut', tutar, dil = 'tr', odak = '', yonSecimi = true }) {
  const tr = dil === 'tr';
  const E = tr
    ? { brut: 'Aylık brüt maaş (TL)', net: 'Aylık net maaş (TL)', b2n: 'Brütten nete', n2b: 'Netten brüte', dugme: 'Hesapla' }
    : { brut: 'Monthly gross salary (TRY)', net: 'Monthly net salary (TRY)', b2n: 'Gross to net', n2b: 'Net to gross', dugme: 'Calculate' };
  const secim = yonSecimi
    ? `<div class="secim"><label><input type="radio" name="yon" value="brut"${yon === 'brut' ? ' checked' : ''}><span>${E.b2n}</span></label><label><input type="radio" name="yon" value="net"${yon === 'net' ? ' checked' : ''}><span>${E.n2b}</span></label></div>`
    : '';
  return `<form class="hesap" data-arac="maas" data-dil="${dil}" data-yon="${yon}"${odak ? ` data-odak="${odak}"` : ''} action="" method="get">
${secim}
<label class="alan"><span data-etiket>${E[yon]}</span><input name="tutar" inputmode="decimal" autocomplete="off" value="${tr ? tam(tutar) : tutar}" required></label>
<button type="submit">${E.dugme}</button>
</form>
<div id="sonuc" aria-live="polite">${maasSonucu(B.p, B.yil, { yon, tutar, dil, odak })}</div>`;
}

function brutIzgara(B, tutarlar) {
  return `<ul class="izgara">${tutarlar
    .filter((x) => B.brutOzet.has(x))
    .map((x) => `<li><a href="${B.u(brutYolu(x))}">${tam(x)} TL brüt<small>net ${tl(B.brutOzet.get(x).netOcak)}</small></a></li>`)
    .join('')}</ul>`;
}

function netIzgara(B, tutarlar) {
  return `<ul class="izgara">${tutarlar
    .filter((x) => B.netOzet.has(x))
    .map((x) => `<li><a href="${B.u(netYolu(x))}">${tam(x)} TL net<small>brüt ${tl(B.netOzet.get(x).brutOcak)}</small></a></li>`)
    .join('')}</ul>`;
}

export function aracKartlari(B) {
  const araclar = [
    ['/', 'Brütten nete maaş', 'Brüt maaşın 12 aylık net karşılığı'],
    ['/netten-brute-maas-hesaplama/', 'Netten brüte maaş', 'İstenen net için gereken brüt maaş'],
    ['/isveren-maliyeti-hesaplama/', 'İşveren maliyeti', 'Bir çalışanın işverene toplam maliyeti'],
    ['/asgari-ucret/', `Asgari ücret ${B.yil}`, 'Net, brüt, kesintiler ve işverene maliyet'],
    ['/asgari-ucret-zam-senaryolari/', `${B.yil + 1} asgari ücret zam senaryoları`, 'Yüzde kaç zamda asgari ücret ne olur?'],
    ['/zam-hesaplama/', 'Zam hesaplama', 'Yüzde zamla yeni maaş, zam oranı ve reel zam'],
    ['/memur-maas-zammi-hesaplama/', 'Memur maaş zammı', 'Enflasyon farkı ve toplu sözleşme zammı'],
    ['/emekli-maasi-zam-hesaplama/', 'Emekli maaşı zammı', 'SSK, Bağ-Kur ve memur emeklisi zammı'],
    ['/kira-artis-orani-hesaplama/', 'Kira artış oranı', 'Yeni kira ve yasal üst sınır'],
    ['/kidem-tazminati-hesaplama/', 'Kıdem tazminatı', 'Tavan uygulamalı net kıdem tazminatı'],
    ['/ihbar-tazminati-hesaplama/', 'İhbar tazminatı', 'İhbar süresi ve net ihbar tazminatı'],
    ['/issizlik-maasi-hesaplama/', 'İşsizlik maaşı', 'Aylık ödenek tutarı ve ödeme süresi'],
    ['/fazla-mesai-ucreti-hesaplama/', 'Fazla mesai ücreti', 'Saatlik ücret ve zamlı mesai ücreti'],
    ['/gelir-vergisi-dilimleri/', `Gelir vergisi dilimleri ${B.yil}`, 'Hangi maaş hangi ay üst dilime girer?'],
    ['/brut-maas-tablosu/', 'Brüt–net maaş tablosu', 'Bütün brüt tutarların net karşılığı'],
    ['/net-maas-tablosu/', 'Net–brüt maaş tablosu', 'Bütün net tutarların brüt karşılığı'],
  ];
  return `<ul class="izgara genis">${araclar.map(([y, ad, acik]) => `<li><a href="${B.u(y)}">${ad}<small>${acik}</small></a></li>`).join('')}</ul>`;
}

function hesapAdimlari(B) {
  const { p, yil } = B;
  const au = asgariUcret(p, 1);
  const d = p.gelirVergisi;
  return `<ol>
<li><strong>SGK işçi payı:</strong> brüt maaşın ${yuzde(p.sgk.isciOran)}'ü kesilir. Prim, ${yil} yılında en çok ${tl(au.sgkTavani)} (prime esas kazanç tavanı) üzerinden hesaplanır.</li>
<li><strong>İşsizlik sigortası işçi payı:</strong> aynı matrahın ${yuzde(p.sgk.isciIssizlikOran)}'i kesilir.</li>
<li><strong>Gelir vergisi matrahı:</strong> brüt maaştan bu iki prim düşülür.</li>
<li><strong>Gelir vergisi:</strong> matrah, yılbaşından beri biriken toplam matraha eklenir ve dilimli tarifeye göre vergilendirilir: ${tam(d[0].ust)} TL'ye kadar ${yuzde(d[0].oran)}, ${tam(d[1].ust)} TL'ye kadar ${yuzde(d[1].oran)}, ${tam(d[2].ust)} TL'ye kadar ${yuzde(d[2].oran)}, ${tam(d[3].ust)} TL'ye kadar ${yuzde(d[3].oran)}, üstü ${yuzde(d[4].oran)}.</li>
<li><strong>Asgari ücret istisnası:</strong> asgari ücrete isabet eden gelir vergisi (Ocak ayında ${tl(yillikBordro(p, au.brut).aylar[0].gvIstisna)}) hesaplanan vergiden düşülür.</li>
<li><strong>Damga vergisi:</strong> brüt maaşın ${binde(p.damgaOrani)}'u hesaplanır; asgari ücrete isabet eden ${tl(au.damga)} düşülür.</li>
<li><strong>Net maaş:</strong> brüt maaştan SGK primi, işsizlik primi, gelir vergisi ve damga vergisi çıkarılır.</li>
</ol>`;
}

function temelRakamlar(B) {
  const { p, yil, u } = B;
  const au = asgariUcret(p, 1);
  return dokumTablosu([
    [`<a href="${u('/asgari-ucret/')}">Asgari ücret</a> (brüt)`, tl(au.brut)],
    ['Asgari ücret (net)', tl(au.net)],
    ['SGK prime esas kazanç tavanı (aylık)', tl(au.sgkTavani)],
    ['SGK işçi payı + işsizlik işçi payı', `${yuzde(p.sgk.isciOran)} + ${yuzde(p.sgk.isciIssizlikOran)}`],
    ['SGK işveren payı + işsizlik işveren payı', `${yuzde(p.sgk.isverenOran)} + ${yuzde(p.sgk.isverenIssizlikOran)}`],
    ['Damga vergisi oranı', binde(p.damgaOrani)],
    [`<a href="${u('/kidem-tazminati-hesaplama/')}">Kıdem tazminatı tavanı</a> (${p.kidemTavani.length > 1 ? 'Ocak–Haziran / Temmuz–Aralık' : 'Ocak–Haziran'})`, p.kidemTavani.map((k) => tl(k.tutar) + (k.gecici ? ' (geçici)' : '')).join(' / ')],
    [`<a href="${u('/gelir-vergisi-dilimleri/')}">Gelir vergisi ilk dilim sınırı</a>`, `${tam(p.gelirVergisi[0].ust)} TL (${yuzde(p.gelirVergisi[0].oran)})`],
  ]).replace('<tbody>', `<caption class="not">${yil} yılı temel bordro rakamları</caption><tbody>`);
}

/**
 * Ana sayfanın üstündeki asgari ücret şeridi. Yeni yılın asgari ücreti veriye girdiği anda
 * (bakım görevi `sonrakiYil` alanını doldurur) kendiliğinden "açıklandı" hâline döner.
 */
function asgariSeridi(B) {
  const { p, yil, u } = B;
  const hedef = yil + 1;
  const acik = aciklananAsgari(B.S.P, p, yil);
  return acik
    ? `<p class="yanit"><strong>${hedef} asgari ücreti açıklandı: net ${tl(acik.au.net)}, brüt ${tl(acik.au.brut)} (zam ${yuzde(acik.oran)}).</strong> <a href="${u('/asgari-ucret/')}">Kesintiler ve işverene maliyet →</a> · <a href="${u('/zam-hesaplama/')}">Aynı zammı kendi maaşınıza uygulayın →</a></p>`
    : `<p class="yanit"><strong>${hedef} asgari ücreti henüz açıklanmadı.</strong> <a href="${u('/asgari-ucret-zam-senaryolari/')}">Yüzde kaç zamda asgari ücret kaç TL olur? →</a> · <a href="${u('/zam-hesaplama/')}">Kendi maaşınıza zam hesaplayın →</a></p>`;
}

function anaSayfa(B) {
  const { p, yil, u } = B;
  const acik = aciklananAsgari(B.S.P, p, yil);
  return {
    yol: '/',
    baslik: `Brütten Nete Maaş Hesaplama ${yil} — 12 Aylık Net Maaş Tablosu`,
    aciklama: `${acik ? `${yil + 1} asgari ücreti net ${tl(acik.au.net)} oldu. ` : ''}Brüt maaşınızı yazın; ${yil} yılının 12 ayı için net maaşınızı, SGK ve vergi kesintilerini, işverene maliyetinizi anında görün. Netten brüte hesaplama da yapılır.`,
    betik: true,
    alternatif: { en: '/en/' },
    icerik: `<h1>Brütten nete maaş hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">Brüt maaşınızı yazın; ${yil} yılının her ayı için elinize geçecek net maaşı, kesintileri ve işverene maliyetinizi hesaplayalım. Hesap, ${yil} yılının resmî SGK, gelir vergisi ve damga vergisi parametreleriyle yapılır.</p>
${maasFormu(B, { yon: 'brut', tutar: 50000 })}
${asgariSeridi(B)}
<h2>Sık aranan brüt maaşların net karşılığı</h2>
${brutIzgara(B, POPULER_BRUT)}
<p><a href="${u('/brut-maas-tablosu/')}">Bütün brüt tutarların net karşılığını tabloda görün →</a></p>
<h2>Sık aranan net maaşların brüt karşılığı</h2>
${netIzgara(B, POPULER_NET)}
<p><a href="${u('/net-maas-tablosu/')}">Bütün net tutarların brüt karşılığını tabloda görün →</a></p>
<h2>Brütten nete maaş nasıl hesaplanır?</h2>
${hesapAdimlari(B)}
<h2>${yil} yılı temel bordro rakamları</h2>
${temelRakamlar(B)}
<h2>Net maaş yıl içinde neden değişir?</h2>
<p>Gelir vergisi her ay tek başına değil, yılbaşından o aya kadar biriken toplam matrah üzerinden hesaplanır. Toplam matrah bir dilim sınırını aştığında, aşan kısım bir üst oranla vergilendirilir ve aynı brüt maaşın neti düşer. Asgari ücret istisnası da yıl içinde büyüdüğü için bazı aylarda net maaş yeniden bir miktar yükselir. Hangi maaşın hangi ay üst dilime girdiğini <a href="${u('/gelir-vergisi-dilimleri/')}">gelir vergisi dilimleri</a> sayfasında bulabilirsiniz.</p>
<h2>Diğer hesaplama araçları</h2>
${aracKartlari(B)}
<h2>Sık sorulan sorular</h2>
<details><summary>Brüt maaş ile net maaş arasındaki fark nedir?</summary><p>Brüt maaş, sözleşmede yazan ve kesintiler yapılmadan önceki tutardır. Net maaş ise SGK primi, işsizlik sigortası primi, gelir vergisi ve damga vergisi kesildikten sonra çalışanın eline geçen tutardır.</p></details>
<details><summary>Asgari ücret vergi istisnası herkese uygulanır mı?</summary><p>Evet. Ücreti ne olursa olsun bütün çalışanların maaşının asgari ücrete kadar olan kısmı gelir vergisinden ve damga vergisinden istisnadır. Bu yüzden asgari ücretin neti yıl boyunca değişmez; daha yüksek maaşlarda ise yalnızca asgari ücreti aşan kısım için vergi ödenir.</p></details>
<details><summary>Asgari geçim indirimi (AGİ) hâlâ var mı?</summary><p>Hayır. Asgari geçim indirimi 2022'de kaldırıldı; yerine asgari ücrete kadar olan kazancın vergiden istisna edilmesi uygulaması getirildi. Bu nedenle hesaplamada medeni durum ve çocuk sayısı sorulmaz.</p></details>
<details><summary>Hesaplamaya neler dâhil değildir?</summary><p>Hesap, emekli olmayan ve tam zamanlı çalışan bir kişi içindir. Bireysel emeklilik (BES) kesintisi, engellilik indirimi, sendika aidatı, icra kesintisi, yemek ve yol yardımı gibi kişiye ya da işyerine özel kalemler dâhil değildir.</p></details>`,
  };
}

function nettenBruteSayfasi(B) {
  const { yil, u } = B;
  return {
    yol: '/netten-brute-maas-hesaplama/',
    baslik: `Netten Brüte Maaş Hesaplama ${yil}`,
    aciklama: `Elinize geçmesini istediğiniz net maaşı yazın; ${yil} yılının her ayı için gereken brüt maaşı ve işverene maliyeti hesaplayın.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Netten brüte maaş hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">Elinize geçmesini istediğiniz net maaşı yazın; bu neti her ay alabilmeniz için gereken brüt maaşı ve işverene maliyetini ay ay hesaplayalım.</p>
${maasFormu(B, { yon: 'net', tutar: 50000 })}
<h2>Sık aranan net maaşların brüt karşılığı</h2>
${netIzgara(B, POPULER_NET)}
<p><a href="${u('/net-maas-tablosu/')}">Bütün net tutarların brüt karşılığını tabloda görün →</a></p>
<h2>Netten brüte hesap neden aydan aya değişir?</h2>
<p>Net ücret üzerinden anlaşıldığında işveren, çalışanın eline her ay aynı tutarın geçmesini sağlamak zorundadır. Gelir vergisi yıl içinde üst dilimlere çıktıkça aynı neti ödemek için daha yüksek brüt gerekir; bu yüzden brüt maaş ve işverene maliyet yılın sonuna doğru artar. Ücret brüt olarak belirlenmişse durum tersidir: brüt sabit kalır, net azalır.</p>
<p>Brüt ücretiniz belliyse <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın.</p>`,
  };
}

function isverenMaliyetiSayfasi(B) {
  const { p, yil, u } = B;
  const t = p.sgk.tesvikPuani;
  return {
    yol: '/isveren-maliyeti-hesaplama/',
    baslik: `İşveren Maliyeti Hesaplama ${yil}`,
    aciklama: `Bir çalışanın ${yil} yılında işverene toplam maliyeti: brüt maaş, SGK işveren payı ve işsizlik sigortası işveren payı; teşvikli ve teşviksiz, ay ay.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>İşveren maliyeti hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">Çalışanın brüt ya da net maaşını yazın; işverene toplam maliyetini teşvikli ve teşviksiz olarak ay ay görün.</p>
${maasFormu(B, { yon: 'brut', tutar: 50000, odak: 'maliyet' })}
<h2>İşveren maliyeti nasıl hesaplanır?</h2>
<p>İşverenin bir çalışan için katlandığı toplam maliyet üç kalemden oluşur: brüt maaş, SGK işveren payı (${yuzde(p.sgk.isverenOran)}) ve işsizlik sigortası işveren payı (${yuzde(p.sgk.isverenIssizlikOran)}). Primler, prime esas kazanç tavanı olan ${tl(asgariUcret(p, 1).sgkTavani)} tutarına kadar hesaplanır; tavanın üstündeki kısım için prim ödenmez.</p>
<p>Primlerini düzenli ödeyen ve borcu bulunmayan işverenler SGK işveren payında indirimden yararlanır: ${yil} yılında imalat dışı sektörlerde ${puanYaz(t.genel)} puan, imalat sektöründe ${puanYaz(t.imalat)} puan. Sonuç tablosunda her iki durum ayrı satırda gösterilir.</p>
<p>Asgari ücretli bir çalışanın maliyeti için <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasına bakın.</p>`,
  };
}

function brutSayfasi(B, brut) {
  const { p, yil, u } = B;
  const b = yillikBordro(p, brut);
  const o = ozet(b);
  const ilk = b.aylar[0];
  const au = asgariUcret(p, 1);
  const asgariMi = brut === au.brut;
  const enYuksekAy = b.aylar.find((a) => a.net === o.enYuksekNet).ay;
  const enDusukAy = b.aylar.find((a) => a.net === o.enDusukNet).ay;
  const zamli = yillikBordro(p, brut + 1000);
  const t = p.sgk.tesvikPuani;

  const devam = o.netSabit
    ? `Bu tutarda net maaş ${yil} boyunca her ay aynıdır; yıllık toplam net gelir ${tl(o.yillikNet)} olur.`
    : `Gelir vergisi yıl içinde birikimli (kümülatif) matrah üzerinden hesaplandığı için net maaş her ay aynı kalmaz: yılın en yüksek neti ${AYLAR[enYuksekAy - 1]} ayındaki ${tl(o.enYuksekNet)}, en düşük neti ${AYLAR[enDusukAy - 1]} ayındaki ${tl(o.enDusukNet)} olur. On iki ayın ortalaması ${tl(o.ortalamaNet)}, yıllık toplam net gelir ${tl(o.yillikNet)}'dir.`;

  const dilimCumleleri = o.dilimDegisimleri.map((d) => {
    const i = p.gelirVergisi.findIndex((x) => x.oran === d.oran);
    return `${AY_DE[d.ay - 1]} kümülatif gelir vergisi matrahı ${tam(p.gelirVergisi[i - 1].ust)} TL'yi aşar ve ${yuzde(d.oran)}${likEki(d.oran)} dilime girilir`;
  });
  const yukselenAylar = b.aylar.filter((a, i) => i > 0 && a.net > b.aylar[i - 1].net + 0.005).map((a) => AYLAR[a.ay - 1]);
  const dilimParagrafi = dilimCumleleri.length
    ? `<h2>Vergi dilimi hangi ay değişiyor?</h2><p>${dilimCumleleri.join('. ')}.${
        yukselenAylar.length ? ` Asgari ücret vergi istisnası yıl içinde büyüdüğü için ${yukselenAylar.join(' ve ')} ${yukselenAylar.length > 1 ? 'aylarında' : 'ayında'} net maaş bir önceki aya göre bir miktar yükselir.` : ''
      }</p>`
    : '';

  const tekDilim = ilk.gvMatrah <= p.gelirVergisi[0].ust;
  const tavanNotu = brut > au.sgkTavani ? `<p class="not">SGK ve işsizlik primi, prime esas kazanç tavanı olan ${tl(au.sgkTavani)} üzerinden hesaplanır; tavanı aşan kısımdan prim kesilmez.</p>` : '';
  const tersBaglanti = B.netOzet.has(brut) ? `<p>Tersine hesap: <a href="${u(netYolu(brut))}">elinize ${tam(brut)} TL net geçmesi için gereken brüt maaş →</a></p>` : '';

  return {
    yol: brutYolu(brut),
    baslik: `${tam(brut)} TL Brüt Kaç Net? ${yil} Net Maaş Tablosu`,
    aciklama: `${tam(brut)} TL brüt maaşın ${yil} neti: Ocak ayında ${tl(o.netOcak)}, yıllık ortalama ${tl(o.ortalamaNet)}. 12 aylık net maaş tablosu, kesintiler ve işverene maliyet.`,
    kirinti: [['/brut-maas-tablosu/', 'Brüt–net maaş tablosu']],
    icerik: `<h1>${tam(brut)} TL brüt maaş kaç TL net eder? <span class="yil">${yil}</span></h1>
<p class="yanit"><strong>${tam(brut)} TL brüt maaşın neti, ${yil} yılı Ocak ayında ${tl(o.netOcak)}'dir.</strong> ${devam}</p>
${asgariMi ? `<p>Bu tutar ${yil} yılının brüt asgari ücretidir. Ayrıntılar için <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasına bakın.</p>` : ''}
${ozetKartlari([
      { etiket: 'Ocak neti', deger: tl(o.netOcak), vurgu: true },
      { etiket: 'Yıllık ortalama net', deger: tl(o.ortalamaNet) },
      { etiket: 'Aralık neti', deger: tl(o.netAralik) },
      { etiket: 'İşverene maliyet', deger: tl(ilk.maliyet), not: 'teşviksiz, aylık' },
    ])}
<h2>${tam(brut)} TL brüt maaşın 12 aylık net tablosu (${yil})</h2>
${bordroTablosu(b)}
<p class="not">Renkli net tutarlar, net maaşın bir önceki aya göre düştüğü ayları gösterir. “Dilim” sütunu, o ayın sonunda ulaşılan gelir vergisi dilimidir.</p>
${dilimParagrafi}
<h2>Ocak ayı kesintileri adım adım</h2>
${dokumTablosu([
      ['Brüt maaş', tl(ilk.brut)],
      [`SGK işçi payı (${yuzde(p.sgk.isciOran)})`, `− ${tl(ilk.sgkIsci)}`],
      [`İşsizlik sigortası işçi payı (${yuzde(p.sgk.isciIssizlikOran)})`, `− ${tl(ilk.issizlikIsci)}`],
      ['Gelir vergisi matrahı', tl(ilk.gvMatrah)],
      [`Hesaplanan gelir vergisi${tekDilim ? ` (${yuzde(p.gelirVergisi[0].oran)})` : ''}`, tl(ilk.gvHesaplanan)],
      ['Asgari ücret gelir vergisi istisnası', `− ${tl(ilk.gvIstisna)}`],
      ['Ödenecek gelir vergisi', `− ${tl(ilk.gv)}`],
      [`Hesaplanan damga vergisi (${binde(p.damgaOrani)})`, tl(ilk.dvHesaplanan)],
      ['Asgari ücret damga vergisi istisnası', `− ${tl(ilk.dvIstisna)}`],
      ['Ödenecek damga vergisi', `− ${tl(ilk.dv)}`],
      ['Net maaş', tl(ilk.net), 'toplam'],
    ])}
${tavanNotu}
<p>Yıl genelinde brüt maaşın ${yuzde(o.kesintiOrani)} kadarı (toplam ${tl(b.toplam.kesinti)}) SGK primi ve vergi olarak kesilir. ${tam(brut)} TL brüt, ${yil} yılı brüt asgari ücretinin (${tl(au.brut)}) ${sayi(brut / au.brut)} katıdır.</p>
<h2>${tam(brut)} TL brüt maaşın işverene maliyeti</h2>
${maliyetTablosu(p, ilk)}
<p>Primlerini düzenli ödeyen işverenler SGK işveren payında indirimden yararlanır: imalat dışı sektörlerde ${puanYaz(t.genel)} puan, imalat sektöründe ${puanYaz(t.imalat)} puan. Ayrıntılı hesap için <a href="${u('/isveren-maliyeti-hesaplama/')}">işveren maliyeti hesaplama</a> aracını kullanın.</p>
<h2>1.000 TL zam nete ne kadar yansır?</h2>
<p>Brüt maaş 1.000 TL artıp ${tam(brut + 1000)} TL olursa Ocak neti ${tl(zamli.aylar[0].net - o.netOcak)} artar; on iki ayın ortalamasında net artış ${tl(zamli.toplam.ortalamaNet - o.ortalamaNet)} olur.</p>
<h2>Yakın tutarlar</h2>
${brutIzgara(B, komsular(B.brutlar, brut, 4))}
${tersBaglanti}
<h2>Başka bir tutar hesaplayın</h2>
<form class="hesap" action="${u('/')}" method="get"><label class="alan"><span>Aylık brüt maaş (TL)</span><input name="brut" inputmode="decimal" autocomplete="off" required></label><button type="submit">Hesapla</button></form>
<p class="not">Hesap, emekli olmayan ve tam zamanlı çalışan bir kişi içindir. BES kesintisi, engellilik indirimi, sendika aidatı, yemek ve yol yardımı gibi kişiye ya da işyerine özel kalemler dâhil değildir. Yöntem ve resmî kaynaklar için <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasına bakın.</p>`,
  };
}

function netSayfasi(B, net) {
  const { p, yil, u } = B;
  const nb = B.netOzet.get(net).bordro;
  const brutOcak = nb.aylar[0].brut;
  const sabit = yillikBordro(p, brutOcak);
  const os = ozet(sabit);
  const devam = os.netSabit
    ? `Bu düzeyde brüt maaş sabit kaldığında net de yıl boyunca değişmez.`
    : `Ücretiniz brüt olarak belirlendiyse (her ay ${tl(brutOcak)} brüt), vergi diliminiz yükseldikçe netiniz azalır ve Aralık ayında ${tl(os.netAralik)} olur. Ücretiniz net olarak kararlaştırıldıysa işveren, her ay ${tam(net)} TL ödeyebilmek için brütü artırır: brüt maaş Aralık ayında ${tl(nb.aylar[11].brut)}'ye ulaşır, on iki ayın ortalama brütü ${tl(nb.toplam.ortalamaBrut)} olur.`;
  const tersBaglanti = B.brutOzet.has(net) ? `<p>Tersine hesap: <a href="${u(brutYolu(net))}">${tam(net)} TL brüt maaşın neti →</a></p>` : '';

  return {
    yol: netYolu(net),
    baslik: `${tam(net)} TL Net Maaş Kaç Brüt? ${yil} Brüt Maaş Hesabı`,
    aciklama: `${tam(net)} TL net maaş için ${yil} Ocak ayında ${tl(brutOcak)} brüt gerekir. Aydan aya gereken brüt maaş, kesintiler ve işverene maliyet tablosu.`,
    kirinti: [['/net-maas-tablosu/', 'Net–brüt maaş tablosu']],
    icerik: `<h1>${tam(net)} TL net maaş kaç TL brüt eder? <span class="yil">${yil}</span></h1>
<p class="yanit"><strong>${yil} yılı Ocak ayında elinize ${tam(net)} TL net geçmesi için brüt maaşınızın ${tl(brutOcak)} olması gerekir.</strong> ${devam}</p>
${ozetKartlari([
      { etiket: 'Ocak brütü', deger: tl(brutOcak), vurgu: true },
      { etiket: 'Aralık brütü', deger: tl(nb.aylar[11].brut), not: 'net sabit kalırsa' },
      { etiket: 'Yıllık ortalama brüt', deger: tl(nb.toplam.ortalamaBrut) },
      { etiket: 'Ortalama işveren maliyeti', deger: tl(nb.toplam.ortalamaMaliyet), not: 'teşviksiz, aylık' },
    ])}
<h2>Her ay ${tam(net)} TL net için gereken brüt maaş (${yil})</h2>
${bordroTablosu(nb, { maliyetGoster: true })}
<p class="not">Net ücret üzerinden anlaşıldığında brüt maaş ve işverene maliyet, vergi dilimi yükseldikçe artar.</p>
<h2>Brüt ${tl(brutOcak)} olarak sabit kalırsa net maaş</h2>
${bordroTablosu(sabit)}
<p class="not">Renkli net tutarlar, net maaşın bir önceki aya göre düştüğü ayları gösterir.</p>
<h2>İşverene maliyeti (Ocak)</h2>
${maliyetTablosu(p, nb.aylar[0])}
<h2>Yakın tutarlar</h2>
${netIzgara(B, komsular(B.netler, net, 4))}
${tersBaglanti}
<h2>Başka bir tutar hesaplayın</h2>
<form class="hesap" action="${u('/netten-brute-maas-hesaplama/')}" method="get"><label class="alan"><span>Aylık net maaş (TL)</span><input name="net" inputmode="decimal" autocomplete="off" required></label><button type="submit">Hesapla</button></form>
<p class="not">Hesap, emekli olmayan ve tam zamanlı çalışan bir kişi içindir. BES kesintisi, engellilik indirimi, yemek ve yol yardımı gibi kişiye ya da işyerine özel kalemler dâhil değildir. Yöntem ve resmî kaynaklar için <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasına bakın.</p>`,
  };
}

function brutTablosuSayfasi(B) {
  const { yil, u } = B;
  const satirlar = B.brutlar
    .map((x) => {
      const o = B.brutOzet.get(x);
      return `<tr><th scope="row"><a href="${u(brutYolu(x))}">${tam(x)} TL</a></th><td class="net">${sayi(o.netOcak)}</td><td>${sayi(o.ortalamaNet)}</td><td>${sayi(o.netAralik)}</td><td>${sayi(o.maliyet)}</td></tr>`;
    })
    .join('');
  return {
    yol: '/brut-maas-tablosu/',
    baslik: `Brüt–Net Maaş Tablosu ${yil}`,
    aciklama: `${yil} yılı brüt–net maaş tablosu: ${tam(B.brutlar[0])} TL'den ${tam(B.brutlar.at(-1))} TL'ye ${B.brutlar.length} brüt tutarın Ocak neti, yıllık ortalama neti, Aralık neti ve işverene maliyeti.`,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Brüt–net maaş tablosu <span class="yil">${yil}</span></h1>
<p class="giris">${B.brutlar.length} farklı brüt maaşın ${yil} yılındaki net karşılığı. Bir tutara tıklayarak 12 aylık ayrıntılı tabloyu ve kesinti dökümünü açabilirsiniz.</p>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Brüt maaş</th><th scope="col">Ocak neti</th><th scope="col">Ortalama net</th><th scope="col">Aralık neti</th><th scope="col">İşverene maliyet</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">Tutarlar TL'dir. İşverene maliyet, teşviksiz aylık tutardır. Tabloda olmayan bir tutar için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın.</p>`,
  };
}

function netTablosuSayfasi(B) {
  const { yil, u } = B;
  const satirlar = B.netler
    .map((x) => {
      const o = B.netOzet.get(x);
      return `<tr><th scope="row"><a href="${u(netYolu(x))}">${tam(x)} TL</a></th><td class="net">${sayi(o.brutOcak)}</td><td>${sayi(o.ortalamaBrut)}</td><td>${sayi(o.brutAralik)}</td><td>${sayi(o.ortalamaMaliyet)}</td></tr>`;
    })
    .join('');
  return {
    yol: '/net-maas-tablosu/',
    baslik: `Net–Brüt Maaş Tablosu ${yil}`,
    aciklama: `${yil} yılı net–brüt maaş tablosu: ${tam(B.netler[0])} TL'den ${tam(B.netler.at(-1))} TL'ye ${B.netler.length} net tutar için gereken Ocak brütü, ortalama brüt ve işverene maliyet.`,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Net–brüt maaş tablosu <span class="yil">${yil}</span></h1>
<p class="giris">${B.netler.length} farklı net maaş için ${yil} yılında gereken brüt maaş. Bir tutara tıklayarak aydan aya ayrıntılı tabloyu açabilirsiniz.</p>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Net maaş</th><th scope="col">Ocak brütü</th><th scope="col">Ortalama brüt</th><th scope="col">Aralık brütü</th><th scope="col">Ortalama maliyet</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">Tutarlar TL'dir. Ortalama ve Aralık brütü, netin yıl boyunca sabit kaldığı (net ücret anlaşması) varsayımıyla hesaplanmıştır. Tabloda olmayan bir tutar için <a href="${u('/netten-brute-maas-hesaplama/')}">netten brüte maaş hesaplama</a> aracını kullanın.</p>`,
  };
}

/** Bütün tutarların özetini bir kez hesaplar; sayfalar ve tablolar bu önbelleği kullanır. */
export function ozetleriHazirla(B) {
  B.brutOzet = new Map();
  for (const x of B.brutlar) {
    const b = yillikBordro(B.p, x);
    const o = ozet(b);
    B.brutOzet.set(x, { netOcak: o.netOcak, ortalamaNet: o.ortalamaNet, netAralik: o.netAralik, maliyet: b.aylar[0].maliyet });
  }
  B.netOzet = new Map();
  for (const x of B.netler) {
    const b = nettenBrute(B.p, x);
    B.netOzet.set(x, { bordro: b, brutOcak: b.aylar[0].brut, brutAralik: b.aylar[11].brut, ortalamaBrut: b.toplam.ortalamaBrut, ortalamaMaliyet: b.toplam.ortalamaMaliyet });
  }
}

export function uret(B) {
  return [
    anaSayfa(B),
    nettenBruteSayfasi(B),
    isverenMaliyetiSayfasi(B),
    brutTablosuSayfasi(B),
    netTablosuSayfasi(B),
    ...B.brutlar.map((x) => brutSayfasi(B, x)),
    ...B.netler.map((x) => netSayfasi(B, x)),
  ];
}
