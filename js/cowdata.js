/* Cow Dungeon, milestone 0: combat data for every cow. Data only, no game logic.
   Load after data.js (needs COWS and BY). Source of truth: Cow_Dungeon_Design_Plan.md, section 11.
   Every number here is a starting point for the milestone 1 simulator to tune. */

const BUDGET=[10,14,20,28,40,56];                    // power budget by rarity index

/* Roles (11.6): stat multipliers plus a one-line job */
const ROLE={
  tank:{name:'Tank', job:'Soaks hits, taunts, protects', hp:1.6, atk:.7, spd:.8},
  bruiser:{name:'Bruiser', job:'Balanced fighter, no weakness', hp:1, atk:1, spd:1},
  striker:{name:'Striker', job:'High damage, fragile', hp:.7, atk:1.5, spd:1},
  support:{name:'Support', job:'Heals, shields, buffs', hp:1.1, atk:.6, spd:1.2},
  controller:{name:'Controller', job:'Debuffs, slows, stuns', hp:.9, atk:.8, spd:1.3},
  gambler:{name:'Gambler', job:'High variance, big swings', hp:.8, atk:1.2, spd:1.1},
  summoner:{name:'Summoner', job:'Brings extra bodies to the fight', hp:1, atk:.7, spd:.9}
};

/* Elements (11.7): each one is a status effect. 'cycle' is not a normal element: only Elemental has it,
   and each cast applies the next status in the order Fire, Ice, Lightning, Water. */
const EL={
  neutral:{name:'Neutral', status:'None', text:'Flat damage and cheap abilities'},
  fire:{name:'Fire', status:'Burn', text:"30% of the caster's ATK per second for 4 seconds"},
  ice:{name:'Ice', status:'Chill', text:'Target SPD -30% for 5 seconds'},
  lightning:{name:'Lightning', status:'Shock', text:'The next hit on the target also hits a neighbor for 60%'},
  water:{name:'Water', status:'Soak', text:'Target takes +20% from Lightning and Ice for 6 seconds'},
  nature:{name:'Nature', status:'Poison / Regen', text:'Poison: 25% ATK per second for 6 seconds, stacks to 3. Regen on allies.'},
  shadow:{name:'Shadow', status:'Weaken', text:'Target ATK -25% for 6 seconds'},
  light:{name:'Light', status:'Shield', text:'Absorbs damage and cleanses one debuff'},
  metal:{name:'Metal', status:'Armor', text:'-20% damage taken for 5 seconds'},
  earth:{name:'Earth', status:'Stagger', text:"Target's action bar drops 25%. Interrupts wind-ups."},
  air:{name:'Air', status:'Tailwind', text:'Ally gets +20% SPD for 4 seconds'},
  cosmic:{name:'Cosmic', status:'Starmark', text:'Damage taken is stored for 4 seconds, then released as +40% extra damage'},
  cycle:{name:'Cycle', status:'Fire, Ice, Lightning, Water', text:'Each cast applies the next status in the cycle'}
};
const ELEMENTS=Object.keys(EL);
const IMBUE=.4;   // chance a non-elemental damaging ability still applies the caster's element status

/* Combo rules (11.7) */
const COMBO={
  steam:{name:'Steam', when:'Fire hits a Chilled target', text:'Removes Chill and stuns for 1.5 seconds'},
  shatter:{name:'Shatter', when:'Lightning hits a Chilled target', text:'+40% damage, removes Chill'},
  conduct:{name:'Conduct', when:'Lightning hits a Soaked target', text:'Shock chains to every enemy'},
  flood:{name:'Flood', when:'Poison ticks on a Soaked target', text:'Poison deals 1.5x'},
  fracture:{name:'Fracture', when:'Earth hits an Armored target', text:'Removes Armor, +30% damage'},
  wildfire:{name:'Wildfire', when:'Fire hits while an ally has Tailwind', text:'Burn spreads to a neighboring enemy'},
  blackhole:{name:'Black Hole', when:'Shadow hits a Starmarked target', text:'Starmark releases +20% more damage'}
};

