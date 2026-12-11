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
// oraya iletebilmek için her sekmede hangi çerçevelerde medya olduğunu ve en son hangisinin
// oynadığını tutuyoruz. Service worker kapanıp açılabildiği için bilgi bellekte değil,
// tarayıcı kapanınca silinen chrome.storage.session'da duruyor. Yalnızca sekme ve çerçeve
// numaraları tutulur; adres ya da içerik tutulmaz.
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

async function sekmeKaydi(tabId) {
  const veri = (await chrome.storage.session.get({ [ANAHTAR]: {} }))[ANAHTAR];
  return veri[tabId] || null;
}

function cerceveyeGonder(tabId, frameId, mesaj) {
  chrome.tabs.sendMessage(tabId, mesaj, { frameId }).catch(() => {});
}

chrome.runtime.onMessage.addListener((mesaj, gonderen, cevapla) => {
  const tab = gonderen.tab;
  if (!tab) return;
  const tabId = tab.id;

  if (mesaj.tip === 'rozet') {
    rozetGuncelle(tabId, Number(mesaj.hiz));
    return;
  }

  if (mesaj.tip === 'medyaVar') {
    let ilkMedya = false;
    kayitlariGuncelle(veri => {
      const kayit = veri[tabId] || { cerceveler: [], sonOynayan: null };
      const yeniCerceve = !kayit.cerceveler.includes(gonderen.frameId);
      if (!yeniCerceve && !mesaj.oynuyor) return false;
      ilkMedya = kayit.cerceveler.length === 0;
      if (yeniCerceve) kayit.cerceveler.push(gonderen.frameId);
      if (mesaj.oynuyor) kayit.sonOynayan = gonderen.frameId;
      veri[tabId] = kayit;
    }).then(() => {
      // Sekmenin diğer çerçeveleri artık kısayolları iletebileceklerini bilsin
      if (ilkMedya) chrome.tabs.sendMessage(tabId, { tip: 'sekmeMedyasi' }).catch(() => {});
    });
    return;
  }

  if (mesaj.tip === 'sekmeMedyasiSor') {
    sekmeKaydi(tabId).then(kayit => cevapla({ var: !!(kayit && kayit.cerceveler.length) }));
    return true;
  }

  if (mesaj.tip === 'kisayolIlet') {
    if (mesaj.komut === 'uyku') {
      // Uyku modu sekmenin tüm çerçevelerinde aynı olsun
      chrome.tabs.sendMessage(tabId, { tip: 'uykuDurumu', aktif: !!mesaj.aktif }).catch(() => {});
      return;
    }
    sekmeKaydi(tabId).then(kayit => {
      if (!kayit) return;
      const hedefler = kayit.cerceveler.filter(id => id !== gonderen.frameId);
      // En son oynayan çerçeve varsa yalnızca ona, yoksa medyalı tüm çerçevelere
      const secilen = hedefler.includes(kayit.sonOynayan) ? [kayit.sonOynayan] : hedefler;
      secilen.forEach(frameId => cerceveyeGonder(tabId, frameId, { tip: 'kisayol', komut: mesaj.komut }));
    });
  }
});

// Sekme başka bir sayfaya geçince ya da kapanınca kaydı sil
chrome.tabs.onUpdated.addListener((tabId, degisiklik) => {
  if (degisiklik.status === 'loading' && degisiklik.url) {
    kayitlariGuncelle(veri => {
      if (!veri[tabId]) return false;
      delete veri[tabId];
    });
  }
});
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
