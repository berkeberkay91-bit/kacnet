// KaçNet bordro motoru — saf işlevler, bağımlılık yok.
// Aynı dosya hem derlemede (Node) hem tarayıcıda çalışır; iki ayrı uygulama
// olmadığı için statik sayfadaki rakam ile canlı hesaplayıcı ayrışamaz.

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Kuruşa yuvarlar (yarım yukarı) ve kayan nokta artıklarını temizler. */
export function yuvarla(x) {
  return Math.round(parseFloat((x * 100).toPrecision(14))) / 100;
}

/** [{ay, ...}] biçimindeki dönemsel listeden, verilen ayda geçerli kaydı döndürür. */
export function donemDegeri(liste, ay) {
  let secilen = liste[0];
  for (const d of liste) if (d.ay <= ay) secilen = d;
  return secilen;
}

/** Kümülatif matrahın tarifeye göre toplam vergisi (yuvarlanmamış). */
export function tarifeVergisi(dilimler, matrah) {
  let vergi = 0;
  let alt = 0;
  for (const d of dilimler) {
    const ust = d.ust ?? Infinity;
    if (matrah > alt) vergi += (Math.min(matrah, ust) - alt) * d.oran;
    if (matrah <= ust) break;
    alt = ust;
  }
  return vergi;
}

/** Kümülatif matrahın içinde bulunduğu dilimin oranı. */
export function dilimOrani(dilimler, matrah) {
  for (const d of dilimler) if (d.ust === null || matrah <= d.ust) return d.oran;
  return dilimler[dilimler.length - 1].oran;
}

/** Verilen ayda geçerli asgari ücretin brüt, kesinti, net ve türev değerleri. */
export function asgariUcret(p, ay = 1) {
  const brut = donemDegeri(p.asgariUcret, ay).brut;
  const sgk = yuvarla(brut * p.sgk.isciOran);
  const issizlik = yuvarla(brut * p.sgk.isciIssizlikOran);
  const matrah = yuvarla(brut - sgk - issizlik);
  return {
    brut,
    sgk,
    issizlik,
    matrah,
    damga: yuvarla(brut * p.damgaOrani),
    // Asgari ücretin gelir ve damga vergisi istisna olduğu için net = brüt − SGK − işsizlik.
    net: matrah,
    sgkTavani: yuvarla(brut * p.sgk.tavanCarpani),
  };
}

export const BOS_DURUM = Object.freeze({ kumMatrah: 0, kumAuMatrah: 0 });

/**
 * Tek bir ayın bordrosu.
 * durum: önceki ayların kümülatif gelir vergisi matrahı (çalışanın ve asgari ücretin).
 * secenek.engellilik: '1' | '2' | '3' (derece) — matrahtan indirilir.
 */
export function ayHesapla(p, ay, brut, durum = BOS_DURUM, secenek = {}) {
  const au = asgariUcret(p, ay);
  const sgkMatrah = Math.min(brut, au.sgkTavani);
  const sgkIsci = yuvarla(sgkMatrah * p.sgk.isciOran);
  const issizlikIsci = yuvarla(sgkMatrah * p.sgk.isciIssizlikOran);
  const indirim = secenek.engellilik ? (p.engellilikIndirimi?.[secenek.engellilik] ?? 0) : 0;
  const gvMatrah = Math.max(0, yuvarla(brut - sgkIsci - issizlikIsci - indirim));

  const kumMatrah = yuvarla(durum.kumMatrah + gvMatrah);
  const gvHesaplanan = yuvarla(tarifeVergisi(p.gelirVergisi, kumMatrah) - tarifeVergisi(p.gelirVergisi, durum.kumMatrah));

  // Asgari ücret istisnası: asgari ücretin o aya isabet eden vergisi kadar (takvim ayına göre kümülatif).
  const kumAuMatrah = yuvarla(durum.kumAuMatrah + au.matrah);
  const gvIstisna = yuvarla(tarifeVergisi(p.gelirVergisi, kumAuMatrah) - tarifeVergisi(p.gelirVergisi, durum.kumAuMatrah));
  const gv = Math.max(0, yuvarla(gvHesaplanan - gvIstisna));

  const dvHesaplanan = yuvarla(brut * p.damgaOrani);
  const dv = Math.max(0, yuvarla(dvHesaplanan - au.damga));

  const net = yuvarla(brut - sgkIsci - issizlikIsci - gv - dv);

  const isverenSgk = yuvarla(sgkMatrah * p.sgk.isverenOran);
  const isverenIssizlik = yuvarla(sgkMatrah * p.sgk.isverenIssizlikOran);
  const maliyet = yuvarla(brut + isverenSgk + isverenIssizlik);
  const tesvik = {};
  for (const [ad, puan] of Object.entries(p.sgk.tesvikPuani ?? {})) {
    const indirimTutari = yuvarla(sgkMatrah * puan);
    tesvik[ad] = { puan, indirim: indirimTutari, maliyet: yuvarla(maliyet - indirimTutari) };
  }

  return {
    kayit: {
      ay, brut, sgkMatrah, sgkIsci, issizlikIsci, gvMatrah, kumMatrah,
      gvHesaplanan, gvIstisna: Math.min(gvIstisna, gvHesaplanan), gv,
      dvHesaplanan, dvIstisna: Math.min(au.damga, dvHesaplanan), dv,
      net, dilim: dilimOrani(p.gelirVergisi, kumMatrah),
      isverenSgk, isverenIssizlik, maliyet, tesvik,
    },
    durum: { kumMatrah, kumAuMatrah },
  };
}

