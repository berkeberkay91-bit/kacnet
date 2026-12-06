// IndexNow: değişen sayfaları Bing, Yandex ve protokolü destekleyen diğer arama motorlarına bildirir.
//   node src/site/indexnow.js karsilastir   → yayındaki özet ile dist/ karşılaştırılır (dağıtımdan ÖNCE)
//   node src/site/indexnow.js gonder        → değişen adresler bildirilir (dağıtımdan SONRA)
//   node src/site/indexnow.js hepsi         → dist/ içindeki bütün sayfalar bildirilir (ilk yayın, alan adı değişikliği)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { ayarYukle, KOK } from './ayar.js';

const S = ayarYukle();
const GECICI = new URL('.gecici/', KOK);
const LISTE = new URL('degisen.json', GECICI);

async function karsilastir() {
  const yeni = JSON.parse(readFileSync(new URL('dist/sayfa-ozeti.json', KOK), 'utf8'));
  let eski = null;
  try {
    const yanit = await fetch(`${S.siteUrl}/sayfa-ozeti.json`, { signal: AbortSignal.timeout(20_000) });
    if (yanit.status === 404) eski = {}; // ilk yayın: her sayfa yeni
    else if (yanit.ok) eski = await yanit.json();
    else console.warn(`indexnow: yayındaki özet okunamadı (HTTP ${yanit.status})`);
  } catch (hata) {
    console.warn(`indexnow: yayındaki özet okunamadı — ${hata.message}`);
  }
  // Eski özet okunamadıysa "hepsi değişti" varsayılmaz; bu turda bildirim yapılmaz.
  const degisen = eski === null ? [] : Object.keys(yeni).filter((yol) => eski[yol] !== yeni[yol]);
  mkdirSync(GECICI, { recursive: true });
  writeFileSync(LISTE, JSON.stringify(degisen));
  console.log(`indexnow: ${Object.keys(yeni).length} sayfadan ${degisen.length} tanesi değişti${eski === null ? ' (karşılaştırma yapılamadı)' : ''}`);
}

const bekle = (ms) => new Promise((coz) => setTimeout(coz, ms));

// Arama motoru sahipliği, bildirim anında anahtar dosyasını çekerek doğrular. Dağıtımdan hemen sonra
// dosya henüz görünmeyebilir (403); bu yüzden kısa aralıklarla yeniden denenir.
async function bildir(yollar) {
  if (!yollar.length) {
    console.log('indexnow: bildirilecek değişiklik yok');
    return;
  }
  const site = new URL(`${S.siteUrl}/`);
  let hata = false;
  for (let i = 0; i < yollar.length; i += 10_000) {
    const parca = yollar.slice(i, i + 10_000);
    let durum = 0;
    for (let deneme = 1; deneme <= 4; deneme += 1) {
      try {
        const yanit = await fetch('https://api.indexnow.org/indexnow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            host: site.host,
            key: S.indexNowAnahtari,
            keyLocation: `${S.siteUrl}/${S.indexNowAnahtari}.txt`,
            urlList: parca.map((yol) => S.siteUrl + yol),
          }),
          signal: AbortSignal.timeout(30_000),
        });
        durum = yanit.status;
      } catch (h) {
        durum = 0;
        console.warn(`indexnow: istek gönderilemedi — ${h.message}`);
      }
      console.log(`indexnow: ${parca.length} adres bildirildi → HTTP ${durum || 'yanıt yok'} (deneme ${deneme})`);
      if (durum >= 200 && durum < 300) break;
      if (deneme < 4) await bekle(20_000);
    }
    if (!(durum >= 200 && durum < 300)) hata = true;
  }
  if (hata) process.exitCode = 1;
}

async function gonder() {
  if (!existsSync(LISTE)) throw new Error('önce "karsilastir" çalıştırılmalı');
  await bildir(JSON.parse(readFileSync(LISTE, 'utf8')));
}

// Bütün sayfaları bildirir: ilk yayından ya da alan adı değişikliğinden sonra bir kez çalıştırılır.
async function hepsi() {
  await bildir(Object.keys(JSON.parse(readFileSync(new URL('dist/sayfa-ozeti.json', KOK), 'utf8'))));
}

const komut = process.argv[2];
if (komut === 'karsilastir') await karsilastir();
else if (komut === 'gonder') await gonder();
else if (komut === 'hepsi') await hepsi();
else {
  console.error('kullanım: node src/site/indexnow.js karsilastir|gonder|hepsi');
  process.exitCode = 2;
}
