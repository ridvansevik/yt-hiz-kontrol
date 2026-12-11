# Privacy Policy — Pro Video Speed Control

Last updated: December 11, 2026

## In short
Pro Video Speed Control **does not collect, store, sell or share any personal data.**
The extension never connects to any server and contains no analytics, advertising or tracking code.

## What the extension stores
Only what the extension needs to work, kept in your own browser:

| Data | Where | Why |
|---|---|---|
| Shortcuts, speed step, preferred speed, skip length, on/off preferences | `chrome.storage.sync` | To remember your settings. If Chrome sync is on, Google syncs them to your other devices through your Google account; the developer has no access to this data. |
| Domain names of sites where the extension is turned off (e.g. `example.com`) | `chrome.storage.sync` | To keep the extension disabled on those sites. |
| Per-site speeds (domain and speed, e.g. `youtube.com: 1.75`) | `chrome.storage.local` | So each site opens at its own speed. Stays on this computer only. |
| Time-saved counter (total and monthly duration, e.g. `2026-12: 6 h 12 min`) | `chrome.storage.local` | To show how much time you saved by speeding up. Which videos or sites you watched is not recorded, only the total duration. Stays on this computer; can be reset on the Settings page. |

The videos you watch and the addresses or content of the pages you visit are **not stored**.
The per-site speed list only contains the domains where you changed the speed; you can delete
entries one by one or all at once on the Settings page.

## Permissions
- **storage:** To save the settings above.
- **activeTab:** To show the current tab's domain when you open the toolbar popup.
- **Running on all sites:** Videos can appear on any site. On web pages the extension only changes
  the speed, position and volume of `<video>` elements and `<audio>` elements used as players;
  it does not read page content.

## Temporary tab information
To forward shortcuts to the frame that holds an embedded video, the extension keeps track of which
frames in open tabs contain media, in `chrome.storage.session`. This record only consists of the tab
number and the identifiers Chrome assigns to page frames (no addresses or content). Entries for
frames that no longer exist are removed the next time they are used, and immediately when the tab is
closed; everything is gone when the browser closes.

## Backups
The "Download backup" button saves your settings to your computer as a JSON file. The file is never
sent anywhere; you decide where to keep it.

## Deleting your data
When you remove the extension, the browser deletes all data the extension stored.

## Contact
For questions, use the developer contact address shown on the extension's Chrome Web Store page.
