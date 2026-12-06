// Motor testleri. Beklenen değerler resmî kaynaklardan (ÇSGB, İŞKUR) ve bağımsız
// bordro tablolarından alınmıştır; motor bunları kuruşu kuruşuna üretmek zorundadır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { yillikBordro, nettenBrute, brutBul, asgariUcret, tarifeVergisi, yuvarla, ozet } from '../src/ortak/bordro.js';
import { sureHesapla, kidemTazminati, ihbarHaftasi, ihbarTazminati, issizlikOdenegi, fazlaMesai } from '../src/ortak/tazminat.js';
import { sayiOku, yuzde, tl, tam, binde } from '../src/ortak/bicim.js';
import { aciklananAsgari } from '../src/site/sayfalar/asgari.js';

const P = JSON.parse(readFileSync(new URL('../veri/parametreler.json', import.meta.url), 'utf8'));
const p = P.yillar['2026'];
const netler = (brut) => yillikBordro(p, brut).aylar.map((a) => a.net);

test('resmî sağlama: her yılın brüt asgari ücreti resmî neti ve işveren maliyetini verir', () => {
  for (const [yil, py] of Object.entries(P.yillar)) {
    const au = asgariUcret(py, 1);
    assert.equal(au.net, py.resmiAsgariNet, `${yil} net asgari ücret`);
    const b = yillikBordro(py, au.brut);
    // Asgari ücretin neti yıl boyunca değişmez (gelir ve damga vergisi istisnası).
    for (const a of b.aylar) assert.equal(a.net, py.resmiAsgariNet, `${yil} ${a.ay}. ay net`);
    // Resmî olarak yayımlanan işveren maliyetlerinin her biri sınanır; en az biri verilmiş olmalıdır
    // (yayımlanmamış olan null bırakılır, tahmin yazılmaz).
    const hesaplanan = { tesviksiz: b.aylar[0].maliyet, genel: b.aylar[0].tesvik.genel.maliyet, imalat: b.aylar[0].tesvik.imalat.maliyet };
    const verilen = Object.keys(hesaplanan).filter((k) => py.resmiAsgariMaliyet[k] != null);
    assert.ok(verilen.length >= 1, `${yil}: en az bir resmî işveren maliyeti girilmeli`);
    for (const k of verilen) assert.equal(hesaplanan[k], py.resmiAsgariMaliyet[k], `${yil} işveren maliyeti (${k})`);
  }
});

test('asgari ücret geçmişi: son dönem güncel yılın tutarlarıyla aynıdır', () => {
  const G = JSON.parse(readFileSync(new URL('../veri/asgari-ucret-gecmis.json', import.meta.url), 'utf8'));
  const son = G.donemler.at(-1);
  assert.ok(son.donem.startsWith(String(P.guncelYil)), 'geçmiş tablosunda güncel yıl yok');
  const au = asgariUcret(P.yillar[String(P.guncelYil)], 12);
  assert.equal(son.brut, au.brut, 'geçmiş tablosunun son brütü güncel asgari ücretle aynı değil');
  assert.equal(son.net, au.net, 'geçmiş tablosunun son neti güncel asgari ücretle aynı değil');
  for (let i = 1; i < G.donemler.length; i += 1) assert.ok(G.donemler[i].brut > G.donemler[i - 1].brut, 'dönemler artan sırada olmalı');
});

test('2026 asgari ücret kesintileri ve SGK tavanı (ÇSGB, SGK)', () => {
  const au = asgariUcret(p, 1);
  assert.equal(au.sgk, 4624.2);
  assert.equal(au.issizlik, 330.3);
  assert.equal(au.damga, 250.7);
  assert.equal(au.sgkTavani, 297270);
});

test('2026 asgari ücret gelir vergisi istisnası aylık tutarları', () => {
  const b = yillikBordro(p, 33030);
  const istisna = b.aylar.map((a) => a.gvIstisna);
  assert.deepEqual(istisna, [4211.33, 4211.33, 4211.33, 4211.33, 4211.33, 4211.33, 4537.75, 5615.1, 5615.1, 5615.1, 5615.1, 5615.1]);
  assert.equal(yuvarla(istisna.reduce((s, x) => s + x, 0)), 57881.23);
});

test('2026 brüt 50.000 TL — aydan aya net', () => {
  assert.deepEqual(netler(50000), [40207.53, 40207.53, 40207.53, 40207.53, 39082.53, 38082.53, 38408.95, 39486.3, 39486.3, 37736.3, 36511.3, 36511.3]);
  assert.equal(yillikBordro(p, 50000).toplam.net, 466135.63);
});

