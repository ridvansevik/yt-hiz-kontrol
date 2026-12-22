# Gizlilik Politikası — Pro Video Hız Kontrolü

Son güncelleme: 22 Aralık 2026

## Kısaca
Pro Video Hız Kontrolü **hiçbir kişisel veri toplamaz, kaydetmez, satmaz ya da paylaşmaz.**
Eklenti hiçbir sunucuya bağlanmaz; analiz, reklam ya da izleme kodu içermez.

## Eklentinin sakladıkları
Yalnızca eklentinin çalışması için gereken ayarlar, senin tarayıcında saklanır:

| Veri | Nerede | Neden |
|---|---|---|
| Kısayollar, hız adımı, tercih hız, sarma süresi, açık/kapalı tercihleri | `chrome.storage.sync` | Ayarların hatırlanması. Chrome eşitleme açıksa Google hesabın üzerinden diğer cihazlarına eşitlenir; bu eşitlemeyi Google yapar, eklentinin geliştiricisi bu verilere erişemez. |
| Eklentinin kapalı olduğu sitelerin alan adları (ör. `ornek.com`) | `chrome.storage.sync` | O sitelerde eklentinin devre dışı kalması. |
| Siteye özel hızlar (alan adı ve hız, ör. `youtube.com: 1.75`) | `chrome.storage.local` | Her sitenin kendi hızıyla açılması. Yalnızca bu bilgisayarda kalır. |
| Kendi hızını verdiğin YouTube kanalları (kanal adı, kanal adresi ve hız, ör. `@kanal: 1.25`) | `chrome.storage.local` | O kanalın videolarının kendi hızıyla açılması. Yalnızca popup'taki kanal anahtarını açtığın kanallar kaydedilir. Yalnızca bu bilgisayarda kalır. |
| Kazanılan zaman sayacı (toplam ve aylık süre, ör. `2026-12: 6 sa 12 dk`) | `chrome.storage.local` | Hızlandırarak ne kadar zaman kazandığını göstermek. Hangi videoyu ya da siteyi izlediğin kaydedilmez, yalnızca süre toplamı tutulur. Yalnızca bu bilgisayarda kalır; Ayarlar sayfasından sıfırlanabilir. |

İzlediğin videolar, ziyaret ettiğin sayfaların adresleri ya da içerikleri **saklanmaz**.
Siteye özel hız listesi yalnızca hızını değiştirdiğin sitelerin alan adlarını, kanal listesi de
yalnızca kendi hızını verdiğin kanalları içerir; ikisini de istediğin an Ayarlar sayfasından silebilirsin.

## İzinler
- **storage:** Yukarıdaki ayarları saklamak için.
- **activeTab:** Araç çubuğu penceresini açtığında o sekmenin alan adını göstermek için.
- **Tüm sitelerde çalışma:** Video her sitede bulunabildiği için. Eklenti sayfalarda yalnızca
  `<video>` ve oynatıcı olarak kullanılan `<audio>` öğelerinin hızını, konumunu ve ses kazancını
  değiştirir. Tek istisna YouTube: kanala özel hız için, izlenen videonun kanal adı ve kanal bağlantısı
  okunur. Bu bilgi tarayıcından çıkmaz ve sen o kanala hız vermedikçe kaydedilmez. Başka sayfa
  içeriği okunmaz.

## Geçici sekme bilgisi
Gömülü oynatıcılarda kısayolları videonun bulunduğu çerçeveye iletebilmek için eklenti, açık
sekmelerde hangi çerçevede medya olduğunu `chrome.storage.session`'da tutar. Bu kayıt yalnızca
sekme numarasından ve Chrome'un sayfa çerçevelerine verdiği kimliklerden oluşur (adres ya da
içerik yoktur). Çerçeve artık yoksa kayıt bir sonraki kullanımda, sekme kapanınca hemen silinir;
tarayıcı kapanınca tamamen kaybolur.

## Yedekleme
"Yedeği indir" düğmesi ayarlarını bilgisayarına bir JSON dosyası olarak kaydeder. Bu dosya
hiçbir yere gönderilmez; nereye koyacağına sen karar verirsin.

## Verilerini silmek
Eklentiyi kaldırdığında tarayıcının sakladığı tüm eklenti verileri de silinir.

## İletişim
Sorular için Chrome Web Store'daki eklenti sayfasında yer alan geliştirici iletişim adresini kullanabilirsin.
