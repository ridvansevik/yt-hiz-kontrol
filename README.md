<img src="icons/simge128.png" width="72" alt="">

# Pro Video Speed Control

**English** · [Türkçe](README.tr.md)

A Chrome extension that controls video speed, seeking and volume from your keyboard, on YouTube, course sites and any page that plays video or audio.

![The popup with speed presets, slider and volume boost](magaza/gorseller/ekran1-popup-en.png)

## Features

- **Speed from 0.1x to 16x**, with an on-screen indicator that also works in fullscreen
- **A speed for every site:** each site remembers its own, and it is applied again if the player resets it
- **A speed for a YouTube channel:** give a channel its own speed from the popup, e.g. music at 1x while the rest plays at 1.75x
- **Time left:** see how long the video will take at the current speed
- **Volume boost up to 300%**, with a limiter against distortion (off for copy-protected videos)
- **A-B loop** to replay a section, and **picture-in-picture**
- **Embedded players:** shortcuts reach the video even when the page around it has focus
- **Time saved:** monthly and total, counted only in your browser
- **Backup:** export your settings to a JSON file and restore them elsewhere
- Interface in English, Turkish, Spanish, Portuguese (Brazil), German and French, following the browser's language

## Default shortcuts

| Action | Shortcut |
|---|---|
| Speed up / slow down | `Ctrl+↑` / `Ctrl+↓` |
| Fine-tune speed | `Shift` + mouse wheel |
| Back to 1x | `R` |
| Preferred speed (2x) on/off | `G` |
| Skip 10 seconds forward / back | `Shift+→` / `Shift+←` |
| Picture-in-picture | `Alt+P` |
| A-B loop: set start, set end, turn off | `Alt+L` |
| Turn shortcuts on/off | `Alt+S` |

Every keyboard shortcut can be changed or turned off on the settings page. Shortcuts don't fire in text boxes.

## Installation

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/pro-video-speed-control/bpgkejaeefakabnpoamjhjogohijmkdd)**

To install it from source instead (Chrome 106 or later):

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the project folder.

## Development

Plain JavaScript, with no dependencies and no build step. After changing a file, reload the extension on `chrome://extensions` and refresh the page you are testing.

| File | Purpose |
|---|---|
| `content.js` | Runs in every page and frame: finds media, applies speed, handles shortcuts |
| `background.js` | Service worker: badge, shortcut forwarding between frames, time counter |
| `ortak.js` | Shared default settings and helpers |
| `popup.*`, `ayarlar.*`, `hosgeldin.*` | Popup, settings page and welcome page |
| `yedek.js` | Settings backup and restore |
| `_locales/` | Interface text, one folder per language |
| `magaza/` | Store listing text, images, privacy policy and packaging script |

To build the store package on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File magaza\paketle.ps1
```

## Privacy

The extension collects no data and connects to no server. Settings stay in your browser, and in your Google account if Chrome sync is on. See the [privacy policy](magaza/PRIVACY.md).

## License

[MIT](LICENSE)
