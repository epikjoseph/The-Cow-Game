# Merge: m33 (phase 4.5) + cloud/gifts/welcome build

Base is m33 (all its features untouched). Added from the Firebase build:
- js/net.js (v=2): Google/anonymous cloud save, conflict dialog, mail + gifts. Gift window rewritten.
- js/welcome.js: first-time welcome popup, and the "Show welcome guide" button in Settings.
- Settings: Cloud save panel and How to play panel replace Save backup / Danger zone.
- firebase.json, firestore.rules, firestore.indexes.json, admin/give.mjs, GIFTS.md, SETUP-CLOUD.md.

Removed: save export / copy / import (ui.js panels, events.js handlers, #in/#out textarea keep-alive).
New: css/gifts.css. Gift window is big, centred, opens by itself when new gifts arrive; the bottom-left button stays as a reminder after "Later".
Cache-busters bumped: ui.js v=8, events.js v=7, net.js v=2, gifts.css v=1.
Tested headless (stubbed Firebase) at 1100px and 380px: no page errors, claim works, Settings has no import/export.
