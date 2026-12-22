let eklentiAktif = true;
let aktifAyarlar = { ...VARSAYILAN_AYARLAR }; // VARSAYILAN_AYARLAR ortak.js'ten gelir

// Hangi sitede olduğumuz. Gömülü oynatıcılarda (iframe) da üst sayfanın adresini
// kullanıyoruz ki ayarlar sekmede görünen siteye ait olsun. "www." atılır.
function siteAnahtariBul() {
  let adres = location.hostname;
  const atalar = location.ancestorOrigins;
  if (atalar && atalar.length > 0) {
    try { adres = new URL(atalar[atalar.length - 1]).hostname; } catch (hata) {}
  }
  return adres.replace(/^www\./, '');
}
const SITE = siteAnahtariBul();

// --- SİTE UYUMLULUK KURALLARI ---
// Bazı oynatıcılar eklentinin yaptığı bir işleme kötü tepki verir. Kural bir alan adına ve
// onun alt alan adlarına uygulanır; sekmenin sitesine ya da çerçevenin kendi adresine bakılır.
//   sarmaYok: Videonun konumunu dışarıdan değiştirmek oynatıcıyı bozuyor (sarma, A-B döngüsü kapalı)
//   sesYok:   Kopya korumalı (DRM) video; Web Audio'ya bağlanırsa ses tamamen kesilir ve geri
//             gelmez. Korumayı videonun kendisinden de (mediaKeys) anlıyoruz, ama koruma bazen
//             oynatma başladıktan sonra eklendiği için bilinen siteleri baştan dışarıda tutuyoruz.
const SITE_KURALLARI = [
  // Netflix konum dışarıdan değişince oynatmayı hata koduyla (M7375) durdurur
  { alanlar: ['netflix.com'], sarmaYok: true, sesYok: true },
  { alanlar: ['disneyplus.com', 'primevideo.com', 'max.com', 'hulu.com', 'tv.apple.com', 'open.spotify.com'], sesYok: true }
];
const SITE_KURALI = (() => {
  const adlar = [SITE, location.hostname.replace(/^www\./, '')];
  return SITE_KURALLARI.find(kural =>
    kural.alanlar.some(alan => adlar.some(ad => ad === alan || ad.endsWith(`.${alan}`)))) || {};
})();
let siteHizi = null; // Bu site için kayıtlı hız (yoksa null)

function siteKapali() {
  return (aktifAyarlar.kapaliSiteler || []).includes(SITE);
}

// Eklenti bu sayfada iş görmeli mi? (Alt+S uyku modu değil ve site kapalı listesinde değil)
function calisiyor() {
  return eklentiAktif && !siteKapali();
}

// --- YOUTUBE KANAL HIZLARI ---
// Kullanıcı popup'tan bir kanala ayrı hız verebilir; o kanalın videolarında site hızı yerine
// bu kullanılır. Kanalı, izlenen videonun altındaki kanal bağlantısından (ör. "/@kanal") anlıyoruz.
// Gömülü oynatıcılarda ve YouTube Music'te kapalı.
const KANAL_DESTEKLI = window === window.top &&
  ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(location.hostname);
let kanal = null;        // İzlenen videonun kanalı: { anahtar, ad } ya da null
let kanalHizlari = {};   // anahtar -> { hiz, ad }

function kanaliBul() {
  let baglanti = null;
  if (location.pathname === '/watch') {
    baglanti = document.querySelector(
      'ytd-watch-metadata ytd-video-owner-renderer ytd-channel-name a[href], ytm-slim-owner-renderer a[href]');
  } else if (location.pathname.startsWith('/shorts/')) {
    // Shorts alt alta dizilir; izlenen, ekranın ortasında duran
    const orta = window.innerHeight / 2;
    const kisa = [...document.querySelectorAll('ytd-reel-video-renderer')].find(oge => {
      const { top, bottom } = oge.getBoundingClientRect();
      return top <= orta && bottom >= orta;
    });
    baglanti = kisa && kisa.querySelector('yt-reel-channel-bar-view-model a[href], ytd-channel-name a[href]');
  } else if (document.querySelector('ytd-app[miniplayer-is-active]')) {
    return kanal; // Video küçük oynatıcıda sürüyor: kanal aynı
  }
  if (!baglanti) return null;
  const anahtar = kanalAnahtari(baglanti.getAttribute('href'));
  if (!anahtar) return null;
  return { anahtar, ad: baglanti.textContent.trim().slice(0, 100) || anahtar.slice(1) };
}

function kanalKaydi() {
  return (kanal && kanalHizlari[kanal.anahtar]) || null;
}

// YouTube sayfa yenilemeden video değiştirir ve kanal bilgisini videodan biraz sonra günceller.
// Bu yüzden düzenli bakıyoruz; hız yalnızca kanal değişimi hedef hızı değiştirdiyse uygulanır,
// yoksa kullanıcının YouTube menüsünden seçtiği hıza dokunulmaz.
function kanaliGuncelle() {
  if (!KANAL_DESTEKLI) return;
  const yeni = kanaliBul();
  if ((yeni && yeni.anahtar) === (kanal && kanal.anahtar)) return;
  const oncekiHedef = hedefHiz();
  kanal = yeni;
  if (hedefHiz() !== oncekiHedef) otomatikHiziUygula();
}
if (KANAL_DESTEKLI) setInterval(kanaliGuncelle, 1000);

