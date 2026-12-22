// Ayarlar sayfası. Her değişiklik anında chrome.storage'a yazılır.
// VARSAYILAN_AYARLAR, SAYI_SINIRLARI ve alanAdiGecerli ortak.js'ten gelir.

// Kısayol kutusunun kimliği -> ayar adı ve hata mesajında görünecek adı
sayfayiCevir();

const KISAYOL_KUTULARI = {
  btnArttir: { ayar: 'tusArttir', ad: t('hizlandir') },
  btnAzalt: { ayar: 'tusAzalt', ad: t('yavaslat') },
  btnSifirla: { ayar: 'tusSifirla', ad: t('kisayolSifirla') },
  btnTercih: { ayar: 'tusTercih', ad: t('kisayolTercihKisa') },
  btnIleri: { ayar: 'tusIleri', ad: t('kisayolIleri') },
  btnGeri: { ayar: 'tusGeri', ad: t('kisayolGeri') },
  btnPip: { ayar: 'tusPip', ad: t('kisayolPipKisa') },
  btnDongu: { ayar: 'tusDongu', ad: t('kisayolDonguKisa') },
  btnAcKapa: { ayar: 'tusAcKapa', ad: t('kisayolAcKapaKisa') }
};

// Sayı kutusunun kimliği -> ayar adı
const SAYI_KUTULARI = {
  ayarAdim: 'hizAdimi',
  ayarTercihHiz: 'tercihHiz',
  ayarSarma: 'sarmaSuresi'
};

const ISARET_KUTULARI = {
  otomatikHiz: 'otomatikHizAktif',
  siteBazliHiz: 'siteBazliHiz'
};

let ayarlar = { ...VARSAYILAN_AYARLAR };
let siteHizlari = {};
let kanalHizlari = {};

// ================= BİLDİRİM =================
let bildirimZamanlayici = null;
function bildir(metin, hata = false) {
  const kutu = document.getElementById('bildirim');
  kutu.textContent = metin;
  kutu.classList.toggle('hata', hata);
  kutu.classList.add('gorunur');
  clearTimeout(bildirimZamanlayici);
  bildirimZamanlayici = setTimeout(() => kutu.classList.remove('gorunur'), hata ? 3500 : 1500);
}

function kaydet(degisiklik) {
  Object.assign(ayarlar, degisiklik);
  chrome.storage.sync.set(degisiklik, () => {
    if (chrome.runtime.lastError) bildir(t('kaydedilemedi', chrome.runtime.lastError.message), true);
    else bildir(t('kaydedildi'));
  });
}

// ================= KISAYOLLAR =================
function kisayolUret(e) {
  const tuslar = [];
  if (e.ctrlKey) tuslar.push('Ctrl');
  if (e.altKey) tuslar.push('Alt');
  if (e.shiftKey) tuslar.push('Shift');
  if (e.metaKey) tuslar.push('Meta');

  let anaTus = e.key;
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(anaTus)) return null; // Henüz sadece değiştirici tuş
  if (anaTus === ' ') anaTus = 'Space';
  else if (anaTus.length === 1) anaTus = anaTus.toUpperCase();

  tuslar.push(anaTus);
  return tuslar.join('+');
}

Object.entries(KISAYOL_KUTULARI).forEach(([id, bilgi]) => {
  const kutu = document.getElementById(id);

  kutu.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') return; // Klavyeyle kutular arasında gezinebilsin
    e.preventDefault();
    kutu.classList.remove('hatali');

    if (e.key === 'Backspace' || e.key === 'Delete') {
      kutu.value = '';
      kaydet({ [bilgi.ayar]: '' });
      return;
    }

    const kombinasyon = kisayolUret(e);
    if (!kombinasyon) return;

    // Aynı tuş başka bir işe atanmışsa kabul etme
    const cakisan = Object.entries(KISAYOL_KUTULARI)
      .find(([digerId, diger]) => digerId !== id && ayarlar[diger.ayar] === kombinasyon);
    if (cakisan) {
      kutu.classList.add('hatali');
      bildir(t('kisayolCakisma', kombinasyon, cakisan[1].ad), true);
      return;
    }

    kutu.value = kombinasyon;
    kaydet({ [bilgi.ayar]: kombinasyon });
  });

  // Kutudan çıkınca kırmızı çerçeveyi ve kaydedilmiş değeri geri getir
  kutu.addEventListener('blur', () => {
    kutu.classList.remove('hatali');
    kutu.value = ayarlar[bilgi.ayar];
  });
});

// ================= SAYILAR VE İŞARET KUTULARI =================
Object.entries(SAYI_KUTULARI).forEach(([id, ayar]) => {
  const kutu = document.getElementById(id);
  kutu.addEventListener('change', () => {
    const sinir = SAYI_SINIRLARI[ayar];
    let deger = parseFloat(kutu.value);
    if (!Number.isFinite(deger) || deger <= 0) deger = VARSAYILAN_AYARLAR[ayar];
    deger = Math.min(Math.max(deger, sinir.enAz), sinir.enCok);
    kutu.value = deger;
    kaydet({ [ayar]: deger });
  });
});

