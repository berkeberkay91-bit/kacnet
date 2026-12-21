// Tarayıcı tarafı: formları dinler, sonucu ortak görünüm işlevleriyle çizer.
// Hesap, derlemede kullanılan motorun aynısıdır (./bordro.js, ./tazminat.js).
import P from './parametreler.js';
import { sayiOku, tam } from './bicim.js';
import { maasSonucu, kidemSonucu, ihbarSonucu, issizlikSonucu, mesaiSonucu, zamSonucu, zamOraniSonucu, memurZamSonucu } from './gorunum.js';

const yil = P.guncelYil;
const p = P.yillar[String(yil)];
const HATA = { tr: 'Lütfen geçerli bir tutar girin.', en: 'Please enter a valid amount.' };
const ETIKET = {
  tr: { brut: 'Aylık brüt maaş (TL)', net: 'Aylık net maaş (TL)' },
  en: { brut: 'Monthly gross salary (TRY)', net: 'Monthly net salary (TRY)' },
};

const gecikmeli = (fn, ms = 250) => {
  let t;
  return () => {
    clearTimeout(t);
    t = setTimeout(fn, ms);
  };
};

// İngilizce sayfada "50,000" elli bin demektir; Türkçe sayfada virgül ondalık ayırıcıdır.
const tutarOku = (metin, dil) => (dil === 'en' ? sayiOku(String(metin ?? '').replace(/,/g, '')) : sayiOku(metin));
const uyari = (metin) => `<p class="uyari">${metin}</p>`;

function maasKur(form, sonuc) {
  const dil = form.dataset.dil || 'tr';
  const tutarEl = form.elements.tutar;
  const etiket = form.querySelector('[data-etiket]');
  const yon = () => (form.elements.yon ? form.elements.yon.value : form.dataset.yon) || 'brut';

  const ciz = (adresGuncelle = true) => {
    const tutar = tutarOku(tutarEl.value, dil);
    if (etiket) etiket.textContent = ETIKET[dil][yon()];
    if (!(tutar > 0) || tutar > 50_000_000) {
      sonuc.innerHTML = uyari(HATA[dil]);
      return;
    }
    sonuc.innerHTML = maasSonucu(p, yil, { yon: yon(), tutar, dil, odak: form.dataset.odak || '' });
    if (adresGuncelle) history.replaceState(null, '', `?${yon()}=${tutar}`);
  };

  // Tutar sayfalarındaki "başka tutar hesapla" formu buraya ?brut= / ?net= ile gelir.
  const q = new URLSearchParams(location.search);
  let adrestenGeldi = false;
  for (const y of ['brut', 'net']) {
    const v = tutarOku(q.get(y), dil);
    if (v > 0) {
      tutarEl.value = dil === 'en' ? String(v) : tam(v);
      if (form.elements.yon) form.elements.yon.value = y;
      adrestenGeldi = true;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ciz();
  });
  form.addEventListener('change', () => ciz());
  tutarEl.addEventListener('input', gecikmeli(() => ciz()));
  if (adrestenGeldi) ciz(false);
}

function basitKur(form, sonuc, hesapla) {
  const ciz = () => {
    sonuc.innerHTML = hesapla(new FormData(form));
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ciz();
  });
  form.addEventListener('change', ciz);
  form.addEventListener('input', gecikmeli(ciz, 350));

  // Eski "yüzde N zam hesaplama" adresleri zam aracına ?oran=N ile yönlenir; oran forma yazılır.
  if (form.dataset.arac === 'zam') {
    const q = new URLSearchParams(location.search);
    let adrestenGeldi = false;
    for (const ad of ['maas', 'oran']) {
      const v = sayiOku(q.get(ad));
      if (v > 0 && form.elements[ad]) {
        form.elements[ad].value = ad === 'maas' ? tam(v) : String(v).replace('.', ',');
        adrestenGeldi = true;
      }
    }
    if (adrestenGeldi) ciz();
  }
}

