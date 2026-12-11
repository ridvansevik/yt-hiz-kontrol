// Karşılama sayfası: yalnızca eklenti ilk kurulduğunda bir kez açılır (background.js).
// Kısayolları kullanıcının güncel ayarlarından gösterir ve bir deneme oynatıcısı sunar.
// Eklenti sayfalarına içerik betiği girmediği için deneme burada taklit ediliyor.
sayfayiCevir();

const TUS_SIMGELERI = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: '␣' };

// "Ctrl+ArrowUp" -> <kbd>Ctrl</kbd> + <kbd>↑</kbd>
function tusOgesi(kombinasyon) {
  const kutu = document.createElement('span');
  if (!kombinasyon) {
    kutu.className = 'kapali';
    kutu.textContent = '—';
    return kutu;
  }
  kombinasyon.split('+').forEach((tus, i) => {
    if (i > 0) kutu.append(' + ');
    const kbd = document.createElement('kbd');
    kbd.textContent = TUS_SIMGELERI[tus] || tus;
    kutu.append(kbd);
  });
  return kutu;
}

let ayarlar = { ...VARSAYILAN_AYARLAR };

function tabloyuCiz() {
  const satirlar = [
    [t('hizlandir'), ayarlar.tusArttir],
    [t('yavaslat'), ayarlar.tusAzalt],
    [t('kisayolSifirla'), ayarlar.tusSifirla],
    [t('kisayolTercih'), ayarlar.tusTercih],
    [t('kisayolIleri'), ayarlar.tusIleri],
    [t('kisayolGeri'), ayarlar.tusGeri],
    [t('kisayolPip'), ayarlar.tusPip],
    [t('kisayolDongu'), ayarlar.tusDongu],
    [t('kisayolAcKapa'), ayarlar.tusAcKapa],
    [t('tekerlek'), null, t('tekerlekAciklama')]
  ];
  const tablo = document.getElementById('kisayolTablosu');
  tablo.replaceChildren();
  satirlar.forEach(([ad, tus, metin]) => {
    const tr = document.createElement('tr');
    const sol = document.createElement('td');
    sol.textContent = ad;
    const sag = document.createElement('td');
    if (metin) sag.textContent = metin; else sag.append(tusOgesi(tus));
    tr.append(sol, sag);
    tablo.append(tr);
  });
}

// ================= DENEME OYNATICISI =================
let demoHiz = 1;
let demoKonum = 0;        // saniye
const DEMO_SURE = 600;    // 10 dakikalık örnek video
let tercihOncesi = null;
let gostergeZamanlayici = null;

function demoGoster(metin) {
  const gosterge = document.getElementById('demoGosterge');
  gosterge.textContent = metin;
  gosterge.style.opacity = '1';
  clearTimeout(gostergeZamanlayici);
  gostergeZamanlayici = setTimeout(() => { gosterge.style.opacity = '0'; }, 1500);
  document.getElementById('demoHiz').textContent = `${t('demoHiz')}: ${demoHiz.toFixed(2)}x`;
}

function demoHizKoy(hiz) {
  demoHiz = Math.round(Math.min(Math.max(hiz, 0.1), 16) * 100) / 100;
  demoGoster(`${demoHiz.toFixed(2)}x`);
}

function demoAdim(yon) {
  let adim = parseFloat(ayarlar.hizAdimi) || 0.25;
  // İçerik betiğiyle aynı kural: 1x altında adım en fazla 0.1
  if (demoHiz < 1 || (demoHiz === 1 && yon < 0)) adim = Math.min(adim, 0.1);
  demoHizKoy(demoHiz + yon * adim);
}

function demoSar(yon) {
  const saniye = parseInt(ayarlar.sarmaSuresi, 10) || 10;
  demoKonum = Math.min(Math.max(demoKonum + yon * saniye, 0), DEMO_SURE);
  demoGoster(t(yon > 0 ? 'gostergeIleri' : 'gostergeGeri', saniye));
}

function demoTercih() {
  if (tercihOncesi !== null && demoHiz === Number(ayarlar.tercihHiz)) {
    demoHizKoy(tercihOncesi);
    tercihOncesi = null;
  } else {
    tercihOncesi = demoHiz;
    demoHizKoy(Number(ayarlar.tercihHiz) || 2);
  }
}

document.getElementById('demoYavas').addEventListener('click', () => demoAdim(-1));
document.getElementById('demoHizli').addEventListener('click', () => demoAdim(1));
document.getElementById('demoSifirla').addEventListener('click', () => demoHizKoy(1));
document.getElementById('demoGeri').addEventListener('click', () => demoSar(-1));
document.getElementById('demoIleri').addEventListener('click', () => demoSar(1));
document.getElementById('demoDongu').addEventListener('click', () => demoDongu());

// A-B döngüsü: içerik betiğindekiyle aynı üç adım (A, B, kapat)
let demoA = null, demoB = null;
function demoDongu() {
  if (demoA === null) {
    demoA = demoKonum;
    demoGoster(t('gostergeDonguA', zamanDamgasi(demoA)));
  } else if (demoB === null) {
    [demoA, demoB] = demoKonum < demoA ? [demoKonum, demoA] : [demoA, demoKonum];
    if (demoB - demoA < 2) demoB = demoA + 2;
    demoKonum = demoA;
    demoGoster(t('gostergeDongu', zamanDamgasi(demoA), zamanDamgasi(demoB)));
  } else {
    demoA = demoB = null;
    demoGoster(t('gostergeDonguKapali'));
  }
}

// İlerleme çubuğu hızla orantılı ilerler
setInterval(() => {
  demoKonum = (demoKonum + 0.1 * demoHiz) % DEMO_SURE;
  if (demoB !== null && demoKonum >= demoB) demoKonum = demoA;
  document.getElementById('demoIlerleme').style.width = `${(demoKonum / DEMO_SURE) * 100}%`;
}, 100);

function kisayolUret(e) {
  const tuslar = [];
  if (e.ctrlKey) tuslar.push('Ctrl');
  if (e.altKey) tuslar.push('Alt');
  if (e.shiftKey) tuslar.push('Shift');
  if (e.metaKey) tuslar.push('Meta');
  let anaTus = e.key;
  if (!anaTus || ['Control', 'Alt', 'Shift', 'Meta'].includes(anaTus)) return null;
  if (anaTus === ' ') anaTus = 'Space';
  else if (anaTus.length === 1) anaTus = anaTus.toUpperCase();
  tuslar.push(anaTus);
  return tuslar.join('+');
}

window.addEventListener('keydown', (e) => {
  const k = kisayolUret(e);
  if (!k) return;
  const islemler = {
    [ayarlar.tusArttir]: () => demoAdim(1),
    [ayarlar.tusAzalt]: () => demoAdim(-1),
    [ayarlar.tusSifirla]: () => demoHizKoy(1),
    [ayarlar.tusTercih]: demoTercih,
    [ayarlar.tusIleri]: () => demoSar(1),
    [ayarlar.tusGeri]: () => demoSar(-1),
    [ayarlar.tusDongu]: demoDongu
  };
  delete islemler['']; // Kapatılmış kısayollar
  if (islemler[k]) {
    e.preventDefault();
    islemler[k]();
  }
});

document.getElementById('ayarlarBtn').addEventListener('click', () => chrome.runtime.openOptionsPage());
document.getElementById('bittiBtn').addEventListener('click', () => window.close());

chrome.storage.sync.get(VARSAYILAN_AYARLAR, (yuklenen) => {
  ayarlar = yuklenen;
  tabloyuCiz();
  document.getElementById('demoHiz').textContent = `${t('demoHiz')}: 1.00x`;
});
