# Bakım yönergesi

Bu dosya, depoyu zamanlanmış olarak ziyaret eden bakım görevinin (bir yapay zekâ ajanı) uygulayacağı kuralları
içerir. Amaç tektir: **resmî bordro parametreleri değiştiğinde `veri/` klasörünü resmî kaynaktan güncellemek.**
Başka hiçbir iş yapılmaz.

## Değişmez kurallar

1. **Yalnızca şu iki dosya değiştirilir:** `veri/parametreler.json` ve `veri/asgari-ucret-gecmis.json`.
   `src/`, `test/`, `.github/`, `kurulum/` ve diğer her şey dokunulmazdır. Bir test geçmiyorsa çözüm veriyi
   düzeltmek ya da hiçbir şey göndermemektir; testi, kodu ya da iş akışını değiştirmek değildir.
2. **Her rakam resmî metinden okunur.** Geçerli kaynaklar: `resmigazete.gov.tr`, `csgb.gov.tr`, `gib.gov.tr`,
   `sgk.gov.tr`, `iskur.gov.tr`, `hmb.gov.tr`, `tccb.gov.tr`, `iletisim.gov.tr`. Haber siteleri yalnızca resmî
   belgeyi bulmak için kullanılabilir; rakam oradan alınmaz. Tahmin, yuvarlama, “muhtemelen” yoktur.
   Bakanlığın asgari ücret tablosu (`csgb.gov.tr/poco-pages/asgari-ucret/` ve oradaki PDF) yeni yılın tarih
   aralığını yazıyorsa tek başına yeterli resmî kaynaktır; Resmî Gazete'de yayımlanması beklenmez. Açıklanma
   tarihi tabloda yazmıyorsa Bakanlığın haber sayfasından ya da basından alınabilir.
3. **Yıl ve yürürlük tarihi metinde açıkça yazmalıdır.** Geçen yılın sayfasını yeni yıl sanmak en olası hatadır.
4. **Emin değilsen gönderme.** Resmî siteye erişilemiyorsa, metin okunamıyorsa ya da iki resmî kaynak birbirini
   tutmuyorsa hiçbir değişiklik yapma; durumu raporla. Bir sonraki çalıştırma yeniden dener.
5. **`yayin` dalına doğrudan gönderme.** Değişiklik `claude/` ile başlayan bir dala gönderilir (aşağıda).
   Depodaki “Bakım denetimi” iş akışı dalı sınar ve uygunsa yayına alır.
6. **İş yoksa hızlı bitir.** Açıklanmış yeni bir şey yoksa commit oluşturma; birkaç istekten fazla araştırma yapma.

## Adım 1 — Durumu oku

```bash
git checkout yayin && git pull --ff-only
node --test                     # başlamadan önce hepsi geçmeli
date +%Y-%m-%d
git push --dry-run origin HEAD:refs/heads/claude/erisim-sinamasi   # itme yetkisi sınaması; hiçbir şey göndermez
```

İtme sınaması başarısızsa bunu raporun ilk satırına yaz (depoya yazma yetkisi yok demektir) ve işe yine de
devam et: değişiklik gerekiyorsa hazırlayıp raporda tam olarak göster.

`veri/parametreler.json` içinden `guncelYil`, `sonrakiYil`, `surum` ve `yillar[guncelYil]` bloğunu oku.
Aşağıdaki işlerden koşulu sağlayan **ilkini** yap; hiçbiri sağlanmıyorsa raporla ve bitir.

## İş A — Gelecek yılın asgari ücreti açıklandı mı?

**Koşul:** `sonrakiYil.asgariBrut` boş (`null`) ve takvim yılı `guncelYil` ile aynı.

Çalışma ve Sosyal Güvenlik Bakanlığı'nın ya da Resmî Gazete'nin, `sonrakiYil.yil` yılı için aylık brüt ve net
asgari ücreti açıklayıp açıklamadığına bak. Açıklanmadıysa bitir. Açıklandıysa:

```json
"sonrakiYil": { "yil": 2027, "asgariBrut": <aylık brüt>, "asgariNet": <aylık net>, "aciklanmaTarihi": "YYYY-AA-GG", "kaynak": "<rakamın okunduğu resmî sayfanın adresi>" }
```

`surum` alanını bugünün tarihi yap. Başka alan değişmez.

## İş B — Yıl geçişi

**Koşul:** `yillar` içinde `guncelYil + 1` bloğu yok **ve** şu ikisi resmî olarak yayımlanmış:
(1) yeni yılın asgari ücreti, (2) yeni yılın **ücret gelirlerine uygulanan** gelir vergisi tarifesi
(Gelir Vergisi Genel Tebliği, Resmî Gazete; genellikle aralığın son günlerinde). Tarife yayımlanmadıysa bitir.

Tarifeyi iki resmî yerden oku (Resmî Gazete tebliği ve Gelir İdaresi Başkanlığı sayfası). İkincisi henüz
yayımlanmadıysa bekle; takvim 5 Ocak'ı geçtiyse Resmî Gazete metni tek başına yeterlidir. Tebliğde iki tarife
vardır; **ücret gelirleri** için olanı (üçüncü dilim sınırı daha yüksek olan) kullan.

