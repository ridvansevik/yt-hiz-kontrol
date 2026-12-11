# Chrome Web Store'a yüklenecek zip paketini oluşturur.
# Kullanım (proje klasöründen):  powershell -ExecutionPolicy Bypass -File magaza\paketle.ps1
# Çıktı: magaza\paket\pro-video-hiz-kontrolu-<sürüm>.zip

$ErrorActionPreference = 'Stop'
$kok = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content (Join-Path $kok 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$surum = $manifest.version

# Pakete girecek dosyalar: yalnızca eklentinin çalışması için gerekenler
$dosyalar = @(
  'manifest.json',
  'background.js',
  'content.js',
  'ortak.js',
  'popup.html',
  'popup.js',
  'ayarlar.html',
  'ayarlar.js',
  'yedek.js',
  'hosgeldin.html',
  'hosgeldin.js',
  '_locales',
  'icons'
)

foreach ($dosya in $dosyalar) {
  if (-not (Test-Path (Join-Path $kok $dosya))) { throw "Eksik dosya: $dosya" }
}

# Manifest'te adı geçen her dosya listede mi? (yeni dosya eklenip burası unutulmasın)
$manifestMetni = Get-Content (Join-Path $kok 'manifest.json') -Raw -Encoding UTF8
foreach ($eslesme in [regex]::Matches($manifestMetni, '"([\w./-]+\.(js|html|png))"')) {
  $yol = $eslesme.Groups[1].Value
  $ust = $yol.Split('/')[0]
  if ($dosyalar -notcontains $yol -and $dosyalar -notcontains $ust) {
    throw "manifest.json '$yol' dosyasını kullanıyor ama paket listesinde yok"
  }
}

$hedefKlasor = Join-Path $PSScriptRoot 'paket'
New-Item -ItemType Directory -Force $hedefKlasor | Out-Null
$zip = Join-Path $hedefKlasor "pro-video-hiz-kontrolu-$surum.zip"
if (Test-Path $zip) { Remove-Item $zip -Confirm:$false }

# Compress-Archive (Windows PowerShell 5.1) zip içine "icons\simge16.png" gibi ters eğik çizgili
# yollar yazar; Chrome bunları klasör olarak tanımaz. Bu yüzden zip'i kendimiz, "/" ile yazıyoruz.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$arsiv = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($dosya in $dosyalar) {
    $tamYol = Join-Path $kok $dosya
    $ogeler = if (Test-Path $tamYol -PathType Container) { Get-ChildItem $tamYol -File -Recurse } else { Get-Item $tamYol }
    foreach ($oge in $ogeler) {
      $girdiAdi = $oge.FullName.Substring($kok.Length + 1).Replace('\', '/')
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $arsiv, $oge.FullName, $girdiAdi, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
  }
} finally {
  $arsiv.Dispose()
}
$boyut = [math]::Round((Get-Item $zip).Length / 1KB, 1)
Write-Host "Paket hazir: $zip ($boyut KB, surum $surum)"
