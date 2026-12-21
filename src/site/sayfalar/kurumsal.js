// Araç listesi, hakkında, iletişim, yöntem ve kaynaklar, gizlilik, 404.
import { asgariUcret, yillikBordro } from '../../ortak/bordro.js';
import { tl, tam, yuzde, binde, tarihYaz, kacis } from '../../ortak/bicim.js';
import { aracKartlari } from './maas.js';

/** Gizlilik metninin son elden geçirildiği tarih; metin değiştiğinde elle güncellenir. */
const GIZLILIK_GUNCELLEME = '2026-12-21';

/** İletişim e-postası (site.config.json → iletisimEposta). Boşsa yalnızca hata bildirim sayfası gösterilir. */
export function epostaBaglantisi(S) {
  const e = String(S.iletisimEposta || '').trim();
  return e ? `<a href="mailto:${kacis(e)}">${kacis(e)}</a>` : '';
}

const izgara = (B, liste) => `<ul class="izgara genis">${liste.map(([y, ad, acik]) => `<li><a href="${B.u(y)}">${ad}<small>${acik}</small></a></li>`).join('')}</ul>`;

function araclarSayfasi(B) {
  const { yil, u } = B;
  return {
    yol: '/araclar/',
    baslik: `Maaş ve Bordro Hesaplama Araçları ${yil}`,
    aciklama: `${yil} yılı maaş, asgari ücret, işveren maliyeti, kıdem ve ihbar tazminatı, işsizlik maaşı ve fazla mesai hesaplama araçlarının tamamı.`,
    icerik: `<h1>Maaş ve bordro hesaplama araçları <span class="yil">${yil}</span></h1>
<p class="giris">Bütün araçlar ${yil} yılının resmî parametreleriyle çalışır ve hesap tarayıcınızda yapılır; girdiğiniz tutarlar hiçbir yere gönderilmez. Hangi aracın ne işe yaradığını aşağıda konu başlıklarına göre bulabilirsiniz.</p>
<h2>Maaş hesapları</h2>
<p>Sözleşmenizde brüt ücret yazıyorsa elinize geçecek tutarı, net ücret üzerinden anlaştıysanız bordroya yansıyacak brütü bu araçlarla bulursunuz. Üçü de tek bir rakam yerine yılın on iki ayını ayrı ayrı gösterir; çünkü gelir vergisi yıl içinde biriken matraha göre hesaplandığı için aynı maaşın neti aydan aya değişir.</p>
${izgara(B, [
      ['/', 'Brütten nete maaş', 'Brüt maaşın 12 aylık net karşılığı, kesintiler ve işverene maliyet'],
      ['/netten-brute-maas-hesaplama/', 'Netten brüte maaş', 'İstenen neti her ay verebilmek için gereken brüt maaş'],
      ['/isveren-maliyeti-hesaplama/', 'İşveren maliyeti', 'Bir çalışanın işverene teşvikli ve teşviksiz toplam maliyeti'],
    ])}
<h2>Asgari ücret</h2>
<p>Asgari ücretin neti, brütü, kesintileri, işverene maliyeti, günlük ve saatlik karşılığı ile döviz cinsinden değeri tek sayfadadır. Yeni yılın tutarı açıklanana kadar farklı zam oranlarının sonucu senaryo tablosunda karşılaştırılabilir.</p>
${izgara(B, [
      ['/asgari-ucret/', `Asgari ücret ${yil}`, 'Net, brüt, kesintiler, işverene maliyet ve yıllara göre tablo'],
      ['/asgari-ucret-zam-senaryolari/', `${yil + 1} asgari ücret zam senaryoları`, 'Yüzde kaç zamda net ve brüt asgari ücret ne olur?'],
    ])}
<h2>Zam hesapları</h2>
<p>Zam oranını bildiğinizde yeni maaşı, eski ve yeni maaşı bildiğinizde zam oranını bulursunuz. Brüt maaşa yapılan zammın nete ne kadar yansıdığını ve enflasyon karşısındaki reel artışı da aynı araç gösterir. Memur ve emekli zammı farklı bir yöntemle (toplu sözleşme zammı ve enflasyon farkı) hesaplandığı için ayrı araçlardadır.</p>
${izgara(B, [
      ['/zam-hesaplama/', 'Zam hesaplama', 'Yüzde zamla yeni maaş, zam oranı ve reel zam'],
      ['/memur-maas-zammi-hesaplama/', 'Memur maaş zammı', 'Enflasyon farkı ve toplu sözleşme zammı'],
      ['/emekli-maasi-zam-hesaplama/', 'Emekli maaşı zammı', 'SSK, Bağ-Kur ve memur emeklisi zammı'],
      ['/kira-artis-orani-hesaplama/', 'Kira artış oranı', 'Yeni kira ve yasal üst sınır'],
    ])}
<h2>İşten ayrılış ve tazminatlar</h2>
<p>İş sözleşmesi sona erdiğinde doğan haklar çalışma süresine ve giydirilmiş brüt ücrete göre hesaplanır. Kıdem tazminatında yasal tavan, ihbar tazminatında çalışma süresine bağlı bildirim süresi, işsizlik maaşında ise prim günü ve üst sınır belirleyicidir.</p>
${izgara(B, [
      ['/kidem-tazminati-hesaplama/', 'Kıdem tazminatı', 'Tavan uygulamalı brüt ve net kıdem tazminatı'],
      ['/ihbar-tazminati-hesaplama/', 'İhbar tazminatı', 'İhbar süresi ve net ihbar tazminatı'],
      ['/issizlik-maasi-hesaplama/', 'İşsizlik maaşı', 'Aylık ödenek tutarı ve ödeme süresi'],
      ['/fazla-mesai-ucreti-hesaplama/', 'Fazla mesai ücreti', 'Saatlik ücret ve zamlı mesai ücreti'],
    ])}
<h2>Tablolar ve vergi dilimleri</h2>
<p>Tek bir tutar yerine genel tabloyu görmek isteyenler için: bütün maaş düzeylerinin net ve brüt karşılıkları ile gelir vergisi tarifesi ve hangi maaşın hangi ay üst dilime girdiği.</p>
${izgara(B, [
      ['/brut-maas-tablosu/', 'Brüt–net maaş tablosu', 'Brüt tutarların Ocak, ortalama ve Aralık neti'],
      ['/net-maas-tablosu/', 'Net–brüt maaş tablosu', 'Net tutarlar için gereken brüt maaş'],
      ['/gelir-vergisi-dilimleri/', `Gelir vergisi dilimleri ${yil}`, 'Tarife ve hangi maaşın hangi ay üst dilime girdiği'],
    ])}
<h2>Rehber yazıları</h2>
<p>Hesapların arkasındaki kuralları örneklerle anlatan yazılar <a href="${u('/rehber/')}">rehber</a> bölümündedir: bordro nasıl okunur, net maaş yıl içinde neden düşer, brüt ve net sözleşmenin farkı nedir, işten ayrılırken hangi haklar doğar.</p>
<p class="not">Hesapların yöntemi, varsayımları ve resmî kaynakların tam listesi <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasındadır.</p>`,
  };
}

