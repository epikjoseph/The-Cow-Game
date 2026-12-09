# Giving out items

Players see a "🎁 N gifts" button (bottom-left) when something is waiting.
They tap it, then Claim. Each personal gift can only be claimed once.

Gift types
- poo     amount        (poo, counts as earned)
- money   amount        (berries)
- epic    amount        (Epic pulls)
- bells   amount        (Golden Cowbells)
- cow     cow = cow id  (optional fx = list of: midas, noneuc, crashout)

Cow ids are the lowercase cow names, e.g. red, diamond, void, prize-heifer, fallen, paradox.

## Option A: Firebase console (no install)

Gift for everyone:
  Firestore -> Data -> Start collection -> id: gifts -> Auto-ID
  fields:  type (string) = money     amount (number) = 500     note (string) = "Thanks for playing!"
  optional: expiresAt (timestamp) so old gifts stop appearing for new players.
  To stop a gift, delete the document.

Gift for one player:
  Find their uid (document id in the `saves` collection, or Authentication -> Users).
  Start collection -> id: mail -> Auto-ID
  fields:  to (string) = <uid>     claimed (boolean) = false
           type (string) = cow     cow (string) = paradox     note (string) = "You won!"
           (for effects: fx (array of strings) = ["midas"])

## Option B: the admin script (admin/give.mjs)

One-time setup is at the top of the script. Examples:
  node give.mjs players
  node give.mjs <uid> money 500 "Sorry about the bug"
  node give.mjs <uid> cow paradox "Tournament winner" --fx=midas
  node give.mjs all poo 1000000000 "Welcome back" --days=7

The service account key must NEVER go in the game folder or on GitHub.

## Notes
- Players check for gifts on sign-in, when they return to the tab, and every 30 minutes.
- Gifts for everyone are remembered in each player's save, so each player gets them once.
  Use expiresAt or delete old ones so brand-new players don't receive them.
- Publish the updated firestore.rules (it adds `mail` and `gifts`).

## Ranked seasons

Seasons last one week (Monday to Monday, UTC). The game pays its own tier rewards (the player taps Claim on the Leaderboard tab).
For extra prizes to the top players, open Firestore -> `ranked`, sort by `pr` for the season, then give prizes with give.mjs, e.g.
  node give.mjs <uid> cow paradox "Season 3 champion" --fx=midas

Deploy the new rules and index once:  firebase deploy --only firestore
