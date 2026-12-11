// Varsayılan ayarlarımız
const varsayilanAyarlar = {
  tusArttir: 'Ctrl+ArrowUp',
  tusAzalt: 'Ctrl+ArrowDown',
  tusSifirla: 'R',
  tusTercih: 'G',
  tusIleri: 'Shift+ArrowRight',
  tusGeri: 'Shift+ArrowLeft',
  tusAcKapa: 'Alt+S',
  hizAdimi: 0.25,
  tercihHiz: 2,
  sarmaSuresi: 10,
  otomatikHizAktif: true, // Varsayılan olarak açık gelsin
  sonKullanilanHiz: 1.0,  // Hafızada tutulacak son hız
  siteBazliHiz: true      // Her site kendi hızını hatırlasın
};

// Kısayol kutusunun kimliği -> ayar adı ve hata mesajında görünecek adı
const KISAYOL_KUTULARI = {
  btnArttir: { ayar: 'tusArttir', ad: 'Hızlandır' },
  btnAzalt: { ayar: 'tusAzalt', ad: 'Yavaşlat' },
  btnSifirla: { ayar: 'tusSifirla', ad: '1x Sıfırla' },
  btnTercih: { ayar: 'tusTercih', ad: 'Tercih Hız' },
  btnIleri: { ayar: 'tusIleri', ad: 'İleri Sar' },
  btnGeri: { ayar: 'tusGeri', ad: 'Geri Sar' },
  btnAcKapa: { ayar: 'tusAcKapa', ad: 'Aç / Kapat' }
};

// Sayı kutusunun kimliği -> ayar adı, geçersiz girilirse kullanılacak değer, alt ve üst sınır
const SAYI_KUTULARI = {
  ayarAdim: { ayar: 'hizAdimi', varsayilan: 0.25, enAz: 0.05, enCok: 1 },
  ayarTercihHiz: { ayar: 'tercihHiz', varsayilan: 2, enAz: 0.1, enCok: 16 },
  ayarSarma: { ayar: 'sarmaSuresi', varsayilan: 10, enAz: 1, enCok: 600 }
};

function kisayolUret(e) {
  let tuslar = [];
  if (e.ctrlKey) tuslar.push('Ctrl');
  if (e.altKey) tuslar.push('Alt');
  if (e.shiftKey) tuslar.push('Shift');
  if (e.metaKey) tuslar.push('Meta');

  let anaTus = e.key;
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(anaTus)) {
    return tuslar.join('+') + '+...';
  }
  if (anaTus === ' ') anaTus = 'Space';
  else if (anaTus.length === 1) anaTus = anaTus.toUpperCase();

  tuslar.push(anaTus);
  return tuslar.join('+');
}

Object.keys(KISAYOL_KUTULARI).forEach(id => {
  const kutu = document.getElementById(id);
  kutu.addEventListener('keydown', (e) => {
    e.preventDefault();
    if (e.key === 'Backspace' || e.key === 'Delete') {
      kutu.value = '';
      return;
    }
    const kombinasyon = kisayolUret(e);
    if (kombinasyon) kutu.value = kombinasyon;
  });
});

// Menü açıldığında ayarları yükle
chrome.storage.sync.get(varsayilanAyarlar, (ayarlar) => {
  for (const [id, bilgi] of Object.entries(KISAYOL_KUTULARI)) {
    document.getElementById(id).value = ayarlar[bilgi.ayar];
  }
  for (const [id, bilgi] of Object.entries(SAYI_KUTULARI)) {
    document.getElementById(id).value = ayarlar[bilgi.ayar];
  }
  document.getElementById('otomatikHiz').checked = ayarlar.otomatikHizAktif;
  document.getElementById('siteBazliHiz').checked = ayarlar.siteBazliHiz;
});

function durumGoster(metin, hata = false) {
  const durum = document.getElementById('durum');
  durum.textContent = metin;
  durum.style.color = hata ? '#ff6b6b' : '#4caf50';
  clearTimeout(durumGoster.zamanlayici);
  durumGoster.zamanlayici = setTimeout(() => { durum.textContent = ''; }, hata ? 4000 : 2000);
}

