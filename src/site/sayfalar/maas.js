// Maaş sayfaları: ana sayfa, netten brüte, işveren maliyeti, tutar başına sayfalar ve tablolar.
import { yillikBordro, nettenBrute, ozet, asgariUcret, AYLAR } from '../../ortak/bordro.js';
import { tl, tam, sayi, yuzde, binde, AY_DE } from '../../ortak/bicim.js';
import { bordroTablosu, ozetKartlari, maliyetTablosu, dokumTablosu, maasSonucu } from '../../ortak/gorunum.js';
import { kidemTazminati, ihbarTazminati, issizlikOdenegi, fazlaMesai } from '../../ortak/tazminat.js';
import { brutZamNetEtkisi } from '../../ortak/zam.js';
import { brutYolu, netYolu, komsular, POPULER_BRUT, POPULER_NET } from '../tutarlar.js';
import { aciklananAsgari } from './asgari.js';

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
    .filter((x) => B.brutSayfaVar.has(x))
    .map((x) => `<li><a href="${B.u(brutYolu(x))}">${tam(x)} TL brüt<small>net ${tl(B.brutOzet.get(x).netOcak)}</small></a></li>`)
    .join('')}</ul>`;
}

function netIzgara(B, tutarlar) {
  return `<ul class="izgara">${tutarlar
    .filter((x) => B.netSayfaVar.has(x))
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
<h2>Rehber: hesabın arkasındaki kurallar</h2>
<ul class="izgara genis">
<li><a href="${u('/rehber/bordro-nasil-okunur/')}">Bordro nasıl okunur?<small>Bordrodaki her satır, örnek bir bordro üzerinde</small></a></li>
<li><a href="${u('/rehber/net-maas-neden-duser/')}">Net maaş yıl içinde neden düşer?<small>Kümülatif matrah ve vergi dilimleri</small></a></li>
<li><a href="${u('/rehber/brut-mu-net-mi/')}">Brüt mü, net mi?<small>İki sözleşme türünün yıl sonundaki farkı</small></a></li>
</ul>
<p><a href="${u('/rehber/')}">Bütün rehber yazıları →</a></p>
<h2>Sık sorulan sorular</h2>
<details><summary>Brüt maaş ile net maaş arasındaki fark nedir?</summary><p>Brüt maaş, sözleşmede yazan ve kesintiler yapılmadan önceki tutardır. Net maaş ise SGK primi, işsizlik sigortası primi, gelir vergisi ve damga vergisi kesildikten sonra çalışanın eline geçen tutardır.</p></details>
<details><summary>Asgari ücret vergi istisnası herkese uygulanır mı?</summary><p>Evet. Ücreti ne olursa olsun bütün çalışanların maaşının asgari ücrete kadar olan kısmı gelir vergisinden ve damga vergisinden istisnadır. Bu yüzden asgari ücretin neti yıl boyunca değişmez; daha yüksek maaşlarda ise yalnızca asgari ücreti aşan kısım için vergi ödenir.</p></details>
<details><summary>Asgari geçim indirimi (AGİ) hâlâ var mı?</summary><p>Hayır. Asgari geçim indirimi 2022'de kaldırıldı; yerine asgari ücrete kadar olan kazancın vergiden istisna edilmesi uygulaması getirildi. Bu nedenle hesaplamada medeni durum ve çocuk sayısı sorulmaz.</p></details>
<details><summary>Hesaplamaya neler dâhil değildir?</summary><p>Hesap, emekli olmayan ve tam zamanlı çalışan bir kişi içindir. Bireysel emeklilik (BES) kesintisi, engellilik indirimi, sendika aidatı, icra kesintisi, yemek ve yol yardımı gibi kişiye ya da işyerine özel kalemler dâhil değildir.</p></details>`,
  };
}

/** Net anlaşmada brütün yıl içindeki seyri (cümle). */
function netOrnegi(B, net) {
  const nb = nettenBrute(B.p, net);
  const ilk = nb.aylar[0];
  const son = nb.aylar[11];
  const artisAyi = nb.aylar.find((a, i) => i > 0 && a.brut > nb.aylar[i - 1].brut + 0.005);
  return `Çalışanın eline her ay ${tam(net)} TL geçmesi için Ocak ayında ${tl(ilk.brut)} brüt gerekir; işverene maliyeti ${tl(ilk.maliyet)} olur.${
    artisAyi
      ? ` Gereken brüt ${AYLAR[artisAyi.ay - 1]} ayından itibaren artmaya başlar ve Aralık ayında ${tl(son.brut)} tutarına ulaşır; o ay işverene maliyet ${tl(son.maliyet)} olur. On iki ayın ortalamasında brüt ${tl(nb.toplam.ortalamaBrut)}, işverene maliyet ${tl(nb.toplam.ortalamaMaliyet)} eder.`
      : ` Bu düzeyde brüt yıl boyunca değişmez.`
  }`;
}

/** Üç örnek ücret için Ocak ayı işveren maliyeti tablosu. */
function maliyetOrnekleri(B) {
  const { p } = B;
  const au = asgariUcret(p, 1);
  const satirlar = [au.brut, 50000, 100000]
    .map((brut) => {
      const a = yillikBordro(p, brut).aylar[0];
      return `<tr><th scope="row">${tam(brut)} TL${brut === au.brut ? ' (asgari ücret)' : ''}</th><td>${sayi(a.net)}</td><td>${sayi(a.isverenSgk + a.isverenIssizlik)}</td><td class="net">${sayi(a.maliyet)}</td><td>${sayi(a.maliyet - a.net)}</td></tr>`;
    })
    .join('');
  return `<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Brüt maaş</th><th scope="col">Net maaş</th><th scope="col">İşveren primleri</th><th scope="col">Toplam maliyet</th><th scope="col">Maliyet − net</th></tr></thead><tbody>${satirlar}</tbody></table></div>`;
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
<h2>Örnek: her ay 50.000 TL net</h2>
<p>${netOrnegi(B, 50000)}</p>
<h2>Net ücret üzerinden anlaşırken nelere dikkat edilmeli?</h2>
<ul>
<li><strong>Sözleşmede “net” ifadesi açıkça yazmalı.</strong> Görüşmede konuşulan net rakam sözleşmeye brüt karşılığıyla yazılırsa, yıl içinde vergi dilimi yükseldikçe elinize geçen tutar azalır.</li>
<li><strong>Bordrodaki brüt tutar gerçek ücretinizi yansıtmalı.</strong> Kıdem ve ihbar tazminatı, işsizlik maaşı ve emeklilik için bildirilen kazanç brüt ücret üzerinden hesaplanır.</li>
<li><strong>Zam oranının hangi tutara uygulanacağı belli olmalı.</strong> Net ücrete yapılan zam ile brüt ücrete yapılan zam aynı sonucu vermez.</li>
</ul>
<p>İki sözleşme türünün yıl sonundaki farkını <a href="${u('/rehber/brut-mu-net-mi/')}">brüt mü, net mi?</a> rehberinde rakamlarla karşılaştırdık.</p>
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
<h2>Örnek maliyetler</h2>
${maliyetOrnekleri(B)}
<p class="not">Tutarlar TL'dir ve Ocak ayı içindir. “Net maaş” çalışanın eline geçen, “toplam maliyet” işverenin ödediği tutardır; aradaki fark prim ve vergilerdir.</p>
<h2>Maliyet yıl içinde değişir mi?</h2>
<p>Ücret brüt olarak belirlenmişse işverenin maliyeti yıl boyunca sabittir; değişen yalnızca çalışanın netidir. Ücret net olarak kararlaştırılmışsa durum tersidir: vergi dilimi yükseldikçe aynı neti ödeyebilmek için brüt ücret artar ve işverenin maliyeti yılın sonuna doğru yükselir. Net anlaşmalı bir çalışanın aydan aya maliyetini görmek için yukarıdaki araçta “netten brüte” seçeneğini kullanın.</p>
<h2>Maliyete dâhil olmayan kalemler</h2>
<p>Buradaki hesap yalnızca ücret ve kanuni işveren primlerini içerir. Yemek ve yol yardımı, özel sağlık sigortası, prim ve ikramiye, kıdem tazminatı karşılığı, yıllık izin ve işyerine özel diğer giderler dâhil değildir. Kanundaki işveren payı indirimi dışındaki teşvikler de hesaba katılmaz.</p>
<p>Asgari ücretli bir çalışanın maliyeti için <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasına bakın.</p>`,
  };
}

