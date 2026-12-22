// Asgari ücret, zam senaryoları ve gelir vergisi dilimleri sayfaları.
import { yillikBordro, ayHesapla, asgariUcret, yuvarla, AYLAR } from '../../ortak/bordro.js';
import { issizlikOdenegi } from '../../ortak/tazminat.js';
import { tl, tam, sayi, yuzde, tarihYaz } from '../../ortak/bicim.js';
import { ozetKartlari, maliyetTablosu, dokumTablosu } from '../../ortak/gorunum.js';
import { ZAM_ORANLARI, brutYolu } from '../tutarlar.js';

const SENARYO_YOLU = '/asgari-ucret-zam-senaryolari/';
const usd = (x) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);

/** Yıl sonunda geçerli brüt asgari ücrete yüzde zam uygulanmış parametre kümesi. */
function senaryo(p, oran) {
  const bugun = asgariUcret(p, 12);
  const ps = { ...p, asgariUcret: [{ ay: 1, brut: yuvarla(bugun.brut * (1 + oran / 100)) }] };
  const au = asgariUcret(ps, 1);
  return { ps, au, kayit: ayHesapla(ps, 1, au.brut).kayit, bugun };
}

/**
 * Gelecek yılın asgari ücreti açıklanmış ama yıl henüz dönmemişse açıklanan tutarın hesabını verir.
 * Asgari ücret gelir ve damga vergisinden istisna olduğu için neti vergi dilimlerine bağlı değildir;
 * bu yüzden yeni yılın dilimleri yayımlanmadan da doğru hesaplanır. Açıklanmadıysa null döner.
 */
export function aciklananAsgari(P, p, yil) {
  const s = P.sonrakiYil;
  if (!s || !(s.asgariBrut > 0) || s.yil !== yil + 1) return null;
  const bugun = asgariUcret(p, 12);
  const ps = { ...p, asgariUcret: [{ ay: 1, brut: s.asgariBrut }] };
  const au = asgariUcret(ps, 1);
  return {
    yil: s.yil,
    au,
    kayit: ayHesapla(ps, 1, au.brut).kayit,
    oran: Math.round((au.brut / bugun.brut - 1) * 10000) / 10000,
    netArtis: yuvarla(au.net - bugun.net),
    tarih: s.aciklanmaTarihi,
    kaynak: s.kaynak,
  };
}

function aciklananBolumu(B, a) {
  const { p, yil } = B;
  return `<h2 id="yeni-yil">${a.yil} asgari ücreti ne kadar oldu?</h2>
<p class="yanit"><strong>${a.yil} yılı asgari ücreti net ${tl(a.au.net)}, brüt ${tl(a.au.brut)} olarak açıklandı.</strong> ${yil} yılındaki tutara göre artış ${yuzde(a.oran)} oranındadır; net asgari ücret aylık ${tl(a.netArtis)} artar. Yeni tutar 1 Ocak ${a.yil} tarihinden itibaren geçerlidir.</p>
${dokumTablosu([
    [`${a.yil} brüt asgari ücret`, tl(a.au.brut)],
    [`SGK işçi payı (${yuzde(p.sgk.isciOran)})`, `− ${tl(a.au.sgk)}`],
    [`İşsizlik sigortası işçi payı (${yuzde(p.sgk.isciIssizlikOran)})`, `− ${tl(a.au.issizlik)}`],
    [`${a.yil} net asgari ücret`, tl(a.au.net), 'toplam'],
    ['İşverene maliyet (teşviksiz, yürürlükteki prim oranlarıyla)', tl(a.kayit.maliyet)],
  ])}
<p class="not">${a.kaynak ? `Kaynak: <a href="${a.kaynak}" rel="nofollow noopener">resmî açıklama</a>${a.tarih ? ` (${tarihYaz(a.tarih)})` : ''}. ` : ''}${a.yil} yılının gelir vergisi dilimleri yayımlandığında bu sitedeki bütün maaş hesapları ${a.yil} yılına geçecektir; o zamana kadar diğer sayfalar ${yil} parametreleriyle hesaplar.</p>`;
}

