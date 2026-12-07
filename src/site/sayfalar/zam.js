// Zam hesaplama aracı ve "yüzde N zam hesaplama" sayfaları.
import { asgariUcret } from '../../ortak/bordro.js';
import { zamUygula, brutZamNetEtkisi } from '../../ortak/zam.js';
import { tl, tam, yuzde } from '../../ortak/bicim.js';
import { zamSonucu, zamOraniSonucu } from '../../ortak/gorunum.js';
import { GENEL_ZAM_ORANLARI, ZAM_ORANLARI, genelZamYolu, zamYolu } from '../tutarlar.js';

const ANA_YOL = '/zam-hesaplama/';
const alan = (etiket, girdi) => `<label class="alan"><span>${etiket}</span>${girdi}</label>`;
const tutar = (ad, deger, zorunlu = true) => `<input name="${ad}" inputmode="decimal" autocomplete="off" value="${deger}"${zorunlu ? ' required' : ''}>`;
const puan = (x) => yuzde(Math.round(x * 100) / 10000);
const BRUT_ORNEKLER = [40000, 50000, 60000, 75000, 100000, 125000, 150000, 200000];
const NET_ORNEKLER = [20000, 25000, 30000, 35000, 40000, 50000, 60000, 75000, 100000];

/** Zam formu. Yüzde sayfalarında oran önceden doldurulur. */
function zamFormu(oran, maas = '50.000') {
  return `<form class="hesap" data-arac="zam" action="" method="get">
${alan('Mevcut maaş (TL)', tutar('maas', maas))}
${alan('Zam oranı (%)', tutar('oran', String(oran)))}
${alan('Maaş türü', `<select name="tur"><option value="brut">Brüt maaş — nete etkisini de göster</option><option value="net">Net maaş ya da başka bir tutar</option></select>`)}
${alan('Enflasyon (%) — isteğe bağlı', tutar('enflasyon', '', false))}
<button type="submit">Hesapla</button>
</form>`;
}