Object.entries(ISARET_KUTULARI).forEach(([id, ayar]) => {
  document.getElementById(id).addEventListener('change', (e) => kaydet({ [ayar]: e.target.checked }));
});

document.getElementById('varsayilanBtn').addEventListener('click', () => {
  if (!confirm(t('varsayilanOnay'))) return;
  const sifir = {};
  for (const [anahtar, deger] of Object.entries(VARSAYILAN_AYARLAR)) {
    if (anahtar === 'kapaliSiteler' || anahtar === 'sonKullanilanHiz') continue;
    sifir[anahtar] = deger;
  }
  kaydet(sifir);
  formuDoldur();
});

function formuDoldur() {
  for (const [id, bilgi] of Object.entries(KISAYOL_KUTULARI)) {
    const kutu = document.getElementById(id);
    kutu.value = ayarlar[bilgi.ayar];
    kutu.placeholder = t('kisayolPlaceholder');
  }
  for (const [id, ayar] of Object.entries(SAYI_KUTULARI)) document.getElementById(id).value = ayarlar[ayar];
  for (const [id, ayar] of Object.entries(ISARET_KUTULARI)) document.getElementById(id).checked = ayarlar[ayar];
}

// ================= LİSTELER =================
function listeCiz(liste, ogeler, bosMetin, satirOlustur) {
  liste.innerHTML = '';
  if (ogeler.length === 0) {
    const li = document.createElement('li');
    li.className = 'bos';
    li.textContent = bosMetin;
    liste.appendChild(li);
    return;
  }
  ogeler.forEach(oge => liste.appendChild(satirOlustur(oge)));
}

function siteSatiri(site, ekMetin, silBasligi, sil) {
  const li = document.createElement('li');
  const ad = document.createElement('span');
  ad.textContent = site;
  li.appendChild(ad);
  if (ekMetin) {
    const ek = document.createElement('span');
    ek.className = 'liste-hiz';
    ek.textContent = ekMetin;
    li.appendChild(ek);
  }
  const dugme = document.createElement('button');
  dugme.textContent = '✕';
  dugme.title = silBasligi;
  dugme.setAttribute('aria-label', `${silBasligi}: ${site}`);
  dugme.addEventListener('click', sil);
  li.appendChild(dugme);
  return li;
}

function siteHizlariniCiz() {
  listeCiz(document.getElementById('siteHizListesi'), Object.keys(siteHizlari).sort(),
    t('siteHizYok'),
    site => siteSatiri(site, `${siteHizlari[site]}x`, t('siteHizUnutKisa'), () => {
      const yeni = { ...siteHizlari };
      delete yeni[site];
      chrome.storage.local.set({ siteHizlari: yeni }, () => bildir(t('siteUnutuldu', site)));
    }));
}

function kanalHizlariniCiz() {
  listeCiz(document.getElementById('kanalHizListesi'),
    Object.keys(kanalHizlari).sort((a, b) => kanalHizlari[a].ad.localeCompare(kanalHizlari[b].ad)),
    t('kanalHizYok'),
    anahtar => siteSatiri(kanalHizlari[anahtar].ad, `${kanalHizlari[anahtar].hiz}x`, t('kanalHizUnut'), () => {
      const { ad } = kanalHizlari[anahtar];
      const yeni = { ...kanalHizlari };
      delete yeni[anahtar];
      chrome.storage.local.set({ kanalHizlari: yeni }, () => bildir(t('siteUnutuldu', ad)));
    }));
}

function kapaliSiteleriCiz() {
  listeCiz(document.getElementById('kapaliSiteListesi'), [...ayarlar.kapaliSiteler].sort(),
    t('kapaliYok'),
    site => siteSatiri(site, '', t('yenidenAc'),
      () => kaydet({ kapaliSiteler: ayarlar.kapaliSiteler.filter(s => s !== site) })));
}

document.getElementById('siteHizTemizleBtn').addEventListener('click', () => {
  const sayi = Object.keys(siteHizlari).length;
  if (sayi === 0) return;
  if (!confirm(t('tumunuUnutOnay', sayi))) return;
  chrome.storage.local.set({ siteHizlari: {} }, () => bildir(t('tumuUnutuldu')));
});

// "https://www.ornek.com/video?x=1" ya da "www.ornek.com" -> "ornek.com"
function girdidenSiteBul(metin) {
  metin = metin.trim().toLowerCase();
  if (!metin) return null;
  try {
    const adres = new URL(metin.includes('://') ? metin : `https://${metin}`);
    const site = adres.hostname.replace(/^www\./, '');
    return alanAdiGecerli(site) && site.includes('.') ? site : null;
  } catch (hata) {
    return null;
  }
}

function kapaliSiteEkle() {
  const girdi = document.getElementById('kapaliSiteGirdisi');
  const site = girdidenSiteBul(girdi.value);
  if (!site) {
    bildir(t('gecersizSite'), true);
    return;
  }
  if (ayarlar.kapaliSiteler.includes(site)) {
    bildir(t('zatenListede', site));
  } else {
    kaydet({ kapaliSiteler: [...ayarlar.kapaliSiteler, site] });
  }
  girdi.value = '';
}
document.getElementById('kapaliSiteEkleBtn').addEventListener('click', kapaliSiteEkle);
document.getElementById('kapaliSiteGirdisi').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') kapaliSiteEkle();
});