test('2026 brüt 60.000 TL — aydan aya net', () => {
  assert.deepEqual(netler(60000), [47356.63, 47356.63, 47356.63, 46656.63, 44806.63, 44806.63, 45133.05, 45650.4, 42640.4, 42640.4, 42640.4, 42640.4]);
});

test('2026 brüt 100.000 TL — aydan aya net (ücret tarifesi: üçüncü dilim 1.500.000)', () => {
  assert.deepEqual(netler(100000), [75953.03, 75953.03, 72703.03, 71703.03, 69953.03, 65753.03, 66079.45, 67156.8, 67156.8, 67156.8, 67156.8, 67156.8]);
});

test('2026 brüt 200.000 TL — aydan aya net', () => {
  assert.deepEqual(netler(200000), [147444.03, 139944.03, 131244.03, 127044.03, 127044.03, 127044.03, 127370.45, 128447.8, 126047.8, 114847.8, 114847.8, 114847.8]);
  assert.equal(yillikBordro(p, 200000).toplam.ortalamaNet, 127181.14);
});

test('SGK tavanı: tavanın üstündeki brütte prim sabit kalır', () => {
  const a = yillikBordro(p, 500000).aylar[0];
  assert.equal(a.sgkMatrah, 297270);
  assert.equal(a.sgkIsci, 41617.8);
  assert.equal(a.issizlikIsci, 2972.7);
});

test('tarife: dilim sınırlarındaki kümülatif vergi tutarları (GVGT 332)', () => {
  assert.equal(yuvarla(tarifeVergisi(p.gelirVergisi, 190000)), 28500);
  assert.equal(yuvarla(tarifeVergisi(p.gelirVergisi, 400000)), 70500);
  assert.equal(yuvarla(tarifeVergisi(p.gelirVergisi, 1500000)), 367500);
  assert.equal(yuvarla(tarifeVergisi(p.gelirVergisi, 5300000)), 1697500);
  assert.equal(yuvarla(tarifeVergisi(p.gelirVergisi, 6300000)), 2097500);
});

test('netten brüte: bulunan brüt hedef neti kuruşuna verir ve brütten nete ile tutarlıdır', () => {
  for (const net of [28075.5, 30000, 40207.53, 55000, 75953.03, 120000, 250000]) {
    const b = nettenBrute(p, net);
    for (const a of b.aylar) assert.ok(Math.abs(a.net - net) <= 0.01, `net ${net}, ay ${a.ay}: ${a.net}`);
  }
  assert.equal(brutBul(p, 1, 40207.53), 50000);
  assert.equal(brutBul(p, 1, 75953.03), 100000);
  assert.equal(brutBul(p, 1, 28075.5), 33030);
});

test('net, brüt arttıkça azalmaz', () => {
  let onceki = 0;
  for (let brut = 33030; brut <= 700000; brut += 1777) {
    const n = yillikBordro(p, brut).toplam.net;
    assert.ok(n > onceki, `brüt ${brut}`);
    onceki = n;
  }
});

test('özet: asgari ücrette net sabittir, 50.000 brütte dilim Mayıs ayında değişir', () => {
  assert.equal(ozet(yillikBordro(p, 33030)).netSabit, true);
  const o = ozet(yillikBordro(p, 50000));
  assert.equal(o.netSabit, false);
  assert.deepEqual(o.dilimDegisimleri.map((d) => [d.ay, d.oran]), [[5, 0.2], [10, 0.27]]);
});

test('işsizlik ödeneği 2026 alt ve üst tutarları (İŞKUR)', () => {
  const alt = issizlikOdenegi(p, { ortalamaBrut: 33030, primGun: 600 });
  assert.equal(alt.brutOdenek, 13212);
  assert.equal(alt.net, 13111.72);
  assert.equal(alt.sureGun, 180);
  const ust = issizlikOdenegi(p, { ortalamaBrut: 200000, primGun: 1080 });
  assert.equal(ust.brutOdenek, 26424);
  assert.equal(ust.net, 26223.44);
  assert.equal(ust.sureGun, 300);
  assert.equal(issizlikOdenegi(p, { ortalamaBrut: 50000, primGun: 599 }).hakVar, false);
});