function hakkindaSayfasi(B) {
  const { S, u } = B;
  const eposta = epostaBaglantisi(S);
  return {
    yol: '/hakkinda/',
    baslik: 'Hakkında',
    aciklama: `${S.siteAdi}; Türkiye'deki çalışanlar ve işverenler için brütten nete maaş, tazminat ve asgari ücret hesaplarını resmî parametrelerle yapan bağımsız bir hesaplama sitesidir.`,
    alternatif: { en: '/en/about/' },
    icerik: `<h1>Hakkında</h1>
<p>${S.siteAdi}, Türkiye'de çalışanların ve işverenlerin en sık sorduğu soruya, “bu maaş kaç net eder?” sorusuna, kısa ve doğru yanıt vermek için hazırlanmış bağımsız bir hesaplama sitesidir.</p>
<h2>Siteyi kim hazırlıyor?</h2>
<p>${S.siteAdi} bağımsız, kişisel bir projedir. Arkasında bir şirket, banka, muhasebe bürosu ya da kamu kurumu yoktur; hiçbir kurumun yönlendirmesiyle çalışmaz. Sitenin bütün kodu ve hesaplarda kullanılan veri açık kaynaklıdır: <a href="${S.depoUrl}" rel="noopener">kaynak kod deposunda</a> isteyen herkes hesabın nasıl yapıldığını satır satır inceleyebilir.</p>
<h2>Neyi farklı yapıyoruz?</h2>
<ul>
<li><strong>On iki ayın tamamını gösteririz.</strong> Gelir vergisi yıl içinde kümülatif hesaplandığı için aynı brüt maaşın neti aydan aya değişir. Tek bir rakam yerine yılın bütün aylarını, vergi diliminin değiştiği ayları işaretleyerek veririz.</li>
<li><strong>Rakamları resmî kaynaklardan alırız.</strong> Asgari ücret, prim oranları, vergi dilimleri ve tavanlar Resmî Gazete, Sosyal Güvenlik Kurumu ile Çalışma ve Sosyal Güvenlik Bakanlığı yayınlarından alınır. Kaynakların tamamı <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasında listelenir.</li>
<li><strong>Hesabı sınarız.</strong> Hesap motoru, resmî net asgari ücreti ve işverene maliyeti kuruşu kuruşuna üretmeden yayına alınmaz; her güncellemede otomatik testlerden geçer.</li>
<li><strong>Verinizi görmeyiz.</strong> Hesap tarayıcınızda yapılır; girdiğiniz tutarlar bize gönderilmez.</li>
</ul>
<h2>Rakamlar nasıl güncel tutuluyor?</h2>
<p>Bordro parametreleri yılda birkaç kez değişir: asgari ücret ve vergi dilimleri yıl sonunda, kıdem tazminatı tavanı Ocak ve Temmuz aylarında açıklanır. Bu dönemlerde resmî kaynaklar denetlenir ve değişen rakam yalnızca resmî metinden alınarak siteye işlenir; basındaki tahminler kullanılmaz. Her güncelleme, yayına çıkmadan önce resmî tutarlarla karşılaştırmalı testlerden geçer. Asgari ücret sayfasındaki döviz karşılıkları Merkez Bankası kuruyla her gün yenilenir.</p>
<p>Hesapların hangi veriyle yapıldığını her sayfanın altındaki “veri sürümü” tarihinden görebilirsiniz. Şu anki veri sürümü: ${tarihYaz(S.P.surum)}.</p>
<h2>Site nasıl ayakta duruyor?</h2>
<p>Site ücretsizdir ve üyelik istemez. ${S.adsensePubId ? `Giderleri sayfalarda gösterilen reklamlarla karşılanır. Reklamverenlerin hesap sonuçları ya da içerik üzerinde hiçbir etkisi yoktur; reklamlar ve kullanılan çerezler <a href="${u('/gizlilik/')}">gizlilik</a> sayfasında açıklanır.` : `Sitede reklam gösterilmez; gizlilikle ilgili ayrıntılar <a href="${u('/gizlilik/')}">gizlilik</a> sayfasındadır.`}</p>
<h2>Sorumluluk sınırı</h2>
<p>Buradaki sonuçlar bilgilendirme amaçlıdır; resmî bordro, mali müşavirlik ya da hukuki danışmanlık yerine geçmez. Kişiye ya da işyerine özel durumlar (BES kesintisi, teşvikler, engellilik indirimi, toplu iş sözleşmesi hükümleri gibi) sonucu değiştirebilir.</p>
<h2>İletişim ve hata bildirimi</h2>
<p>Bir hesapta hata gördüyseniz, eksik bulduğunuz bir araç varsa ya da başka bir konuda yazmak isterseniz <a href="${u('/iletisim/')}">iletişim</a> sayfasındaki ${eposta ? 'adresten' : 'yoldan'} bize ulaşabilirsiniz.</p>`,
  };
}

