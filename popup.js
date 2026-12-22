// Popup: sekmedeki videonun hız paneli ve site anahtarı.
// Kısayollar, listeler ve yedekleme ayarlar sayfasında (ayarlar.html).
// VARSAYILAN_AYARLAR ortak.js'ten gelir.

const HAZIR_HIZLAR = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];

sayfayiCevir();

const hizPaneli = document.getElementById('hizPaneli');
const hizGostergesi = document.getElementById('hizGostergesi');
const hizKaydirici = document.getElementById('hizKaydirici');
const hazirHizlarKutusu = document.getElementById('hazirHizlar');
const panelMesaji = document.getElementById('panelMesaji');
const siteSatiri = document.getElementById('siteSatiri');
const siteEtkin = document.getElementById('siteEtkin');

let aktifSekmeId = null;
let aktifSite = null;        // Sekmedeki sitenin adı ("www." olmadan), web sayfası değilse null
let ayarlar = { ...VARSAYILAN_AYARLAR };
let siteHizlari = {};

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

function siteKapali() {
  return !!aktifSite && ayarlar.kapaliSiteler.includes(aktifSite);
}

// ================= HIZ PANELİ =================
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

  if (siteKapali()) {
    hizPaneli.classList.add('devre-disi');
    hizGostergesi.textContent = '–';
    panelMesaji.textContent = t('siteKapaliMesaji');
    return;
  }
  if (!cevap || typeof cevap.hiz !== 'number') {
    hizPaneli.classList.add('devre-disi');
    hizGostergesi.textContent = '–';
    panelMesaji.textContent = t('medyaYok');
    return;
  }

  const hiz = cevap.hiz;
  hizPaneli.classList.remove('devre-disi');
  hizGostergesi.textContent = `${hiz.toFixed(2)}x`;
  hizKaydirici.value = Math.min(Math.max(hiz, 0.25), 4);
  hazirHizlarKutusu.querySelectorAll('button').forEach(dugme => {
    dugme.classList.toggle('secili', Math.abs(parseFloat(dugme.dataset.hiz) - hiz) < 0.001);
  });
  const tus = ayarlar.tusAcKapa;
  panelMesaji.textContent = cevap.aktif ? '' : `${t('uykuModuMesaji')}${tus ? ` (${tus})` : ''}`;

  if (typeof cevap.ses === 'number') sesGoster(cevap.ses);
  if (cevap.hata === 'etkilesim') {
    panelMesaji.textContent = t('sesEtkilesim');
  } else if (cevap.hata === 'koruma') {
    panelMesaji.textContent = t('sesKoruma');
  } else if (cevap.hata === 'kaynak') {
    panelMesaji.textContent = t('sesKaynak');
  }
}

// ================= KALAN SÜRE VE KANAL HIZI =================
const kanalSabit = document.getElementById('kanalSabit');

// Rozet mesajı gibi bu bilgileri taşımayan cevaplarda satırlar olduğu gibi kalır
function ekBilgileriGoster(cevap) {
  const yok = !cevap || cevap.kapali || siteKapali();
  if (!yok && cevap.kalan === undefined) return;

  const kalanSatiri = document.getElementById('kalanSatiri');
  kalanSatiri.hidden = yok || cevap.kalan === null || cevap.kalan < 1;
  if (!kalanSatiri.hidden) {
    const sure = cevap.kalan / cevap.hiz;
    const kazanc = cevap.kalan - sure;
    kalanSatiri.textContent = kazanc >= 60
      ? t('kalanKazanc', sureyiBicimle(sure), sureyiBicimle(kazanc))
      : t('kalan', sureyiBicimle(sure));
  }

  const kanal = yok ? null : cevap.kanal;
  document.getElementById('kanalSatiri').hidden = !kanal;
  if (kanal) {
    const metin = document.getElementById('kanalMetni');
    metin.textContent = t('kanalEtiket', kanal.ad);
    metin.title = kanal.ad;
    kanalSabit.checked = kanal.sabit;
  }
}

kanalSabit.addEventListener('change', () => hizGonder({ tip: 'kanalSabitle', acik: kanalSabit.checked }));

// Video ilerledikçe kalan süre güncellensin. Yalnızca ek satırlar yenilenir; kaydırıcılar ve
// uyarı metni kullanıcı onlarla uğraşırken değişmesin.
setInterval(async () => ekBilgileriGoster(await sekmeyeGonder({ tip: 'hizSor' })), 1000);

// ================= SES YÜKSELTME =================
const sesKaydirici = document.getElementById('sesKaydirici');
const sesDegeri = document.getElementById('sesDegeri');

function sesGoster(oran) {
  const yuzde = Math.round(oran * 100);
  sesKaydirici.value = yuzde;
  sesDegeri.textContent = t('yuzde', yuzde);
  sesDegeri.classList.toggle('yuksek', yuzde > 100);
}

// Kaydırırken değer anında yazılsın; ses bırakınca uygulansın (her adımda zincir kurmasın)
sesKaydirici.addEventListener('input', () => {
  sesDegeri.textContent = t('yuzde', sesKaydirici.value);
  sesDegeri.classList.toggle('yuksek', sesKaydirici.value > 100);
});
sesKaydirici.addEventListener('change', () => {
  hizGonder({ tip: 'sesKoy', oran: sesKaydirici.value / 100 });
});