/* Factions (11.8): tags with no stats of their own, used by relics. A cow has 0 to 2. */
const FACTION={
  barnyard:{name:'Barnyard'}, wrestler:{name:'Wrestler'}, medal:{name:'Medal'}, royal:{name:'Royal'}, gem:{name:'Gem'},
  celestial:{name:'Celestial'}, dark:{name:'Dark'}, machine:{name:'Machine'}, primal:{name:'Primal'}
};
const FACTIONS=Object.keys(FACTION);

/* Nudge (11.9): the basic attack every cow uses while its ability is on cooldown */
const NUDGE={name:'Nudge', cd:0, type:'strike', target:'one', power:1, text:'100% ATK, one enemy'};

/* Abilities (11.9 and 11.11): 49 actives plus 9 added for the new cows.
   target: one | all | random | self | ally | lowest | allies | none.  power: ATK multiplier of the main hit (0 = no damage).
   cd 0 with 'once' means no cooldown, usable once per run or per fight. windup and hits are in seconds and count. */
const ABILITY={
  headbutt:{name:"Headbutt", cd:6, type:'strike', target:'one', power:1.8,
   text:"180% ATK, one enemy"},
  'hoof-kick':{name:"Hoof Kick", cd:5, type:'strike', target:'one', power:1.3,
   text:"130% ATK, 25% chance to Stagger"},
  stampede:{name:"Stampede", cd:9, type:'strike', target:'all', power:0.7,
   text:"70% ATK to all enemies"},
  'scatter-zap':{name:"Scatter Zap", cd:7, type:'strike', target:'random', power:0.6,hits:3,
   text:"Three hits of 60% ATK on random enemies"},
  'belly-flop':{name:"Belly Flop", cd:10, type:'strike', target:'one', power:1,
   text:"100% ATK plus 20% of own max HP as damage"},
  'top-rope-elbow':{name:"Top-Rope Elbow", cd:12, type:'strike', target:'one', power:4.5,windup:3,
   text:"3-second wind-up, then 450% ATK. Stagger or Chill interrupts it."},
  'laser-beam':{name:"Laser Beam", cd:9, type:'strike', target:'one', power:2,
   text:"200% ATK, ignores Armor and shields"},
  meteor:{name:"Meteor", cd:14, type:'strike', target:'all', power:1.5,windup:2,
   text:"After 2 seconds, 150% ATK to all enemies, cannot be dodged"},
  'void-swallow':{name:"Void Swallow", cd:11, type:'strike', target:'one', power:1.6,
   text:"160% ATK, executes an enemy below 20% HP"},
  'sun-flare':{name:"Sun Flare", cd:12, type:'strike', target:'all', power:1.2,
   text:"120% ATK to all enemies plus Burn"},
  fireball:{name:"Fireball", cd:10, type:'strike', target:'one', power:2.2,
   text:"220% ATK plus Burn"},
  'fallen-strike':{name:"Fallen Strike", cd:10, type:'strike', target:'one', power:2.8,
   text:"280% ATK, costs 10% of own max HP"},
  ignite:{name:"Ignite", cd:7, type:'element', target:'one', power:1.1,
   text:"110% ATK plus Burn"},
  'frost-breath':{name:"Frost Breath", cd:8, type:'element', target:'one', power:0.9,
   text:"90% ATK plus Chill"},
  'chain-lightning':{name:"Chain Lightning", cd:8, type:'element', target:'one', power:1,
   text:"100% ATK, chains to 2 more enemies at 60%, applies Shock"},
  'soak-splash':{name:"Soak Splash", cd:8, type:'element', target:'all', power:0.7,
   text:"70% ATK to all enemies plus Soak"},
  'poison-spit':{name:"Poison Spit", cd:8, type:'element', target:'one', power:0.9,
   text:"90% ATK plus Poison"},
  quake:{name:"Quake", cd:11, type:'element', target:'all', power:0.8,
   text:"80% ATK to all enemies plus Stagger"},
  gust:{name:"Gust", cd:7, type:'element', target:'allies', power:0,
   text:"All allies gain Tailwind for 4 seconds"},
  'gravity-well':{name:"Gravity Well", cd:12, type:'element', target:'all', power:0,
   text:"Starmark on all enemies, their SPD −15%"},
  'shadow-bolt':{name:"Shadow Bolt", cd:9, type:'element', target:'one', power:1,
   text:"100% ATK plus Weaken"},
  smite:{name:"Smite", cd:9, type:'element', target:'one', power:1.3,
   text:"130% ATK, heals the lowest ally for half the damage"},
  'elemental-cycle':{name:"Elemental Cycle", cd:9, type:'element', target:'one', power:1.2,
   text:"120% ATK, next status in the Fire, Ice, Lightning, Water cycle"},
  'moo-roar':{name:"Moo Roar", cd:12, type:'support', target:'allies', power:0,
   text:"Team ATK +20% for 6 seconds"},
  'milk-splash':{name:"Milk Splash", cd:8, type:'support', target:'lowest', power:0,
   text:"Heals the lowest ally for 25% of its max HP"},
  'berry-milk':{name:"Berry Milk", cd:9, type:'support', target:'lowest', power:0,
   text:"Heals the lowest ally 15% plus Regen (4% max HP per second for 4 seconds)"},
  'guard-up':{name:"Guard Up", cd:10, type:'support', target:'ally', power:0,
   text:"Shields one ally for 25% of its max HP for 6 seconds"},
  'rally-chant':{name:"Rally Chant", cd:14, type:'support', target:'allies', power:0,
   text:"Team SPD +20% for 5 seconds"},
  sunbathe:{name:"Sunbathe", cd:12, type:'support', target:'self', power:0,
   text:"Heals self 30% plus Regen"},
  'holy-mooment':{name:"Holy Mooment", cd:14, type:'support', target:'allies', power:0,
   text:"Cleanses all team debuffs and shields everyone for 10% max HP"},
  starfall:{name:"Starfall", cd:14, type:'support', target:'allies', power:0,
   text:"Heals the team 15% and grants Tailwind for 4 seconds"},
  revive:{name:"Revive", cd:0, type:'support', target:'ally', power:0,once:'run',
   text:"Returns a fainted ally at 40% HP"},
  'cow-pat':{name:"Cow Pat", cd:9, type:'control', target:'one', power:0,
   text:"Target ATK −25% and 30% miss chance for 6 seconds"},
  taunt:{name:"Taunt", cd:10, type:'control', target:'self', power:0,
   text:"Enemies must target this cow for 5 seconds. It takes 25% less damage."},
  whiteout:{name:"Whiteout", cd:12, type:'control', target:'all', power:0,
   text:"All enemies have a 30% miss chance for 4 seconds"},
  phase:{name:"Phase", cd:10, type:'control', target:'self', power:0,
   text:"Dodges the next 2 hits"},
  'snooze-moo':{name:"Snooze Moo", cd:13, type:'control', target:'one', power:0,
   text:"Puts one enemy to sleep for 3 seconds (breaks on damage)"},
  'iron-hide':{name:"Iron Hide", cd:10, type:'defense', target:'self', power:0,
   text:"Armor (−30% damage) for 6 seconds"},
  'mirror-coat':{name:"Mirror Coat", cd:12, type:'defense', target:'self', power:0,
   text:"Reflects 50% of damage taken for 4 seconds"},
  boing:{name:"Boing", cd:8, type:'defense', target:'self', power:0,
   text:"The next hit taken is reflected at 100%"},
  'eternal-vigil':{name:"Eternal Vigil", cd:14, type:'defense', target:'self', power:0,
   text:"Taunts for 5 seconds and heals self 10% max HP per second"},
  'lifesteal-bite':{name:"Lifesteal Bite", cd:7, type:'sustain', target:'one', power:1.3,
   text:"130% ATK, heals for half the damage dealt"},
  glitch:{name:"Glitch", cd:8, type:'gamble', target:'random', power:0,
   text:"Uses a random ability from the library"},
  'chaos-roll':{name:"Chaos Roll", cd:10, type:'gamble', target:'random', power:0,
   text:"Uses a random ability at double power"},
  'coin-flip':{name:"Coin Flip", cd:8, type:'gamble', target:'one', power:2.5,
   text:"50% for 250% ATK, 50% for only 40% ATK"},
  'jackpot-spin':{name:"Jackpot Spin", cd:14, type:'gamble', target:'allies', power:0,
   text:"Grants three random team buffs"},
  'rumble-entry':{name:"Rumble Entry", cd:18, type:'summon', target:'none', power:0,
   text:"A Brown cow ally at 50% stats for 10 seconds"},
  hatch:{name:"Hatch", cd:16, type:'summon', target:'none', power:0,
   text:"A Chick ally at 40% stats for 8 seconds"},
  decoy:{name:"Decoy", cd:14, type:'summon', target:'none', power:0,
   text:"A decoy that taunts and absorbs one hit"},
  'dance-floor':{name:"Dance Floor", cd:12, type:'support', target:'allies', power:0,
   text:"Team SPD +20% for 5 seconds and every enemy's action bar drops 10%"},
  thunderclap:{name:"Thunderclap", cd:10, type:'element', target:'all', power:1.2,
   text:"120% ATK to all enemies, each with a 25% chance to Stagger"},
  prank:{name:"Prank", cd:9, type:'gamble', target:'random', power:0,
   text:"A random debuff on a random enemy and a random buff on a random ally"},
  rebirth:{name:"Rebirth", cd:0, type:'support', target:'self', power:0,once:'fight',
   text:"When this cow is downed, it rises at 50% HP and burns every enemy"},
  'hot-tag':{name:"Hot Tag", cd:0, type:'strike', target:'self', power:0,once:'fight',
   text:"When this cow is downed, a partner rises at 50% HP and instantly uses Top-Rope Elbow"},
  'lucky-draw':{name:"Lucky Draw", cd:12, type:'gamble', target:'allies', power:0,
   text:"One random team buff and +3 Clovers"},
  rewind:{name:"Rewind", cd:14, type:'support', target:'ally', power:0,
   text:"Heals an ally for the damage it took in the last 5 seconds"},
  mimic:{name:"Mimic", cd:12, type:'control', target:'one', power:0,
   text:"Copies the last ability an enemy used and casts it at 100%"},
  echo:{name:"Echo", cd:10, type:'support', target:'none', power:0,
   text:"Repeats the last ability an ally used, at 100%"}
};

