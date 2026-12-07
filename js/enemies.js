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
/* which enemies appear in each act (floors 1 to 8, 9 to 16, 17 and up) */
const ACT_POOL=[['crow','rat','fox','scarecrow'],['crow','rat','fox','raccoon','snake','hawk','sprinkler'],['fox','raccoon','snake','hawk','sprinkler','tractor','harvester','farmer']];
const ACT_NAME=['Muddy Hollow','Thistle Ranch',"Old Man Gruber's Farm"];
const ACT_BOSS=['mudlord','thistle','gruber'];
const actOf=f=>f<=8?0:f<=16?1:2;
const isBossFloor=f=>f%8===0;
/* floors 8, 16 and 24 are the three act bosses; in the endless part (32, 40, ...) they come back in the same order */
const bossOf=f=>ACT_BOSS[(Math.max(1,Math.round(f/8))-1)%3];

/* power budget of a floor: floor 1 is about a level 1 Uncommon, floor 24 about a level 1 Mythic. Past floor 24 stats grow 12% per floor. */
const ENEMY_TUNE={start:8, step:2.2, endless:1.12, hp:1, atk:1};
const floorBudget=f=>f<=24?ENEMY_TUNE.start+ENEMY_TUNE.step*(f-1):(ENEMY_TUNE.start+ENEMY_TUNE.step*23)*Math.pow(ENEMY_TUNE.endless,f-24);

function enemySpec(id,floor,kind='fight'){
  const t=ENEMY[id],r=ROLE[t.role],b=floorBudget(floor),bs=Math.min(b,floorBudget(24));
  let hp=b*12*r.hp*ENEMY_TUNE.hp,atk=b*1.5*r.atk*ENEMY_TUNE.atk;
  if(kind==='elite'){hp*=1.35;atk*=1.2}
  if(t.boss){hp*=2.6;atk*=1.25}
  return {name:t.name,emoji:t.emoji,role:t.role,el:t.el,ab:t.ab,hp:Math.round(hp),atk:+atk.toFixed(1),spd:+((20+.5*bs)*r.spd).toFixed(1),boss:!!t.boss,elite:kind==='elite',eid:id,passive:t.passive||'',mech:t.mech||''};
}
/* one encounter: kind is 'fight', 'elite' or 'boss'. rng is a function returning 0..1 (use mulberry32). */
function encounter(floor,kind,rng){
  if(kind==='boss'){const a=actOf(floor),pool=ACT_POOL[a].filter(i=>ENEMY[i].role!=='tank');
    return [enemySpec(pool[Math.floor(rng()*pool.length)],floor),enemySpec(bossOf(floor),floor,'boss'),enemySpec(pool[Math.floor(rng()*pool.length)],floor)]}
  const pool=ACT_POOL[actOf(floor)].slice(),n=floor<=2?2:3,out=[];
  while(out.length<n){const i=Math.floor(rng()*pool.length);out.push(enemySpec(pool.splice(i,1)[0],floor,kind==='elite'&&!out.length?'elite':'fight'))}
  return out;
}