/** Verilen brüt ücretle doğan diğer haklar: fazla mesai, kıdem, ihbar, işsizlik ödeneği. */
function haklarBolumu(B, brut, baslikOnEki) {
  const { p, yil, u } = B;
  const mesai = fazlaMesai({ brut, saat: 1, carpan: 1.5 });
  // Yıl sonunda (Aralık) işten ayrılan, tam 5 yıl çalışmış bir kişi için örnek.
  const sure = { yil: 5, ay: 0, gun: 0, cikisAy: 12, cikisYil: yil };
  const kidem = kidemTazminati(p, { brut, sure });
  const ihbar = ihbarTazminati(p, { brut, sure, gvOrani: p.gelirVergisi[0].oran });
  const issizlik = issizlikOdenegi(p, { ortalamaBrut: brut, primGun: 600 });
  return `<h2>${baslikOnEki} diğer haklar</h2>
${dokumTablosu([
    [`<a href="${u('/fazla-mesai-ucreti-hesaplama/')}">Fazla mesai</a>: bir saatin brüt ücreti (%50 zamlı)`, tl(mesai.zamliSaatlik)],
    [`<a href="${u('/kidem-tazminati-hesaplama/')}">Kıdem tazminatı</a>: her tam yıl için (brüt)`, tl(kidem.esas)],
    ['Kıdem tazminatı: 5 yıl çalışma için (net)', tl(kidem.net)],
    [`<a href="${u('/ihbar-tazminati-hesaplama/')}">İhbar tazminatı</a>: 8 haftalık (brüt)`, tl(ihbar.brutTazminat)],
    [`<a href="${u('/issizlik-maasi-hesaplama/')}">İşsizlik maaşı</a>: aylık (net)`, tl(issizlik.net)],
  ])}
<p class="not">${
    kidem.tavanUygulandi
      ? `Bu ücret, ${yil} yılı sonunda geçerli kıdem tazminatı tavanının (${tl(kidem.tavan)}) üstündedir; kıdem tazminatı tavan tutarı üzerinden hesaplanır.`
      : `Bu ücret, ${yil} yılı sonunda geçerli kıdem tazminatı tavanının (${tl(kidem.tavan)}) altında olduğu için kıdem tazminatı ücretin tamamı üzerinden hesaplanır.`
  } ${
    issizlik.tavanUygulandi
      ? `İşsizlik maaşı, brüt asgari ücretin ${yuzde(p.issizlikOdenegi.tavanOrani)}'i olan üst sınıra takılır.`
      : `İşsizlik maaşı, son dört ayın brüt ortalamasının ${yuzde(p.issizlikOdenegi.oran)}'ı üzerinden hesaplanır ve üst sınıra takılmaz.`
  } Tutarlar, ücretin giydirilmiş brüt ücrete eşit olduğu ve çıkışın Aralık ayında olduğu varsayımıyla verilmiştir; kendi tarihleriniz için ilgili aracı kullanın.</p>`;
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
  const tersBaglanti = B.netSayfaVar.has(brut) ? `<p>Tersine hesap: <a href="${u(netYolu(brut))}">elinize ${tam(brut)} TL net geçmesi için gereken brüt maaş →</a></p>` : '';
  const zamSatirlari = [10, 20, 30, 40, 50]
    .map((n) => {
      const e = brutZamNetEtkisi(p, brut, n);
      return `<tr><th scope="row">%${n}</th><td>${sayi(e.yeniBrut)}</td><td class="net">${sayi(e.netSonra)}</td><td>${sayi(e.ortNetSonra)}</td><td>${sayi(e.ortNetSonra - e.ortNetOnce)}</td></tr>`;
    })
    .join('');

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
<h2>${tam(brut)} TL brüt maaşın yıllık dökümü</h2>
${dokumTablosu([
      ['Yıllık brüt ücret (12 ay)', tl(b.toplam.brut)],
      ['SGK işçi payı', `− ${tl(b.toplam.sgkIsci)}`],
      ['İşsizlik sigortası işçi payı', `− ${tl(b.toplam.issizlikIsci)}`],
      ['Gelir vergisi', `− ${tl(b.toplam.gv)}`],
      ['Damga vergisi', `− ${tl(b.toplam.dv)}`],
      ['Yıllık net gelir', tl(b.toplam.net), 'toplam'],
      ['İşverene yıllık maliyet (teşviksiz)', tl(b.toplam.maliyet)],
    ])}
<p>İşveren bu çalışan için yılda ${tl(b.toplam.maliyet)} öder; bunun ${tl(b.toplam.net)} kadarı çalışanın eline geçer. Aradaki ${tl(b.toplam.maliyet - b.toplam.net)} tutarındaki fark, işçi ve işveren primleri ile vergilerden oluşur ve toplam maliyetin ${yuzde(Math.round((1 - b.toplam.net / b.toplam.maliyet) * 1000) / 1000)} kadarıdır.</p>
<h2>Günlük ve saatlik karşılığı</h2>
${dokumTablosu([
      ['Günlük brüt (aylık ÷ 30)', tl(brut / 30)],
      ['Saatlik brüt (aylık ÷ 225)', tl(brut / 225)],
      ['Günlük net — Ocak (aylık ÷ 30)', tl(o.netOcak / 30)],
      ['Saatlik net — Ocak (aylık ÷ 225)', tl(o.netOcak / 225)],
    ])}
<h2>1.000 TL zam nete ne kadar yansır?</h2>
<p>Brüt maaş 1.000 TL artıp ${tam(brut + 1000)} TL olursa Ocak neti ${tl(zamli.aylar[0].net - o.netOcak)} artar; on iki ayın ortalamasında net artış ${tl(zamli.toplam.ortalamaNet - o.ortalamaNet)} olur.</p>
<h2>${tam(brut)} TL brüt maaşa zam gelirse</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Zam oranı</th><th scope="col">Yeni brüt</th><th scope="col">Ocak neti</th><th scope="col">Yıllık ortalama net</th><th scope="col">Ortalama net artışı</th></tr></thead><tbody>${zamSatirlari}</tbody></table></div>
<p class="not">Tutarlar TL'dir ve ${yil} yılı parametreleriyle hesaplanmıştır. Brüt maaş arttıkça üst vergi dilimine daha erken girildiği için net artış oranı brüt zam oranının altında kalabilir. Başka bir oran için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracını kullanın.</p>
${haklarBolumu(B, brut, `${tam(brut)} TL brüt maaşla`)}
<h2>Diğer sık aranan brüt maaşlar</h2>
${brutIzgara(B, komsular(B.brutSayfa, brut, 4))}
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
  const tersBaglanti = B.brutSayfaVar.has(net) ? `<p>Tersine hesap: <a href="${u(brutYolu(net))}">${tam(net)} TL brüt maaşın neti →</a></p>` : '';
  const ekYuk = nb.toplam.maliyet - sabit.toplam.maliyet;
  const netFarki = net * 12 - sabit.toplam.net;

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
<h2>Net anlaşma ile brüt anlaşma arasındaki yıllık fark</h2>
${dokumTablosu([
      [`Net anlaşma: yıllık net gelir (12 × ${tam(net)} TL)`, tl(net * 12)],
      [`Brüt anlaşma (${tl(brutOcak)} sabit): yıllık net gelir`, tl(sabit.toplam.net)],
      ['Çalışanın yıllık net farkı', tl(netFarki), 'toplam'],
      ['Net anlaşma: işverene yıllık maliyet (teşviksiz)', tl(nb.toplam.maliyet)],
      ['Brüt anlaşma: işverene yıllık maliyet (teşviksiz)', tl(sabit.toplam.maliyet)],
      ['İşverenin yıllık ek yükü', tl(ekYuk), 'toplam'],
    ])}
<p>${
      netFarki < 0.005
        ? `Bu düzeyde iki anlaşma türü arasında fark oluşmaz: vergi dilimi yıl içinde değişmediği için brüt de net de sabit kalır.`
        : `Aynı Ocak maaşıyla başlayan iki sözleşme yıl sonunda ayrışır: ücret net olarak kararlaştırılmışsa çalışan yılda ${tl(netFarki)} daha fazla alır, işveren ise ${tl(ekYuk)} daha fazla öder. İş teklifini değerlendirirken ücretin brüt mü net mi yazıldığına bu yüzden dikkat edin; ayrıntısı <a href="${u('/rehber/brut-mu-net-mi/')}">brüt mü, net mi?</a> rehberindedir.`
    }</p>
${haklarBolumu(B, brutOcak, `${tam(net)} TL net maaşın Ocak brütüyle (${tl(brutOcak)})`)}
<h2>Diğer sık aranan net maaşlar</h2>
${netIzgara(B, komsular(B.netSayfa, net, 4))}
${tersBaglanti}
<h2>Başka bir tutar hesaplayın</h2>
<form class="hesap" action="${u('/netten-brute-maas-hesaplama/')}" method="get"><label class="alan"><span>Aylık net maaş (TL)</span><input name="net" inputmode="decimal" autocomplete="off" required></label><button type="submit">Hesapla</button></form>
<p class="not">Hesap, emekli olmayan ve tam zamanlı çalışan bir kişi içindir. BES kesintisi, engellilik indirimi, yemek ve yol yardımı gibi kişiye ya da işyerine özel kalemler dâhil değildir. Yöntem ve resmî kaynaklar için <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasına bakın.</p>`,
  };
}

