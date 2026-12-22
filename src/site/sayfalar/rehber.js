// Rehber yazıları: hesaplayıcıların arkasındaki kuralları örneklerle anlatan özgün içerik.
// Yazılardaki bütün rakamlar derleme sırasında hesap motorundan üretilir; parametreler değiştiğinde
// örnekler de kendiliğinden güncellenir. Metinde elle yazılmış tutar bulunmaz.
import { yillikBordro, nettenBrute, ozet, asgariUcret, ayHesapla, yuvarla, AYLAR } from '../../ortak/bordro.js';
import { sureHesapla, kidemTazminati, ihbarTazminati, issizlikOdenegi } from '../../ortak/tazminat.js';
import { brutZamNetEtkisi, zamUygula, reelZam } from '../../ortak/zam.js';
import { tl, tam, sayi, yuzde, binde, AY_DE, tarihYaz } from '../../ortak/bicim.js';
import { dokumTablosu, bordroTablosu, maliyetTablosu } from '../../ortak/gorunum.js';
import { brutYolu } from '../tutarlar.js';
import { aciklananAsgari } from './asgari.js';

const KOK = '/rehber/';
const KIRINTI = [[KOK, 'Rehber']];

/** Yazının altındaki kimlik satırı: kim hazırladı, hangi veriyle, ne zaman. */
function kunye(B) {
  const { S, u } = B;
  return `<p class="not kunye">Hazırlayan: ${S.siteAdi}. Rakamlar ${B.yil} yılı resmî parametreleriyle hesaplanmıştır (veri sürümü: ${tarihYaz(S.P.surum)}). Hesap yöntemi ve resmî kaynakların listesi <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasındadır. Bu yazı genel bilgilendirme amaçlıdır; kişisel durumunuz için mali müşavire ya da hukukçuya danışın.</p>`;
}

/** Dilim tarifesini cümle olarak yazar. */
function tarifeTablosu(p) {
  const d = p.gelirVergisi;
  let alt = 0;
  const satirlar = d
    .map((x) => {
      const aralik = x.ust === null ? `${tam(alt)} TL'den fazlası` : `${tam(alt)} – ${tam(x.ust)} TL`;
      alt = x.ust ?? alt;
      return `<tr><th scope="row">${aralik}</th><td>${yuzde(x.oran)}</td></tr>`;
    })
    .join('');
  return `<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Yılbaşından beri biriken matrah</th><th scope="col">Vergi oranı</th></tr></thead><tbody>${satirlar}</tbody></table></div>`;
}

const YAZILAR = [
  {
    yol: `${KOK}bordro-nasil-okunur/`,
    ad: 'Bordro nasıl okunur?',
    ozet: 'Maaş bordrosundaki her satırın ne anlama geldiği, örnek bir bordro üzerinde.',
    uret: bordroYazisi,
  },
  {
    yol: `${KOK}net-maas-neden-duser/`,
    ad: 'Net maaş yıl içinde neden düşer?',
    ozet: 'Kümülatif vergi matrahı, vergi dilimleri ve maaşın hangi ay düştüğü.',
    uret: dilimYazisi,
  },
  {
    yol: `${KOK}brut-mu-net-mi/`,
    ad: 'Brüt mü, net mi?',
    ozet: 'İş teklifinde ücretin brüt ya da net yazılması yıl sonunda neyi değiştirir?',
    uret: brutNetYazisi,
  },
  {
    yol: `${KOK}isten-ayrilirken-haklar/`,
    ad: 'İşten ayrılırken hangi haklar doğar?',
    ozet: 'Kıdem tazminatı, ihbar tazminatı ve işsizlik maaşı: koşullar ve örnek hesap.',
    uret: ayrilisYazisi,
  },
  {
    yol: `${KOK}zam-donemi-rehberi/`,
    ad: 'Zam döneminde maaş hesabı',
    ozet: 'Brüt zam nete nasıl yansır, reel zam nedir, zam teklifi nasıl değerlendirilir?',
    uret: zamYazisi,
  },
  {
    yol: `${KOK}2027-asgari-ucret/`,
    ad: '2027 asgari ücreti: ne değişti, kimi etkiler?',
    ozet: 'Net ve brüt tutar, kesintiler, işverene maliyet ve henüz belli olmayanlar.',
    uret: asgari2027Yazisi,
  },
];

/**
 * 2027 asgari ücretinin parametreleri. Yıl dönmeden `sonrakiYil` alanından, döndükten sonra 2027 yıl
 * bloğundan okunur; rakam metne elle yazılmaz.
 */
function asgari2027(B) {
  const P = B.S.P;
  const onceki = P.yillar['2026'];
  const blok = P.yillar['2027'];
  const s = P.sonrakiYil;
  if (blok) return { onceki, p: blok, tarifeVar: true, kaynak: P.kaynaklar[0].url };
  if (s?.yil === 2027 && s.asgariBrut > 0) return { onceki, p: { ...onceki, asgariUcret: [{ ay: 1, brut: s.asgariBrut }] }, tarifeVar: false, kaynak: s.kaynak };
  throw new Error('2027 asgari ücreti veride yok; yazı yayımlanamaz');
}

