#!/bin/bash
# Bakım denetimi: `claude/` önekli dallardaki VERİ güncellemelerini sınar ve geçenleri yayin dalına alır.
#
# Zamanlanmış bakım görevi siteye doğrudan yazmaz; yalnızca `claude/...` adlı bir dala gönderir.
# Bu betik (GitHub Actions'ta, her zaman yayin dalındaki sürümüyle) o dalı şu kapılardan geçirir:
#   1. Dal, yayin dalının doğrudan devamı olmalı (ileri sarma; birleştirme commit'i yok).
#   2. Yalnızca izinli veri dosyaları değişmiş olmalı (kod, test, iş akışı değişikliği reddedilir).
#   3. Bütün testler geçmeli (resmî sağlama + veri bütünlüğü) ve site derlenebilmeli.
# Hepsi geçerse yayin dalı o commit'e ileri sarılır. Geçmezse yayin dalı değişmez; dal silinir ve
# nedeni bir GitHub kaydına (issue) yazılır.
#
#   bash kurulum/bakim-birlestir.sh          # denetle ve uygunsa yayin dalına al
#   KURU=1 bash kurulum/bakim-birlestir.sh   # yalnızca denetle; hiçbir şey gönderme, silme, kayıt açma
set -uo pipefail
cd "$(dirname "$0")/.."
IZINLI='^veri/(parametreler|asgari-ucret-gecmis)\.json$'
KURU="${KURU:-0}"
GECICI="$(mktemp -d)"
trap 'git worktree remove --force "$GECICI/calisma" >/dev/null 2>&1; rm -rf "$GECICI"' EXIT

git fetch --quiet --prune origin '+refs/heads/yayin:refs/remotes/origin/yayin' '+refs/heads/claude/*:refs/remotes/origin/claude/*' || { echo "hata: uzak depo okunamadı"; exit 1; }
TABAN="$(git rev-parse origin/yayin)"
ADAYLAR="$(git for-each-ref --sort=-committerdate --format='%(refname:short)' 'refs/remotes/origin/claude/')"
if [ -z "$ADAYLAR" ]; then echo "bakım: bekleyen dal yok"; exit 0; fi

dal_sil() {
  [ "$KURU" = "1" ] && return 0
  git push --quiet origin --delete "$1" >/dev/null 2>&1 || echo "bakım: $1 silinemedi"
}

reddet() { # $1 dal, $2 neden, $3 ayrıntı
  echo "::warning::bakım: $1 reddedildi — $2"
  [ -n "$3" ] && echo "$3" | sed 's/^/    /'
  [ "$KURU" = "1" ] && return 0
  if [ -n "${GH_TOKEN:-}" ]; then
    printf 'Bakım dalı `%s` yayına alınmadı.\n\n**Neden:** %s\n\n```\n%s\n```\n\nSite değişmedi; yayındaki sürüm çalışmaya devam ediyor. Dal silindi.\n' "$1" "$2" "$3" \
      | gh issue create --title "Bakım dalı reddedildi: $1" --body-file - >/dev/null 2>&1 || echo "bakım: kayıt açılamadı"
  fi
  dal_sil "$1"
}

ALINAN=""
for DAL in $ADAYLAR; do
  AD="${DAL#origin/}"
  SHA="$(git rev-parse "$DAL")"
  if git merge-base --is-ancestor "$SHA" "$TABAN"; then
    echo "bakım: $AD yayin dalında zaten var; dal temizleniyor"
    dal_sil "$AD"
    continue
  fi
  if [ -n "$ALINAN" ]; then
    echo "bakım: $AD sonraki tura kaldı (bir turda tek dal alınır)"
    continue
  fi
  if ! git merge-base --is-ancestor "$TABAN" "$SHA"; then
    reddet "$AD" "dal, yayin dalının doğrudan devamı değil" ""
    continue
  fi
  DEGISEN="$(git -c core.quotePath=true diff --name-only "$TABAN" "$SHA")"
  if [ -z "$DEGISEN" ]; then
    echo "bakım: $AD içinde değişiklik yok; dal temizleniyor"
    dal_sil "$AD"
    continue
  fi
  if echo "$DEGISEN" | grep -Eqv "$IZINLI"; then
    reddet "$AD" "izinli veri dosyaları dışında değişiklik var" "$(echo "$DEGISEN" | grep -Ev "$IZINLI")"
    continue
  fi

  # Sınama ayrı bir çalışma kopyasında yapılır: kod yayin dalının kodudur, daldan yalnızca veri alınır.
  echo "bakım: $AD sınanıyor — değişen: $(echo "$DEGISEN" | tr '\n' ' ')"
  git worktree remove --force "$GECICI/calisma" >/dev/null 2>&1
  git worktree add --quiet --detach "$GECICI/calisma" "$TABAN" || { echo "hata: çalışma kopyası açılamadı"; exit 1; }
  if ! git -C "$GECICI/calisma" checkout --quiet "$SHA" -- veri/parametreler.json veri/asgari-ucret-gecmis.json; then
    reddet "$AD" "veri dosyaları daldan alınamadı (silinmiş olabilir)" ""
    continue
  fi
  if (cd "$GECICI/calisma" && node --test) >"$GECICI/test.txt" 2>&1 && (cd "$GECICI/calisma" && KUR_YOK=1 node src/site/yapi.js) >"$GECICI/derleme.txt" 2>&1; then
    echo "bakım: $AD testleri ve derlemeyi geçti — $(head -1 "$GECICI/derleme.txt")"
    if [ "$KURU" = "1" ]; then
      echo "bakım: kuru çalıştırma; yayin dalı değiştirilmedi"
    elif git push --quiet origin "$SHA:refs/heads/yayin"; then
      echo "bakım: yayin dalı ${SHA:0:7} commit'ine ileri sarıldı"
      ALINAN="$AD"
      TABAN="$SHA"
      dal_sil "$AD"
    else
      echo "::error::bakım: yayin dalına gönderilemedi"
      exit 1
    fi
  else
    reddet "$AD" "testler ya da derleme geçmedi" "$(grep -hE '^(✖|not ok)|AssertionError|Error:|^\s+(actual|expected):' "$GECICI/test.txt" "$GECICI/derleme.txt" 2>/dev/null | head -20)"
  fi
done

[ -n "${GITHUB_OUTPUT:-}" ] && echo "alinan=$ALINAN" >> "$GITHUB_OUTPUT"
echo "bakım: bitti — alınan: ${ALINAN:-yok}"
