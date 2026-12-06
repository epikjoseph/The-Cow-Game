/* Validates js/data.js + js/cowdata.js and prints the distribution report.
   Run from the project root:  node tools/check-cowdata.js
   Exit code 1 if any check fails; warnings do not fail the run. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const src = ['data.js', 'cowdata.js'].map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n;\n');
const G = vm.runInNewContext(src + `\n;({COWS,BY,R,ROLE,ELEMENTS,FACTIONS,ABILITY,PASSIVE,CDATA,combatStats})`);
const { COWS, BY, R, ROLE, ELEMENTS, FACTIONS, ABILITY, PASSIVE, CDATA, combatStats } = G;

const fails = [], warns = [];
const fail = m => fails.push(m), warn = m => warns.push(m);
const inc = (o, k) => o[k] = (o[k] || 0) + 1;

/* 1. every cow has an entry, and CDATA has no strangers */
for (const c of COWS) if (!CDATA[c.id]) fail(`no CDATA entry for cow "${c.id}"`);
for (const id of Object.keys(CDATA)) if (!BY[id]) fail(`CDATA has "${id}", which is not a real cow`);

const byRole = {}, byEl = {}, byFaction = {}, byAb = {};
for (const c of COWS) {
  const d = CDATA[c.id]; if (!d) continue;
  /* 2. every reference exists in its library */
  if (!ROLE[d.role]) fail(`${c.id}: unknown role "${d.role}"`);
  if (!ELEMENTS.includes(d.el)) fail(`${c.id}: unknown element "${d.el}"`);
  if (!ABILITY[d.ab]) fail(`${c.id}: unknown ability "${d.ab}"`);
  if (!Array.isArray(d.faction)) fail(`${c.id}: faction must be an array`);
  for (const t of d.faction || []) if (!FACTIONS.includes(t)) fail(`${c.id}: unknown faction "${t}"`);
  if (d.passive && !PASSIVE[d.passive]) fail(`${c.id}: unknown passive "${d.passive}"`);
  /* 3. passives only from Legendary up */
  if (c.r >= 4 && !d.passive) fail(`${c.id} (${R[c.r]}) has no passive`);
  if (c.r < 4 && d.passive) fail(`${c.id} (${R[c.r]}) must not have a passive`);
  /* 6. at most 2 factions */
  if ((d.faction || []).length > 2) fail(`${c.id}: more than 2 factions`);
  inc(byRole, d.role); inc(byEl, d.el); inc(byAb, d.ab);
  for (const t of d.faction || []) inc(byFaction, t);
}
for (const k of Object.keys(PASSIVE)) if (!CDATA[k] || CDATA[k].passive !== k) fail(`passive "${k}" is not used by the cow of the same id`);
/* 4. no orphan abilities */
for (const a of Object.keys(ABILITY)) if (!byAb[a]) fail(`ability "${a}" is used by no cow`);
/* 5. Revive is unique */
if ((byAb.revive || 0) > 1) fail(`Revive is used by ${byAb.revive} cows, expected 1`);

/* 7. level 1 stat bounds, and the worked examples from section 11.5 */
const BOUNDS = { hp: [80, 1100], atk: [8, 130], spd: [18, 65] };
const perRarity = R.map(() => ({ hp: [], atk: [], spd: [] }));
for (const c of COWS) {
  const s = combatStats(c.id, 1, 0);
  for (const k of ['hp', 'atk', 'spd']) {
    if (!Number.isFinite(s[k])) { fail(`${c.id}: ${k} is not a finite number`); continue }
    if (s[k] < BOUNDS[k][0] || s[k] > BOUNDS[k][1]) fail(`${c.id}: level 1 ${k} ${s[k]} outside ${BOUNDS[k][0]} to ${BOUNDS[k][1]}`);
    perRarity[c.r][k].push(s[k]);
  }
}
const same = (id, lv, st, want) => { const s = combatStats(id, lv, st); for (const k in want) if (Math.abs(s[k] - want[k]) > .051) fail(`worked example ${id} lv${lv}: ${k} is ${s[k]}, plan says ${want[k]}`) };
same('stone', 1, 0, { hp: 192, atk: 10.5, spd: 20 });
same('red', 100, 0, { hp: 498, atk: 62.3, spd: 25 });
same('lava', 1, 0, { hp: 235, atk: 63, spd: 34 });
same('fallen', 1, 0, { hp: 470, atk: 126, spd: 48 });

/* warnings */
for (const r of Object.keys(ROLE)) if ((byRole[r] || 0) < 5) warn(`role "${r}" has only ${byRole[r] || 0} cows (under 5)`);
for (const e of ELEMENTS) if ((byEl[e] || 0) < 3) warn(`element "${e}" has only ${byEl[e] || 0} cows (under 3)`);
for (const t of FACTIONS) if ((byFaction[t] || 0) < 4) warn(`faction "${t}" has only ${byFaction[t] || 0} cows (under 4)`);
for (const a of Object.keys(byAb)) if (byAb[a] > 5) warn(`ability "${a}" is used by ${byAb[a]} cows (over 5)`);

/* report */
const table = (title, o, order) => {
  console.log(`\n${title}`);
  for (const k of (order || Object.keys(o)).slice().sort((a, b) => (o[b] || 0) - (o[a] || 0) || a.localeCompare(b))) console.log(`  ${String(o[k] || 0).padStart(3)}  ${k}`);
};
const pullable = COWS.filter(c => !c.ex).length;
console.log(`Cows: ${COWS.length} total, ${pullable} pullable, ${COWS.length - pullable} Dungeon-only`);
console.log('By rarity: ' + R.map((n, i) => `${n} ${COWS.filter(c => c.r === i).length}`).join(', '));
table('By role', byRole, Object.keys(ROLE));
table('By element', byEl, ELEMENTS);
table('By faction (a cow can have 2)', byFaction, FACTIONS);
console.log(`\nAbilities: ${Object.keys(ABILITY).length} in library, ${Object.keys(byAb).length} in use, ${Object.values(byAb).filter(n => n === 1).length} used by exactly one cow, ${Object.values(byAb).filter(n => n > 1).length} shared`);
table('Ability use (shared only)', Object.fromEntries(Object.entries(byAb).filter(([, n]) => n > 1)));
const f = n => n % 1 ? n.toFixed(1) : String(n);
console.log('\nLevel 1 stats per rarity (min / avg / max)');
R.forEach((n, i) => {
  const p = perRarity[i], line = k => { const a = p[k]; return `${f(Math.min(...a))} / ${f(a.reduce((x, y) => x + y, 0) / a.length)} / ${f(Math.max(...a))}` };
  console.log(`  ${n.padEnd(10)} HP ${line('hp').padEnd(22)} ATK ${line('atk').padEnd(22)} SPD ${line('spd')}`);
});

if (warns.length) console.log('\nWarnings:\n' + warns.map(w => '  - ' + w).join('\n'));
if (fails.length) { console.log('\nFAILED:\n' + fails.map(w => '  x ' + w).join('\n')); process.exit(1) }
console.log('\nOK: no gaps. ' + COWS.length + ' cows checked.');