test('süre hesabı ve ihbar süreleri', () => {
  assert.deepEqual(sureHesapla('2022-03-01', '2026-12-01'), { yil: 4, ay: 9, gun: 0, toplamGun: 1736, cikisAy: 12, cikisYil: 2026 });
  assert.deepEqual(sureHesapla('2024-01-31', '2024-03-01'), { yil: 0, ay: 1, gun: 1, toplamGun: 30, cikisAy: 3, cikisYil: 2024 });
  assert.equal(sureHesapla('2026-05-01', '2026-05-01'), null);
  const s = (giris, cikis) => ihbarHaftasi(sureHesapla(giris, cikis));
  assert.equal(s('2026-01-01', '2026-06-30'), 2); // 6 aydan az
  assert.equal(s('2026-01-01', '2026-07-01'), 4); // tam 6 ay
  assert.equal(s('2025-01-01', '2026-06-30'), 4); // 1,5 yıldan az
  assert.equal(s('2025-01-01', '2026-07-01'), 6); // tam 1,5 yıl
  assert.equal(s('2023-12-01', '2026-12-01'), 6); // tam 3 yıl: "üç yıla kadar"
  assert.equal(s('2023-12-01', '2026-12-02'), 8); // 3 yıldan fazla
});

test('kıdem tazminatı: tavan döneme göre uygulanır, yalnız damga vergisi kesilir', () => {
  const sure = sureHesapla('2021-12-01', '2026-12-01'); // tam 5 yıl
  const dusuk = kidemTazminati(p, { brut: 50000, sure });
  assert.equal(dusuk.tavanUygulandi, false);
  assert.equal(dusuk.brutTazminat, 250000);
  assert.equal(dusuk.damga, 1897.5);
  assert.equal(dusuk.net, 248102.5);
  const yuksek = kidemTazminati(p, { brut: 120000, sure });
  assert.equal(yuksek.tavan, 73729.87);
  assert.equal(yuksek.brutTazminat, 368649.35);
  const ilkYari = kidemTazminati(p, { brut: 120000, sure: sureHesapla('2021-03-01', '2026-03-01') });
  assert.equal(ilkYari.tavan, 64948.77);
  assert.equal(kidemTazminati(p, { brut: 50000, sure: sureHesapla('2026-01-01', '2026-11-30') }).hakVar, false);
});

test('ihbar tazminatı ve fazla mesai', () => {
  const i = ihbarTazminati(p, { brut: 60000, sure: sureHesapla('2022-01-01', '2026-12-01'), gvOrani: 0.15 });
  assert.equal(i.hafta, 8);
  assert.equal(i.brutTazminat, 112000);
  assert.equal(i.gv, 16800);
  assert.equal(i.damga, 850.08);
  assert.equal(i.net, 94349.92);
  const m = fazlaMesai({ brut: 45000, saat: 10, carpan: 1.5 });
  assert.equal(m.saatlik, 200);
  assert.equal(m.brutUcret, 3000);
});

test('biçimlendirme ve sayı okuma', () => {
  assert.equal(sayiOku('50.000'), 50000);
  assert.equal(sayiOku('50000'), 50000);
  assert.equal(sayiOku('50.000,75'), 50000.75);
  assert.equal(sayiOku('50000,5'), 50000.5);
  assert.equal(sayiOku('28075.50'), 28075.5);
  assert.equal(sayiOku(' 45 000 TL '), 45000);
  assert.ok(Number.isNaN(sayiOku('abc')));
  assert.ok(Number.isNaN(sayiOku('')));
  assert.equal(yuzde(0.2175), '%21,75');
  assert.equal(yuzde(0.15), '%15');
  assert.equal(yuzde(0.2, 'en'), '20%');
  assert.equal(binde(0.00759), 'binde 7,59');
  assert.equal(tl(41234.5), '41.234,50 TL');
  assert.equal(tam(50000), '50.000');
  assert.equal(tam(28075.5), '28.075,50');
});

