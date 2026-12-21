// Kıdem, ihbar, işsizlik maaşı ve fazla mesai araç sayfaları.
import { asgariUcret } from '../../ortak/bordro.js';
import { issizlikOdenegi, sureHesapla, kidemTazminati, ihbarTazminati, fazlaMesai } from '../../ortak/tazminat.js';
import { tl, tam, yuzde, binde, tarihYaz } from '../../ortak/bicim.js';
import { kidemSonucu, ihbarSonucu, issizlikSonucu, mesaiSonucu, dokumTablosu } from '../../ortak/gorunum.js';

const alan = (etiket, girdi) => `<label class="alan"><span>${etiket}</span>${girdi}</label>`;
const tarih = (ad, deger) => `<input type="date" name="${ad}" value="${deger}" required>`;
const tutar = (ad, deger) => `<input name="${ad}" inputmode="decimal" autocomplete="off" value="${deger}" required>`;

function kidemSayfasi(B) {
  const { p, yil, u } = B;
  const giris = `${yil - 4}-03-01`;
  const cikis = `${yil}-12-01`;
  const sure = sureHesapla(giris, cikis);
  const ornek = kidemTazminati(p, { brut: 60000, sure });
  const tavanli = kidemTazminati(p, { brut: 120000, sure });
  return {
    yol: '/kidem-tazminati-hesaplama/',
    baslik: `Kıdem Tazminatı Hesaplama ${yil} (Tavanlı, Net)`,
    aciklama: `İşe giriş ve çıkış tarihinizi, brüt ücretinizi yazın; ${yil} kıdem tazminatı tavanı uygulanmış brüt ve net kıdem tazminatınızı hesaplayın.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Kıdem tazminatı hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">İşe giriş ve çıkış tarihlerinizi, giydirilmiş brüt ücretinizi yazın; tavan uygulanmış brüt ve net kıdem tazminatınızı hesaplayalım.</p>
<form class="hesap" data-arac="kidem" action="" method="get">
${alan('İşe giriş tarihi', tarih('giris', giris))}
${alan('İşten çıkış tarihi', tarih('cikis', cikis))}
${alan('Giydirilmiş brüt ücret (TL)', tutar('brut', '60.000'))}
<button type="submit">Hesapla</button>
</form>
<div id="sonuc" aria-live="polite">${kidemSonucu(p, yil, { giris, cikis, brut: 60000 })}</div>
<h2>Kıdem tazminatı nasıl hesaplanır?</h2>
<p>Kıdem tazminatı, çalışılan her tam yıl için 30 günlük giydirilmiş brüt ücret tutarındadır; bir yıldan artan süreler ay ve gün olarak oranlanır. Hesapta esas alınan ücret, çıkış tarihinde geçerli kıdem tazminatı tavanını aşamaz. Kıdem tazminatından yalnızca damga vergisi (${binde(p.damgaOrani)}) kesilir; gelir vergisi ve SGK primi kesilmez.</p>
<h2>${yil} kıdem tazminatı tavanı</h2>
${dokumTablosu(p.kidemTavani.map((k) => [k.ay === 1 ? `1 Ocak – 30 Haziran ${yil}` : `1 Temmuz – 31 Aralık ${yil}`, tl(k.tutar) + (k.gecici ? ' (geçici)' : '')]))}${
      p.kidemTavani.some((k) => k.gecici)
        ? `\n<p class="uyari">Bu dönemin kıdem tazminatı tavanı henüz açıklanmadı. Açıklanana kadar hesapta son açıklanan tavan kullanılır; yeni tavan dönemin ilk gününden itibaren geçerli olacağı için tavana takılan hesaplar değişebilir.</p>`
        : ''
    }
<p>Tavan, memur maaş katsayılarıyla birlikte yılda iki kez (Ocak ve Temmuz) güncellenir. Brüt ücreti tavanın üstünde olan çalışanın tazminatı tavan tutarı üzerinden hesaplanır.</p>
<h2>Giydirilmiş brüt ücret nedir?</h2>
<p>Çıplak brüt ücrete, düzenli ve süreklilik taşıyan para ve para ile ölçülebilen menfaatlerin (yemek ve yol yardımı, düzenli prim ve ikramiye, yakacak yardımı gibi) aylık karşılığı eklenerek bulunur. Bir defaya mahsus ödemeler ile fazla mesai ücreti hesaba katılmaz.</p>
<h2>Kimler kıdem tazminatı alabilir?</h2>
<ul>
<li>Aynı işverene bağlı olarak en az bir yıl çalışmış olmak gerekir.</li>
<li>İş sözleşmesini işverenin, ahlak ve iyi niyet kurallarına aykırılık dışındaki bir nedenle feshetmesi.</li>
<li>İşçinin sözleşmeyi haklı nedenle (sağlık nedenleri, ücretin ödenmemesi gibi) feshetmesi.</li>
<li>Askerlik, emeklilik (ya da yaş dışındaki emeklilik koşullarını tamamlama), kadın işçinin evlendikten sonra bir yıl içinde ayrılması ve işçinin ölümü.</li>
</ul>
<h2>Örnek hesap</h2>
<p>${tarihYaz(giris)} tarihinde işe başlayıp ${tarihYaz(cikis)} tarihinde ayrılan bir çalışanın kıdem süresi ${sure.yil} yıl ${sure.ay} ay${sure.gun ? ` ${sure.gun} gün` : ''} eder. Giydirilmiş brüt ücreti 60.000 TL ise hesap şöyle yapılır:</p>
${dokumTablosu([
      ['Hesaba esas ücret', tl(ornek.esas)],
      [`${sure.yil} tam yıl için`, tl(ornek.esas * sure.yil)],
      [`${sure.ay} ay için (ücret ÷ 12 × ay)`, tl((ornek.esas / 12) * sure.ay)],
      ['Brüt kıdem tazminatı', tl(ornek.brutTazminat)],
      [`Damga vergisi (${binde(p.damgaOrani)})`, `− ${tl(ornek.damga)}`],
      ['Net kıdem tazminatı', tl(ornek.net), 'toplam'],
    ])}
<p>Aynı süreyi 120.000 TL brüt ücretle çalışmış biri için hesap ücretin tamamı üzerinden yapılmaz: çıkış tarihindeki tavan ${tl(tavanli.tavan)} olduğu için tazminat bu tutar üzerinden hesaplanır ve net ${tl(tavanli.net)} olur.</p>
<h2>Sık sorulan sorular</h2>
<details><summary>İstifa eden çalışan kıdem tazminatı alır mı?</summary><p>Kural olarak hayır. Kendi isteğiyle ayrılan çalışan, ayrılışı yukarıda sayılan hâllerden birine (haklı nedenle fesih, askerlik, emeklilik koşullarının tamamlanması, kadın işçinin evlendikten sonra bir yıl içinde ayrılması) dayanmıyorsa kıdem tazminatı alamaz.</p></details>
<details><summary>Kıdem tazminatından hangi kesintiler yapılır?</summary><p>Yalnızca damga vergisi (${binde(p.damgaOrani)}) kesilir. Gelir vergisi ve SGK primi kesilmediği için brüt ile net tazminat arasındaki fark küçüktür.</p></details>
<details><summary>Bir yıldan az çalışan kıdem tazminatı alır mı?</summary><p>Hayır. Kıdem tazminatına hak kazanmak için aynı işverene bağlı olarak en az bir yıl çalışmış olmak gerekir. Bir yıl dolduktan sonraki süreler ay ve gün olarak hesaba katılır.</p></details>
<p>İhbar süresine uyulmadan çıkarılan çalışan ayrıca <a href="${u('/ihbar-tazminati-hesaplama/')}">ihbar tazminatına</a> hak kazanır. İşten ayrılırken doğan hakların tamamını <a href="${u('/rehber/isten-ayrilirken-haklar/')}">işten ayrılırken hangi haklar doğar?</a> rehberinde bulabilirsiniz.</p>
<p class="not">Sonuç bilgilendirme amaçlıdır; hak kazanma koşulları ve giydirilmiş ücretin kapsamı somut olaya göre değişebilir.</p>`,
  };
}