function iletisimSayfasi(B) {
  const { S, u } = B;
  const eposta = epostaBaglantisi(S);
  return {
    yol: '/iletisim/',
    baslik: 'İletişim',
    aciklama: `${S.siteAdi} ile iletişim: hata bildirimi, öneri ve diğer konular için ${eposta ? 'e-posta adresi ve ' : ''}hata bildirim sayfası.`,
    alternatif: { en: '/en/contact/' },
    icerik: `<h1>İletişim</h1>
<p class="giris">Bir hesapta hata bulduysanız, sitede görmek istediğiniz bir araç varsa ya da başka bir konuda yazmak istiyorsanız bize aşağıdaki yollardan ulaşabilirsiniz.</p>
${
      eposta
        ? `<h2>E-posta</h2>
<p class="yanit">${eposta}</p>
<p>Yazdıklarınız yalnızca size yanıt vermek için kullanılır.</p>`
        : ''
    }
<h2>Hata bildirimi</h2>
<p>Hesap hatalarını herkese açık <a href="${S.depoUrl}/issues" rel="noopener">hata bildirim sayfasından</a>${eposta ? ' da' : ''} iletebilirsiniz. Bildirirken şunları yazarsanız hatayı daha hızlı bulabiliriz:</p>
<ul>
<li>Hangi sayfada ya da araçta olduğunuz,</li>
<li>Girdiğiniz tutar ve tarihler,</li>
<li>Sitenin gösterdiği sonuç ve sizce doğru olan sonuç,</li>
<li>Varsa dayandığınız resmî kaynak.</li>
</ul>
<h2>Yanıtlayamayacağımız konular</h2>
<p>${S.siteAdi} bir hesaplama sitesidir; mali müşavirlik ya da hukuki danışmanlık hizmeti vermez. Kişisel bordronuzun denetimi, işverenle yaşadığınız bir uyuşmazlık ya da dava süreci gibi konularda görüş bildiremeyiz. Bu tür durumlarda bir mali müşavire, avukata ya da ilgili kuruma (SGK, İŞKUR, Çalışma ve Sosyal Güvenlik Bakanlığı'nın ALO 170 hattı) başvurmanız gerekir.</p>
<h2>Önce bunlara göz atın</h2>
<p>Sık sorulan konuların yanıtı sitede olabilir: hesap yöntemi ve varsayımlar <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasında, kuralların örnekli anlatımı <a href="${u('/rehber/')}">rehber</a> bölümünde, site hakkındaki bilgiler <a href="${u('/hakkinda/')}">hakkında</a> sayfasındadır.</p>`,
  };
}