// Kaydet butonuna tıklandığında
document.getElementById('kaydetBtn').addEventListener('click', () => {
  const yeniAyarlar = {
    otomatikHizAktif: document.getElementById('otomatikHiz').checked,
    siteBazliHiz: document.getElementById('siteBazliHiz').checked
  };

  // Aynı tuş iki işe atanmışsa kaydetme, hangileri çakışıyor söyle
  const kullanilan = {};
  for (const [id, bilgi] of Object.entries(KISAYOL_KUTULARI)) {
    const tus = document.getElementById(id).value.replace('+...', '');
    yeniAyarlar[bilgi.ayar] = tus;
    if (!tus) continue;
    if (kullanilan[tus]) {
      durumGoster(`⚠️ ${tus} hem "${kullanilan[tus]}" hem "${bilgi.ad}" için seçili`, true);
      return;
    }
    kullanilan[tus] = bilgi.ad;
  }

  for (const [id, bilgi] of Object.entries(SAYI_KUTULARI)) {
    let deger = parseFloat(document.getElementById(id).value);
    if (isNaN(deger) || deger <= 0) deger = bilgi.varsayilan;
    deger = Math.min(Math.max(deger, bilgi.enAz), bilgi.enCok);
    document.getElementById(id).value = deger;
    yeniAyarlar[bilgi.ayar] = deger;
  }

  chrome.storage.sync.set(yeniAyarlar, () => durumGoster('✅ Kaydedildi!'));
});

// ================= HIZ PANELİ =================
const HAZIR_HIZLAR = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];

const hizPaneli = document.getElementById('hizPaneli');
const hizGostergesi = document.getElementById('hizGostergesi');
const hizKaydirici = document.getElementById('hizKaydirici');
const hazirHizlarKutusu = document.getElementById('hazirHizlar');
const panelMesaji = document.getElementById('panelMesaji');

let aktifSekmeId = null;

HAZIR_HIZLAR.forEach(hiz => {
  const dugme = document.createElement('button');
  dugme.textContent = `${hiz}x`;
  dugme.dataset.hiz = hiz;
  dugme.addEventListener('click', () => hizGonder({ tip: 'hizKoy', hiz }));
  hazirHizlarKutusu.appendChild(dugme);
});

// Aktif sekmedeki içerik betiğine mesaj gönderir. Video yoksa ya da
// sayfaya betik giremiyorsa (chrome:// sayfaları gibi) null döner.
function sekmeyeGonder(mesaj) {
  return new Promise(cozum => {
    if (aktifSekmeId === null) return cozum(null);
    chrome.tabs.sendMessage(aktifSekmeId, mesaj, (cevap) => {
      if (chrome.runtime.lastError || !cevap) return cozum(null);
      cozum(cevap);
    });
  });
}

function paneliGoster(cevap) {
  // Panel devre dışı kalacaksa eski seçili düğme işaretli görünmesin
  hazirHizlarKutusu.querySelectorAll('button').forEach(dugme => dugme.classList.remove('secili'));

  if (aktifSite && kapaliSiteler.includes(aktifSite)) {
    hizPaneli.classList.add('devre-disi');
    hizGostergesi.textContent = '–';
    panelMesaji.textContent = '🚫 Eklenti bu sitede kapalı';
    return;
  }
  if (!cevap || typeof cevap.hiz !== 'number') {
    hizPaneli.classList.add('devre-disi');
    hizGostergesi.textContent = '–';
    panelMesaji.textContent = 'Bu sekmede video bulunamadı. Sayfayı yenilemeyi dene.';
    return;
  }

  const hiz = cevap.hiz;
  hizPaneli.classList.remove('devre-disi');
  hizGostergesi.textContent = `${hiz.toFixed(2)}x`;
  hizKaydirici.value = Math.min(Math.max(hiz, 0.25), 4);
  hazirHizlarKutusu.querySelectorAll('button').forEach(dugme => {
    dugme.classList.toggle('secili', Math.abs(parseFloat(dugme.dataset.hiz) - hiz) < 0.001);
  });
  panelMesaji.textContent = cevap.aktif ? '' : '💤 Kısayollar uyku modunda (Alt+S)';
}

