# Checkpoint: Phase 4.5 complete (Polish), build m33
Built on m32. Viewed in headless Chromium at 380px (and 340px for the milestone bar), light and dark. No page errors across all tabs, Over/Under and Crash rounds.

## Done since m32
- Dungeon: first-time boss kills now open their Epic pull automatically when the run ends (`dgEndRun`), in one reel with the boss cow. Counts toward the 100-pull track. `S.epic` is no longer touched. Recap lists the cow. Old recaps fall back to the ticket wording.
- Casino: round striped bet chips (`.cfq`), slot-style balance counter (`slotHTML`/`slotSet` in kit.js, rolls from the last shown value), Coin Flip win-streak ladder (`cfLadder`), cash-out ring pulse, win burst (`winBurst`) on Over/Under and Crash.
- Charity header: chasing marquee bulbs (`.phead.marq`, three `.mq` sets).
- Pull cards: wrapped in `.pw` (the pennant clip-path was cutting off every glow). Edges/glows from tier tokens: Daily = tier 1, Normal = tier 2, Epic = tier 3. Drop bars use tier tokens.
- Tokens (theme.css): fixed `--c-*` colours, `--tier-0..5` (+ -hi, -lo), themed text tokens `--goldtx --goodtx --badtx --infotx --epictx --cyantx`, `--title`, `--navtx`, `--numsh`. 98 hex values in the older stylesheets swapped for them (exact 6-digit matches, none inside url()).
- Light-theme sweep: panel titles, nav labels, currency chips, milestone labels, toast icons, effect badges, Raids raider bar. `.panel.hero` was painting over `.moohero` and `.raidhero`; both now keep their own dark surfaces on both themes.
- Milestone chests: slimmer at <=520px and <=360px (8px gap at 380 and 340).

## Files
css/theme.css v=4, polish.css v=4 (sections 6-9 new), styles/farm/ach/shop/charity/overunder/crash/dungeon/radio/parts/tabs/dungeon2 (token swaps, bumped), js/kit.js v=5, ui.js v=7, charity.js v=12, overunder.js v=4, crash.js v=5, dungeonui.js v=21, index.html.

## Known / not done
1. tools/test-dungeon.js throws at line 163 (`price`) on the original m32 too, and prints "duplicate path types" map problems. Pre-existing, not touched.
2. Contrast: remaining audit hits are noise on gradient text and animated glows, plus disabled buttons (exempt). Pull card titles measure ~2.7 to 3.0 against the white edge line; they sit on the dark part of the card.
3. Daily pull card changed from coral to green (tier 1) on purpose.
4. Tickets already sitting in S.epic from older saves stay there and still work.

## Added after m33
- Charity header: Total profit / loss plate (right side). `S.pnl` (new save field, starts at 0) is updated in `donPush`, so Coin Flip, Over/Under and Crash all count: poo paid back minus poo bet. Green and "You are up" when ahead, red and "The charity is up" when behind. Rounds played before this update are not counted. Cache-busters: polish.css v=5, charity.js v=13, core.js v=2.
