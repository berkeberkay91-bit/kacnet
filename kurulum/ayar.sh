#!/bin/bash
# site.config.json içindeki bir ayarı değiştirir, commit'ler ve yayına gönderir.
# Gönderim, GitHub Actions'taki "Yayın" iş akışını tetikler; site 1-2 dakikada güncellenir.
#
#   bash kurulum/ayar.sh adsensePubId ca-pub-1234567890123456   # AdSense yayıncı kimliği (reklam + ads.txt)
#   bash kurulum/ayar.sh googleDogrulama AbCdEf...               # Search Console HTML etiketi doğrulama kodu
#   bash kurulum/ayar.sh gaOlcumId G-XXXXXXXXXX                  # Google Analytics 4 ölçüm kimliği
#   bash kurulum/ayar.sh iletisimEposta ad@ornek.com             # İletişim sayfasında görünen e-posta adresi
set -euo pipefail
ANAHTAR="${1:?kullanım: bash kurulum/ayar.sh <anahtar> <değer>}"
DEGER="${2:?kullanım: bash kurulum/ayar.sh <anahtar> <değer>}"
cd "$(dirname "$0")/.."

case "$ANAHTAR" in
  adsensePubId) [[ "$DEGER" =~ ^ca-pub-[0-9]{16}$ ]] || { echo "hata: AdSense kimliği ca-pub- ile başlayan 16 haneli olmalı"; exit 1; } ;;
  gaOlcumId) [[ "$DEGER" =~ ^G-[A-Z0-9]+$ ]] || { echo "hata: ölçüm kimliği G-XXXXXXXXXX biçiminde olmalı"; exit 1; } ;;
  googleDogrulama) [[ "$DEGER" =~ ^[A-Za-z0-9_,-]+$ ]] || { echo "hata: yalnızca content=\"...\" içindeki kodu verin"; exit 1; } ;;
  iletisimEposta) [[ "$DEGER" =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || { echo "hata: geçerli bir e-posta adresi verin"; exit 1; } ;;
  *) echo "hata: bilinmeyen anahtar '$ANAHTAR' (adsensePubId | gaOlcumId | googleDogrulama | iletisimEposta)"; exit 1 ;;
esac

ANAHTAR="$ANAHTAR" DEGER="$DEGER" node -e '
const fs = require("node:fs");
const a = JSON.parse(fs.readFileSync("site.config.json", "utf8"));
a[process.env.ANAHTAR] = process.env.DEGER;
fs.writeFileSync("site.config.json", JSON.stringify(a, null, 2) + "\n");
'
node --test >/dev/null
KUR_YOK=1 node src/site/yapi.js >/dev/null
git add site.config.json
git commit -q -m "Ayar: $ANAHTAR"
git push -q origin HEAD:yayin
echo "tamam: $ANAHTAR ayarlandı ve yayına gönderildi. İlerleme: gh run watch"
