// Emekli maaşı zammı, memur zammı ve kira artışı hesaplama sayfaları.
// Güncel enflasyon oranları siteye gömülmez (her ay değişir); kullanıcı oranı kendisi yazar.
import { zamUygula, memurZammi } from '../../ortak/zam.js';
import { tl, yuzde } from '../../ortak/bicim.js';
import { zamSonucu, memurZamSonucu } from '../../ortak/gorunum.js';

const alan = (etiket, girdi) => `<label class="alan"><span>${etiket}</span>${girdi}</label>`;
const tutar = (ad, deger) => `<input name="${ad}" inputmode="decimal" autocomplete="off" value="${deger}" required>`;
const puan = (x) => yuzde(Math.round(x * 100) / 10000);

// 8. Dönem Toplu Sözleşme (Kamu Görevlileri Hakem Kurulu kararı, Resmî Gazete 27.08.2025).
const TOPLU_SOZLESME = { 2026: [11, 7], 2027: [5, 4] };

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
${alan('Geçen 6 ayın enflasyonu (%)', tutar('enflasyon', String(d.enflasyon)))}
${alan('Geçen dönemin toplu sözleşme zammı (%)', tutar('oncekiTs', String(d.oncekiTs)))}
${alan('Yeni dönemin toplu sözleşme zammı (%)', tutar('yeniTs', String(d.yeniTs)))}
<button type="submit">Hesapla</button>
</form>`;
}

function memurTablosu(d) {
  const satirlar = [4, 6, 7, 8, 10, 12, 14, 16].map((enf) => {
    const m = memurZammi({ ...d, enflasyon: enf });
    return `<tr><th scope="row">%${enf}</th><td>${m.fark > 0 ? puan(m.fark) : 'yok'}</td><td class="net">${puan(m.toplam)}</td><td>${tl(zamUygula(60000, m.toplam).yeni)}</td></tr>`;
  });
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">6 aylık enflasyon</th><th scope="col">Enflasyon farkı</th><th scope="col">Toplam zam</th><th scope="col">60.000 TL maaş kaç olur?</th></tr></thead>
<tbody>${satirlar.join('')}</tbody>
</table></div>`;
}

/** Sıradaki zam döneminin varsayılanları: yılın ikinci yarısındaysak Ocak zammı hesaplanır. */
function memurVarsayilan(yil) {
  const bu = TOPLU_SOZLESME[yil];
  const gelecek = TOPLU_SOZLESME[yil + 1];
  if (!bu || !gelecek) return null;
  return { oncekiTs: bu[1], yeniTs: gelecek[0], enflasyon: 10, donem: `Ocak ${yil + 1}`, onceki: `Temmuz–Aralık ${yil}` };
}

