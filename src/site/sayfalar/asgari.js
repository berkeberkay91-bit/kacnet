// Asgari ücret, zam senaryoları ve gelir vergisi dilimleri sayfaları.
import { yillikBordro, ayHesapla, asgariUcret, yuvarla, AYLAR } from '../../ortak/bordro.js';
import { issizlikOdenegi } from '../../ortak/tazminat.js';
import { tl, tam, sayi, yuzde, tarihYaz } from '../../ortak/bicim.js';
import { ozetKartlari, maliyetTablosu, dokumTablosu } from '../../ortak/gorunum.js';
import { ZAM_ORANLARI, zamYolu, brutYolu } from '../tutarlar.js';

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
  return `<h2>${a.yil} asgari ücreti ne kadar oldu?</h2>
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
  const destek = p.asgariUcretDestegi
    ? `<p>Koşulları sağlayan işverenlere ${yil} yılında çalışan başına aylık ${tl(p.asgariUcretDestegi)} asgari ücret desteği verilir; destek yukarıdaki tabloya dâhil değildir.</p>`
    : '';
  return {
    yol: '/asgari-ucret/',
    kurlu: true,
    baslik: `Asgari Ücret ${yil} Ne Kadar? Net, Brüt Hesaplama ve Zam`,
    aciklama: `${yil} asgari ücreti net ${tl(au.net)}, brüt ${tl(au.brut)}. Kesintiler, işverene maliyet, günlük ve saatlik asgari ücret, döviz karşılığı ve yıllara göre asgari ücret tablosu.`,
    alternatif: { en: '/en/turkey-minimum-wage/' },
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Asgari ücret <span class="yil">${yil}</span>: net, brüt ve işverene maliyeti</h1>
<p class="yanit"><strong>${yil} yılında net asgari ücret ${tl(au.net)}, brüt asgari ücret ${tl(au.brut)}'dir.</strong> Asgari ücret gelir vergisinden ve damga vergisinden istisna olduğu için net tutar yıl boyunca değişmez. Bir asgari ücretlinin işverene aylık maliyeti teşviksiz ${tl(ilk.maliyet)}'dir.</p>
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
      aciklananAsgari(B.S.P, p, yil)
        ? aciklananBolumu(B, aciklananAsgari(B.S.P, p, yil))
        : `<h2>${yil + 1} asgari ücreti ne kadar olacak?</h2>
<p>${yil + 1} asgari ücreti ${tarihYaz(B.S.P.surum)} itibarıyla açıklanmadı; açıklandığında bu sayfa güncellenecektir. O zamana kadar farklı zam oranlarında net ve brüt asgari ücretin ne olacağını <a href="${u(SENARYO_YOLU)}">${yil + 1} asgari ücret zam senaryoları</a> sayfasında görebilirsiniz.</p>`
    }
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
    return `<tr><th scope="row"><a href="${u(zamYolu(n))}">%${n}</a></th><td>${sayi(s.au.brut)}</td><td class="net">${sayi(s.au.net)}</td><td>${sayi(s.au.net - bugun.net)}</td><td>${sayi(s.kayit.maliyet)}</td></tr>`;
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
<p>Bugünkü tutarlar ve kesinti dökümü için <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasına bakın. Kendi maaşınıza zam hesaplamak için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracını kullanın.</p>`,
  };
}

