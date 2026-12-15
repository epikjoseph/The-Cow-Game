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
  /* act 1, Primal Wilderness */
  toad:{name:'Bog Toad', emoji:'🐸', role:'bruiser', el:'water', ab:'belly-flop'},
  turtle:{name:'Snapping Turtle', emoji:'🐢', role:'tank', el:'earth', ab:'boing'},
  boar:{name:'Wild Boar', emoji:'🐗', role:'bruiser', el:'earth', ab:'stampede'},
  /* act 2, Rustic Homestead */
  ram:{name:'Ram', emoji:'🐏', role:'bruiser', el:'earth', ab:'headbutt'},
  sheepdog:{name:'Sheepdog', emoji:'🐕', role:'support', el:'air', ab:'rally-chant'},
  beartrap:{name:'Bear Trap', emoji:'🪤', role:'controller', el:'metal', ab:'snooze-moo'},
  owl:{name:'Barn Owl', emoji:'🦉', role:'striker', el:'shadow', ab:'shadow-bolt'},
  /* act 3, Modern Industrial */
  fencepost:{name:'Electric Fence Post', emoji:'⚡', role:'controller', el:'lightning', ab:'thunderclap'},
  duster:{name:'Crop Duster', emoji:'🛩️', role:'striker', el:'air', ab:'scatter-zap'},
  silo:{name:'Silo Turret', emoji:'🗼', role:'striker', el:'metal', ab:'laser-beam'},
  /* bosses: each borrows one passive from the cow library as its own mechanic (milestone 3) */
  mudlord:{name:'Hollow Mudlord', emoji:'🟤', role:'tank', el:'earth', ab:'quake', boss:1, cowArt:'hollow-mudlord', passive:'diamond', mech:'Mud Armor: no single hit can take more than 15% of its max HP.'},
  thistle:{name:'Thistle Queen', emoji:'🌿', role:'controller', el:'nature', ab:'poison-spit', boss:1, cowArt:'thistle-queen', passive:'mirror', mech:'Thorns: 10% of the damage her team takes is thrown back at the attacker.'},
  gruber:{name:'Old Man Gruber', emoji:'🧓', role:'striker', el:'neutral', ab:'meteor', boss:1, ally:'prize-heifer', passive:'fallen', mech:'Fed Up: below 25% HP he gets +60% ATK and +20% SPD.'}
};
/* The run is three acts: floors 1 to 30, 31 to 60 and 61 to 100. The act bosses stand on floors 30, 60 and 100.
   After floor 100 the run goes on as an endless act with a boss every 10 floors (110, 120, ...) that cycle in the same order. */
const ACT_POOL=[['rat','crow','fox','snake','toad','turtle','boar'],['scarecrow','raccoon','hawk','ram','sheepdog','beartrap','owl'],['sprinkler','tractor','harvester','farmer','fencepost','duster','silo']];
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
const ENEMY_TUNE={start:8, step:2.2, endless:1.03, hp:1.5, atk:1.5, late:[[1,1],[30,2],[60,2.85],[100,2.5]]};   // hp and atk 1.5 = every enemy is 50% stronger
/* Over 100 floors a squad piles up boosts, trainings and relics that the old 24 floors never gave it, so enemy hp and atk also get a kicker: late is a list of [floor, multiplier] with a smooth line in between, and the last one holds past floor 100. Tuned so floor 30 falls around day 2 to 3, floor 60 around day 10 and floor 100 around day 20 at 30 minutes a day. */
const lateMult=f=>{const L=ENEMY_TUNE.late;f=Math.min(f,100);let i=1;while(i<L.length-1&&f>L[i][0])i++;const [a,x]=L[i-1],[b,y]=L[i];return x*Math.pow(y/x,(f-a)/(b-a))};
const oldFloor=f=>f<=30?1+(f-1)*7/29:f<=60?8+(f-30)*8/30:16+(f-60)*8/40;
const floorBudget=f=>f<=100?ENEMY_TUNE.start+ENEMY_TUNE.step*(oldFloor(f)-1):(ENEMY_TUNE.start+ENEMY_TUNE.step*23)*Math.pow(ENEMY_TUNE.endless,f-100);

function enemySpec(id,floor,kind='fight'){
  const t=ENEMY[id],r=ROLE[t.role],b=floorBudget(floor),bs=Math.min(b,floorBudget(100));
  const lm=lateMult(floor);let hp=b*12*r.hp*ENEMY_TUNE.hp*lm,atk=b*1.5*r.atk*ENEMY_TUNE.atk*lm;
  if(kind==='elite'){hp*=1.35;atk*=1.2}
  if(t.boss){hp*=2.6;atk*=1.25}
  return {name:t.name,emoji:t.emoji,cow:t.cowArt||'',role:t.role,el:t.el,ab:t.ab,hp:Math.round(hp),atk:+atk.toFixed(1),spd:+((20+.5*bs)*r.spd).toFixed(1),boss:!!t.boss,elite:kind==='elite',eid:id,passive:t.passive||'',mech:t.mech||''};
}
/* The cow a boss drops fights in its own boss fight, scaled to the floor: the Mudlord and the Thistle Queen are those cows (their sprite is used),
   and Gruber brings the Prize Heifer along as his companion. lv is the cow level that matches the floor's stats. */
function allySpec(id,floor){
  const d=cdata(id),r=ROLE[d.role],b=floorBudget(floor),lm=lateMult(floor),m=b*lm*ENEMY_TUNE.hp/BUDGET[BY[id].r];
  return {name:BY[id].name.replace(' cow',''),emoji:'',cow:id,role:d.role,el:d.el,ab:d.ab,passive:d.passive||'',mech:'',lv:Math.max(1,Math.round(Math.pow((m-1)/.35+1,2))),
    hp:Math.round(b*12*r.hp*ENEMY_TUNE.hp*lm),atk:+(b*1.5*r.atk*ENEMY_TUNE.atk*lm).toFixed(1),spd:+((20+.5*Math.min(b,floorBudget(100)))*r.spd).toFixed(1),boss:false,elite:false,eid:id};
}
/* one encounter: kind is 'fight', 'elite' or 'boss'. rng is a function returning 0..1 (use mulberry32). */
function encounter(floor,kind,rng){
  if(kind==='boss'){const a=actOf(floor),pool=ACT_POOL[a].filter(i=>ENEMY[i].role!=='tank');
    const bid=bossOf(floor),pal=ENEMY[bid].ally;
    return [enemySpec(pool[Math.floor(rng()*pool.length)],floor),enemySpec(bid,floor,'boss'),pal?allySpec(pal,floor):enemySpec(pool[Math.floor(rng()*pool.length)],floor)]}
  const a=actOf(floor),pool=ACT_POOL[a].slice(),sp=actSpan(floor),n=floor<=2?2:3,out=[];
  while(out.length<n){const i=Math.floor(rng()*pool.length);out.push(enemySpec(pool.splice(i,1)[0],floor,kind==='elite'&&!out.length?'elite':'fight'))}
  return out;
}
