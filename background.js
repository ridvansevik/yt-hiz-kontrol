importScripts('ortak.js'); // BOS_ZAMAN_ISTATISTIGI, ayAnahtari

// Eklenti simgesinin üzerinde o sekmedeki video hızını gösterir.
// 1x'te rozet gizlenir; 0.75 gibi değerler yer kazanmak için ".75" yazılır.
function rozetGuncelle(tabId, hiz) {
  const metin = hiz === 1 ? '' : String(hiz).replace(/^0\./, '.');
  chrome.action.setBadgeText({ tabId, text: metin });
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#3ea6ff' });
  if (chrome.action.setBadgeTextColor) {
    chrome.action.setBadgeTextColor({ tabId, color: '#0f0f0f' });
  }
}

// --- SEKMEDEKİ MEDYALI ÇERÇEVELER ---
// Gömülü oynatıcılarda video ayrı bir çerçevededir; odak ana sayfadayken basılan kısayolu
// oraya iletebilmek için her sekmede hangi belgelerde (çerçevelerde) medya olduğunu ve en son
// hangisinin oynadığını tutuyoruz. Service worker kapanıp açılabildiği için bilgi bellekte değil,
// tarayıcı kapanınca silinen chrome.storage.session'da duruyor. Yalnızca sekme numarası ve
// Chrome'un belgelere verdiği kimlikler tutulur; adres ya da içerik tutulmaz.
//
// Belge kimliği (documentId) kullanmamızın nedeni: sekme başka sayfaya geçince eski çerçevenin
// numarası yeni sayfaya ait olabilir. Kimlik ise yalnızca o belgeye aittir; kayıtlar kullanılmadan
// önce yoklanır, artık var olmayan ya da medyası kalmayan belgeler listeden düşer.
const ANAHTAR = 'medyaCerceveleri';
let kuyruk = Promise.resolve();

// Eşzamanlı güncellemeler birbirini ezmesin diye sırayla çalıştırılır
function kayitlariGuncelle(degistir) {
  kuyruk = kuyruk.then(async () => {
    const veri = (await chrome.storage.session.get({ [ANAHTAR]: {} }))[ANAHTAR];
    if (degistir(veri) !== false) await chrome.storage.session.set({ [ANAHTAR]: veri });
    return veri;
  }).catch(() => ({}));
  return kuyruk;
}

// Sekmede hâlâ medyası olan belgeler; ölü kayıtları da temizler
async function canliBelgeler(tabId) {
  const veri = (await chrome.storage.session.get({ [ANAHTAR]: {} }))[ANAHTAR];
  const kayit = veri[tabId];
  if (!kayit) return { canlilar: [], sonOynayan: null };

  const yanitlar = await Promise.all(kayit.belgeler.map(documentId =>
    chrome.tabs.sendMessage(tabId, { tip: 'medyaHalaVarMi' }, { documentId })
      .then(cevap => cevap === true)
      .catch(() => false)));
  const canlilar = kayit.belgeler.filter((_, i) => yanitlar[i]);

  if (canlilar.length !== kayit.belgeler.length) {
    kayitlariGuncelle(v => {
      const k = v[tabId];
      if (!k) return false;
      k.belgeler = k.belgeler.filter(id => canlilar.includes(id));
      if (!canlilar.includes(k.sonOynayan)) k.sonOynayan = null;
      if (k.belgeler.length === 0) delete v[tabId];
    });
  }
  return { canlilar, sonOynayan: canlilar.includes(kayit.sonOynayan) ? kayit.sonOynayan : null };
}

chrome.runtime.onMessage.addListener((mesaj, gonderen, cevapla) => {
  const tab = gonderen.tab;
  if (!tab) return;
  const tabId = tab.id;
  const belge = gonderen.documentId;

  if (mesaj.tip === 'rozet') {
    rozetGuncelle(tabId, Number(mesaj.hiz));
    return;
  }

  if (mesaj.tip === 'zamanEkle') {
    zamanEkle(Number(mesaj.saniye));
    return;
  }

  if (mesaj.tip === 'medyaVar') {
    if (!belge) return;
    let ilkMedya = false;
    kayitlariGuncelle(veri => {
      const kayit = veri[tabId] || { belgeler: [], sonOynayan: null };
      const yeni = !kayit.belgeler.includes(belge);
      if (!yeni && !mesaj.oynuyor) return false;
      ilkMedya = kayit.belgeler.length === 0;
      if (yeni) kayit.belgeler.push(belge);
      if (mesaj.oynuyor) kayit.sonOynayan = belge;
      veri[tabId] = kayit;
    }).then(() => {
      // Sekmenin diğer çerçeveleri artık kısayolları iletebileceklerini bilsin
      if (ilkMedya) chrome.tabs.sendMessage(tabId, { tip: 'sekmeMedyasi', var: true }).catch(() => {});
    });
    return;
  }

  if (mesaj.tip === 'sekmeMedyasiSor') {
    canliBelgeler(tabId).then(({ canlilar }) =>
      cevapla({ var: canlilar.some(id => id !== belge) }));
    return true;
  }

  if (mesaj.tip === 'kisayolIlet') {
    if (mesaj.komut === 'uyku') {
      // Uyku modu sekmenin tüm çerçevelerinde aynı olsun
      chrome.tabs.sendMessage(tabId, { tip: 'uykuDurumu', aktif: !!mesaj.aktif }).catch(() => {});
      return;
    }
    canliBelgeler(tabId).then(({ canlilar, sonOynayan }) => {
      const hedefler = canlilar.filter(id => id !== belge);
      if (hedefler.length === 0) {
        // Medyalı çerçeve kalmamış: çerçeveler artık tuşları yutmasın
        chrome.tabs.sendMessage(tabId, { tip: 'sekmeMedyasi', var: false }).catch(() => {});
        return;
      }
      // En son oynayan belge varsa yalnızca ona, yoksa medyalı tüm belgelere
      const secilen = hedefler.includes(sonOynayan) ? [sonOynayan] : hedefler;
      secilen.forEach(documentId =>
        chrome.tabs.sendMessage(tabId, { tip: 'kisayol', komut: mesaj.komut }, { documentId }).catch(() => {}));
    });
  }
});

// --- KAZANILAN ZAMAN ---
// İçerik betikleri biriktirdikleri süreyi buraya yollar; toplamlar sırayla yazılır.
let zamanKuyrugu = Promise.resolve();
function zamanEkle(saniye) {
  if (!(saniye > 0 && saniye < 3600)) return;
  zamanKuyrugu = zamanKuyrugu.then(async () => {
    const ist = (await chrome.storage.local.get({ zamanIstatistigi: BOS_ZAMAN_ISTATISTIGI })).zamanIstatistigi;
    const ay = ayAnahtari();
    ist.toplamSn = (ist.toplamSn || 0) + saniye;
    ist.aylar = ist.aylar || {};
    ist.aylar[ay] = (ist.aylar[ay] || 0) + saniye;
    // Son 12 ayı tut
    Object.keys(ist.aylar).sort().slice(0, -12).forEach(eski => delete ist.aylar[eski]);
    await chrome.storage.local.set({ zamanIstatistigi: ist });
  }).catch(() => {});
}

// Sekme kapanınca kaydı sil
chrome.tabs.onRemoved.addListener((tabId) => {
  kayitlariGuncelle(veri => {
    if (!veri[tabId]) return false;
    delete veri[tabId];
  });
});

// İlk kurulumda karşılama sayfasını aç (güncellemelerde açılmaz)
chrome.runtime.onInstalled.addListener((ayrinti) => {
  if (ayrinti.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('hosgeldin.html') });
  }
});
