/* Cow Dungeon, milestone 1: the combat engine.
   PURE and SEEDED: no DOM, no save data, no Math.random, no Date. The same squad, enemies, seed and call
   timeline always give the same fight. Needs data.js and cowdata.js loaded first (BY, ROLE, EL, ABILITY, PASSIVE,
   IMBUE, NUDGE, combatStats, cdata).

   Two ways in:
     fight(squad, enemies, seed, opts)  -> {win, t, events, units, clovers, seed}   (headless, used by the simulator)
     new Battle(squad, enemies, seed, opts)  with .step() / .call()                 (the UI steps it in real time)

   squad    : [{id:'red', lv:1, star:0, fx:[]}]  (a cow of the player's)
   enemies  : [{name, emoji, role, el, ab, hp, atk, spd, boss?, passive?}]  (see enemies.js)
   opts     : {calls:[{t,type:'rally'|'focus',target}], auto:true (bot plays the Calls), runUsed:{} (once-per-run
              flags, mutated), maxT, relics:['glass-crown',...] (run relics, see dungeon.js RELICS)}
   squad entries may also carry run state: hpf (current HP as a fraction of max), mhp / matk (stat multipliers from
   shop boosts), abUp (ability level 0 to 3: +15% effect and -8% cooldown per level).
   events   : [{t,k,...}] k = act hit dot counter reflect heal absorb status miss dodge down revive execute
              windup interrupt spawn call combo clovers end. uid values refer to battle.units[uid]. */

const FIGHT={DT:.1, BARK:1.3, MAXT:90, START_CD:.5, CALL_CD:15, CALL_LEN:5, RALLY:.4, SIDE_MAX:4};
const CYCLE=['fire','ice','lightning','water'];
/* element -> the status it applies. light, metal and air are self or ally statuses */
const ELSTATUS={fire:'burn',ice:'chill',lightning:'shock',water:'soak',nature:'poison',shadow:'weaken',earth:'stagger',cosmic:'starmark',light:'shield',metal:'armor',air:'tailwind'};
/* abilities with their own damage element (otherwise the caster's element) and their own guaranteed status */
const AEL={ignite:'fire',fireball:'fire','sun-flare':'fire','frost-breath':'ice','chain-lightning':'lightning','soak-splash':'water','poison-spit':'nature',quake:'earth',thunderclap:'lightning','shadow-bolt':'shadow',smite:'light','gravity-well':'cosmic'};
const AST={ignite:'fire',fireball:'fire','sun-flare':'fire','frost-breath':'ice','chain-lightning':'lightning','soak-splash':'water','poison-spit':'nature',quake:'earth','shadow-bolt':'shadow'};
const TRIGGER={rebirth:1,'hot-tag':1};                 // fire when the cow is downed, never cast
const META={glitch:1,'chaos-roll':1,mimic:1,echo:1};   // abilities that copy others; they never become "the last ability"
const DEBUFFS=['burn','chill','shock','soak','poison','weaken','miss','starmark','sleep','stun'];

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* a squad entry or an enemy spec becomes a combatant */
function mkSpec(e){
  if(e.hp!==undefined)return e;
  const k=BY[e.id],d=cdata(e.id),s=combatStats(e.id,e.lv||1,e.star||0);
  const hp=Math.max(1,Math.round(s.hp*(e.mhp||1))),hpf=e.hpf===undefined?undefined:Math.max(.01,Math.min(1,e.hpf));
  return {cow:e.id,name:k.name.replace(' cow',''),role:d.role,el:d.el,ab:d.ab,passive:d.passive||'',faction:d.faction,fx:e.fx||[],lv:e.lv||1,star:e.star||0,hp,hpf,abUp:e.abUp||0,atk:+(s.atk*(e.matk||1)).toFixed(1),spd:s.spd};
}

