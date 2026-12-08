# Phase 3 complete: Dungeon (build m29)
Built on cow-game-m28-phase3.5. No tests run; `node --check js/dungeonui.js` passes. Not yet eyeballed in a browser.

## Added since 3.5
- Whole tab is dark stone in both themes (tokens overridden on `body[data-tab=Dungeon]`) plus a still starfield
- Spell cards: `.dgab.spell` with element gradient (`data-el`), in the cow picker and enemy cards; in-fight ability pill has a radial cooldown ring (`--cd`, set in `dgUpdate`)
- Boss name plate (`#dgPlate`) with HP bar, ghost trail and cosmetic thirds notches (the game has no real boss phases, so no phase text)
- Results: gold-on-purple win with slow light rays, wine-red lose with one shake, ribbon title, loot grid (`dgLoot`)
- Node-map trail (circles connected by a line, coloured per node type, uses the existing path art), torch-orange "you are here" marker
- Run HUD, squad cards (rarity frame, dark HP bars), home stats, pips, squad slots, intro, relics, nodes, shop, rest, event, recap panels
- Icon medallions (`.dgn-em`); 4 custom SVG sprites for shop items (hay, feed, horns, training)

## Files
- `css/dungeon2.css` (v=2): sections 0-6 from 3.5, 7-12 new
- `js/dungeonui.js` (v=20): `dgPlateHTML`, `dgLoot`, spell/cooldown markup, trail `data-t`, shop sprites
- `index.html`: cache-busters

## Known gaps / check first
1. Relic and event emoji are still emoji (in medallions); only the 4 shop items got sprites
2. Choose-your-path still uses the shield banners (they already match the house style); no fork-line between trail and banners
3. Light-theme contrast not an issue here (tab is always dark) but toast/alarm inherit the dark tokens while on this tab
4. Check at ~380px: boss plate wrapping, trail overflow scroll, windup badge vs focus marker overlap
5. `.dgmerge .dgres` now animates in; confirm the result pane does not jump the page on win