function brutTablosu(p, yil, oran, tutarlar) {
  const satirlar = tutarlar.map((b) => {
    const e = brutZamNetEtkisi(p, b, oran);
    return `<tr><th scope="row">${tl(b)}</th><td>${tl(e.yeniBrut)}</td><td>${tl(e.netOnce)}</td><td class="net">${tl(e.netSonra)}</td><td>${puan(e.ortNetOran)}</td></tr>`;
  });
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">Mevcut brüt</th><th scope="col">Zamlı brüt</th><th scope="col">Ocak neti (önce)</th><th scope="col">Ocak neti (sonra)</th><th scope="col">Yıllık ortalama net artışı</th></tr></thead>
<tbody>${satirlar.join('')}</tbody>
</table></div>`;
}

function netTablosu(oran) {
  const satirlar = NET_ORNEKLER.map((n) => {
    const z = zamUygula(n, oran);
    return `<tr><th scope="row">${tl(n)}</th><td class="net">${tl(z.yeni)}</td><td>${tl(z.artis)}</td><td>${tl(z.artis * 12)}</td></tr>`;
  });
  return `<div class="tablo-kap"><table class="tablo">
<thead><tr><th scope="col">Mevcut maaş</th><th scope="col">Zamlı maaş</th><th scope="col">Aylık artış</th><th scope="col">Yıllık artış</th></tr></thead>
<tbody>${satirlar.join('')}</tbody>
</table></div>`;
}

function anaSayfa(B) {
  const { p, yil, u } = B;
  const hedef = yil + 1;
  const yaygin = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60];
  return {
    yol: ANA_YOL,
    baslik: `Zam Hesaplama ${hedef}: Maaş Zammı ve Yüzde Zam Oranı Hesaplama`,
    aciklama: `Maaşınıza yüzde kaç zam gelirse ne kadar olur? Mevcut maaşı ve zam oranını yazın; zamlı brüt ve net maaşı, aylık artışı ve enflasyona göre reel zammı hesaplayın. Eski ve yeni maaştan zam oranını da bulun.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar']],
    icerik: `<h1>Zam hesaplama <span class="yil">${hedef}</span></h1>
<p class="giris">Mevcut maaşınızı ve zam oranını yazın; zamlı maaşınızı, aylık artışı ve brüt zammın net maaşınıza etkisini hesaplayalım.</p>
${zamFormu(30)}
<div id="sonuc" aria-live="polite">${zamSonucu(p, yil, { maas: 50000, oran: 30, tur: 'brut' })}</div>
<h2>Yüzde kaç zam aldım? Zam oranı hesaplama</h2>
<p>Eski ve yeni maaşınızı yazın; aldığınız zammın yüzde kaç olduğunu bulalım.</p>
<form class="hesap" data-arac="zamorani" data-hedef="sonuc-oran" action="" method="get">
${alan('Eski maaş (TL)', tutar('eski', '40.000'))}
${alan('Yeni maaş (TL)', tutar('yeni', '52.000'))}
${alan('Enflasyon (%) — isteğe bağlı', tutar('enflasyon', '', false))}
<button type="submit">Hesapla</button>
</form>
<div id="sonuc-oran" aria-live="polite">${zamOraniSonucu({ eski: 40000, yeni: 52000 })}</div>
<h2>Zam nasıl hesaplanır?</h2>
<p>Zamlı maaş, mevcut maaşın <strong>(1 + zam oranı ÷ 100)</strong> ile çarpılmasıyla bulunur. Örneğin 50.000 TL maaşa %30 zam: 50.000 × 1,30 = 65.000 TL. Zam tutarı ise 50.000 × 0,30 = 15.000 TL olur.</p>
<p>Zam oranını bulmak için yeni maaştan eski maaş çıkarılır, sonuç eski maaşa bölünür ve 100 ile çarpılır: (52.000 − 40.000) ÷ 40.000 × 100 = %30.</p>
<h2>Brüt maaşa yapılan zam nete aynı oranda yansır mı?</h2>
<p>Her zaman değil. Zam çoğunlukla brüt maaşa yapılır; net maaş ise SGK primi, gelir vergisi ve damga vergisi düşüldükten sonra kalan tutardır. Brüt maaş arttıkça yıl içinde üst gelir vergisi dilimine daha erken girilir, bu yüzden yıllık ortalama net artış oranı brüt zam oranının altında kalabilir. Yukarıdaki araç “brüt maaş” seçildiğinde bu farkı ${yil} yılı parametreleriyle hesaplar. Ayrıntılı aylık döküm için <a href="${u('/')}">brütten nete maaş hesaplama</a> aracını kullanabilirsiniz.</p>
<h2>Reel zam nedir?</h2>
<p>Reel zam, zammın enflasyondan arındırılmış hâlidir ve alım gücünüzün gerçekte ne kadar değiştiğini gösterir: <strong>(1 + zam) ÷ (1 + enflasyon) − 1</strong>. Örneğin %30 zam ve %35 enflasyonda reel zam yaklaşık −%3,7 olur; maaş rakam olarak artsa da alım gücü azalır. Araçtaki “enflasyon” alanına yıllık enflasyon oranını yazarak reel zammınızı görebilirsiniz.</p>
<h2>Sık aranan zam oranları</h2>
<ul class="izgara">${yaygin.map((n) => `<li><a href="${u(genelZamYolu(n))}">%${n} zam hesaplama<small>50.000 TL → ${tl(zamUygula(50000, n).yeni)}</small></a></li>`).join('')}</ul>
<h2>Bütün zam oranları</h2>
<p class="baglanti-listesi">${GENEL_ZAM_ORANLARI.map((n) => `<a href="${u(genelZamYolu(n))}">%${n}</a>`).join(' · ')}</p>
<p>Asgari ücret için ayrı bir tablo var: <a href="${u('/asgari-ucret-zam-senaryolari/')}">${hedef} asgari ücret zam senaryoları</a>.</p>
<h2>Diğer zam hesaplamaları</h2>
<ul class="izgara genis">
<li><a href="${u('/memur-maas-zammi-hesaplama/')}">Memur maaş zammı<small>Enflasyon farkı ve toplu sözleşme zammı</small></a></li>
<li><a href="${u('/emekli-maasi-zam-hesaplama/')}">Emekli maaşı zammı<small>SSK, Bağ-Kur ve memur emeklisi</small></a></li>
<li><a href="${u('/kira-artis-orani-hesaplama/')}">Kira artış oranı<small>Yeni kira ve yasal üst sınır</small></a></li>
</ul>
<p class="not">Sonuçlar bilgilendirme amaçlıdır. ${hedef} yılının vergi dilimleri ve prim tavanları açıklandığında net hesaplar yeni parametrelerle güncellenir.</p>`,
  };
}

