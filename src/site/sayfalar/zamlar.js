// Emekli maaşı zammı, memur zammı ve kira artışı hesaplama sayfaları.
// Ocak/Temmuz zammının enflasyon verisi veri/enflasyon.json dosyasından gelir; kira oranı siteye
// gömülmez (her ay değişir), kullanıcı kendisi yazar.
import { zamUygula, memurZammi } from '../../ortak/zam.js';
import { tl, tam, yuzde, tarihYaz } from '../../ortak/bicim.js';
import { zamSonucu, memurZamSonucu } from '../../ortak/gorunum.js';
import { ENFLASYON as E, TOPLU_SOZLESME, zamDonemi, senaryo } from '../enflasyon.js';

const alan = (etiket, girdi) => `<label class="alan"><span>${etiket}</span>${girdi}</label>`;
const tutar = (ad, deger) => `<input name="${ad}" inputmode="decimal" autocomplete="off" value="${deger}" required>`;
const puan = (x) => yuzde(Math.round(x * 100) / 10000);

const D = zamDonemi();
const SENARYOLAR = [0.5, 1, 1.5, 2, 2.5, 3];
const ilkAy = E.aylar[0].ay.split(' ')[0];
const sonAy = E.aylar.at(-1).ay.split(' ')[0];
const dis = (adres, metin) => `<a href="${adres}" rel="noopener">${metin}</a>`;

/** Düz yüzde zam formu (kira, emekli aylığı): mevcut zam aracını farklı adlandırmayla kullanır. */
function duzForm(ad, tutarEtiketi, oranEtiketi, varsayilanTutar, varsayilanOran) {
  return `<form class="hesap" data-arac="zam" action="" method="get">
<input type="hidden" name="tur" value="net"><input type="hidden" name="ad" value="${ad}">
${alan(tutarEtiketi, tutar('maas', varsayilanTutar))}
${alan(oranEtiketi, tutar('oran', String(varsayilanOran)))}
<button type="submit">Hesapla</button>
</form>`;
}

