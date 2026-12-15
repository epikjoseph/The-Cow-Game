/* Cow Dungeon, milestones 3 to 5: the run, as pure logic.
   NO DOM, NO save data, NO Math.random, NO Date: every random choice comes from a seed and the clock is passed in,
   so a run (and the daily run) is reproducible and the whole thing can be played by a bot in Node (tools/simulate-run.js).
   Needs data.js, cowdata.js, combat.js and enemies.js loaded first. The screen lives in dungeonui.js.

   A run lives in S.dg.run:
     {v, seed, daily, floor, stage, squad[], relics[], used{}, clovers, nodes[], node, shop, event, pick, trail[], bosses[], seen[], stats{}}
     stage: map (choose a path; the shop can be opened from here without using up the floor: run.shopOpen) | fight | pick (choose a relic) | rest | event
   Meta progress lives next to it in S.dg: {best, runs, hay, hayAt, relics[] (unlocked), daily, dailyLast, bossKills{}, bellPaid, recap}.
   Flow:  Dg.start -> [Dg.take -> (fight: Dg.battle + Dg.fightDone) | shop | rest | event] -> Dg.advance -> ... -> Dg.end.
   Dg.end pays everything out in one go and returns a recap; the caller applies berries, tickets, bells and cows to the save. */

const DG_TUNE={
  hayMax:5, hayEvery:20*60*1000,            // Hay: 5 max, +1 every 20 minutes
  graze:.05, downHp:.15,                     // after a won fight living cows heal 5%; a cow that fainted gets back up at 15%
  cloverBase:5, cloverPerFloor:.6, eliteMult:1.8, bossMult:2.2, relicChance:.03,   // relicChance = plain fights that drop a relic (elites and bosses always do)
  eliteEvery:10,                             // a guaranteed Elite path shows up every 10th floor of an act (on top of the odd random one)
  restHeal:.3, bossHeal:.15, shopHeal:.3, abMax:3,
  berryBase:3, berryPer:1/25, dailyMult:1.5, // berries at the end of a run = depth x (3 + depth/25), x1.5 for the daily run
  relicPrice:100, relicPerFloor:3, healPrice:56, healPerFloor:2, boostPrice:24, boostPerFloor:1, trainMult:1.8, boostMax:5,
  skipFloors:10, skipPower:10,               // the Shortcut path: skips this many already cleared floors; its enemies have this many times the power (HP x ATK)
  nonEuclid:.15, emeraldDisc:.9
};

/* ---------- relics (milestone 4) ---------- */
/* unlock = the depth record needed. fits(squad) = true when this squad has a cow the relic works with (makes it likelier in offers). */
const RELICS={
  'hay-bale':{name:'Hay Bale Armor',emoji:'🌾',unlock:0,text:'Tanks start every fight with a shield worth 30% of their max HP for 10 seconds.',fits:s=>s.some(c=>cdata(c.id).role==='tank')},
  'moo-amp':{name:'Moo Amplifier',emoji:'📣',unlock:0,text:'Moo Roar triggers twice: its ATK bonus doubles (+40%) and lasts 2 seconds longer.',fits:s=>s.some(c=>cdata(c.id).ab==='moo-roar')},
  'rusty-bucket':{name:'Rusty Bucket',emoji:'🪣',unlock:0,text:'Metal cows reflect 20% of the damage they take.',fits:s=>s.some(c=>cdata(c.id).el==='metal')},
  'midas-touch':{name:'Midas Touch',emoji:'💰',unlock:0,text:'Cows with the Midas effect earn double Clovers.',fits:s=>s.some(c=>(c.fx||[]).includes('midas'))},
  'overclocked-udder':{name:'Overclocked Udder',emoji:'🥛',unlock:0,text:'Ability cooldowns are 25% shorter, but basic attacks are 15% weaker.'},
  'lucky-clover':{name:'Lucky Clover',emoji:'🍀',unlock:0,text:'Every shop offers one extra relic.'},
  'stampede-boots':{name:'Stampede Boots',emoji:'🥾',unlock:10,text:'Every 4th basic attack a cow makes is a free Stampede instead.'},
  'ghost-pepper':{name:'Ghost Pepper',emoji:'🌶️',unlock:10,text:'Burn also spreads to the enemies next to the one you set alight.',fits:s=>s.some(c=>['fire','cycle'].includes(cdata(c.id).el))},
  'steam-engine':{name:'Steam Engine',emoji:'🚂',unlock:30,text:'When Fire hits a Chilled enemy, the Steam stun hits the whole enemy row.',fits:s=>s.some(c=>cdata(c.id).el==='fire')&&s.some(c=>cdata(c.id).el==='ice')},
  'cursed-cowbell':{name:'Cursed Cowbell',emoji:'🔔',unlock:30,text:'All damage your cows deal is +30%, but all healing they receive is halved.'},
  'glass-crown':{name:'Glass Cannon Crown',emoji:'👑',unlock:60,text:'Your cows get +50% ATK but −30% max HP.'},
  'second-wind':{name:'Second Wind',emoji:'💨',unlock:60,text:'Once per run, a cow that faints gets back up at 30% HP.'}
};
const RELIC_ORDER=Object.keys(RELICS);

