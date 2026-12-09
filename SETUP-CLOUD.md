# Cloud saves: finish setup (about 5 minutes, no CLI needed)

1. Firebase console -> Authentication -> Settings -> Authorized domains
   -> add `epikjoseph.github.io` (host only).
2. Authentication -> Sign-in method: Anonymous and Google must both be Enabled.
3. Firestore Database -> Rules tab -> replace everything with the contents of
   `firestore.rules` from this folder -> Publish.
4. Push this folder to your GitHub Pages repo (new files: `js/net.js`, `js/welcome.js`, `css/gifts.css`;
   edited: `index.html`, `js/ui.js`, `js/events.js`). `firebase.json`, `firestore.*` and this
   file are only for later CLI use and are safe to include or leave out.
5. Open https://epikjoseph.github.io/The-Cow-Game , go to Settings.
   You should see "Cloud save" with a green dot after a few seconds.

Test checklist:
- Settings shows "Saved to the cloud". In Firestore -> Data you see saves/<uid>.
- Click "Link Google account". Sign in. Message says it is linked.
- Open the game in a private window / second browser, Settings -> Link
  Google account with the same Google account. If that browser's game is
  empty it loads your farm automatically; otherwise you get the
  "Which save do you want to keep?" dialog.
