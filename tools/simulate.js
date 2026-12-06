/* Cow Dungeon balance simulator (milestone 1).  Run from the project root:
     node tools/simulate.js                      standard report, about 1,000 fights per rarity
     node tools/simulate.js --fights 300 --lv 25 quick run at a different cow level
   Options: --fights N (per rarity, default 1000)  --lv L (cow level, default 1)  --star S (default 0)
            --scan N (fights per floor when finding par floors, default 60)  --seed S  --kind fight|elite|boss  --no-calls
   Reports: par floor per rarity (deepest floor where a random squad still wins half its fights), win rate by
   rarity, role, element, ability and faction at that par floor, fight length, and how much the Calls matter.
   Uses the real engine: js/combat.js, js/enemies.js, js/cowdata.js. Exit code is always 0; read the warnings. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..');
const src=['data.js','cowdata.js','combat.js','enemies.js'].map(f=>fs.readFileSync(path.join(root,'js',f),'utf8')).join('\n;\n');
const G=vm.runInNewContext(src+'\n;({COWS,BY,R,ROLE,ELEMENTS,FACTIONS,ABILITY,CDATA,cdata,Battle,fight,mulberry32,encounter,FIGHT,ENEMY_TUNE,floorBudget})');
const {COWS,BY,R,ROLE,ELEMENTS,FACTIONS,ABILITY,cdata,fight,mulberry32,encounter,FIGHT}=G;

const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:(process.argv[i+1]===undefined||process.argv[i+1].startsWith('--')?true:process.argv[i+1])};
const FIGHTS=+arg('fights',1000),LV=+arg('lv',1),STAR=+arg('star',0),SCAN=+arg('scan',60),SEED=+arg('seed',1),KIND=arg('kind','fight'),CALLS=!arg('no-calls',false);
const pool=r=>COWS.filter(c=>c.r===r&&!c.ex);
const rng0=mulberry32(SEED*977+13);
let fightNo=0;
const entry=(id,lv=LV,star=STAR)=>({id,lv,star,fx:[]});
function pickSquad(ids,must,rng){ // 3 distinct cows, 'must' first
  const out=must?[must]:[];const p=ids.filter(i=>i!==must);
  while(out.length<3){const i=Math.floor(rng()*p.length);out.push(p.splice(i,1)[0])}
  return out;
}
function play(ids,floor,kind=KIND,calls=CALLS,lv=LV,star=STAR){
  const seed=SEED*100003+(++fightNo);
  const en=encounter(floor,kind,mulberry32(seed^0x9e3779b9));
  return fight(ids.map(i=>entry(i,lv,star)),en,seed,{auto:calls});
}
const pct=x=>(x*100).toFixed(0).padStart(3)+'%';
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;

/* 1. par floor: the floor (1..60) where random squads of a rarity win closest to half their fights */
function parFloor(r,lv=LV,star=STAR,calls=CALLS){
  const ids=pool(r).map(c=>c.id),rng=mulberry32(SEED+r*31+lv);let par=1,gap=9,seen=false;
  for(let f=1;f<=60;f++){
    let w=0;for(let i=0;i<SCAN;i++)if(play(pickSquad(ids.slice(),null,rng),f,KIND,calls,lv,star).win)w++;
    const d=Math.abs(w/SCAN-.5);if(d<=gap){gap=d;par=f}
    if(w/SCAN<.5)seen=true;if(seen&&w/SCAN<.1)break;
  }
  return par;
}
console.log(`Cow Dungeon simulator: ${FIGHTS} fights per rarity, cow level ${LV}, ${STAR} stars, ${KIND} encounters, Calls ${CALLS?'on (bot)':'off'}, seed ${SEED}\n`);
const t0=Date.now();
const par=R.map((_,r)=>parFloor(r));
console.log('Par floor by rarity (random squad of that rarity wins about half its fights here)');
R.forEach((n,r)=>console.log(`  ${n.padEnd(10)} floor ${String(par[r]).padStart(2)}`));

/* 2. level matters, and Calls matter */
console.log('\nPar floor as cows are levelled up (Common, Rare, Epic)  [plan: investment in low rarities stays relevant]');
for(const lv of [1,10,25,50,100]){console.log(`  level ${String(lv).padStart(3)}: `+[0,2,3].map(r=>`${R[r]} ${String(parFloor(r,lv,0)).padStart(2)}`).join('   '))}
console.log('\nPar floor with and without the Calls (bot plays Rally and Focus on cooldown)');
console.log('  with Calls   : '+[0,2,3,5].map(r=>`${R[r]} ${parFloor(r,LV,STAR,true)}`).join('   '));
console.log('  without Calls: '+[0,2,3,5].map(r=>`${R[r]} ${parFloor(r,LV,STAR,false)}`).join('   '));