/* ---------- nodes ---------- */
const NODE={
  fight:{name:'Fight',emoji:'⚔️',text:'Enemies stand in your way. Win for Clovers and a very small chance at a relic.'},
  elite:{name:'Elite',emoji:'💀',text:'A tougher fight. Win and you always get to pick a relic.'},
  shop:{name:'Shop',emoji:'🛒',text:'Spend Clovers on relics, healing or a boost for one cow. Open from the map on every floor.'},
  rest:{name:'Rest',emoji:'🏕️',text:'Heal your herd, or train one cow\'s ability for the rest of the run.'},
  event:{name:'Event',emoji:'❓',text:'Something strange on the path. A risk, a reward, or both.'},
  boss:{name:'Boss',emoji:'👑',text:'The boss of this part of the farm. Win and you pick a relic.'}
};
NODE.skip={name:'Shortcut',emoji:'\u23E9',text:`Skip ${DG_TUNE.skipFloors} floors you have already cleared. The enemies are ${DG_TUNE.skipPower}x as powerful. Pays the Clovers of all ${DG_TUNE.skipFloors} floors, and the floors count towards your berries. No relics.`};
const NODE_W={fight:5,elite:.15,rest:.3,event:.6};   // the shop is no longer a path: it is always open from the map (Dg.openShop)
   // elites are mostly the scheduled ones (DG_TUNE.eliteEvery); heals (rest nodes) are rarer than they were
/* the three act bosses give a first-time reward: an Epic pull ticket and a cow only the Dungeon hands out */
const BOSS_COW={mudlord:'hollow-mudlord',thistle:'thistle-queen',gruber:'prize-heifer'};
const BOSS_NAME={mudlord:'Hollow Mudlord',thistle:'Thistle Queen',gruber:'Old Man Gruber'};

/* ---------- events (milestone 4) ----------
   go(x) gets x = {run, rng, dg, hurt(p), heal(p), cow(), relicOffer()} and returns the message to show.
   An option with need: N is disabled below N Clovers. The rng is seeded from the node and the option, so reloading never rerolls an outcome. */
/* Event amounts scale with the floor, so a flat "15 Clovers" is not pocket change on floor 70. dgSc(run, n) = n as it is worth on floor 1, grown at the same rate as a fight's Clover payout.
   An option's label and need, and an event's min, may be a plain value or a function of the run, so the screen can show the real amount. */