/* Passives (11.10 and 11.11): one per Legendary and Mythic cow, keyed by cow id */
const PASSIVE={
  diamond:{name:"Unbreakable", text:"No single hit can take more than 15% of max HP"},
  galaxy:{name:"Starfield", text:"Every 5th action also hits all enemies for 60% ATK"},
  ruby:{name:"Crimson Rage", text:"+30% ATK while below 50% HP"},
  emerald:{name:"Merchant", text:"+25% Clovers from fights and 10% cheaper shops"},
  sapphire:{name:"Calm Waters", text:"Removes one debuff from itself every 5 seconds"},
  angel:{name:"Guardian Angel", text:"The first lethal hit on any ally each fight leaves it at 1 HP"},
  void:{name:"Hunger", text:"Each kill gives +10% ATK for the rest of the fight (stacks)"},
  glitched:{name:"Corrupted Code", text:"10% chance to act twice on every action"},
  radiant:{name:"Blinding Light", text:"All enemies have a 10% miss chance"},
  sovereign:{name:"Royal Decree", text:"All allies deal +10% damage"},
  fallen:{name:"Redemption", text:"Below 25% HP: +60% ATK and +20% SPD"},
  chaos:{name:"Unstable", text:"15% chance on each hit to apply a random status"},
  celestial:{name:"Cosmic Balance", text:"The whole team takes 10% less damage"},
  immortal:{name:"Deathless", text:"Once per fight, survives a lethal hit at 1 HP and heals 30%"},
  elemental:{name:"Mastery", text:"Element combos deal +50% damage"},
  time:{name:"Temporal Edge", text:"All allies' cooldowns are 10% shorter"},
  mirror:{name:"Reflection", text:"10% of damage the team takes is returned to the attacker"},
  'prize-heifer':{name:"Blue Ribbon", text:"+25% to all stats while no ally has fainted this fight"},
  paradox:{name:"Causality", text:"The first action each fight is instant"}
};

