#!/bin/bash
# Satın alınan alan adını siteye bağlar: site adresini günceller, GitHub Pages'e özel alan adını
# tanımlar ve girilmesi gereken DNS kayıtlarını yazdırır.
#
#   bash kurulum/alan-adi-bagla.sh ornek.com
set -euo pipefail
ALAN="${1:?kullanım: bash kurulum/alan-adi-bagla.sh alanadi.com}"
[[ "$ALAN" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "hata: alan adını https:// olmadan, küçük harfle yazın (ornek.com)"; exit 1; }
cd "$(dirname "$0")/.."
DEPO="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
SAHIP="${DEPO%%/*}"

ALAN="$ALAN" node -e '
const fs = require("node:fs");
const a = JSON.parse(fs.readFileSync("site.config.json", "utf8"));
a.siteUrl = "https://" + process.env.ALAN;
fs.writeFileSync("site.config.json", JSON.stringify(a, null, 2) + "\n");
'
node --test >/dev/null
KUR_YOK=1 node src/site/yapi.js >/dev/null
gh api -X PUT "repos/$DEPO/pages" -f cname="$ALAN" >/dev/null
git add site.config.json
git commit -q -m "Alan adı: $ALAN"
git push -q origin HEAD:yayin

cat <<BILGI
tamam: site adresi https://$ALAN olarak ayarlandı ve yayına gönderildi.

Alan adını aldığınız firmanın DNS panelinde şu kayıtları girin:

  Tür    Ad    Değer
  A      @     185.199.108.153
  A      @     185.199.109.153
  A      @     185.199.110.153
  A      @     185.199.111.153
  CNAME  www   $SAHIP.github.io

DNS yayıldıktan sonra (çoğu zaman 1 saat içinde) HTTPS'i zorunlu kılın:

  gh api -X PUT repos/$DEPO/pages -F https_enforced=true

Eski github.io adresi yeni alan adına kendiliğinden yönlenir.

Site yeni adreste açıldıktan sonra bütün sayfaları arama motorlarına bir kez bildirin:

  node src/site/yapi.js && node src/site/indexnow.js hepsi
BILGI
