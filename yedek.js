// Ayarları JSON dosyasına yedekler ve geri yükler.
// VARSAYILAN_AYARLAR ve SAYI_SINIRLARI ortak.js'ten gelir.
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
    chrome.storage.local.get({ siteHizlari: {} }, (yerel) => {
      const yedek = {
        bicim: YEDEK_BICIMI,
        surum: YEDEK_SURUMU,
        eklentiSurumu: chrome.runtime.getManifest().version,
        tarih: new Date().toISOString(),
        ayarlar,
        siteHizlari: yerel.siteHizlari
      };

      const dosya = new Blob([JSON.stringify(yedek, null, 2)], { type: 'application/json' });
      const baglanti = document.createElement('a');
      baglanti.href = URL.createObjectURL(dosya);
      baglanti.download = `video-hiz-ayarlari-${new Date().toISOString().slice(0, 10)}.json`;
      baglanti.click();
      setTimeout(() => URL.revokeObjectURL(baglanti.href), 1000);

      const siteSayisi = Object.keys(yerel.siteHizlari).length;
      sonucGoster(`✅ Yedek indirildi (${siteSayisi} site hızı, ${ayarlar.kapaliSiteler.length} kapalı site).`);
    });
  });
});

// ================= GERİ YÜKLE =================
// Dosyadaki her değeri tek tek denetler; tanımadığı ya da türü yanlış olan değerleri atlar.
// Böylece bozuk ya da elle düzenlenmiş bir dosya eklentiyi bozamaz.
function yedegiDogrula(veri) {
  if (!veri || typeof veri !== 'object' || veri.bicim !== YEDEK_BICIMI) {
    throw new Error('Bu dosya bir Pro Video Hız Kontrolü yedeği değil.');
  }
  if (typeof veri.surum !== 'number' || veri.surum > YEDEK_SURUMU) {
    throw new Error('Bu yedek eklentinin daha yeni bir sürümüyle alınmış. Önce eklentiyi güncelle.');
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

  return { ayarlar, siteHizlari, atlananlar };
}

function alanAdiGecerli(site) {
  return typeof site === 'string' && site.length <= 253 && /^[a-z0-9.-]+$/i.test(site);
}

document.getElementById('dosyaGirdisi').addEventListener('change', async (e) => {
  const dosya = e.target.files[0];
  e.target.value = ''; // Aynı dosya yeniden seçilebilsin
  if (!dosya) return;

  let sonuc;
  try {
    if (dosya.size > 1024 * 1024) throw new Error('Dosya çok büyük (1 MB üstü); bu bir yedek dosyası olamaz.');
    sonuc = yedegiDogrula(JSON.parse(await dosya.text()));
  } catch (hata) {
    const mesaj = hata instanceof SyntaxError ? 'Dosya okunamadı: geçerli bir JSON değil.' : hata.message;
    sonucGoster(`⚠️ ${mesaj}`, true);
    return;
  }

  const ayarSayisi = Object.keys(sonuc.ayarlar).length;
  const siteSayisi = Object.keys(sonuc.siteHizlari).length;
  const onay = confirm(
    `"${dosya.name}" geri yüklensin mi?\n\n` +
    `• ${ayarSayisi} ayar mevcutların yerine geçecek\n` +
    `• ${siteSayisi} site hızı mevcutlarla birleştirilecek`
  );
  if (!onay) {
    sonucGoster('Geri yükleme iptal edildi.');
    return;
  }

  chrome.storage.sync.set(sonuc.ayarlar, () => {
    chrome.storage.local.get({ siteHizlari: {} }, (yerel) => {
      const birlesik = { ...yerel.siteHizlari, ...sonuc.siteHizlari };
      chrome.storage.local.set({ siteHizlari: birlesik }, () => {
        let metin = `✅ Geri yüklendi: ${ayarSayisi} ayar, ${siteSayisi} site hızı.`;
        if (sonuc.atlananlar.length > 0) {
          metin += `\nGeçersiz olduğu için atlananlar: ${sonuc.atlananlar.join(', ')}`;
        }
        sonucGoster(metin);
      });
    });
  });
});