const dgSc=(run,n)=>Math.max(1,Math.round(n*(DG_TUNE.cloverBase+DG_TUNE.cloverPerFloor*run.floor)/(DG_TUNE.cloverBase+DG_TUNE.cloverPerFloor)));
const dgBet=(run,p)=>Math.max(1,Math.round(run.clovers*p));      // the Goat's stakes are shares of what you are carrying
const dgWell=run=>dgSc(run,15);
const dgGoat=p=>x=>{const n=dgBet(x.run,p);return x.rng()<.5?(x.run.clovers+=n,`The goat groans. You win ${n} Clovers.`):(x.run.clovers-=n,`The beans say no. You lose ${n} Clovers.`)};
const EVENTS=[
 {id:'goat',min:run=>dgSc(run,10),name:'Gambling Goat',emoji:'🐐',text:'A goat in a tiny waistcoat rattles a cup of beans. "Double or nothing, friend? Name your stake."',opts:[
  {label:run=>`Bet a quarter (${dgBet(run,.25)} Clovers)`,need:run=>dgBet(run,.25),go:dgGoat(.25)},
  {label:run=>`Bet half (${dgBet(run,.5)} Clovers)`,need:run=>dgBet(run,.5),go:dgGoat(.5)},
  {label:run=>`Bet everything (${run.clovers} Clovers)`,risky:1,need:1,go:x=>{const n=x.run.clovers;return x.rng()<.5?(x.run.clovers+=n,`Jackpot! Your ${n} Clovers become ${n*2}.`):(x.run.clovers=0,`The goat grins. All ${n} Clovers are gone.`)}},
  {label:'Walk away',go:()=>'You tip your hat and leave. The goat shrugs.'}]},
 {id:'trough',name:'Cursed Trough',emoji:'🪵',text:'The water in this trough glows faintly green. It smells like a bad decision.',opts:[
  {label:'Drink deeply',go:x=>{x.heal(.5);const c=x.cow();c.cur++;return `Everyone feels wonderful, but ${BY[c.id].name.replace(' cow','')} cow feels hollow. Its max HP is 15% lower for the rest of the run.`}},
  {label:'Leave it',go:()=>'You wisely keep walking.'}]},
 {id:'scarecrow',name:"Scarecrow's Bargain",emoji:'🎃',text:'"Spare a little blood and I will spare you a little luck," it rasps, though it has no mouth.',opts:[
  {label:'Bleed for a relic',go:x=>{x.hurt(.3);x.relicOffer();return 'Your cows lose 30% of their max HP. The scarecrow holds out three trinkets.'}},
  {label:'Decline',go:()=>'The scarecrow slumps back into the field.'}]},
 {id:'mushroom',name:'Mushroom Ring',emoji:'🍄',text:'A perfect circle of red mushrooms. Several cows are already drooling.',opts:[
  {label:'Eat a red one',go:x=>{const r=x.rng(),c=x.cow(),n=BY[c.id].name.replace(' cow','');
    if(r<.4){c.atkB++;return `${n} cow bellows and bulges. +15% ATK for the rest of the run.`}
    if(r<.65){c.hpB++;return `${n} cow feels sturdy. +20% max HP for the rest of the run.`}
    if(r<.85){x.hurt(.2);return 'Oh no. Everyone has a stomach ache and loses 20% max HP.'}
    const g=dgSc(x.run,15);x.run.clovers+=g;return `A mushroom turns out to be a bag of ${g} Clovers. Lucky.`}},
  {label:'Walk around it',go:()=>'You walk around the ring. Boring, but safe.'}]},
 {id:'calf',name:'Lost Calf',emoji:'🐮',text:'A tiny calf bawls beside the path. Fox tracks circle it.',opts:[
  {label:'Carry it home',go:x=>x.rng()<.65?(x.heal(.2),x.run.clovers+=dgSc(x.run,10),`Its mother is grateful. Everyone heals 20% and you get ${dgSc(x.run,10)} Clovers.`):(x.hurt(.2),'It was a trap! Foxes burst from the grass. Everyone loses 20% max HP.')},
  {label:'Leave it',go:()=>'You hope it finds its way. It probably will.'}]},
 {id:'well',min:dgWell,name:'Wishing Well',emoji:'⛲',text:'Coins glitter at the bottom. A bucket hangs from a rope.',opts:[
  {label:run=>`Toss in ${dgWell(run)} Clovers`,need:dgWell,go:x=>{x.run.clovers-=dgWell(x.run);const r=x.rng();
    if(r<.45){const c=x.run.squad.filter(k=>k.abUp<DG_TUNE.abMax);if(c.length){const k=c[Math.floor(x.rng()*c.length)];k.abUp++;return `The well glows. ${BY[k.id].name.replace(' cow','')} cow's ability is now level ${k.abUp}.`}x.heal(.2);return 'The well glows and heals everyone 20%.'}
    if(r<.75){x.relicOffer();return 'The well hums and offers three relics.'}
    return 'The well stays silent. Your Clovers sink out of sight.'}},
  {label:'Drink from the bucket',go:x=>{const c=x.run.squad.slice().sort((a,b)=>a.hpf-b.hpf)[0];c.hpf=1;return `${BY[c.id].name.replace(' cow','')} cow drinks and is fully healed.`}},
  {label:'Walk on',go:()=>'You leave the well to its secrets.'}]}
];