function dovizBolumu(B, au, dil = 'tr') {
  const { kur } = B;
  if (!kur) return '';
  if (dil === 'en') {
    return `<h2>Minimum wage in US dollars and euros</h2>
${dokumTablosu([
      ['Net minimum wage', `${usd(au.net / kur.usd)} USD · ${usd(au.net / kur.eur)} EUR`],
      ['Gross minimum wage', `${usd(au.brut / kur.usd)} USD · ${usd(au.brut / kur.eur)} EUR`],
    ])}
<p class="not">Converted at the ${kur.kaynak} rate of ${tarihYaz(kur.tarih, 'en')}: 1 USD = ${usd(kur.usd)} TRY, 1 EUR = ${usd(kur.eur)} TRY. Updated automatically.</p>`;
  }
  return `<h2>Asgari ücret kaç dolar, kaç euro?</h2>
${dokumTablosu([
    ['Net asgari ücret', `${usd(au.net / kur.usd)} dolar · ${usd(au.net / kur.eur)} euro`],
    ['Brüt asgari ücret', `${usd(au.brut / kur.usd)} dolar · ${usd(au.brut / kur.eur)} euro`],
  ])}
<p class="not">${kur.kaynak} ${tarihYaz(kur.tarih)} tarihli kuruyla hesaplanmıştır: 1 dolar = ${usd(kur.usd)} TL, 1 euro = ${usd(kur.eur)} TL. Bu bölüm otomatik güncellenir.</p>`;
}

export function gecmisTablosu(B, dil = 'tr') {
  const { gecmis } = B;
  if (!gecmis) return '';
  const tr = dil === 'tr';
  const f = tr ? sayi : (x) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
  const satirlar = gecmis.donemler
    .map((d, i) => {
      const onceki = gecmis.donemler[i - 1];
      const artis = onceki ? yuzde(d.brut / onceki.brut - 1, dil) : '—';
      const donem = tr ? d.donem : d.donem.replace('Ocak–Haziran', 'Jan–Jun').replace('Temmuz–Aralık', 'Jul–Dec');
      return `<tr><th scope="row">${donem}</th><td>${f(d.brut)}</td><td class="net">${f(d.net)}</td><td>${artis}</td></tr>`;
    })
    .reverse()
    .join('');
  return `<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">${tr ? 'Dönem' : 'Period'}</th><th scope="col">${tr ? 'Brüt' : 'Gross'}</th><th scope="col">${tr ? 'Net' : 'Net'}</th><th scope="col">${tr ? 'Brüt artış' : 'Gross increase'}</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">${
    tr
      ? `${gecmis.not} Kaynak: <a href="${gecmis.kaynak.url}" rel="nofollow noopener">${gecmis.kaynak.ad}</a>.`
      : `Net figures for 2016–2021 include the minimum living allowance for a single employee, which was abolished in 2022. Source: <a href="${gecmis.kaynak.url}" rel="nofollow noopener">Ministry of Labour and Social Security</a>.`
  }</p>`;
}