// Popup'taki anahtar: açılınca o anki hız kanala kaydedilir, kapanınca site hızına dönülür
function kanalSabitle(acik, videolar) {
  kanaliGuncelle();
  if (!kanal) return;
  if (acik) {
    kanalHizlari[kanal.anahtar] = { hiz: Math.round(aktifVideoBul(videolar).playbackRate * 100) / 100, ad: kanal.ad };
  } else {
    delete kanalHizlari[kanal.anahtar];
    // Bekleyen kayıt silinen kanalı geri getirmesin
    clearTimeout(kayitZamanlayici);
  }
  const { anahtar } = kanal;
  const kayit = kanalHizlari[anahtar];
  chrome.storage.local.get({ kanalHizlari: {} }, (yerel) => {
    if (kayit) yerel.kanalHizlari[anahtar] = kayit;
    else delete yerel.kanalHizlari[anahtar];
    chrome.storage.local.set({ kanalHizlari: yerel.kanalHizlari });
  });
  if (!acik) otomatikHiziUygula();
}

// Otomatik uygulanacak hız: kanala özel kayıt, yoksa siteye özel kayıt, o da yoksa genel son hız
function hedefHiz() {
  const kayit = kanalKaydi();
  if (kayit) return kayit.hiz;
  if (aktifAyarlar.siteBazliHiz && siteHizi !== null) return siteHizi;
  return aktifAyarlar.sonKullanilanHiz;
}

// Eklentinin her videoya koyduğu son hız ve ne zaman koyduğu.
// Site (ör. YouTube) bu hızı hemen ardından geri alırsa tekrar uygulamak için kullanılır.
const bizimHizlar = new WeakMap();
const KORUMA_SURESI_MS = 2000;
let sonRozetHizi = null; // Rozete en son bildirilen hız (gereksiz mesajları önler)


chrome.storage.onChanged.addListener((degisiklikler, alan) => {
  if (alan === 'local') {
    if (degisiklikler.siteHizlari) {
      siteHizi = (degisiklikler.siteHizlari.newValue || {})[SITE] ?? null;
    }
    if (degisiklikler.kanalHizlari) kanalHizlari = degisiklikler.kanalHizlari.newValue || {};
    return;
  }
  if (alan !== 'sync') return;

  const oncedenKapali = siteKapali();
  for (let key in degisiklikler) {
    aktifAyarlar[key] = degisiklikler[key].newValue;
  }
  // Site popup'tan kapatıldıysa rozeti gizle, yeniden açıldıysa hızı uygula
  if (!oncedenKapali && siteKapali()) {
    rozetBildir(1);
  } else if (oncedenKapali && !siteKapali()) {
    otomatikHiziUygula();
  }
});

// Hızı tek bir videoya uygular ve koruma için kaydeder
function videoyaHizUygula(video, hiz) {
  bizimHizlar.set(video, { hiz, zaman: Date.now() });
  if (video.playbackRate !== hiz) video.playbackRate = hiz;
}

// Son hızı hafızaya yazar. Shift+tekerlek saniyede onlarca değişiklik üretebilir;
// chrome.storage.sync dakikada en fazla 120 yazmaya izin verdiği için yazmayı geciktiriyoruz.
let kayitZamanlayici = null;
function sonHiziKaydet(hiz) {
  clearTimeout(kayitZamanlayici);
  // Kanal, yazma gerçekleşene kadar değişebilir; hangi kanala yazılacağını şimdi belirle
  // (Shorts yalnızca "@ad" verir; ilk kaydedilen adı koru)
  const kayit = kanalKaydi();
  const hedefKanal = kayit ? { anahtar: kanal.anahtar, ad: kayit.ad } : null;
  kayitZamanlayici = setTimeout(() => {
    try {
      if (hedefKanal) {
        chrome.storage.local.get({ kanalHizlari: {} }, (yerel) => {
          yerel.kanalHizlari[hedefKanal.anahtar] = { hiz, ad: hedefKanal.ad };
          chrome.storage.local.set({ kanalHizlari: yerel.kanalHizlari });
        });
      } else if (aktifAyarlar.siteBazliHiz) {
        chrome.storage.local.get({ siteHizlari: {} }, (yerel) => {
          yerel.siteHizlari[SITE] = hiz;
          chrome.storage.local.set({ siteHizlari: yerel.siteHizlari });
        });
      } else {
        chrome.storage.sync.set({ sonKullanilanHiz: hiz });
      }
    } catch (hata) {
      // Eklenti yeniden yüklendiyse bu sayfadaki betiğin bağlantısı kopmuştur; sessizce geç
    }
  }, 800);
}

// --- OTOMATİK HIZ UYGULAYICI ---
function otomatikHiziUygula() {
  if (!calisiyor() || !aktifAyarlar.otomatikHizAktif) return;

  // Sadece ilk videoyu değil, DOM'daki tüm videoları seç
  const videolar = tumVideolar();
  const hiz = hedefHiz();
  videolar.forEach(video => videoyaHizUygula(video, hiz));

  if (videolar.length > 0) rozetBildir(hiz);
}

// --- VİDEO OLAYLARI ---
// Yeni videoya geçiş (loadeddata) ve Shorts geçişlerindeki yeniden oynatma (play)
function videoOlayi(e) {
  if (!medyaMi(e.target)) return;
  medyaVarBildir(e.type === 'play');
  kanaliGuncelle();
  otomatikHiziUygula();
  // Ses yükseltme açıksa sonradan gelen videolar da (ör. sıradaki Shorts) yükseltilsin
  if (sesKazanci > 1) videoyaSesUygula(e.target);
}

// Site, eklentinin koyduğu hızı birkaç saniye içinde geri alırsa (YouTube yeni videoda
// 1x'e döndürebiliyor) hızı yeniden uygula. Daha sonraki değişiklikler kullanıcının
// sitenin kendi menüsünden yaptığı seçim sayılır ve olduğu gibi bırakılır.
function hizDegisti(e) {
  const video = e.target;
  if (!medyaMi(video)) return;
  if (siteKapali()) return;

  if (eklentiAktif && aktifAyarlar.otomatikHizAktif) {
    const kayit = bizimHizlar.get(video);
    if (kayit && video.playbackRate !== kayit.hiz && Date.now() - kayit.zaman < KORUMA_SURESI_MS) {
      video.playbackRate = kayit.hiz;
      return;
    }
  }

  // Hızı sitenin kendi menüsünden değiştirince de rozet doğru kalsın
  if (!video.paused) rozetBildir(video.playbackRate);
}