function asgari2027Yazisi(B, yazi) {
  const { u } = B;
  const { onceki, p, tarifeVar, kaynak } = asgari2027(B);
  const eski = asgariUcret(onceki, 12);
  const yeni = asgariUcret(p, 1);
  const kayit = ayHesapla(p, 1, yeni.brut).kayit;
  const eskiKayit = ayHesapla(onceki, 12, eski.brut).kayit;
  const oran = Math.round((yeni.brut / eski.brut - 1) * 10000) / 10000;
  const satir = (ad, a, b) => `<tr><th scope="row">${ad}</th><td>${sayi(a)}</td><td class="net">${sayi(b)}</td><td>${sayi(b - a)}</td></tr>`;
  const ustSinir = (q, brut) => issizlikOdenegi(q, { ortalamaBrut: brut * 10, primGun: 600 }).net;
  return {
    baslik: `2027 Asgari Ücreti Net ${tam(yeni.net)} TL: Ne Değişti, Kimi Etkiler?`,
    aciklama: `2027 asgari ücreti net ${tl(yeni.net)}, brüt ${tl(yeni.brut)}. 2026 ile karşılaştırma, kesintiler, işverene maliyet, asgari ücretin üstünde kazananlara etkisi ve henüz açıklanmayan rakamlar.`,
    icerik: `<h1>2027 asgari ücreti: ne değişti, kimi etkiler?</h1>
<p class="yanit"><strong>2027 yılında net asgari ücret ${tl(yeni.net)}, brüt asgari ücret ${tl(yeni.brut)}.</strong> Net tutar 2026'ya göre ayda ${tl(yuvarla(yeni.net - eski.net))} fazla; artış ${yuzde(oran)}.</p>
<p>Tutar, Asgari Ücret Tespit Komisyonu'nun 22 Aralık 2026'daki üçüncü toplantısının ardından açıklandı ve 1 Ocak 2027 ile 31 Aralık 2027 arasında geçerlidir. Rakamların kaynağı <a href="${kaynak}" rel="nofollow noopener">Çalışma ve Sosyal Güvenlik Bakanlığı</a>'dır.</p>
<h2>2026 ile 2027 yan yana</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Aylık, TL</th><th scope="col">2026</th><th scope="col">2027</th><th scope="col">Fark</th></tr></thead><tbody>${[
      satir('Brüt asgari ücret', eski.brut, yeni.brut),
      satir('Net asgari ücret', eski.net, yeni.net),
      satir('İşverene maliyet (indirimsiz)', eskiKayit.maliyet, kayit.maliyet),
      satir('Günlük brüt (÷ 30)', eski.brut / 30, yeni.brut / 30),
      satir('Saatlik brüt (÷ 225)', eski.brut / 225, yeni.brut / 225),
    ].join('')}</tbody></table></div>
<h2>Brütten nete: yalnızca iki kesinti var</h2>
<p>Asgari ücretten gelir vergisi ve damga vergisi alınmaz. Brüt tutardan ${yuzde(p.sgk.isciOran)} SGK işçi payı (${tl(yeni.sgk)}) ve ${yuzde(p.sgk.isciIssizlikOran)} işsizlik sigortası işçi payı (${tl(yeni.issizlik)}) düşülür, geriye ${tl(yeni.net)} kalır. Medeni durum ve çocuk sayısı bu tutarı değiştirmez. Vergi alınmadığı için net ücret yıl içinde de düşmez; yıllık toplamı ${tl(yuvarla(yeni.net * 12))} eder.</p>
<h2>İşverene kaça mal oluyor?</h2>
${maliyetTablosu(p, kayit)}
<p>Primlerini düzenli ödeyen işverenler indirimli satırlardan yararlanır. Yemek, yol ve kıdem tazminatı karşılığı gibi giderler bu tutarlara dâhil değildir.</p>
<h2>Yeni tutar ne zaman ele geçer?</h2>
<p>Zam Ocak 2027 çalışmasından başlar. Aralık ayının ücreti, Ocak ayında ödense bile 2026 tutarı üzerinden hesaplanır. Ücretiniz ay sonunda ya da izleyen ayın başında yatıyorsa zamlı ilk ödeme Ocak sonunda veya Şubat başında gelir.</p>
<h2>Asgari ücretin üstünde kazanıyorsanız</h2>
<ul>
<li><strong>Maaşınıza kendiliğinden zam gelmez.</strong> Asgari ücret artışı, bunun üstünde ücret alanlara zam yapma zorunluluğu getirmez; zam sözleşmenize ve işvereninize bağlıdır. Ancak brüt ücretiniz ${tl(yeni.brut)} tutarının altında kalıyorsa Ocak ayından itibaren en az bu tutara çıkarılması gerekir.</li>
<li><strong>Vergi istisnanız büyür.</strong> Her çalışanın maaşının asgari ücrete kadar olan kısmı vergiden istisnadır. Brütünüz aynı kalsa bile bu kısım büyüdüğü için netiniz artar.</li>
<li><strong>Prim tavanı yükselir.</strong> Tavan brüt asgari ücretin ${p.sgk.tavanCarpani} katıdır; bu kat değişmezse ${tl(eski.sgkTavani)} olan aylık tavan ${tl(yeni.sgkTavani)} olur ve tavanın üstünde kazananların prim kesintisi artar.</li>
<li><strong>İşsizlik maaşının üst sınırı yükselir.</strong> Üst sınır brüt asgari ücrete bağlıdır; bugünkü kurallarla aylık net ${tl(ustSinir(onceki, eski.brut))} tutarından ${tl(ustSinir(p, yeni.brut))} tutarına çıkar.</li>
</ul>
<h2>${tarifeVar ? '2027 maaş hesapları' : 'Henüz belli olmayanlar'}</h2>
${
      tarifeVar
        ? `<p>2027 gelir vergisi dilimleri de yayımlandı; bu sitedeki bütün maaş hesapları 2027 parametreleriyle yapılır.</p>`
        : `<p>Asgari ücretin netini hesaplamak için vergi dilimlerine gerek yoktur, daha yüksek maaşlar için ise vardır. 2027'nin gelir vergisi dilimleri ${tarihYaz(B.S.P.surum)} itibarıyla Resmî Gazete'de yayımlanmadı; Ocak 2027 kıdem tazminatı tavanı da açıklanmadı. Basında dolaşan dilim rakamları beklentidir. Resmî tutarlar yayımlanana kadar bu sitedeki diğer maaş hesapları 2026 parametreleriyle yapılır.</p>`
    }
<h2>Sıradaki adım</h2>
<p>Kendi maaşınıza zam uygulamak için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a>, brütünüzün netini görmek için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın. Zam teklifini nasıl okuyacağınızı <a href="${u('/rehber/zam-donemi-rehberi/')}">zam döneminde maaş hesabı</a> yazısında, önceki yılların tutarlarını <a href="${u('/asgari-ucret/')}">asgari ücret</a> sayfasında bulabilirsiniz.</p>
<p class="not kunye">Hazırlayan: ${B.S.siteAdi}. Hesap yöntemi ve resmî kaynakların listesi <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasındadır. Bu yazı genel bilgilendirme amaçlıdır.</p>
${digerYazilar(B, yazi.yol)}`,
  };
}

function digerYazilar(B, yol) {
  return `<h2>Diğer rehber yazıları</h2>
<ul class="izgara genis">${YAZILAR.filter((y) => y.yol !== yol).map((y) => `<li><a href="${B.u(y.yol)}">${y.ad}<small>${y.ozet}</small></a></li>`).join('')}</ul>`;
}

