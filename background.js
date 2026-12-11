// Eklenti simgesinin üzerinde o sekmedeki video hızını gösterir.
// 1x'te rozet gizlenir; 0.75 gibi değerler yer kazanmak için ".75" yazılır.
chrome.runtime.onMessage.addListener((mesaj, gonderen) => {
  if (mesaj.tip !== 'rozet' || !gonderen.tab) return;

  const tabId = gonderen.tab.id;
  const hiz = Number(mesaj.hiz);
  const metin = hiz === 1 ? '' : String(hiz).replace(/^0\./, '.');

  chrome.action.setBadgeText({ tabId, text: metin });
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#3ea6ff' });
  if (chrome.action.setBadgeTextColor) {
    chrome.action.setBadgeTextColor({ tabId, color: '#0f0f0f' });
  }
});
