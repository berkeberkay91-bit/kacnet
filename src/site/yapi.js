// Derleme: veri + şablonlar → dist/ altında statik site.
// Kullanım: node src/site/yapi.js   (KUR_YOK=1 ile döviz çağrısı atlanır)
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ayarYukle, KOK } from './ayar.js';
import { sablonKur } from './sablon.js';
import { kurGetir } from './kur.js';
import { brutTutarlar, netTutarlar } from './tutarlar.js';
import { asgariUcret } from '../ortak/bordro.js';
import * as maas from './sayfalar/maas.js';
import * as asgari from './sayfalar/asgari.js';
import * as tazminat from './sayfalar/tazminat.js';
import * as zam from './sayfalar/zam.js';
import * as zamlar from './sayfalar/zamlar.js';
import * as kurumsal from './sayfalar/kurumsal.js';
import * as en from './sayfalar/en.js';

const basla = Date.now();
const cikti = path.join(fileURLToPath(KOK), 'dist');
const ozetle = (icerik) => createHash('sha1').update(icerik).digest('hex');
let toplamBayt = 0;
const yaz = (goreli, icerik) => {
  const hedef = path.join(cikti, goreli);
  mkdirSync(path.dirname(hedef), { recursive: true });
  writeFileSync(hedef, icerik);
  toplamBayt += Buffer.byteLength(icerik);
};
const oku = (goreli) => readFileSync(new URL(goreli, KOK), 'utf8');

const S = ayarYukle();
const kur = await kurGetir();

// Varlıklar içerik özetiyle adlandırılmış klasöre konur: içerik değişince adres değişir,
// tarayıcı önbelleği kendiliğinden yenilenir; modüller birbirini göreli yolla bulur.
const varliklar = new Map();
for (const ad of ['bordro.js', 'tazminat.js', 'zam.js', 'bicim.js', 'gorunum.js']) varliklar.set(ad, oku(`src/ortak/${ad}`));
for (const ad of ['stil.css', 'hesap.js']) varliklar.set(ad, oku(`src/site/varlik/${ad}`));
varliklar.set('parametreler.js', `export default ${JSON.stringify({ guncelYil: S.yil, yillar: { [S.yil]: S.p } })};\n`);
const varlik = `v-${ozetle([...varliklar].map(([ad, icerik]) => `${ad}\0${icerik}`).join('\0')).slice(0, 10)}`;

rmSync(cikti, { recursive: true, force: true });
for (const [ad, icerik] of varliklar) yaz(`${varlik}/${ad}`, icerik);

const { u, tamUrl, sayfa } = sablonKur(S, varlik);
const au = asgariUcret(S.p, 1);
const B = { S, p: S.p, yil: S.yil, u, kur, gecmis: S.gecmis, brutlar: brutTutarlar(au.brut), netler: netTutarlar(au.net) };
maas.ozetleriHazirla(B);

const sayfalar = [maas, asgari, zam, zamlar, tazminat, kurumsal, en].flatMap((m) => m.uret(B));
const gorulen = new Set();
const sayfaOzeti = {};
for (const s of sayfalar) {
  if (gorulen.has(s.yol)) throw new Error(`Yinelenen yol: ${s.yol}`);
  gorulen.add(s.yol);
  const html = sayfa(s);
  // Sessiz hata kapısı: şablona sızmış boş değer derlemeyi durdurur, yayına çıkmaz.
  const sizinti = html.match(/\bundefined\b|\bNaN\b|\[object Object\]|\bInfinity\b/);
  if (sizinti) throw new Error(`${s.yol}: çıktıda "${sizinti[0]}" var — hesap ya da şablon hatası`);
  yaz(s.dosya ?? path.join(s.yol, 'index.html'), html);
  if (s.dizinleme !== false) sayfaOzeti[s.yol] = ozetle(html).slice(0, 16);
}

const dizinlenen = sayfalar.filter((s) => s.dizinleme !== false);
yaz(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${dizinlenen
    .map((s) => `<url><loc>${tamUrl(s.yol)}</loc><lastmod>${s.kurlu && kur ? kur.tarih : S.P.surum}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
);
yaz('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${tamUrl('/sitemap.xml')}\n`);
yaz('sayfa-ozeti.json', JSON.stringify(sayfaOzeti));
yaz(`${S.indexNowAnahtari}.txt`, S.indexNowAnahtari);
yaz('favicon.svg', oku('src/site/varlik/favicon.svg'));
yaz('.nojekyll', '');
if (S.adsensePubId) yaz('ads.txt', `google.com, ${S.adsensePubId.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

console.log(
  `derlendi: ${sayfalar.length} sayfa (${B.brutlar.length} brüt + ${B.netler.length} net tutar), ${(toplamBayt / 1048576).toFixed(1)} MB, ${Date.now() - basla} ms\n` +
    `adres: ${S.siteUrl}/  ·  yıl: ${S.yil}  ·  veri sürümü: ${S.P.surum}  ·  kur: ${kur ? `${kur.kaynak} ${kur.tarih} (USD ${kur.usd}, EUR ${kur.eur})` : 'YOK'}`,
);
