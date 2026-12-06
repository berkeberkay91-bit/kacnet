// Site ayarlarını ve parametre verisini yükler. SITE_URL ortam değişkeni config'i ezer.
import { readFileSync, existsSync } from 'node:fs';

export const KOK = new URL('../../', import.meta.url);

export function jsonOku(yol, yoksa = undefined) {
  const url = new URL(yol, KOK);
  if (!existsSync(url)) {
    if (yoksa !== undefined) return yoksa;
    throw new Error(`Dosya yok: ${yol}`);
  }
  return JSON.parse(readFileSync(url, 'utf8'));
}

export function ayarYukle() {
  const a = jsonOku('site.config.json');
  const siteUrl = (process.env.SITE_URL || a.siteUrl).replace(/\/+$/, '');
  const taban = new URL(`${siteUrl}/`).pathname; // "/kacnet/" ya da "/"
  const P = jsonOku('veri/parametreler.json');
  const p = P.yillar[String(P.guncelYil)];
  if (!p) throw new Error(`parametreler.json içinde ${P.guncelYil} yılı yok`);
  return { ...a, siteUrl, taban, P, p, yil: P.guncelYil, gecmis: jsonOku('veri/asgari-ucret-gecmis.json', null) };
}
