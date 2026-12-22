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

🖼️ RESİM İÇİNDE RESİM VE A-B DÖNGÜSÜ
• Alt+P ile videoyu her zaman üstte duran küçük bir pencereye al (engelleyen sitelerde bile)
• Alt+L ile bir bölümün başını ve sonunu işaretle, o bölüm tekrar tekrar oynasın; dil öğrenirken ve enstrüman çalışırken birebir

🔊 SES YÜKSELTME
• Sessiz kaydedilmiş videoların sesini %300'e kadar yükselt; patlamayı önleyen sınırlayıcıyla
• Kopya korumalı videolarda (Netflix, Disney+ gibi) ses yükseltme sesi kesmesin diye kendiliğinden kapalı

📌 HER SİTEYE KENDİ HIZI
• YouTube 1.75x, kurs sitesi 1.25x... Her site kendi hızını hatırlar
• Yeni videolar ve Shorts geçişleri otomatik olarak doğru hızla başlar
• YouTube'da bir kanala popup'tan ayrı hız ver: dersler 1.75x, müzik 1x
• Site oynatıcıyı 1x'e geri alırsa hız yeniden uygulanır

⏱️ KAZANDIĞIN ZAMAN
• Videonun bu hızla ne kadar süreceğini popup'ta gör
• Hızlandırarak bu ay ve toplamda ne kadar zaman kazandığını gör
• Aylık döküm Ayarlar sayfasında; sayaç yalnızca senin tarayıcında tutulur