function yontemSayfasi(B) {
  const { S, p, yil, u } = B;
  const au = asgariUcret(p, 1);
  const ilk = yillikBordro(p, au.brut).aylar[0];
  const d = p.gelirVergisi;
  return {
    yol: '/yontem-ve-kaynaklar/',
    baslik: `Yöntem ve Kaynaklar (${yil})`,
    aciklama: `${S.siteAdi} hesaplarında kullanılan ${yil} yılı parametreleri, hesap yöntemi, varsayımlar ve resmî kaynakların tam listesi.`,
    icerik: `<h1>Yöntem ve kaynaklar</h1>
<p class="giris">Bu sayfa, sitedeki bütün hesapların hangi parametrelerle ve hangi yöntemle yapıldığını açıklar. Veri sürümü: ${tarihYaz(S.P.surum)}.</p>
<h2>${yil} yılı parametreleri</h2>
<div class="tablo-kap"><table class="tablo iki"><tbody>
<tr><th scope="row">Brüt asgari ücret (aylık)</th><td>${tl(au.brut)}</td></tr>
<tr><th scope="row">Net asgari ücret (aylık)</th><td>${tl(au.net)}</td></tr>
<tr><th scope="row">SGK işçi payı</th><td>${yuzde(p.sgk.isciOran)}</td></tr>
<tr><th scope="row">İşsizlik sigortası işçi payı</th><td>${yuzde(p.sgk.isciIssizlikOran)}</td></tr>
<tr><th scope="row">SGK işveren payı</th><td>${yuzde(p.sgk.isverenOran)}</td></tr>
<tr><th scope="row">İşsizlik sigortası işveren payı</th><td>${yuzde(p.sgk.isverenIssizlikOran)}</td></tr>
<tr><th scope="row">İşveren payı indirimi (imalat dışı / imalat)</th><td>${Object.values(p.sgk.tesvikPuani).map((x) => `${parseFloat((x * 100).toPrecision(6))} puan`).join(' / ')}</td></tr>
<tr><th scope="row">Prime esas kazanç tavanı (asgari ücretin ${p.sgk.tavanCarpani} katı)</th><td>${tl(au.sgkTavani)}</td></tr>
<tr><th scope="row">Gelir vergisi tarifesi (ücret)</th><td>${d.map((x, i) => `${x.ust === null ? `${tam(d[i - 1].ust)} TL üstü` : `${tam(x.ust)} TL'ye kadar`} ${yuzde(x.oran)}`).join('<br>')}</td></tr>
<tr><th scope="row">Damga vergisi oranı</th><td>${binde(p.damgaOrani)}</td></tr>
<tr><th scope="row">Kıdem tazminatı tavanı (${p.kidemTavani.length > 1 ? 'Ocak–Haziran / Temmuz–Aralık' : 'Ocak–Haziran'})</th><td>${p.kidemTavani.map((k) => tl(k.tutar) + (k.gecici ? ' (geçici)' : '')).join(' / ')}</td></tr>
</tbody></table></div>
<h2>Brütten nete hesap yöntemi</h2>
<ol>
<li>SGK ve işsizlik primi, brüt ücretin prime esas kazanç tavanını aşmayan kısmı üzerinden hesaplanır.</li>
<li>Gelir vergisi matrahı, brüt ücretten işçi primleri düşülerek bulunur ve yılbaşından beri biriken matraha eklenir.</li>
<li>Ayın gelir vergisi, biriken matrahın tarifeye göre vergisi ile bir önceki ayın sonundaki verginin farkıdır.</li>
<li>Asgari ücret istisnası: asgari ücretin o aya isabet eden gelir vergisi (asgari ücretin kendi kümülatif matrahına göre; Ocak ayında ${tl(ilk.gvIstisna)}) hesaplanan vergiden, asgari ücretin damga vergisi (${tl(au.damga)}) hesaplanan damga vergisinden düşülür. Sonuç sıfırın altına inemez.</li>
<li>Her kalem kuruşa yuvarlanır; net ücret, brüt ücretten dört kesintinin çıkarılmasıyla bulunur.</li>
</ol>
<h2>Netten brüte hesap yöntemi</h2>
<p>Hedef neti veren brüt ücret, her ay için o ayın kümülatif matrahı dikkate alınarak kuruş hassasiyetinde aranır. Bu nedenle netin sabit tutulduğu durumda brüt ücret, vergi dilimi yükseldikçe aydan aya artar.</p>
<h2>Varsayımlar</h2>
<ul>
<li>Çalışan emekli değildir, tam zamanlıdır ve yıl boyunca aynı işverende çalışır.</li>
<li>Ay 30 gün kabul edilir; eksik gün, rapor ve ücretsiz izin yoktur.</li>
<li>BES kesintisi, engellilik indirimi, sendika aidatı, icra, avans, yemek ve yol yardımı gibi kalemler hesaba katılmaz.</li>
<li>İşveren maliyetinde yalnızca kanundaki işveren payı indirimi gösterilir; diğer teşvikler dâhil değildir.</li>
</ul>
<h2>Doğrulama</h2>
<p>Hesap motoru her güncellemede otomatik testlerden geçer. Testler; resmî net asgari ücreti (${tl(au.net)}), asgari ücretin işverene maliyetini (${tl(ilk.maliyet)}), İŞKUR'un yayımladığı işsizlik ödeneği alt ve üst tutarlarını ve farklı brüt ücretler için bağımsız kaynaklarda yayımlanmış aydan aya net ücret tablolarını kuruşu kuruşuna karşılaştırır.</p>
<h2>Resmî kaynaklar</h2>
<ul>
${S.P.kaynaklar.map((k) => `<li>${k.konu}: <a href="${k.url}" rel="nofollow noopener">${k.ad}</a></li>`).join('\n')}
</ul>
<p class="not">Bir hata fark ederseniz <a href="${u('/iletisim/')}">iletişim</a> sayfasından ya da <a href="${S.depoUrl}/issues" rel="noopener">hata bildirim sayfasından</a> iletebilirsiniz. Hesaplayıcılar için <a href="${u('/araclar/')}">araçlar</a> sayfasına dönün.</p>`,
  };
}