const Dg={
  /* ----- seeds ----- */
  hash(...a){let h=2166136261>>>0;const s=a.join('|');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0},
  rng(...a){return mulberry32(Dg.hash(...a))},
  dailySeed(today){return Dg.hash('daily',today)},

  /* ----- Hay (milestone 5): 5 max, +1 every 20 minutes, also while the game is closed ----- */
  hay(dg,now){
    const M=DG_TUNE.hayMax,E=DG_TUNE.hayEvery;
    dg.hay=Math.max(0,Math.min(M,Math.floor(+dg.hay)||0));
    if(!(dg.hayAt>0)||dg.hayAt>now)dg.hayAt=now;                       // first visit, or the clock was set backwards
    if(dg.hay>=M){dg.hayAt=now;return dg.hay}
    const n=Math.floor((now-dg.hayAt)/E);
    if(n>0){dg.hay=Math.min(M,dg.hay+n);dg.hayAt+=n*E;if(dg.hay>=M)dg.hayAt=now}
    return dg.hay;
  },
  hayIn(dg,now){return dg.hay>=DG_TUNE.hayMax?0:Math.max(0,DG_TUNE.hayEvery-(now-dg.hayAt))},

  /* ----- unlocks (milestone 5): the relic pool grows with the depth record ----- */
  unlock(dg){
    const had=new Set(dg.relics=(Array.isArray(dg.relics)?dg.relics:[]).filter(id=>RELICS[id])),fresh=[];
    for(const id of RELIC_ORDER)if(!had.has(id)&&dg.best>=RELICS[id].unlock){dg.relics.push(id);if(RELICS[id].unlock>0)fresh.push(id)}
    return fresh;
  },

  /* ----- squad as the engine wants it ----- */
  entries(run){return run.squad.map(c=>({id:c.id,lv:c.lv,star:c.star,fx:c.fx,hpf:c.hpf,abUp:c.abUp,mhp:Math.max(.3,(1+.2*c.hpB)*(1-.15*c.cur)),matk:1+.15*c.atkB}))},
  enemiesFor(node,floor){
    if(node.type==='skip'){const k=Math.sqrt(DG_TUNE.skipPower);      // power = HP x ATK, so each one grows by the square root
      return encounter(floor,'fight',mulberry32((node.seed^0x9e3779b9)>>>0)).map(e=>Object.assign(e,{hp:Math.round(e.hp*k),atk:+(e.atk*k).toFixed(1)}))}
    return encounter(floor,node.type==='elite'?'elite':node.type==='boss'?'boss':'fight',mulberry32((node.seed^0x9e3779b9)>>>0));
  },
  /* the Battle for the node the run is standing on. runUsed is a copy: it is only committed in fightDone */
  battle(run,o={}){return new Battle(Dg.entries(run),Dg.enemiesFor(run.node,run.floor),run.node.seed,Object.assign({relics:run.relics,runUsed:Object.assign({},run.used)},o))},

  /* ----- starting a run ----- */
  canStart(dg,now,today,daily){
    if(dg.run)return 'A run is already going.';
    if(daily)return dg.daily===today?'You already did today\'s daily run.':'';
    return Dg.hay(dg,now)>=1?'':'No Hay left.';
  },
  start(dg,cows,ids,seed,daily,now,today){
    const err=Dg.canStart(dg,now,today,daily);if(err)return {err};
    ids=ids.filter((id,i)=>BY[id]&&cows[id]&&ids.indexOf(id)===i).slice(0,3);
    if(!ids.length)return {err:'Pick at least one cow.'};
    Dg.unlock(dg);
    if(daily)dg.daily=today;else dg.hay--;
    const run={v:1,seed:seed>>>0,daily:!!daily,best:dg.best||0,floor:1,stage:'map',
      squad:ids.map(id=>({id,lv:cows[id].lv,star:cows[id].star,fx:(cows[id].fx||[]).slice(),hpf:1,abUp:0,hpB:0,atkB:0,cur:0})),
      relics:[],used:{},clovers:0,nodes:[],node:null,shop:null,shopOpen:false,heals:0,event:null,pick:null,trail:[],bosses:[],seen:[],
      stats:{fights:0,clovers:0,relics:0}};
    run.nodes=Dg.choices(run);dg.run=run;return {run};
  },

  /* ----- the map: every floor offers 1 to 3 paths. Acts are floors 1-30, 31-60 and 61-100 (then endless acts of 10), the last floor of an act is its boss ----- */
  /* an event's min or an option's need/label can be a number or a function of the run */
  val(v,run){return typeof v==='function'?v(run):v},
  /* the rolled paths, plus the Shortcut when every floor it jumps over is within the depth record the run started with */
  canSkip(run){return run.floor+DG_TUNE.skipFloors-1<=(run.best||0)},
  choices(run){const n=Dg.paths(run);if(Dg.canSkip(run))n.push({type:'skip',seed:Dg.hash(run.seed,'skip',run.floor)});return n},
  paths(run){
    const f=run.floor,r=Dg.rng(run.seed,'map',f),sp=actSpan(f),pos=f-sp.start+1,last=sp.end-sp.start+1;
    const mk=(t,i)=>({type:t,seed:Dg.hash(run.seed,'node',f,i)});
    if(isBossFloor(f))return [mk('boss',0)];
    /* how many paths a floor has is rolled, never forced: 1 path 25%, 2 paths 50%, 3 paths 25% (the boss floor has just the boss) */
    const roll=r(),want=roll<.25?1:roll<.75?2:3;
    if(pos===1)return Array.from({length:want},(_,i)=>mk('fight',i));      // the first floor of an act: only fights (different enemies)
    const allowed=t=>t==='fight'||(t==='elite'&&pos>=4)||(t==='event'&&pos>=2)||(t==='rest'&&pos>=3);
    const pool=Object.keys(NODE_W).filter(allowed),n=want,types=[];
    while(types.length<n){
      const left=pool.filter(t=>t==='fight'||!types.includes(t));   /* fights can show twice (different enemies), so a rest or event is no longer forced into every 3-path floor */
      let x=r()*left.reduce((a,t)=>a+NODE_W[t],0),pick=left[left.length-1];
      for(const t of left){x-=NODE_W[t];if(x<0){pick=t;break}}
      types.push(pick);
    }
    const combat=t=>t==='fight'||t==='elite';
    if(pos<=last-2&&!types.some(combat))types[Math.floor(r()*types.length)]='fight';   // there is always something to fight, so Clovers keep coming
    /* the scheduled Elite: every eliteEvery-th floor of an act one of the paths is an Elite (you can still walk around it) */
    if(pos%DG_TUNE.eliteEvery===0&&pos<=last-2&&!types.includes('elite')){
      let i=types.findIndex(t=>t==='event'||t==='rest');if(i<0)i=types.length-1;types[i]='elite';
    }
    if(pos===last-1&&!types.includes('rest')){                                     // the floor before a boss always has a Rest
      let i=types.findIndex(t=>!combat(t));if(i<0)i=types.indexOf('elite');if(i<0)i=types.length-1;types[i]='rest';
    }
    return types.map((t,i)=>mk(t,i));
  },
  preview(node,floor){return ['fight','elite','boss','skip'].includes(node.type)?Dg.enemiesFor(node,floor):[]},

  /* choosing a path */
  take(run,i,dg){
    const node=run.nodes[i];if(run.stage!=='map'||!node||run.shopOpen)return false;
    run.node=node;run.nodes=[];
        if(node.type==='rest')run.stage='rest';
    else if(node.type==='event'){
      const r=Dg.rng(run.seed,'event',run.floor);const can=e=>!e.min||run.clovers>=Dg.val(e.min,run);      // no point meeting the Goat or the Well with empty pockets
      let pool=EVENTS.filter(e=>can(e)&&!run.seen.includes(e.id));if(!pool.length){run.seen=run.seen.filter(id=>!can(EVENTS.find(e=>e.id===id)));pool=EVENTS.filter(can)}
      const e=pool[Math.floor(r()*pool.length)];run.seen.push(e.id);run.event={id:e.id,done:false,msg:''};run.stage='event';
    }else run.stage='fight';
    return true;
  },
  advance(run){
    const wasBoss=run.node&&run.node.type==='boss';
    if(wasBoss)Dg.healAll(run,DG_TUNE.bossHeal);
    run.trail.push(run.node?run.node.type:'fight');if(run.trail.length>40)run.trail.shift();
    run.floor+=run.node&&run.node.type==='skip'?DG_TUNE.skipFloors:1;run.node=null;run.shop=null;run.shopOpen=false;run.event=null;run.pick=null;run.stage='map';run.nodes=Dg.choices(run);
  },
  healAll(run,p){for(const c of run.squad)c.hpf=Math.min(1,c.hpf+p)},
  hurtAll(run,p){for(const c of run.squad)c.hpf=Math.min(c.hpf,Math.max(.1,c.hpf-p))},

  /* ----- fights ----- */
  clovers(run,kind,floor=run.floor){
    if(kind==='skip'){let s=0;for(let i=0;i<DG_TUNE.skipFloors;i++)s+=Dg.clovers(run,'fight',floor+i);return s}      // a plain fight's pay for every floor skipped
    let n=DG_TUNE.cloverBase+DG_TUNE.cloverPerFloor*floor;
    if(kind==='elite')n*=DG_TUNE.eliteMult;if(kind==='boss')n*=DG_TUNE.bossMult;
    let m=0;for(const c of run.squad)if((c.fx||[]).includes('midas'))m+=2+Math.floor(c.star/3);
    if(run.relics.includes('midas-touch'))m*=2;
    n+=m;if(run.squad.some(c=>cdata(c.id).passive==='emerald'))n*=1.25;
    return Math.round(n);
  },
  /* the fight is over: carry HP, pay Clovers, maybe offer a relic. Returns a summary for the screen. */
  fightDone(run,b,dg){
    const kind=run.node.type,sum={win:b.win,kind,clovers:0,relicOffer:false,t:Math.round(b.t*10)/10,hp:[]};
    Object.assign(run.used,b.runUsed);run.stats.fights++;
    run.squad.forEach((c,i)=>{const u=b.units[i];if(!u)return;c.hpf=u.alive?Math.min(1,u.hp/u.maxhp+(b.win?DG_TUNE.graze:0)):DG_TUNE.downHp;sum.hp.push(c.hpf)});
    if(!b.win){run.stage='over';return sum}
    sum.clovers=Dg.clovers(run,kind)+b.clovers;run.clovers+=sum.clovers;run.stats.clovers+=sum.clovers;
    if(kind==='boss'){const id=bossOf(run.floor);if(!run.bosses.includes(id))run.bosses.push(id);sum.boss=id}
    const r=Dg.rng(run.seed,'reward',run.floor);
    if(kind==='skip')sum.skipped=DG_TUNE.skipFloors;                 // the Shortcut never drops a relic
    else if(kind==='elite'||kind==='boss'||r()<DG_TUNE.relicChance){const o=Dg.offer(run,dg,kind,r);sum.relicOffer=o===true;if(o==='clovers')sum.fallback=dgSc(run,20)}
    if(run.pick)run.stage='pick';else Dg.advance(run);
    return sum;
  },

  /* ----- relics: pick 1 of 3 (offers lean towards what your squad can use) ----- */
  weight(run,id){const R=RELICS[id];return R.fits?(R.fits(run.squad)?5:1):2.5},
  offerList(run,dg,n,r){
    const pool=(dg.relics||[]).filter(id=>RELICS[id]&&!run.relics.includes(id)),out=[];
    while(out.length<n&&pool.length){const w=pool.map(id=>Dg.weight(run,id));let x=r()*w.reduce((a,b)=>a+b,0),i=0;for(;i<pool.length-1;i++){x-=w[i];if(x<0)break}out.push(pool.splice(i,1)[0])}
    return out;
  },
  /* sets run.pick and returns true; if every relic is already owned you get 20 Clovers instead and this returns 'clovers' */
  offer(run,dg,from,r){
    const opts=Dg.offerList(run,dg,3,r);
    if(!opts.length){run.clovers+=dgSc(run,20);return 'clovers'}
    run.pick={opts,from};return true;
  },
  choose(run,i){
    if(run.stage!=='pick'||!run.pick||!run.pick.opts[i])return false;
    run.relics.push(run.pick.opts[i]);run.stats.relics++;run.pick=null;
    Dg.advance(run);return true;
  },

  /* ----- shop ----- */
  discount(run){
    const ne=run.squad.reduce((a,c)=>a+((c.fx||[]).includes('noneuc')?1:0),0),em=run.squad.some(c=>cdata(c.id).passive==='emerald');
    return Math.max(.4,(1-DG_TUNE.nonEuclid*ne)*(em?DG_TUNE.emeraldDisc:1));
  },
  /* the shop is permanent: open it from the map on any floor. Its stock is rolled once per floor (and kept while you stay on that floor), and visiting it never uses up the floor.
     Fresh Hay gets 15% dearer every time you buy it in a run, so a shop on every floor is not a free full heal on every floor. */
  openShop(run,dg){
    if(run.stage!=='map'||run.shopOpen)return false;
    if(!run.shop||run.shop.floor!==run.floor)run.shop=Dg.shopFor(run,dg);
    run.shopOpen=true;return true;
  },
  shopFor(run,dg){
    const r=Dg.rng(run.seed,'shop',run.floor),d=Dg.discount(run),f=run.floor,T=DG_TUNE,P=base=>Math.max(1,Math.ceil(base*d));
    const items=Dg.offerList(run,dg,1+(run.relics.includes('lucky-clover')?1:0),r).map(id=>({k:'relic',id,price:P(T.relicPrice+T.relicPerFloor*f),sold:false}));
    items.push({k:'heal',price:P((T.healPrice+T.healPerFloor*f)*(1+.15*(run.heals||0))),sold:false});
    items.push({k:'feed',price:P(T.boostPrice+T.boostPerFloor*f),sold:false});
    items.push({k:'horns',price:P(T.boostPrice+T.boostPerFloor*f),sold:false});
    items.push({k:'train',price:P((T.boostPrice+T.boostPerFloor*f)*T.trainMult),sold:false});
    return {items,disc:d,floor:f};
  },
  needsTarget(it){return it.k==='feed'||it.k==='horns'||it.k==='train'},
  /* a boost can be bought at most 5 times per cow, an ability can be trained to level 3 */
  canTarget(run,it,t){const c=run.squad[t];if(!c)return false;return it.k==='feed'?c.hpB<DG_TUNE.boostMax:it.k==='horns'?c.atkB<DG_TUNE.boostMax:c.abUp<DG_TUNE.abMax},
  buy(run,i,target){
    const it=run.shopOpen&&run.shop&&run.shop.items[i];if(!it||it.sold||run.clovers<it.price)return false;
    if(Dg.needsTarget(it)&&!Dg.canTarget(run,it,target))return false;
    if(it.k==='relic'&&run.relics.includes(it.id))return false;
    run.clovers-=it.price;it.sold=true;
    if(it.k==='relic'){run.relics.push(it.id);run.stats.relics++}
    if(it.k==='heal'){Dg.healAll(run,DG_TUNE.shopHeal);run.heals=(run.heals||0)+1}
    if(it.k==='feed')run.squad[target].hpB++;
    if(it.k==='horns')run.squad[target].atkB++;
    if(it.k==='train')run.squad[target].abUp++;
    return true;
  },

  /* ----- rest ----- */
  rest(run,choice,target){
    if(run.stage!=='rest')return false;
    if(choice==='heal')Dg.healAll(run,DG_TUNE.restHeal);
    else if(choice==='train'){const c=run.squad[target];if(!c||c.abUp>=DG_TUNE.abMax)return false;c.abUp++}
    else return false;
    Dg.advance(run);return true;
  },

  /* ----- events ----- */
  eventOf(run){return run.event&&EVENTS.find(e=>e.id===run.event.id)},
  eventPick(run,i,dg){
    const e=Dg.eventOf(run),o=e&&e.opts[i];if(run.stage!=='event'||!o||run.event.done)return false;
    if(o.need&&run.clovers<Dg.val(o.need,run))return false;
    const rng=Dg.rng(run.seed,'event',run.floor,i);
    const x={run,rng,dg,hurt:p=>Dg.hurtAll(run,p),heal:p=>Dg.healAll(run,p),cow:()=>run.squad[Math.floor(rng()*run.squad.length)],
      relicOffer:()=>{const v=Dg.offer(run,dg,'event',rng);if(v==='clovers')x.fell=1;return v}};
    run.event.msg=o.go(x)+(x.fell?` You already own every relic, so you get ${dgSc(run,20)} Clovers instead.`:'');run.event.done=true;return true;
  },
  /* leave an event or the shop: goes to a relic pick first if one is waiting */
  leave(run){
    if(run.stage==='event'){if(!run.event.done)return false;if(run.pick){run.stage='pick';return true}Dg.advance(run);return true}
    if(run.shopOpen){run.shopOpen=false;return true}      // leaving the shop goes back to the same map: the floor is not skipped
    return false;
  },

  /* ----- the end of a run (milestone 5): everything is paid out here, once ----- */
  depth(run){return Math.max(0,run.floor-1)},
  berries(depth,daily){return Math.round(depth*(DG_TUNE.berryBase+depth*DG_TUNE.berryPer)*(daily?DG_TUNE.dailyMult:1))},
  end(dg,run,today){
    const depth=Dg.depth(run),prev=dg.best,rec={depth,prevBest:prev,daily:run.daily,berries:Dg.berries(depth,run.daily),tickets:0,bells:0,cows:[],bosses:[],newBest:false,unlocked:[],
      relics:run.relics.slice(),clovers:run.stats.clovers,fights:run.stats.fights,squad:run.squad.map(c=>c.id)};
    if(depth>dg.best){dg.best=depth;rec.newBest=true}
    const tiers=Math.floor(dg.best/10);if(tiers>(dg.bellPaid||0)){rec.bells=tiers-(dg.bellPaid||0);dg.bellPaid=tiers}
    dg.bossKills=dg.bossKills&&typeof dg.bossKills==='object'?dg.bossKills:{};
    for(const b of run.bosses){rec.bosses.push(b);if(!dg.bossKills[b]){dg.bossKills[b]=1;rec.tickets++;if(BOSS_COW[b])rec.cows.push(BOSS_COW[b])}}
    rec.unlocked=Dg.unlock(dg);
    dg.runs=(dg.runs||0)+1;if(run.daily)dg.dailyLast={day:today||'',depth};
    dg.run=null;dg.recap=rec;return rec;
  },

  /* ----- loading a save: keep a good run, drop a broken one ----- */
  clean(run){
    if(!run||typeof run!=='object'||run.v!==1||!Array.isArray(run.squad)||!run.squad.length||run.squad.length>3)return null;
    if(!['map','fight','pick','shop','rest','event','over'].includes(run.stage))return null;
    const oldShop=run.stage==='shop';    // saves from before the permanent shop: back to the map of that floor, nothing skipped
    const num=(v,d,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(+v)?+v:d));
    run.squad=run.squad.filter(c=>c&&BY[c.id]);if(!run.squad.length)return null;
    for(const c of run.squad){c.lv=num(c.lv,1,1,1e6);c.star=num(c.star,0,0,10);c.fx=Array.isArray(c.fx)?c.fx:[];c.hpf=num(c.hpf,1,.01,1);c.abUp=num(c.abUp,0,0,DG_TUNE.abMax);c.hpB=num(c.hpB,0,0,99);c.atkB=num(c.atkB,0,0,99);c.cur=num(c.cur,0,0,99)}
    run.seed=num(run.seed,1,0,4294967295)>>>0;run.floor=Math.floor(num(run.floor,1,1,9999));run.best=Math.floor(num(run.best,0,0,9999));run.clovers=Math.floor(num(run.clovers,0,0,1e9));
    run.relics=(Array.isArray(run.relics)?run.relics:[]).filter(id=>RELICS[id]);run.used=run.used&&typeof run.used==='object'?run.used:{};
    for(const k of ['trail','bosses','seen','nodes'])if(!Array.isArray(run[k]))run[k]=[];
    run.stats=Object.assign({fights:0,clovers:0,relics:0},run.stats&&typeof run.stats==='object'?run.stats:{});
    run.heals=Math.floor(num(run.heals,0,0,999));
    if(oldShop){run.stage='map';run.node=null;run.shop=null;run.nodes=[]}
    run.nodes=run.nodes.filter(n=>n&&n.type).map(n=>n.type==='shop'?{type:'fight',seed:n.seed}:n);
    if(run.stage==='map'&&!run.nodes.length)run.nodes=Dg.choices(run);
    run.shopOpen=!!run.shopOpen&&run.stage==='map'&&!!run.shop&&Array.isArray(run.shop.items);
    if(['fight','rest','event'].includes(run.stage)&&!(run.node&&run.node.type))return null;
    if(run.stage==='event'&&!Dg.eventOf(run))return null;
    if(run.stage==='pick'&&!(run.pick&&Array.isArray(run.pick.opts)&&run.pick.opts.length))return null;
    return run;
  }
};