🌍 6 DİL
• Türkçe, İngilizce, İspanyolca, Portekizce, Almanca, Fransızca; tarayıcının diline göre açılır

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
Eklenti altı dilli (`_locales/`: en, tr, es, pt_BR, de, fr). Mağaza panelinde varsayılan dil olarak
**English** seçili gelir (manifest'teki `default_locale`). "Mağaza girişi" sayfasında dil
seçiciden Türkçe'yi de ekleyip yukarıdaki Türkçe metinleri oraya, aşağıdaki İngilizce
metinleri İngilizce girişine yapıştır. Ad ve kısa açıklama manifest'ten, her dil için
kendi `messages.json` dosyasından otomatik gelir.

### İngilizce mağaza girişi (English)
**Name:** `Pro Video Speed Control`

**Summary:**
```
Video speed, seeking and volume boost on any site: custom shortcuts, per-site speed memory and a speed badge.
```

**Description:**
```
Control video speed from your keyboard on YouTube, course sites and any page that plays video.

⚡ SPEED CONTROL
• Ctrl+↑ / Ctrl+↓ to speed up or slow down, R to go back to 1x
• Fine-tune with Shift + mouse wheel
• Press G to jump to your preferred speed (e.g. 2x), press again to go back
• 0.1x to 16x, with a small speed indicator in the corner (fullscreen too)

🌐 WORKS EVERYWHERE
• Embedded videos on blogs and news sites: shortcuts reach the video even when the page has focus
• Podcast and audiobook sites: speed, seeking and volume boost for audio players too

⏩ SEEKING
• Shift+→ / Shift+← to skip 10 seconds forward or back (adjustable)

🖼️ PICTURE-IN-PICTURE AND A-B LOOP
• Alt+P pops the video into a small always-on-top window (even on sites that block it)
• Alt+L marks the start and end of a section and replays it over and over; perfect for learning a language or an instrument

🔊 VOLUME BOOST
• Boost quiet videos up to 300%, with a limiter that prevents distortion
• Automatically off for copy-protected videos (Netflix, Disney+ and others) so they never go silent

📌 A SPEED FOR EVERY SITE
• YouTube at 1.75x, a course site at 1.25x... every site remembers its own speed
• New videos and Shorts start at the right speed automatically
• Give a YouTube channel its own speed from the popup: lectures at 1.75x, music at 1x
• If a site resets its player to 1x, your speed is applied again

⏱️ TIME SAVED
• See in the popup how long the video will take at the current speed
• See how much time you've saved this month and in total by speeding up
• Monthly breakdown on the Settings page; the counter stays in your browser

🎛️ HANDY POPUP
• Current speed, preset buttons (0.75x–3x), a slider and volume boost
• The tab's speed shown on the extension icon
• Turn the extension off for any site with one click

⚙️ FULLY CUSTOMIZABLE
• Change or turn off any shortcut; conflicting keys are blocked
• Shortcuts never fire in text boxes and leave keys alone on pages without video
• Back up your settings to a JSON file and restore them on another computer

🌍 6 LANGUAGES
• English, Turkish, Spanish, Portuguese, German and French, following your browser's language

🔒 PRIVACY
The extension collects no data and connects to no server. Your settings are stored only
in your browser (and in your Google account if Chrome sync is on).
```

### Diğer dillerin ayrıntılı açıklamaları
Ad ve kısa açıklama `messages.json` dosyalarından gelir; panelde her dili seçip yalnızca açıklamayı yapıştır.

**İspanyolca (Español)**
```
Controla la velocidad de los videos con el teclado en YouTube, sitios de cursos y cualquier página con video.

⚡ VELOCIDAD
• Ctrl+↑ / Ctrl+↓ para acelerar o ralentizar, R para volver a 1x
• Mayús + rueda del ratón para el ajuste fino, G para tu velocidad preferida
• De 0.1x a 16x, con un indicador en pantalla

📌 CADA SITIO Y CADA CANAL A SU VELOCIDAD
• Cada sitio recuerda su propia velocidad
• En YouTube puedes dar a un canal su propia velocidad

⏳ TIEMPO
• Mira cuánto falta a la velocidad actual y cuánto tiempo has ahorrado este mes

🔊 MÁS VOLUMEN
• Sube el volumen hasta un 300 % (no disponible en videos protegidos contra copia)

🔁 Y ADEMÁS
• Saltos de 10 segundos, bucle A-B e imagen en imagen
• Funciona con videos incrustados y reproductores de audio
• Todos los atajos se pueden cambiar o desactivar; copia de seguridad en un archivo JSON

🔒 PRIVACIDAD
La extensión no envía datos a ningún servidor. Tus ajustes se guardan solo en tu navegador (y en tu cuenta de Google si la sincronización de Chrome está activada).
```

**Portekizce – Brezilya (Português – Brasil)**
```
Controle a velocidade dos vídeos pelo teclado no YouTube, em sites de cursos e em qualquer página com vídeo.

⚡ VELOCIDADE
• Ctrl+↑ / Ctrl+↓ para acelerar ou desacelerar, R para voltar a 1x
• Shift + roda do mouse para o ajuste fino, G para a sua velocidade preferida
• De 0.1x a 16x, com um indicador na tela

📌 CADA SITE E CADA CANAL NA SUA VELOCIDADE
• Cada site lembra a própria velocidade
• No YouTube você pode dar a um canal a própria velocidade

⏳ TEMPO
• Veja quanto falta na velocidade atual e quanto tempo você economizou no mês

🔊 MAIS VOLUME
• Aumente o volume em até 300% (indisponível em vídeos protegidos contra cópia)

🔁 E MAIS
• Saltos de 10 segundos, loop A-B e picture-in-picture
• Funciona com vídeos incorporados e players de áudio
• Todos os atalhos podem ser alterados ou desativados; backup em um arquivo JSON

🔒 PRIVACIDADE
A extensão não envia dados a nenhum servidor. Suas configurações ficam apenas no seu navegador (e na sua conta do Google, se a sincronização do Chrome estiver ativada).
```

**Almanca (Deutsch)**
```
Steuere das Videotempo per Tastatur: auf YouTube, Kursseiten und jeder Seite mit Videos.

⚡ TEMPO
• Strg+↑ / Strg+↓ für schneller oder langsamer, R für zurück auf 1x
• Umschalt + Mausrad zum Feinabstimmen, G für dein Lieblingstempo
• Von 0.1x bis 16x, mit Anzeige auf dem Bildschirm

📌 EIGENES TEMPO FÜR JEDE WEBSITE UND JEDEN KANAL
• Jede Website merkt sich ihr eigenes Tempo
• Auf YouTube kannst du einem Kanal ein eigenes Tempo geben

⏳ ZEIT
• Sieh, wie lange das Video beim aktuellen Tempo noch dauert und wie viel Zeit du diesen Monat gespart hast

🔊 MEHR LAUTSTÄRKE
• Bis zu 300 % lauter (nicht bei kopiergeschützten Videos)

🔁 AUSSERDEM
• 10-Sekunden-Sprünge, A-B-Schleife und Bild-in-Bild
• Funktioniert mit eingebetteten Videos und Audioplayern
• Alle Tastenkürzel lassen sich ändern oder ausschalten; Sicherung als JSON-Datei

🔒 DATENSCHUTZ
Die Erweiterung sendet keine Daten an einen Server. Deine Einstellungen bleiben in deinem Browser (und in deinem Google-Konto, wenn die Chrome-Synchronisierung an ist).
```

**Fransızca (Français)**
```
Contrôlez la vitesse des vidéos au clavier sur YouTube, les sites de cours et toute page contenant une vidéo.

⚡ VITESSE
• Ctrl+↑ / Ctrl+↓ pour accélérer ou ralentir, R pour revenir à 1x
• Maj + molette pour un réglage fin, G pour votre vitesse préférée
• De 0.1x à 16x, avec un indicateur à l'écran

📌 UNE VITESSE PAR SITE ET PAR CHAÎNE
• Chaque site mémorise sa propre vitesse
• Sur YouTube, vous pouvez donner à une chaîne sa propre vitesse

⏳ TEMPS
• Voyez combien de temps il reste à la vitesse actuelle et combien vous en avez gagné ce mois-ci

🔊 PLUS DE VOLUME
• Amplifiez le son jusqu'à 300 % (sauf pour les vidéos protégées contre la copie)

🔁 ET AUSSI
• Sauts de 10 secondes, boucle A-B et image dans l'image
• Fonctionne avec les vidéos intégrées et les lecteurs audio
• Tous les raccourcis peuvent être modifiés ou désactivés ; sauvegarde dans un fichier JSON

🔒 CONFIDENTIALITÉ
L'extension n'envoie aucune donnée à un serveur. Vos paramètres restent dans votre navigateur (et dans votre compte Google si la synchronisation de Chrome est activée).
```

### Görseller (`magaza/gorseller/`)
| Alan | Dosya | Boyut |
|---|---|---|
| Mağaza simgesi | `../icons/simge128.png` | 128×128 |
| Ekran görüntüsü 1 | `ekran1-popup-tr.png` / `-en.png` | 1280×800 |
| Ekran görüntüsü 2 | `ekran2-ayarlar-tr.png` / `-en.png` | 1280×800 |
| Ekran görüntüsü 3 | `ekran3-karsilama-tr.png` / `-en.png` | 1280×800 |
| Küçük tanıtım kutucuğu | `tanitim-kucuk-tr.png` / `-en.png` | 440×280 |

Varsayılan (İngilizce) mağaza sayfasına `-en` görsellerini yükle. Türkçe sayfayı ekledikten sonra
dil seçiciyi Türkçe'ye çevirip `-tr` görsellerini ayrıca yükleyebilirsin.

---

## 3. Gizlilik uygulamaları (Privacy practices)

### Tek amaç (Single purpose)
```
Web sayfalarındaki HTML5 videoların oynatma hızını, sarmasını ve ses seviyesini klavye kısayolları ve araç çubuğu penceresiyle kontrol etmek.
```

### İzin gerekçeleri

**storage**
```
Kullanıcının kısayol ayarlarını, siteye ve YouTube kanalına özel hızlarını, eklentinin kapalı olduğu siteleri ve hızlandırarak kazandığı toplam süreyi saklamak için. Hepsi kullanıcının tarayıcısında kalır.
```

**activeTab**
```
Araç çubuğu penceresi açıldığında, o sekmenin alan adını göstermek ve kullanıcının eklentiyi o sitede kapatabilmesi için.
```

**Ana makine izni (content_scripts: <all_urls>)**
```
Video her sitede bulunabildiği için (YouTube, kurs ve haber siteleri, gömülü oynatıcılar) içerik betiğinin her sayfada ve çerçevede çalışması gerekir. Betik yalnızca sayfadaki <video> ve oynatıcı olarak kullanılan <audio> öğelerinin oynatma hızını, konumunu ve ses kazancını değiştirir. YouTube'da, kanala özel hız için yalnızca izlenen videonun kanal adını ve bağlantısını okur; bu bilgi kullanıcı o kanala hız verirse yalnızca tarayıcıda saklanır. Başka sayfa içeriği okunmaz, hiçbir yere veri gönderilmez.
```
İngilizcesi (panelde bunu kullan):
```
Videos can be on any site (YouTube, course and news sites, embedded players), so the content script must run on every page and frame. It only changes the playback speed, position and volume gain of <video> elements and <audio> elements used as players. On YouTube it also reads the channel name and link of the video being watched, for per-channel speeds; this is stored locally only if the user gives that channel its own speed. No other page content is read and no data is sent anywhere.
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
```
https://gist.github.com/ridvansevik/b0fd1f84cd61d6699004d6de196c5364
```
Herkese açık GitHub Gist; içinde `GIZLILIK.md` (Türkçe) ve `PRIVACY.md` (İngilizce) var.
Politikayı değiştirirsen gist'i de aynı şekilde güncelle (bağlantı değişmez).

---

## 4. Göndermeden önce kontrol listesi

- [ ] `manifest.json` içindeki `version` önceki yüklemeden büyük
- [ ] Eklentiyi `chrome://extensions` → "Paketlenmemiş öğe yükle" ile son kez denedin:
      YouTube (normal + Shorts + tam ekran), gömülü bir oynatıcı, popup, ayarlar sayfası
- [ ] Tarayıcı dili İngilizceyken de denedin (Chrome'u `--lang=en` ile başlatarak);
      ilk kurulumda karşılama sayfası açıldı
- [ ] Yeni bir metin eklediysen `_locales` altındaki altı dilin hepsine ekledin
- [ ] `paketle.ps1` ile zip yeniden oluşturuldu
- [ ] Ekran görüntüleri güncel arayüzü gösteriyor
- [ ] Geliştirici hesabı açıldı (tek seferlik kayıt ücreti var) ve iletişim e-postası doğrulandı

İnceleme genellikle birkaç gün sürer. `<all_urls>` gibi geniş izinler incelemeyi uzatabilir;
yukarıdaki gerekçe metni bu yüzden ayrıntılı tutuldu.