/* 3. main measurement: at each rarity's par floor, every cow plays in squads with two random same-rarity cows */
const byCow={},lens=[],timeouts={n:0,all:0};
for(let r=0;r<6;r++){
  const ids=pool(r).map(c=>c.id),per=Math.max(4,Math.round(FIGHTS/ids.length)),floor=Math.max(1,par[r]),rng=mulberry32(SEED+999+r);
  for(const id of ids){
    const o=byCow[id]={w:0,n:0,r,left:[]};
    for(let i=0;i<per;i++){
      const sq=pickSquad(ids.slice(),id,rng),res=play(sq,floor);
      o.n++;if(res.win){o.w++;o.left.push(res.units.filter(u=>u.side===0&&!u.tmp).reduce((a,u)=>a+u.hp,0)/res.units.filter(u=>u.side===0&&!u.tmp).reduce((a,u)=>a+u.maxhp,0))}
      lens.push(res.t);timeouts.all++;if(res.t>=FIGHT.MAXT)timeouts.n++;
    }
  }
}
const group=(keyf)=>{const g={};for(const [id,o] of Object.entries(byCow)){for(const k of [].concat(keyf(id))){const x=g[k]||(g[k]={w:0,n:0,cows:0});x.w+=o.w;x.n+=o.n;x.cows++}}return g};
const rate=o=>o.n?o.w/o.n:0;
const show=(title,g,order)=>{console.log('\n'+title+'  (win rate at each rarity\'s par floor; 50% is average)');for(const k of (order||Object.keys(g)).filter(k=>g[k]).sort((a,b)=>rate(g[b])-rate(g[a])))console.log(`  ${k.padEnd(16)} ${pct(rate(g[k]))}   ${String(g[k].cows).padStart(3)} cows, ${g[k].n} fights`)};
show('By rarity',group(id=>R[byCow[id].r]),R);
show('By role',group(id=>ROLE[cdata(id).role].name));
show('By element',group(id=>cdata(id).el));
show('By faction',group(id=>cdata(id).faction.length?cdata(id).faction:['(none)']));
show('By ability',group(id=>ABILITY[cdata(id).ab].name));

/* 4. role by rarity grid */
console.log('\nRole by rarity (win rate)');
console.log('  '+''.padEnd(12)+R.map(n=>n.slice(0,6).padStart(8)).join(''));
for(const role of Object.keys(ROLE)){
  console.log('  '+ROLE[role].name.padEnd(12)+R.map((_,r)=>{const o={w:0,n:0};for(const [id,c] of Object.entries(byCow))if(c.r===r&&cdata(id).role===role){o.w+=c.w;o.n+=c.n}return (o.n?pct(rate(o)):'  -').padStart(8)}).join(''));
}

/* 5. outliers */
const rows=Object.entries(byCow).map(([id,o])=>({id,r:o.r,rate:rate(o),role:cdata(id).role,ab:cdata(id).ab,n:o.n}));
const flag=rows.filter(x=>x.n>=8).map(x=>{const peers=rows.filter(y=>y.r===x.r),m=avg(peers.map(y=>y.rate));return {...x,d:x.rate-m}}).sort((a,b)=>b.d-a.d);
console.log('\nStrongest cows relative to their rarity (win rate, points above rarity average)');
for(const x of flag.slice(0,8))console.log(`  ${(BY[x.id].name).padEnd(22)} ${R[x.r].padEnd(10)} ${pct(x.rate)}  ${x.d>=0?'+':''}${(x.d*100).toFixed(0)}  ${x.role}, ${x.ab}`);
console.log('\nWeakest cows relative to their rarity');
for(const x of flag.slice(-8).reverse())console.log(`  ${(BY[x.id].name).padEnd(22)} ${R[x.r].padEnd(10)} ${pct(x.rate)}  ${(x.d*100).toFixed(0)}  ${x.role}, ${x.ab}`);

/* 6. fight length and sanity */
lens.sort((a,b)=>a-b);
const q=p=>lens[Math.floor(p*(lens.length-1))];
console.log(`\nFight length (seconds): median ${q(.5).toFixed(1)}, 10th pct ${q(.1).toFixed(1)}, 90th pct ${q(.9).toFixed(1)}, max ${q(1).toFixed(1)}  [plan target 15 to 30]`);
console.log(`Timeouts (${FIGHT.MAXT}s): ${timeouts.n} of ${timeouts.all}`);
const warn=[];
if(q(.5)<12||q(.5)>35)warn.push(`median fight length ${q(.5).toFixed(1)}s is outside the 15 to 30 second target`);
for(let r=1;r<6;r++)if(par[r]<par[r-1])warn.push(`${R[r]} par floor ${par[r]} is below ${R[r-1]} (${par[r-1]})`);
if(par[0]<1)warn.push('a random Common squad cannot win floor 1');
if(timeouts.n/timeouts.all>.02)warn.push('more than 2% of fights time out');
console.log(warn.length?'\nWarnings:\n'+warn.map(w=>'  - '+w).join('\n'):'\nNo warnings.');
console.log(`\nDone in ${((Date.now()-t0)/1000).toFixed(1)}s, ${fightNo} fights played.`);