function ihbarSayfasi(B) {
  const { p, yil, u } = B;
  const giris = `${yil - 4}-03-01`;
  const cikis = `${yil}-12-01`;
  const oranlar = p.gelirVergisi.map((d) => d.oran);
  const sure = sureHesapla(giris, cikis);
  const ornek = ihbarTazminati(p, { brut: 60000, sure, gvOrani: oranlar[0] });
  return {
    yol: '/ihbar-tazminati-hesaplama/',
    baslik: `İhbar Tazminatı Hesaplama ${yil} (Net)`,
    aciklama: `Çalışma sürenize göre ihbar sürenizi ve ${yil} yılı brüt–net ihbar tazminatınızı hesaplayın. Gelir vergisi ve damga vergisi kesintileri dâhil.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>İhbar tazminatı hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">İşe giriş ve çıkış tarihlerinizi, giydirilmiş brüt ücretinizi yazın; ihbar sürenizi ve net ihbar tazminatınızı hesaplayalım.</p>
<form class="hesap" data-arac="ihbar" action="" method="get">
${alan('İşe giriş tarihi', tarih('giris', giris))}
${alan('İşten çıkış tarihi', tarih('cikis', cikis))}
${alan('Giydirilmiş brüt ücret (TL)', tutar('brut', '60.000'))}
${alan('Gelir vergisi diliminiz', `<select name="gvOrani">${oranlar.map((o) => `<option value="${o}">${yuzde(o)}</option>`).join('')}</select>`)}
<button type="submit">Hesapla</button>
</form>
<div id="sonuc" aria-live="polite">${ihbarSonucu(p, { giris, cikis, brut: 60000, gvOrani: oranlar[0] })}</div>
<h2>İhbar süreleri</h2>
${dokumTablosu([
      ['6 aydan az çalışma', '2 hafta'],
      ['6 ay – 1,5 yıl arası çalışma', '4 hafta'],
      ['1,5 yıl – 3 yıl arası çalışma', '6 hafta'],
      ['3 yıldan fazla çalışma', '8 hafta'],
    ])}
<p>Bu süreler yasal alt sınırdır; iş sözleşmesi ya da toplu iş sözleşmesiyle artırılabilir.</p>
<h2>İhbar tazminatı nasıl hesaplanır?</h2>
<p>İhbar tazminatı, ihbar süresine karşılık gelen gün sayısı ile günlük giydirilmiş brüt ücretin (aylık ÷ 30) çarpımıdır. Kıdem tazminatından farklı olarak ihbar tazminatında tavan yoktur ve tutardan gelir vergisi ile damga vergisi (${binde(p.damgaOrani)}) kesilir; SGK primi kesilmez.</p>
<p>Gelir vergisi, çıkış ayındaki kümülatif matrahınızın bulunduğu dilime göre hesaplanır. Diliminizi bilmiyorsanız <a href="${u('/gelir-vergisi-dilimleri/')}">gelir vergisi dilimleri</a> sayfasındaki tablodan maaşınıza göre bulabilirsiniz.</p>
<p>İhbar tazminatını, bildirim süresine uymadan sözleşmeyi fesheden taraf öder; işçi ihbar süresine uymadan ayrılırsa işverene ihbar tazminatı ödemek zorunda kalabilir.</p>
<h2>Örnek hesap</h2>
<p>${sure.yil} yıl ${sure.ay} ay çalışmış, giydirilmiş brüt ücreti 60.000 TL olan bir çalışanın ihbar süresi ${ornek.hafta} haftadır (${ornek.gun} gün). İşveren bu süreyi beklemeden sözleşmeyi sona erdirirse:</p>
${dokumTablosu([
      ['Günlük giydirilmiş brüt ücret (aylık ÷ 30)', tl(60000 / 30)],
      [`Brüt ihbar tazminatı (${ornek.gun} gün)`, tl(ornek.brutTazminat)],
      [`Gelir vergisi (${yuzde(oranlar[0])} dilimde)`, `− ${tl(ornek.gv)}`],
      [`Damga vergisi (${binde(p.damgaOrani)})`, `− ${tl(ornek.damga)}`],
      ['Net ihbar tazminatı', tl(ornek.net), 'toplam'],
    ])}
<h2>İhbar süresinde iş arama izni</h2>
<p>İşveren bildirim süresini kullandırıyorsa, yani işçi bu süre boyunca çalışmaya devam ediyorsa, işçiye yeni bir iş bulması için çalışma saatleri içinde günde en az iki saat iş arama izni vermek zorundadır. İşçi isterse bu izinleri birleştirerek toplu kullanabilir. İş arama izni için ücretten kesinti yapılamaz.</p>
<p class="not">Sonuç bilgilendirme amaçlıdır. Kıdem tazminatınız için <a href="${u('/kidem-tazminati-hesaplama/')}">kıdem tazminatı hesaplama</a> aracını kullanın.</p>`,
  };
}

