// Araç listesi, hakkında, yöntem ve kaynaklar, gizlilik, 404.
import { asgariUcret, yillikBordro } from '../../ortak/bordro.js';
import { tl, tam, yuzde, binde, tarihYaz } from '../../ortak/bicim.js';
import { aracKartlari } from './maas.js';

function araclarSayfasi(B) {
  return {
    yol: '/araclar/',
    baslik: `Maaş ve Bordro Hesaplama Araçları ${B.yil}`,
    aciklama: `${B.yil} yılı maaş, asgari ücret, işveren maliyeti, kıdem ve ihbar tazminatı, işsizlik maaşı ve fazla mesai hesaplama araçlarının tamamı.`,
    icerik: `<h1>Maaş ve bordro hesaplama araçları <span class="yil">${B.yil}</span></h1>
<p class="giris">Bütün araçlar ${B.yil} yılının resmî parametreleriyle çalışır ve hesap tarayıcınızda yapılır; girdiğiniz tutarlar hiçbir yere gönderilmez.</p>
${aracKartlari(B)}`,
  };
}

function hakkindaSayfasi(B) {
  const { S, u } = B;
  return {
    yol: '/hakkinda/',
    baslik: 'Hakkında',
    aciklama: `${S.siteAdi}; Türkiye'deki çalışanlar ve işverenler için brütten nete maaş, tazminat ve asgari ücret hesaplarını resmî parametrelerle yapan bağımsız bir hesaplama sitesidir.`,
    icerik: `<h1>Hakkında</h1>
<p>${S.siteAdi}, Türkiye'de çalışanların ve işverenlerin en sık sorduğu soruya, “bu maaş kaç net eder?” sorusuna, kısa ve doğru yanıt vermek için hazırlanmış bağımsız bir hesaplama sitesidir.</p>
<h2>Neyi farklı yapıyoruz?</h2>
<ul>
<li><strong>On iki ayın tamamını gösteririz.</strong> Gelir vergisi yıl içinde kümülatif hesaplandığı için aynı brüt maaşın neti aydan aya değişir. Tek bir rakam yerine yılın bütün aylarını, vergi diliminin değiştiği ayları işaretleyerek veririz.</li>
<li><strong>Rakamları resmî kaynaklardan alırız.</strong> Asgari ücret, prim oranları, vergi dilimleri ve tavanlar Resmî Gazete, Sosyal Güvenlik Kurumu ile Çalışma ve Sosyal Güvenlik Bakanlığı yayınlarından alınır. Kaynakların tamamı <a href="${u('/yontem-ve-kaynaklar/')}">yöntem ve kaynaklar</a> sayfasında listelenir.</li>
<li><strong>Hesabı sınarız.</strong> Hesap motoru, resmî net asgari ücreti ve işverene maliyeti kuruşu kuruşuna üretmeden yayına alınmaz; her güncellemede otomatik testlerden geçer.</li>
<li><strong>Verinizi görmeyiz.</strong> Hesap tarayıcınızda yapılır; girdiğiniz tutarlar bize gönderilmez.</li>
</ul>
<h2>Sorumluluk sınırı</h2>
<p>Buradaki sonuçlar bilgilendirme amaçlıdır; resmî bordro, mali müşavirlik ya da hukuki danışmanlık yerine geçmez. Kişiye ya da işyerine özel durumlar (BES kesintisi, teşvikler, engellilik indirimi, toplu iş sözleşmesi hükümleri gibi) sonucu değiştirebilir.</p>
<h2>Hata bildirimi</h2>
<p>Bir hesapta hata gördüyseniz ya da eksik bulduğunuz bir araç varsa <a href="${S.depoUrl}/issues" rel="noopener">hata bildirim sayfasından</a> yazabilirsiniz.</p>`,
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
<p class="not">Bir hata fark ederseniz <a href="${S.depoUrl}/issues" rel="noopener">hata bildirim sayfasından</a> iletebilirsiniz. Hesaplayıcılar için <a href="${u('/araclar/')}">araçlar</a> sayfasına dönün.</p>`,
  };
}

function gizlilikSayfasi(B) {
  const { S } = B;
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
    aciklama: `${S.siteAdi} gizlilik bilgilendirmesi: hesaplar tarayıcınızda yapılır, girdiğiniz tutarlar sunucuya gönderilmez.`,
    icerik: `<h1>Gizlilik</h1>
<h2>Girdiğiniz bilgiler</h2>
<p>Bütün hesaplar tarayıcınızda yapılır. Hesaplayıcılara yazdığınız maaş, tarih ve benzeri bilgiler sunucuya gönderilmez, kaydedilmez ve kimseyle paylaşılmaz. Hesapladığınız tutar, sayfayı paylaşabilmeniz için yalnızca adres çubuğuna yazılır.</p>
<h2>Üyelik ve kişisel veri</h2>
<p>Sitede üyelik, form ya da e-posta kaydı yoktur; sizden ad, e-posta ya da telefon gibi kişisel veri istenmez.</p>
<h2>Barındırma</h2>
<p>Site statik dosyalardan oluşur ve bir içerik dağıtım hizmeti üzerinden sunulur. Barındırma sağlayıcısı, hizmetin güvenliği için IP adresi gibi teknik erişim kayıtlarını kendi politikası çerçevesinde tutabilir.</p>
${olcum}
${reklam}
<h2>Değişiklikler</h2>
<p>Bu bilgilendirme, sitede kullanılan hizmetler değiştiğinde güncellenir.</p>`,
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
  return [araclarSayfasi(B), hakkindaSayfasi(B), yontemSayfasi(B), gizlilikSayfasi(B), bulunamadiSayfasi(B)];
}
