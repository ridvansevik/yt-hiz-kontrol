// Varsayılan ayarlar ve sayı sınırları ortak.js'te (VARSAYILAN_AYARLAR, SAYI_SINIRLARI)
const varsayilanAyarlar = VARSAYILAN_AYARLAR;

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
  ayarAdim: { ayar: 'hizAdimi', varsayilan: VARSAYILAN_AYARLAR.hizAdimi, ...SAYI_SINIRLARI.hizAdimi },
  ayarTercihHiz: { ayar: 'tercihHiz', varsayilan: VARSAYILAN_AYARLAR.tercihHiz, ...SAYI_SINIRLARI.tercihHiz },
  ayarSarma: { ayar: 'sarmaSuresi', varsayilan: VARSAYILAN_AYARLAR.sarmaSuresi, ...SAYI_SINIRLARI.sarmaSuresi }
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

// Uyku modu notunda gösterilecek aç/kapa tuşu
let acKapaTusu = VARSAYILAN_AYARLAR.tusAcKapa;

// Menü açıldığında ayarları yükle
chrome.storage.sync.get(varsayilanAyarlar, (ayarlar) => {
  acKapaTusu = ayarlar.tusAcKapa;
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
  panelMesaji.textContent = cevap.aktif ? '' : `💤 Kısayollar uyku modunda${acKapaTusu ? ` (${acKapaTusu})` : ''}`;
}

async function hizGonder(mesaj) {
  paneliGoster(await sekmeyeGonder(mesaj));
}

// Popup açıkken hız klavyeyle, tekerlekle ya da sitenin kendi menüsünden değişirse
// içerik betiğinin rozet mesajı buraya da gelir; paneli anında güncelliyoruz.
chrome.runtime.onMessage.addListener((mesaj, gonderen) => {
  if (mesaj.tip !== 'rozet' || !gonderen.tab || gonderen.tab.id !== aktifSekmeId) return;
  paneliGoster({ hiz: mesaj.hiz, aktif: mesaj.aktif !== false });
});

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

// ---- Siteye kayıtlı hızlar (chrome.storage.local, "siteHizlari") ----
const siteHizListesi = document.getElementById('siteHizListesi');
let siteHizlari = {};
let siteBazliHizAcik = true;

function siteHizlariniGoster() {
  // Sekmedeki sitenin satırı: "Bu siteye kayıtlı: 1.75x · Unut"
  const kayitli = aktifSite ? siteHizlari[aktifSite] : undefined;
  const satir = document.getElementById('siteHizSatiri');
  satir.hidden = !(siteBazliHizAcik && typeof kayitli === 'number');
  if (!satir.hidden) {
    document.getElementById('siteHizMetni').textContent = `Bu siteye kayıtlı hız: ${kayitli}x`;
  }

  // Tüm kayıtlı siteler, alfabetik
  siteHizListesi.innerHTML = '';
  const siteler = Object.keys(siteHizlari).sort();
  if (siteler.length === 0) {
    siteHizListesi.innerHTML = '<li class="bos-liste" style="background:none">Kayıtlı site hızı yok.</li>';
    return;
  }
  siteler.forEach(site => {
    const li = document.createElement('li');
    const ad = document.createElement('span');
    ad.textContent = site;
    const hiz = document.createElement('span');
    hiz.className = 'liste-hiz';
    hiz.textContent = `${siteHizlari[site]}x`;
    const sil = document.createElement('button');
    sil.textContent = '✕';
    sil.title = 'Bu siteye kayıtlı hızı unut';
    sil.addEventListener('click', () => siteHiziniUnut(site));
    li.append(ad, hiz, sil);
    siteHizListesi.appendChild(li);
  });
}

function siteHiziniUnut(site) {
  chrome.storage.local.get({ siteHizlari: {} }, (yerel) => {
    delete yerel.siteHizlari[site];
    chrome.storage.local.set({ siteHizlari: yerel.siteHizlari });
    // Liste, aşağıdaki storage.onChanged dinleyicisiyle yenilenir
  });
}

document.getElementById('siteHizUnut').addEventListener('click', () => {
  if (aktifSite) siteHiziniUnut(aktifSite);
});

// İçerik betiği hızı (gecikmeli) kaydettiğinde ya da başka yerden silindiğinde listeyi tazele
chrome.storage.onChanged.addListener((degisiklikler, alan) => {
  if (alan === 'local' && degisiklikler.siteHizlari) {
    siteHizlari = degisiklikler.siteHizlari.newValue || {};
    siteHizlariniGoster();
  }
  if (alan === 'sync' && degisiklikler.siteBazliHiz) {
    siteBazliHizAcik = degisiklikler.siteBazliHiz.newValue;
    siteHizlariniGoster();
  }
});

document.getElementById('yedekBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('yedek.html') });
});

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

  chrome.storage.local.get({ siteHizlari: {} }, (yerel) => {
    siteHizlari = yerel.siteHizlari;
    siteHizlariniGoster();
  });

  chrome.storage.sync.get({ kapaliSiteler: [], siteBazliHiz: true }, (ayarlar) => {
    kapaliSiteler = ayarlar.kapaliSiteler;
    siteBazliHizAcik = ayarlar.siteBazliHiz;
    siteHizlariniGoster();
    if (aktifSite) {
      siteSatiri.hidden = false;
      document.getElementById('siteAdi').textContent = aktifSite;
      siteEtkin.checked = !kapaliSiteler.includes(aktifSite);
    }
    kapaliListeyiGoster();
    hizGonder({ tip: 'hizSor' });
  });
});