function issizlikSayfasi(B) {
  const { p, yil, u } = B;
  const au = asgariUcret(p, 1);
  const k = p.issizlikOdenegi;
  const alt = issizlikOdenegi(p, { ortalamaBrut: au.brut, primGun: 600 });
  const ust = issizlikOdenegi(p, { ortalamaBrut: au.brut * 10, primGun: 600 });
  const o1 = issizlikOdenegi(p, { ortalamaBrut: 50000, primGun: 600 });
  const o2 = issizlikOdenegi(p, { ortalamaBrut: 100000, primGun: 1080 });
  return {
    yol: '/issizlik-maasi-hesaplama/',
    baslik: `İşsizlik Maaşı Hesaplama ${yil}`,
    aciklama: `${yil} işsizlik maaşı en az ${tl(alt.net)}, en çok ${tl(ust.net)} net. Son dört ayın brüt ortalamasını yazın; aylık ödeneğinizi ve kaç ay alacağınızı hesaplayın.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>İşsizlik maaşı hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">Son dört ayın brüt ücret ortalamasını ve prim gün sayınızı seçin; aylık işsizlik ödeneğinizi ve ödeme sürenizi hesaplayalım.</p>
<form class="hesap" data-arac="issizlik" action="" method="get">
${alan('Son 4 ayın ortalama brüt ücreti (TL)', tutar('brut', '50.000'))}
${alan('Son 3 yıldaki prim günü', `<select name="primGun"><option value="0">600 günden az</option><option value="600" selected>600 – 899 gün</option><option value="900">900 – 1.079 gün</option><option value="1080">1.080 gün ve üzeri</option></select>`)}
<button type="submit">Hesapla</button>
</form>
<div id="sonuc" aria-live="polite">${issizlikSonucu(p, { ortalamaBrut: 50000, primGun: 600 })}</div>
<h2>${yil} işsizlik maaşı alt ve üst tutarları</h2>
${dokumTablosu([
      ['Asgari ücretli için (brüt)', tl(alt.brutOdenek)],
      ['Asgari ücretli için (net)', tl(alt.net)],
      ['Üst sınır (brüt)', tl(ust.brutOdenek)],
      ['Üst sınır (net)', tl(ust.net)],
    ])}
<h2>İşsizlik maaşı nasıl hesaplanır?</h2>
<p>Günlük işsizlik ödeneği, son dört aylık prime esas kazancın günlük ortalamasının ${yuzde(k.oran)}'ıdır. Aylık ödenek, brüt asgari ücretin ${yuzde(k.tavanOrani)}'ini (${yil} yılında ${tl(ust.brutOdenek)}) geçemez. Ödenekten yalnızca damga vergisi (${binde(p.damgaOrani)}) kesilir.</p>
<h2>İşsizlik maaşı kaç ay ödenir?</h2>
${dokumTablosu(k.sureler.map((s) => [`Son 3 yılda en az ${s.primGun} gün prim`, `${s.gun} gün (${s.gun / 30} ay)`]))}
<h2>Örnek hesap</h2>
<p>Son dört ayın brüt ücret ortalaması 50.000 TL olan ve son üç yılda 600 gün prim ödemiş bir çalışan için hesaplanan aylık ödenek ${tl(o1.brutOdenek)} olur${o1.tavanUygulandi ? '; bu, üst sınıra takılmış tutardır' : ''}. Damga vergisi düşüldükten sonra eline ayda ${tl(o1.net)} geçer ve ödenek ${o1.sureGun} gün (${o1.sureGun / 30} ay) boyunca ödenir; toplam ${tl(o1.toplamNet)} eder.</p>
<p>Ortalama brüt ücreti 100.000 TL olan bir çalışanda ise ücretin ${yuzde(k.oran)} kadarı üst sınırı ${o2.tavanUygulandi ? 'aşar; ödenek üst sınır olan' : 'aşmaz; ödenek'} ${tl(o2.brutOdenek)} üzerinden hesaplanır ve net ${tl(o2.net)} olur. Bu yüzden belirli bir ücret düzeyinin üstünde işsizlik maaşı herkes için aynıdır.</p>
<h2>İşsizlik maaşı alırken sağlık hizmetinden yararlanılır mı?</h2>
<p>Evet. İşsizlik ödeneği alınan süre boyunca genel sağlık sigortası primleri İşsizlik Sigortası Fonu tarafından ödenir; ödenek alan kişi ve bakmakla yükümlü olduğu kişiler sağlık hizmetlerinden yararlanmaya devam eder.</p>
<h2>Kimler işsizlik maaşı alabilir?</h2>
<ul>
<li>İşten kendi isteği ve kusuru dışında çıkarılmış olmak.</li>
<li>İşten çıkmadan önceki son 120 gün hizmet akdine tabi olmak.</li>
<li>Son 3 yıl içinde en az 600 gün işsizlik sigortası primi ödemiş olmak.</li>
<li>İşten ayrıldıktan sonraki 30 gün içinde İŞKUR'a başvurmak.</li>
</ul>
<p class="not">Sonuç bilgilendirme amaçlıdır; hak sahipliğine İŞKUR karar verir. Asgari ücret tutarları için <a href="${u('/asgari-ucret/')}">asgari ücret ${yil}</a> sayfasına bakın.</p>`,
  };
}

