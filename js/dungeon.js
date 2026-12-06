/* Cow Dungeon, milestone 2: the practice fight screen.
   Pick up to 3 of your cows, pick a floor, fight one battle against that floor's enemies and watch it play out.
   Practice fights cost nothing and give no rewards (the run map, Hay and rewards arrive in milestones 3 to 5).
   The screen only DRAWS a Battle from combat.js; all rules live there. Clicks use data-dg so events.js ignores them. */
let dgB=null,dgSeed=0,dgSpeed=1,dgAcc=0,dgLog=[],dgBuilt=0,dgArmed=false;
const DG_KINDS=[['fight','Fight'],['elite','Elite'],['boss','Boss']];
const DG_ST={burn:'🔥',chill:'❄️',shock:'⚡',soak:'💧',poison:'☠️',weaken:'⬇️',stun:'💫',sleep:'💤',taunt:'🎯',armor:'🛡️',atkUp:'⬆️',tailwind:'🌬️',spdUp:'⏩',rally:'📣',regen:'💚',dodge:'👻',reflect:'🪞',boing:'🪀',starmark:'⭐',miss:'🌫️',gravity:'🕳️'};
const DG_SHOW=new Set(['burn','chill','shock','soak','poison','weaken','stun','sleep','shield','armor','dodge','angel','immortal','starmark','stagger']);
const DG_NAME={burn:'Burn',chill:'Chill',shock:'Shock',soak:'Soak',poison:'Poison',weaken:'Weaken',stun:'Stun',sleep:'Asleep',shield:'Shield',armor:'Armor',dodge:'Phase',angel:'Guardian!',immortal:'Deathless!',starmark:'Starmark',stagger:'Stagger'};
const DG_COMBO={steam:'STEAM!',shatter:'SHATTER!',conduct:'CONDUCT!',fracture:'FRACTURE!',wildfire:'WILDFIRE!',blackhole:'BLACK HOLE!'};

/* like btn() in core.js, but with data-dg so that events.js leaves these clicks alone */
const dbtn=(act,label,arg='',cls='',off=false)=>`<button data-dg="${act}" data-arg="${arg}" class="${cls}"${off?' disabled':''}>${label}</button>`;
const dgSquad=()=>(S.dg.squad=S.dg.squad.filter(id=>S.cows[id]&&BY[id]).slice(0,3));
const dgEntry=id=>({id,lv:S.cows[id].lv,star:S.cows[id].star,fx:S.cows[id].fx||[]});
const dgEnemies=()=>encounter(S.dg.floor,S.dg.kind,mulberry32((dgSeed^0x9e3779b9)>>>0));
const dgNewSeed=()=>{dgSeed=(Math.floor(Math.random()*4e9)+1)>>>0};
dgNewSeed();
const dgPct=(a,b)=>Math.max(0,Math.min(100,a/b*100));
const dgChips=id=>{const d=cdata(id);return `<span class="dgchip">${ROLE[d.role].name}</span><span class="dgchip el-${d.el}">${EL[d.el].name}</span>`};