class Battle{
  constructor(squad,enemies,seed,opts={}){
    this.seed=seed>>>0;this.rng=mulberry32(this.seed);this.opts=opts;
    this.t=0;this.tick=0;this.over=false;this.win=false;this.events=[];this.units=[];
    this.downed=[false,false];this.lastAb=[null,null];this.fightUsed={};this.runUsed=opts.runUsed||{};
    this.clovers=0;this.focus=null;this.callCd={rally:0,focus:0};this.maxT=opts.maxT||FIGHT.MAXT;
    this.calls=(opts.calls||[]).slice().sort((a,b)=>a.t-b.t);this.auto=!!opts.auto;
    this.rel=new Set(opts.relics||[]);
    squad.forEach(e=>this.add(0,mkSpec(e)));
    enemies.forEach(e=>this.add(1,mkSpec(e)));
    for(const u of this.units){u.bar=u.passive==='paradox'?100:this.rng()*30;u.cd=u.ab&&ABILITY[u.ab]?ABILITY[u.ab].cd*FIGHT.START_CD:0}
    /* relics that change a unit before the fight starts (the rng is not touched, so seeds stay comparable) */
    for(const u of this.units){
      if(u.side!==0)continue;
      if(this.rel.has('glass-crown')){u.atk*=1.5;u.maxhp*=.7;u.hp*=.7}
      if(this.rel.has('rusty-bucket')&&u.el==='metal')u.rflect=.2;
      if(this.rel.has('hay-bale')&&u.role==='tank')this.addShield(u,.3*u.maxhp,10);
    }
  }
  /* ---------- small helpers ---------- */
  add(side,s,expires=0){
    const u={uid:this.units.length,side,name:s.name,cow:s.cow||'',emoji:s.emoji||'',role:s.role||'bruiser',el:s.el||'neutral',ab:s.ab||'',passive:s.passive||'',
      faction:s.faction||[],fx:s.fx||[],lv:s.lv||1,star:s.star||0,maxhp:s.hp,hp:s.hpf!==undefined?s.hp*s.hpf:s.hp,abUp:s.abUp||0,atk:s.atk,spd:s.spd,boss:!!s.boss,tmp:!!expires,decoy:!!s.decoy,expires,
      bar:0,cd:0,alive:true,s:{},shield:null,windup:null,acts:0,kills:0,cyc:0,dmgLog:[]};
    this.units.push(u);return u;
  }
  emit(o){o.t=Math.round(this.t*10)/10;this.events.push(o);return o}
  get(u,k){const x=u.s[k];if(x&&x.until>this.t)return x;if(x)delete u.s[k];return null}
  has(u,k){return !!this.get(u,k)}
  alive(side){return this.units.filter(u=>u.side===side&&u.alive)}
  passiveOn(side,p){return this.units.some(u=>u.side===side&&u.alive&&u.passive===p)}
  neighbors(u){const row=this.alive(u.side),i=row.indexOf(u),o=[];if(i>0)o.push(row[i-1]);if(i>=0&&i<row.length-1)o.push(row[i+1]);return o}
  lowestAlly(u,hurtOnly){let best=null;for(const a of this.alive(u.side)){if(a.decoy)continue;const r=a.hp/a.maxhp;if(hurtOnly&&r>=.85)continue;if(!best||r<best.hp/best.maxhp)best=a}return best}
  rand(a){return a[Math.floor(this.rng()*a.length)]}
  atkOf(u){
    let m=1;
    const au=this.get(u,'atkUp');if(au)m+=au.v||.2;
    if(this.has(u,'weaken'))m-=.25;
    if(u.passive==='ruby'&&u.hp<u.maxhp*.5)m+=.3;
    if(u.passive==='fallen'&&u.hp<u.maxhp*.25)m+=.6;
    if(u.passive==='void')m+=.1*u.kills;
    if(u.passive==='prize-heifer'&&!this.downed[u.side])m+=.25;
    return u.atk*Math.max(.2,m);
  }
  spdOf(u){
    let m=1;
    if(this.has(u,'tailwind'))m+=.2;
    if(this.has(u,'spdUp'))m+=.2;
    if(this.has(u,'rally'))m+=FIGHT.RALLY;
    if(this.has(u,'chill'))m-=.3;
    if(this.has(u,'gravity'))m-=.15;
    if(u.passive==='fallen'&&u.hp<u.maxhp*.25)m+=.2;
    if(u.passive==='prize-heifer'&&!this.downed[u.side])m+=.25;
    return u.spd*Math.max(.3,m);
  }
  dmgMult(u){return (this.passiveOn(u.side,'sovereign')?1.1:1)*(u.side===0&&this.rel.has('cursed-cowbell')?1.3:1)}
  cdMult(u){return (this.passiveOn(u.side,'time')?.9:1)*(u.side===0&&this.rel.has('overclocked-udder')?.75:1)*(1-.08*(u.abUp||0))}
  dotMult(uid){const s=this.units[uid];return s&&s.side===0&&this.rel.has('cursed-cowbell')?1.3:1}
  status(u,k,dur,p={}){
    if(!u.alive)return;
    const old=this.get(u,k),o=Object.assign({until:this.t+dur},p);
    if(old&&old.until>o.until)o.until=old.until;
    u.s[k]=o;this.emit({k:'status',to:u.uid,s:k});
    if(k==='chill'||k==='stun'||k==='sleep')this.interrupt(u);
  }
  interrupt(u){if(u.windup){u.windup=null;this.emit({k:'interrupt',u:u.uid})}}
  cleanse(u,n=1){for(const k of DEBUFFS){if(n<=0)break;if(this.get(u,k)){delete u.s[k];n--}}}
  /* ---------- damage, healing, death ---------- */
  hurt(src,tgt,base,o={}){
    if(!tgt.alive)return 0;
    const kind=o.kind||'hit',el=o.el||'neutral';
    if(kind==='hit'&&src&&!o.sure){
      const d=this.get(tgt,'dodge');
      if(d){if(--d.n<=0)delete tgt.s.dodge;this.emit({k:'dodge',to:tgt.uid});return 0}
      let miss=0;const ms=this.get(src,'miss');if(ms)miss+=ms.v;if(this.passiveOn(1-src.side,'radiant'))miss+=.1;
      if(miss&&this.rng()<miss){this.emit({k:'miss',u:src.uid,to:tgt.uid});return 0}
    }
    let a=base*(src?this.dmgMult(src):1);
    const boost=src&&this.passiveOn(src.side,'elemental')?1.5:1;
    if((el==='lightning'||el==='ice')&&this.get(tgt,'soak'))a*=1.2;
    if(el==='lightning'&&this.get(tgt,'chill')){a*=1+.4*boost;delete tgt.s.chill;this.emit({k:'combo',to:tgt.uid,c:'shatter'})}
    if(!o.pierce){
      const ar=this.get(tgt,'armor');
      if(el==='earth'&&ar){a*=1+.3*boost;delete tgt.s.armor;this.emit({k:'combo',to:tgt.uid,c:'fracture'})}
      else if(ar)a*=1-ar.v;
      if(this.get(tgt,'dr'))a*=.75;
    }
    if(this.passiveOn(tgt.side,'celestial'))a*=.9;
    if(tgt.passive==='diamond'&&kind==='hit')a=Math.min(a,tgt.maxhp*.15);
    a=Math.max(0,a);
    if(tgt.decoy){this.emit({k:'hit',u:src?src.uid:-1,to:tgt.uid,amt:a,el,ab:o.ab});this.die(tgt,src);return a}
    if(a>0)delete tgt.s.sleep;
    if(!o.pierce&&tgt.shield&&tgt.shield.until>this.t){
      const ab=Math.min(tgt.shield.amt,a);tgt.shield.amt-=ab;a-=ab;if(tgt.shield.amt<=.01)tgt.shield=null;
      if(ab>0)this.emit({k:'absorb',to:tgt.uid,amt:ab});
    }
    if(a>=tgt.hp){
      if(this.passiveOn(tgt.side,'angel')&&!this.fightUsed['angel'+tgt.side]&&kind!=='true'){this.fightUsed['angel'+tgt.side]=1;a=tgt.hp-1;this.emit({k:'status',to:tgt.uid,s:'angel'})}
      else if(tgt.passive==='immortal'&&!this.fightUsed['imm'+tgt.uid]){this.fightUsed['imm'+tgt.uid]=1;a=tgt.hp-1;tgt.hp=Math.min(tgt.maxhp,tgt.hp+.3*tgt.maxhp);this.emit({k:'status',to:tgt.uid,s:'immortal'})}
    }
    tgt.hp-=a;tgt.dmgLog.push({t:this.t,amt:a});
    this.emit({k:kind==='hit'||kind==='true'?'hit':kind,u:src?src.uid:-1,to:tgt.uid,amt:a,el,ab:o.ab});
    const mk=this.get(tgt,'starmark');
    if(mk){mk.stored+=a;if(el==='shadow'&&!mk.bh){mk.bh=1;mk.bonus+=.2;this.emit({k:'combo',to:tgt.uid,c:'blackhole'})}}
    if(tgt.hp<=.0001){tgt.hp=0;this.die(tgt,src)}
    if(kind!=='hit'||!src)return a;
    /* things that fire when a normal hit lands */
    if(src.passive==='chaos'&&tgt.alive&&this.rng()<.15)this.randomDebuff(src,tgt);
    const sh=this.get(tgt,'shock');
    if(sh&&!o.noShock){
      delete tgt.s.shock;
      const others=sh.conduct?this.alive(tgt.side).filter(x=>x!==tgt):this.neighbors(tgt).slice(0,1);
      if(sh.conduct)this.emit({k:'combo',to:tgt.uid,c:'conduct'});
      for(const n of others)this.hurt(src,n,base*.6,{el:'lightning',sure:true,noShock:true,ab:o.ab});
    }
    if(src.alive&&a>0){
      const rf=this.get(tgt,'reflect'),bo=this.get(tgt,'boing');
      let back=0;
      if(rf)back+=a*rf.v;
      if(bo){back+=a;delete tgt.s.boing}
      if(this.passiveOn(tgt.side,'mirror'))back+=a*.1;
      if(tgt.rflect)back+=a*tgt.rflect;
      if(back>0)this.hurt(tgt,src,back,{kind:'reflect',pierce:true});
    }
    if(tgt.alive&&src.alive&&tgt.fx.includes('crashout'))this.hurt(tgt,src,this.atkOf(tgt)*.5,{kind:'counter',el:tgt.el});
    return a;
  }
  heal(src,tgt,amt){
    if(!tgt||!tgt.alive||tgt.decoy)return;
    if(tgt.side===0&&this.rel.has('cursed-cowbell'))amt*=.5;
    const h=Math.min(amt,tgt.maxhp-tgt.hp);if(h<=0)return;
    tgt.hp+=h;this.emit({k:'heal',u:src?src.uid:-1,to:tgt.uid,amt:h});
  }
  addShield(tgt,amt,dur){
    if(!tgt.alive)return;
    const sh=tgt.shield&&tgt.shield.until>this.t?tgt.shield:{amt:0,until:0};
    sh.amt+=amt;sh.until=Math.max(sh.until,this.t+dur);tgt.shield=sh;this.emit({k:'status',to:tgt.uid,s:'shield'});
  }
  die(u,src){
    if(!u.alive)return;
    u.alive=false;u.hp=0;u.s={};u.shield=null;u.windup=null;
    if(u.side===0&&!u.tmp&&!u.decoy&&this.rel.has('second-wind')&&!this.runUsed['second-wind']){
      this.runUsed['second-wind']=1;u.alive=true;u.hp=u.maxhp*.3;u.bar=0;this.emit({k:'revive',to:u.uid});return;
    }
    if(!u.tmp&&!u.decoy)this.downed[u.side]=true;
    this.emit({k:'down',to:u.uid,u:src?src.uid:-1});
    if(src&&src.alive&&src.side!==u.side)src.kills++;
    if(u.tmp||u.decoy)return;
    if(u.ab==='rebirth'&&!this.fightUsed['reb'+u.uid]){
      this.fightUsed['reb'+u.uid]=1;u.alive=true;u.hp=u.maxhp*.5;u.bar=0;this.emit({k:'revive',to:u.uid});
      for(const f of this.alive(1-u.side))this.applyEl(u,f,'fire');
    }else if(u.ab==='hot-tag'&&!this.fightUsed['tag'+u.uid]&&this.alive(u.side).length<FIGHT.SIDE_MAX){
      this.fightUsed['tag'+u.uid]=1;
      const p=this.spawn(u.side,{name:'Tag Partner',cow:'',emoji:'🤼',role:'striker',el:u.el,ab:'top-rope-elbow',hp:u.maxhp,atk:u.atk*1.5,spd:u.spd,lv:u.lv,star:u.star},0);
      p.hp=p.maxhp*.5;p.cd=ABILITY['top-rope-elbow'].cd;p.tagged=true;
      this.cast(p,'top-rope-elbow',1,{instant:true});
    }
  }
  spawn(side,s,life){
    const u=this.add(side,s,life?this.t+life:0);
    u.bar=0;u.cd=u.ab&&ABILITY[u.ab]?ABILITY[u.ab].cd*FIGHT.START_CD:0;
    this.emit({k:'spawn',to:u.uid});return u;
  }
  /* ---------- statuses from elements ---------- */
  applyEl(src,tgt,el,o={}){
    if(!tgt||!tgt.alive)return;
    switch(el){
      case 'fire':{
        if(this.get(tgt,'chill')){delete tgt.s.chill;this.status(tgt,'stun',1.5*(this.passiveOn(src.side,'elemental')?1.5:1));this.emit({k:'combo',to:tgt.uid,c:'steam'});
          if(src.side===0&&this.rel.has('steam-engine'))for(const f of this.alive(1))if(f!==tgt)this.status(f,'stun',1.5)}
        this.status(tgt,'burn',4,{dps:.3*this.atkOf(src),src:src.uid});
        if(src.side===0&&this.rel.has('ghost-pepper'))for(const n of this.neighbors(tgt))if(!this.get(n,'burn'))this.status(n,'burn',4,{dps:.3*this.atkOf(src),src:src.uid});
        if(this.alive(src.side).some(a=>this.has(a,'tailwind'))){const n=this.neighbors(tgt)[0];if(n&&!this.get(n,'burn')){this.status(n,'burn',4,{dps:.3*this.atkOf(src),src:src.uid});this.emit({k:'combo',to:n.uid,c:'wildfire'})}}
        break}
      case 'ice':this.status(tgt,'chill',5);break;
      case 'lightning':this.status(tgt,'shock',8,{conduct:!!this.get(tgt,'soak')});break;
      case 'water':this.status(tgt,'soak',6);break;
      case 'nature':{const p=this.get(tgt,'poison'),n=Math.min(3,(p?p.n:0)+1);this.status(tgt,'poison',6,{n,dps:.25*this.atkOf(src),src:src.uid});break}
      case 'shadow':this.status(tgt,'weaken',6);break;
      case 'earth':tgt.bar=Math.max(0,tgt.bar-25);this.interrupt(tgt);this.emit({k:'status',to:tgt.uid,s:'stagger'});break;
      case 'cosmic':this.status(tgt,'starmark',4,{stored:0,bonus:.4});break;
      case 'light':this.addShield(src,.1*src.maxhp,6);this.cleanse(src,1);break;
      case 'metal':this.status(src,'armor',5,{v:.2});break;
      case 'air':this.status(src,'tailwind',4);break;
    }
  }
  imbue(src,tgt){if(src.el!=='neutral'&&this.rng()<IMBUE)this.applyEl(src,tgt,src.el==='cycle'?CYCLE[src.cyc++%4]:src.el)}
  randomDebuff(src,tgt){
    const k=this.rand(['burn','chill','shock','soak','poison','weaken','stagger','miss']);
    if(k==='miss')this.status(tgt,'miss',5,{v:.3});
    else this.applyEl(src,tgt,{burn:'fire',chill:'ice',shock:'lightning',soak:'water',poison:'nature',weaken:'shadow',stagger:'earth'}[k]);
  }
  randomBuff(src,u){
    const k=this.rand(['atkUp','tailwind','shield','armor','regen']);
    if(k==='atkUp')this.status(u,'atkUp',6);else if(k==='tailwind')this.status(u,'tailwind',4);
    else if(k==='shield')this.addShield(u,.15*u.maxhp,6);else if(k==='armor')this.status(u,'armor',5,{v:.2});
    else this.status(u,'regen',4,{pct:.04});
  }
  /* ---------- targeting ---------- */
  pick(u){
    const foes=this.alive(1-u.side);if(!foes.length)return null;
    const taunts=foes.filter(f=>this.has(f,'taunt')||f.decoy);
    let pool=taunts.length?taunts:foes;
    if(!taunts.length&&u.side===0&&this.focus&&this.focus.until>this.t){const f=foes.find(x=>x.uid===this.focus.uid);if(f)return f}
    let best=[];for(const f of pool){if(!best.length||f.hp<best[0].hp-1e-9)best=[f];else if(Math.abs(f.hp-best[0].hp)<=1e-9)best.push(f)}
    return best.length>1?this.rand(best):best[0];
  }
  /* ---------- abilities ---------- */
  useful(u,id){
    const allies=this.alive(u.side).filter(a=>!a.decoy),foes=this.alive(1-u.side);
    if(!foes.length)return false;
    switch(id){
      case 'milk-splash':case 'berry-milk':return !!this.lowestAlly(u,true);
      case 'sunbathe':return u.hp<u.maxhp*.85;
      case 'rewind':return allies.some(a=>a.dmgLog.some(d=>d.t>this.t-5&&d.amt>0)&&a.hp<a.maxhp*.9);
      case 'revive':return !this.runUsed[u.cow+':revive']&&this.units.some(a=>a.side===u.side&&!a.alive&&!a.tmp&&!a.decoy);
      case 'echo':return !!this.lastAb[u.side];
      case 'mimic':return !!this.lastAb[1-u.side];
      case 'rumble-entry':case 'hatch':case 'decoy':return this.alive(u.side).length<FIGHT.SIDE_MAX;
      case 'snooze-moo':return foes.some(f=>!this.has(f,'sleep'));
      case 'taunt':case 'eternal-vigil':return !this.has(u,'taunt');
      case 'holy-mooment':return allies.some(a=>DEBUFFS.some(k=>this.get(a,k)))||allies.some(a=>a.hp<a.maxhp*.9);
      case 'starfall':return allies.some(a=>a.hp<a.maxhp*.9);
    }
    return true;
  }
  strike(u,T,pw,o={}){
    const d=this.hurt(u,T,this.atkOf(u)*pw+(o.extra||0),Object.assign({el:o.el||u.el},o));
    return d;
  }
  cast(u,id,m=1,o={}){
    const A=ABILITY[id];if(!A)return;
    if(!META[id])this.lastAb[u.side]=id;
    const foes=this.alive(1-u.side),allies=this.alive(u.side).filter(a=>!a.decoy);
    const el=AEL[id]||u.el,atk=this.atkOf(u),lowest=()=>this.lowestAlly(u);
    const one=()=>o.tgt&&o.tgt.alive?o.tgt:this.pick(u);
    switch(id){
      case 'headbutt':case 'hoof-kick':case 'belly-flop':case 'laser-beam':case 'void-swallow':case 'fallen-strike':case 'lifesteal-bite':
      case 'coin-flip':case 'smite':case 'fireball':case 'ignite':case 'frost-breath':case 'poison-spit':case 'shadow-bolt':case 'elemental-cycle':case 'chain-lightning':{
        const T=one();if(!T)break;
        let pw=A.power*m,extra=0,del=el,st=AST[id];
        if(id==='belly-flop')extra=.2*u.maxhp*m;
        if(id==='coin-flip')pw=(this.rng()<.5?2.5:.4)*m;
        if(id==='fallen-strike'){const c=Math.min(u.hp-1,.1*u.maxhp);if(c>0){u.hp-=c;this.emit({k:'counter',u:u.uid,to:u.uid,amt:c,el:'neutral'})}}
        if(id==='elemental-cycle'){del=CYCLE[u.cyc++%4];st=del}
        const d=this.strike(u,T,pw,{el:del,ab:id,pierce:id==='laser-beam',extra});
        if(id==='lifesteal-bite')this.heal(u,u,d*.5);
        if(id==='smite')this.heal(u,lowest(),d*.5);
        if(id==='void-swallow'&&T.alive&&!T.boss&&T.hp<T.maxhp*.2){this.emit({k:'execute',to:T.uid});this.hurt(u,T,T.hp+1,{kind:'true',pierce:true,ab:id})}
        if(T.alive){
          if(st)this.applyEl(u,T,st);
          else if(id==='hoof-kick'){if(this.rng()<.25)this.applyEl(u,T,'earth')}
          else this.imbue(u,T);
        }
        if(id==='chain-lightning'){
          const rest=foes.filter(f=>f!==T&&f.alive).slice(0,2);
          for(const f of rest)this.hurt(u,f,atk*.6*m,{el:'lightning',ab:id,sure:true,noShock:true});
        }
        break}
      case 'stampede':case 'soak-splash':case 'quake':case 'thunderclap':case 'sun-flare':
        for(const T of foes){
          this.strike(u,T,A.power*m,{el,ab:id});
          if(!T.alive)continue;
          if(AST[id])this.applyEl(u,T,AST[id]);
          else if(id==='thunderclap'){if(this.rng()<.25)this.applyEl(u,T,'earth')}
          else this.imbue(u,T);
        }break;
      case 'scatter-zap':
        for(let i=0;i<A.hits;i++){const fs=this.alive(1-u.side);if(!fs.length)break;const T=this.rand(fs);this.strike(u,T,A.power*m,{el,ab:id});if(T.alive)this.imbue(u,T)}
        break;
      case 'top-rope-elbow':case 'meteor':{
        if(!o.instant){const T=id==='meteor'?null:this.pick(u);u.windup={until:this.t+A.windup,id,m,tgt:T?T.uid:-1};this.emit({k:'windup',u:u.uid,ab:id,dur:A.windup});return}
        this.finishCast(u,id,m,o.tgt?o.tgt.uid:-1);break}
      case 'gravity-well':for(const T of foes){this.applyEl(u,T,'cosmic');this.status(T,'gravity',5)}break;
      case 'gust':for(const a of allies)this.status(a,'tailwind',4);break;
      case 'moo-roar':{const amp=u.side===0&&this.rel.has('moo-amp');for(const a of allies)this.status(a,'atkUp',amp?8:6,amp?{v:.4}:{})}break;
      case 'rally-chant':for(const a of allies)this.status(a,'spdUp',5);break;
      case 'dance-floor':for(const a of allies)this.status(a,'spdUp',5);for(const f of foes)f.bar=Math.max(0,f.bar-10);break;
      case 'milk-splash':{const T=lowest();if(T)this.heal(u,T,.25*T.maxhp*m)}break;
      case 'berry-milk':{const T=lowest();if(T){this.heal(u,T,.15*T.maxhp*m);this.status(T,'regen',4,{pct:.04})}}break;
      case 'sunbathe':this.heal(u,u,.3*u.maxhp*m);this.status(u,'regen',4,{pct:.04});break;
      case 'guard-up':{const T=lowest();if(T)this.addShield(T,.25*T.maxhp*m,6)}break;
      case 'holy-mooment':for(const a of allies){this.cleanse(a,9);this.addShield(a,.1*a.maxhp*m,6)}break;
      case 'starfall':for(const a of allies){this.heal(u,a,.15*a.maxhp*m);this.status(a,'tailwind',4)}break;
      case 'rewind':{
        let best=null,sum=0;for(const a of allies){const s=a.dmgLog.filter(d=>d.t>this.t-5).reduce((x,d)=>x+d.amt,0);if(s>sum){sum=s;best=a}}
        if(best)this.heal(u,best,sum*m);break}
      case 'revive':{
        const T=this.units.find(a=>a.side===u.side&&!a.alive&&!a.tmp&&!a.decoy);if(!T)break;
        this.runUsed[u.cow+':revive']=1;T.alive=true;T.hp=T.maxhp*.4;T.bar=0;T.s={};this.emit({k:'revive',to:T.uid});break}
      case 'echo':{const l=this.lastAb[u.side];if(l&&l!==id)this.cast(u,l,1,{via:1})}break;
      case 'mimic':{const l=this.lastAb[1-u.side];if(l)this.cast(u,l,1,{via:1})}break;
      case 'cow-pat':{const T=one();if(T){this.status(T,'weaken',6);this.status(T,'miss',6,{v:.3})}}break;
      case 'taunt':this.status(u,'taunt',5);this.status(u,'dr',5);break;
      case 'whiteout':for(const f of foes)this.status(f,'miss',4,{v:.3});break;
      case 'phase':this.status(u,'dodge',10,{n:2});break;
      case 'snooze-moo':{const T=foes.filter(f=>!this.has(f,'sleep')).sort((a,b)=>b.atk-a.atk)[0];if(T)this.status(T,'sleep',3)}break;
      case 'iron-hide':this.status(u,'armor',6,{v:.3});break;
      case 'mirror-coat':this.status(u,'reflect',4,{v:.5});break;
      case 'boing':this.status(u,'boing',12);break;
      case 'eternal-vigil':this.status(u,'taunt',5);this.status(u,'regen',5,{pct:.1});break;
      case 'glitch':case 'chaos-roll':{
        const pool=Object.keys(ABILITY).filter(k=>!META[k]&&!TRIGGER[k]&&k!=='revive'&&this.useful(u,k));
        this.cast(u,this.rand(pool),id==='chaos-roll'?2:1,{via:1});break}
      case 'jackpot-spin':for(let i=0;i<3;i++)this.randomBuff(u,this.rand(allies));break;
      case 'lucky-draw':this.randomBuff(u,this.rand(allies));this.clovers+=3;this.emit({k:'clovers',n:3});break;
      case 'prank':{if(foes.length)this.randomDebuff(u,this.rand(foes));if(allies.length)this.randomBuff(u,this.rand(allies))}break;
      case 'rumble-entry':case 'hatch':{
        const s=id==='hatch'?{n:'Chick',e:'🐥',k:'red',f:.4,life:8}:{n:'Brown',e:'',k:'brown',f:.5,life:10},cs=combatStats(s.k,u.lv,u.star);
        this.spawn(u.side,{name:s.n,cow:s.e?'':s.k,emoji:s.e,role:'bruiser',el:'neutral',ab:'headbutt',hp:cs.hp*s.f,atk:cs.atk*s.f,spd:cs.spd,lv:u.lv},s.life);break}
      case 'decoy':this.spawn(u.side,{name:'Decoy',emoji:'🎯',role:'tank',el:'neutral',ab:'',hp:1,atk:0,spd:1,decoy:true},12);break;
    }
  }
  /* the second half of a wind-up ability */
  finishCast(u,id,m,tgtId){
    const A=ABILITY[id],atk=this.atkOf(u);
    if(id==='meteor'){for(const T of this.alive(1-u.side)){this.hurt(u,T,atk*A.power*m,{el:u.el,sure:true,ab:id});if(T.alive)this.imbue(u,T)}return}
    let T=tgtId>=0?this.units[tgtId]:null;if(!T||!T.alive||T.side===u.side)T=this.pick(u);
    if(!T)return;
    this.hurt(u,T,atk*A.power*m,{el:u.el,ab:id});if(T.alive)this.imbue(u,T);
  }
  act(u,extra){
    const A=u.ab?ABILITY[u.ab]:null;
    let id='';
    if(A&&!TRIGGER[u.ab]&&u.cd<=0&&this.useful(u,u.ab))id=u.ab;
    let boot=false;
    if(!id&&u.side===0&&this.rel.has('stampede-boots')){u.nudges=(u.nudges||0)+1;boot=u.nudges%4===0}
    this.emit({k:'act',u:u.uid,ab:id||(boot?'stampede':'nudge')});
    if(id){this.cast(u,id,1+.15*(u.abUp||0));u.cd=A.cd?A.cd*this.cdMult(u):1}
    else if(boot)this.cast(u,'stampede',1);
    else{const T=this.pick(u);if(T){this.strike(u,T,NUDGE.power*(u.side===0&&this.rel.has('overclocked-udder')?.85:1),{ab:'nudge'});if(T.alive)this.imbue(u,T)}}
    u.acts++;
    if(u.passive==='galaxy'&&u.acts%5===0)for(const T of this.alive(1-u.side))this.hurt(u,T,this.atkOf(u)*.6,{el:u.el,ab:'galaxy'});
    if(!extra&&u.alive&&u.passive==='glitched'&&!u.windup&&this.rng()<.1)this.act(u,true);
  }
  /* ---------- the player's Calls ---------- */
  call(type,target){
    if(this.over||this.callCd[type]===undefined||this.callCd[type]>0)return false;
    if(type==='focus'){const T=this.units[target];if(!T||!T.alive||T.side!==1)return false;this.focus={uid:T.uid,until:this.t+FIGHT.CALL_LEN}}
    else for(const u of this.alive(0))this.status(u,'rally',FIGHT.CALL_LEN);
    this.callCd[type]=FIGHT.CALL_CD;this.emit({k:'call',c:type,to:type==='focus'?target:-1});return true;
  }
  /* a simple bot for the headless runs: Rally as soon as it can, Focus the weakest enemy */
  autoCalls(){
    if(this.t<1)return;
    if(this.callCd.rally<=0)this.call('rally');
    if(this.callCd.focus<=0){const f=this.alive(1).filter(x=>!x.decoy).sort((a,b)=>a.hp-b.hp)[0];if(f)this.call('focus',f.uid)}
  }
  /* ---------- one 0.1 second step; returns the events it produced ---------- */
  step(){
    if(this.over)return [];
    const from=this.events.length,DT=FIGHT.DT;
    this.t+=DT;this.tick++;
    for(const k in this.callCd)this.callCd[k]=Math.max(0,this.callCd[k]-DT);
    while(this.calls.length&&this.calls[0].t<=this.t){const c=this.calls.shift();this.call(c.type,c.target)}
    if(this.auto)this.autoCalls();
    for(const u of this.units){
      if(u.alive&&u.expires&&u.expires<=this.t){u.alive=false;u.windup=null;this.emit({k:'down',to:u.uid,u:-1,expire:1})}
    }
    /* starmark releases */
    for(const u of this.units){
      if(!u.alive)continue;const mk=u.s.starmark;
      if(mk&&mk.until<=this.t){delete u.s.starmark;if(mk.stored>0)this.hurt(null,u,mk.stored*mk.bonus,{kind:'dot',el:'cosmic',pierce:true})}
    }
    /* once a second: damage over time, regen, Sapphire */
    if(this.tick%10===0)for(const u of this.units){
      if(!u.alive)continue;
      const b=this.get(u,'burn');if(b)this.hurt(null,u,b.dps*this.dotMult(b.src),{kind:'dot',el:'fire',pierce:true});
      const p=this.get(u,'poison');if(p&&u.alive)this.hurt(null,u,p.dps*p.n*(this.get(u,'soak')?1.5:1)*this.dotMult(p.src),{kind:'dot',el:'nature',pierce:true});
      const r=this.get(u,'regen');if(r&&u.alive)this.heal(null,u,r.pct*u.maxhp);
      if(u.alive&&u.passive==='sapphire'&&Math.round(this.t)%5===0)this.cleanse(u,1);
    }
    /* wind-ups, bars, cooldowns */
    for(const u of this.units){
      if(!u.alive)continue;
      u.cd=Math.max(0,u.cd-DT);
      if(u.windup&&u.windup.until<=this.t){const w=u.windup;u.windup=null;this.finishCast(u,w.id,w.m,w.tgt)}
      if(!u.alive||u.windup||u.decoy||this.has(u,'stun')||this.has(u,'sleep'))continue;
      u.bar+=this.spdOf(u)*FIGHT.BARK*DT;
    }
    const ready=this.units.filter(u=>u.alive&&!u.windup&&!u.decoy&&u.bar>=100).sort((a,b)=>b.bar-a.bar||a.uid-b.uid);
    for(const u of ready){
      if(!u.alive||u.windup||this.has(u,'stun')||this.has(u,'sleep')||u.bar<100)continue;
      u.bar-=100;this.act(u);
      if(this.finished())break;
    }
    if(!this.over&&(this.finished()||this.t>=this.maxT))this.finish();
    return this.events.slice(from);
  }
  /* the fight ends when one side has no real combatants left (summons and decoys do not count) */
  finished(){
    const real=s=>this.units.some(u=>u.side===s&&u.alive&&!u.tmp&&!u.decoy);
    return !real(0)||!real(1);
  }
  finish(){
    const real=s=>this.units.some(u=>u.side===s&&u.alive&&!u.tmp&&!u.decoy);
    this.win=!real(1);
    this.over=true;this.emit({k:'end',win:this.win,timeout:this.t>=this.maxT&&real(0)&&real(1)});
  }
  result(){
    return {win:this.win,t:Math.round(this.t*10)/10,events:this.events,clovers:this.clovers,seed:this.seed,
      units:this.units.map(u=>({uid:u.uid,side:u.side,name:u.name,cow:u.cow,hp:Math.round(u.hp),maxhp:Math.round(u.maxhp),alive:u.alive,tmp:u.tmp}))};
  }
}

/* the headless entry point */
function fight(squad,enemies,seed,opts={}){
  const b=new Battle(squad,enemies,seed,opts);
  let guard=0;while(!b.over&&guard++<5000)b.step();
  return b.result();
}
