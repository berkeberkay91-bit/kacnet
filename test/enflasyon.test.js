// Ocak/Temmuz zammı verisi testleri: TÜİK rakamları birbiriyle tutarlı mı, oranlar doğru türüyor mu?
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENFLASYON as E, zamDonemi, senaryo } from '../src/site/enflasyon.js';
import { memurZammi } from '../src/ortak/zam.js';
import { uret } from '../src/site/sayfalar/zamlar.js';
import { readFileSync } from 'node:fs';

const yakin = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b} (±${t})`);
const P = JSON.parse(readFileSync(new URL('../veri/parametreler.json', import.meta.url), 'utf8'));

test('enflasyon verisi: aylık oranlar yıl içi birikimli oranlarla tutarlı', () => {
  let onceki = E.baz.yilIci;
  for (const x of E.aylar) {
    yakin(((1 + x.yilIci / 100) / (1 + onceki / 100) - 1) * 100, x.aylik, 0.011);
    assert.match(x.bulten, /^https:\/\/veriportali\.tuik\.gov\.tr\/tr\/press\/\d+$/);
    onceki = x.yilIci;
  }
  assert.ok(E.sonrakiBulten > E.sonVeri);
  assert.equal(new URL(E.enDusukAylik.kaynak).hostname, 'www.resmigazete.gov.tr');
  if (E.kesinOran !== null) assert.equal(E.aylar.length, 6, 'kesin oran için altı ayın verisi gerekir');
});

test('zam dönemi: Ocak 2027 oranları elle hesaplananla aynı', () => {
  const d = zamDonemi({ ...E, donem: { yil: 2027, ay: 'Ocak' }, baz: { yilIci: 17.76 }, aylar: [{ yilIci: 28.94 }], kesinOran: null });
  assert.equal(d.oran, 9.49); // 1,2894 ÷ 1,1776
  assert.equal(d.oncekiTs, 7);
  assert.equal(d.yeniTs, 5);
  yakin(d.memur.fark, 2.33, 0.005);
  yakin(d.memur.toplam, 7.44, 0.005);
  assert.equal(senaryo(d, 1), 10.59);
  assert.equal(zamDonemi({ ...E, kesinOran: 10.5 }).oran, 10.5);
});

test('memur zammı formülü: Temmuz 2026 (enflasyon %17,76, önceki zam %11, yeni zam %7)', () => {
  yakin(memurZammi({ oncekiTs: 11, enflasyon: 17.76, yeniTs: 7 }).toplam, 13.52, 0.005);
});

test('zam sayfaları: site yeni yıla geçse de başlık zam döneminin yılını taşır', () => {
  const p = P.yillar[String(P.guncelYil)];
  for (const yil of [E.donem.yil - 1, E.donem.yil]) {
    const sayfalar = uret({ p, yil, u: (x) => x }).filter((s) => /memur|emekli/.test(s.yol));
    assert.equal(sayfalar.length, 2);
    for (const s of sayfalar) {
      assert.match(s.baslik, new RegExp(`${E.donem.yil}`));
      assert.doesNotMatch(s.baslik + s.icerik, new RegExp(`${E.donem.yil + 1}`));
      assert.doesNotMatch(s.icerik, /undefined|NaN/);
    }
  }
});
