/* Cow Dungeon, milestone 1: enemies and floor scaling. Data and pure helpers only (no DOM, no save).
   Enemies use the same role / element / ability libraries as cows (cowdata.js), so combat.js has one ruleset.
   Placeholder art is an emoji; real sprites come in milestone 6. Every number is a starting point for tools/simulate.js. */

const ENEMY={
  crow:{name:'Crow', emoji:'🐦‍⬛', role:'striker', el:'air', ab:'scatter-zap'},
  rat:{name:'Rat', emoji:'🐀', role:'bruiser', el:'neutral', ab:'headbutt'},
  fox:{name:'Fox', emoji:'🦊', role:'striker', el:'fire', ab:'ignite'},
  scarecrow:{name:'Scarecrow', emoji:'🎃', role:'tank', el:'nature', ab:'taunt'},
  raccoon:{name:'Raccoon', emoji:'🦝', role:'controller', el:'shadow', ab:'cow-pat'},
  snake:{name:'Snake', emoji:'🐍', role:'controller', el:'nature', ab:'poison-spit'},
  hawk:{name:'Hawk', emoji:'🦅', role:'striker', el:'air', ab:'hoof-kick'},
  sprinkler:{name:'Sprinkler', emoji:'💦', role:'controller', el:'water', ab:'soak-splash'},
  tractor:{name:'Tractor', emoji:'🚜', role:'tank', el:'metal', ab:'iron-hide'},
  harvester:{name:'Harvester', emoji:'🌾', role:'striker', el:'metal', ab:'stampede'},
  farmer:{name:'Farmer', emoji:'👨‍🌾', role:'bruiser', el:'neutral', ab:'stampede'},
  /* bosses: each borrows one passive from the cow library as its own mechanic (milestone 3) */
  mudlord:{name:'Hollow Mudlord', emoji:'🟤', role:'tank', el:'earth', ab:'quake', boss:1, passive:'diamond', mech:'Mud Armor: no single hit can take more than 15% of its max HP.'},
  thistle:{name:'Thistle Queen', emoji:'🌿', role:'controller', el:'nature', ab:'poison-spit', boss:1, passive:'mirror', mech:'Thorns: 10% of the damage her team takes is thrown back at the attacker.'},
  gruber:{name:'Old Man Gruber', emoji:'🧓', role:'striker', el:'neutral', ab:'meteor', boss:1, passive:'fallen', mech:'Fed Up: below 25% HP he gets +60% ATK and +20% SPD.'}
};
/* The run is three acts: floors 1 to 30, 31 to 60 and 61 to 100. The act bosses stand on floors 30, 60 and 100.
   After floor 100 the run goes on as an endless act with a boss every 10 floors (110, 120, ...) that cycle in the same order. */
const ACT_POOL=[['crow','rat','fox','scarecrow'],['crow','rat','fox','raccoon','snake','hawk','sprinkler'],['fox','raccoon','snake','hawk','sprinkler','tractor','harvester','farmer']];
const ACT_NAME=['Muddy Hollow','Thistle Ranch',"Old Man Gruber's Farm"];
const ACT_BOSS=['mudlord','thistle','gruber'];
const ACT_START=[1,31,61], ACT_LAST=[30,60,100], END_BOSS_EVERY=10;
const actOf=f=>f<=30?0:f<=60?1:2;
/* where the act that floor f belongs to starts and ends (the endless part is cut into acts of 10 floors) */
const actSpan=f=>f<=100?{start:ACT_START[actOf(f)],end:ACT_LAST[actOf(f)]}:{start:100+Math.floor((f-101)/END_BOSS_EVERY)*END_BOSS_EVERY+1,end:100+Math.ceil((f-100)/END_BOSS_EVERY)*END_BOSS_EVERY};
const isBossFloor=f=>f===30||f===60||f===100||(f>100&&(f-100)%END_BOSS_EVERY===0);
const bossOf=f=>f<=30?ACT_BOSS[0]:f<=60?ACT_BOSS[1]:f<=100?ACT_BOSS[2]:ACT_BOSS[(Math.ceil((f-100)/END_BOSS_EVERY)-1)%3];
/* the next boss floor at or after f (used by the practice arena) */
const bossFloorFrom=f=>f<=30?30:f<=60?60:f<=100?100:100+Math.ceil((f-100)/END_BOSS_EVERY)*END_BOSS_EVERY;

/* power budget of a floor. The curve is the old 24-floor curve stretched over 100 floors: floor 1 is about a level 1 Uncommon,
   floor 30 matches the old floor 8, floor 60 the old floor 16 and floor 100 the old floor 24 (about a level 1 Mythic).
   Past floor 100 stats grow 3% per floor. */
const ENEMY_TUNE={start:8, step:2.2, endless:1.03, hp:1, atk:1, late:.8};
/* Over 100 floors a squad piles up boosts, trainings and relics that the old 24 floors never gave it, so enemy hp and atk also get a late-game kicker: x1 on floor 1, x1.2 on floor 50, x1.8 on floor 100. */
const lateMult=f=>1+ENEMY_TUNE.late*Math.pow(Math.min(f,100)/100,2);
const oldFloor=f=>f<=30?1+(f-1)*7/29:f<=60?8+(f-30)*8/30:16+(f-60)*8/40;
const floorBudget=f=>f<=100?ENEMY_TUNE.start+ENEMY_TUNE.step*(oldFloor(f)-1):(ENEMY_TUNE.start+ENEMY_TUNE.step*23)*Math.pow(ENEMY_TUNE.endless,f-100);

function enemySpec(id,floor,kind='fight'){
  const t=ENEMY[id],r=ROLE[t.role],b=floorBudget(floor),bs=Math.min(b,floorBudget(100));
  const lm=lateMult(floor);let hp=b*12*r.hp*ENEMY_TUNE.hp*lm,atk=b*1.5*r.atk*ENEMY_TUNE.atk*lm;
  if(kind==='elite'){hp*=1.35;atk*=1.2}
  if(t.boss){hp*=2.6;atk*=1.25}
  return {name:t.name,emoji:t.emoji,role:t.role,el:t.el,ab:t.ab,hp:Math.round(hp),atk:+atk.toFixed(1),spd:+((20+.5*bs)*r.spd).toFixed(1),boss:!!t.boss,elite:kind==='elite',eid:id,passive:t.passive||'',mech:t.mech||''};
}
/* one encounter: kind is 'fight', 'elite' or 'boss'. rng is a function returning 0..1 (use mulberry32). */
function encounter(floor,kind,rng){
  if(kind==='boss'){const a=actOf(floor),pool=ACT_POOL[a].filter(i=>ENEMY[i].role!=='tank');
    return [enemySpec(pool[Math.floor(rng()*pool.length)],floor),enemySpec(bossOf(floor),floor,'boss'),enemySpec(pool[Math.floor(rng()*pool.length)],floor)]}
  const a=actOf(floor),pool=ACT_POOL[a].slice(),sp=actSpan(floor),n=floor<=2?2:3,out=[];
  /* the last third of act 1 and act 2 already brings in two enemies of the next act, so 30 floors do not feel samey */
  if(a<2&&floor<=100&&(floor-sp.start)/(sp.end-sp.start+1)>2/3)for(const i of ACT_POOL[a+1].filter(i=>!pool.includes(i)).slice(0,2))pool.push(i);
  while(out.length<n){const i=Math.floor(rng()*pool.length);out.push(enemySpec(pool.splice(i,1)[0],floor,kind==='elite'&&!out.length?'elite':'fight'))}
  return out;
}