/* ---------- setup screen ---------- */
function dgCowCard(id){
  const c=S.cows[id],k=BY[id],d=cdata(id),s=combatStats(id,c.lv,c.star),on=dgSquad().includes(id),full=dgSquad().length>=3;
  const A=ABILITY[d.ab],P=d.passive&&PASSIVE[d.passive];
  return `<div class="cow dgcow${on?' sel':''}">${art(k)}<h3>${k.name}</h3><span class="r r${k.r}">${R[k.r]}</span>
  <div class="dgchips">${dgChips(id)}</div>
  <small>Level ${c.lv} · ${c.star}★ · HP ${Math.round(s.hp)} · ATK ${s.atk.toFixed(1)} · SPD ${Math.round(s.spd)}</small>
  <small class="dgab"><b>${A.name}</b> · ${A.text}</small>${P?`<small class="dgab"><b>${P.name}</b> · ${P.text}</small>`:''}
  ${dbtn('dgpick',on?'In squad (remove)':'Add to squad',id,on?'go':'',!on&&full)}</div>`;
}
function dgEnemyCard(e){
  return `<div class="dgu foe dgpre"><div class="dgart"><span class="em">${e.emoji}</span></div><b class="nm">${e.name}</b>${e.boss?'<span class="dgchip boss">Boss</span>':e.elite?'<span class="dgchip boss">Elite</span>':''}
  <div class="dgchips"><span class="dgchip">${ROLE[e.role].name}</span><span class="dgchip el-${e.el}">${EL[e.el].name}</span></div>
  <small>HP ${e.hp} · ATK ${e.atk} · SPD ${Math.round(e.spd)}</small><small class="dgab"><b>${ABILITY[e.ab].name}</b></small></div>`;
}
function dgSetupHTML(){
  const g=S.dg,sq=dgSquad(),owned=best(),act=actOf(g.floor),en=dgEnemies();
  const slots=[0,1,2].map(i=>sq[i]?`<div class="dgslot on">${art(BY[sq[i]])}<b>${BY[sq[i]].name.replace(' cow','')}</b></div>`:`<div class="dgslot"><span class="mute">Empty</span></div>`).join('');
  return `<div class="panel"><h2 style="margin:0 0 6px">Cow Dungeon <span class="dgchip boss">Practice</span></h2>
  <p class="mute">Choose up to three cows and a floor, then fight one battle. Cows act when their speed bar fills. Use <b>Rally</b> (everyone acts sooner) and <b>Focus</b> (everyone hits one enemy) during the fight. Practice fights cost nothing and give no rewards yet.</p></div>
  <h2>1. Your squad</h2><div class="dgslots">${slots}</div>
  <div class="row" style="margin:8px 0">${dbtn('dgbest','Pick my best three','','',!owned.length)}${sq.length?dbtn('dgclear','Clear squad'):''}</div>
  <div class="grid">${owned.map(dgCowCard).join('')}</div>
  <h2>2. The floor</h2>
  <div class="panel"><div class="row"><b class="grow">Floor ${g.floor} · ${ACT_NAME[act]}${g.floor>24?' (endless, +12% per floor)':''}</b>${dbtn('dgfloor','−10','-10','',g.floor<=10)}${dbtn('dgfloor','−1','-1','',g.floor<=1)}${dbtn('dgfloor','+1','1','',g.floor>=99)}${dbtn('dgfloor','+10','10','',g.floor>=90)}</div>
  <div class="row" style="margin-top:8px">${DG_KINDS.map(([k,n])=>dbtn('dgkind',n,k,g.kind===k?'go':'')).join('')}${dbtn('dgseed','Reroll enemies')}</div></div>
  <div class="dgfoes">${en.map(dgEnemyCard).join('')}</div>
  <div class="row" style="margin-top:14px">${dbtn('dgstart','Start fight','','go',!sq.length)}${sq.length?'':'<span class="mute">Add at least one cow first.</span>'}</div>`;
}

/* ---------- the arena ---------- */
function dgUnitHTML(u){
  const b=dgB,A=u.ab&&ABILITY[u.ab];
  return `<div class="dgu${u.side?' foe':''}${u.alive?'':' down'}${b.focus&&b.focus.uid===u.uid&&b.focus.until>b.t?' focused':''}${u.tmp?' tmp':''}" id="dgu${u.uid}" ${u.side&&u.alive?`data-dg="tgt" data-arg="${u.uid}" role="button" tabindex="0" aria-label="Focus ${u.name}"`:''}>
  <div class="fl"></div><div class="dgart">${u.cow?art(BY[u.cow]):`<span class="em">${u.emoji}</span>`}</div>
  <b class="nm">${u.name}</b>
  <div class="hpb"><i style="width:${dgPct(u.hp,u.maxhp)}%"></i><span>${Math.ceil(u.hp)} / ${Math.ceil(u.maxhp)}</span></div>
  <div class="barb"><i style="width:${Math.min(100,u.bar)}%"></i></div>
  <div class="stt"></div><small class="abn">${A?A.name:'Nudge'}</small></div>`;
}
const dgArenaInner=()=>{const us=dgB.units.filter(u=>!(u.tmp&&!u.alive));
  return `<div class="dgside">${us.filter(u=>!u.side).map(dgUnitHTML).join('')}</div><div class="dgvs">VS</div><div class="dgside">${us.filter(u=>u.side).map(dgUnitHTML).join('')}</div>`};