function oranSayfasi(B, n) {
  const { p, yil, u } = B;
  const au = asgariUcret(p, 1);
  const ornek = zamUygula(50000, n);
  const ornekNet = brutZamNetEtkisi(p, 50000, n);
  const auZam = brutZamNetEtkisi(p, au.brut, n);
  const komsu = GENEL_ZAM_ORANLARI.filter((x) => x !== n && Math.abs(x - n) <= (n >= 60 ? 15 : 4));
  const asgariBaglanti = ZAM_ORANLARI.includes(n)
    ? ` Ayrıntılı kesinti ve işveren maliyeti dökümü için <a href="${u(zamYolu(n))}">asgari ücrete %${n} zam</a> sayfasına bakın.`
    : '';
  return {
    yol: genelZamYolu(n),
    baslik: `Yüzde ${n} Zam Hesaplama: %${n} Zam Ne Kadar Eder?`,
    aciklama: `Maaşa %${n} zam gelirse ne olur? 50.000 TL, %${n} zamla ${tl(ornek.yeni)} olur. Farklı brüt ve net maaşlar için %${n} zamlı tutar tablosu ve hesaplama aracı.`,
    betik: true,
    kirinti: [['/araclar/', 'Araçlar'], [ANA_YOL, 'Zam hesaplama']],
    icerik: `<h1>Yüzde ${n} zam hesaplama</h1>
<p class="giris">%${n} zam, maaşın ${tam(Math.round((1 + n / 100) * 100) / 100)} ile çarpılması demektir. 50.000 TL maaş %${n} zamla <strong>${tl(ornek.yeni)}</strong> olur; aylık artış ${tl(ornek.artis)}. Kendi maaşınızı yazarak hesaplayın.</p>
${zamFormu(n)}
<div id="sonuc" aria-live="polite">${zamSonucu(p, yil, { maas: 50000, oran: n, tur: 'brut' })}</div>
<h2>Brüt maaşa %${n} zam: net maaş ne olur?</h2>
<p>Aşağıdaki tablo, brüt maaşa %${n} zam yapıldığında Ocak ayı net maaşının ve yıllık ortalama netin nasıl değiştiğini ${yil} yılı parametreleriyle gösterir.</p>
${brutTablosu(p, yil, n, [au.brut, ...BRUT_ORNEKLER])}
<p>Örneğin 50.000 TL brüt maaş %${n} zamla ${tl(ornekNet.yeniBrut)} olur; Ocak neti ${tl(ornekNet.netOnce)} iken ${tl(ornekNet.netSonra)} seviyesine çıkar (ayda ${tl(ornekNet.netArtis)} artış).</p>
<h2>Net maaşa %${n} zam tablosu</h2>
<p>Zam doğrudan net maaşa ya da başka bir tutara (kira, ücret, fiyat) uygulanıyorsa hesap yalındır: tutar × ${tam(Math.round((1 + n / 100) * 100) / 100)}.</p>
${netTablosu(n)}
<h2>Asgari ücrete %${n} zam gelirse</h2>
<p>${yil} asgari ücreti brüt ${tl(au.brut)}, net ${tl(au.net)}. %${n} zam yapılırsa brüt ${tl(auZam.yeniBrut)}, net yaklaşık ${tl(auZam.netSonra)} olur (${yil} parametreleriyle).${asgariBaglanti}</p>
<h2>%${n} zam nasıl hesaplanır?</h2>
<p>Maaşınızı ${tam(n)} ile çarpıp 100'e bölerek zam tutarını bulun, sonra maaşınıza ekleyin. Kısa yol: maaş × ${tam(Math.round((1 + n / 100) * 100) / 100)}. Aldığınız zammın yüzde kaç olduğunu bilmiyorsanız <a href="${u(ANA_YOL)}">zam hesaplama</a> sayfasındaki zam oranı aracını kullanın.</p>
<h2>Yakın zam oranları</h2>
<ul class="izgara">${komsu.map((x) => `<li><a href="${u(genelZamYolu(x))}">%${x} zam<small>50.000 TL → ${tl(zamUygula(50000, x).yeni)}</small></a></li>`).join('')}</ul>
<p class="not">Sonuçlar bilgilendirme amaçlıdır; net tutarlar ${yil} yılı vergi ve prim parametreleriyle hesaplanmıştır.</p>`,
  };
}

export function uret(B) {
  return [anaSayfa(B), ...GENEL_ZAM_ORANLARI.map((n) => oranSayfasi(B, n))];
}
