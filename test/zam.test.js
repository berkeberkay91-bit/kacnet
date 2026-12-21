// Zam hesapları testleri. Beklenen değerler elle hesaplanmıştır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zamUygula, zamOrani, reelZam, brutZamNetEtkisi, enflasyonFarki, memurZammi } from '../src/ortak/zam.js';
import { yillikBordro } from '../src/ortak/bordro.js';
import { zamSonucu, zamOraniSonucu, memurZamSonucu } from '../src/ortak/gorunum.js';
import { GENEL_ZAM_ORANLARI, GENEL_ZAM_SAYFALARI, genelZamYolu } from '../src/site/tutarlar.js';

const P = JSON.parse(readFileSync(new URL('../veri/parametreler.json', import.meta.url), 'utf8'));
const yil = P.guncelYil;
const p = P.yillar[String(yil)];
const yakin = (a, b, tolerans = 1e-9) => assert.ok(Math.abs(a - b) < tolerans, `${a} ≠ ${b}`);

test('zam: yüzde zam uygulanır ve kuruşa yuvarlanır', () => {
  assert.deepEqual(zamUygula(50000, 30), { yeni: 65000, artis: 15000 });
  assert.deepEqual(zamUygula(33030, 12.5), { yeni: 37158.75, artis: 4128.75 });
  assert.deepEqual(zamUygula(28075.5, 27), { yeni: 35655.89, artis: 7580.39 });
  assert.deepEqual(zamUygula(40000, 0), { yeni: 40000, artis: 0 });
});

test('zam oranı: iki tutar arasındaki yüzde değişim', () => {
  yakin(zamOrani(40000, 52000), 30);
  yakin(zamOrani(50000, 50000), 0);
  yakin(zamOrani(50000, 45000), -10);
  // Uygulanan zam, zam oranı işleviyle geri bulunur.
  yakin(zamOrani(50000, zamUygula(50000, 37).yeni), 37);
});

test('reel zam: enflasyondan arındırılmış oran', () => {
  yakin(reelZam(30, 30), 0);
  yakin(reelZam(30, 35), (1.3 / 1.35 - 1) * 100);
  assert.ok(reelZam(30, 35) < 0, 'zam enflasyonun altındaysa reel zam eksi olmalı');
  assert.ok(reelZam(40, 30) > 0);
  yakin(reelZam(25, 0), 25);
});

test('brüt zammın net etkisi: bordro motoruyla aynı sonucu verir', () => {
  const e = brutZamNetEtkisi(p, 50000, 30);
  assert.equal(e.yeniBrut, 65000);
  assert.equal(e.netOnce, yillikBordro(p, 50000).aylar[0].net);
  assert.equal(e.netSonra, yillikBordro(p, 65000).aylar[0].net);
  assert.ok(e.netSonra > e.netOnce);
  assert.ok(e.ortNetSonra > e.ortNetOnce);
  // Zam yoksa hiçbir şey değişmez.
  const sifir = brutZamNetEtkisi(p, 50000, 0);
  assert.equal(sifir.netArtis, 0);
  yakin(sifir.ortNetOran, 0);
});

test('zam görünümü: sonuçta bozuk değer yok, tutarlar doğru yazılır', () => {
  const bozuk = /undefined|NaN|Infinity|\[object/;
  const brut = zamSonucu(p, yil, { maas: 50000, oran: 30, tur: 'brut' });
  assert.match(brut, /65\.000,00 TL/);
  assert.match(brut, /%30/);
  assert.doesNotMatch(brut, bozuk);
  const net = zamSonucu(p, yil, { maas: 30000, oran: 12.5, tur: 'net', enflasyon: 35 });
  assert.match(net, /33\.750,00 TL/);
  assert.match(net, /%12,5/);
  assert.match(net, /alım gücü/);
  assert.doesNotMatch(net, bozuk);
  const oran = zamOraniSonucu({ eski: 40000, yeni: 52000 });
  assert.match(oran, /Zam oranı/);
  assert.match(oran, /%30/);
  assert.doesNotMatch(oran, bozuk);
  assert.match(zamOraniSonucu({ eski: 50000, yeni: 45000 }), /Azalış oranı/);
});

test('memur zammı: enflasyon farkı ve toplu sözleşme zammı bileşik uygulanır', () => {
  // Enflasyon zammı aşmadıysa fark yok; toplam zam yalnız yeni dönemin oranıdır.
  yakin(enflasyonFarki(7, 5), 0);
  yakin(memurZammi({ oncekiTs: 7, enflasyon: 7, yeniTs: 5 }).toplam, 5);
  // Enflasyon %10, zam %7 → fark 1,10 / 1,07 − 1; toplam (1 + fark) × 1,05 − 1.
  const m = memurZammi({ oncekiTs: 7, enflasyon: 10, yeniTs: 5 });
  yakin(m.fark, (1.1 / 1.07 - 1) * 100);
  yakin(m.toplam, ((1.1 / 1.07) * 1.05 - 1) * 100);
  const html = memurZamSonucu({ maas: 60000, oncekiTs: 7, enflasyon: 10, yeniTs: 5 });
  assert.match(html, /Enflasyon farkı/);
  assert.match(html, /%7,94/);
  assert.doesNotMatch(html, /undefined|NaN|Infinity/);
});

test('kira ve emekli: düz zam aracı doğru adlandırmayla yazılır', () => {
  const kira = zamSonucu(p, yil, { maas: 20000, oran: 30, tur: 'net', ad: 'kira' });
  assert.match(kira, /Yeni kira/);
  assert.match(kira, /26\.000,00 TL/);
  assert.doesNotMatch(kira, /maaş/);
  assert.match(zamSonucu(p, yil, { maas: 25000, oran: 10, tur: 'net', ad: 'emekli' }), /Zamlı emekli aylığı/);
  // Bilinmeyen ad güvenli varsayılana düşer.
  assert.match(zamSonucu(p, yil, { maas: 25000, oran: 10, tur: 'net', ad: 'yok' }), /Zamlı maaş/);
});

test('zam sayfaları: yüzde listesi benzersiz, sıralı ve adresleri geçerli', () => {
  assert.equal(new Set(GENEL_ZAM_ORANLARI).size, GENEL_ZAM_ORANLARI.length);
  assert.deepEqual([...GENEL_ZAM_ORANLARI].sort((a, b) => a - b), GENEL_ZAM_ORANLARI);
  for (const n of GENEL_ZAM_ORANLARI) assert.match(genelZamYolu(n), /^\/yuzde-\d+-zam-hesaplama\/$/);
  assert.ok(GENEL_ZAM_ORANLARI.includes(30) && GENEL_ZAM_ORANLARI.includes(100));
  // Kendi sayfası olan oranlar, bilinen oranların küçük bir alt kümesidir.
  for (const n of GENEL_ZAM_SAYFALARI) assert.ok(GENEL_ZAM_ORANLARI.includes(n), `%${n} bilinen oranlar arasında yok`);
  assert.ok(GENEL_ZAM_SAYFALARI.includes(30));
});