function bordroYazisi(B, yazi) {
  const { p, yil, u } = B;
  const brut = 50000;
  const b = yillikBordro(p, brut);
  const o = ozet(b);
  const ilk = b.aylar[0];
  // Dilimin değiştiği ilk ay (yoksa Aralık): kümülatif matrahın etkisini göstermek için.
  const degisim = o.dilimDegisimleri[0];
  const sonraki = b.aylar[(degisim ? degisim.ay : 12) - 1];
  const au = asgariUcret(p, 1);
  const satir = (a) => [
    ['Brüt ücret', tl(a.brut)],
    [`SGK işçi payı (${yuzde(p.sgk.isciOran)})`, `− ${tl(a.sgkIsci)}`],
    [`İşsizlik sigortası işçi payı (${yuzde(p.sgk.isciIssizlikOran)})`, `− ${tl(a.issizlikIsci)}`],
    ['Gelir vergisi matrahı', tl(a.gvMatrah)],
    ['Kümülatif gelir vergisi matrahı', tl(a.kumMatrah)],
    ['Hesaplanan gelir vergisi', tl(a.gvHesaplanan)],
    ['Asgari ücret gelir vergisi istisnası', `− ${tl(a.gvIstisna)}`],
    ['Ödenecek gelir vergisi', `− ${tl(a.gv)}`],
    ['Hesaplanan damga vergisi', tl(a.dvHesaplanan)],
    ['Asgari ücret damga vergisi istisnası', `− ${tl(a.dvIstisna)}`],
    ['Ödenecek damga vergisi', `− ${tl(a.dv)}`],
    ['Net ücret', tl(a.net), 'toplam'],
  ];
  return {
    baslik: `Bordro Nasıl Okunur? Maaş Bordrosundaki Kalemler (${yil})`,
    aciklama: `Maaş bordrosundaki brüt ücret, SGK primi, gelir vergisi matrahı, kümülatif matrah, damga vergisi ve asgari ücret istisnası satırları ne anlama gelir? ${tam(brut)} TL brüt maaşlı örnek bordro ile.`,
    icerik: `<h1>Bordro nasıl okunur?</h1>
<p class="giris">Bordro, brüt ücretinizden hangi kesintilerin yapıldığını ve elinize geçen net tutarın nasıl bulunduğunu gösteren belgedir. İş Kanunu'na göre işveren, her ücret ödemesinde çalışana ücret hesabını gösteren bir pusula vermek zorundadır. Bu yazıda bordrodaki satırları ${tam(brut)} TL brüt maaşlı bir örnek üzerinden tek tek açıklıyoruz.</p>
<h2>Örnek bordro: ${tam(brut)} TL brüt, Ocak ${yil}</h2>
${dokumTablosu(satir(ilk))}
<h2>Satır satır bordro</h2>
<h3>Brüt ücret</h3>
<p>Sözleşmenizde yazan, hiçbir kesinti yapılmamış tutardır. Fazla mesai, prim ve ikramiye gibi ek ödemeler de o ayın brüt kazancına eklenir. Kıdem ve ihbar tazminatı, işsizlik maaşı ve emeklilik hesapları net ücret üzerinden değil brüt ücret üzerinden yapılır.</p>
<h3>SGK işçi payı ve işsizlik sigortası işçi payı</h3>
<p>Brüt ücretin ${yuzde(p.sgk.isciOran)} kadarı sosyal güvenlik primi, ${yuzde(p.sgk.isciIssizlikOran)} kadarı işsizlik sigortası primi olarak kesilir. Örnekte bu iki kesinti ${tl(ilk.sgkIsci)} ve ${tl(ilk.issizlikIsci)} tutarındadır. Primler en çok prime esas kazanç tavanı üzerinden hesaplanır; ${yil} yılında tavan aylık ${tl(au.sgkTavani)} olduğu için bu tutarın üstündeki maaşlarda prim kesintisi sabit kalır.</p>
<h3>Gelir vergisi matrahı</h3>
<p>Verginin hesaplanacağı tutardır: brüt ücretten iki prim düşülerek bulunur. Örnekte ${tl(ilk.brut)} − ${tl(ilk.sgkIsci)} − ${tl(ilk.issizlikIsci)} = ${tl(ilk.gvMatrah)}.</p>
<h3>Kümülatif gelir vergisi matrahı</h3>
<p>Bordronun en az bilinen ama en önemli satırıdır. Her ayın matrahı, yılbaşından o aya kadar olan matrahların üstüne eklenir. Vergi oranı bu birikmiş toplama göre belirlenir. Ocak ayında kümülatif matrah o ayın matrahına eşittir (${tl(ilk.kumMatrah)}); ${AYLAR[sonraki.ay - 1]} ayına gelindiğinde ${tl(sonraki.kumMatrah)} olur.</p>
<h3>Hesaplanan gelir vergisi ve asgari ücret istisnası</h3>
<p>Matrah, içinde bulunduğu vergi dilimine göre vergilendirilir. Ardından asgari ücrete isabet eden vergi düşülür: ücreti ne olursa olsun her çalışanın maaşının asgari ücrete kadar olan kısmı gelir vergisinden istisnadır. Örnekte hesaplanan vergi ${tl(ilk.gvHesaplanan)}, istisna ${tl(ilk.gvIstisna)}, ödenecek vergi ${tl(ilk.gv)} olur.</p>
<h3>Damga vergisi</h3>
<p>Brüt ücretin ${binde(p.damgaOrani)} kadarıdır. Burada da asgari ücrete isabet eden kısım (${tl(au.damga)}) düşülür; örnekte ödenecek damga vergisi ${tl(ilk.dv)} olur.</p>
<h3>Net ücret</h3>
<p>Brüt ücretten dört kesintinin (SGK primi, işsizlik primi, gelir vergisi, damga vergisi) çıkarılmasıyla bulunur ve banka hesabınıza yatan tutardır: ${tl(ilk.net)}.</p>
<h2>Aynı maaş, başka bir ay: ${AYLAR[sonraki.ay - 1]} ${yil}</h2>
<p>${
      degisim
        ? `Brüt ücret değişmediği hâlde ${AYLAR[sonraki.ay - 1]} bordrosu farklıdır, çünkü kümülatif matrah ${tam(p.gelirVergisi[0].ust)} TL'lik ilk dilim sınırını aşmış ve aşan kısım ${yuzde(degisim.oran)} oranıyla vergilendirilmiştir.`
        : `Bu maaşta kümülatif matrah yıl boyunca ilk dilimde kalır; Aralık bordrosu Ocak bordrosuyla aynı kesintileri içerir.`
    }</p>
${dokumTablosu(satir(sonraki))}
<p>Net ücret Ocak ayındaki ${tl(ilk.net)} tutarından ${tl(sonraki.net)} tutarına iner. Bunun nedenini <a href="${u('/rehber/net-maas-neden-duser/')}">net maaş yıl içinde neden düşer?</a> yazısında ayrıntılı anlattık.</p>
<h2>Bordroda görebileceğiniz diğer kalemler</h2>
<ul>
<li><strong>Bireysel emeklilik (BES) kesintisi:</strong> otomatik katılım kapsamındaki çalışanlardan kesilir ve doğrudan net ücreti azaltır.</li>
<li><strong>Yemek ve yol yardımı:</strong> işyerine göre nakit, kart ya da servis biçiminde olabilir; belirli sınırlara kadar prim ve vergiden istisna tutulur.</li>
<li><strong>Fazla mesai:</strong> saatlik ücretin zamlı tutarı o ayın brütüne eklenir ve normal ücret gibi kesintiye tabidir. Tutarı <a href="${u('/fazla-mesai-ucreti-hesaplama/')}">fazla mesai ücreti hesaplama</a> aracıyla bulabilirsiniz.</li>
<li><strong>Avans, icra ve sendika aidatı:</strong> net ücret hesaplandıktan sonra düşülen, kişiye özel kesintilerdir.</li>
<li><strong>İşveren payları:</strong> birçok bordroda SGK işveren payı (${yuzde(p.sgk.isverenOran)}) ve işsizlik sigortası işveren payı (${yuzde(p.sgk.isverenIssizlikOran)}) da gösterilir. Bunlar ücretinizden kesilmez; işverenin sizin için ayrıca ödediği tutarlardır. Örnekteki maaşın işverene toplam maliyeti ${tl(ilk.maliyet)} olur.</li>
</ul>
<p>Bu sitedeki hesaplar yalnızca kanuni kesintileri içerir; yukarıdaki kişiye ve işyerine özel kalemler dâhil değildir.</p>
<h2>Bordronuzu nasıl kontrol edersiniz?</h2>
<ol>
<li>Brüt ücretin sözleşmenizdeki tutarla aynı olduğuna bakın.</li>
<li>SGK ve işsizlik priminin brütün toplam ${yuzde(p.sgk.isciOran + p.sgk.isciIssizlikOran)} kadarı olduğunu doğrulayın.</li>
<li>Kümülatif matrahın, önceki ayın kümülatif matrahı ile bu ayın matrahının toplamı olduğunu kontrol edin.</li>
<li>Brüt ücretinizi <a href="${u('/')}">brütten nete maaş hesaplama</a> aracına yazın ve on iki aylık tablodaki ilgili ayı bordronuzla karşılaştırın. Fark varsa nedeni çoğunlukla yukarıda sayılan ek kalemlerden biridir.</li>
</ol>
${kunye(B)}
${digerYazilar(B, yazi.yol)}`,
  };
}

function dilimYazisi(B, yazi) {
  const { p, yil, u } = B;
  const d = p.gelirVergisi;
  const au = asgariUcret(p, 1);
  const ornekler = [40000, 60000, 100000, 150000];
  const satirlar = ornekler
    .map((brut) => {
      const b = yillikBordro(p, brut);
      const o = ozet(b);
      const ilkDegisim = o.dilimDegisimleri[0];
      const ad = B.brutSayfaVar.has(brut) ? `<a href="${u(brutYolu(brut))}">${tam(brut)} TL</a>` : `${tam(brut)} TL`;
      return `<tr><th scope="row">${ad}</th><td class="net">${sayi(o.netOcak)}</td><td>${sayi(o.netAralik)}</td><td>${sayi(o.netOcak - o.netAralik)}</td><td>${ilkDegisim ? AYLAR[ilkDegisim.ay - 1] : '—'}</td></tr>`;
    })
    .join('');
  const brut = 60000;
  const b = yillikBordro(p, brut);
  const o = ozet(b);
  const gecis = o.dilimDegisimleri[0];
  const oncekiAy = gecis ? b.aylar[gecis.ay - 2] : null;
  const gecisAy = gecis ? b.aylar[gecis.ay - 1] : null;
  const asgariAylar = yillikBordro(p, au.brut).aylar;
  return {
    baslik: `Net Maaş Yıl İçinde Neden Düşer? Kümülatif Vergi Matrahı (${yil})`,
    aciklama: `Brüt maaş aynı kaldığı hâlde net maaş neden yılın ikinci yarısında düşer? Kümülatif gelir vergisi matrahı, ${yil} vergi dilimleri ve hangi maaşın hangi ay üst dilime girdiği, örneklerle.`,
    icerik: `<h1>Net maaş yıl içinde neden düşer?</h1>
<p class="giris">Brüt maaşınız değişmediği hâlde yılın ortasından sonra elinize daha az para geçiyorsa bunun nedeni bir hata ya da gizli bir kesinti değildir. Neden, gelir vergisinin yıl boyunca <strong>birikerek</strong> hesaplanmasıdır.</p>
<h2>Kümülatif matrah nedir?</h2>
<p>Gelir vergisi matrahı, brüt ücretten SGK işçi payı ile işsizlik sigortası işçi payı düşülerek bulunur. Bu tutar her ay bir öncekilere eklenir; ortaya çıkan toplama kümülatif matrah denir. Vergi oranı o ayın maaşına göre değil, yılbaşından beri biriken bu toplama göre belirlenir.</p>
<p>${yil} yılında ücret gelirlerine uygulanan tarife şöyledir:</p>
${tarifeTablosu(p)}
<p>Yılın ilk aylarında birikmiş matrah düşük olduğu için maaşın tamamı ${yuzde(d[0].oran)} oranıyla vergilendirilir. Toplam ${tam(d[0].ust)} TL'yi geçtiği ay, yalnızca <strong>geçen kısım</strong> ${yuzde(d[1].oran)} oranına tabi olur; daha önce kazandıklarınızın vergisi değişmez. Toplam ${tam(d[1].ust)} TL'yi aştığında aynı şey bir üst oranla yinelenir.</p>
<h2>Örnek: ${tam(brut)} TL brüt maaş</h2>
<p>${
      gecis
        ? `${tam(brut)} TL brüt maaşın aylık gelir vergisi matrahı ${tl(b.aylar[0].gvMatrah)} olur. Kümülatif matrah ${AYLAR[oncekiAy.ay - 1]} sonunda ${tl(oncekiAy.kumMatrah)} iken ${AY_DE[gecisAy.ay - 1]} ${tl(gecisAy.kumMatrah)} tutarına ulaşır ve ${tam(d[0].ust)} TL sınırını aşar. O ay ödenen gelir vergisi ${tl(oncekiAy.gv)} tutarından ${tl(gecisAy.gv)} tutarına çıkar, net maaş ${tl(oncekiAy.net)} tutarından ${tl(gecisAy.net)} tutarına iner.`
        : `${tam(brut)} TL brüt maaşta kümülatif matrah yıl boyunca ilk dilimde kalır; net maaş değişmez.`
    }</p>
${bordroTablosu(b)}
<p class="not">Renkli net tutarlar, net maaşın bir önceki aya göre düştüğü ayları gösterir.</p>
<h2>Hangi maaş hangi ay düşmeye başlar?</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Brüt maaş</th><th scope="col">Ocak neti</th><th scope="col">Aralık neti</th><th scope="col">Fark</th><th scope="col">İlk dilim değişimi</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">Tutarlar TL'dir; brüt maaşın yıl boyunca sabit kaldığı varsayılmıştır. Daha fazla tutar için <a href="${u('/gelir-vergisi-dilimleri/')}">gelir vergisi dilimleri</a> sayfasındaki tabloya bakın.</p>
<p>Maaş yükseldikçe dilim sınırına daha erken ulaşılır ve Ocak ile Aralık neti arasındaki fark büyür. Asgari ücretle çalışanlarda ise net maaş yıl boyunca hiç değişmez, çünkü asgari ücretin tamamı vergiden istisnadır.</p>
<h2>Net maaş bazı aylarda neden yeniden yükselir?</h2>
<p>On iki aylık tabloya bakınca netin her ay düşmediğini, bazı aylarda bir miktar arttığını görürsünüz. Bunun nedeni asgari ücret istisnasıdır. Her çalışanın maaşından, asgari ücrete isabet eden gelir vergisi düşülür. Asgari ücretin kendi kümülatif matrahı da yıl içinde üst dilime girdiği için düşülen tutar büyür: ${yil} yılında istisna Ocak ayında ${tl(asgariAylar[0].gvIstisna)} iken Aralık ayında ${tl(asgariAylar[11].gvIstisna)} olur. İstisnanın büyüdüğü aylarda net maaş bir önceki aya göre yükselir.</p>
<h2>Yeni yılda ne olur?</h2>
<p>Kümülatif matrah her yıl 1 Ocak'ta sıfırlanır. Aralık ayında üst dilimden vergi ödeyen bir çalışan, Ocak ayında yeniden ilk dilimden başlar. Bu yüzden zam almamış olsanız bile Ocak maaşınız Aralık maaşınızdan yüksek olabilir. Yeni yılın dilim sınırları ve asgari ücreti de genellikle değiştiği için Ocak neti ayrıca etkilenir.</p>
<h2>Bu durumda ne yapabilirsiniz?</h2>
<ul>
<li><strong>Bütçenizi yıllık ortalama nete göre yapın.</strong> Ocak netine göre plan yapan biri yılın son aylarında açık verir. <a href="${u('/')}">Brütten nete maaş hesaplama</a> aracı on iki ayın ortalamasını ayrıca gösterir.</li>
<li><strong>İş tekliflerini aynı ölçüyle karşılaştırın.</strong> Bir teklif “net”, diğeri “brüt” ise önce ikisini de yıllık ortalama nete çevirin. Aradaki farkı <a href="${u('/rehber/brut-mu-net-mi/')}">brüt mü, net mi?</a> yazısında anlattık.</li>
<li><strong>Bordronuzdaki kümülatif matrah satırını izleyin.</strong> Dilim sınırına ne zaman ulaşacağınızı oradan görebilirsiniz; satırların anlamı <a href="${u('/rehber/bordro-nasil-okunur/')}">bordro nasıl okunur?</a> yazısındadır.</li>
</ul>
${kunye(B)}
${digerYazilar(B, yazi.yol)}`,
  };
}

function brutNetYazisi(B, yazi) {
  const { p, yil, u } = B;
  const brut = 60000;
  const sabit = yillikBordro(p, brut);
  const os = ozet(sabit);
  const net = os.netOcak;
  const nb = nettenBrute(p, net);
  const netFarki = net * 12 - sabit.toplam.net;
  const ekYuk = nb.toplam.maliyet - sabit.toplam.maliyet;
  return {
    baslik: `Brüt mü, Net mi? İş Teklifinde Ücret Nasıl Yazılmalı (${yil})`,
    aciklama: `İş sözleşmesinde ücretin brüt ya da net yazılması yıl sonunda ne fark yaratır? ${tam(brut)} TL brüt ile aynı Ocak netini veren net anlaşmanın karşılaştırması: yıllık net gelir ve işverene maliyet.`,
    icerik: `<h1>Brüt mü, net mi?</h1>
<p class="giris">İş görüşmesinde konuşulan rakam çoğu zaman “net” olur, sözleşmeye ise bazen brüt bazen net ücret yazılır. İki yöntem Ocak ayında aynı parayı verir, yıl sonunda ise farklı sonuçlar doğurur. Bu yazı aradaki farkı rakamlarla gösterir.</p>
<h2>İki sözleşme türü</h2>
<p><strong>Brüt ücret sözleşmesinde</strong> sabit olan brüt tutardır. Gelir vergisi yıl içinde üst dilimlere çıktıkça kesinti artar ve net ücret azalır. Vergi yükündeki her değişiklik çalışana yansır.</p>
<p><strong>Net ücret sözleşmesinde</strong> sabit olan çalışanın eline geçen tutardır. Vergi dilimi yükseldiğinde aynı neti ödeyebilmek için işveren brüt ücreti artırır. Vergi yükündeki değişiklik işverene yansır.</p>
<h2>Aynı Ocak maaşı, iki farklı yıl</h2>
<p>İki çalışan düşünelim. İkisi de Ocak ayında ${tl(net)} net alıyor. Birinin sözleşmesinde ${tam(brut)} TL brüt, diğerinin sözleşmesinde ${tl(net)} net yazıyor.</p>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col"></th><th scope="col">Brüt sözleşme</th><th scope="col">Net sözleşme</th></tr></thead><tbody>
<tr><th scope="row">Ocak brütü</th><td>${sayi(sabit.aylar[0].brut)}</td><td>${sayi(nb.aylar[0].brut)}</td></tr>
<tr><th scope="row">Ocak neti</th><td>${sayi(sabit.aylar[0].net)}</td><td>${sayi(nb.aylar[0].net)}</td></tr>
<tr><th scope="row">Aralık brütü</th><td>${sayi(sabit.aylar[11].brut)}</td><td>${sayi(nb.aylar[11].brut)}</td></tr>
<tr><th scope="row">Aralık neti</th><td>${sayi(sabit.aylar[11].net)}</td><td class="net">${sayi(nb.aylar[11].net)}</td></tr>
<tr><th scope="row">Yıllık net gelir</th><td>${sayi(sabit.toplam.net)}</td><td class="net">${sayi(nb.toplam.net)}</td></tr>
<tr><th scope="row">İşverene yıllık maliyet</th><td>${sayi(sabit.toplam.maliyet)}</td><td>${sayi(nb.toplam.maliyet)}</td></tr>
</tbody></table></div>
<p class="not">Tutarlar TL'dir; işverene maliyet teşviksiz hesaplanmıştır.</p>
<p>Net sözleşmeli çalışan yıl boyunca ${tl(netFarki)} daha fazla alır. Bu fark işverenin cebinden çıkar: net sözleşme işverene yılda ${tl(ekYuk)} daha pahalıya gelir. İşverenin ek yükü çalışanın ek netinden büyüktür, çünkü brüt arttıkça prim ve vergi de artar.</p>
<h2>Hangisi çalışanın lehine?</h2>
<p>Tek bir doğru yanıt yoktur; ikisinin de güçlü ve zayıf yanı vardır.</p>
<ul>
<li><strong>Net sözleşme öngörülebilirdir.</strong> Her ay aynı tutarı alırsınız; vergi dilimi sizi etkilemez.</li>
<li><strong>Brüt sözleşmede vergi avantajları size kalır.</strong> Yıl içinde bir vergi istisnası ya da indirimi yürürlüğe girerse net ücretiniz artar. Net sözleşmede aynı değişiklik işverenin maliyetini düşürür, sizin elinize geçen tutar değişmez.</li>
<li><strong>Zam brüt üzerinden yapılır.</strong> Brüt sözleşmede zam oranı doğrudan bilinen bir tutara uygulanır. Net sözleşmede zammın hangi rakama uygulandığını ayrıca netleştirmek gerekir.</li>
<li><strong>Haklarınız brüt üzerinden hesaplanır.</strong> Kıdem ve ihbar tazminatı, işsizlik maaşı ve emeklilik için bildirilen kazanç brüt ücrete dayanır. Net sözleşmede de bordroda bir brüt tutar bulunur; önemli olan o tutarın gerçek ücretinizi yansıtmasıdır.</li>
</ul>
<h2>Teklifleri karşılaştırırken</h2>
<ol>
<li><strong>Rakamın brüt mü net mi olduğunu yazılı olarak sorun.</strong> “${tam(brut)} TL” tek başına bir şey söylemez.</li>
<li><strong>İki teklifi de yıllık ortalama nete çevirin.</strong> Brüt teklif için <a href="${u('/')}">brütten nete</a>, net teklif için <a href="${u('/netten-brute-maas-hesaplama/')}">netten brüte</a> hesaplayıcıyı kullanın.</li>
<li><strong>Yan hakları ayrı değerlendirin.</strong> Yemek kartı, yol yardımı, özel sağlık sigortası ve prim, ücretin dışında kalan ama toplam gelirinizi değiştiren kalemlerdir.</li>
<li><strong>Net teklif aldıysanız “on iki ay boyunca net” ifadesini arayın.</strong> Bazı tekliflerdeki net rakam yalnızca Ocak ayının netidir ve sözleşmeye brüt karşılığı yazılır; o durumda yıl sonuna doğru elinize daha az geçer.</li>
</ol>
<p>Kendi maaşınız için farkı görmek isterseniz <a href="${u('/net-maas-tablosu/')}">net–brüt maaş tablosuna</a> bakabilirsiniz; tablo, net sözleşmede brütün yıl içinde nasıl arttığını gösterir.</p>
${kunye(B)}
${digerYazilar(B, yazi.yol)}`,
  };
}

function ayrilisYazisi(B, yazi) {
  const { p, yil, u } = B;
  const brut = 60000;
  const giris = `${yil - 4}-03-01`;
  const cikis = `${yil}-12-01`;
  const sure = sureHesapla(giris, cikis);
  const kidem = kidemTazminati(p, { brut, sure });
  const ihbar = ihbarTazminati(p, { brut, sure, gvOrani: p.gelirVergisi[1].oran });
  const issizlik = issizlikOdenegi(p, { ortalamaBrut: brut, primGun: 1080 });
  const k = p.issizlikOdenegi;
  return {
    baslik: `İşten Ayrılırken Hangi Haklar Doğar? Kıdem, İhbar, İşsizlik Maaşı (${yil})`,
    aciklama: `İşten çıkarılan ya da ayrılan çalışanın hakları: kıdem tazminatı, ihbar tazminatı, kullanılmayan izin ücreti ve işsizlik maaşı. Koşullar, ${yil} tavanları ve ${tam(brut)} TL brüt maaşlı örnek hesap.`,
    icerik: `<h1>İşten ayrılırken hangi haklar doğar?</h1>
<p class="giris">İş sözleşmesi sona erdiğinde çalışanın alabileceği dört temel ödeme vardır: kıdem tazminatı, ihbar tazminatı, kullanılmayan yıllık izin ücreti ve işsizlik maaşı. Hangisine hak kazanacağınız, sözleşmenin kim tarafından ve hangi nedenle sona erdirildiğine bağlıdır.</p>
<h2>Kıdem tazminatı</h2>
<p>Aynı işverene bağlı olarak en az bir yıl çalışmış olan işçiye, çalıştığı her tam yıl için 30 günlük giydirilmiş brüt ücreti tutarında ödenir; bir yıldan artan süreler ay ve gün olarak oranlanır.</p>
<p><strong>Kimler alır?</strong> Sözleşmeyi işveren, ahlak ve iyi niyet kurallarına aykırılık dışındaki bir nedenle feshettiyse; işçi haklı bir nedenle (ücretin ödenmemesi, sağlık nedenleri gibi) ayrıldıysa; ayrılış nedeni askerlik, emeklilik, kadın işçinin evlendikten sonraki bir yıl içinde ayrılması ya da işçinin ölümü ise kıdem tazminatı ödenir. Kendi isteğiyle ve haklı bir neden olmadan istifa eden çalışan kıdem tazminatı alamaz.</p>
<p><strong>Tavan:</strong> hesapta esas alınan aylık ücret, çıkış tarihinde geçerli kıdem tazminatı tavanını aşamaz. ${yil} yılında tavan ${p.kidemTavani.map((t) => `${t.ay === 1 ? 'Ocak–Haziran' : 'Temmuz–Aralık'} döneminde ${tl(t.tutar)}${t.gecici ? ' (geçici)' : ''}`).join(', ')} tutarındadır. Ücreti tavanın üstünde olan çalışanın tazminatı tavan üzerinden hesaplanır.</p>
<p><strong>Kesinti:</strong> kıdem tazminatından yalnızca damga vergisi (${binde(p.damgaOrani)}) kesilir; gelir vergisi ve SGK primi kesilmez.</p>
<h2>İhbar tazminatı</h2>
<p>Sözleşmeyi feshetmek isteyen taraf bunu önceden bildirmek zorundadır. Bildirim süresi çalışma süresine göre değişir:</p>
${dokumTablosu([
      ['6 aydan az çalışma', '2 hafta'],
      ['6 ay – 1,5 yıl arası çalışma', '4 hafta'],
      ['1,5 yıl – 3 yıl arası çalışma', '6 hafta'],
      ['3 yıldan fazla çalışma', '8 hafta'],
    ])}
<p>Bu süreye uymayan taraf, süreye karşılık gelen ücreti ihbar tazminatı olarak öder. İşveren bildirim süresini beklemeden işten çıkarırsa işçiye; işçi bildirim süresine uymadan ayrılırsa işverene ihbar tazminatı borcu doğabilir. Kıdem tazminatından farklı olarak ihbar tazminatında tavan yoktur ve tutardan gelir vergisi ile damga vergisi kesilir.</p>
<h2>Kullanılmayan yıllık izin ücreti</h2>
<p>Sözleşme hangi nedenle sona ererse ersin, hak edilip kullanılmamış yıllık izin günlerinin ücreti, sözleşmenin sona erdiği tarihteki ücret üzerinden ödenir. İstifa eden çalışan da bu ödemeyi alır. İzin ücreti normal ücret gibi prim ve vergi kesintisine tabidir.</p>
<h2>İşsizlik maaşı</h2>
<p>İşsizlik ödeneğini İŞKUR öder. Hak kazanmak için dört koşul aranır:</p>
<ul>
<li>İşten kendi isteği ve kusuru dışında çıkarılmış olmak,</li>
<li>İşten çıkmadan önceki son 120 gün hizmet akdine tabi olmak,</li>
<li>Son üç yıl içinde en az 600 gün işsizlik sigortası primi ödemiş olmak,</li>
<li>İşten ayrıldıktan sonraki 30 gün içinde İŞKUR'a başvurmak.</li>
</ul>
<p>Aylık ödenek, son dört ayın brüt ücret ortalamasının ${yuzde(k.oran)} kadarıdır ve brüt asgari ücretin ${yuzde(k.tavanOrani)} kadarını geçemez. Ödeme süresi prim gününe göre belirlenir:</p>
${dokumTablosu(k.sureler.map((s) => [`Son 3 yılda en az ${tam(s.primGun)} gün prim`, `${s.gun} gün (${s.gun / 30} ay)`]))}
<h2>Örnek hesap</h2>
<p>${tarihYaz(giris)} tarihinde işe başlamış, giydirilmiş brüt ücreti ${tam(brut)} TL olan bir çalışanın sözleşmesi ${tarihYaz(cikis)} tarihinde işveren tarafından, bildirim süresi beklenmeden sona erdirilmiş olsun. Çalışma süresi ${sure.yil} yıl ${sure.ay} ay${sure.gun ? ` ${sure.gun} gün` : ''} eder.</p>
${dokumTablosu([
      ['Kıdem tazminatına esas ücret', tl(kidem.esas)],
      ['Kıdem tazminatı (brüt)', tl(kidem.brutTazminat)],
      ['Damga vergisi', `− ${tl(kidem.damga)}`],
      ['Kıdem tazminatı (net)', tl(kidem.net), 'toplam'],
      [`İhbar süresi`, `${ihbar.hafta} hafta (${ihbar.gun} gün)`],
      ['İhbar tazminatı (brüt)', tl(ihbar.brutTazminat)],
      [`Gelir vergisi (${yuzde(p.gelirVergisi[1].oran)} dilim varsayımıyla)`, `− ${tl(ihbar.gv)}`],
      ['Damga vergisi', `− ${tl(ihbar.damga)}`],
      ['İhbar tazminatı (net)', tl(ihbar.net), 'toplam'],
      ['İşsizlik maaşı (aylık net)', tl(issizlik.net)],
      ['İşsizlik maaşı süresi (en az 1.080 gün primle)', `${issizlik.sureGun} gün (${issizlik.sureGun / 30} ay)`],
    ])}
<p class="not">${kidem.tavanUygulandi ? `Ücret, çıkış tarihindeki kıdem tazminatı tavanının (${tl(kidem.tavan)}) üstünde olduğu için kıdem tazminatı tavan üzerinden hesaplanmıştır. ` : `Ücret, çıkış tarihindeki kıdem tazminatı tavanının (${tl(kidem.tavan)}) altında olduğu için kıdem tazminatı ücretin tamamı üzerinden hesaplanmıştır. `}${issizlik.tavanUygulandi ? 'İşsizlik maaşı üst sınıra takılmıştır. ' : ''}İhbar tazminatındaki gelir vergisi, çıkış ayındaki kümülatif matrahın bulunduğu dilime göre değişir.</p>
<p>Kendi tarihleriniz ve ücretiniz için <a href="${u('/kidem-tazminati-hesaplama/')}">kıdem tazminatı</a>, <a href="${u('/ihbar-tazminati-hesaplama/')}">ihbar tazminatı</a> ve <a href="${u('/issizlik-maasi-hesaplama/')}">işsizlik maaşı</a> hesaplayıcılarını kullanabilirsiniz.</p>
<h2>Giydirilmiş brüt ücret neden önemli?</h2>
<p>Kıdem ve ihbar tazminatı çıplak ücret üzerinden değil, giydirilmiş brüt ücret üzerinden hesaplanır. Çıplak brüt ücrete; yemek ve yol yardımı, düzenli prim ve ikramiye gibi süreklilik taşıyan ödemelerin aylık karşılığı eklenir. Bir defaya mahsus ödemeler ile fazla mesai ücreti hesaba katılmaz. Yan hakları yüksek olan bir çalışanda giydirilmiş ücret, bordrodaki brüt ücretten belirgin biçimde yüksek çıkabilir.</p>
<h2>Ayrılmadan önce kontrol listesi</h2>
<ol>
<li>İşe giriş tarihinizi ve son brüt ücretinizi bordrodan doğrulayın.</li>
<li>Sürekli aldığınız yan hakları (yemek, yol, prim) listeleyin; bunlar tazminat hesabına girer.</li>
<li>Kullanmadığınız yıllık izin günlerini öğrenin.</li>
<li>Fesih bildiriminin yazılı yapılmasını ve çıkış nedeninin doğru yazılmasını isteyin; işsizlik maaşı hakkı çıkış nedenine bağlıdır.</li>
<li>İşsizlik maaşı için 30 günlük başvuru süresini kaçırmayın.</li>
</ol>
${kunye(B)}
${digerYazilar(B, yazi.yol)}`,
  };
}

function zamYazisi(B, yazi) {
  const { p, yil, u } = B;
  const brut = 50000;
  const oran = 30;
  const e = brutZamNetEtkisi(p, brut, oran);
  const z = zamUygula(brut, oran);
  const enflasyon = 35;
  const reel = reelZam(oran, enflasyon);
  const acik = aciklananAsgari(B.S.P, p, yil);
  const reelYaz = (x) => `${x < 0 ? '−' : ''}%${sayi(Math.abs(x)).replace(/,00$/, '').replace(/(,\d)0$/, '$1')}`;
  const satirlar = [10, 20, 30, 40, 50]
    .map((n) => {
      const x = brutZamNetEtkisi(p, brut, n);
      return `<tr><th scope="row">%${n}</th><td>${sayi(x.yeniBrut)}</td><td class="net">${sayi(x.ortNetSonra)}</td><td>${reelYaz(x.ortNetOran)}</td></tr>`;
    })
    .join('');
  return {
    baslik: `Zam Döneminde Maaş Hesabı: Brüt Zam, Net Zam ve Reel Zam (${yil})`,
    aciklama: `Brüt maaşa yapılan zam nete aynı oranda yansır mı? ${tam(brut)} TL brüt maaşa %${oran} zam örneği, reel zam hesabı ve zam teklifini değerlendirirken bakılacak üç rakam.`,
    icerik: `<h1>Zam döneminde maaş hesabı</h1>
<p class="giris">“Yüzde otuz zam aldım” cümlesi üç farklı anlama gelebilir: brüt ücret yüzde otuz artmıştır, net ücret yüzde otuz artmıştır ya da alım gücü yüzde otuz artmıştır. Bu üçü aynı şey değildir. Zam teklifini değerlendirmeden önce hangisinden söz edildiğini bilmek gerekir.</p>
<h2>Zam nasıl hesaplanır?</h2>
<p>Zamlı tutar, mevcut tutarın (1 + zam oranı ÷ 100) ile çarpılmasıyla bulunur. ${tam(brut)} TL'ye %${oran} zam: ${tam(brut)} × ${sayi(1 + oran / 100)} = ${tl(z.yeni)}. Zam tutarı ${tl(z.artis)} olur. Aldığınız zammın oranını bulmak için yeni tutardan eskisini çıkarıp eskisine bölersiniz.</p>
<h2>Brüt zam nete aynı oranda yansımaz</h2>
<p>Zam çoğu işyerinde brüt ücrete yapılır. Net ücret ise brütten prim ve vergi düşüldükten sonra kalan tutardır ve vergi dilimli olduğu için brütle aynı oranda artmaz.</p>
<p>${tam(brut)} TL brüt maaşa %${oran} zam yapıldığında brüt ${tl(e.yeniBrut)} olur. Ocak neti ${tl(e.netOnce)} tutarından ${tl(e.netSonra)} tutarına çıkar. Asıl bakılması gereken yıllık ortalamadır: ortalama net ${tl(e.ortNetOnce)} tutarından ${tl(e.ortNetSonra)} tutarına yükselir; artış oranı ${reelYaz(e.ortNetOran)} olur.</p>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Brüt zam oranı</th><th scope="col">Yeni brüt</th><th scope="col">Yıllık ortalama net</th><th scope="col">Ortalama net artışı</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">${tam(brut)} TL brüt maaş için, ${yil} yılı parametreleriyle. Tutarlar TL'dir.</p>
<p>Farkın iki nedeni vardır. Brüt arttıkça kümülatif matrah dilim sınırına yılın daha erken bir ayında ulaşır ve maaşın daha büyük bölümü üst orandan vergilendirilir. Ayrıca asgari ücrete kadar olan kazancın vergi istisnası sabit bir tutardır; maaş büyüdükçe bu istisnanın toplam içindeki payı küçülür.</p>
<p>Bu hesap, zammın yapıldığı yılın vergi dilimleri aynı kalsaydı ne olacağını gösterir. Yeni yılda dilim sınırları ve asgari ücret de değiştiği için gerçek net artış farklı çıkabilir; yeni parametreler açıklandığında sitedeki hesaplar güncellenir.</p>
<h2>Reel zam: alım gücü ne kadar değişti?</h2>
<p>Reel zam, zammın enflasyondan arındırılmış hâlidir: (1 + zam) ÷ (1 + enflasyon) − 1. Zam oranından enflasyonu doğrudan çıkarmak yaklaşık bir sonuç verir; doğru hesap bölmeyle yapılır.</p>
<p>Örneğin %${oran} zam alan bir çalışan için aynı dönemde enflasyon %${enflasyon} ise reel zam ${reelYaz(reel)} olur. Maaş rakam olarak artmış, alım gücü ise azalmıştır. Enflasyon %${oran}'un altında kaldığında reel zam artıya geçer. Kendi oranlarınızla denemek için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracındaki enflasyon alanını kullanın.</p>
<h2>Asgari ücret zammı sizin maaşınızı nasıl etkiler?</h2>
<p>Asgari ücret artışı yalnızca asgari ücretlileri ilgilendirmez. Üç kanaldan bütün ücretlilere yansır:</p>
${acik ? `<p><strong>${acik.yil} asgari ücreti net ${tl(acik.au.net)}, brüt ${tl(acik.au.brut)} olarak açıklandı;</strong> artış ${yuzde(acik.oran)} oranındadır ve 1 Ocak ${acik.yil}'de yürürlüğe girer. Bu yazıdaki örnekler ${yil} parametreleriyledir; ${acik.yil} vergi dilimleri yayımlandığında güncellenir.</p>` : ''}
<ul>
<li><strong>Vergi istisnası büyür.</strong> Maaşın asgari ücrete kadar olan kısmı gelir ve damga vergisinden istisna olduğu için, asgari ücret arttığında brütü değişmeyen çalışanın da neti artar.</li>
<li><strong>SGK prim tavanı yükselir.</strong> Tavan asgari ücretin ${p.sgk.tavanCarpani} katıdır; tavanın üstünde ücret alanların prim kesintisi artar.</li>
<li><strong>Asgari ücrete bağlı tutarlar değişir.</strong> İşsizlik maaşının üst sınırı bunlardan biridir.</li>
</ul>
<p>Güncel tutarlar <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasında, farklı oranların sonucu <a href="${u('/asgari-ucret-zam-senaryolari/')}">zam senaryoları</a> tablosundadır.</p>
<h2>Memur ve emekli zammı neden farklı hesaplanır?</h2>
<p>Memur maaşlarına yılda iki kez, Ocak ve Temmuz aylarında zam yapılır. Oran iki parçadan oluşur: toplu sözleşmede belirlenen zam ve bir önceki altı ayda enflasyon toplu sözleşme zammını aştıysa aradaki farkı kapatan enflasyon farkı. İki oran toplanmaz, birbiriyle çarpılarak (bileşik) uygulanır. <a href="${u('/memur-maas-zammi-hesaplama/')}">Memur maaş zammı</a> ve <a href="${u('/emekli-maasi-zam-hesaplama/')}">emekli maaşı zammı</a> araçları bu hesabı yapar.</p>
<h2>Zam teklifini değerlendirirken üç soru</h2>
<ol>
<li><strong>Oran brüte mi, nete mi uygulanıyor?</strong> Brüte uygulanıyorsa net artışınızı <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracıyla bulun.</li>
<li><strong>Yıllık ortalama netiniz ne kadar artıyor?</strong> Yalnızca zamdan sonraki ilk maaşa bakmak yanıltır; yıl içinde vergi dilimi yükseldikçe net azalır.</li>
<li><strong>Reel artış ne kadar?</strong> Son on iki ayın enflasyon oranıyla karşılaştırmadan bir zammın yeterli olup olmadığı anlaşılamaz.</li>
</ol>
${kunye(B)}
${digerYazilar(B, yazi.yol)}`,
  };
}

function rehberAnaSayfa(B) {
  const { u } = B;
  return {
    yol: KOK,
    baslik: `Maaş ve Bordro Rehberi ${B.yil}`,
    aciklama: `Bordro nasıl okunur, net maaş yıl içinde neden düşer, brüt ve net sözleşmenin farkı nedir, işten ayrılırken hangi haklar doğar? Örnek hesaplarla anlatan rehber yazıları.`,
    icerik: `<h1>Maaş ve bordro rehberi</h1>
<p class="giris">Hesaplayıcılar bir rakam verir; bu yazılar o rakamın nereden geldiğini anlatır. Her yazıdaki örnekler ${B.yil} yılının resmî parametreleriyle hesaplanır ve parametreler değiştiğinde kendiliğinden güncellenir.</p>
<ul class="izgara genis">${YAZILAR.map((y) => `<li><a href="${u(y.yol)}">${y.ad}<small>${y.ozet}</small></a></li>`).join('')}</ul>
<h2>Nereden başlamalı?</h2>
<p>Bordronuzu ilk kez inceliyorsanız <a href="${u(YAZILAR[0].yol)}">bordro nasıl okunur?</a> yazısıyla başlayın; ardından maaşınızın yıl içinde neden değiştiğini <a href="${u(YAZILAR[1].yol)}">net maaş yıl içinde neden düşer?</a> yazısında bulursunuz. İş değiştirmeyi düşünüyorsanız <a href="${u(YAZILAR[2].yol)}">brüt mü, net mi?</a> ve <a href="${u(YAZILAR[3].yol)}">işten ayrılırken hangi haklar doğar?</a> yazıları işinize yarar. Zam döneminde ise <a href="${u(YAZILAR[4].yol)}">zam döneminde maaş hesabı</a> yazısına bakın.</p>
<p>Hesap yapmak için <a href="${u('/araclar/')}">bütün araçların listesine</a> gidebilirsiniz.</p>`,
  };
}

export function uret(B) {
  return [
    rehberAnaSayfa(B),
    ...YAZILAR.map((yazi) => ({ yol: yazi.yol, kirinti: KIRINTI, ...yazi.uret(B, yazi) })),
  ];
}
