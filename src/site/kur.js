// Döviz kuru: önce TCMB, olmazsa Avrupa Merkez Bankası. İkisi de alınamazsa null döner;
// sayfalar döviz bölümünü hiç göstermez (ölçülemeyen değer uydurulmaz).

async function getir(url, sureMs = 10_000) {
  const yanit = await fetch(url, { signal: AbortSignal.timeout(sureMs), headers: { 'User-Agent': 'kacnet-derleme' } });
  if (!yanit.ok) throw new Error(`${url} → HTTP ${yanit.status}`);
  return yanit.text();
}

const makulMu = (k) => k && k.usd > 10 && k.usd < 500 && k.eur > 10 && k.eur < 500 && /^\d{4}-\d{2}-\d{2}$/.test(k.tarih);

async function tcmb() {
  const xml = await getir('https://www.tcmb.gov.tr/kurlar/today.xml');
  const t = xml.match(/Tarih="(\d{2})\.(\d{2})\.(\d{4})"/);
  const al = (kod) => {
    const m = xml.match(new RegExp(`CurrencyCode="${kod}"[\\s\\S]*?<ForexBuying>([\\d.]+)</ForexBuying>`));
    return m ? parseFloat(m[1]) : NaN;
  };
  return { kaynak: 'TCMB', tarih: t ? `${t[3]}-${t[2]}-${t[1]}` : '', usd: al('USD'), eur: al('EUR') };
}

async function ecb() {
  const xml = await getir('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml');
  const t = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/);
  const al = (kod) => {
    const m = xml.match(new RegExp(`currency=['"]${kod}['"]\\s+rate=['"]([\\d.]+)['"]`));
    return m ? parseFloat(m[1]) : NaN;
  };
  const lira = al('TRY');
  return { kaynak: 'Avrupa Merkez Bankası', tarih: t ? t[1] : '', usd: lira / al('USD'), eur: lira };
}

export async function kurGetir() {
  if (process.env.KUR_YOK === '1') return null;
  for (const kaynak of [tcmb, ecb]) {
    try {
      const k = await kaynak();
      if (makulMu(k)) return { ...k, usd: Math.round(k.usd * 10000) / 10000, eur: Math.round(k.eur * 10000) / 10000 };
      console.warn(`kur: ${kaynak.name} makul olmayan değer döndürdü`, k);
    } catch (hata) {
      console.warn(`kur: ${kaynak.name} alınamadı — ${hata.message}`);
    }
  }
  console.warn('kur: hiçbir kaynaktan alınamadı; döviz bölümleri bu derlemede gösterilmeyecek');
  return null;
}