test('gelecek yıl: açıklanan asgari ücret alanı tutarlıdır ve resmî neti verir', () => {
  const s = P.sonrakiYil;
  const guncel = P.yillar[String(P.guncelYil)];
  assert.equal(s.yil, P.guncelYil + 1, 'sonrakiYil.yil, guncelYil + 1 olmalı');
  const a = aciklananAsgari(P, guncel, P.guncelYil);
  if (s.asgariBrut === null) {
    assert.equal(a, null); // açıklanmadıysa sayfalarda bölüm üretilmez
    return;
  }
  // Açıklandıysa: resmî brüt, resmî neti kuruşu kuruşuna vermeli; kaynak resmî bir site olmalı.
  assert.equal(a.au.net, s.asgariNet, 'açıklanan brüt asgari ücret resmî neti vermiyor');
  assert.ok(a.oran > 0 && a.oran < 1.5, 'zam oranı makul aralıkta değil');
  assert.match(s.aciklanmaTarihi, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(s.kaynak, /^https:\/\/[^ /]*\.gov\.tr\//);
});

test('gelecek yıl: açıklanmış tutarla hesap (örnek veriyle)', () => {
  const sonrakiYil = { yil: 2027, asgariBrut: 42939, asgariNet: 36498.15, aciklanmaTarihi: '2026-12-25', kaynak: 'https://www.csgb.gov.tr/' };
  const a = aciklananAsgari({ ...P, sonrakiYil }, p, 2026);
  assert.equal(a.au.net, 36498.15);
  assert.equal(a.oran, 0.3);
  assert.equal(a.netArtis, 8422.65);
  assert.equal(a.kayit.maliyet, 53137.01);
  // Yıl uyuşmuyorsa (ör. yıl döndükten sonra alan eski kaldıysa) bölüm üretilmez.
  assert.equal(aciklananAsgari({ ...P, sonrakiYil: { ...sonrakiYil, yil: 2028 } }, p, 2026), null);
});

test('veri bütünlüğü: her yıl bloğu eksiksiz, sıralı ve bir önceki yılla tutarlıdır', () => {
  assert.ok(P.yillar[String(P.guncelYil)], 'guncelYil için yıl bloğu yok');
  assert.match(P.surum, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(new Date(P.surum).getTime() <= Date.now() + 86_400_000, 'surum gelecekte bir tarih olamaz');
  // Her kaynak resmî bir kurumun sitesi olmalı.
  assert.ok(P.kaynaklar.length >= 5);
  for (const k of P.kaynaklar) assert.match(k.url, /^https:\/\/[^ /]*\.gov\.tr\//, `resmî olmayan kaynak: ${k.url}`);

  const yillar = Object.keys(P.yillar).map(Number).sort((a, b) => a - b);
  for (const yil of yillar) {
    const py = P.yillar[String(yil)];
    const d = py.gelirVergisi;
    assert.ok(d.length >= 3, `${yil}: gelir vergisi tarifesi eksik`);
    assert.equal(d.at(-1).ust, null, `${yil}: son dilimin üst sınırı null olmalı`);
    for (let i = 0; i < d.length; i += 1) {
      assert.ok(d[i].oran > 0 && d[i].oran <= 0.5, `${yil}: dilim oranı aralık dışında`);
      if (i > 0) assert.ok(d[i].oran > d[i - 1].oran, `${yil}: dilim oranları artan olmalı`);
      if (i > 0 && d[i].ust !== null) assert.ok(d[i].ust > d[i - 1].ust, `${yil}: dilim sınırları artan olmalı`);
    }
    assert.equal(py.asgariUcret[0].ay, 1);
    assert.equal(py.kidemTavani[0].ay, 1);
    for (const o of [py.sgk.isciOran, py.sgk.isciIssizlikOran, py.sgk.isverenOran, py.sgk.isverenIssizlikOran]) assert.ok(o > 0 && o < 0.4);
    assert.ok(py.damgaOrani > 0.005 && py.damgaOrani < 0.01, `${yil}: damga vergisi oranı aralık dışında`);

    // Nominal tutarlar bir önceki yılın gerisine düşmez; düşüyorsa veri yanlış girilmiştir.
    const onceki = P.yillar[String(yil - 1)];
    if (!onceki) continue;
    assert.ok(py.asgariUcret[0].brut >= onceki.asgariUcret.at(-1).brut, `${yil}: asgari ücret önceki yıldan düşük`);
    assert.ok(py.asgariUcret[0].brut <= onceki.asgariUcret.at(-1).brut * 2.5, `${yil}: asgari ücret artışı makul değil`);
    assert.ok(py.kidemTavani[0].tutar >= onceki.kidemTavani.at(-1).tutar, `${yil}: kıdem tavanı önceki dönemden düşük`);
    for (let i = 0; i < Math.min(d.length, onceki.gelirVergisi.length) - 1; i += 1) {
      assert.ok(d[i].ust >= onceki.gelirVergisi[i].ust, `${yil}: ${i + 1}. dilim sınırı önceki yıldan düşük`);
      assert.ok(d[i].ust <= onceki.gelirVergisi[i].ust * 2.5, `${yil}: ${i + 1}. dilim sınırı artışı makul değil`);
    }
  }
});