function brutTablosuSayfasi(B) {
  const { yil, u } = B;
  const ornekBrut = B.brutlar.includes(100000) ? 100000 : B.brutlar[Math.floor(B.brutlar.length / 2)];
  const ornek = B.brutOzet.get(ornekBrut);
  const satirlar = B.brutlar
    .map((x) => {
      const o = B.brutOzet.get(x);
      const ad = B.brutSayfaVar.has(x) ? `<a href="${u(brutYolu(x))}">${tam(x)} TL</a>` : `${tam(x)} TL`;
      return `<tr><th scope="row">${ad}</th><td class="net">${sayi(o.netOcak)}</td><td>${sayi(o.ortalamaNet)}</td><td>${sayi(o.netAralik)}</td><td>${sayi(o.maliyet)}</td></tr>`;
    })
    .join('');
  return {
    yol: '/brut-maas-tablosu/',
    baslik: `Brüt–Net Maaş Tablosu ${yil}`,
    aciklama: `${yil} yılı brüt–net maaş tablosu: ${tam(B.brutlar[0])} TL'den ${tam(B.brutlar.at(-1))} TL'ye ${B.brutlar.length} brüt tutarın Ocak neti, yıllık ortalama neti, Aralık neti ve işverene maliyeti.`,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Brüt–net maaş tablosu <span class="yil">${yil}</span></h1>
<p class="giris">${B.brutlar.length} farklı brüt maaşın ${yil} yılındaki net karşılığı tek tabloda. Bağlantılı tutarların 12 aylık ayrıntılı sayfası vardır; diğer tutarlar için <a href="${u('/')}">hesaplayıcıya</a> tutarı yazmanız yeterlidir.</p>
<h2>Tablo nasıl okunur?</h2>
<p>Aynı brüt maaşın neti yıl boyunca sabit kalmaz, çünkü gelir vergisi yılbaşından beri biriken matrah üzerinden hesaplanır. Bu yüzden tabloda tek bir net yerine üç rakam vardır:</p>
<ul>
<li><strong>Ocak neti:</strong> yılın ilk ayında ele geçen tutar. Maaşın yıl içindeki en yüksek neti çoğunlukla budur.</li>
<li><strong>Ortalama net:</strong> on iki ayın net toplamının on ikiye bölümü. Yıllık bütçe yaparken ya da iki iş teklifini karşılaştırırken bakılması gereken rakam budur.</li>
<li><strong>Aralık neti:</strong> yılın son ayında ele geçen tutar. Üst vergi dilimine giren maaşlarda Ocak netinden belirgin biçimde düşüktür.</li>
</ul>
<p>Örneğin ${tam(ornekBrut)} TL brüt maaşın neti Ocak ayında ${tl(ornek.netOcak)}, Aralık ayında ${tl(ornek.netAralik)} olur; yıl ortalaması ${tl(ornek.ortalamaNet)}'dir. Son sütundaki <strong>işverene maliyet</strong>, brüt maaşa SGK ve işsizlik sigortası işveren paylarının eklenmesiyle bulunan aylık tutardır (bu maaş için ${tl(ornek.maliyet)}).</p>
<h2>${yil} brüt–net maaş tablosu</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Brüt maaş</th><th scope="col">Ocak neti</th><th scope="col">Ortalama net</th><th scope="col">Aralık neti</th><th scope="col">İşverene maliyet</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">Tutarlar TL'dir. İşverene maliyet, teşviksiz aylık tutardır. Tabloda olmayan bir tutar için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın.</p>
<h2>Net maaş neden brütle aynı oranda artmaz?</h2>
<p>Tabloda aşağı indikçe brüt maaş ile net maaş arasındaki fark büyür. Bunun iki nedeni vardır. Birincisi, yüksek maaşlar üst gelir vergisi dilimlerine yılın daha erken aylarında girer. İkincisi, asgari ücrete kadar olan kazancın vergiden istisna olması herkes için aynı tutarda bir indirimdir; maaş yükseldikçe bu indirimin toplam içindeki payı küçülür. Öte yandan SGK primi yalnızca prime esas kazanç tavanına (${tl(asgariUcret(B.p, 1).sgkTavani)}) kadar kesilir; tavanın üstündeki maaşlarda prim sabit kalır.</p>
<p>Dilimlerin nasıl işlediğini <a href="${u('/rehber/net-maas-neden-duser/')}">net maaş yıl içinde neden düşer?</a> rehberinde, hesabın yöntemini ve resmî kaynakları <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasında bulabilirsiniz.</p>`,
  };
}

function netTablosuSayfasi(B) {
  const { yil, u } = B;
  const ornekNet = B.netler.includes(60000) ? 60000 : B.netler[Math.floor(B.netler.length / 2)];
  const ornek = B.netOzet.get(ornekNet);
  const satirlar = B.netler
    .map((x) => {
      const o = B.netOzet.get(x);
      const ad = B.netSayfaVar.has(x) ? `<a href="${u(netYolu(x))}">${tam(x)} TL</a>` : `${tam(x)} TL`;
      return `<tr><th scope="row">${ad}</th><td class="net">${sayi(o.brutOcak)}</td><td>${sayi(o.ortalamaBrut)}</td><td>${sayi(o.brutAralik)}</td><td>${sayi(o.ortalamaMaliyet)}</td></tr>`;
    })
    .join('');
  return {
    yol: '/net-maas-tablosu/',
    baslik: `Net–Brüt Maaş Tablosu ${yil}`,
    aciklama: `${yil} yılı net–brüt maaş tablosu: ${tam(B.netler[0])} TL'den ${tam(B.netler.at(-1))} TL'ye ${B.netler.length} net tutar için gereken Ocak brütü, ortalama brüt ve işverene maliyet.`,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Net–brüt maaş tablosu <span class="yil">${yil}</span></h1>
<p class="giris">${B.netler.length} farklı net maaş için ${yil} yılında gereken brüt maaş tek tabloda. Bağlantılı tutarların aydan aya ayrıntılı sayfası vardır; diğer tutarlar için <a href="${u('/netten-brute-maas-hesaplama/')}">hesaplayıcıya</a> tutarı yazmanız yeterlidir.</p>
<h2>Tablo nasıl okunur?</h2>
<p>Bu tablo, ücretin <strong>net</strong> olarak kararlaştırıldığı sözleşmeler içindir: çalışanın eline her ay aynı tutar geçer, bunun için gereken brüt maaşı işveren ayarlar. Gelir vergisi yıl içinde üst dilimlere çıktıkça aynı neti ödemek için daha yüksek brüt gerekir. Tablodaki üç brüt rakamı bunu gösterir:</p>
<ul>
<li><strong>Ocak brütü:</strong> yılın ilk ayında bu neti vermek için gereken brüt maaş.</li>
<li><strong>Ortalama brüt:</strong> on iki ayın brüt toplamının on ikiye bölümü.</li>
<li><strong>Aralık brütü:</strong> yılın son ayında aynı neti vermek için gereken brüt maaş.</li>
</ul>
<p>Örneğin her ay ${tam(ornekNet)} TL net ödemek için Ocak ayında ${tl(ornek.brutOcak)}, Aralık ayında ${tl(ornek.brutAralik)} brüt gerekir. Son sütun, işverenin bu çalışan için yıl boyunca ödediği aylık ortalama toplam maliyettir (${tl(ornek.ortalamaMaliyet)}).</p>
<h2>${yil} net–brüt maaş tablosu</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Net maaş</th><th scope="col">Ocak brütü</th><th scope="col">Ortalama brüt</th><th scope="col">Aralık brütü</th><th scope="col">Ortalama maliyet</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">Tutarlar TL'dir. Ortalama ve Aralık brütü, netin yıl boyunca sabit kaldığı (net ücret anlaşması) varsayımıyla hesaplanmıştır. Tabloda olmayan bir tutar için <a href="${u('/netten-brute-maas-hesaplama/')}">netten brüte maaş hesaplama</a> aracını kullanın.</p>
<h2>Sözleşmeniz brüt ücret üzerindense</h2>
<p>Ücretiniz brüt olarak yazılmışsa bu tablo size göre değildir: brütünüz sabit kalır, netiniz yıl içinde azalır. O durumda <a href="${u('/brut-maas-tablosu/')}">brüt–net maaş tablosuna</a> bakın. İki sözleşme türünün farkını ve iş teklifinde nelere dikkat edileceğini <a href="${u('/rehber/brut-mu-net-mi/')}">brüt mü, net mi?</a> rehberinde anlattık.</p>`,
  };
}

/** Bütün tutarların özetini bir kez hesaplar; sayfalar ve tablolar bu önbelleği kullanır. */
export function ozetleriHazirla(B) {
  B.brutSayfaVar = new Set(B.brutSayfa);
  B.netSayfaVar = new Set(B.netSayfa);
  for (const x of B.brutSayfa) if (!B.brutlar.includes(x)) throw new Error(`Brüt sayfa tutarı tabloda yok: ${x}`);
  for (const x of B.netSayfa) if (!B.netler.includes(x)) throw new Error(`Net sayfa tutarı tabloda yok: ${x}`);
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
    ...B.brutSayfa.map((x) => brutSayfasi(B, x)),
    ...B.netSayfa.map((x) => netSayfasi(B, x)),
  ];
}
