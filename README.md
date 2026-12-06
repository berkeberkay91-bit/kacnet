# KaçNet

Türkiye için maaş ve bordro hesaplayıcıları: brütten nete, netten brüte, işveren maliyeti, asgari ücret ve zam
senaryoları, kıdem ve ihbar tazminatı, işsizlik maaşı, fazla mesai. Site statiktir; her şey tek bir derleme
betiğiyle üretilir ve GitHub Actions ile kendiliğinden yayımlanır.

- Bağımlılık yok: yalnızca Node.js (20+) standart kitaplığı.
- Tek hesap motoru (`src/ortak/`) hem derlemede hem tarayıcıda çalışır; statik sayfadaki rakam ile canlı
  hesaplayıcı ayrışamaz.
- Motor, resmî net asgari ücreti ve işverene maliyeti kuruşu kuruşuna üretmeden yayına çıkamaz.

## Komutlar

```bash
node --test                 # motor testleri
node src/site/yapi.js       # dist/ altına derle (KUR_YOK=1 ile döviz çağrısı atlanır)
node src/site/onizle.js     # http://127.0.0.1:4173/... adresinde önizle
bash kurulum/durum.sh       # yayındaki sitenin durumu
```

## Yapı

| Yol | İçerik |
|---|---|
| `veri/parametreler.json` | Yıllara göre resmî parametreler ve kaynak listesi |
| `veri/asgari-ucret-gecmis.json` | Yıllara göre brüt ve net asgari ücret |
| `src/ortak/` | Hesap motoru, biçimlendirme ve HTML parçaları (tarayıcıya da gider) |
| `src/site/sayfalar/` | Sayfa üreticileri |
| `src/site/tutarlar.js` | Tutar başına sayfa üretilecek brüt ve net tutar listeleri |
| `src/site/yapi.js` | Derleme betiği |
| `src/site/indexnow.js` | Değişen sayfaları arama motorlarına bildirir |
| `test/` | Resmî rakamlarla karşılaştırmalı testler |
| `.github/workflows/yayin.yml` | Test → derleme → yayın → bildirim |

## Otomasyon

`yayin` dalına yapılan her gönderim ve her gün 06:23'teki zamanlanmış tur şu adımları çalıştırır: testler,
derleme (güncel döviz kuruyla), GitHub Pages'e dağıtım ve değişen sayfaların IndexNow ile bildirimi. Testler
geçmezse yayın yapılmaz.

Parametrelerin değiştiği dönemlerde (aralık ortası – ocak ortası, temmuz başı) zamanlanmış bir bakım görevi
[BAKIM.md](BAKIM.md) yönergesini uygular: resmî kaynakları denetler ve bir değişiklik varsa `veri/` klasörünü
güncelleyip `claude/` önekli bir dala gönderir. “Bakım denetimi” iş akışı (`.github/workflows/bakim.yml`) bu
dalı sınar; yalnızca izinli veri dosyaları değişmişse ve bütün testler geçiyorsa `yayin` dalına alır ve yayını
başlatır. Geçmeyen dal silinir, nedeni depoda bir kayıt (issue) olarak açılır; site değişmez.

## Ayarlar

```bash
bash kurulum/alan-adi-bagla.sh ornek.com                       # özel alan adı
bash kurulum/ayar.sh googleDogrulama <kod>                     # Search Console doğrulaması
bash kurulum/ayar.sh gaOlcumId G-XXXXXXXXXX                    # Google Analytics 4
bash kurulum/ayar.sh adsensePubId ca-pub-1234567890123456      # AdSense (reklam betiği + ads.txt)
```

## Yeni yıl parametreleri nasıl eklenir?

Asgari ücret aralık sonunda, gelir vergisi dilimleri yılın son günlerinde, kıdem tazminatı tavanı ocak başında
açıklanır. Geçiş iki aşamalıdır.

**Aşama 1 — asgari ücret açıklandığı gün (yıl dönmeden).** `veri/parametreler.json` içindeki `sonrakiYil`
alanını doldurun ve `surum` tarihini güncelleyin:

```json
"sonrakiYil": { "yil": 2027, "asgariBrut": 0, "asgariNet": 0, "aciklanmaTarihi": "YYYY-AA-GG", "kaynak": "https://www.csgb.gov.tr/..." }
```

`asgariBrut` ve `asgariNet` Bakanlığın açıkladığı aylık tutarlardır. Test, brütün resmî neti kuruşu kuruşuna
verdiğini ve kaynağın resmî bir site olduğunu denetler. Bu alan dolunca asgari ücret sayfası ile bütün zam
senaryosu sayfaları açıklanan tutarı gösterir; diğer maaş hesapları eski yılın parametreleriyle sürer.

**Aşama 2 — vergi dilimleri de yayımlandığında (yıl geçişi).**

1. `veri/parametreler.json` içinde `yillar` altına yeni yılın bloğunu ekleyin (bir önceki yılı kopyalayıp
   değiştirin). Zorunlu alanlar: `asgariUcret` (brüt), `resmiAsgariNet` ve `resmiAsgariMaliyet` (Bakanlığın
   açıkladığı tutarlar; test bunlarla sağlama yapar), `sgk` oranları ve `tavanCarpani`, `gelirVergisi` dilimleri
   (ücret gelirleri tarifesi), `damgaOrani`, `kidemTavani` (ocakta tek satır; temmuzda ikinci satır eklenir),
   `engellilikIndirimi`, `issizlikOdenegi`.
2. `guncelYil` ve `surum` alanlarını güncelleyin; `sonrakiYil` alanını bir sonraki yıla taşıyıp değerlerini
   `null` yapın; `kaynaklar` listesindeki bağlantıları yeni yılın resmî yayınlarıyla değiştirin.
3. `veri/asgari-ucret-gecmis.json` dosyasına yeni dönemi ekleyin.
4. `node --test` çalıştırın. “Resmî sağlama” testi her yıl bloğu için kendiliğinden koşar; geçmiyorsa
   parametrelerden biri yanlıştır, yayına göndermeyin.
5. Değişikliği `yayin` dalına gönderin; site birkaç dakikada yeni yıla geçer.

Her rakam resmî kaynaktan (Resmî Gazete, SGK, Çalışma ve Sosyal Güvenlik Bakanlığı, İŞKUR) alınmalı; basındaki
tahminler kullanılmamalıdır.
