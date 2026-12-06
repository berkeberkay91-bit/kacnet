// Yerel önizleme sunucusu: dist/ klasörünü sitenin taban yolu altında sunar.
// Kullanım: node src/site/onizle.js   (PORT=4173 varsayılan)
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ayarYukle, KOK } from './ayar.js';

const S = ayarYukle();
const kok = path.join(fileURLToPath(KOK), 'dist');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

const sunucu = http.createServer(async (istek, yanit) => {
  const yol = decodeURIComponent(new URL(istek.url, 'http://x').pathname);
  if (!yol.startsWith(S.taban)) {
    yanit.writeHead(302, { Location: S.taban }).end();
    return;
  }
  let dosya = path.join(kok, yol.slice(S.taban.length));
  if (!dosya.startsWith(kok)) {
    yanit.writeHead(403).end();
    return;
  }
  try {
    if ((await stat(dosya)).isDirectory()) dosya = path.join(dosya, 'index.html');
    yanit.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] ?? 'application/octet-stream' }).end(await readFile(dosya));
  } catch {
    const bulunamadi = await readFile(path.join(kok, '404.html')).catch(() => 'Bulunamadı');
    yanit.writeHead(404, { 'Content-Type': TUR['.html'] }).end(bulunamadi);
  }
});

const port = Number(process.env.PORT) || 4173;
sunucu.listen(port, '127.0.0.1', () => console.log(`önizleme: http://127.0.0.1:${port}${S.taban}`));