function senaryoSayfasi(B, n) {
  const { p, yil, u } = B;
  const hedef = yil + 1;
  const s = senaryo(p, n);
  const { bugun, au, kayit, ps } = s;
  const bugunKayit = ayHesapla(p, 12, bugun.brut).kayit;
  const io = (pp, a) => issizlikOdenegi(pp, { ortalamaBrut: a.brut * 10, primGun: 600 }).net;
  const satir = (ad, eski, yeni) => `<tr><th scope="row">${ad}</th><td>${sayi(eski)}</td><td class="net">${sayi(yeni)}</td><td>${sayi(yeni - eski)}</td></tr>`;
  const komsu = ZAM_ORANLARI.filter((x) => x !== n && Math.abs(x - n) <= 4);
  const netArtis = au.net - bugun.net;
  const acik = aciklananAsgari(B.S.P, p, yil);
  return {
    yol: zamYolu(n),
    baslik: `Asgari Ücrete Yüzde ${n} Zam Gelirse Ne Kadar Olur? (${hedef})`,
    aciklama: `Asgari ücrete %${n} zam yapılırsa ${hedef} net asgari ücreti ${tl(au.net)}, brüt asgari ücret ${tl(au.brut)} olur. Aylık net artış ${tl(netArtis)}; işverene maliyet ${tl(kayit.maliyet)}.`,
    kirinti: [['/asgari-ucret/', `Asgari ücret ${yil}`], [SENARYO_YOLU, `${hedef} zam senaryoları`]],
    icerik: `<h1>Asgari ücrete %${n} zam gelirse ne kadar olur?</h1>
<p class="yanit"><strong>Asgari ücrete %${n} zam yapılırsa net asgari ücret ${tl(au.net)}, brüt asgari ücret ${tl(au.brut)} olur.</strong> Bugünkü net asgari ücret ${tl(bugun.net)} olduğuna göre bu, aylık ${tl(netArtis)}, yıllık ${tl(netArtis * 12)} net artış demektir.</p>
<p class="uyari">${
      acik
        ? `${hedef} asgari ücreti net ${tl(acik.au.net)}, brüt ${tl(acik.au.brut)} olarak açıklandı (zam oranı ${yuzde(acik.oran)}); ayrıntılar <a href="${u('/asgari-ucret/')}">asgari ücret</a> sayfasındadır. Bu sayfa, zam %${n} olsaydı tutarın ne olacağını gösteren bir senaryodur.`
        : `Bu bir senaryodur; ${hedef} asgari ücreti ${tarihYaz(B.S.P.surum)} itibarıyla açıklanmadı.`
    } Hesap, ${yil} yılında geçerli kesinti oranlarının ve asgari ücretin gelir ve damga vergisi istisnasının ${hedef} yılında da sürdüğü varsayımına dayanır. Resmî tutar günlük brüt ücret üzerinden belirlendiği için birkaç lira farklı çıkabilir.</p>
${ozetKartlari([
      { etiket: `%${n} zamlı net`, deger: tl(au.net), vurgu: true },
      { etiket: `%${n} zamlı brüt`, deger: tl(au.brut) },
      { etiket: 'Aylık net artış', deger: tl(netArtis) },
      { etiket: 'İşverene maliyet', deger: tl(kayit.maliyet), not: 'teşviksiz, aylık' },
    ])}
<h2>Bugünkü asgari ücretle karşılaştırma</h2>
<div class="tablo-kap"><table class="tablo"><thead><tr><th scope="col">Kalem</th><th scope="col">Bugün (${yil})</th><th scope="col">%${n} zamla</th><th scope="col">Fark</th></tr></thead><tbody>
${satir('Brüt asgari ücret', bugun.brut, au.brut)}
${satir(`SGK işçi payı (${yuzde(p.sgk.isciOran)})`, bugun.sgk, au.sgk)}
${satir(`İşsizlik sigortası işçi payı (${yuzde(p.sgk.isciIssizlikOran)})`, bugun.issizlik, au.issizlik)}
${satir('Net asgari ücret', bugun.net, au.net)}
${satir('İşverene maliyet (teşviksiz)', bugunKayit.maliyet, kayit.maliyet)}
${Object.keys(kayit.tesvik).map((ad) => satir(`İşverene maliyet (${sayi(kayit.tesvik[ad].puan * 100).replace(',00', '')} puan teşvikli)`, bugunKayit.tesvik[ad].maliyet, kayit.tesvik[ad].maliyet)).join('\n')}
${satir('Günlük brüt asgari ücret', yuvarla(bugun.brut / 30), yuvarla(au.brut / 30))}
${satir('Saatlik brüt asgari ücret', yuvarla(bugun.brut / 225), yuvarla(au.brut / 225))}
${satir('SGK prime esas kazanç tavanı', bugun.sgkTavani, au.sgkTavani)}
${satir('İşsizlik maaşı üst sınırı (net)', io(p, bugun), io(ps, au))}
</tbody></table></div>
<p class="not">Tutarlar TL'dir. Asgari ücrete bağlı tutarlar (prim tavanı, işsizlik maaşı sınırı) asgari ücretle birlikte aynı oranda artar.</p>
<h2>Diğer zam oranları</h2>
<ul class="izgara">${komsu.map((x) => `<li><a href="${u(zamYolu(x))}">%${x} zam<small>net ${tl(senaryo(p, x).au.net)}</small></a></li>`).join('')}</ul>
<p><a href="${u(SENARYO_YOLU)}">Bütün zam senaryolarını tek tabloda görün →</a></p>`,
  };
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
      const baglanti = B.brutOzet.has(brut) ? `<a href="${u(brutYolu(brut))}">${tam(brut)} TL</a>` : `${tam(brut)} TL`;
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
<p>Kendi maaşınızın aydan aya netini görmek için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın.</p>`,
  };
}

export function uret(B) {
  return [asgariSayfasi(B), senaryoMerkezi(B), ...ZAM_ORANLARI.map((n) => senaryoSayfasi(B, n)), dilimlerSayfasi(B)];
}
