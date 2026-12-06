// Kıdem, ihbar, işsizlik ödeneği ve fazla mesai hesapları — saf işlevler.
import { yuvarla, donemDegeri, asgariUcret } from './bordro.js';

function tarihCoz(s) {
  const [y, a, g] = String(s).split('-').map(Number);
  return { y, a, g };
}

function ayinGunSayisi(y, a) {
  return new Date(Date.UTC(y, a, 0)).getUTCDate();
}

/** İki tarih (YYYY-AA-GG) arasındaki süre: takvim yılı/ay/gün ve toplam gün. Çıkış günü dâhil değildir. */
export function sureHesapla(giris, cikis) {
  const b = tarihCoz(giris);
  const s = tarihCoz(cikis);
  const t0 = Date.UTC(b.y, b.a - 1, b.g);
  const t1 = Date.UTC(s.y, s.a - 1, s.g);
  if (!(t1 > t0)) return null;
  // Girişe n tam ay ekler; ayın o günü yoksa (31 Ocak + 1 ay) ayın son gününe sabitler.
  const ayEkle = (n) => {
    const toplamAy = b.y * 12 + (b.a - 1) + n;
    const y = Math.floor(toplamAy / 12);
    const a = toplamAy % 12;
    return Date.UTC(y, a, Math.min(b.g, ayinGunSayisi(y, a + 1)));
  };
  let tamAy = (s.y - b.y) * 12 + (s.a - b.a);
  if (ayEkle(tamAy) > t1) tamAy -= 1;
  return {
    yil: Math.floor(tamAy / 12),
    ay: tamAy % 12,
    gun: Math.round((t1 - ayEkle(tamAy)) / 86_400_000),
    toplamGun: Math.round((t1 - t0) / 86_400_000),
    cikisAy: s.a,
    cikisYil: s.y,
  };
}

/** Kıdem tazminatı: her tam yıl için 30 günlük giydirilmiş brüt ücret; artan süre oranlanır; yalnız damga vergisi kesilir. */
export function kidemTazminati(p, { brut, sure }) {
  const tavan = donemDegeri(p.kidemTavani, sure.cikisAy).tutar;
  const esas = Math.min(brut, tavan);
  const brutTazminat = yuvarla(esas * sure.yil + (esas / 12) * sure.ay + (esas / 365) * sure.gun);
  const damga = yuvarla(brutTazminat * p.damgaOrani);
  return {
    hakVar: sure.yil >= 1,
    tavan,
    esas,
    tavanUygulandi: brut > tavan,
    brutTazminat,
    damga,
    net: yuvarla(brutTazminat - damga),
  };
}

/** İhbar süresi (hafta): 6 aydan az 2, 6 ay–1,5 yıl 4, 1,5–3 yıl 6, 3 yıldan fazla 8. */
export function ihbarHaftasi(sure) {
  const ay = sure.yil * 12 + sure.ay;
  if (ay < 6) return 2;
  if (ay < 18) return 4;
  // Kanun "üç yıldan fazla" der: tam 3 yıl hâlâ 6 haftalık dilimdedir.
  if (ay < 36 || (ay === 36 && sure.gun === 0)) return 6;
  return 8;
}

/** İhbar tazminatı: süre × günlük giydirilmiş brüt; gelir vergisi ve damga vergisi kesilir (SGK primi kesilmez). */
export function ihbarTazminati(p, { brut, sure, gvOrani }) {
  const hafta = ihbarHaftasi(sure);
  const gun = hafta * 7;
  const brutTazminat = yuvarla((brut / 30) * gun);
  const gv = yuvarla(brutTazminat * gvOrani);
  const damga = yuvarla(brutTazminat * p.damgaOrani);
  return { hafta, gun, brutTazminat, gv, damga, net: yuvarla(brutTazminat - gv - damga) };
}

/** İşsizlik ödeneği: son 4 ay brüt ortalamasının %40'ı; brüt asgari ücretin %80'ini geçemez; damga vergisi kesilir. */
export function issizlikOdenegi(p, { ortalamaBrut, primGun, ay = 1 }) {
  const au = asgariUcret(p, ay);
  const k = p.issizlikOdenegi;
  const tavan = yuvarla(au.brut * k.tavanOrani);
  const hesaplanan = yuvarla(ortalamaBrut * k.oran);
  const brutOdenek = Math.min(hesaplanan, tavan);
  const damga = yuvarla(brutOdenek * p.damgaOrani);
  let sureGun = 0;
  for (const s of k.sureler) if (primGun >= s.primGun) sureGun = Math.max(sureGun, s.gun);
  const net = yuvarla(brutOdenek - damga);
  return {
    hakVar: sureGun > 0,
    tavan,
    tavanUygulandi: hesaplanan > tavan,
    brutOdenek,
    damga,
    net,
    sureGun,
    toplamNet: yuvarla((net * sureGun) / 30),
  };
}

/** Fazla mesai: saatlik ücret = aylık brüt / 225; çarpan 1,5 (fazla çalışma), 1,25 (fazla sürelerle), 2 (tatil). */
export function fazlaMesai({ brut, saat, carpan }) {
  const saatlik = brut / 225;
  return { saatlik: yuvarla(saatlik), zamliSaatlik: yuvarla(saatlik * carpan), brutUcret: yuvarla(saatlik * carpan * saat) };
}