function asgariSayfasi(B) {
  const { p, yil, u } = B;
  const au = asgariUcret(p, 1);
  const ilk = yillikBordro(p, au.brut).aylar[0];
  const alt = issizlikOdenegi(p, { ortalamaBrut: au.brut, primGun: 600 });
  const ust = issizlikOdenegi(p, { ortalamaBrut: au.brut * 10, primGun: 600 });
  const acik = aciklananAsgari(B.S.P, p, yil);
  const destek = p.asgariUcretDestegi
    ? `<p>Koşulları sağlayan işverenlere ${yil} yılında çalışan başına aylık ${tl(p.asgariUcretDestegi)} asgari ücret desteği verilir; destek yukarıdaki tabloya dâhil değildir.</p>`
    : '';
  return {
    yol: '/asgari-ucret/',
    kurlu: true,
    baslik: acik ? `Asgari Ücret ${acik.yil} ve ${yil}: Net, Brüt ve Zam Oranı` : `Asgari Ücret ${yil} Ne Kadar? Net, Brüt Hesaplama ve Zam`,
    aciklama: `${acik ? `${acik.yil} asgari ücreti net ${tl(acik.au.net)}, brüt ${tl(acik.au.brut)} olarak açıklandı. ` : ''}${yil} asgari ücreti net ${tl(au.net)}, brüt ${tl(au.brut)}. Kesintiler, işverene maliyet, günlük ve saatlik asgari ücret, döviz karşılığı ve yıllara göre asgari ücret tablosu.`,
    alternatif: { en: '/en/turkey-minimum-wage/' },
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Asgari ücret <span class="yil">${yil}</span>: net, brüt ve işverene maliyeti</h1>
<p class="yanit"><strong>${yil} yılında net asgari ücret ${tl(au.net)}, brüt asgari ücret ${tl(au.brut)}'dir.</strong> Asgari ücret gelir vergisinden ve damga vergisinden istisna olduğu için net tutar yıl boyunca değişmez. Bir asgari ücretlinin işverene aylık maliyeti teşviksiz ${tl(ilk.maliyet)}'dir.</p>
${acik ? `<p class="yanit"><strong>1 Ocak ${acik.yil}'den itibaren net asgari ücret ${tl(acik.au.net)}, brüt asgari ücret ${tl(acik.au.brut)} olacak</strong> (zam ${yuzde(acik.oran)}). <a href="#yeni-yil">${acik.yil} kesintileri ve işverene maliyeti ↓</a></p>` : ''}
${ozetKartlari([
      { etiket: 'Net asgari ücret', deger: tl(au.net), vurgu: true },
      { etiket: 'Brüt asgari ücret', deger: tl(au.brut) },
      { etiket: 'İşverene maliyet', deger: tl(ilk.maliyet), not: 'teşviksiz, aylık' },
      { etiket: 'Günlük brüt', deger: tl(au.brut / 30) },
    ])}
<h2>Asgari ücretten yapılan kesintiler</h2>
${dokumTablosu([
      ['Brüt asgari ücret', tl(au.brut)],
      [`SGK işçi payı (${yuzde(p.sgk.isciOran)})`, `− ${tl(au.sgk)}`],
      [`İşsizlik sigortası işçi payı (${yuzde(p.sgk.isciIssizlikOran)})`, `− ${tl(au.issizlik)}`],
      ['Gelir vergisi (istisna)', tl(0)],
      ['Damga vergisi (istisna)', tl(0)],
      ['Net asgari ücret', tl(au.net), 'toplam'],
    ])}
<h2>Asgari ücretin işverene maliyeti</h2>
${maliyetTablosu(p, ilk)}
${destek}
<h2>Günlük ve saatlik asgari ücret</h2>
${dokumTablosu([
      ['Günlük brüt (aylık ÷ 30)', tl(au.brut / 30)],
      ['Günlük net (aylık ÷ 30)', tl(au.net / 30)],
      ['Saatlik brüt (aylık ÷ 225)', tl(au.brut / 225)],
      ['Saatlik net (aylık ÷ 225)', tl(au.net / 225)],
    ])}
<h2>Asgari ücrete bağlı diğer tutarlar</h2>
${dokumTablosu([
      ['SGK prime esas kazanç alt sınırı (aylık)', tl(au.brut)],
      ['SGK prime esas kazanç üst sınırı (aylık)', tl(au.sgkTavani)],
      [`<a href="${u('/issizlik-maasi-hesaplama/')}">İşsizlik maaşı</a> — asgari ücretli için (net)`, tl(alt.net)],
      ['İşsizlik maaşı — üst sınır (net)', tl(ust.net)],
    ])}
${dovizBolumu(B, au)}
${
      acik
        ? aciklananBolumu(B, acik)
        : `<h2>${yil + 1} asgari ücreti ne kadar olacak?</h2>
<p>${yil + 1} asgari ücreti ${tarihYaz(B.S.P.surum)} itibarıyla açıklanmadı; açıklandığında bu sayfa güncellenecektir. O zamana kadar farklı zam oranlarında net ve brüt asgari ücretin ne olacağını <a href="${u(SENARYO_YOLU)}">${yil + 1} asgari ücret zam senaryoları</a> sayfasında görebilirsiniz.</p>`
    }
<h2>Asgari ücret nasıl belirlenir?</h2>
<p>Asgari ücreti; işçi, işveren ve hükûmet temsilcilerinden beşer üyeyle, toplam on beş kişiden oluşan Asgari Ücret Tespit Komisyonu belirler. Komisyonun kararı Resmî Gazete'de yayımlanır ve kesindir. Belirlenen tutar bütün sektörler ve bütün yaş grupları için aynıdır; iş sözleşmesiyle ya da toplu iş sözleşmesiyle asgari ücretin altında ücret kararlaştırılamaz.</p>
<h2>Asgari ücretten neden vergi kesilmiyor?</h2>
<p>2022 yılından itibaren asgari ücret gelir vergisinden ve damga vergisinden istisnadır. Bu yüzden asgari ücretlinin bordrosunda yalnızca iki kesinti bulunur: ${yuzde(p.sgk.isciOran)} SGK işçi payı (${tl(au.sgk)}) ve ${yuzde(p.sgk.isciIssizlikOran)} işsizlik sigortası işçi payı (${tl(au.issizlik)}). Net tutar yılın her ayında aynıdır; on iki ayda toplam ${tl(au.net * 12)} eder. Aynı uygulama nedeniyle asgari geçim indirimi (AGİ) kaldırılmıştır; medeni durum ve çocuk sayısı net asgari ücreti değiştirmez.</p>
<h2>Asgari ücret, daha yüksek maaş alanları nasıl etkiler?</h2>
<ul>
<li><strong>Vergi istisnası herkese uygulanır.</strong> Ücreti ne olursa olsun her çalışanın maaşının asgari ücrete kadar olan kısmı vergiden istisnadır; asgari ücret arttığında brütü değişmeyen çalışanın da neti artar.</li>
<li><strong>SGK prim tavanı asgari ücrete bağlıdır.</strong> Prime esas kazancın üst sınırı brüt asgari ücretin ${p.sgk.tavanCarpani} katıdır (${tl(au.sgkTavani)}).</li>
<li><strong>İşsizlik maaşının alt ve üst sınırı asgari ücretle birlikte değişir.</strong> Ayrıntısı <a href="${u('/issizlik-maasi-hesaplama/')}">işsizlik maaşı hesaplama</a> sayfasındadır.</li>
</ul>
<p>Kendi maaşınızın netini görmek için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını, istisnanın aylık tutarlarını görmek için <a href="${u('/gelir-vergisi-dilimleri/')}">gelir vergisi dilimleri</a> sayfasını kullanın.</p>
<h2>Yıllara göre asgari ücret</h2>
${gecmisTablosu(B)}`,
  };
}

function senaryoMerkezi(B) {
  const { p, yil, u } = B;
  const hedef = yil + 1;
  const bugun = asgariUcret(p, 12);
  const acik = aciklananAsgari(B.S.P, p, yil);
  const satirlar = ZAM_ORANLARI.map((n) => {
    const s = senaryo(p, n);
    return `<tr><th scope="row">%${n}</th><td>${sayi(s.au.brut)}</td><td class="net">${sayi(s.au.net)}</td><td>${sayi(s.au.net - bugun.net)}</td><td>${sayi(s.kayit.maliyet)}</td></tr>`;
  }).join('');
  return {
    yol: SENARYO_YOLU,
    baslik: `${hedef} Asgari Ücret Zam Senaryoları: Yüzde Kaç Zamda Kaç TL?`,
    aciklama: `${hedef} asgari ücreti için zam senaryoları: %10 ile %60 arasındaki her zam oranında net ve brüt asgari ücret, aylık net artış ve işverene maliyet tablosu.`,
    kirinti: [['/asgari-ucret/', `Asgari ücret ${yil}`]],
    icerik: `<h1>${hedef} asgari ücret zam senaryoları</h1>
<p class="yanit">${
      acik
        ? `<strong>${hedef} asgari ücreti açıklandı: net ${tl(acik.au.net)}, brüt ${tl(acik.au.brut)} (zam oranı ${yuzde(acik.oran)}).</strong> Ayrıntılar <a href="${u('/asgari-ucret/')}">asgari ücret</a> sayfasındadır. Aşağıdaki tablo, ${yil} yılı brüt asgari ücretine (${tl(bugun.brut)}) %10 ile %60 arasında zam yapılması hâlinde tutarın ne olacağını karşılaştırma amacıyla gösterir.`
        : `<strong>${hedef} asgari ücreti ${tarihYaz(B.S.P.surum)} itibarıyla açıklanmadı.</strong> Aşağıdaki tablo, bugünkü brüt asgari ücrete (${tl(bugun.brut)}) %10 ile %60 arasında zam yapılması hâlinde net ve brüt asgari ücretin ne olacağını gösterir.`
    }</p>
<p class="uyari">Tablodaki rakamlar resmî değildir. ${yil} yılında geçerli kesinti oranlarının ve asgari ücretin gelir ve damga vergisi istisnasının ${hedef} yılında da sürdüğü varsayımıyla hesaplanmıştır. Resmî tutar günlük brüt ücret üzerinden belirlendiği için birkaç lira farklı çıkabilir.</p>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Zam oranı</th><th scope="col">Brüt</th><th scope="col">Net</th><th scope="col">Aylık net artış</th><th scope="col">İşverene maliyet</th></tr></thead><tbody>${satirlar}</tbody></table></div>
<p class="not">Tutarlar TL'dir. İşverene maliyet, teşviksiz aylık tutardır. Bugünkü net asgari ücret ${tl(bugun.net)}'dir.</p>
<h2>Senaryolar nasıl hesaplanıyor?</h2>
<p>Yeni brüt asgari ücret, bugünkü brüt tutarın zam oranı kadar artırılmasıyla bulunur. Brüt tutardan ${yuzde(p.sgk.isciOran)} SGK işçi payı ve ${yuzde(p.sgk.isciIssizlikOran)} işsizlik sigortası işçi payı düşülür; asgari ücret gelir vergisinden ve damga vergisinden istisna olduğu için başka kesinti yapılmaz. Bu nedenle net asgari ücret, brüt tutarın ${yuzde(1 - p.sgk.isciOran - p.sgk.isciIssizlikOran)}'idir.</p>
<h2>Tablo nasıl okunur?</h2>
<p>Her satır, o zam oranı gerçekleşirse ortaya çıkacak tutarları gösterir. <strong>Aylık net artış</strong>, asgari ücretlinin eline her ay bugüne göre fazladan geçecek tutardır. <strong>İşverene maliyet</strong> ise brüt ücrete SGK ve işsizlik sigortası işveren paylarının eklenmesiyle bulunur; işverenin bir asgari ücretli için ödeyeceği aylık toplamı gösterir. Örneğin zam %30 olursa net asgari ücret ${tl(senaryo(p, 30).au.net)}, işverene maliyet ${tl(senaryo(p, 30).kayit.maliyet)} olur.</p>
<h2>Asgari ücret zammı kimleri etkiler?</h2>
<p>Zam yalnızca asgari ücretlileri ilgilendirmez. Maaşın asgari ücrete kadar olan kısmı vergiden istisna olduğu için asgari ücret arttığında bütün ücretlilerin vergi istisnası büyür. SGK prim tavanı, işsizlik maaşının alt ve üst sınırı da asgari ücrete bağlı olarak yükselir. Bunların ayrıntısını <a href="${u('/rehber/zam-donemi-rehberi/')}">zam döneminde maaş hesabı</a> rehberinde anlattık.</p>
<p>Bugünkü tutarlar ve kesinti dökümü için <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasına bakın. Kendi maaşınıza zam hesaplamak için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracını kullanın.</p>`,
  };
}

/** 60.000 TL brüt maaşta ilk dilim değişiminin nete etkisi (cümle). */
function dilimOrnegi(B) {
  const { p } = B;
  const brut = 60000;
  const b = yillikBordro(p, brut);
  const i = b.aylar.findIndex((a, k) => k > 0 && a.dilim !== b.aylar[k - 1].dilim);
  if (i < 0) return `${tam(brut)} TL brüt maaş yıl boyunca ilk dilimde kalır; net maaş değişmez.`;
  const once = b.aylar[i - 1];
  const sonra = b.aylar[i];
  return `${tam(brut)} TL brüt maaş alan bir çalışanın kümülatif matrahı ${AYLAR[sonra.ay - 1]} ayında ${tam(p.gelirVergisi[0].ust)} TL'yi aşar. O ay ödenen gelir vergisi ${tl(once.gv)} tutarından ${tl(sonra.gv)} tutarına çıkar ve net maaş ${tl(once.net)} tutarından ${tl(sonra.net)} tutarına iner. Dilime girilen ay matrahın yalnızca bir bölümü üst orandan vergilendirildiği için düşüş bir sonraki ay daha da büyür.`;
}

function dilimlerSayfasi(B) {
  const { p, yil, u } = B;
  const d = p.gelirVergisi;
  const au = asgariUcret(p, 1);
  let alt = 0;
  let biriken = 0;
  const dilimSatirlari = d
    .map((x) => {
      const ust = x.ust;
      const aralik = ust === null ? `${tam(alt)} TL'den fazlası` : `${tam(alt)} – ${tam(ust)} TL`;
      if (ust !== null) biriken += (ust - alt) * x.oran;
      const satir = `<tr><th scope="row">${aralik}</th><td>${yuzde(x.oran)}</td><td>${ust === null ? '—' : sayi(biriken)}</td></tr>`;
      alt = ust ?? alt;
      return satir;
    })
    .join('');

  const ornekler = [40000, 50000, 60000, 75000, 100000, 125000, 150000, 200000, 250000, 300000, 400000, 500000];
  const ustOranlar = d.slice(1).map((x) => x.oran);
  const girisSatirlari = ornekler
    .map((brut) => {
      const b = yillikBordro(p, brut);
      const hucreler = ustOranlar.map((oran) => {
        const ay = b.aylar.find((a) => a.dilim >= oran);
        return `<td>${ay ? AYLAR[ay.ay - 1] : '—'}</td>`;
      });
      const baglanti = B.brutSayfaVar.has(brut) ? `<a href="${u(brutYolu(brut))}">${tam(brut)} TL</a>` : `${tam(brut)} TL`;
      return `<tr><th scope="row">${baglanti}</th>${hucreler.join('')}</tr>`;
    })
    .join('');

  const istisna = yillikBordro(p, au.brut).aylar;
  const istisnaSatirlari = istisna.map((a) => `<tr><th scope="row">${AYLAR[a.ay - 1]}</th><td>${sayi(a.gvIstisna)}</td><td>${sayi(a.dvIstisna)}</td></tr>`).join('');

  return {
    yol: '/gelir-vergisi-dilimleri/',
    baslik: `Gelir Vergisi Dilimleri ${yil} (Ücret Gelirleri)`,
    aciklama: `${yil} yılı ücret gelirleri için gelir vergisi dilimleri ve oranları, hangi brüt maaşın hangi ay üst dilime girdiği ve asgari ücret vergi istisnasının aylık tutarları.`,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Gelir vergisi dilimleri <span class="yil">${yil}</span></h1>
<p class="giris">${yil} yılında ücret gelirlerine uygulanan gelir vergisi tarifesi, bir maaşın hangi ay üst dilime girdiği ve asgari ücret istisnasının aylık tutarları.</p>
<h2>${yil} gelir vergisi tarifesi (ücret gelirleri)</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Kümülatif matrah</th><th scope="col">Oran</th><th scope="col">Dilim sonunda biriken vergi</th></tr></thead><tbody>${dilimSatirlari}</tbody></table></div>
<p class="not">Ücret dışındaki gelirlerde üçüncü dilimin üst sınırı farklıdır; bu tablo yalnızca ücret gelirleri içindir.</p>
<h2>Vergi dilimi nasıl işler?</h2>
<p>Gelir vergisi matrahı, brüt maaştan SGK işçi payı ile işsizlik sigortası işçi payı düşülerek bulunur. Bu matrah her ay bir öncekilere eklenir. Yılbaşından beri biriken toplam bir dilim sınırını aştığında yalnızca <strong>aşan kısım</strong> üst oranla vergilendirilir; daha önce kazanılan kısmın vergisi değişmez. Yeni yılda birikim sıfırlanır ve herkes yeniden ilk dilimden başlar.</p>
<h2>Hangi brüt maaş hangi ay üst dilime girer?</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Brüt maaş</th>${ustOranlar.map((o) => `<th scope="col">${yuzde(o)} dilimi</th>`).join('')}</tr></thead><tbody>${girisSatirlari}</tbody></table></div>
<p class="not">Brüt maaşın yıl boyunca sabit kaldığı varsayılmıştır. “—” işareti, o dilime yıl içinde girilmediğini gösterir.</p>
<h2>Asgari ücret vergi istisnasının aylık tutarları (${yil})</h2>
<p>Bütün ücretlilerde, maaşın asgari ücrete isabet eden kısmının gelir vergisi ve damga vergisi alınmaz. Düşülen tutar, asgari ücretin kendi kümülatif matrahı üst dilime girdikçe artar:</p>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Ay</th><th scope="col">Gelir vergisi istisnası</th><th scope="col">Damga vergisi istisnası</th></tr></thead><tbody>${istisnaSatirlari}</tbody></table></div>
<h2>Dilim değişince net maaş ne kadar düşer?</h2>
<p>${dilimOrnegi(B)}</p>
<p>Kendi maaşınızın aydan aya netini görmek için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın. Konunun örnekli anlatımı <a href="${u('/rehber/net-maas-neden-duser/')}">net maaş yıl içinde neden düşer?</a> rehberindedir.</p>`,
  };
}

export function uret(B) {
  return [asgariSayfasi(B), senaryoMerkezi(B), dilimlerSayfasi(B)];
}