/** Tutar × oran çapraz tablosu. */
function caprazTablo(baslik, tutarlar, oranlar) {
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">${baslik}</th>${oranlar.map((o) => `<th scope="col">%${o}</th>`).join('')}</tr></thead>
<tbody>${tutarlar.map((t) => `<tr><th scope="row">${tl(t)}</th>${oranlar.map((o) => `<td>${tl(zamUygula(t, o).yeni)}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;
}

function memurFormu(hedef, maas, d) {
  return `<form class="hesap" data-arac="memurzam" data-hedef="${hedef}" action="" method="get">
${alan('Mevcut net maaş (TL)', tutar('maas', maas))}
${alan('Geçen 6 ayın enflasyonu (%)', tutar('enflasyon', tam(d.enflasyon)))}
${alan('Geçen dönemin toplu sözleşme zammı (%)', tutar('oncekiTs', String(d.oncekiTs)))}
${alan('Yeni dönemin toplu sözleşme zammı (%)', tutar('yeniTs', String(d.yeniTs)))}
<button type="submit">Hesapla</button>
</form>`;
}

/** Aylık TÜFE dökümü: her satır kendi TÜİK bültenine bağlanır. */
function enflasyonTablosu() {
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">Ay</th><th scope="col">Aylık TÜFE</th><th scope="col">${E.baz.ay} sonrası birikimli</th><th scope="col">Kaynak</th></tr></thead>
<tbody>${E.aylar.map((x) => `<tr><th scope="row">${x.ay}</th><td>${puan(x.aylik)}</td><td class="net">${puan(((1 + x.yilIci / 100) / (1 + E.baz.yilIci / 100) - 1) * 100)}</td><td>${dis(x.bulten, 'TÜİK bülteni')}</td></tr>`).join('')}</tbody>
</table></div>`;
}

/** Zammın bugünkü durumu: ya kesinleşmiş oran ya da bilinen aylar ve beklenen bülten. */
function durumKutusu(ozet) {
  return D.kesin
    ? `<p class="uyari"><strong>${D.ad} zammı kesinleşti:</strong> ${ozet}</p>`
    : `<p class="uyari"><strong>Oran henüz kesinleşmedi.</strong> ${ilkAy}–${sonAy} verisiyle ${ozet} Son ay olan ${E.eksikAy} enflasyonunu TÜİK ${tarihYaz(E.sonrakiBulten)} tarihli bültenle açıklar. Bülten yayımlandıysa açıklanan altı aylık oranı forma kendiniz yazabilirsiniz.</p>`;
}

function memurTablosu() {
  const satirlar = (D.kesin ? [] : SENARYOLAR).map((ay) => {
    const alti = senaryo(D, ay);
    const m = memurZammi({ oncekiTs: D.oncekiTs, yeniTs: D.yeniTs, enflasyon: alti });
    return `<tr><th scope="row">${puan(ay)}</th><td class="net">${puan(m.toplam)}</td><td>${tl(zamUygula(60000, m.toplam).yeni)}</td><td>${puan(alti)}</td><td>${m.fark > 0 ? puan(m.fark) : 'yok'}</td></tr>`;
  });
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">${E.eksikAy.split(' ')[0]}</th><th scope="col">Zam</th><th scope="col">60.000 TL maaş</th><th scope="col">6 aylık enflasyon</th><th scope="col">Enflasyon farkı</th></tr></thead>
<tbody>${satirlar.join('')}</tbody>
</table></div>`;
}

function emekliTablosu() {
  const tutarlar = [25000, 30000, 40000, 50000];
  const satirlar = D.kesin ? [['Kesinleşen', D.oran]] : SENARYOLAR.map((ay) => [puan(ay), senaryo(D, ay)]);
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">${E.eksikAy.split(' ')[0]}</th><th scope="col">Zam</th>${tutarlar.map((t) => `<th scope="col">${tam(t)} TL</th>`).join('')}</tr></thead>
<tbody>${satirlar.map(([ad, oran]) => `<tr><th scope="row">${ad}</th><td class="net">${puan(oran)}</td>${tutarlar.map((t) => `<td>${tl(zamUygula(t, oran).yeni)}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;
}

/** En düşük aylık sınırının altındaki kök aylıklarda zammın ele geçen tutara etkisi. */
function kokAylikTablosu() {
  const alt = E.enDusukAylik.tutar;
  const satirlar = [18000, 20000, 21000, 22000, 23000, 25000].map((kok) => {
    const zamli = zamUygula(kok, D.oran).yeni;
    const once = Math.max(kok, alt);
    const sonra = Math.max(zamli, alt);
    return `<tr><th scope="row">${tam(kok)} TL</th><td class="net">${sonra > once ? `+ ${tl(sonra - once)}` : 'yok'}</td><td>${tl(sonra)}</td><td>${tl(once)}</td><td>${tl(zamli)}</td></tr>`;
  });
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">Kök aylık</th><th scope="col">Artış</th><th scope="col">Yeni ödeme</th><th scope="col">Bugünkü ödeme</th><th scope="col">Zamlı kök aylık</th></tr></thead>
<tbody>${satirlar.join('')}</tbody>
</table></div>`;
}

function memurSayfasi(B) {
  const { u } = B;
  const d = { oncekiTs: D.oncekiTs, yeniTs: D.yeniTs, enflasyon: D.oran };
  const ts = Object.entries(TOPLU_SOZLESME);
  return {
    yol: '/memur-maas-zammi-hesaplama/',
    baslik: `Memur Zammı Hesaplama ${D.yil}: ${E.donem.ay} Maaş Zammı ve Enflasyon Farkı`,
    aciklama: `${D.ad} memur zammı: ${D.kesin ? 'altı aylık' : `${E.aylar.length} aylık`} enflasyonla enflasyon farkı ${puan(D.memur.fark)}, toplu sözleşmeyle toplam ${puan(D.memur.toplam)}. Maaşınızı yazın, zamlı maaşınızı hesaplayın.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar'], ['/zam-hesaplama/', 'Zam hesaplama']],
    icerik: `<h1>Memur maaş zammı hesaplama <span class="yil">${D.yil}</span></h1>
<p class="giris">${D.ad} memur zammı iki parçadan oluşur: %${D.yeniTs} <strong>toplu sözleşme zammı</strong> ve geçen altı ayın <strong>enflasyon farkı</strong>. Maaşınızı yazın; toplam zam oranını ve zamlı maaşınızı hesaplayalım.</p>
${memurFormu('sonuc', '60.000', d)}
<div id="sonuc" aria-live="polite">${memurZamSonucu({ maas: 60000, ...d })}</div>
${durumKutusu(`enflasyon ${puan(D.oran)}, enflasyon farkı ${puan(D.memur.fark)}, toplam memur zammı <strong>${puan(D.memur.toplam)}</strong>.`)}
${D.kesin ? '' : `<h2>${D.ad} memur zammı ne kadar olur?</h2>
<p>Altı aylık enflasyonun ${E.aylar.length} ayı belli. Aşağıdaki tablo, ${E.eksikAy} enflasyonunun farklı değerleri için sonucu gösterir. Bunlar tahmin değil, “şöyle olursa” hesabıdır.</p>
${memurTablosu()}`}
<h2>Enflasyon farkı nasıl hesaplanır?</h2>
<p>Memurlara geçen dönem %${D.oncekiTs} toplu sözleşme zammı verildi. Altı aylık enflasyon bu oranı aşarsa aradaki fark maaşa eklenir; aşmazsa fark verilmez. Hesap üç adımdır:</p>
<ol>
<li><strong>Altı aylık enflasyon:</strong> ${D.kesin ? puan(D.oran) : `${ilkAy}–${sonAy} için ${puan(D.oran)}`}.</li>
<li><strong>Enflasyon farkı:</strong> ${(1 + D.oran / 100).toFixed(4).replace('.', ',')} ÷ ${(1 + D.oncekiTs / 100).toFixed(2).replace('.', ',')} − 1 = ${puan(D.memur.fark)}. Oranlar birbirinden çıkarılmaz, bölünür.</li>
<li><strong>Toplam zam:</strong> farkın üstüne %${D.yeniTs} toplu sözleşme zammı uygulanır ve ${puan(D.memur.toplam)} bulunur. Bu iki oran da toplanmaz, çarpılır.</li>
</ol>
<h2>Enflasyon ay ay nasıl birikti?</h2>
${enflasyonTablosu()}
<p>Birikimli sütun, TÜİK'in “bir önceki yılın Aralık ayına göre” değişim oranlarından hesaplanır. Yayımlanan oranlar iki haneye yuvarlandığı için kesin sonuç virgülden sonraki ikinci basamakta küçük fark gösterebilir.</p>
<h2>2026 ve 2027 toplu sözleşme zam oranları</h2>
<div class="tablo-kap"><table class="tablo iki"><tbody>${ts.map(([y, [a, b]]) => `<tr><th scope="row">${y} Ocak–Haziran</th><td>%${a}</td></tr><tr><th scope="row">${y} Temmuz–Aralık</th><td>%${b}</td></tr>`).join('')}</tbody></table></div>
<p>Oranlar, Kamu Görevlileri Hakem Kurulu'nun 8. Dönem Toplu Sözleşme kararından alınmıştır.</p>
<h2>Elinize geçen tutar neden farklı olabilir?</h2>
<p>Zam oranı maaş katsayılarına uygulanır. Ek ödemeler, aile ve çocuk yardımı ile gelir vergisi dilimi net maaşı ayrıca etkiler. Özellikle Aralık maaşınız üst vergi diliminden kesildiyse Ocak ayında dilim başa döner ve net artış zam oranından yüksek görünebilir. Karşılaştırmayı geçen Ocak ayının bordrosuyla yapmak daha doğru sonuç verir.</p>
<p class="not">Sonuç bilgilendirme amaçlıdır. Memur emeklileri aynı oranla zam alır; SSK ve Bağ-Kur emeklileri için <a href="${u('/emekli-maasi-zam-hesaplama/')}">emekli maaşı zam hesaplama</a>, diğer hesaplar için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> sayfasına bakın.</p>`,
  };
}

function emekliSayfasi(B) {
  const { p, yil, u } = B;
  const d = { oncekiTs: D.oncekiTs, yeniTs: D.yeniTs, enflasyon: D.oran };
  const alt = E.enDusukAylik;
  const esik = Math.floor(alt.tutar / (1 + D.oran / 100));
  return {
    yol: '/emekli-maasi-zam-hesaplama/',
    baslik: `Emekli Zam Hesaplama ${D.yil}: ${E.donem.ay} SSK ve Bağ-Kur Emekli Maaşı`,
    aciklama: `${D.ad} emekli zammı: SSK ve Bağ-Kur için ${D.kesin ? 'altı aylık' : `${E.aylar.length} aylık`} enflasyon ${puan(D.oran)}, memur emeklisi için ${puan(D.memur.toplam)}. Aylığınızı yazın, zamlı emekli maaşınızı görün.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar'], ['/zam-hesaplama/', 'Zam hesaplama']],
    icerik: `<h1>Emekli maaşı zam hesaplama <span class="yil">${D.yil}</span></h1>
<p class="giris">SSK ve Bağ-Kur emeklisinin ${D.ad} zammı, geçen altı ayın enflasyonu kadardır. Aylığınızı yazın; zamlı emekli maaşınızı hesaplayalım. Memur emeklileri için ayrı hesap <a href="#memur-emeklisi">aşağıdadır</a>.</p>
${duzForm('emekli', 'Mevcut kök aylık (TL)', 'Altı aylık enflasyon / zam oranı (%)', '30.000', tam(D.oran))}
<div id="sonuc" aria-live="polite">${zamSonucu(p, yil, { maas: 30000, oran: D.oran, tur: 'net', ad: 'emekli' })}</div>
${durumKutusu(`SSK ve Bağ-Kur emeklisi için oran <strong>${puan(D.oran)}</strong>, memur emeklisi için <strong>${puan(D.memur.toplam)}</strong>.`)}
<h2>${D.ad} zammıyla emekli maaşı ne kadar olur?</h2>
<p>${D.kesin ? 'Kesinleşen orana göre zamlı aylıklar:' : `${E.eksikAy} enflasyonunun farklı değerleri için zam oranı ve zamlı aylıklar aşağıdadır. Bunlar tahmin değil, “şöyle olursa” hesabıdır.`}</p>
${emekliTablosu()}
<h2>En düşük emekli aylığı alanlar ne kadar zam alır?</h2>
<p>En düşük emekli aylığı <strong>${tl(alt.tutar)}</strong> (${dis(alt.kaynak, alt.kanun)}, Resmî Gazete ${tarihYaz(alt.tarih)}). Bu sınır enflasyonla kendiliğinden artmaz; değişmesi için yeni bir kanun gerekir.</p>
<p>Zam, ödenen tutara değil <strong>kök aylığa</strong> uygulanır. Kök aylık, prim gününüze ve kazancınıza göre hesaplanan, alt sınıra tamamlanmadan önceki aylıktır. Alt sınır değişmezse ${puan(D.oran)} zamda kök aylığı yaklaşık ${tam(esik)} TL'nin altında olanların eline geçen tutar artmaz:</p>
${kokAylikTablosu()}
<p>Tablo, alt sınırın ${tl(alt.tutar)} olarak kaldığı varsayımıyla hesaplanmıştır. Kök aylığınızı e-Devlet üzerindeki SGK hizmetlerinden ya da SGK müdürlüğünüzden öğrenebilirsiniz.</p>
<h2 id="memur-emeklisi">Memur emeklisi zammı hesaplama</h2>
<p>Memur emeklilerinin (Emekli Sandığı, 4C) aylığı memur maaşlarıyla aynı oranda artar: enflasyon farkının üstüne %${D.yeniTs} toplu sözleşme zammı uygulanır.</p>
${memurFormu('sonuc-memur', '35.000', d)}
<div id="sonuc-memur" aria-live="polite">${memurZamSonucu({ maas: 35000, ...d })}</div>
<p>Hesabın adımları <a href="${u('/memur-maas-zammi-hesaplama/')}">memur maaş zammı hesaplama</a> sayfasındadır.</p>
<h2>Zammın dayandığı enflasyon verisi</h2>
${enflasyonTablosu()}
<h2>SSK, Bağ-Kur ve memur emeklisinin zammı neden farklı?</h2>
<ul>
<li><strong>SSK ve Bağ-Kur emeklileri (4A, 4B):</strong> geçen altı ayın enflasyonunun tamamını alır. Ocak zammı Temmuz–Aralık, Temmuz zammı Ocak–Haziran enflasyonudur.</li>
<li><strong>Memur emeklileri (4C):</strong> Temmuz ayında %${D.oncekiTs} toplu sözleşme zammını önceden aldı. Şimdi yalnızca enflasyonun bu oranı aşan kısmını ve yeni dönemin %${D.yeniTs} zammını alır.</li>
</ul>
<p class="not">Sonuç bilgilendirme amaçlıdır; kesin tutar SGK tarafından hesaplanır ve e-Devlet üzerinden görülebilir. Çalışan maaşları için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracını kullanın.</p>`,
  };
}

function kiraSayfasi(B) {
  const { p, yil, u } = B;
  return {
    yol: '/kira-artis-orani-hesaplama/',
    baslik: `Kira Artış Oranı Hesaplama ${yil}: Yeni Kira Ne Kadar Olur?`,
    aciklama: `Mevcut kiranızı ve artış oranını yazın; yeni kirayı, aylık ve yıllık artışı hesaplayın. Kira artışında yasal üst sınır (TÜFE on iki aylık ortalama) nasıl uygulanır?`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar'], ['/zam-hesaplama/', 'Zam hesaplama']],
    icerik: `<h1>Kira artış oranı hesaplama <span class="yil">${yil}</span></h1>
<p class="giris">Mevcut kiranızı ve uygulanacak artış oranını yazın; yeni kira bedelini, aylık ve yıllık artışı hesaplayalım.</p>
${duzForm('kira', 'Mevcut kira (TL)', 'Kira artış oranı (%)', '20.000', 30)}
<div id="sonuc" aria-live="polite">${zamSonucu(p, yil, { maas: 20000, oran: 30, tur: 'net', ad: 'kira' })}</div>
<p class="uyari">Formdaki %30 <strong>örnek</strong> bir orandır. Yasal üst sınır her ay değişir; sözleşmenizin yenilendiği ay için TÜİK'in açıkladığı “on iki aylık ortalamalara göre TÜFE değişim oranı”nı yazın.</p>
<h2>Kira artışında yasal üst sınır nedir?</h2>
<p>Konut ve çatılı işyeri kiralarında, yenilenen kira dönemi için yapılacak artış, bir önceki kira yılında tüketici fiyat endeksindeki <strong>on iki aylık ortalamalara göre değişim oranını</strong> geçemez. Bu oran, yıllık enflasyondan (bir önceki yılın aynı ayına göre değişim) farklıdır ve TÜİK tarafından her ayın başında açıklanır. Sözleşmede daha düşük bir artış oranı kararlaştırılmışsa o oran uygulanır.</p>
<p>Beş yıldan uzun süren kira ilişkilerinde ve beş yılın sonundaki her yenilemede kira bedelini, taraflar anlaşamazsa hâkim emsal kiralara ve hakkaniyete göre belirleyebilir.</p>
<h2>Kira artışı nasıl hesaplanır?</h2>
<p>Yeni kira, mevcut kiranın <strong>(1 + artış oranı ÷ 100)</strong> ile çarpılmasıyla bulunur. Örneğin 20.000 TL kiraya %30 artış: 20.000 × 1,30 = ${tl(zamUygula(20000, 30).yeni)}.</p>
<h2>Kira artış tablosu</h2>
${caprazTablo('Mevcut kira', [10000, 15000, 20000, 25000, 30000, 40000, 50000], [20, 25, 30, 35, 40, 45])}
<p class="not">Sonuç bilgilendirme amaçlıdır; hukuki danışmanlık yerine geçmez. Maaşınıza gelen zammı kira artışıyla karşılaştırmak için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> aracını kullanın.</p>`,
  };
}

export function uret(B) {
  return [memurSayfasi(B), emekliSayfasi(B), kiraSayfasi(B)];
}