function dgFightHTML(){
  const b=dgB,g=S.dg;
  return `<div class="panel"><div class="row"><b class="grow">Floor ${g.floor} · ${ACT_NAME[actOf(g.floor)]} · <span id="dgT">${b.t.toFixed(0)}</span>s</b>
  ${[1,2,4].map(n=>dbtn('dgspeed','×'+n,n,dgSpeed===n?'go':'',b.over)).join('')}${dbtn('dgskip','Skip','','',b.over)}</div></div>
  <div id="dgArena" class="dgb">${dgArenaInner()}</div>
  <div class="row dgcalls"><button id="dgRally" data-dg="rally" class="go">Rally</button><button id="dgFocus" data-dg="focus" aria-pressed="${dgArmed}">Focus</button><span class="mute" id="dgHint"></span></div>
  <div id="dgLog" class="panel dglog">${dgLog.map(x=>`<div>${x}</div>`).join('')}</div><div id="dgRes">${b.over?dgResultHTML():''}</div>`;
}
function dgResultHTML(){
  const b=dgB,r=b.result(),mine=r.units.filter(u=>u.side===0&&!u.tmp),left=mine.reduce((a,u)=>a+u.hp,0),tot=mine.reduce((a,u)=>a+u.maxhp,0);
  const down=mine.filter(u=>!u.alive).length;
  return `<div class="panel dgres ${r.win?'win':'lose'}"><h2 style="margin:0">${r.win?'Victory!':b.t>=b.maxT?'Out of time':'Defeat'}</h2>
  <p>${r.win?'Your squad cleared the floor':'Your squad was beaten'} in <b>${r.t.toFixed(1)}</b> seconds. ${r.win?`Health left: <b>${Math.round(left/tot*100)}%</b>, cows down: <b>${down}</b>.`:''}${r.clovers?` Clovers found: <b>${r.clovers}</b>.`:''} <span class="mute">Practice fight: no rewards.</span></p>
  <div class="row">${dbtn('dgagain','Replay this fight','','go')}${dbtn('dgnew','New enemies')}${dbtn('dgback','Back to squad')}</div></div>`;
}
function dungeonHTML(){return dgB?dgFightHTML():dgSetupHTML()}