const ARACLAR = {
  kidem: (fd) => {
    const brut = sayiOku(fd.get('brut'));
    if (!(brut > 0) || !fd.get('giris') || !fd.get('cikis')) return uyari('Lütfen iki tarihi ve brüt ücreti girin.');
    return kidemSonucu(p, yil, { giris: fd.get('giris'), cikis: fd.get('cikis'), brut });
  },
  ihbar: (fd) => {
    const brut = sayiOku(fd.get('brut'));
    if (!(brut > 0) || !fd.get('giris') || !fd.get('cikis')) return uyari('Lütfen iki tarihi ve brüt ücreti girin.');
    return ihbarSonucu(p, { giris: fd.get('giris'), cikis: fd.get('cikis'), brut, gvOrani: Number(fd.get('gvOrani')) });
  },
  issizlik: (fd) => {
    const ortalamaBrut = sayiOku(fd.get('brut'));
    if (!(ortalamaBrut > 0)) return uyari(HATA.tr);
    return issizlikSonucu(p, { ortalamaBrut, primGun: Number(fd.get('primGun')) });
  },
  mesai: (fd) => {
    const brut = sayiOku(fd.get('brut'));
    const saat = sayiOku(fd.get('saat'));
    if (!(brut > 0) || !(saat > 0)) return uyari('Lütfen brüt maaşı ve fazla mesai saatini girin.');
    return mesaiSonucu({ brut, saat, carpan: Number(fd.get('carpan')) });
  },
  zam: (fd) => {
    const maas = sayiOku(fd.get('maas'));
    const oran = sayiOku(fd.get('oran'));
    const enflasyon = enflasyonOku(fd);
    if (!(maas > 0) || maas > 50_000_000 || !(oran > -100) || oran > 1000) return uyari('Lütfen maaşı ve zam oranını girin.');
    if (enflasyon === false) return uyari('Enflasyon oranı geçerli bir sayı olmalıdır.');
    const ad = ['kira', 'emekli'].includes(fd.get('ad')) ? fd.get('ad') : 'maas';
    return zamSonucu(p, yil, { maas, oran, tur: fd.get('tur') === 'net' ? 'net' : 'brut', enflasyon, ad });
  },
  memurzam: (fd) => {
    const maas = sayiOku(fd.get('maas'));
    const oncekiTs = sayiOku(fd.get('oncekiTs'));
    const enflasyon = sayiOku(fd.get('enflasyon'));
    const yeniTs = sayiOku(fd.get('yeniTs'));
    const gecerli = (x) => x >= 0 && x <= 1000;
    if (!(maas > 0) || maas > 50_000_000 || !gecerli(oncekiTs) || !gecerli(enflasyon) || !gecerli(yeniTs)) return uyari('Lütfen maaşı ve üç oranı girin.');
    return memurZamSonucu({ maas, oncekiTs, enflasyon, yeniTs });
  },
  zamorani: (fd) => {
    const eski = sayiOku(fd.get('eski'));
    const yeni = sayiOku(fd.get('yeni'));
    const enflasyon = enflasyonOku(fd);
    if (!(eski > 0) || !(yeni > 0)) return uyari('Lütfen eski ve yeni maaşı girin.');
    if (enflasyon === false) return uyari('Enflasyon oranı geçerli bir sayı olmalıdır.');
    return zamOraniSonucu({ eski, yeni, enflasyon });
  },
};

// İsteğe bağlı enflasyon alanı: boşsa null, geçersizse false, değilse yüzde puanı.
function enflasyonOku(fd) {
  const ham = String(fd.get('enflasyon') ?? '').trim();
  if (!ham) return null;
  const v = sayiOku(ham);
  return v > -100 && v < 10000 ? v : false;
}

for (const form of document.querySelectorAll('form[data-arac]')) {
  const sonuc = document.getElementById(form.dataset.hedef || 'sonuc');
  if (!sonuc) continue;
  if (form.dataset.arac === 'maas') maasKur(form, sonuc);
  else if (ARACLAR[form.dataset.arac]) basitKur(form, sonuc, ARACLAR[form.dataset.arac]);
}
