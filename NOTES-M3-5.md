# Milestones 3, 4 and 5: what was built

Run it: open `index.html`, Dungeon tab. Tools (Node, from the project root):
`node tools/test-dungeon.js` (2,757 checks), `node tools/simulate-run.js --runs 150 --lv 25` (bot plays whole runs), plus the existing `simulate.js` and `check-cowdata.js`.

## Files
- `js/dungeon.js` (new): the run as pure logic (map, nodes, relics, shop, rest, events, Hay, payout). No DOM, no Math.random, no Date.
- `js/dungeonui.js`: the screens. The M2 arena and practice fight are kept, now inside a "Practice arena" section.
- `js/combat.js`: relic hooks, HP carry-over (`hpf`), boosts (`mhp`/`matk`), ability levels (`abUp`). With no relics it behaves exactly as before.
- `js/enemies.js`: the three bosses each got a passive (Mud Armor, Thorns, Fed Up); endless bosses cycle.
- `js/core.js`: save format (`S.dg`) and load-time cleanup. `css/dungeon.css`, `index.html`, `info.js`, `data.js` (effect text).

## Tunables
All in `DG_TUNE` at the top of `js/dungeon.js`. Prices, Clover income, healing, Hay rate, berry formula.