async function hizGonder(mesaj) {
  const cevap = await sekmeyeGonder(mesaj);
  paneliGoster(cevap);
  ekBilgileriGoster(cevap);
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

// ================= SİTE ANAHTARI VE KAYITLI HIZ =================
function siteSatirlariniGoster() {
  if (aktifSite) {
    siteSatiri.hidden = false;
    document.getElementById('siteAdi').textContent = aktifSite;
    siteEtkin.checked = !siteKapali();
  }

  // "Bu siteye kayıtlı hız: 1.75x · Unut"
  const kayitli = aktifSite ? siteHizlari[aktifSite] : undefined;
  const satir = document.getElementById('siteHizSatiri');
  satir.hidden = !(ayarlar.siteBazliHiz && typeof kayitli === 'number');
  if (!satir.hidden) {
    document.getElementById('siteHizMetni').textContent = t('siteKayitliHiz', kayitli);
  }
}

siteEtkin.addEventListener('change', () => {
  if (!aktifSite) return;
  const liste = ayarlar.kapaliSiteler.filter(s => s !== aktifSite);
  if (!siteEtkin.checked) liste.push(aktifSite);
  ayarlar.kapaliSiteler = liste;
  chrome.storage.sync.set({ kapaliSiteler: liste }, () => hizGonder({ tip: 'hizSor' }));
});

document.getElementById('siteHizUnut').addEventListener('click', () => {
  if (!aktifSite) return;
  chrome.storage.local.get({ siteHizlari: {} }, (yerel) => {
    delete yerel.siteHizlari[aktifSite];
    chrome.storage.local.set({ siteHizlari: yerel.siteHizlari });
  });
});

// Ayarlar başka yerden (ayarlar sayfası, içerik betiğinin gecikmeli kaydı) değişirse tazele
chrome.storage.onChanged.addListener((degisiklikler, alan) => {
  if (alan === 'local' && degisiklikler.siteHizlari) {
    siteHizlari = degisiklikler.siteHizlari.newValue || {};
  }
  if (alan === 'sync') {
    for (const anahtar in degisiklikler) ayarlar[anahtar] = degisiklikler[anahtar].newValue;
  }
  siteSatirlariniGoster();
});

// ================= KAZANILAN ZAMAN VE DESTEK NOTU =================
let zamanIstatistigi = { ...BOS_ZAMAN_ISTATISTIGI };

// Mağazadan kurulan eklentinin manifest'inde update_url olur; elle (paketlenmemiş)
// yüklenende olmaz. Puan bağlantısı yalnızca mağaza kurulumunda anlamlı.
const MAGAZADAN_KURULDU = !!chrome.runtime.getManifest().update_url;
const MAGAZA_PUAN_ADRESI = `https://chromewebstore.google.com/detail/${chrome.runtime.id}/reviews`;

function zamaniGoster() {
  const buAy = (zamanIstatistigi.aylar || {})[ayAnahtari()] || 0;
  const satir = document.getElementById('zamanSatiri');
  if (buAy >= 60) {
    kalinMetinYaz(satir, 'zamanBuAy', sureyiBicimle(buAy));
    satir.title = t('zamanToplamIpucu', sureyiBicimle(zamanIstatistigi.toplamSn));
  } else {
    satir.textContent = t('zamanBos');
    satir.title = '';
  }

  // Destek notu: bağlantı tanımlıysa, eşik aşıldıysa ve daha önce kapatılmadıysa bir kez
  const not = document.getElementById('destekNotu');
  const goster = !!DESTEK_BAGLANTISI && !zamanIstatistigi.destekNotuKapandi &&
    zamanIstatistigi.toplamSn >= DESTEK_NOTU_ESIGI_SN;
  not.hidden = !goster;
  if (goster) {
    kalinMetinYaz(document.getElementById('destekNotuBaslik'), 'destekNotuBaslik', sureyiBicimle(zamanIstatistigi.toplamSn));
    document.getElementById('puanVerBtn').hidden = !MAGAZADAN_KURULDU;
    document.getElementById('destekNotuMetni').textContent =
      t(MAGAZADAN_KURULDU ? 'destekNotuKahvePuan' : 'destekNotuKahve');
  }
}

// Not bir kez kapatılınca (ya da bir düğmesine basılınca) bir daha gösterilmez
function destekNotunuKapat() {
  chrome.storage.local.get({ zamanIstatistigi: BOS_ZAMAN_ISTATISTIGI }, (yerel) => {
    chrome.storage.local.set({ zamanIstatistigi: { ...yerel.zamanIstatistigi, destekNotuKapandi: true } });
  });
  document.getElementById('destekNotu').hidden = true;
}

document.getElementById('destekOlBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: DESTEK_BAGLANTISI });
  destekNotunuKapat();
});
document.getElementById('puanVerBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: MAGAZA_PUAN_ADRESI });
  destekNotunuKapat();
});
document.getElementById('notuKapatBtn').addEventListener('click', destekNotunuKapat);

chrome.storage.onChanged.addListener((degisiklikler, alan) => {
  if (alan === 'local' && degisiklikler.zamanIstatistigi) {
    zamanIstatistigi = degisiklikler.zamanIstatistigi.newValue || { ...BOS_ZAMAN_ISTATISTIGI };
    zamaniGoster();
  }
});

document.getElementById('ayarlarBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// ================= AÇILIŞ =================
chrome.tabs.query({ active: true, currentWindow: true }, (sekmeler) => {
  const sekme = sekmeler[0];
  if (sekme) {
    aktifSekmeId = sekme.id;
    aktifSite = siteAnahtariBul(sekme.url);
  }

  chrome.storage.sync.get(VARSAYILAN_AYARLAR, (yuklenen) => {
    chrome.storage.local.get({ siteHizlari: {}, zamanIstatistigi: BOS_ZAMAN_ISTATISTIGI }, (yerel) => {
      ayarlar = yuklenen;
      siteHizlari = yerel.siteHizlari;
      zamanIstatistigi = yerel.zamanIstatistigi;
      zamaniGoster();
      siteSatirlariniGoster();
      hizGonder({ tip: 'hizSor' });
    });
  });
});