function gizlilikSayfasi(B) {
  const { S, u } = B;
  const reklam = S.adsensePubId
    ? `<h2>Reklamlar</h2>
<p>Bu sitede Google AdSense reklamları gösterilir. Google'ın da aralarında bulunduğu üçüncü taraf sağlayıcılar, bu siteye ya da başka sitelere yaptığınız önceki ziyaretlere dayalı reklam sunmak için çerez kullanır. Kişiselleştirilmiş reklamları <a href="https://www.google.com/settings/ads" rel="nofollow noopener">Google Reklam Ayarları</a> üzerinden kapatabilirsiniz. Google'ın iş ortağı sitelerden gelen veriyi nasıl kullandığını <a href="https://policies.google.com/technologies/partner-sites" rel="nofollow noopener">buradan</a> okuyabilirsiniz.</p>`
    : `<h2>Reklamlar</h2>
<p>Bu sitede şu anda reklam gösterilmemektedir. İleride reklam gösterilmeye başlanırsa bu sayfa güncellenecek ve kullanılan çerezler burada açıklanacaktır.</p>`;
  const olcum = S.gaOlcumId
    ? `<h2>Ziyaret ölçümü</h2>
<p>Hangi sayfaların kullanıldığını anlamak için Google Analytics kullanılır. Bu hizmet, kimliğinizi belirlemeyen toplu istatistikler (ziyaret edilen sayfa, yaklaşık konum, cihaz türü) üretir ve bunun için çerez kullanabilir.</p>`
    : `<h2>Ziyaret ölçümü</h2>
<p>Bu sitede şu anda ziyaretçi izleme aracı kullanılmamaktadır.</p>`;
  return {
    yol: '/gizlilik/',
    baslik: 'Gizlilik',
    aciklama: `${S.siteAdi} gizlilik bilgilendirmesi: hesaplar tarayıcınızda yapılır, girdiğiniz tutarlar sunucuya gönderilmez. Çerezler, reklamlar ve kişisel verilerin korunması.`,
    alternatif: { en: '/en/privacy/' },
    icerik: `<h1>Gizlilik</h1>
<p class="not">Son güncelleme: ${tarihYaz(GIZLILIK_GUNCELLEME)}</p>
<h2>Girdiğiniz bilgiler</h2>
<p>Bütün hesaplar tarayıcınızda yapılır. Hesaplayıcılara yazdığınız maaş, tarih ve benzeri bilgiler sunucuya gönderilmez, kaydedilmez ve kimseyle paylaşılmaz. Hesapladığınız tutar, sayfayı paylaşabilmeniz için yalnızca adres çubuğuna yazılır.</p>
<h2>Üyelik ve kişisel veri</h2>
<p>Sitede üyelik, form ya da e-posta kaydı yoktur; sizden ad, e-posta ya da telefon gibi kişisel veri istenmez.</p>
<h2>Çerezler</h2>
<p>${S.siteAdi} kendi adına çerez kullanmaz ve tarayıcınızda sizi tanımaya yarayan bir bilgi saklamaz. Sitede çerez kullanan hizmetler yalnızca aşağıda açıklanan üçüncü taraf hizmetleridir.</p>
<h2>Barındırma</h2>
<p>Site statik dosyalardan oluşur ve bir içerik dağıtım hizmeti üzerinden sunulur. Barındırma sağlayıcısı, hizmetin güvenliği için IP adresi gibi teknik erişim kayıtlarını kendi politikası çerçevesinde tutabilir.</p>
${olcum}
${reklam}
<h2>Bize yazdığınızda</h2>
<p><a href="${u('/iletisim/')}">İletişim</a> sayfasındaki yollardan bize yazarsanız e-posta adresiniz ve mesajınız yalnızca size yanıt vermek için kullanılır; üçüncü kişilerle paylaşılmaz, pazarlama amacıyla kullanılmaz. Herkese açık hata bildirim sayfasına yazdıklarınız ise o sayfada herkes tarafından görülebilir.</p>
<h2>Kişisel verilerin korunması (KVKK)</h2>
<p>${S.siteAdi} ziyaretçilerinden kişisel veri toplamaz. 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamındaki haklarınızla (hakkınızda veri işlenip işlenmediğini öğrenme, verinizin düzeltilmesini ya da silinmesini isteme gibi) ilgili sorularınızı ve taleplerinizi <a href="${u('/iletisim/')}">iletişim</a> sayfasından iletebilirsiniz. Reklam ve barındırma hizmetlerinin kendi sistemlerinde işlediği veriler, ilgili sağlayıcının gizlilik politikasına tabidir.</p>
<h2>Değişiklikler</h2>
<p>Bu bilgilendirme, sitede kullanılan hizmetler değiştiğinde güncellenir; son güncelleme tarihi sayfanın başında yer alır.</p>`,
  };
}

function bulunamadiSayfasi(B) {
  return {
    yol: '/404.html',
    dosya: '404.html',
    dizinleme: false,
    baslik: 'Sayfa bulunamadı',
    aciklama: 'Aradığınız sayfa bulunamadı.',
    icerik: `<h1>Sayfa bulunamadı</h1>
<p>Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir. Aşağıdaki araçlardan birini deneyin.</p>
${aracKartlari(B)}`,
  };
}

export function uret(B) {
  return [araclarSayfasi(B), hakkindaSayfasi(B), iletisimSayfasi(B), yontemSayfasi(B), gizlilikSayfasi(B), bulunamadiSayfasi(B)];
}