function memurSayfasi(B) {
  const { yil, u } = B;
  const d = memurVarsayilan(yil) ?? { oncekiTs: 5, yeniTs: 4, enflasyon: 10, donem: 'sıradaki dönem', onceki: 'geçen altı ay' };
  const ts = Object.entries(TOPLU_SOZLESME);
  return {
    yol: '/memur-maas-zammi-hesaplama/',
    baslik: `Memur Maaş Zammı Hesaplama ${yil + 1}: Enflasyon Farkı ve Toplu Sözleşme`,
    aciklama: `${d.donem} memur zammını hesaplayın: geçen altı ayın enflasyonunu yazın; enflasyon farkını, toplu sözleşme zammıyla birlikte toplam zam oranını ve zamlı maaşınızı görün.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar'], ['/zam-hesaplama/', 'Zam hesaplama']],
    icerik: `<h1>Memur maaş zammı hesaplama <span class="yil">${yil + 1}</span></h1>
<p class="giris">Memur ve memur emeklisi zammı iki parçadan oluşur: geçen altı ayın <strong>enflasyon farkı</strong> ve yeni dönemin <strong>toplu sözleşme zammı</strong>. Maaşınızı ve enflasyonu yazın; toplam zam oranını ve zamlı maaşınızı hesaplayalım.</p>
${memurFormu('sonuc', '60.000', d)}
<div id="sonuc" aria-live="polite">${memurZamSonucu({ maas: 60000, ...d })}</div>
<p class="uyari">Formdaki %${d.enflasyon} enflasyon <strong>örnek</strong> bir değerdir. ${d.onceki} dönemi enflasyonu, TÜİK'in altı aylık verisi açıklandığında kesinleşir; gerçek oranı kendiniz yazın. Toplu sözleşme oranları ${d.donem} dönemi için önceden doldurulmuştur.</p>
<h2>Memur zammı nasıl hesaplanır?</h2>
<p>Önce enflasyon farkı bulunur: geçen altı ayın enflasyonu, aynı dönemde verilen toplu sözleşme zammını aştıysa aradaki fark maaşa eklenir: <strong>(1 + enflasyon) ÷ (1 + toplu sözleşme zammı) − 1</strong>. Enflasyon zammın altında kaldıysa fark verilmez. Ardından yeni dönemin toplu sözleşme zammı bu tutarın üstüne uygulanır; iki oran toplanmaz, birbiriyle çarpılır.</p>
<p>Örnek: enflasyon %${d.enflasyon}, geçen dönemin zammı %${d.oncekiTs}, yeni dönemin zammı %${d.yeniTs} ise enflasyon farkı ${puan(memurZammi(d).fark)}, toplam zam ${puan(memurZammi(d).toplam)} olur.</p>
<h2>Enflasyona göre ${d.donem} memur zammı tablosu</h2>
<p>Geçen dönemin zammı %${d.oncekiTs}, yeni dönemin zammı %${d.yeniTs} alınarak hesaplanmıştır.</p>
${memurTablosu(d)}
<h2>Toplu sözleşme zam oranları</h2>
<div class="tablo-kap"><table class="tablo iki"><tbody>${ts.map(([y, [a, b]]) => `<tr><th scope="row">${y} Ocak–Haziran</th><td>%${a}</td></tr><tr><th scope="row">${y} Temmuz–Aralık</th><td>%${b}</td></tr>`).join('')}</tbody></table></div>
<p>Oranlar, Kamu Görevlileri Hakem Kurulu'nun 8. Dönem Toplu Sözleşme kararından alınmıştır.</p>
<h2>Hesap neden yaklaşık?</h2>
<p>Zam oranı maaş katsayılarına uygulanır. Taban aylığa yapılan sabit artışlar, ek ödemeler, aile ve çocuk yardımı ile yıl içinde değişen gelir vergisi dilimi net maaşı ayrıca etkiler; bu yüzden elinize geçen tutar buradaki sonuçtan bir miktar farklı olabilir. Memur emeklilerinin aylığı da aynı oranla artar.</p>
<p class="not">Sonuç bilgilendirme amaçlıdır. SSK ve Bağ-Kur emeklileri için <a href="${u('/emekli-maasi-zam-hesaplama/')}">emekli maaşı zam hesaplama</a>, diğer hesaplar için <a href="${u('/zam-hesaplama/')}">zam hesaplama</a> sayfasına bakın.</p>`,
  };
}

function emekliSayfasi(B) {
  const { p, yil, u } = B;
  const d = memurVarsayilan(yil) ?? { oncekiTs: 5, yeniTs: 4, enflasyon: 10, donem: 'sıradaki dönem', onceki: 'geçen altı ay' };
  return {
    yol: '/emekli-maasi-zam-hesaplama/',
    baslik: `Emekli Maaşı Zam Hesaplama ${yil + 1}: SSK, Bağ-Kur ve Memur Emeklisi`,
    aciklama: `Emekli aylığınıza gelecek zammı hesaplayın. SSK ve Bağ-Kur emeklileri için altı aylık enflasyona göre, memur emeklileri için enflasyon farkı ve toplu sözleşme zammına göre zamlı emekli maaşı.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar'], ['/zam-hesaplama/', 'Zam hesaplama']],
    icerik: `<h1>Emekli maaşı zam hesaplama <span class="yil">${yil + 1}</span></h1>
<p class="giris">Emekli aylıkları yılda iki kez, Ocak ve Temmuz aylarında artar. Aylığınızı ve zam oranını yazın; zamlı emekli maaşınızı hesaplayalım.</p>
<h2>SSK ve Bağ-Kur emeklisi zammı</h2>
<p>İşçi ve esnaf emeklilerinin (4A ve 4B) aylığı, geçen altı ayın enflasyonu (TÜFE) kadar artar.</p>
${duzForm('emekli', 'Mevcut emekli aylığı (TL)', 'Altı aylık enflasyon / zam oranı (%)', '25.000', 10)}
<div id="sonuc" aria-live="polite">${zamSonucu(p, yil, { maas: 25000, oran: 10, tur: 'net', ad: 'emekli' })}</div>
<p class="uyari">Formdaki %10 <strong>örnek</strong> bir orandır. Gerçek zam oranı, TÜİK altı aylık enflasyonu açıkladığında (Ocak ve Temmuz aylarının ilk günlerinde) kesinleşir; açıklanan oranı kendiniz yazın.</p>
<h2>Enflasyona göre zamlı emekli maaşı tablosu</h2>
${caprazTablo('Mevcut aylık', [17500, 20000, 22500, 25000, 30000, 35000, 40000, 50000], [6, 8, 10, 12, 14, 16])}
<h2>Memur emeklisi zammı</h2>
<p>Memur emeklilerinin (Emekli Sandığı, 4C) aylığı memur maaşlarıyla aynı oranda artar: geçen dönemin enflasyon farkı ile yeni dönemin toplu sözleşme zammı birlikte uygulanır.</p>
${memurFormu('sonuc-memur', '35.000', d)}
<div id="sonuc-memur" aria-live="polite">${memurZamSonucu({ maas: 35000, ...d })}</div>
<p>Hesabın ayrıntısı ve enflasyona göre zam tablosu <a href="${u('/memur-maas-zammi-hesaplama/')}">memur maaş zammı hesaplama</a> sayfasındadır.</p>
<h2>Emekli zammı nasıl belirlenir?</h2>
<ul>
<li><strong>SSK ve Bağ-Kur emeklileri:</strong> Ocak zammı Temmuz–Aralık, Temmuz zammı Ocak–Haziran enflasyonu kadardır.</li>
<li><strong>Memur emeklileri:</strong> toplu sözleşmede belirlenen oran ile, enflasyon bu oranı aştıysa enflasyon farkı.</li>
<li><strong>En düşük emekli aylığı:</strong> yasayla belirlenen alt sınırın altında kalan aylıklar bu sınıra tamamlanır; zam hesaplanan kök aylığa uygulandığı için alt sınırdan aylık alanların eline geçen tutar farklı artabilir.</li>
</ul>
<p class="not">Sonuç bilgilendirme amaçlıdır; kesin tutar SGK tarafından hesaplanır ve e-Devlet üzerinden görülebilir.</p>`,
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
