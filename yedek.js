// Ayarları JSON dosyasına yedekler ve geri yükler.
// Ayarlar sayfasında (ayarlar.html) çalışır. VARSAYILAN_AYARLAR, SAYI_SINIRLARI ve
// alanAdiGecerli ortak.js'ten gelir.
const YEDEK_BICIMI = 'pro-video-hiz-yedek';
const YEDEK_SURUMU = 1;

const sonucKutusu = document.getElementById('sonuc');

function sonucGoster(metin, hata = false) {
  sonucKutusu.textContent = metin;
  sonucKutusu.className = hata ? 'hata' : 'basarili';
}

// ================= DIŞA AKTAR =================
document.getElementById('disaAktarBtn').addEventListener('click', () => {
  chrome.storage.sync.get(VARSAYILAN_AYARLAR, (ayarlar) => {
    chrome.storage.local.get({ siteHizlari: {}, kanalHizlari: {} }, (yerel) => {
      const yedek = {
        bicim: YEDEK_BICIMI,
        surum: YEDEK_SURUMU,
        eklentiSurumu: chrome.runtime.getManifest().version,
        tarih: new Date().toISOString(),
        ayarlar,
        siteHizlari: yerel.siteHizlari,
        kanalHizlari: yerel.kanalHizlari
      };

      const dosya = new Blob([JSON.stringify(yedek, null, 2)], { type: 'application/json' });
      const baglanti = document.createElement('a');
      baglanti.href = URL.createObjectURL(dosya);
      baglanti.download = `video-hiz-ayarlari-${new Date().toISOString().slice(0, 10)}.json`;
      baglanti.click();
      setTimeout(() => URL.revokeObjectURL(baglanti.href), 1000);

      const siteSayisi = Object.keys(yerel.siteHizlari).length + Object.keys(yerel.kanalHizlari).length;
      sonucGoster(t('yedekIndirildi', siteSayisi, ayarlar.kapaliSiteler.length));
    });
  });
});

// ================= GERİ YÜKLE =================
// Dosyadaki her değeri tek tek denetler; tanımadığı ya da türü yanlış olan değerleri atlar.
// Böylece bozuk ya da elle düzenlenmiş bir dosya eklentiyi bozamaz.
function yedegiDogrula(veri) {
  if (!veri || typeof veri !== 'object' || veri.bicim !== YEDEK_BICIMI) {
    throw new Error(t('yedekDegil'));
  }
  if (typeof veri.surum !== 'number' || veri.surum > YEDEK_SURUMU) {
    throw new Error(t('yedekYeni'));
  }

  const ayarlar = {};
  const atlananlar = [];
  const gelenAyarlar = (veri.ayarlar && typeof veri.ayarlar === 'object') ? veri.ayarlar : {};

  for (const [anahtar, varsayilan] of Object.entries(VARSAYILAN_AYARLAR)) {
    if (!(anahtar in gelenAyarlar)) continue;
    const deger = gelenAyarlar[anahtar];

    if (Array.isArray(varsayilan)) {
      // kapaliSiteler: yalnızca makul alan adları
      if (Array.isArray(deger)) {
        ayarlar[anahtar] = [...new Set(deger.filter(alanAdiGecerli))];
      } else {
        atlananlar.push(anahtar);
      }
    } else if (typeof varsayilan === 'number') {
      const sayi = Number(deger);
      const sinir = SAYI_SINIRLARI[anahtar];
      if (Number.isFinite(sayi) && sayi > 0) {
        ayarlar[anahtar] = sinir ? Math.min(Math.max(sayi, sinir.enAz), sinir.enCok) : sayi;
      } else {
        atlananlar.push(anahtar);
      }
    } else if (typeof varsayilan === 'boolean') {
      if (typeof deger === 'boolean') ayarlar[anahtar] = deger;
      else atlananlar.push(anahtar);
    } else if (typeof varsayilan === 'string') {
      // Kısayollar: boş olabilir (kısayol kapalı), çok uzun olamaz
      if (typeof deger === 'string' && deger.length <= 40) ayarlar[anahtar] = deger;
      else atlananlar.push(anahtar);
    }
  }

  const siteHizlari = {};
  const gelenHizlar = (veri.siteHizlari && typeof veri.siteHizlari === 'object') ? veri.siteHizlari : {};
  for (const [site, hiz] of Object.entries(gelenHizlar)) {
    const sayi = Number(hiz);
    if (alanAdiGecerli(site) && Number.isFinite(sayi) && sayi >= 0.1 && sayi <= 16) {
      siteHizlari[site] = Math.round(sayi * 100) / 100;
    }
  }

  // Eski sürümlerin yedeklerinde bulunmaz
  const kanalHizlari = {};
  const gelenKanallar = (veri.kanalHizlari && typeof veri.kanalHizlari === 'object') ? veri.kanalHizlari : {};
  for (const [yol, kayit] of Object.entries(gelenKanallar)) {
    const anahtar = kanalAnahtari(yol);
    const sayi = Number(kayit && kayit.hiz);
    if (anahtar && Number.isFinite(sayi) && sayi >= 0.1 && sayi <= 16) {
      const ad = typeof kayit.ad === 'string' && kayit.ad.trim() ? kayit.ad.trim().slice(0, 100) : anahtar.slice(1);
      kanalHizlari[anahtar] = { hiz: Math.round(sayi * 100) / 100, ad };
    }
  }

  return { ayarlar, siteHizlari, kanalHizlari, atlananlar };
}


document.getElementById('dosyaGirdisi').addEventListener('change', async (e) => {
  const dosya = e.target.files[0];
  e.target.value = ''; // Aynı dosya yeniden seçilebilsin
  if (!dosya) return;

  let sonuc;
  try {
    if (dosya.size > 1024 * 1024) throw new Error(t('dosyaBuyuk'));
    sonuc = yedegiDogrula(JSON.parse(await dosya.text()));
  } catch (hata) {
    const mesaj = hata instanceof SyntaxError ? t('jsonDegil') : hata.message;
    sonucGoster(`⚠️ ${mesaj}`, true);
    return;
  }

  const ayarSayisi = Object.keys(sonuc.ayarlar).length;
  const siteSayisi = Object.keys(sonuc.siteHizlari).length + Object.keys(sonuc.kanalHizlari).length;
  const onay = confirm(t('geriYukleOnay', dosya.name, ayarSayisi, siteSayisi));
  if (!onay) {
    sonucGoster(t('geriYuklemeIptal'));
    return;
  }

  chrome.storage.sync.set(sonuc.ayarlar, () => {
    chrome.storage.local.get({ siteHizlari: {}, kanalHizlari: {} }, (yerel) => {
      const birlesik = { ...yerel.siteHizlari, ...sonuc.siteHizlari };
      chrome.storage.local.set({
        siteHizlari: birlesik,
        kanalHizlari: { ...yerel.kanalHizlari, ...sonuc.kanalHizlari }
      }, () => {
        let metin = t('geriYuklendi', ayarSayisi, siteSayisi);
        if (sonuc.atlananlar.length > 0) {
          metin += `\n${t('atlananlar', sonuc.atlananlar.join(', '))}`;
        }
        sonucGoster(metin);
      });
    });
  });
});
