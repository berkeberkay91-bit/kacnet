// Derleme: veri + şablonlar → dist/ altında statik site.
// Kullanım: node src/site/yapi.js   (KUR_YOK=1 ile döviz çağrısı atlanır)
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ayarYukle, KOK } from './ayar.js';
import { sablonKur } from './sablon.js';
import { kurGetir } from './kur.js';
import { brutTutarlar, netTutarlar, brutSayfalari, netSayfalari, altindaKalanlar } from './tutarlar.js';
import { asgariUcret } from '../ortak/bordro.js';
import * as maas from './sayfalar/maas.js';
import * as asgari from './sayfalar/asgari.js';
import * as tazminat from './sayfalar/tazminat.js';
import * as zam from './sayfalar/zam.js';
import * as zamlar from './sayfalar/zamlar.js';
import * as kurumsal from './sayfalar/kurumsal.js';
import * as en from './sayfalar/en.js';
import * as rehber from './sayfalar/rehber.js';
import { yonlendirmeler } from './sayfalar/yonlendirme.js';

const basla = Date.now();
// Sayfa metinlerinin ya da şablonun elle son değiştirildiği gün. Site haritasındaki "lastmod" için
// veri sürümüyle karşılaştırılır, yeni olan yazılır; içerik elle değiştiğinde güncelleyin.
const ICERIK_TARIHI = '2026-12-22';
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

const { u, tamUrl, sayfa, yonlendirme } = sablonKur(S, varlik);
const au = asgariUcret(S.p, 1);
const eskiAsgari = Object.entries(S.P.yillar).filter(([y]) => Number(y) < S.yil).flatMap(([, b]) => b.asgariUcret.map((x) => x.brut));
// brutlar/netler: tablo satırları. brutSayfa/netSayfa: kendi sayfası olan (az sayıda) tutar.
const B = {
  S, p: S.p, yil: S.yil, u, kur, gecmis: S.gecmis,
  brutlar: brutTutarlar(au.brut), netler: netTutarlar(au.net),
  brutSayfa: brutSayfalari(au.brut), netSayfa: netSayfalari(au.net),
  altindaKalan: altindaKalanlar(au.brut, au.net, eskiAsgari),
};
maas.ozetleriHazirla(B);

const sayfalar = [maas, asgari, zam, zamlar, tazminat, rehber, kurumsal, en].flatMap((m) => m.uret(B));
const gorulen = new Set();
const sayfaOzeti = {};
const uretilen = [];
for (const s of sayfalar) {
  if (gorulen.has(s.yol)) throw new Error(`Yinelenen yol: ${s.yol}`);
  gorulen.add(s.yol);
  const html = sayfa(s);
  // Sessiz hata kapısı: şablona sızmış boş değer derlemeyi durdurur, yayına çıkmaz.
  const sizinti = html.match(/\bundefined\b|\bNaN\b|\[object Object\]|\bInfinity\b/);
  if (sizinti) throw new Error(`${s.yol}: çıktıda "${sizinti[0]}" var — hesap ya da şablon hatası`);
  yaz(s.dosya ?? path.join(s.yol, 'index.html'), html);
  uretilen.push([s.yol, html]);
  if (s.dizinleme !== false) sayfaOzeti[s.yol] = ozetle(html).slice(0, 16);
}

// Kaldırılan tutar ve oran sayfalarının eski adresleri hesaplayıcıya yönlendirilir.
const yonler = yonlendirmeler(B);
for (const y of yonler) {
  if (gorulen.has(y.yol)) throw new Error(`Yönlendirme, var olan bir sayfayla çakışıyor: ${y.yol}`);
  if (!gorulen.has(y.hedef.split('?')[0])) throw new Error(`Yönlendirme hedefi yok: ${y.yol} → ${y.hedef}`);
  gorulen.add(y.yol);
  yaz(path.join(y.yol, 'index.html'), yonlendirme(y));
}

// İç bağlantı kapısı: hiçbir sayfa, var olmayan ya da yönlendirilmiş bir adrese bağlantı veremez.
const sayfaYollari = new Set(sayfalar.map((s) => s.yol));
for (const [kaynak, html] of uretilen) {
  for (const [, hedef] of html.matchAll(/<a\b[^>]*\bhref="([^"#?]+)[^"]*"/g)) {
    if (!hedef.startsWith(S.taban) || hedef.startsWith('//') || /\.[a-z0-9]+$/i.test(hedef)) continue;
    const yol = `/${hedef.slice(S.taban.length)}`;
    if (!sayfaYollari.has(yol)) throw new Error(`${kaynak}: kırık ya da yönlendirilmiş iç bağlantı → ${yol}`);
  }
}

const dizinlenen = sayfalar.filter((s) => s.dizinleme !== false);
yaz(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${dizinlenen
    .map((s) => `<url><loc>${tamUrl(s.yol)}</loc><lastmod>${[S.P.surum, ICERIK_TARIHI, s.kurlu && kur ? kur.tarih : ''].sort().at(-1)}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
);
yaz('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${tamUrl('/sitemap.xml')}\n`);
yaz('sayfa-ozeti.json', JSON.stringify(sayfaOzeti));
yaz(`${S.indexNowAnahtari}.txt`, S.indexNowAnahtari);
yaz('favicon.svg', oku('src/site/varlik/favicon.svg'));
yaz('.nojekyll', '');
if (S.adsensePubId) yaz('ads.txt', `google.com, ${S.adsensePubId.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);

console.log(
  `derlendi: ${sayfalar.length} sayfa (${B.brutSayfa.length} brüt + ${B.netSayfa.length} net tutar sayfası), ${yonler.length} yönlendirme, ${(toplamBayt / 1048576).toFixed(1)} MB, ${Date.now() - basla} ms\n` +
    `adres: ${S.siteUrl}/  ·  yıl: ${S.yil}  ·  veri sürümü: ${S.P.surum}  ·  kur: ${kur ? `${kur.kaynak} ${kur.tarih} (USD ${kur.usd}, EUR ${kur.eur})` : 'YOK'}`,
);
