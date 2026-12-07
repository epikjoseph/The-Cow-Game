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

## Balance pass (acts stretched to 100 floors)
- **Acts**: Act 1 = floors 1-30 (boss Hollow Mudlord on 30), Act 2 = 31-60 (Thistle Queen on 60), Act 3 = 61-100 (Old Man Gruber on 100). After 100 the run is endless, a boss every 10 floors (110, 120, ...) cycling in the same order. Helpers in `js/enemies.js`: `actOf`, `actSpan`, `isBossFloor`, `bossOf`, `bossFloorFrom`.
- **Enemy power** is the old 24-floor curve stretched over 100 floors (`oldFloor()` in `enemies.js`) plus a late-game kicker (`ENEMY_TUNE.late`, x1.8 hp/atk on floor 100). The last third of acts 1 and 2 already mixes in two enemies of the next act. Endless growth is now 3% per floor.
- **Rewards**: boss cows and Epic tickets come on floors 30 / 60 / 100. Berries = depth x (3 + depth/25). Cowbells are still one per 10 depth record. Relics unlock at depth 10 / 30 / 60 (was 8 / 16 / 24).
- **Relics are scarcer**: plain fights 3% (was 12%), shops sell 1 relic (2 with Lucky Clover) at 100 + 3 per floor, a scheduled Elite path on every 10th floor of an act (guaranteed relic), random elites are rare. Elites and bosses still always drop one.
- **Heals are scarcer**: graze after a fight 5% (was 12%), Rest 30% (was 40%), boss heal 15% (was 25%), Fresh Hay 30% (was 40%) and 28 + 1 per floor, rest nodes are rarer. The Rest before each boss is still guaranteed.
- **Events**: the Gambling Goat bets a quarter, half or everything of the Clovers you carry (win = +stake, lose = -stake). The Well's price and the Clover payouts of the Calf and Mushroom grow with the floor (`dgSc`). Event option labels/needs/mins may now be functions of the run (`Dg.val`).
- `node tools/test-dungeon.js` is now 2,950 checks; `simulate-run.js --lv 25` gives median depths of about 16 / 28 / 41 / 59 / 99 / 119 for Common ... Mythic squads.

## Enemy roster pass
- Each act has its own 7 enemies (`ACT_POOL` in `js/enemies.js`); nothing carries over between acts and there is no next-act mixing any more.
- New enemies: Bog Toad, Snapping Turtle, Wild Boar (act 1); Ram, Sheepdog, Bear Trap, Barn Owl (act 2); Electric Fence Post, Crop Duster, Silo Turret (act 3).
- Enemy hp and atk are x1.5 (`ENEMY_TUNE.hp/atk`).
- Boss fights use the cow you win: the Mudlord and the Thistle Queen fight with their cow sprite, and Gruber brings the Prize Heifer (`allySpec`, scaled to the floor, with its own passive).
- Tests and the simulator were not re-run after this pass, so some checks in `tools/test-dungeon.js` may need updating.
