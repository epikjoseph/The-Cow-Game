/* Cow Dungeon run simulator (milestones 3 to 5). Run from the project root:
     node tools/simulate-run.js                     standard report, 150 runs per rarity at cow level 1
     node tools/simulate-run.js --runs 300 --lv 25  more runs, higher level cows
   Options: --runs N (per rarity)  --lv L  --star S  --seed S  --relics starter|all (which relics are unlocked, default starter)  --verbose
   A bot plays whole runs with the real engine and the real run logic (js/dungeon.js): it picks paths by simple rules,
   spends Clovers, rests when hurt and takes a relic that fits its squad. Reports how deep runs get, what the economy
   looks like and which nodes and relics show up. Exit code is always 0; read the warnings. */
const {G,botRun,freshDg,newStats}=require('./runbot');
const {COWS,BY,R,Dg,RELICS,RELIC_ORDER,DG_TUNE,cdata,mulberry32}=G;
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:(process.argv[i+1]===undefined||process.argv[i+1].startsWith('--')?true:process.argv[i+1])};
const RUNS=+arg('runs',150),LV=+arg('lv',1),STAR=+arg('star',0),SEED=+arg('seed',1),ALL=arg('relics','starter')==='all',VERBOSE=!!arg('verbose',false);
const pool=r=>COWS.filter(c=>c.r===r&&!c.ex).map(c=>c.id);
const pick3=(ids,rng)=>{const p=ids.slice(),o=[];while(o.length<3)o.push(p.splice(Math.floor(rng()*p.length),1)[0]);return o};
const q=(a,p)=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)+.5))]};
const mk=newStats;

