/* Tests for the Dungeon run logic and the relic hooks in the engine. Run from the project root:  node tools/test-dungeon.js
   Plays real fights with the real engine; no browser needed. Exit code 1 if anything fails. */
const {G,botRun,freshDg,newStats}=require('./runbot');
const {COWS,BY,R,Dg,RELICS,RELIC_ORDER,DG_TUNE,EVENTS,BOSS_COW,cdata,mulberry32,Battle,fight,encounter,ABILITY,combatStats,isBossFloor,bossOf,actSpan,actOf,bossFloorFrom,floorBudget}=G;
let pass=0,fails=[];
const ok=(c,m)=>{if(c)pass++;else{fails.push(m);console.log('  FAIL  '+m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+` (got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)})`);
const near=(a,b,m,e=1e-6)=>ok(Math.abs(a-b)<=e,m+` (got ${a}, wanted ${b})`);
const sec=t=>console.log('\n'+t);
const min=60*1000;
const cowsOf=(ids,lv=1,star=0,fx=[])=>Object.fromEntries(ids.map(i=>[i,{lv,star,fx:fx.slice()}]));
const mkRun=(ids,seed=7,o={})=>{const dg=freshDg(o.all);const r=Dg.start(dg,cowsOf(ids,o.lv||1,o.star||0,o.fx||[]),ids,seed,false,1e9,'d');if(r.err)throw new Error(r.err);return {dg,run:r.run}};

sec('Hay (milestone 5)');
{const dg=freshDg();
 eq(Dg.hay(dg,1000),5,'a new save starts with 5 Hay');
 ok(dg.hayAt===1000,'the timer starts at the first visit');
 const cows=cowsOf(['red']);
 let r=Dg.start(dg,cows,['red'],1,false,1000,'d');ok(!r.err&&dg.hay===4,'starting a run costs 1 Hay');
 ok(dg.hayAt===1000,'spending from a full meter starts the timer now');
 dg.run=null;
 eq(Dg.hay(dg,1000+119*min),4,'119 minutes later: still 4');
 eq(Dg.hay(dg,1000+120*min),5,'2 hours later: back to 5');
 near(dg.hayAt,1000+120*min,'a full meter parks the timer at now');
 dg.hay=0;dg.hayAt=5000;
 eq(Dg.hay(dg,5000+270*min),2,'4.5 hours with 0 Hay gives 2');
 near(dg.hayAt,5000+240*min,'the leftover 30 minutes are kept (not lost)');
 near(Dg.hayIn(dg,5000+270*min),90*min,'next Hay in 90 minutes');
 eq(Dg.hay(dg,5000+270*min+90*min),3,'and it arrives on time');
 dg.hay=1;dg.hayAt=9e12;eq(Dg.hay(dg,1e6),1,'a clock set backwards gives nothing');ok(dg.hayAt===1e6,'... and the timer resets to now');
 dg.hay=0;dg.hayAt=1;eq(Dg.hay(dg,1+3*24*60*min),5,'days away caps at 5');
 dg.hay='junk';ok(Number.isInteger(Dg.hay(dg,1e12))||Dg.hay(dg,1e12)<=5,'a corrupt Hay value is repaired');
 dg.hay=0;dg.hayAt=Date.now();dg.run=null;r=Dg.start(dg,cows,['red'],1,false,dg.hayAt,'d');ok(r.err==='No Hay left.','no Hay, no run');ok(dg.run===null,'... and nothing was started');
 dg.hay=3;r=Dg.start(dg,cows,['red'],1,false,Date.now(),'d');ok(!r.err,'run starts with 3 Hay');
 r=Dg.start(dg,cows,['red'],1,false,Date.now(),'d');ok(r.err==='A run is already going.','only one run at a time');
}

sec('The daily run');
{const dg=freshDg(),cows=cowsOf(['red']);dg.hay=0;dg.hayAt=Date.now();
 let r=Dg.start(dg,cows,['red'],Dg.dailySeed('2026-12-06'),true,Date.now(),'2026-12-06');ok(!r.err,'the daily run needs no Hay');ok(dg.hay===0,'... and costs none');
 Dg.end(dg,dg.run,'2026-12-06');
 r=Dg.start(dg,cows,['red'],Dg.dailySeed('2026-12-06'),true,Date.now(),'2026-12-06');ok(r.err&&/already did/.test(r.err),'only one daily run per day');
 r=Dg.start(dg,cows,['red'],Dg.dailySeed('2026-12-07'),true,Date.now(),'2026-12-07');ok(!r.err,'a new day, a new daily run');
 ok(Dg.dailySeed('2026-12-06')===Dg.dailySeed('2026-12-06')&&Dg.dailySeed('2026-12-06')!==Dg.dailySeed('2026-12-07'),'daily seed is stable per day and differs between days');
 const a=Dg.choices({seed:Dg.dailySeed('x'),floor:5}),b=Dg.choices({seed:Dg.dailySeed('x'),floor:5});eq(a,b,'everyone gets the same daily map');
}

sec('Map generation');
{let bad=0,seen={},sizes={2:0,3:0};
 for(let seed=1;seed<=100;seed++)for(let f=1;f<=130;f++){
  const ch=Dg.choices({seed,floor:f}),sp=actSpan(f),pos=f-sp.start+1,last=sp.end-sp.start+1,types=ch.map(c=>c.type);
  const fail=m=>{bad++;if(bad<6)console.log('   map problem: '+m+' seed '+seed+' floor '+f+' '+types)};
  if(pos===last){if(!isBossFloor(f)||types.length!==1||types[0]!=='boss')fail('boss floor must be a single boss');continue}
  if(types.includes('boss'))fail('boss outside a boss floor');
  if(types.length<2||types.length>3)fail('need 2 or 3 paths');sizes[types.length]=(sizes[types.length]||0)+1;
  if(pos===1){if(!(types.length===2&&types.every(t=>t==='fight')))fail('first floor of an act is two fights')}
  else if(new Set(types).size!==types.length)fail('duplicate path types');
  if(pos<3&&types.some(t=>t==='elite'||t==='rest'))fail('elite or rest too early');
  if(pos<4&&types.includes('elite'))fail('an elite before floor 4 of an act');
  if(pos<4&&types.includes('shop'))fail('a shop before you can afford anything');
  if(pos<=last-2&&!types.some(t=>t==='fight'||t==='elite'))fail('no fight to take');
  if(pos===last-1&&!types.includes('rest'))fail('no rest before the boss');
  if(pos%DG_TUNE.eliteEvery===0&&pos<=last-2&&!types.includes('elite'))fail('the scheduled elite is missing');
  if(new Set(ch.map(c=>c.seed)).size!==ch.length)fail('two paths share a seed');
  for(const t of types)seen[t]=(seen[t]||0)+1;
 }
 ok(bad===0,'map rules hold on 13,000 floors ('+bad+' problems)');ok(Object.keys(seen).length===5,'every path type shows up: '+JSON.stringify(seen));
 eq(Dg.choices({seed:5,floor:11}),Dg.choices({seed:5,floor:11}),'a floor always generates the same paths');
 ok(JSON.stringify(Dg.choices({seed:5,floor:11}))!==JSON.stringify(Dg.choices({seed:6,floor:11})),'a different seed gives different paths');
 eq([30,60,100,110,120,130].map(bossOf),['mudlord','thistle','gruber','mudlord','thistle','gruber'],'bosses cycle in the endless part');
 eq([1,29,30,31,59,60,61,99,100,101,109,110,111].map(f=>actOf(f)<3&&f<=100?actOf(f):-1),[0,0,0,1,1,1,2,2,2,-1,-1,-1,-1],'acts are 1-30, 31-60 and 61-100');
 eq([29,30,31,59,60,61,99,100,101,109,110].map(isBossFloor),[false,true,false,false,true,false,false,true,false,false,true],'bosses stand on 30, 60, 100, then every 10');
 eq([1,30,31,60,61,100,101,111].map(bossFloorFrom),[30,30,60,60,100,100,110,120],'the practice arena snaps to the next boss floor');
 {const c=[];for(let seed=1;seed<=100;seed++)c.push(...Dg.choices({seed,floor:10}).map(x=>x.type));ok(Dg.choices({seed:1,floor:10}).some(x=>x.type==='elite')&&c.filter(t=>t==='elite').length>=100,'floor 10 of an act always offers an Elite path');
  let el=0,n=0;for(let seed=1;seed<=200;seed++)for(let f=2;f<=29;f++){if(f%10===0)continue;for(const x of Dg.choices({seed,floor:f})){n++;if(x.type==='elite')el++}}ok(el/n<.04,'unscheduled elites are rare ('+(el/n*100).toFixed(1)+'% of paths)')}
 const en=Dg.enemiesFor({type:'fight',seed:99},5);eq(en.map(e=>e.name),Dg.enemiesFor({type:'fight',seed:99},5).map(e=>e.name),'a node always has the same enemies');
 ok(Dg.enemiesFor({type:'boss',seed:1},30).some(e=>e.boss&&e.passive==='diamond'),'the Mudlord has Mud Armor');
}

sec('A run, start to finish');
{const {dg,run}=mkRun(['red','blue','green']);
 ok(run.stage==='map'&&run.floor===1&&run.nodes.length===2,'a new run opens on the map of floor 1');
 ok(run.squad.every(c=>c.hpf===1&&c.abUp===0),'the squad starts at full HP');
 ok(!Dg.take(run,5,dg),'a path that does not exist cannot be taken');
 ok(Dg.take(run,0,dg)&&run.stage==='fight'&&run.node.type==='fight','taking a fight path starts a fight');
 ok(!Dg.take(run,0,dg),'you cannot take a second path while fighting');
 const b=Dg.battle(run,{auto:true});let g=0;while(!b.over&&g++<5000)b.step();
 const hp0=run.squad.map(c=>c.hpf).join();const sum=Dg.fightDone(run,b,dg);
 if(b.win){ok(run.stage==='map'||run.stage==='pick','after a win: the map or a relic pick');ok(sum.clovers>=5&&run.clovers===sum.clovers,'Clovers are paid: '+sum.clovers);ok(run.floor===2||run.stage==='pick','the floor advances (or waits for the relic pick)')}
 else ok(run.stage==='over','a loss ends the run');
}

sec('HP carries between fights');
{const {dg,run}=mkRun(['red','blue','green']);Dg.take(run,0,dg);
 const b=Dg.battle(run,{auto:true});let g=0;while(!b.over&&g++<5000)b.step();
 const before=run.squad.map(c=>c.hpf);Dg.fightDone(run,b,dg);
 const damaged=b.units.slice(0,3).some(u=>u.hp<u.maxhp-.5||!u.alive);
 if(b.win&&damaged)ok(run.squad.some(c=>c.hpf<1),'damage taken in a fight is still there afterwards');
 // construct: a cow at 40% HP enters the next fight at 40%
 run.squad[0].hpf=.4;run.stage='map';run.nodes=Dg.choices(run);Dg.take(run,0,dg);
 const b2=Dg.battle(run);near(b2.units[0].hp/b2.units[0].maxhp,.4,'a cow at 40% starts the fight at 40%',1e-9);near(b2.units[1].hp/b2.units[1].maxhp,1,'a full cow starts full',1e-9);
 // faint during a fight -> get up shaky
 const bb=Dg.battle(run);bb.hurt(null,bb.units[1],1e9,{kind:'true',pierce:true});let g2=0;while(!bb.over&&g2++<5000)bb.step();
 const r2=JSON.parse(JSON.stringify(run));Dg.fightDone(run,bb,dg);
 if(bb.win)near(run.squad[1].hpf,DG_TUNE.downHp,'a cow that fainted gets back up at '+DG_TUNE.downHp*100+'%',1e-9);
}

sec('Saving: a run survives the save file at every step');
{let diffs=0,n=0;
 for(let s=1;s<=40;s++){
  const ids=[['red','blue','green'],['fire','ice','iron'],['gold','sun','wizard'],['diamond','angel','void']][s%4];
  const a=botRun(ids,s*977,1+s%30,0,freshDg(s%2===0),newStats(),{}),b=botRun(ids,s*977,1+s%30,0,freshDg(s%2===0),newStats(),{roundtrip:true});
  n++;if(JSON.stringify(a)!==JSON.stringify(b)){diffs++;if(diffs<4)console.log('   differs',s,a.depth,b.depth)}
 }
 ok(diffs===0,'40 runs give the same result with a save and reload between every step ('+diffs+' differ)');
 const run=mkRun(['red']).run;run.stage='pick';run.pick=null;ok(Dg.clean(JSON.parse(JSON.stringify(run)))===null,'a pick stage with nothing to pick is thrown out, not crashed on');
 ok(Dg.clean(null)===null&&Dg.clean({})===null&&Dg.clean({v:1,squad:[],stage:'map'})===null&&Dg.clean('x')===null,'junk runs are dropped');
 const good=mkRun(['red','blue']).run,copy=Dg.clean(JSON.parse(JSON.stringify(good)));eq(copy,good,'a good run comes back unchanged');
 const odd=JSON.parse(JSON.stringify(good));odd.squad[0].hpf=-4;odd.squad[1].lv='x';odd.clovers=-9;odd.floor=0;const fx=Dg.clean(odd);ok(fx&&fx.squad[0].hpf>0&&fx.squad[1].lv>=1&&fx.clovers>=0&&fx.floor>=1,'nonsense numbers are repaired');
 const m=mkRun(['red']);Dg.take(m.run,0,m.dg);const mid=Dg.clean(JSON.parse(JSON.stringify(m.run)));ok(mid&&mid.stage==='fight'&&mid.node,'closing the tab mid-fight keeps the run at that fight');
 const b1=Dg.battle(m.run,{auto:true}),b2=Dg.battle(mid,{auto:true});let g=0;while(!b1.over&&g++<5000)b1.step();g=0;while(!b2.over&&g++<5000)b2.step();
 ok(b1.win===b2.win&&b1.t===b2.t,'... and the restarted fight is the same fight');
}

sec('Payout at the end of a run (milestone 5)');
{const mk=(depth,daily=false,bosses=[])=>{const dg=freshDg(),cows=cowsOf(['red']);const r=Dg.start(dg,cows,['red'],3,daily,1e9,'d').run;r.floor=depth+1;r.bosses=bosses.slice();return {dg,r}};
 let {dg,r}=mk(0);let rec=Dg.end(dg,r,'d');eq([rec.berries,rec.tickets,rec.bells,rec.newBest],[0,0,0,false],'depth 0 pays nothing and is no record');ok(dg.run===null&&dg.recap===rec&&dg.runs===1,'the run is closed and recorded');
 ({dg,r}=mk(10));rec=Dg.end(dg,r,'d');eq(rec.berries,34,'depth 10 pays 10 x (3 + 10/25) = 34 berries');ok(rec.newBest&&dg.best===10,'a new record is saved');
 eq(rec.unlocked,['stampede-boots','ghost-pepper'],'reaching depth 10 unlocks two relics');ok(dg.relics.includes('stampede-boots'),'... and they are in the pool');
 ({dg,r}=mk(10,true));rec=Dg.end(dg,r,'d');eq(rec.berries,51,'the daily run pays x1.5');ok(dg.dailyLast&&dg.dailyLast.depth===10,'the daily result is remembered');
 ({dg,r}=mk(23));rec=Dg.end(dg,r,'d');eq(rec.bells,2,'depth 23 earns 2 Golden Cowbells (10 and 20)');
 ({dg,r}=mk(23));dg.best=23;dg.bellPaid=2;rec=Dg.end(dg,r,'d');eq([rec.bells,rec.newBest],[0,false],'no record, no cowbells');
 ({dg,r}=mk(31));dg.best=23;dg.bellPaid=2;rec=Dg.end(dg,r,'d');eq(rec.bells,1,'beating 23 with 31 adds only the 30 cowbell');
 ({dg,r}=mk(10,false,['mudlord','thistle']));rec=Dg.end(dg,r,'d');
 eq([rec.tickets,rec.cows],[2,['hollow-mudlord','thistle-queen']],'first-time boss kills give an Epic ticket and the boss cow');ok(dg.bossKills.mudlord&&dg.bossKills.thistle,'... and are remembered');
 ({dg,r}=mk(10,false,['mudlord','gruber']));dg.bossKills={mudlord:1};rec=Dg.end(dg,r,'d');eq([rec.tickets,rec.cows],[1,['prize-heifer']],'a boss you already beat gives nothing new');
 eq(rec.unlocked,['stampede-boots','ghost-pepper'],'unlocks show once');const rec2=(()=>{const x=mk(10);x.dg.best=10;x.dg.relics=dg.relics;return Dg.end(x.dg,x.r,'d')})();eq(rec2.unlocked,[],'already-unlocked relics are not announced again');
 ok(Object.values(BOSS_COW).every(id=>BY[id]&&BY[id].ex),'every boss cow is a Dungeon-only cow');
 eq([0,10,30,60,100].map(d=>Dg.berries(d,false)),[0,34,126,324,700],'berries by depth');
}

sec('Relic pool and unlocks');
{const dg=freshDg();eq(dg.relics.length,6,'6 relics from the start');ok(['hay-bale','lucky-clover'].every(id=>dg.relics.includes(id)),'the starter relics');
 dg.best=30;Dg.unlock(dg);eq(dg.relics.length,10,'10 relics at depth 30');dg.best=60;Dg.unlock(dg);eq(dg.relics.length,12,'all 12 at depth 60');
 eq(RELIC_ORDER.length,12,'there are 12 relics');ok(RELIC_ORDER.every(id=>RELICS[id].name&&RELICS[id].text&&RELICS[id].emoji),'every relic has a name, text and icon');
 const {run}=mkRun(['iron','knight','red'],3,{all:true});const dgAll=freshDg(true);
 const r=mulberry32(5);const o=Dg.offerList(run,dgAll,3,r);eq(o.length,3,'an offer has 3 relics');ok(new Set(o).size===3,'... all different');
 run.relics=RELIC_ORDER.slice(0,10);eq(Dg.offerList(run,dgAll,3,mulberry32(1)).length,2,'only relics you do not own are offered');
 run.relics=RELIC_ORDER.slice();ok(Dg.offer(run,dgAll,'elite',mulberry32(1))==='clovers'&&run.clovers>=20,'owning every relic turns an offer into Clovers');
 // offers lean towards the squad: with Tanks and Metal, Hay Bale Armor and Rusty Bucket are likelier than a neutral relic
 const rr=mkRun(['iron','knight','metal'],3,{all:true}).run;let hay=0,udder=0;for(let i=0;i<4000;i++){const l=Dg.offerList(rr,dgAll,3,mulberry32(i+1));if(l.includes('hay-bale'))hay++;if(l.includes('overclocked-udder'))udder++}
 ok(hay>udder*1.3,'a squad of tanks sees Hay Bale Armor more often ('+hay+') than Overclocked Udder ('+udder+')');
}

sec('Clovers and the shop');
{const base=(ids,o={})=>mkRun(ids,3,Object.assign({lv:1},o)).run;
 const a=base(['red','blue','green']);a.floor=1;eq(Dg.clovers(a,'fight'),6,'floor 1 fight: 5 + 0.6 = 6');a.floor=10;eq(Dg.clovers(a,'fight'),11,'floor 10 fight: 11');
 ok(Dg.clovers(a,'elite')>Dg.clovers(a,'fight')&&Dg.clovers(a,'boss')>Dg.clovers(a,'elite'),'elites pay more than fights, bosses more than elites');
 const m=base(['red','blue','green'],{fx:['midas']});m.floor=10;eq(Dg.clovers(m,'fight'),11+6,'three Midas cows add 2 each per fight');m.relics=['midas-touch'];eq(Dg.clovers(m,'fight'),11+12,'Midas Touch doubles that');
 const e=base(['emerald','red','blue']);e.floor=10;eq(Dg.clovers(e,'fight'),Math.round(11*1.25),'Emerald: +25% Clovers');
 const dg=freshDg(true),s=base(['red','blue','green']);s.floor=6;dg.relics=RELIC_ORDER.slice();
 let shop=Dg.shopFor(s,{},dg);eq(shop.items.filter(i=>i.k==='relic').length,1,'a shop sells 1 relic');s.relics=['lucky-clover'];shop=Dg.shopFor(s,{},dg);eq(shop.items.filter(i=>i.k==='relic').length,2,'Lucky Clover: a second relic');
 s.relics=[];shop=Dg.shopFor(s,{},dg);const price=k=>shop.items.find(i=>i.k===k).price;
 eq(price('relic'),100+18,'relic price at floor 6');
 const ne=base(['red','blue','green'],{fx:['noneuc']});ne.floor=6;const sh2=Dg.shopFor(ne,{},dg);eq(sh2.items.find(i=>i.k==='relic').price,Math.ceil(118*.55),'three Non-Euclidian cows: shop prices -45%');
 const one=base(['red','blue','green']);one.squad[0].fx=['noneuc'];one.floor=6;eq(Dg.shopFor(one,{},dg).items.find(i=>i.k==='relic').price,Math.ceil(118*.85),'one Non-Euclidian cow: -15%');
 const em=base(['emerald','red','blue']);em.floor=6;ok(Dg.shopFor(em,{},dg).items.find(i=>i.k==='relic').price<=Math.ceil(118*.9),'Emerald makes shops 10% cheaper');
 // buying
 const t=base(['red','blue','green']);t.floor=6;t.stage='shop';t.shop=Dg.shopFor(t,{},dg);t.node={type:'shop'};t.clovers=500;
 const ri=t.shop.items.findIndex(i=>i.k==='relic'),rid=t.shop.items[ri].id,p=t.shop.items[ri].price;
 ok(Dg.buy(t,ri)&&t.relics.includes(rid)&&t.clovers===500-p,'buying a relic');ok(!Dg.buy(t,ri),'... only once');
 const fi=t.shop.items.findIndex(i=>i.k==='feed');ok(!Dg.buy(t,fi)&&t.clovers===500-p,'a boost needs a target cow');ok(Dg.buy(t,fi,1)&&t.squad[1].hpB===1,'feed gives +1 HP boost');
 t.squad[2].hpf=.3;const hi=t.shop.items.findIndex(i=>i.k==='heal');Dg.buy(t,hi);near(t.squad[2].hpf,.3+DG_TUNE.shopHeal,'hay heals everyone 30%');
 const c0=t.clovers;t.clovers=1;const hi2=t.shop.items.findIndex(i=>i.k==='horns');ok(!Dg.buy(t,hi2,0)&&t.clovers===1,'you cannot buy what you cannot afford');
 t.clovers=500;t.squad[0].atkB=DG_TUNE.boostMax;ok(!Dg.buy(t,hi2,0),'boosts stop at '+DG_TUNE.boostMax+' per cow');
 const ti=t.shop.items.findIndex(i=>i.k==='train');ok(Dg.buy(t,ti,0)&&t.squad[0].abUp===1,'training raises the ability level');
 ok(Dg.leave(t)&&t.stage==='map'&&t.floor===7,'leaving the shop moves on one floor');
}

sec('Rest');
{const {dg,run}=mkRun(['red','blue','green']);run.stage='rest';run.node={type:'rest'};run.squad.forEach(c=>c.hpf=.3);
 ok(Dg.rest(run,'heal')&&run.squad.every(c=>Math.abs(c.hpf-.6)<1e-9)&&run.floor===2,'rest heals 30% and moves on');
 run.stage='rest';run.node={type:'rest'};ok(Dg.rest(run,'train',1)&&run.squad[1].abUp===1,'rest can train an ability');
 run.stage='rest';run.squad[2].abUp=3;ok(!Dg.rest(run,'train',2)&&run.stage==='rest','a maxed ability cannot be trained further');ok(!Dg.rest(run,'nonsense')&&run.stage==='rest','unknown choices do nothing');
}

sec('Events');
{let broke=0,ran=0;
 for(const e of EVENTS)for(let oi=0;oi<e.opts.length;oi++)for(let seed=1;seed<=60;seed++){
  const {dg,run}=mkRun(['red','blue','green'],seed,{all:seed%2===0});dg.relics=RELIC_ORDER.slice(0,seed%7+2);
  run.stage='event';run.node={type:'event'};run.event={id:e.id,done:false,msg:''};run.clovers=e.opts[oi].need?60+seed*3:seed;run.squad.forEach((c,i)=>c.hpf=.2+.3*i);
  const c0=run.clovers;
  try{ok(Dg.eventPick(run,oi,dg),e.id+' option '+oi+' runs');ran++;
   if(!(run.event.done&&run.event.msg.length>5&&run.clovers>=0&&run.squad.every(c=>c.hpf>0&&c.hpf<=1)))broke++;
   ok(!Dg.eventPick(run,oi,dg),'an event only resolves once');
   Dg.leave(run);ok(run.stage==='map'||run.stage==='pick','leaving an event goes on');
   if(run.stage==='pick'){ok(Dg.choose(run,0)&&run.stage==='map','a relic from an event is added, then the run moves on')}
  }catch(err){broke++;console.log('  threw in',e.id,oi,err.message)}
 }
 ok(broke===0,'every event option leaves a sane run ('+broke+' problems in '+ran+')');
 const {dg,run}=mkRun(['red','blue']);run.stage='event';run.node={type:'event'};run.event={id:'goat',done:false,msg:''};run.clovers=0;ok(!Dg.eventPick(run,2,dg),'you cannot bet everything with nothing');ok(!Dg.leave(run),'you cannot walk out before choosing');
 const g1=mkRun(['red','blue'],11).run,g2=mkRun(['red','blue'],11).run;for(const g of [g1,g2]){g.stage='event';g.node={type:'event'};g.event={id:'goat',done:false,msg:''};g.clovers=40;g.floor=4}
 Dg.eventPick(g1,0,freshDg());Dg.eventPick(g2,0,freshDg());eq(g1.clovers,g2.clovers,'reloading cannot reroll an event outcome');
 {const goat=EVENTS.find(e=>e.id==='goat'),lab=(c,i,fl=1)=>Dg.val(goat.opts[i].label,{clovers:c,floor:fl}),need=(c,i)=>Dg.val(goat.opts[i].need,{clovers:c,floor:1});
  ok(/\b50\b/.test(lab(200,0))&&/\b100\b/.test(lab(200,1))&&/\b200\b/.test(lab(200,2)),'the Goat shows stakes of a quarter, half and all of 200 Clovers ('+[0,1,2].map(i=>lab(200,i))+')');
  ok(/\b25\b/.test(lab(100,0))&&/\b300\b/.test(lab(300,2)),'... and they follow what you carry, not a fixed 10 or 20');
  eq([need(200,0),need(200,1),need(7,0),need(7,1)],[50,100,2,4],'the stake is what a bet costs');
  for(const [c,i,frac] of [[200,0,.25],[200,1,.5],[37,0,.25],[37,1,.5]]){let win=0,lose=0;for(let seed=1;seed<=80;seed++){const {dg:d,run:g}=mkRun(['red','blue'],seed);g.stage='event';g.node={type:'event'};g.event={id:'goat',done:false,msg:''};g.clovers=c;g.floor=seed;Dg.eventPick(g,i,d);const bet=Math.max(1,Math.round(c*frac));if(g.clovers===c+bet)win++;else if(g.clovers===c-bet)lose++}ok(win+lose===80&&win>15&&lose>15,`a ${frac*100}% bet on ${c} Clovers wins or loses exactly the stake (${win} wins, ${lose} losses)`)}
  const w=mkRun(['red','blue']);w.run.stage='event';w.run.node={type:'event'};w.run.event={id:'well',done:false,msg:''};w.run.floor=60;w.run.clovers=500;const wl=Dg.val(EVENTS.find(e=>e.id==='well').opts[0].label,w.run);ok(/\b\d+/.test(wl)&&+wl.match(/\d+/)[0]>15,'the Wishing Well price grows with the floor ('+wl+')');
 }
 const seen=new Set();const rr=mkRun(['red','blue']).run;rr.clovers=100;for(let f=1;f<=12;f++){rr.floor=f;rr.stage='map';rr.nodes=[{type:'event',seed:1}];Dg.take(rr,0,freshDg());seen.add(rr.event.id)}ok(seen.size===6,'six different events come up before any repeats ('+seen.size+')');
 const poor=mkRun(['red','blue']).run;poor.clovers=3;const got=new Set();for(let f=1;f<=40;f++){poor.floor=f;poor.stage='map';poor.nodes=[{type:'event',seed:f*13}];Dg.take(poor,0,freshDg());got.add(poor.event.id)}ok(!got.has('goat')&&!got.has('well')&&got.size===4,'with 3 Clovers you never meet the Goat or the Well ('+[...got]+')');
}

sec('Relics in the engine');
{const SQ=(ids,o={})=>ids.map(id=>Object.assign({id,lv:10,star:0,fx:[]},o)),FOE=(n,o={})=>Array.from({length:n},(_,i)=>Object.assign({name:'Dummy'+i,emoji:'🎯',role:'bruiser',el:'neutral',ab:'',hp:5000,atk:1,spd:1},o));
 const B=(squad,foes,relics,seed=1,runUsed={})=>new Battle(squad,foes,seed,{relics,runUsed});
 // glass crown
 {const a=B(SQ(['red']),FOE(1),[]),b=B(SQ(['red']),FOE(1),['glass-crown']);near(b.units[0].atk,a.units[0].atk*1.5,'Glass Cannon Crown: +50% ATK');near(b.units[0].maxhp,a.units[0].maxhp*.7,'... and -30% max HP');near(b.units[0].hp,a.units[0].hp*.7,'... current HP too');ok(b.units[1].atk===a.units[1].atk&&b.units[1].maxhp===a.units[1].maxhp,'... enemies are untouched')}
 // hay bale
 {const a=B(SQ(['iron','red']),FOE(1),['hay-bale']),t=a.units[0],r=a.units[1];ok(t.shield&&Math.abs(t.shield.amt-.3*t.maxhp)<1e-9,'Hay Bale Armor: a Tank starts shielded');ok(!r.shield,'... a Bruiser does not');ok(a.events.some(e=>e.k==='status'&&e.s==='shield'),'... and the screen gets an event for it')}
 // rusty bucket
 {const a=B(SQ(['iron','red']),FOE(1),['rusty-bucket']);ok(a.units[0].rflect===.2&&!a.units[1].rflect,'Rusty Bucket: only the Metal cow reflects');
  const foe=a.units[2],hit=a.units[0];const hp0=foe.hp;a.hurt(foe,hit,100,{});ok(foe.hp<hp0&&Math.abs(hp0-foe.hp-20)<2,'... and it throws back about 20% ('+(hp0-foe.hp).toFixed(1)+' of 100)')}
 // cursed cowbell
 {const a=B(SQ(['red']),FOE(1),[]),b=B(SQ(['red']),FOE(1),['cursed-cowbell']);const d0=a.hurt(a.units[0],a.units[1],100,{}),d1=b.hurt(b.units[0],b.units[1],100,{});near(d1,d0*1.3,'Cursed Cowbell: +30% damage',1e-6);
  a.units[0].hp=10;b.units[0].hp=10;a.heal(null,a.units[0],40);b.heal(null,b.units[0],40);near(a.units[0].hp,50,'healing normally');near(b.units[0].hp,30,'Cursed Cowbell: healing is halved');
  const e=B(SQ(['red']),FOE(1),['cursed-cowbell']);e.units[1].hp=10;e.heal(null,e.units[1],40);near(e.units[1].hp,50,'... enemies still heal fully');
  const dot=B(SQ(['orange']),FOE(1),['cursed-cowbell']),dot0=B(SQ(['orange']),FOE(1),[]);for(const x of [dot,dot0]){x.applyEl(x.units[0],x.units[1],'fire');x.tick=9;}
  const f1=dot.units[1].hp,f0=dot0.units[1].hp;dot.step();dot0.step();ok(f1-dot.units[1].hp>(f0-dot0.units[1].hp)*1.25,'... burn damage is boosted too')}
 // second wind
 {const used={},a=B(SQ(['red','blue']),FOE(1),['second-wind'],1,used),u=a.units[0];a.hurt(null,u,1e9,{kind:'true',pierce:true});ok(u.alive&&Math.abs(u.hp-.3*u.maxhp)<1e-9,'Second Wind: a fainted cow gets up at 30% HP');ok(used['second-wind']===1,'... and it is marked used for the whole run');
  a.hurt(null,u,1e9,{kind:'true',pierce:true});ok(!u.alive,'... only once');const c=B(SQ(['red']),FOE(1),['second-wind'],1,used);c.hurt(null,c.units[0],1e9,{kind:'true',pierce:true});ok(!c.units[0].alive,'... it stays used in the next fight of the run');
  const d=B(SQ(['red']),FOE(1),[],1,{});d.hurt(null,d.units[0],1e9,{kind:'true',pierce:true});ok(!d.units[0].alive,'... and without the relic nothing happens')}
 // stampede boots: a cow with no ability so every action is a basic attack
 {const mk=r=>{const b=B(SQ(['red']),FOE(3),r);b.units[0].ab='';b.units[0].spd=60;let g=0;while(b.t<30&&g++<400)b.step();return b};const a=mk([]),b=mk(['stampede-boots']);
  const acts=b.events.filter(e=>e.k==='act'&&e.u===0),st=acts.filter(e=>e.ab==='stampede').length;ok(st>=2&&Math.abs(st-acts.length/4)<=1,'Stampede Boots: every 4th basic attack is a Stampede ('+st+' of '+acts.length+')');ok(!a.events.some(e=>e.k==='act'&&e.ab==='stampede'),'... never without the relic')}
 // steam engine
 {const a=B(SQ(['orange']),FOE(3),['steam-engine']),src=a.units[0],[f1,f2,f3]=[a.units[1],a.units[2],a.units[3]];a.status(f1,'chill',5);a.applyEl(src,f1,'fire');ok(a.has(f1,'stun')&&a.has(f2,'stun')&&a.has(f3,'stun'),'Steam Engine: Steam stuns the whole enemy row');
  const b=B(SQ(['orange']),FOE(3),[]);b.status(b.units[1],'chill',5);b.applyEl(b.units[0],b.units[1],'fire');ok(b.has(b.units[1],'stun')&&!b.has(b.units[2],'stun'),'... without it only the target')}
 // ghost pepper
 {const a=B(SQ(['orange']),FOE(3),['ghost-pepper']);a.applyEl(a.units[0],a.units[2],'fire');ok(a.has(a.units[1],'burn')&&a.has(a.units[2],'burn')&&a.has(a.units[3],'burn'),'Ghost Pepper: Burn spreads to both neighbours');
  const b=B(SQ(['orange']),FOE(3),[]);b.applyEl(b.units[0],b.units[2],'fire');ok(b.has(b.units[2],'burn')&&!b.has(b.units[1],'burn'),'... not without it')}
 // moo amplifier
 {const a=B(SQ(['purple','red']),FOE(1),['moo-amp']);a.cast(a.units[0],'moo-roar');ok(a.get(a.units[1],'atkUp').v===.4,'Moo Amplifier: +40% ATK');near(a.atkOf(a.units[1]),a.units[1].atk*1.4,'... which the engine applies',1e-9);
  const b=B(SQ(['purple','red']),FOE(1),[]);b.cast(b.units[0],'moo-roar');near(b.atkOf(b.units[1]),b.units[1].atk*1.2,'a normal Moo Roar is still +20%',1e-9);ok(a.get(a.units[1],'atkUp').until>b.get(b.units[1],'atkUp').until,'... and the amplified one lasts longer')}
 // overclocked udder
 {const a=B(SQ(['red']),FOE(1),['overclocked-udder']),b=B(SQ(['red']),FOE(1),[]);near(a.cdMult(a.units[0]),.75,'Overclocked Udder: cooldowns x0.75');near(b.cdMult(b.units[0]),1,'... normally x1');
  const d1=a.strike(a.units[0],a.units[1],1,{});const dd=b.strike(b.units[0],b.units[1],1,{});ok(d1===dd,'(ability hits are not weakened)');
  a.units[0].ab='';b.units[0].ab='';let na=0,nb=0;const ha=a.units[1].hp,hb=b.units[1].hp;a.act(a.units[0]);b.act(b.units[0]);ok(Math.abs((ha-a.units[1].hp)/(hb-b.units[1].hp)-.85)<.01,'... basic attacks hit for 85%')}
 // HP fraction, boosts, ability level
 {const a=B([{id:'red',lv:10,star:0,fx:[],hpf:.4,mhp:1.2,matk:1.15,abUp:2}],FOE(1),[]),n=B(SQ(['red']),FOE(1),[]);near(a.units[0].maxhp,n.units[0].maxhp*1.2,'+20% HP boost raises max HP',1);near(a.units[0].hp/a.units[0].maxhp,.4,'hpf sets current HP',1e-9);near(a.units[0].atk,+(n.units[0].atk*1.15).toFixed(1),'+15% ATK boost',.06);
  near(a.cdMult(a.units[0]),.84,'ability level 2: cooldown x0.84',1e-9);
  const x=B([{id:'red',lv:10,star:0,fx:[],abUp:3}],FOE(1),[]),y=B(SQ(['red']),FOE(1),[]);x.units[0].cd=0;y.units[0].cd=0;const hx=x.units[1].hp,hy=y.units[1].hp;x.act(x.units[0]);y.act(y.units[0]);ok((hx-x.units[1].hp)/(hy-y.units[1].hp)>1.4&&(hx-x.units[1].hp)/(hy-y.units[1].hp)<1.5,'ability level 3: +45% effect')}
 // determinism with relics
 {const all=RELIC_ORDER.slice(),mk=()=>fight(SQ(['fire','ice','iron'],{lv:20}),encounter(9,'fight',mulberry32(5)),42,{relics:all,auto:true});const a=mk(),b=mk();ok(JSON.stringify(a.events)===JSON.stringify(b.events),'a fight with every relic is exactly repeatable')}
 // the engine without relics is unchanged by all of this
 {const a=fight(SQ(['red','blue','green']),encounter(3,'fight',mulberry32(1)),9,{}),b=fight(SQ(['red','blue','green']),encounter(3,'fight',mulberry32(1)),9,{relics:[]});ok(JSON.stringify(a.events)===JSON.stringify(b.events),'no relics = the old engine')}
}

sec('The bosses');
{for(const [f,pass] of [[30,'diamond'],[60,'mirror'],[100,'fallen']]){const e=Dg.enemiesFor({type:'boss',seed:3},f);const boss=e.find(x=>x.boss);ok(boss&&boss.passive===pass&&boss.mech.length>10,`floor ${f} boss has ${pass} and explains it`)}
 const b=new Battle([{id:'red',lv:1,star:0,fx:[]}],[{name:'Boss',role:'tank',el:'neutral',ab:'',hp:1000,atk:1,spd:1,passive:'diamond',boss:true}],1);const d=b.hurt(b.units[0],b.units[1],900,{});ok(d<=150.0001,'Mud Armor caps a single hit at 15% of max HP ('+d.toFixed(0)+')');
 const gr=new Battle([{id:'red',lv:1,star:0,fx:[]}],[{name:'Gruber',role:'striker',el:'neutral',ab:'',hp:1000,atk:10,spd:10,passive:'fallen',boss:true}],1);const a0=gr.atkOf(gr.units[1]);gr.units[1].hp=200;near(gr.atkOf(gr.units[1]),a0*1.6,'Fed Up: +60% ATK below 25% HP',1e-9);
}

sec('A thousand bot runs: nothing crashes, every run ends');
{let n=0,stuck=0,crash=0,maxFloor=0;const rng=mulberry32(99);
 for(let i=0;i<300;i++){const r=Math.floor(rng()*6),pool=COWS.filter(c=>c.r===r&&!c.ex).map(c=>c.id),ids=[];while(ids.length<1+(i%3))ids.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
  try{const dg=freshDg(i%2===0);const rec=botRun(ids,i*7919+3,1+(i*13)%80,i%5,dg,newStats(),{roundtrip:i%3===0});n++;if(!rec||dg.run)stuck++;else maxFloor=Math.max(maxFloor,rec.depth)}catch(e){crash++;if(crash<4)console.log('  crash:',ids,e.message,e.stack.split('\n')[1])}}
 ok(crash===0&&stuck===0,`300 runs with 1 to 3 cows, all rarities, with and without saves between steps: ${n} finished, ${stuck} stuck, ${crash} crashed (deepest ${maxFloor})`);
}

console.log(`\n${pass} checks passed, ${fails.length} failed.`);
if(fails.length){console.log('\nFailed:\n  - '+fails.join('\n  - '));process.exit(1)}
