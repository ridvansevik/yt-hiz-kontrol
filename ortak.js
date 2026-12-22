// Eklentinin tüm parçalarının (içerik betiği, popup, yedek sayfası) paylaştığı varsayılan ayarlar.
// Bunlar chrome.storage.sync'te tutulur ve cihazlar arasında eşitlenir.
// Site hızları ayrıca chrome.storage.local'de "siteHizlari" altında tutulur (eşitlenmez).
const VARSAYILAN_AYARLAR = Object.freeze({
  tusArttir: 'Ctrl+ArrowUp',
  tusAzalt: 'Ctrl+ArrowDown',
  tusSifirla: 'R',
  tusTercih: 'G',
  tusIleri: 'Shift+ArrowRight',
  tusGeri: 'Shift+ArrowLeft',
  tusAcKapa: 'Alt+S',
  tusPip: 'Alt+P',        // Resim içinde resim
  tusDongu: 'Alt+L',      // A-B döngüsü: 1. basış A, 2. basış B, 3. basış kapat
  hizAdimi: 0.25,
  tercihHiz: 2,
  sarmaSuresi: 10,
  otomatikHizAktif: true, // Son hızı hatırla
  sonKullanilanHiz: 1.0,  // Genel son hız (site bazlı kapalıyken ya da siteye kayıt yokken)
  siteBazliHiz: true,     // Her site kendi hızını hatırlasın
  kapaliSiteler: []       // Eklentinin hiç karışmadığı siteler
});

// Sayısal ayarların geçerli aralıkları (popup ve yedekten geri yükleme kullanır)
const SAYI_SINIRLARI = Object.freeze({
  hizAdimi: { enAz: 0.05, enCok: 1 },
  tercihHiz: { enAz: 0.1, enCok: 16 },
  sarmaSuresi: { enAz: 1, enCok: 600 },
  sonKullanilanHiz: { enAz: 0.1, enCok: 16 }
});

// Site listelerinde (kapalı siteler, site hızları) kabul edilen alan adı biçimi
function alanAdiGecerli(site) {
  return typeof site === 'string' && site.length > 0 && site.length <= 253 && /^[a-z0-9.-]+$/i.test(site);
}

// YouTube kanal bağlantısını kayıt anahtarına çevirir: "/@Kanal/videos" -> "/@kanal".
// Kanal bağlantısı değilse null. (Kanal kimlikleri büyük/küçük harfe duyarlı, @adlar değil.)
function kanalAnahtari(yol) {
  if (typeof yol !== 'string') return null;
  try { yol = decodeURIComponent(yol); } catch (hata) {}
  const es = yol.match(/^\/(?:@[^\/?#\s]{1,100}|(?:channel|c|user)\/[^\/?#\s]{1,100})(?=$|[\/?#])/);
  if (!es) return null;
  return es[0].startsWith('/@') ? es[0].toLowerCase() : es[0];
}

// ================= KAZANILAN ZAMAN VE DESTEK =================
// Destek bağlantısı (ör. Kreosus sayfan). Boş kaldıkça destek notu ve "Destek ol"
// bölümü hiç görünmez; platformu seçince adresi buraya yazman yeterli.
const DESTEK_BAGLANTISI = '';

// Hızlandırarak bu kadar zaman kazanılınca popup bir kez destek notu gösterir (saniye)
const DESTEK_NOTU_ESIGI_SN = 10 * 60 * 60;

// chrome.storage.local'deki "zamanIstatistigi" kaydının boş hali
const BOS_ZAMAN_ISTATISTIGI = Object.freeze({ toplamSn: 0, aylar: {}, destekNotuKapandi: false });

// "2026-12" gibi; aylık toplamların anahtarı (yerel saate göre)
function ayAnahtari(tarih = new Date()) {
  return `${tarih.getFullYear()}-${String(tarih.getMonth() + 1).padStart(2, '0')}`;
}

// 45 -> "45 sn", 750 -> "12 dk", 22320 -> "6 sa 12 dk"
function sureyiBicimle(saniye) {
  saniye = Math.floor(saniye || 0);
  if (saniye < 60) return t('birimSn', saniye);
  const saat = Math.floor(saniye / 3600);
  const dakika = Math.floor((saniye % 3600) / 60);
  if (saat === 0) return t('birimDk', dakika);
  return dakika === 0 ? t('birimSa', saat) : t('birimSaDk', saat, dakika);
}

// Oynatma konumu: 83 -> "1:23", 3723 -> "1:02:03"
function zamanDamgasi(saniye) {
  saniye = Math.max(0, Math.floor(saniye || 0));
  const sa = Math.floor(saniye / 3600), dk = Math.floor((saniye % 3600) / 60), sn = saniye % 60;
  const iki = n => String(n).padStart(2, '0');
  return sa > 0 ? `${sa}:${iki(dk)}:${iki(sn)}` : `${dk}:${iki(sn)}`;
}

// ================= DİL =================
// Metinler _locales/<dil>/messages.json'da. Chrome tarayıcının diline bakar: Türkçeyse
// Türkçe, başka bir dilse manifest'teki default_locale gereği İngilizce açılır.
function t(anahtar, ...degerler) {
  try {
    const metin = chrome.i18n.getMessage(anahtar, degerler.map(String));
    if (metin) return metin;
  } catch (hata) {}
  return anahtar;
}

// HTML'deki data-i18n (metin), data-i18n-title, data-i18n-placeholder ve data-i18n-aria
// (ekran okuyucu etiketi) işaretli öğeleri çevirir
function sayfayiCevir(kok = document) {
  kok.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  kok.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
  kok.querySelectorAll('[data-i18n-placeholder]').forEach(e => { e.placeholder = t(e.dataset.i18nPlaceholder); });
  kok.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  document.documentElement.lang = t('dilKodu');
}

// "Bu ay hızlandırarak $1 kazandın" gibi bir metni, $1 yerine kalın yazıyla öğeye yazar
function kalinMetinYaz(oge, anahtar, kalinMetin) {
  const AYIRAC = '\u0001';
  const [once, sonra = ''] = t(anahtar, AYIRAC).split(AYIRAC);
  const kalin = document.createElement('b');
  kalin.textContent = kalinMetin;
  oge.replaceChildren(once, kalin, sonra);
}