async function hizGonder(mesaj) {
  paneliGoster(await sekmeyeGonder(mesaj));
}

document.getElementById('hizlandirBtn').addEventListener('click', () => hizGonder({ tip: 'hizAdim', yon: 1 }));
document.getElementById('yavaslatBtn').addEventListener('click', () => hizGonder({ tip: 'hizAdim', yon: -1 }));

// Kaydırırken gösterge anında değişsin, hız da canlı uygulansın
hizKaydirici.addEventListener('input', () => {
  const hiz = parseFloat(hizKaydirici.value);
  hizGostergesi.textContent = `${hiz.toFixed(2)}x`;
  hizGonder({ tip: 'hizKoy', hiz });
});

// ================= SİTE AYARLARI =================
const siteSatiri = document.getElementById('siteSatiri');
const siteEtkin = document.getElementById('siteEtkin');
const kapaliSiteListesi = document.getElementById('kapaliSiteListesi');

let aktifSite = null;   // Sekmedeki sitenin adı ("www." olmadan), web sayfası değilse null
let kapaliSiteler = [];

// İçerik betiğiyle aynı kural: adres çubuğundaki alan adı, "www." atılmış
function siteAnahtariBul(url) {
  try {
    const adres = new URL(url);
    if (!['http:', 'https:'].includes(adres.protocol)) return null;
    return adres.hostname.replace(/^www\./, '');
  } catch (hata) {
    return null;
  }
}

function kapaliListeyiGoster() {
  kapaliSiteListesi.innerHTML = '';
  if (kapaliSiteler.length === 0) {
    kapaliSiteListesi.innerHTML = '<li class="bos-liste" style="background:none">Kapalı site yok.</li>';
    return;
  }
  kapaliSiteler.forEach(site => {
    const satir = document.createElement('li');
    const ad = document.createElement('span');
    ad.textContent = site;
    const sil = document.createElement('button');
    sil.textContent = '✕';
    sil.title = 'Bu sitede yeniden aç';
    sil.addEventListener('click', () => kapaliSitelerKaydet(kapaliSiteler.filter(s => s !== site)));
    satir.append(ad, sil);
    kapaliSiteListesi.appendChild(satir);
  });
}

function kapaliSitelerKaydet(yeniListe) {
  kapaliSiteler = yeniListe;
  chrome.storage.sync.set({ kapaliSiteler: yeniListe }, () => {
    siteEtkin.checked = !kapaliSiteler.includes(aktifSite);
    kapaliListeyiGoster();
    hizGonder({ tip: 'hizSor' });
  });
}

siteEtkin.addEventListener('change', () => {
  if (!aktifSite) return;
  const liste = kapaliSiteler.filter(s => s !== aktifSite);
  if (!siteEtkin.checked) liste.push(aktifSite);
  kapaliSitelerKaydet(liste);
});

chrome.tabs.query({ active: true, currentWindow: true }, (sekmeler) => {
  const sekme = sekmeler[0];
  if (sekme) {
    aktifSekmeId = sekme.id;
    aktifSite = siteAnahtariBul(sekme.url);
  }

  chrome.storage.sync.get({ kapaliSiteler: [] }, (ayarlar) => {
    kapaliSiteler = ayarlar.kapaliSiteler;
    if (aktifSite) {
      siteSatiri.hidden = false;
      document.getElementById('siteAdi').textContent = aktifSite;
      siteEtkin.checked = !kapaliSiteler.includes(aktifSite);
    }
    kapaliListeyiGoster();
    hizGonder({ tip: 'hizSor' });
  });
});