function topla(aylar) {
  const t = { brut: 0, sgkIsci: 0, issizlikIsci: 0, gv: 0, dv: 0, net: 0, isverenSgk: 0, isverenIssizlik: 0, maliyet: 0 };
  for (const a of aylar) for (const k of Object.keys(t)) t[k] += a[k];
  for (const k of Object.keys(t)) t[k] = yuvarla(t[k]);
  t.kesinti = yuvarla(t.sgkIsci + t.issizlikIsci + t.gv + t.dv);
  t.ortalamaNet = yuvarla(t.net / aylar.length);
  t.ortalamaBrut = yuvarla(t.brut / aylar.length);
  t.ortalamaMaliyet = yuvarla(t.maliyet / aylar.length);
  t.tesvik = {};
  for (const ad of Object.keys(aylar[0].tesvik)) {
    const m = yuvarla(aylar.reduce((s, a) => s + a.tesvik[ad].maliyet, 0));
    t.tesvik[ad] = { maliyet: m, ortalamaMaliyet: yuvarla(m / aylar.length) };
  }
  return t;
}

/** Brütten nete: 12 aylık bordro. brut tek sayı ya da 12 elemanlı dizi olabilir. */
export function yillikBordro(p, brut, secenek = {}) {
  const brutlar = Array.isArray(brut) ? brut : Array(12).fill(brut);
  let durum = BOS_DURUM;
  const aylar = [];
  for (let ay = 1; ay <= 12; ay++) {
    const s = ayHesapla(p, ay, brutlar[ay - 1], durum, secenek);
    aylar.push(s.kayit);
    durum = s.durum;
  }
  return { aylar, toplam: topla(aylar) };
}

/** Verilen ay ve kümülatif durumda hedef neti veren en küçük brütü (kuruş hassasiyetinde) bulur. */
export function brutBul(p, ay, hedefNet, durum = BOS_DURUM, secenek = {}) {
  let alt = Math.round(hedefNet * 100);
  let ust = Math.round(hedefNet * 300) + 1_000_000;
  while (alt < ust) {
    const orta = Math.floor((alt + ust) / 2);
    const net = ayHesapla(p, ay, orta / 100, durum, secenek).kayit.net;
    if (net >= hedefNet - 1e-9) ust = orta;
    else alt = orta + 1;
  }
  return alt / 100;
}

/** Netten brüte: her ay aynı neti verecek şekilde aydan aya brüt hesaplar. */
export function nettenBrute(p, net, secenek = {}) {
  const netler = Array.isArray(net) ? net : Array(12).fill(net);
  let durum = BOS_DURUM;
  const aylar = [];
  for (let ay = 1; ay <= 12; ay++) {
    const brut = brutBul(p, ay, netler[ay - 1], durum, secenek);
    const s = ayHesapla(p, ay, brut, durum, secenek);
    aylar.push(s.kayit);
    durum = s.durum;
  }
  return { aylar, toplam: topla(aylar) };
}

/** Bordrodan sayfa metinlerinde kullanılan özet: uç değerler ve dilim değişim ayları. */
export function ozet(bordro) {
  const { aylar, toplam } = bordro;
  const netler = aylar.map((a) => a.net);
  const dilimDegisimleri = [];
  for (let i = 1; i < aylar.length; i++) {
    if (aylar[i].dilim !== aylar[i - 1].dilim) dilimDegisimleri.push({ ay: aylar[i].ay, oran: aylar[i].dilim, net: aylar[i].net });
  }
  return {
    netOcak: netler[0],
    netAralik: netler[11],
    enYuksekNet: Math.max(...netler),
    enDusukNet: Math.min(...netler),
    ortalamaNet: toplam.ortalamaNet,
    yillikNet: toplam.net,
    kesintiOrani: toplam.brut > 0 ? toplam.kesinti / toplam.brut : 0,
    dilimDegisimleri,
    netSabit: Math.max(...netler) - Math.min(...netler) < 0.005,
  };
}