// ================= KAZANILAN ZAMAN =================
let zamanIstatistigi = { ...BOS_ZAMAN_ISTATISTIGI };

function zamaniCiz() {
  const aylar = zamanIstatistigi.aylar || {};
  document.getElementById('zamanBuAy').textContent = sureyiBicimle(aylar[ayAnahtari()] || 0);
  document.getElementById('zamanToplam').textContent = sureyiBicimle(zamanIstatistigi.toplamSn);

  // Son 6 ay, en yeni üstte; çubuk uzunluğu en yüksek aya göre
  const kutu = document.getElementById('zamanAylar');
  kutu.innerHTML = '';
  const ayBicimi = new Intl.DateTimeFormat(t('dilKodu'), { month: 'short', year: 'numeric' });
  const anahtarlar = Object.keys(aylar).sort().reverse().slice(0, 6);
  const enCok = Math.max(1, ...anahtarlar.map(a => aylar[a]));
  anahtarlar.forEach(anahtar => {
    const [yil, ay] = anahtar.split('-');
    const satir = document.createElement('div');
    satir.className = 'ay-satiri';
    const ad = document.createElement('span');
    ad.textContent = ayBicimi.format(new Date(Number(yil), Number(ay) - 1, 1));
    const cubuk = document.createElement('div');
    cubuk.className = 'ay-cubugu';
    const dolu = document.createElement('div');
    dolu.style.width = `${Math.max(2, (aylar[anahtar] / enCok) * 100)}%`;
    cubuk.appendChild(dolu);
    const sure = document.createElement('span');
    sure.textContent = sureyiBicimle(aylar[anahtar]);
    satir.append(ad, cubuk, sure);
    kutu.appendChild(satir);
  });
}

document.getElementById('zamanSifirlaBtn').addEventListener('click', () => {
  if (!confirm(t('sayacSifirlaOnay'))) return;
  // Destek notunun kapatılmış olduğu bilgisi korunur
  chrome.storage.local.set({
    zamanIstatistigi: { ...BOS_ZAMAN_ISTATISTIGI, destekNotuKapandi: !!zamanIstatistigi.destekNotuKapandi }
  }, () => bildir(t('sayacSifirlandi')));
});

// ================= DESTEK =================
// Bağlantı ortak.js'te tanımlanınca görünür; puan düğmesi yalnızca mağazadan kurulumda
if (DESTEK_BAGLANTISI) {
  document.getElementById('destekBolumu').hidden = false;
  document.getElementById('destekOlBtn').addEventListener('click', () => window.open(DESTEK_BAGLANTISI, '_blank'));
  if (chrome.runtime.getManifest().update_url) {
    const puan = document.getElementById('puanVerBtn');
    puan.hidden = false;
    puan.addEventListener('click', () =>
      window.open(`https://chromewebstore.google.com/detail/${chrome.runtime.id}/reviews`, '_blank'));
  }
}

// ================= DIŞ DEĞİŞİKLİKLER =================
// Popup'tan site kapatılırsa, içerik betiği hız kaydederse ya da yedek geri yüklenirse tazele
chrome.storage.onChanged.addListener((degisiklikler, alan) => {
  if (alan === 'local' && degisiklikler.siteHizlari) {
    siteHizlari = degisiklikler.siteHizlari.newValue || {};
    siteHizlariniCiz();
  }
  if (alan === 'local' && degisiklikler.kanalHizlari) {
    kanalHizlari = degisiklikler.kanalHizlari.newValue || {};
    kanalHizlariniCiz();
  }
  if (alan === 'local' && degisiklikler.zamanIstatistigi) {
    zamanIstatistigi = degisiklikler.zamanIstatistigi.newValue || { ...BOS_ZAMAN_ISTATISTIGI };
    zamaniCiz();
  }
  if (alan === 'sync') {
    for (const anahtar in degisiklikler) ayarlar[anahtar] = degisiklikler[anahtar].newValue;
    kapaliSiteleriCiz();
    // Kullanıcı o an bir kutuya yazmıyorsa formu da güncelle
    if (!document.activeElement || !document.activeElement.matches('input')) formuDoldur();
  }
});

// ================= AÇILIŞ =================
chrome.storage.sync.get(VARSAYILAN_AYARLAR, (yuklenen) => {
  chrome.storage.local.get({ siteHizlari: {}, kanalHizlari: {}, zamanIstatistigi: BOS_ZAMAN_ISTATISTIGI }, (yerel) => {
    ayarlar = yuklenen;
    siteHizlari = yerel.siteHizlari;
    kanalHizlari = yerel.kanalHizlari;
    kanalHizlariniCiz();
    zamanIstatistigi = yerel.zamanIstatistigi;
    zamaniCiz();
    formuDoldur();
    siteHizlariniCiz();
    kapaliSiteleriCiz();
  });
});