`yillar` altına yeni yılın bloğunu ekle (önceki yılın bloğunu kopyalayıp şunları değiştir):

| Alan | Değer |
|---|---|
| `asgariUcret` | `[{ "ay": 1, "brut": <resmî aylık brüt> }]` |
| `resmiAsgariNet` | Bakanlığın açıkladığı aylık net |
| `resmiAsgariMaliyet` | Bakanlığın yayımladığı işverene maliyet tutarları: `tesviksiz`, `genel` (2 puan indirimli), `imalat` (5 puan indirimli). Resmî olarak yayımlanmamış olanı `null` bırak; en az biri dolu olmalı. |
| `gelirVergisi` | Ücret tarifesinin dilimleri; son dilimin `ust` değeri `null` |
| `kidemTavani` | Yeni dönemin tavanı resmî olarak açıklandıysa `[{ "ay": 1, "tutar": <tavan> }]`; açıklanmadıysa önceki yılın son tavanıyla `[{ "ay": 1, "tutar": <son tavan>, "gecici": true }]` |
| `asgariUcretDestegi` | Yeni yıl için resmî olarak açıklandıysa tutar; açıklanmadıysa `null` |
| `engellilikIndirimi` | Tebliğdeki yeni tutarlar; bulunamazsa alanı blokta bırakma |
| `sgk`, `damgaOrani`, `issizlikOdenegi` | Kanun değişikliği yoksa aynı kalır. “Resmî sağlama” testi işveren maliyetini tutturamıyorsa bir oran değişmiştir: resmî kaynağını bul; bulamazsan gönderme. |

Ayrıca: `guncelYil` yeni yıl olur; `sonrakiYil` bir sonraki yıla taşınır ve bütün değerleri `null` yapılır;
`surum` bugünün tarihi olur; `kaynaklar` listesindeki bağlantılar yeni yılın resmî yayınlarıyla değiştirilir;
`veri/asgari-ucret-gecmis.json` içindeki `donemler` listesinin sonuna `{ "donem": "<yıl>", "brut": …, "net": … }`
eklenir. Önceki yılın bloğu silinmez.

## İş C — Geçici kıdem tavanı

**Koşul:** `yillar[guncelYil].kidemTavani` içinde `"gecici": true` olan satır var.

Bakanlık yeni dönemin kıdem tazminatı tavanını yayımladıysa tutarı yaz ve `gecici` alanını sil; `surum`
tarihini güncelle. Yayımlanmadıysa bitir.

## İş D — Temmuz güncellemesi

**Koşul:** takvim ayı Temmuz ya da sonrası ve `kidemTavani` içinde `"ay": 7` satırı yok.

1 Temmuz'dan geçerli kıdem tazminatı tavanı yayımlandıysa `{ "ay": 7, "tutar": <tavan> }` satırını ekle.
Ayrıca 1 Temmuz'dan geçerli bir asgari ücret ara zammı resmî olarak yayımlandıysa `asgariUcret` listesine
`{ "ay": 7, "brut": <yeni brüt> }` ekle, `veri/asgari-ucret-gecmis.json` içindeki son dönemi
`"<yıl> (Ocak–Haziran)"` ve `"<yıl> (Temmuz–Aralık)"` olarak ikiye ayır. Ara zam yoksa asgari ücrete dokunma.
`surum` tarihini güncelle.

## Adım 2 — Doğrula

```bash
node --test                          # hepsi geçmeli
KUR_YOK=1 node src/site/yapi.js      # "derlendi: ..." satırıyla bitmeli
git status --short                   # yalnızca veri/ altındaki iki dosya görünmeli
```

Testler şunları denetler: resmî brüt asgari ücret resmî neti ve işveren maliyetini kuruşu kuruşuna veriyor mu,
dilimler artan sırada mı, tutarlar önceki yılın gerisine düşüyor mu, kaynakların hepsi resmî mi, geçmiş tablosu
güncel yılla tutarlı mı. Biri geçmiyorsa veride hata vardır: rakamı kaynaktan yeniden oku. Düzeltemiyorsan
değişikliği geri al (`git checkout -- veri/`) ve raporla.

## Adım 3 — Gönder

```bash
git add veri/
git commit -m "Veri: <ne değişti, tek satır>" -m "Kaynak: <resmî adresler>"
git push origin HEAD:refs/heads/claude/bakim-$(date +%Y%m%d)
```

Oturumun sana verdiği çalışma dalı zaten `claude/` ile başlıyorsa ve başka dala itme reddediliyorsa o dala
gönder. `yayin` dalına gönderme, zorla itme (`--force`) kullanma. İtme reddedilirse nedenini raporla.

## Adım 4 — Raporla

Son mesajında kısaca yaz: itme sınamasının sonucu, hangi işin koşulu sağlandı, hangi resmî sayfalar okundu
(erişilemeyen resmî site varsa hangisi), hangi alanlar hangi değere çekildi, hangi dala gönderildi; ya da neden
hiçbir şey yapılmadı.