// Video olayları kabarcıklanmaz ve shadow DOM sınırını geçmez; bu yüzden dinleyicileri
// belgeye ve bulduğumuz her shadow köküne ayrı ayrı ekliyoruz.
const dinlenenKokler = new WeakSet();
function kokuDinle(kok) {
  if (dinlenenKokler.has(kok)) return false;
  dinlenenKokler.add(kok);
  kok.addEventListener('loadeddata', videoOlayi, true);
  kok.addEventListener('play', videoOlayi, true);
  kok.addEventListener('ratechange', hizDegisti, true);
  kok.addEventListener('timeupdate', zamanOlc, true);
  kok.addEventListener('seeking', konumuUnut, true);
  return true;
}
kokuDinle(document);

// --- KAZANILAN ZAMAN ---
// Video 1x'ten hızlı oynarken izleyicinin kazandığı süreyi ölçer: içerikte ilerlenen her
// saniyenin (1 - 1/hız) kadarı kazançtır (2x'te yarısı). Yavaşlatmak kazançtan düşmez.
// Sessiz videolar (ör. YouTube'da üzerine gelince oynayan önizlemeler) sayılmaz.
// Toplamlar yalnızca bu tarayıcıda, chrome.storage.local'de tutulur.
const sonKonumlar = new WeakMap(); // video -> bir önceki timeupdate'teki konum
let biriken = 0;                   // Henüz kaydedilmemiş kazanç (saniye)

function zamanOlc(e) {
  const video = e.target;
  if (!medyaMi(video)) return;
  const konum = video.currentTime;
  const onceki = sonKonumlar.get(video);
  sonKonumlar.set(video, konum);

  if (onceki === undefined || video.paused || video.muted || siteKapali()) return;
  const hiz = video.playbackRate;
  if (hiz <= 1) return;

  const fark = konum - onceki;
  // timeupdate saniyede birkaç kez gelir; arka plan sekmesinde seyrekleşebilir.
  // Bundan büyük sıçramalar oynatma değil atlamadır, sayılmaz.
  if (fark <= 0 || fark > hiz * 3) return;
  biriken += fark * (1 - 1 / hiz);
}