/* One entry per cow id */
const CDATA={
  /* Common */
  red:{role:'bruiser', el:'neutral', ab:'headbutt', faction:['barnyard']},
  blue:{role:'support', el:'water', ab:'milk-splash', faction:[]},
  green:{role:'bruiser', el:'nature', ab:'sunbathe', faction:[]},
  pink:{role:'support', el:'nature', ab:'berry-milk', faction:['barnyard']},
  black:{role:'controller', el:'shadow', ab:'cow-pat', faction:[]},
  white:{role:'controller', el:'ice', ab:'frost-breath', faction:[]},
  yellow:{role:'striker', el:'lightning', ab:'scatter-zap', faction:[]},
  orange:{role:'striker', el:'fire', ab:'ignite', faction:[]},
  purple:{role:'support', el:'light', ab:'moo-roar', faction:['royal']},
  brown:{role:'bruiser', el:'neutral', ab:'headbutt', faction:['barnyard']},
  grey:{role:'tank', el:'neutral', ab:'taunt', faction:[]},
  grass:{role:'controller', el:'nature', ab:'hoof-kick', faction:['barnyard']},
  stone:{role:'tank', el:'earth', ab:'taunt', faction:['primal']},
  leaf:{role:'controller', el:'nature', ab:'poison-spit', faction:['barnyard']},
  wood:{role:'tank', el:'nature', ab:'guard-up', faction:['barnyard']},
  paper:{role:'controller', el:'air', ab:'gust', faction:[]},
  sand:{role:'controller', el:'earth', ab:'whiteout', faction:['primal']},
  wool:{role:'support', el:'neutral', ab:'guard-up', faction:['barnyard']},
  rubber:{role:'tank', el:'neutral', ab:'boing', faction:[]},
  plastic:{role:'bruiser', el:'neutral', ab:'stampede', faction:[]},
  egg:{role:'summoner', el:'neutral', ab:'hatch', faction:['barnyard']},
  /* Uncommon */
  pancake:{role:'support', el:'neutral', ab:'berry-milk', faction:['barnyard']},
  coffee:{role:'support', el:'neutral', ab:'rally-chant', faction:['barnyard']},
  cloud:{role:'summoner', el:'air', ab:'decoy', faction:['primal']},
  snow:{role:'controller', el:'ice', ab:'frost-breath', faction:['primal']},
  iron:{role:'tank', el:'metal', ab:'iron-hide', faction:['machine']},
  copper:{role:'striker', el:'lightning', ab:'chain-lightning', faction:[]},
  glass:{role:'striker', el:'light', ab:'headbutt', faction:['gem']},
  bronze:{role:'bruiser', el:'metal', ab:'hoof-kick', faction:['medal']},
  metal:{role:'tank', el:'metal', ab:'taunt', faction:['machine']},
  fire:{role:'striker', el:'fire', ab:'ignite', faction:['primal']},
  water:{role:'controller', el:'water', ab:'soak-splash', faction:['primal']},
  earth:{role:'tank', el:'earth', ab:'quake', faction:['primal']},
  air:{role:'support', el:'air', ab:'gust', faction:['primal']},
  bone:{role:'striker', el:'shadow', ab:'hoof-kick', faction:['dark']},
  hot:{role:'striker', el:'lightning', ab:'scatter-zap', faction:[]},
  /* Rare */
  milk:{role:'support', el:'neutral', ab:'milk-splash', faction:['barnyard']},
  crystal:{role:'support', el:'earth', ab:'mirror-coat', faction:['gem']},
  star:{role:'striker', el:'light', ab:'scatter-zap', faction:['celestial']},
  moon:{role:'controller', el:'cosmic', ab:'gravity-well', faction:['celestial']},
  comet:{role:'striker', el:'cosmic', ab:'meteor', faction:['celestial']},
  pixel:{role:'summoner', el:'neutral', ab:'decoy', faction:['machine']},
  silver:{role:'bruiser', el:'metal', ab:'hoof-kick', faction:['medal']},
  ice:{role:'tank', el:'ice', ab:'frost-breath', faction:['primal']},
  dark:{role:'striker', el:'shadow', ab:'shadow-bolt', faction:[]},
  cyber:{role:'controller', el:'lightning', ab:'snooze-moo', faction:['machine']},
  neon:{role:'controller', el:'light', ab:'whiteout', faction:['machine']},
  titan:{role:'tank', el:'earth', ab:'quake', faction:['wrestler']},
  monster:{role:'bruiser', el:'nature', ab:'stampede', faction:['wrestler']},
  knight:{role:'tank', el:'metal', ab:'taunt', faction:['royal']},
  laser:{role:'striker', el:'light', ab:'laser-beam', faction:['machine']},
  silly:{role:'gambler', el:'neutral', ab:'jackpot-spin', faction:[]},
  /* Epic */
  gold:{role:'gambler', el:'metal', ab:'coin-flip', faction:['medal']},
  sun:{role:'striker', el:'light', ab:'sun-flare', faction:['celestial']},
  shadow:{role:'controller', el:'shadow', ab:'shadow-bolt', faction:['dark']},
  ghost:{role:'controller', el:'air', ab:'phase', faction:['dark']},
  platinum:{role:'support', el:'metal', ab:'guard-up', faction:['medal']},
  lava:{role:'striker', el:'fire', ab:'stampede', faction:['primal']},
  poison:{role:'controller', el:'nature', ab:'poison-spit', faction:[]},
  lightning:{role:'striker', el:'lightning', ab:'chain-lightning', faction:['primal']},
  vampire:{role:'bruiser', el:'shadow', ab:'lifesteal-bite', faction:['dark']},
  cursed:{role:'controller', el:'shadow', ab:'cow-pat', faction:['dark']},
  demon:{role:'striker', el:'fire', ab:'headbutt', faction:['dark']},
  nightmare:{role:'controller', el:'shadow', ab:'snooze-moo', faction:['dark']},
  astral:{role:'support', el:'cosmic', ab:'rally-chant', faction:['celestial']},
  wrestlemania:{role:'striker', el:'neutral', ab:'top-rope-elbow', faction:['wrestler']},
  'royale-rumble':{role:'summoner', el:'neutral', ab:'rumble-entry', faction:['wrestler']},
  champion:{role:'bruiser', el:'light', ab:'moo-roar', faction:['wrestler','medal']},
  wizard:{role:'striker', el:'fire', ab:'fireball', faction:['royal']},
  fat:{role:'tank', el:'neutral', ab:'belly-flop', faction:['wrestler']},
  /* Legendary */
  diamond:{role:'tank', el:'earth', ab:'iron-hide', faction:['gem'], passive:'diamond'},
  galaxy:{role:'striker', el:'cosmic', ab:'stampede', faction:['celestial'], passive:'galaxy'},
  ruby:{role:'bruiser', el:'fire', ab:'ignite', faction:['gem'], passive:'ruby'},
  emerald:{role:'support', el:'nature', ab:'berry-milk', faction:['gem'], passive:'emerald'},
  sapphire:{role:'support', el:'water', ab:'holy-mooment', faction:['gem'], passive:'sapphire'},
  angel:{role:'support', el:'light', ab:'revive', faction:['celestial'], passive:'angel'},
  void:{role:'striker', el:'shadow', ab:'void-swallow', faction:['celestial'], passive:'void'},
  glitched:{role:'gambler', el:'neutral', ab:'glitch', faction:['machine'], passive:'glitched'},
  radiant:{role:'controller', el:'light', ab:'smite', faction:['celestial'], passive:'radiant'},
  sovereign:{role:'support', el:'light', ab:'moo-roar', faction:['royal'], passive:'sovereign'},
  /* Mythic */
  fallen:{role:'striker', el:'shadow', ab:'fallen-strike', faction:['dark'], passive:'fallen'},
  chaos:{role:'gambler', el:'neutral', ab:'chaos-roll', faction:[], passive:'chaos'},
  celestial:{role:'support', el:'cosmic', ab:'starfall', faction:['celestial'], passive:'celestial'},
  immortal:{role:'tank', el:'light', ab:'eternal-vigil', faction:['dark'], passive:'immortal'},
  elemental:{role:'controller', el:'cycle', ab:'elemental-cycle', faction:['gem'], passive:'elemental'},
  survivor:{role:'bruiser', el:'shadow', ab:'lifesteal-bite', faction:['dark']},  // ranked reward, never in pulls
  /* New cows (section 11.11). The last three are Dungeon rewards, never in pulls. */
  mud:{role:'tank', el:'earth', ab:'cow-pat', faction:['barnyard']},
  hay:{role:'summoner', el:'nature', ab:'decoy', faction:['barnyard']},
  puddle:{role:'bruiser', el:'water', ab:'hoof-kick', faction:[]},
  rust:{role:'controller', el:'metal', ab:'cow-pat', faction:['machine']},
  icecream:{role:'bruiser', el:'ice', ab:'hoof-kick', faction:[]},
  disco:{role:'support', el:'light', ab:'dance-floor', faction:[]},
  storm:{role:'striker', el:'air', ab:'thunderclap', faction:['primal']},
  jester:{role:'gambler', el:'neutral', ab:'prank', faction:[]},
  phoenix:{role:'support', el:'fire', ab:'rebirth', faction:['primal']},
  'tag-team':{role:'bruiser', el:'neutral', ab:'hot-tag', faction:['wrestler']},
  clover:{role:'gambler', el:'nature', ab:'lucky-draw', faction:[]},
  time:{role:'controller', el:'cosmic', ab:'rewind', faction:['celestial'], passive:'time'},
  mirror:{role:'controller', el:'light', ab:'mimic', faction:[], passive:'mirror'},
  paradox:{role:'summoner', el:'cosmic', ab:'echo', faction:['celestial'], passive:'paradox'},
  'hollow-mudlord':{role:'tank', el:'earth', ab:'quake', faction:['barnyard']},  // exclusive
  'thistle-queen':{role:'controller', el:'nature', ab:'poison-spit', faction:[]},  // exclusive
  'prize-heifer':{role:'bruiser', el:'metal', ab:'stampede', faction:['barnyard'], passive:'prize-heifer'}  // exclusive

};

/* Any cow added later without an entry still works in combat */
const FALLBACK={role:'bruiser', el:'neutral', ab:'headbutt', faction:[]};
const cdata=id=>CDATA[id]||FALLBACK;

/* Level 1, 0 stars is the base. SPD never scales with level or stars. */
function combatStats(id,lv=1,star=0){
  const k=BY[id], r=ROLE[cdata(id).role], b=BUDGET[k.r];
  const m=(1+.35*(Math.sqrt(lv)-1))*(1+.08*star);
  return {hp:Math.round(b*12*r.hp*m), atk:+(b*1.5*r.atk*m).toFixed(1), spd:(20+.5*b)*r.spd};
}
