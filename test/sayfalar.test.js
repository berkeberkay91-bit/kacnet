// Sayfa listeleri testleri: hangi tutarın kendi sayfası olduğu ve kaldırılan adreslerin nereye yönlendiği.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asgariUcret } from '../src/ortak/bordro.js';
import { brutTutarlar, netTutarlar, brutSayfalari, netSayfalari, altindaKalanlar, GENEL_ZAM_SAYFALARI, brutYolu, netYolu, zamYolu, genelZamYolu } from '../src/site/tutarlar.js';
import { yonlendirmeler } from '../src/site/sayfalar/yonlendirme.js';

const P = JSON.parse(readFileSync(new URL('../veri/parametreler.json', import.meta.url), 'utf8'));
const p = P.yillar[String(P.guncelYil)];
const au = asgariUcret(p, 1);
const kur = (brut, net, eski = []) => ({ yil: P.guncelYil, brutlar: brutTutarlar(brut), netler: netTutarlar(net), brutSayfa: brutSayfalari(brut), netSayfa: netSayfalari(net), altindaKalan: altindaKalanlar(brut, net, eski) });
const B = kur(au.brut, au.net);

test('tutar sayfaları: tablo satırlarının küçük bir alt kümesidir', () => {
  for (const x of B.brutSayfa) assert.ok(B.brutlar.includes(x), `${x} brüt tabloda yok`);
  for (const x of B.netSayfa) assert.ok(B.netler.includes(x), `${x} net tabloda yok`);
  assert.ok(B.brutSayfa.includes(au.brut), 'asgari ücretin sayfası olmalı');
  assert.deepEqual([...B.brutSayfa].sort((a, b) => a - b), B.brutSayfa);
  assert.equal(new Set(B.brutSayfa).size, B.brutSayfa.length);
  assert.equal(new Set(B.netSayfa).size, B.netSayfa.length);
});

test('kalıp sayfa sınırı: tutar ve oran sayfalarının toplamı 40\'ı geçmez', () => {
  // Aynı kalıptan üretilen yüzlerce sayfa arama motorlarınca kopya içerik sayılır (Aralık 2026).
  // Bu sınır, listelerin yeniden şişmesini engeller; yükseltmeden önce nedenini düşünün.
  const toplam = B.brutSayfa.length + B.netSayfa.length + GENEL_ZAM_SAYFALARI.length;
  assert.ok(toplam <= 40, `kalıp sayfa sayısı ${toplam}`);
});

test('yönlendirmeler: kaldırılan her adres bir kez, var olan bir sayfaya yönlenir', () => {
  const y = yonlendirmeler(B);
  const yollar = y.map((k) => k.yol);
  assert.equal(new Set(yollar).size, yollar.length, 'yinelenen yönlendirme');
  const sayfaYollari = new Set([...B.brutSayfa.map(brutYolu), ...B.netSayfa.map(netYolu), ...GENEL_ZAM_SAYFALARI.map(genelZamYolu)]);
  for (const k of y) {
    assert.ok(!sayfaYollari.has(k.yol), `${k.yol} hem sayfa hem yönlendirme`);
    assert.match(k.hedef, /^\/(\?brut=\d+|netten-brute-maas-hesaplama\/\?net=\d+|asgari-ucret-zam-senaryolari\/|asgari-ucret\/|zam-hesaplama\/\?oran=\d+)$/);
  }
  // Sayfası kaldırılan tutarlar hesaplayıcıya, senaryo sayfaları senaryo tablosuna gider.
  assert.ok(y.some((k) => k.yol === brutYolu(125000) && k.hedef === '/?brut=125000'));
  assert.ok(y.some((k) => k.yol === zamYolu(30) && k.hedef === '/asgari-ucret-zam-senaryolari/'));
  assert.ok(y.some((k) => k.yol === genelZamYolu(35) && k.hedef === '/zam-hesaplama/?oran=35'));
  // Tablo satırı olan her brüt ve net tutarın adresi ya sayfadır ya yönlendirmedir.
  for (const x of B.brutlar) assert.ok(sayfaYollari.has(brutYolu(x)) || yollar.includes(brutYolu(x)));
  for (const x of B.netler) assert.ok(sayfaYollari.has(netYolu(x)) || yollar.includes(netYolu(x)));
});

test('yıl geçişi: asgari ücretin altında kalan eski adresler asgari ücret sayfasına yönlenir', () => {
  // 2026 → örnek yeni asgari ücret: hiçbir eski adres boşa düşmemeli, hiçbiri iki kez üretilmemeli.
  const eski = kur(33030, 28075.5);
  const yeni = kur(42966, 36521.1, [33030]);
  const y = yonlendirmeler(yeni);
  const yollar = y.map((k) => k.yol);
  assert.equal(new Set(yollar).size, yollar.length, 'yinelenen yönlendirme');
  const sayfalar = new Set([...yeni.brutSayfa.map(brutYolu), ...yeni.netSayfa.map(netYolu)]);
  for (const yol of yollar) assert.ok(!sayfalar.has(yol), `${yol} hem sayfa hem yönlendirme`);
  for (const yol of [...eski.brutlar.map(brutYolu), ...eski.netler.map(netYolu)]) assert.ok(sayfalar.has(yol) || yollar.includes(yol), `${yol} boşa düşüyor`);
  for (const yol of [brutYolu(33030), brutYolu(40000), netYolu(30000), netYolu(35000)]) assert.equal(y.find((k) => k.yol === yol)?.hedef, '/asgari-ucret/');
});