// Sarma/atlama sırasında aradaki farkı kazanç sanmamak için
function konumuUnut(e) {
  if (e.target && (e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO')) sonKonumlar.delete(e.target);
}

// Toplama işini arka plan yapar: sayfa kapanırken (pagehide) burada başlatılan bir
// okuma-yazma yarıda kalırdı, mesaj ise kapanmadan önce yola çıkar. Ayrıca birden fazla
// sekme aynı anda yazınca birbirinin kaydını ezmez.
function zamaniKaydet() {
  if (biriken < 1) return;
  const saniye = biriken;
  biriken = 0;
  try {
    chrome.runtime.sendMessage({ tip: 'zamanEkle', saniye }).catch(() => {});
  } catch (hata) {
    // Eklenti yeniden yüklendiyse bağlantı kopmuştur
  }
}
setInterval(zamaniKaydet, 30000);
window.addEventListener('pagehide', zamaniKaydet);
document.addEventListener('visibilitychange', () => { if (document.hidden) zamaniKaydet(); });

// --- VİDEO BULMA ---
// Videolar ve ses oynatıcıları (podcast, sesli kitap siteleri <audio> kullanır).
// Sayfalardaki <audio> öğelerinin çoğu bildirim/tıklama sesidir; onları saymamak için
// yalnızca oynatıcı gibi görünenleri alıyoruz: denetimleri görünen ya da oynatılmış,
// 10 saniyeden kısa olmayan sesler. Aksi halde kısayollar sıradan sayfalarda tuşları yutardı.
function medyaMi(eleman) {
  if (!eleman || !eleman.tagName) return false;
  if (eleman.tagName === 'VIDEO') return true;
  if (eleman.tagName !== 'AUDIO') return false;
  if (Number.isFinite(eleman.duration) && eleman.duration < 10) return false;
  return eleman.controls || !eleman.paused || eleman.currentTime > 0;
}

// Sayfadaki tüm videolar ve ses oynatıcıları; bazı oynatıcıların (açık) shadow DOM'u içindekiler dahil.
// "Kapalı" (closed) shadow DOM'a tarayıcı izin vermediği için oradaki videolara erişilemez.
let yeniKokBulundu = false;
function tumVideolar() {
  const videolar = [];
  const tara = (kok) => {
    kok.querySelectorAll('video, audio').forEach(medya => { if (medyaMi(medya)) videolar.push(medya); });
    kok.querySelectorAll('*').forEach(eleman => {
      if (eleman.shadowRoot) {
        if (kokuDinle(eleman.shadowRoot)) yeniKokBulundu = true;
        tara(eleman.shadowRoot);
      }
    });
  };
  tara(document);
  return videolar;
}

// Shadow DOM'daki oynatıcılar sonradan yüklenebilir ve oynatma olayları bize ulaşmaz.
// Sayfa açılışında birkaç kez ve kullanıcı sayfaya tıkladığında (ör. oynat düğmesi)
// tarayıp yeni bir oynatıcı bulursak hızı ona da uyguluyoruz.
let kesifZamanlayici = null;
function shadowKesfet() {
  yeniKokBulundu = false;
  if (tumVideolar().length > 0) medyaVarBildir();
  if (yeniKokBulundu) otomatikHiziUygula();
}
[1500, 4000].forEach(ms => setTimeout(shadowKesfet, ms));
document.addEventListener('click', () => {
  clearTimeout(kesifZamanlayici);
  kesifZamanlayici = setTimeout(shadowKesfet, 300);
}, true);

// --- HIZ AYARLAMA ---
// Hız hesabını doğru yapmak için o an oynayan (aktif) videoyu baz al, yoksa ilkini kullan
function aktifVideoBul(videolar) {
  return Array.from(videolar).find(v => !v.paused) || videolar[0];
}

// Hız değiştiyse yeni hızı döner (sayfada video yoksa ya da uyku modundaysa null).
// zorla: popup'tan gelen istekler uyku modunda da çalışsın diye.
function hiziAyarla(yon, sifirla = false, zorla = false) {
  if (!eklentiAktif && !zorla) return null;

  // Tüm videoları al
  const videolar = tumVideolar();
  if (videolar.length === 0) return null;

  let mevcutHiz = aktifVideoBul(videolar).playbackRate;
  let yeniHiz = 1.0;

  if (!sifirla) {
    let adim = parseFloat(aktifAyarlar.hizAdimi);
    if (mevcutHiz < 1.0 || (mevcutHiz === 1.0 && yon < 0)) adim = Math.min(0.1, adim);
    yeniHiz = mevcutHiz + (yon * adim);
  }

  return hizKoy(yeniHiz, videolar);
}

// Verilen hızı sayfadaki TÜM videolara uygular (Shorts önbellekleri dahil),
// göstergeyi, hafızayı ve simge rozetini günceller. Uygulanan hızı döner.
function hizKoy(hiz, videolar = tumVideolar()) {
  if (videolar.length === 0) return null;

  hiz = Math.round(hiz * 100) / 100;
  hiz = Math.max(0.1, Math.min(hiz, 16));

  videolar.forEach(video => videoyaHizUygula(video, hiz));

  gostergeGuncelle(hiz);
  rozetBildir(hiz);

  // Manuel hız değişimini hafızaya yaz
  if (aktifAyarlar.otomatikHizAktif) {
    const kayit = kanalKaydi();
    if (kayit) kanalHizlari[kanal.anahtar] = { hiz, ad: kayit.ad };
    else if (aktifAyarlar.siteBazliHiz) siteHizi = hiz;
    else aktifAyarlar.sonKullanilanHiz = hiz;
    sonHiziKaydet(hiz);
  }
  return hiz;
}

// Tercih edilen hız ile önceki hız arasında gidip gelir.
// İlk basışta tercih hıza geçer, tekrar basınca önceki hıza (yoksa 1x'e) döner.
let tercihOncesiHiz = null;
function tercihHizaGec() {
  const videolar = tumVideolar();
  if (videolar.length === 0) return null;

  const mevcutHiz = aktifVideoBul(videolar).playbackRate;
  const tercih = parseFloat(aktifAyarlar.tercihHiz) || 2;

  if (Math.abs(mevcutHiz - tercih) < 0.001) {
    return hizKoy(tercihOncesiHiz ?? 1, videolar);
  }
  tercihOncesiHiz = mevcutHiz;
  return hizKoy(tercih, videolar);
}

// O an oynayan videoyu ayarlardaki saniye kadar ileri (yon=1) ya da geri (yon=-1) sarar
function sar(yon) {
  const videolar = tumVideolar();
  if (videolar.length === 0) return null;

  if (SITE_KURALI.sarmaYok) {
    gostergeGuncelle(null, t('gostergeSarmaYok'));
    return true;
  }

  const video = aktifVideoBul(videolar);
  const saniye = Math.abs(parseFloat(aktifAyarlar.sarmaSuresi)) || 10;
  let hedef = video.currentTime + yon * saniye;
  hedef = Math.max(0, hedef);
  if (isFinite(video.duration)) hedef = Math.min(hedef, video.duration);
  video.currentTime = hedef;

  gostergeGuncelle(null, t(yon > 0 ? 'gostergeIleri' : 'gostergeGeri', saniye));
  return true;
}

// --- RESİM İÇİNDE RESİM (PiP) ---
// Videoyu her zaman üstte duran küçük bir pencereye alır; açıksa kapatır.
// Bazı siteler videoya disablePictureInPicture koyar; kullanıcı açıkça istediği için kaldırıyoruz.
// Tarayıcı PiP'i yalnızca kullanıcı etkileşimiyle açar: tuş bu çerçevede basıldıysa sorun yok,
// başka bir çerçeveden iletildiyse (gömülü oynatıcı) açılmayabilir; o zaman ne yapılacağını söyleriz.
function pipAcKapa() {
  const videolar = tumVideolar().filter(v => v.tagName === 'VIDEO');
  if (videolar.length === 0) return null;

  if (document.pictureInPictureElement) {
    document.exitPictureInPicture()
      .then(() => gostergeGuncelle(null, t('gostergePipKapandi')))
      .catch(() => {});
    return true;
  }
  if (!document.pictureInPictureEnabled) {
    gostergeGuncelle(null, t('gostergePipEngelli'));
    return true;
  }

  // Oynayan video; yoksa ekranda en büyük görünen
  const video = videolar.find(v => !v.paused) ||
    videolar.reduce((enIyi, v) => {
      const alan = v.getBoundingClientRect().width * v.getBoundingClientRect().height;
      return alan > enIyi.alan ? { v, alan } : enIyi;
    }, { v: videolar[0], alan: -1 }).v;

  video.disablePictureInPicture = false;
  video.removeAttribute('disablepictureinpicture');
  video.requestPictureInPicture()
    .then(() => gostergeGuncelle(null, t('gostergePip')))
    .catch((hata) => {
      gostergeGuncelle(null, t(hata && hata.name === 'NotAllowedError' ? 'gostergePipTikla' : 'gostergePipEngelli'));
    });
  return true;
}

// --- A-B DÖNGÜSÜ ---
// 1. basış A noktasını, 2. basış B noktasını koyar ve aradaki bölüm tekrar tekrar oynar;
// 3. basış döngüyü kapatır. Video değişirse (ör. YouTube'da sıradaki video) döngü kendiliğinden biter.
// timeupdate saniyede ~4 kez geldiği için B'yi kaçırmamak üzere döngü açıkken sık kontrol ediyoruz.
const donguler = new Map(); // medya -> { a, b, kaynak }
let donguZamanlayici = null;

function donguleriDenetle() {
  for (const [medya, d] of donguler) {
    if (!medya.isConnected || (medya.currentSrc || medya.src) !== d.kaynak) {
      donguler.delete(medya);
      continue;
    }
    if (d.b !== null && medya.currentTime >= d.b) medya.currentTime = d.a;
  }
  if (![...donguler.values()].some(d => d.b !== null)) {
    clearInterval(donguZamanlayici);
    donguZamanlayici = null;
  }
}

function donguAyarla() {
  const videolar = tumVideolar();
  if (videolar.length === 0) return null;
  if (SITE_KURALI.sarmaYok) {
    gostergeGuncelle(null, t('gostergeSarmaYok'));
    return true;
  }
  const medya = aktifVideoBul(videolar);
  const d = donguler.get(medya);
  const simdi = medya.currentTime;

  if (!d) {
    donguler.set(medya, { a: simdi, b: null, kaynak: medya.currentSrc || medya.src });
    gostergeGuncelle(null, t('gostergeDonguA', zamanDamgasi(simdi)));
  } else if (d.b === null) {
    // B, A'dan önceyse ikisini yer değiştir; çok kısa (yarım saniyeden az) bölüm döngü olmaz
    let [a, b] = simdi < d.a ? [simdi, d.a] : [d.a, simdi];
    if (b - a < 0.5) b = Math.min(a + 0.5, isFinite(medya.duration) ? medya.duration : a + 0.5);
    d.a = a;
    d.b = b;
    medya.currentTime = a;
    gostergeGuncelle(null, t('gostergeDongu', zamanDamgasi(a), zamanDamgasi(b)));
    if (!donguZamanlayici) donguZamanlayici = setInterval(donguleriDenetle, 50);
  } else {
    donguler.delete(medya);
    donguleriDenetle();
    gostergeGuncelle(null, t('gostergeDonguKapali'));
  }
  return true;
}

// --- ÇERÇEVELER ARASI KISAYOL İLETİMİ ---
// Gömülü bir oynatıcıda (ör. bir blogdaki YouTube videosu) video ayrı bir çerçevededir.
// Odak ana sayfadayken basılan tuş, videonun olmadığı çerçeveye gelir. Bu durumda komutu
// arka plan betiği üzerinden videolu çerçeveye iletiyoruz. Arka plan, sekmede hangi
// çerçevelerde medya olduğunu ve en son hangisinin oynadığını tutar.
let sekmedeMedyaVar = false;   // Bu sekmenin herhangi bir çerçevesinde medya bulundu mu
let sonMedyaBildirimi = 0;

function medyaVarBildir(oynuyor = false) {
  // Oynatma her seferinde bildirilir (hedef çerçeve seçimi için); varlık bilgisi seyrek
  if (!oynuyor && Date.now() - sonMedyaBildirimi < 10000) return;
  sonMedyaBildirimi = Date.now();
  sekmedeMedyaVar = true;
  try {
    chrome.runtime.sendMessage({ tip: 'medyaVar', oynuyor }).catch(() => {});
  } catch (hata) {}
}

function komutuIlet(komut, ekstra = {}) {
  try {
    chrome.runtime.sendMessage({ tip: 'kisayolIlet', komut, ...ekstra }).catch(() => {});
  } catch (hata) {}
}

// Kısayol komutunu bu çerçevede çalıştırır; medya yoksa null döner
function komutCalistir(komut) {
  switch (komut) {
    case 'arttir': return hiziAyarla(1);
    case 'azalt': return hiziAyarla(-1);
    case 'sifirla': return hiziAyarla(0, true);
    case 'tercih': return tercihHizaGec();
    case 'ileri': return sar(1);
    case 'geri': return sar(-1);
    case 'pip': return pipAcKapa();
    case 'dongu': return donguAyarla();
  }
  return null;
}

// Uyku modu sekmenin tüm çerçevelerinde aynı olsun
function uykuDurumunuUygula(aktif, goster) {
  eklentiAktif = aktif;
  const videolar = tumVideolar();
  if (videolar.length > 0) rozetBildir(aktifVideoBul(videolar).playbackRate, true);
  if (goster) gostergeGuncelle(null, t(aktif ? 'gostergeAktif' : 'gostergeUyku'));
}

// Eklenti simgesindeki hız rozetini güncellemesi için arka plana haber ver.
// Aynı mesaj popup açıksa ona da ulaşır; popup hız panelini canlı günceller.
// zorla: hız aynı kalsa da gönder (ör. uyku modu açılıp kapanınca popup'taki not değişsin)
function rozetBildir(hiz, zorla = false) {
  if (hiz === sonRozetHizi && !zorla) return;
  sonRozetHizi = hiz;
  try {
    chrome.runtime.sendMessage({ tip: 'rozet', hiz, aktif: eklentiAktif }).catch(() => {});
  } catch (hata) {
    // Eklenti yeniden yüklendiyse bağlantı kopmuştur
  }
}

// Popup'ta "bu hızla ne kadar kaldı" satırı için içerikte kalan süre (saniye).
// Canlı yayınlarda süre sonsuz ya da anlamsız büyüktür; YouTube reklamında süre reklama aittir.
const EN_UZUN_SURE_SN = 48 * 3600;
function kalanSure(medya) {
  if (!Number.isFinite(medya.duration) || medya.duration > EN_UZUN_SURE_SN) return null;
  if (medya.closest('.ad-showing')) return null;
  return Math.max(0, medya.duration - medya.currentTime);
}

function popupBilgisi(videolar) {
  const medya = aktifVideoBul(videolar);
  return {
    hiz: medya.playbackRate,
    aktif: eklentiAktif,
    ses: sesKazanci,
    kalan: kalanSure(medya),
    // Son hızı hatırlama kapalıysa kayıtlı hızlar uygulanmaz; anahtarı hiç göstermeyelim
    kanal: kanal && aktifAyarlar.otomatikHizAktif ? { ad: kanal.ad, sabit: !!kanalKaydi() } : null
  };
}

// Popup'tan gelen istekler. Bu çerçevede video yoksa cevap vermiyoruz ki
// videonun olduğu çerçeve (ör. gömülü oynatıcı) cevap verebilsin.
chrome.runtime.onMessage.addListener((mesaj, gonderen, cevapla) => {
  // Arka plandan: sekmenin başka bir çerçevesinde medya bulundu (ya da artık hiç kalmadı)
  if (mesaj.tip === 'sekmeMedyasi') {
    sekmedeMedyaVar = mesaj.var !== false;
    return;
  }
  // Arka plandan: başka bir çerçevede basılan uyku modu tuşu
  if (mesaj.tip === 'uykuDurumu') {
    uykuDurumunuUygula(!!mesaj.aktif, tumVideolar().length > 0);
    return;
  }

  const videolar = tumVideolar();
  if (videolar.length === 0) return;

  // Arka plandan: bu belgede hâlâ medya var mı yoklaması
  if (mesaj.tip === 'medyaHalaVarMi') {
    cevapla(true);
    return;
  }

  // Arka plandan: medyasız bir çerçevede basılıp buraya iletilen kısayol
  if (mesaj.tip === 'kisayol') {
    if (eklentiAktif && !siteKapali()) komutCalistir(mesaj.komut);
    return;
  }

  if (siteKapali()) {
    if (mesaj.tip === 'hizSor') cevapla({ kapali: true, hiz: aktifVideoBul(videolar).playbackRate });
    return;
  }

  // Ses yükseltme eşzamansız (AudioContext'in başlatılmasını bekler); cevap sonra gelir
  if (mesaj.tip === 'sesKoy') {
    sesKazanciAyarla(parseFloat(mesaj.oran), videolar).then(sonuc => {
      cevapla({ ...popupBilgisi(videolar), ...sonuc });
    });
    return true; // Chrome'a cevabın sonra geleceğini söyler
  }

  if (mesaj.tip === 'hizSor') {
    kanaliGuncelle();
  } else if (mesaj.tip === 'hizKoy') {
    hizKoy(parseFloat(mesaj.hiz), videolar);
  } else if (mesaj.tip === 'hizAdim') {
    hiziAyarla(mesaj.yon, false, true);
  } else if (mesaj.tip === 'kanalSabitle') {
    kanalSabitle(!!mesaj.acik, videolar);
  } else {
    return;
  }
  cevapla(popupBilgisi(videolar));
});

// --- SES YÜKSELTME (Web Audio) ---
// Video sesi bir kazanç (gain) düğümünden geçirilerek %300'e kadar yükseltilir.
// Bu sayfa oturumuna özeldir, kaydedilmez: sayfa yenilenince %100'e döner.
//
// İki tuzak var:
// 1) Başka bir siteden CORS izni olmadan yüklenen videoyu Web Audio'ya bağlamak,
//    tarayıcının güvenlik kuralı yüzünden sesi tamamen keser ve bu geri alınamaz.
//    O yüzden yalnızca kaynağı güvenli olan videolara dokunuyoruz.
// 2) Sayfayla etkileşim olmadan oluşturulan AudioContext "askıda" başlar; video ona
//    bağlanırsa ses kesilir. Bağlamadan önce gerçekten çalıştığını doğruluyoruz.
let sesKazanci = 1;
let sesBaglami = null;
const sesZincirleri = new WeakMap(); // video -> { kazanc, sinirlayici }

function kopyaKorumaliMi(video) {
  return !!SITE_KURALI.sesYok || !!video.mediaKeys;
}

function sesKaynagiGuvenliMi(video) {
  const kaynak = video.currentSrc || video.src;
  if (!kaynak) return false;
  if (kopyaKorumaliMi(video)) return false;
  // YouTube gibi siteler videoyu MediaSource ile "blob:" adresinden oynatır: aynı köken
  if (kaynak.startsWith('blob:') || kaynak.startsWith('data:')) return true;
  try {
    if (new URL(kaynak, location.href).origin === location.origin) return true;
  } catch (hata) {
    return false;
  }
  // Başka kökenden ama crossorigin özniteliğiyle (CORS izniyle) yüklendiyse sorun yok
  return video.crossOrigin === 'anonymous' || video.crossOrigin === 'use-credentials';
}

async function sesBaglaminiHazirla() {
  if (!sesBaglami) {
    try {
      sesBaglami = new AudioContext();
    } catch (hata) {
      return false;
    }
  }
  if (sesBaglami.state !== 'running') {
    // Kullanıcı etkileşimi yoksa resume() hiç sonuçlanmayabilir; kısa süre bekleyip vazgeç
    await Promise.race([sesBaglami.resume().catch(() => {}), new Promise(r => setTimeout(r, 300))]);
  }
  return sesBaglami.state === 'running';
}

// Videonun ses zincirini kurar (bir kez) ve kazancı ayarlar. Uygulanamazsa false.
function videoyaSesUygula(video) {
  let zincir = sesZincirleri.get(video);
  if (!zincir) {
    if (sesKazanci === 1) return true; // Hiç bağlanmamış video zaten %100
    if (!sesBaglami || sesBaglami.state !== 'running' || !sesKaynagiGuvenliMi(video)) return false;
    try {
      const kaynak = sesBaglami.createMediaElementSource(video);
      const kazanc = sesBaglami.createGain();
      // Yükseltilmiş seste patlamayı (clipping) önleyen sınırlayıcı
      const sinirlayici = sesBaglami.createDynamicsCompressor();
      sinirlayici.threshold.value = -6;
      sinirlayici.knee.value = 6;
      sinirlayici.ratio.value = 12;
      sinirlayici.attack.value = 0.003;
      sinirlayici.release.value = 0.25;
      kaynak.connect(kazanc);
      zincir = { kazanc, sinirlayici, sinirlayiciDa: null };
      sesZincirleri.set(video, zincir);
    } catch (hata) {
      // Site sesi zaten kendi Web Audio zincirine bağlamış olabilir
      return false;
    }
  }

  // %100'de sınırlayıcıyı devre dışı bırak ki ses hiç değişmesin
  const sinirlayiciGerekli = sesKazanci > 1;
  if (zincir.sinirlayiciDa !== sinirlayiciGerekli) {
    zincir.kazanc.disconnect();
    if (sinirlayiciGerekli) {
      zincir.kazanc.connect(zincir.sinirlayici);
      zincir.sinirlayici.connect(sesBaglami.destination);
    } else {
      zincir.sinirlayici.disconnect();
      zincir.kazanc.connect(sesBaglami.destination);
    }
    zincir.sinirlayiciDa = sinirlayiciGerekli;
  }
  zincir.kazanc.gain.value = sesKazanci;
  return true;
}

// oran: 1 = %100, 3 = %300. Sonuç: { ses, yukseltilemeyen, hata }
async function sesKazanciAyarla(oran, videolar = tumVideolar()) {
  oran = Math.round(Math.min(Math.max(oran || 1, 1), 3) * 20) / 20;

  if (oran > 1 && !(await sesBaglaminiHazirla())) {
    return { ses: sesKazanci, yukseltilemeyen: videolar.length, hata: 'etkilesim' };
  }

  const oncekiKazanc = sesKazanci;
  sesKazanci = oran;
  let yukseltilemeyen = 0;
  videolar.forEach(video => {
    if (!videoyaSesUygula(video)) yukseltilemeyen++;
  });

  if (yukseltilemeyen === videolar.length && oran > 1) {
    sesKazanci = oncekiKazanc; // Hiçbir videoya uygulanamadı; ayarı değiştirmiş sayma
    const koruma = videolar.some(kopyaKorumaliMi);
    gostergeGuncelle(null, t(koruma ? 'sesKoruma' : 'gostergeSesYok'));
    return { ses: sesKazanci, yukseltilemeyen, hata: koruma ? 'koruma' : 'kaynak' };
  }
  gostergeGuncelle(null, `🔊 ${t('yuzde', Math.round(oran * 100))}`);
  return { ses: sesKazanci, yukseltilemeyen, hata: null };
}

// Hız göstergesi. Tarayıcı destekliyorsa "popover" olarak üst katmanda (top layer) açılır:
// böylece site tam ekrana kapsayıcıyı değil doğrudan <video> öğesini alsa bile görünür.
// (Bir <video>'nun içine eklenen öğeler ekrana çizilmez.)
const POPOVER_DESTEKLI = typeof HTMLElement.prototype.showPopover === 'function';
let gostergeZamanlayici = null;
let gostergeGizleZamanlayici = null;

function gostergeOlustur() {
  const indicator = document.createElement('div');
  indicator.id = 'pro-hiz-gostergesi';
  // Ekran okuyucular hız değişikliğini sesli bildirsin
  indicator.setAttribute('role', 'status');
  indicator.setAttribute('aria-live', 'polite');
  if (POPOVER_DESTEKLI) indicator.setAttribute('popover', 'manual');
  // Popover'ın tarayıcı varsayılanlarını (ortalanmış konum, kenarlık, beyaz zemin) eziyoruz
  indicator.style.cssText = `
    position: fixed; inset: auto; top: 24px; right: 24px; margin: 0;
    border: none; outline: none; overflow: visible;
    background-color: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    color: #ffffff; padding: 10px 20px; border-radius: 8px;
    font-family: 'YouTube Noto', Roboto, Arial, sans-serif;
    font-size: 22px; font-weight: 500; line-height: normal; z-index: 2147483647;
    pointer-events: none; transition: opacity 0.3s ease; opacity: 1;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15); text-shadow: 1px 1px 2px rgba(0,0,0,0.9);
  `;
  return indicator;
}

function gostergeGuncelle(hiz, ozelMesaj = null) {
  let indicator = document.getElementById('pro-hiz-gostergesi');
  if (!indicator) indicator = gostergeOlustur();
  clearTimeout(gostergeZamanlayici);
  clearTimeout(gostergeGizleZamanlayici);

  indicator.textContent = ozelMesaj ? ozelMesaj : `${hiz.toFixed(2)}x`;
  indicator.style.opacity = '1';

  if (POPOVER_DESTEKLI) {
    const kok = document.body || document.documentElement;
    if (indicator.parentNode !== kok) kok.appendChild(indicator);
    // Üst katmanda en son açılan en üstte durur. Tam ekrana sonradan geçilmiş olabilir;
    // kapatıp yeniden açarak göstergeyi tam ekran öğesinin üstüne getiriyoruz.
    try {
      if (indicator.matches(':popover-open')) indicator.hidePopover();
      indicator.showPopover();
    } catch (hata) {}
  } else {
    const hedef = document.fullscreenElement || document.body;
    if (indicator.parentNode !== hedef) hedef.appendChild(indicator);
  }

  gostergeZamanlayici = setTimeout(() => {
    indicator.style.opacity = '0';
    // Solma bitince popover'ı kapat ki üst katmanda boşuna açık kalmasın
    gostergeGizleZamanlayici = setTimeout(() => {
      if (POPOVER_DESTEKLI && indicator.matches(':popover-open')) {
        try { indicator.hidePopover(); } catch (hata) {}
      }
    }, 350);
  }, 1500);
}

function kisayolUret(e) {
  let tuslar = [];
  if (e.ctrlKey) tuslar.push('Ctrl');
  if (e.altKey) tuslar.push('Alt');
  if (e.shiftKey) tuslar.push('Shift');
  if (e.metaKey) tuslar.push('Meta');
  let anaTus = e.key;

  if (!anaTus) return null;

  if (['Control', 'Alt', 'Shift', 'Meta'].includes(anaTus)) return null;
  if (anaTus === ' ') anaTus = 'Space';
  else if (anaTus.length === 1) anaTus = anaTus.toUpperCase();
  tuslar.push(anaTus);
  return tuslar.join('+');
}

// Yazı yazılan bir alanda mıyız? Shadow DOM içindeki kutuları da (ör. YouTube yorum kutusu) yakalar.
function yaziAlaniMi(e) {
  const hedef = (e.composedPath && e.composedPath()[0]) || e.target;
  const eleman = hedef instanceof Element ? hedef : document.activeElement;
  if (!eleman) return false;
  return eleman.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(eleman.tagName);
}

// Shift+tekerlek: sadece sayfada video varken yakala, yoksa normal yatay kaydırma çalışsın
let sonTekerlekZamani = 0;
document.addEventListener('wheel', (e) => {
  if (!calisiyor() || !e.shiftKey) return;
  // Önce hızlı yol: normal bir video varsa tüm sayfayı (shadow DOM dahil) taramaya gerek yok
  if (!document.querySelector('video') && tumVideolar().length === 0) return;

  // Bazı tarayıcılar Shift+tekerleği yatay kaydırmaya (deltaX) çevirir
  const delta = e.deltaY || e.deltaX;
  if (!delta) return;

  e.preventDefault();

  // Dokunmatik yüzeyler tek harekette onlarca olay üretir; hızın uçmasını engelle
  const simdi = Date.now();
  if (simdi - sonTekerlekZamani < 60) return;
  sonTekerlekZamani = simdi;

  hiziAyarla(delta < 0 ? 1 : -1);
}, { passive: false });

// Yakalama aşamasında (capture) dinliyoruz ki kısayol sitenin kendi tuşlarından önce işlensin
// ve eşleşirse siteye hiç ulaşmasın (ör. YouTube'da Ctrl+↑ sesi açmasın).
window.addEventListener('keydown', (e) => {
  if (yaziAlaniMi(e) || siteKapali()) return;

  const basilanKombinasyon = kisayolUret(e);
  if (!basilanKombinasyon) return;

  if (aktifAyarlar.tusAcKapa && basilanKombinasyon === aktifAyarlar.tusAcKapa) {
    e.preventDefault();
    e.stopImmediatePropagation();
    const yeniDurum = !eklentiAktif;
    // Göstergeyi medyanın olduğu çerçeve gösterir; sekmede hiç medya yoksa burada göster
    const buradaMedyaVar = tumVideolar().length > 0;
    uykuDurumunuUygula(yeniDurum, buradaMedyaVar || !sekmedeMedyaVar);
    if (sekmedeMedyaVar) komutuIlet('uyku', { aktif: yeniDurum });
    return;
  }

  if (!eklentiAktif) return;

  const isNumpadAdd = (e.code === 'NumpadAdd' && aktifAyarlar.tusArttir === '+');
  const isNumpadSub = (e.code === 'NumpadSubtract' && aktifAyarlar.tusAzalt === '-');

  let komut = null;
  if (basilanKombinasyon === aktifAyarlar.tusArttir || isNumpadAdd) komut = 'arttir';
  else if (basilanKombinasyon === aktifAyarlar.tusAzalt || isNumpadSub) komut = 'azalt';
  else if (basilanKombinasyon === aktifAyarlar.tusSifirla) komut = 'sifirla';
  else if (basilanKombinasyon === aktifAyarlar.tusTercih) komut = 'tercih';
  else if (basilanKombinasyon === aktifAyarlar.tusIleri) komut = 'ileri';
  else if (basilanKombinasyon === aktifAyarlar.tusGeri) komut = 'geri';
  else if (basilanKombinasyon === aktifAyarlar.tusPip) komut = 'pip';
  else if (basilanKombinasyon === aktifAyarlar.tusDongu) komut = 'dongu';
  if (!komut) return;

  let islendi = komutCalistir(komut);

  // Bu çerçevede medya yok ama sekmenin başka bir çerçevesinde var: oraya ilet
  if (islendi === null && sekmedeMedyaVar && tumVideolar().length === 0) {
    komutuIlet(komut);
    islendi = true;
  }

  // Sadece komut bir medyaya ulaştıysa tuşu siteden sakla; medya olmayan sayfalarda tuş normal çalışır
  if (islendi !== null) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);

// Sayfa açıldığında hafızayı çek ve hemen kontrol et (tüm tanımlardan sonra çalışsın diye en sonda)
// Site hızları çok sayıda olabileceği için sync yerine local'de tutuluyor (sync'te öğe başı 8 KB sınırı var)
chrome.storage.sync.get(aktifAyarlar, (ayarlar) => {
  chrome.storage.local.get({ siteHizlari: {}, kanalHizlari: {} }, (yerel) => {
    aktifAyarlar = ayarlar;
    kanalHizlari = yerel.kanalHizlari;
    kanaliGuncelle();
    siteHizi = yerel.siteHizlari[SITE] ?? null;
    otomatikHiziUygula(); // Sayfada halihazırda video varsa uygula
    if (tumVideolar().length > 0) medyaVarBildir();
  });
});

// Sekmenin başka bir çerçevesinde zaten medya var mı? (Bu çerçeve sonradan yüklenmiş olabilir)
try {
  chrome.runtime.sendMessage({ tip: 'sekmeMedyasiSor' }).then(cevap => {
    if (cevap && cevap.var) sekmedeMedyaVar = true;
  }).catch(() => {});
} catch (hata) {}