/* ---------- drawing a running fight ---------- */
function dgFloat(uid,text,cls){
  const el=document.querySelector('#dgu'+uid+' .fl');if(!el)return;
  while(el.childNodes.length>4)el.removeChild(el.firstChild);
  const s=document.createElement('span');s.className=cls;s.textContent=text;el.appendChild(s);setTimeout(()=>s.remove(),1100);
}
function dgFlash(uid,cls){const el=document.getElementById('dgu'+uid);if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
function dgSay(t){dgLog.push(t);if(dgLog.length>7)dgLog.shift()}
function dgEvents(evs,animate=true){
  const b=dgB,nm=i=>i>=0&&b.units[i]?b.units[i].name:'Someone';
  for(const e of evs){
    switch(e.k){
      case 'act':if(e.ab!=='nudge'){const u=b.units[e.u];if(animate)dgFloat(e.u,ABILITY[e.ab].name,'abil');dgSay(`${u.name} uses ${ABILITY[e.ab].name}.`);if(animate&&!u.side&&typeof moo==='function'&&Math.random()<.35)moo()}break;
      case 'hit':case 'dot':case 'counter':case 'reflect':
        if(e.amt>=.5){if(animate){dgFloat(e.to,'−'+Math.round(e.amt),'dmg'+(b.units[e.to].side?' e':''));dgFlash(e.to,'hit');if(typeof sfx==='function'&&e.k==='hit')sfx('plop',{gap:160,rate:.8+Math.random()*.4})}}
        break;
      case 'heal':if(animate&&e.amt>=.5)dgFloat(e.to,'+'+Math.round(e.amt),'heal');break;
      case 'absorb':if(animate)dgFloat(e.to,'Blocked','st');break;
      case 'miss':if(animate)dgFloat(e.to,'Miss','st');break;
      case 'dodge':if(animate)dgFloat(e.to,'Dodge','st');break;
      case 'status':if(animate&&DG_SHOW.has(e.s))dgFloat(e.to,DG_NAME[e.s]||e.s,'st');break;
      case 'combo':if(animate)dgFloat(e.to,DG_COMBO[e.c]||e.c,'combo');dgSay(`${DG_COMBO[e.c]||e.c} on ${nm(e.to)}`);break;
      case 'windup':if(animate)dgFloat(e.u,'Winding up…','abil');dgSay(`${nm(e.u)} is winding up ${ABILITY[e.ab].name}!`);break;
      case 'interrupt':if(animate)dgFloat(e.u,'Interrupted!','combo');dgSay(`${nm(e.u)} was interrupted!`);break;
      case 'execute':dgSay(`${nm(e.to)} was executed.`);break;
      case 'down':if(!e.expire)dgSay(`${nm(e.to)} is down.`);break;
      case 'revive':dgSay(`${nm(e.to)} is back on its hooves!`);break;
      case 'spawn':dgSay(`${nm(e.to)} joins the fight.`);break;
      case 'call':dgSay(e.c==='rally'?'Rally! Your cows speed up.':`Focus! Everyone targets ${nm(e.to)}.`);if(animate&&typeof sfx==='function')sfx('whoosh',{gap:300});break;
      case 'clovers':dgSay(`+${e.n} Clovers`);break;
      case 'end':dgSay(e.win?'Victory!':'Your squad has fallen.');if(typeof sfx==='function'&&e.win)sfx('victory',{solo:1});break;
    }
  }
}
function dgUpdate(){
  const b=dgB;if(!b||tab!=='Dungeon')return;
  const arena=$('#dgArena');if(!arena)return;
  /* a unit appeared, or one came back from the dead: redraw the board */
  const shown=arena.querySelectorAll('.dgu').length,want=b.units.filter(u=>!(u.tmp&&!u.alive)).length;
  if(shown!==want||b.units.some(u=>u.alive&&document.getElementById('dgu'+u.uid)&&document.getElementById('dgu'+u.uid).classList.contains('down'))){arena.innerHTML=dgArenaInner()}
  for(const u of b.units){
    const el=document.getElementById('dgu'+u.uid);if(!el)continue;
    el.classList.toggle('down',!u.alive);el.classList.toggle('windup',!!u.windup);
    el.classList.toggle('focused',!!(b.focus&&b.focus.uid===u.uid&&b.focus.until>b.t&&u.alive));
    el.querySelector('.hpb i').style.width=dgPct(u.hp,u.maxhp)+'%';el.querySelector('.hpb span').textContent=Math.ceil(u.hp)+' / '+Math.ceil(u.maxhp);
    el.querySelector('.barb i').style.width=(u.windup?dgPct(b.t-(u.windup.until-ABILITY[u.windup.id].windup),ABILITY[u.windup.id].windup):Math.min(100,u.bar))+'%';
    let s='';for(const k in DG_ST)if(b.get(u,k))s+=DG_ST[k];if(u.shield&&u.shield.until>b.t&&u.shield.amt>0)s+='🔰';
    el.querySelector('.stt').textContent=s;
  }
  const T=$('#dgT');if(T)T.textContent=b.t.toFixed(0);
  const r=$('#dgRally'),f=$('#dgFocus'),h=$('#dgHint');
  if(r){const c=b.callCd.rally;r.disabled=b.over||c>0;r.textContent=c>0&&!b.over?`Rally ${Math.ceil(c)}s`:'Rally'}
  if(f){const c=b.callCd.focus;f.disabled=b.over||c>0;f.setAttribute('aria-pressed',dgArmed);f.textContent=c>0&&!b.over?`Focus ${Math.ceil(c)}s`:dgArmed?'Tap an enemy':'Focus'}
  if(h)h.textContent=b.over?'':b.callCd.focus<=0?'Tap an enemy to Focus it.':'';
  const L=$('#dgLog');if(L)L.innerHTML=dgLog.map(x=>`<div>${x}</div>`).join('');
  if(b.over&&$('#dgRes')&&!$('#dgRes').innerHTML){$('#dgRes').innerHTML=dgResultHTML()}
}
function dgStart(seed){
  const sq=dgSquad();if(!sq.length)return;
  if(seed!==undefined)dgSeed=seed;
  dgB=new Battle(sq.map(dgEntry),dgEnemies(),dgSeed,{});
  dgLog=[];dgAcc=0;dgArmed=false;dgSay('The fight begins!');
}
function dgSkip(){
  const b=dgB;if(!b||b.over)return;let n=0;const from=b.events.length;
  while(!b.over&&n++<2000)b.step();
  dgEvents(b.events.slice(from),false);
  render();dgUpdate();
}
/* one real-time tick: advance the battle by (50 ms x speed) of fight time */
setInterval(()=>{
  const b=dgB;if(!b||b.over||tab!=='Dungeon'||document.hidden)return;
  dgAcc+=.05*dgSpeed;let evs=[];
  while(dgAcc>=FIGHT.DT&&!b.over){dgAcc-=FIGHT.DT;evs=evs.concat(b.step())}
  if(evs.length)dgEvents(evs);
  dgUpdate();
},50);

/* ---------- clicks ---------- */
function dgClick(e){
  const t=e.target.closest('[data-dg]');if(!t)return;
  if(t.tagName!=='BUTTON'&&t.dataset.dg!=='tgt')return;
  const a=t.dataset.dg,x=t.dataset.arg,g=S.dg;
  if(a==='tgt'){if(dgB&&!dgB.over&&dgB.call('focus',+x)){dgArmed=false;dgEvents(dgB.events.slice(-1));dgUpdate()}return}
  if(a==='rally'){if(dgB&&dgB.call('rally')){dgEvents(dgB.events.slice(-1));dgUpdate()}return}
  if(a==='focus'){dgArmed=!dgArmed;dgUpdate();return}
  if(a==='dgpick'){const sq=dgSquad(),i=sq.indexOf(x);if(i>=0)sq.splice(i,1);else if(sq.length<3)sq.push(x)}
  if(a==='dgbest')g.squad=best().slice(0,3);
  if(a==='dgclear')g.squad=[];
  if(a==='dgfloor')g.floor=Math.max(1,Math.min(99,g.floor+(+x)));
  if(a==='dgkind'){g.kind=x;if(x==='boss')g.floor=Math.ceil(g.floor/8)*8}
  if(a==='dgseed')dgNewSeed();
  if(a==='dgstart')dgStart();
  if(a==='dgagain')dgStart(dgB?dgB.seed:undefined);
  if(a==='dgnew'){dgNewSeed();dgStart()}
  if(a==='dgback'){dgB=null;dgNewSeed()}
  if(a==='dgspeed')dgSpeed=+x;
  if(a==='dgskip'){dgSkip();return}
  save();render();dgUpdate();
}
document.addEventListener('click',dgClick);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.dg==='tgt'){e.preventDefault();dgClick({target:e.target})}});
