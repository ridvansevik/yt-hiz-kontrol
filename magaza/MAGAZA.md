# Chrome Web Store yayın dosyası

Chrome Web Store Geliştirici Paneli'nde (https://chrome.google.com/webstore/devconsole) doldurulacak alanlar.
Her başlığın altındaki metni ilgili kutuya kopyalayıp yapıştırman yeterli.

---

## 1. Paket

`paketle.ps1` betiğini çalıştır; `magaza/paket/pro-video-hiz-kontrolu-<sürüm>.zip` dosyasını
"Yeni öğe" → "Paket yükle" adımında yükle. Zip yalnızca eklentinin kendi dosyalarını içerir
(`magaza/` klasörü, `.git` ve bu belge pakete girmez).

---

## 2. Mağaza girişi (Store listing)

### Ad
```
Pro Video Hız Kontrolü
```

### Kısa açıklama (en fazla 132 karakter — manifest'teki açıklamayla aynı)
```
Her sitede video hızı, sarma ve ses yükseltme: özelleştirilebilir kısayollar, siteye özel hız hafızası ve hız rozeti.
```

### Ayrıntılı açıklama
```
YouTube'da, kurs sitelerinde ve video oynatan her sayfada hızı klavyeden yönet.

⚡ HIZ KONTROLÜ
• Ctrl+↑ / Ctrl+↓ ile hızı artır ya da azalt, R ile 1x'e dön
• Shift + fare tekerleğiyle hızı ince ayarla
• G ile tercih ettiğin hıza (ör. 2x) geç, tekrar bas önceki hıza dön
• 0.1x ile 16x arası; ekranın köşesinde kısa bir hız göstergesi (tam ekranda da)

🌐 HER YERDE ÇALIŞIR
• Bloglardaki ve haber sitelerindeki gömülü videolar: odak sayfadayken bile kısayollar videoya ulaşır
• Podcast ve sesli kitap siteleri: ses oynatıcılarında da hız, sarma ve ses yükseltme

⏩ SARMA
• Shift+→ / Shift+← ile 10 saniye ileri ya da geri (süre ayarlanabilir)

🔊 SES YÜKSELTME
• Sessiz kaydedilmiş videoların sesini %300'e kadar yükselt; patlamayı önleyen sınırlayıcıyla

📌 HER SİTEYE KENDİ HIZI
• YouTube 1.75x, kurs sitesi 1.25x... Her site kendi hızını hatırlar
• Yeni videolar ve Shorts geçişleri otomatik olarak doğru hızla başlar
• Site oynatıcıyı 1x'e geri alırsa hız yeniden uygulanır

⏱️ KAZANDIĞIN ZAMAN
• Hızlandırarak bu ay ve toplamda ne kadar zaman kazandığını gör
• Aylık döküm Ayarlar sayfasında; sayaç yalnızca senin tarayıcında tutulur

🎛️ KULLANIŞLI POPUP
• Anlık hız, hazır hız düğmeleri (0.75x–3x), kaydırıcı ve ses yükseltme
• Eklenti simgesinin üzerinde o sekmenin hızı
• Eklentiyi istediğin sitede tek dokunuşla kapat

⚙️ TAMAMEN ÖZELLEŞTİRİLEBİLİR
• Tüm kısayolları değiştir ya da kapat; çakışan tuşlar engellenir
• Kısayollar yazı kutularında çalışmaz, video olmayan sayfalarda tuşlara karışmaz
• Ayarları JSON dosyasına yedekle, başka bilgisayarda geri yükle

🔒 GİZLİLİK
Eklenti hiçbir veri toplamaz, hiçbir sunucuya bağlanmaz. Ayarların yalnızca
tarayıcında (ve Chrome eşitleme açıksa Google hesabında) saklanır.
```

### Kategori
```
Araçlar (Tools)
```

### Dil
```
Türkçe
```

### Görseller (`magaza/gorseller/`)
| Alan | Dosya | Boyut |
|---|---|---|
| Mağaza simgesi | `../icons/simge128.png` | 128×128 |
| Ekran görüntüsü 1 | `ekran1-popup.png` | 1280×800 |
| Ekran görüntüsü 2 | `ekran2-ayarlar.png` | 1280×800 |
| Küçük tanıtım kutucuğu | `tanitim-kucuk.png` | 440×280 |

---

## 3. Gizlilik uygulamaları (Privacy practices)

### Tek amaç (Single purpose)
```
Web sayfalarındaki HTML5 videoların oynatma hızını, sarmasını ve ses seviyesini klavye kısayolları ve araç çubuğu penceresiyle kontrol etmek.
```

### İzin gerekçeleri

**storage**
```
Kullanıcının kısayol ayarlarını, siteye özel hızlarını ve eklentinin kapalı olduğu siteleri saklamak için.
```

**activeTab**
```
Araç çubuğu penceresi açıldığında, o sekmenin alan adını göstermek ve kullanıcının eklentiyi o sitede kapatabilmesi için.
```

**Ana makine izni (content_scripts: <all_urls>)**
```
Video her sitede bulunabildiği için (YouTube, kurs ve haber siteleri, gömülü oynatıcılar) içerik betiğinin her sayfada ve çerçevede çalışması gerekir. Betik yalnızca sayfadaki <video> ve oynatıcı olarak kullanılan <audio> öğelerinin oynatma hızını, konumunu ve ses kazancını değiştirir; sayfa içeriğini okumaz, kaydetmez ve hiçbir yere göndermez.
```

### Uzaktan kod (Remote code)
```
Hayır, uzaktan kod kullanmıyorum. Tüm JavaScript paketin içindedir.
```

### Veri kullanımı
Hiçbir kutuyu işaretleme (kişisel bilgi, sağlık, finans, kimlik doğrulama, iletişim, konum,
web geçmişi, kullanıcı etkinliği, web sitesi içeriği toplanmıyor). Ardından üç beyanı onayla:
- Kullanıcı verilerini onaylanmış kullanım alanları dışında üçüncü taraflara satmıyorum/aktarmıyorum.
- Kullanıcı verilerini öğenin tek amacıyla ilgisiz amaçlarla kullanmıyorum/aktarmıyorum.
- Kullanıcı verilerini kredi değerliliğini belirlemek ya da borç vermek amacıyla kullanmıyorum/aktarmıyorum.

### Gizlilik politikası URL'si
Veri toplanmadığı için zorunlu değil. Yine de istersen `GIZLILIK.md` dosyasını herkese açık bir
yere (ör. GitHub deposu ya da GitHub Gist) koyup bağlantısını ekleyebilirsin.

---

## 4. Göndermeden önce kontrol listesi

- [ ] `manifest.json` içindeki `version` önceki yüklemeden büyük
- [ ] Eklentiyi `chrome://extensions` → "Paketlenmemiş öğe yükle" ile son kez denedin:
      YouTube (normal + Shorts + tam ekran), gömülü bir oynatıcı, popup, ayarlar sayfası
- [ ] `paketle.ps1` ile zip yeniden oluşturuldu
- [ ] Ekran görüntüleri güncel arayüzü gösteriyor
- [ ] Geliştirici hesabı açıldı (tek seferlik kayıt ücreti var) ve iletişim e-postası doğrulandı

İnceleme genellikle birkaç gün sürer. `<all_urls>` gibi geniş izinler incelemeyi uzatabilir;
yukarıdaki gerekçe metni bu yüzden ayrıntılı tutuldu.