console.log(`Cow Dungeon run simulator: ${RUNS} runs per rarity, level ${LV}, ${STAR} stars, ${ALL?'all':'starter'} relics unlocked, seed ${SEED}\n`);
const t0=Date.now();const per=[],all=mk();
console.log('Depth reached (floors cleared) by rarity of a random 3-cow squad');
console.log('  rarity       median  p25  p75  p90  max   berries(avg)  clovers(avg)  relics(avg)  fights(avg)');
for(let r=0;r<6;r++){
  const ids=pool(r),rng=mulberry32(SEED*31+r),stats=mk(),depths=[],ber=[],clo=[],rel=[],fts=[];
  for(let i=0;i<RUNS;i++){
    const dg=freshDg(ALL);
    const rc=botRun(pick3(ids,rng),SEED*100003+r*1009+i,LV,STAR,dg,stats);
    depths.push(rc.depth);ber.push(rc.berries);clo.push(rc.clovers);rel.push(rc.relics.length);fts.push(rc.fights);
  }
  per.push({r,depths,stats});
  const av=a=>a.reduce((x,y)=>x+y,0)/a.length;
  console.log(`  ${R[r].padEnd(10)} ${String(q(depths,.5)).padStart(6)} ${String(q(depths,.25)).padStart(4)} ${String(q(depths,.75)).padStart(4)} ${String(q(depths,.9)).padStart(4)} ${String(Math.max(...depths)).padStart(4)}   ${av(ber).toFixed(0).padStart(10)}   ${av(clo).toFixed(0).padStart(10)}   ${av(rel).toFixed(1).padStart(9)}   ${av(fts).toFixed(1).padStart(9)}`);
  for(const k of Object.keys(stats)){const v=stats[k];if(Array.isArray(v))all[k]=(all[k]||[]).concat(v);else if(k==='boss'){for(const f in v){const a=all.boss[f]||(all.boss[f]={n:0,w:0,hp:[]});a.n+=v[f].n;a.w+=v[f].w;a.hp=a.hp.concat(v[f].hp)}}else if(typeof v==='object')for(const x in v)all[k][x]=(all[k][x]||0)+v[x];else all[k]+=v}
}
const tot=o=>Object.values(o).reduce((a,b)=>a+b,0);
console.log('\nNodes taken (share of all nodes)');for(const [k,v] of Object.entries(all.nodes).sort((a,b)=>b[1]-a[1]))console.log(`  ${k.padEnd(7)} ${(v/tot(all.nodes)*100).toFixed(0).padStart(3)}%`);
console.log('\nWhere runs ended (kind of fight lost)');for(const [k,v] of Object.entries(all.diedAt))console.log(`  ${k.padEnd(7)} ${(v/tot(all.diedAt)*100).toFixed(0).padStart(3)}%`);
console.log('\nBosses: runs that reached each boss, how many beat it, and the squad\'s average HP walking in');
for(const f of Object.keys(all.boss).map(Number).sort((a,b)=>a-b)){const a=all.boss[f];console.log(`  floor ${String(f).padStart(2)}  reached ${String(a.n).padStart(4)}  beaten ${(a.w/a.n*100).toFixed(0).padStart(3)}%  HP in ${(q(a.hp,.5)*100).toFixed(0)}%`)}
console.log(`Ordinary fights lost: the squad walked in with a median ${(q(all.lossHp,.5)*100).toFixed(0)}% HP  (low = attrition, high = just outmatched)`);
const ds=all.diedFloor;console.log(`  floor of the losing fight: median ${q(ds,.5)}, how many were a boss floor: ${(ds.filter(f=>f%8===0).length/ds.length*100).toFixed(0)}%`);
console.log(`\nFight length (s): median ${q(all.fightT,.5).toFixed(1)}, p90 ${q(all.fightT,.9).toFixed(1)}; timeouts ${all.timeouts} of ${all.fights}`);
console.log(`Clovers in hand when entering a shop: median ${q(all.shopClovers,.5)}, p25 ${q(all.shopClovers,.25)}, p75 ${q(all.shopClovers,.75)}  (relic price at floor 6: ${DG_TUNE.relicPrice+6*DG_TUNE.relicPerFloor}, heal ${DG_TUNE.healPrice+3}, boost ${DG_TUNE.boostPrice+3})`);
console.log('Shop purchases',JSON.stringify(all.bought),' Rests',JSON.stringify(all.rested));
console.log('Events seen',JSON.stringify(all.events));
console.log(`Relic offers: the bot found a relic that fits its squad in ${(all.fitPick/Math.max(1,all.offered)*100).toFixed(0)}% of ${all.offered} offers`);
console.log('Relics picked:  '+RELIC_ORDER.map(id=>`${RELICS[id].name} ${all.picked[id]||0}`).join(' | '));

/* does investment matter? the same Common squad at several levels */
console.log('\nMedian depth of a random Common squad as the cows level up (plan: investment in low rarities stays relevant)');
{const ids=pool(0);for(const lv of [1,10,25,50,100]){const rng=mulberry32(77),ds=[],stats=mk();for(let i=0;i<Math.max(40,RUNS/3|0);i++){const dg=freshDg(ALL);ds.push(botRun(pick3(ids,rng),5000+i+lv,lv,STAR,dg,stats).depth)}console.log(`  level ${String(lv).padStart(3)}: median ${q(ds,.5)}, p90 ${q(ds,.9)}`)}}

const warn=[];
const med=per.map(p=>q(p.depths,.5));
for(let r=1;r<6;r++)if(med[r]<med[r-1])warn.push(`${R[r]} median depth ${med[r]} is below ${R[r-1]} (${med[r-1]})`);
if(med[0]<2)warn.push(`a random Common squad dies before floor 2 (median ${med[0]})`);
if(all.timeouts/all.fights>.03)warn.push('more than 3% of run fights time out');
const sc=q(all.shopClovers,.5);if(sc<DG_TUNE.relicPrice*.6)warn.push(`the median shop visit has only ${sc} Clovers, so relics are almost never affordable`);
console.log(warn.length?'\nWarnings:\n'+warn.map(w=>'  - '+w).join('\n'):'\nNo warnings.');
console.log(`\nDone in ${((Date.now()-t0)/1000).toFixed(1)}s.`);