function mesaiSayfasi(B) {
  const { yil, u } = B;
  const m50 = fazlaMesai({ brut: 50000, saat: 10, carpan: 1.5 });
  const m25 = fazlaMesai({ brut: 50000, saat: 10, carpan: 1.25 });
  return {
    yol: '/fazla-mesai-ucreti-hesaplama/',
    baslik: `Fazla Mesai Ücreti Hesaplama ${yil}`,
    aciklama: `Aylık brüt maaşınızı ve fazla mesai saatinizi yazın; saatlik ücretinizi ve %50 ya da %25 zamlı brüt fazla mesai ücretinizi hesaplayın.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Fazla mesai ücreti hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">Aylık brüt maaşınızı ve fazla çalıştığınız saat sayısını yazın; saatlik ücretinizi ve brüt fazla mesai ücretinizi hesaplayalım.</p>
<form class="hesap" data-arac="mesai" action="" method="get">
${alan('Aylık brüt maaş (TL)', tutar('brut', '50.000'))}
${alan('Fazla mesai (saat)', tutar('saat', '10'))}
${alan('Mesai türü', `<select name="carpan"><option value="1.5">Fazla çalışma — %50 zamlı</option><option value="1.25">Fazla sürelerle çalışma — %25 zamlı</option></select>`)}
<button type="submit">Hesapla</button>
</form>
<div id="sonuc" aria-live="polite">${mesaiSonucu({ brut: 50000, saat: 10, carpan: 1.5 })}</div>
<h2>Fazla mesai ücreti nasıl hesaplanır?</h2>
<p>Aylık brüt maaş 225'e bölünerek saatlik ücret bulunur (ayda 30 gün, günde 7,5 saat). Haftalık 45 saati aşan çalışma <strong>fazla çalışmadır</strong> ve her saati için saatlik ücret %50 zamlı ödenir. Sözleşmeyle haftalık çalışma süresi 45 saatin altında belirlenmişse, bu süre ile 45 saat arasındaki çalışma <strong>fazla sürelerle çalışmadır</strong> ve %25 zamlı ödenir.</p>
<p>Fazla çalışma için işçinin onayı gerekir ve yılda toplam 270 saati geçemez. İşçi isterse zamlı ücret yerine, fazla çalıştığı her saat için 1 saat 30 dakika (fazla sürelerle çalışmada 1 saat 15 dakika) serbest zaman kullanabilir.</p>
<h2>Örnek hesap</h2>
<p>Aylık brüt maaşı 50.000 TL olan bir çalışanın saatlik brüt ücreti ${tl(m50.saatlik)} olur (50.000 ÷ 225). Fazla çalışmanın bir saati ${tl(m50.zamliSaatlik)}, on saati ${tl(m50.brutUcret)} tutar. Aynı süre fazla sürelerle çalışma sayılıyorsa bir saat ${tl(m25.zamliSaatlik)}, on saat ${tl(m25.brutUcret)} olur.</p>
<h2>Hafta tatili ve bayram günlerinde çalışma</h2>
<p>Ulusal bayram ve genel tatil günlerinde çalışmayan işçiye o günün ücreti tam olarak ödenir. Bu günlerde çalışan işçiye ise ayrıca çalıştığı her gün için bir günlük ücreti daha ödenir. Bu ödeme fazla mesaiden ayrı bir haktır; tatil gününde yapılan çalışma haftalık 45 saati de aşıyorsa aşan kısım için ayrıca fazla çalışma ücreti doğar.</p>
<h2>Fazla mesainin neti ne kadar olur?</h2>
<p>Bu araç brüt fazla mesai ücretini verir. Fazla mesai ücreti o ayın brüt kazancına eklenir ve SGK primi, gelir vergisi ve damga vergisine tabidir. Net etkisini görmek için brüt maaşınıza fazla mesai tutarını ekleyip <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanın.</p>`,
  };
}

export function uret(B) {
  return [kidemSayfasi(B), ihbarSayfasi(B), issizlikSayfasi(B), mesaiSayfasi(B)];
}
