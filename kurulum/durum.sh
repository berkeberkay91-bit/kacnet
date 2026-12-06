#!/bin/bash
# Sitenin canlı durumunu gösterir: son yayın turları, yayındaki sayfa sayısı ve örnek sayfaların yanıtı.
#
#   bash kurulum/durum.sh
set -uo pipefail
cd "$(dirname "$0")/.."
SITE="$(node -e 'console.log(JSON.parse(require("node:fs").readFileSync("site.config.json","utf8")).siteUrl)')"

echo "== Site: $SITE"
for YOL in "/" "/50000-tl-brut-kac-net/" "/asgari-ucret/" "/en/" "/sitemap.xml"; do
  KOD="$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$SITE$YOL")"
  echo "  $KOD  $YOL"
done
SAYFA="$(curl -s -m 20 "$SITE/sitemap.xml" | grep -o '<loc>' | wc -l | tr -d ' ')"
echo "  yayındaki sayfa sayısı (sitemap): $SAYFA"
KUR="$(curl -s -m 20 "$SITE/asgari-ucret/" | grep -o 'tarihli kuruyla[^<]*' | head -1)"
echo "  döviz: ${KUR:-bölüm yok}"

echo "== Son yayın turları"
gh run list --workflow yayin.yml --limit 5 2>/dev/null || echo "  (gh ile okunamadı)"
