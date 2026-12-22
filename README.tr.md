<img src="icons/simge128.png" width="72" alt="">

# Pro Video Hız Kontrolü

[English](README.md) · **Türkçe**

YouTube'da, kurs sitelerinde ve video ya da ses oynatan her sayfada hızı, sarmayı ve sesi klavyeden yöneten Chrome eklentisi.

![Hazır hızlar, kaydırıcı ve ses yükseltme bulunan popup](magaza/gorseller/ekran1-popup-tr.png)

## Özellikler

- **0.1x ile 16x arası hız**, tam ekranda da görünen hız göstergesiyle
- **Her siteye kendi hızı:** her site kendi hızını hatırlar, oynatıcı sıfırlarsa hız yeniden uygulanır
- **YouTube kanalına özel hız:** popup'tan bir kanala kendi hızını ver; gerisi 1.75x oynarken müzik 1x kalsın
- **Kalan süre:** videonun bu hızla ne kadar süreceğini gör
- **%300'e kadar ses yükseltme**, patlamayı önleyen sınırlayıcıyla (kopya korumalı videolarda kapalı)
- Bir bölümü tekrar oynatan **A-B döngüsü** ve **resim içinde resim**
- **Gömülü oynatıcılar:** odak sayfadayken bile kısayollar videoya ulaşır
- **Kazanılan zaman:** aylık ve toplam, yalnızca senin tarayıcında sayılır
- **Yedekleme:** ayarları JSON dosyasına kaydet, başka bilgisayarda geri yükle
- Tarayıcının diline göre Türkçe, İngilizce, İspanyolca, Portekizce (Brezilya), Almanca ya da Fransızca arayüz

## Varsayılan kısayollar

| İşlem | Kısayol |
|---|---|
| Hızı artır / azalt | `Ctrl+↑` / `Ctrl+↓` |
| Hızı ince ayarla | `Shift` + fare tekerleği |
| 1x'e dön | `R` |
| Tercih edilen hızı (2x) aç/kapat | `G` |
| 10 saniye ileri / geri sar | `Shift+→` / `Shift+←` |
| Resim içinde resim | `Alt+P` |
| A-B döngüsü: başı seç, sonu seç, kapat | `Alt+L` |
| Kısayolları aç/kapat | `Alt+S` |

Tüm klavye kısayolları ayarlar sayfasından değiştirilebilir ya da kapatılabilir. Kısayollar yazı kutularında çalışmaz.

## Kurulum

**[Chrome Web Store'dan kur](https://chromewebstore.google.com/detail/pro-video-speed-control/bpgkejaeefakabnpoamjhjogohijmkdd)**

Kaynak koddan kurmak istersen (Chrome 106 ya da üstü):

1. Bu repoyu indir ya da klonla.
2. `chrome://extensions` sayfasını aç ve **Geliştirici modu**'nu etkinleştir.
3. **Paketlenmemiş öğe yükle**'ye tıkla ve proje klasörünü seç.

## Geliştirme

Düz JavaScript; bağımlılık ve derleme adımı yok. Bir dosyayı değiştirince eklentiyi `chrome://extensions` sayfasında, ardından denediğin sayfayı yenile.

| Dosya | Görevi |
|---|---|
| `content.js` | Her sayfada ve çerçevede çalışır: medyayı bulur, hızı uygular, kısayolları işler |
| `background.js` | Servis çalışanı: rozet, çerçeveler arası kısayol iletimi, zaman sayacı |
| `ortak.js` | Ortak varsayılan ayarlar ve yardımcılar |
| `popup.*`, `ayarlar.*`, `hosgeldin.*` | Popup, ayarlar sayfası ve karşılama sayfası |
| `yedek.js` | Ayarları yedekleme ve geri yükleme |
| `_locales/` | Arayüz metinleri, her dil için bir klasör |
| `magaza/` | Mağaza metinleri, görseller, gizlilik politikası ve paketleme betiği |

Mağaza paketini Windows'ta oluşturmak için:

```powershell
powershell -ExecutionPolicy Bypass -File magaza\paketle.ps1
```

## Gizlilik

Eklenti hiçbir veri toplamaz, hiçbir sunucuya bağlanmaz. Ayarlar tarayıcında, Chrome eşitleme açıksa Google hesabında da saklanır. Ayrıntılar [gizlilik politikasında](magaza/GIZLILIK.md).

## Lisans

[MIT](LICENSE)
