/* Cow Dungeon screens: the home screen, the run (map, fights, shop, rest, events, relic picks), the payout and the practice arena.
   All rules live in dungeon.js (the run), combat.js (a fight) and enemies.js; this file only DRAWS them and turns clicks into calls.
   Clicks use data-dg so events.js ignores them. The run is saved after every step (S.dg.run), a fight in progress is not:
   closing the tab mid-fight puts you back at the start of that same fight (same enemies, same seed). */
let dgStop=0,dgBannerOn=false,dgB=null,dgSeed=0,dgSpeed=1,dgAcc=0,dgLog=[],dgArmed=false,dgRunFight=false,dgSettled=false,dgSum=null,dgRetire=false,dgPracOpen=false,dgHayShown=-1;
const DG_KINDS=[['fight','Fight'],['elite','Elite'],['boss','Boss']];
const DG_ST={burn:'🔥',chill:'❄️',shock:'⚡',soak:'💧',poison:'☠️',weaken:'⬇️',stun:'💫',sleep:'💤',taunt:'🎯',armor:'🛡️',atkUp:'⬆️',tailwind:'🌬️',spdUp:'⏩',rally:'📣',regen:'💚',dodge:'👻',reflect:'🪞',boing:'🪀',starmark:'⭐',miss:'🌫️',gravity:'🕳️'};
const DG_SHOW=new Set(['burn','chill','shock','soak','poison','weaken','stun','sleep','shield','armor','dodge','angel','immortal','starmark','stagger']);
const DG_NAME={burn:'Burn',chill:'Chill',shock:'Shock',soak:'Soak',poison:'Poison',weaken:'Weaken',stun:'Stun',sleep:'Asleep',shield:'Shield',armor:'Armor',dodge:'Phase',angel:'Guardian!',immortal:'Deathless!',starmark:'Starmark',stagger:'Stagger'};
const DG_COMBO={steam:'STEAM!',shatter:'SHATTER!',conduct:'CONDUCT!',fracture:'FRACTURE!',wildfire:'WILDFIRE!',blackhole:'BLACK HOLE!'};
/* feel: ring colours and number colours per element, per status, and which status sound plays */
const DG_EL={fire:'#ff7a2a',ice:'#8fd8ff',lightning:'#ffe94a',water:'#5aa8ff',nature:'#6cc04a',shadow:'#8a5fd0',light:'#fff3a0',metal:'#c8cdd4',earth:'#b88a50',air:'#bfeeea',cosmic:'#a58bff',cycle:'#ffffff',neutral:'#ffffff'};
const DG_ELT={fire:'#e8530e',ice:'#1e90d0',lightning:'#c9a100',water:'#2a6fe0',nature:'#2e9e3a',shadow:'#7a3fc0',light:'#d99a00',metal:'#6a737d',earth:'#9a6a30',air:'#3aa6a0',cosmic:'#6a4de0',cycle:'#d62d20',neutral:'#d62d20'};
const DG_STCOL={burn:'#e8530e',chill:'#1e90d0',shock:'#c9a100',soak:'#2a6fe0',poison:'#7a3fc0',weaken:'#666',stun:'#c9a100',sleep:'#5a6ab0',shield:'#1e90d0',armor:'#6a737d',dodge:'#6a4de0',angel:'#d99a00',immortal:'#d99a00',starmark:'#6a4de0',stagger:'#9a6a30'};
const DG_SSND={burn:'dgBurn',chill:'dgChill',shock:'dgShock',soak:'dgSoak',poison:'dgPoison',weaken:'dgWeaken',stun:'dgStun',sleep:'dgSleep',shield:'dgShield',armor:'dgShield',stagger:'dgBlock',angel:'dgRelic',immortal:'dgRelic'};
const DG_FXP=['stun','sleep','burn','chill','shock','poison','soak','weaken'];      // the one status that tints a unit's art (first match wins)
const DG_BOSSN=new Set(Object.values(BOSS_NAME));
const dgPart=(t,cls='')=>`<span class="dgpart ${cls}" aria-hidden="true">${(typeof pathArt==='function'&&pathArt(t))||NODE[t].emoji}</span>`;
const DG_KEEP=['Browse all you like. Prices are not a suggestion.','Hay is dear today. The cows eat well, the shopkeeper eats better.','No refunds. No returns. No questions about the goat.','Sharp horns, sharper prices.','I was here last floor too. Do not ask how.'];
const dgKeeper=run=>`<span class="dgpart keeper" aria-hidden="true">${typeof keeperArt==='function'?keeperArt():'🛒'}</span>`;
const DG_SND_OK=new Set(['dgHit1','dgHit2','dgHit3','dgCowHurt','dgCowFaint','dgFoeDown','dgFightStart','dgHeal','dgShopOpen','cash','victory','dgRally','dgEvent']);
const dgSnd=(n,o)=>DG_SND_OK.has(n)&&typeof sfx==='function'?sfx(n,o):null;
const dgRnd=(a,b)=>a+Math.random()*(b-a);
/* enemy art: a drawn SVG when enemyart.js has one, the cow sprite for cow-bosses, else the old emoji */
const dgRC=id=>{try{const c=BY[id];return c&&typeof RC!=='undefined'?RC[c.r]:''}catch(e){return ''}};
const dgArtOf=e=>e.cow?art(BY[e.cow]):((typeof enemyArt==='function'&&enemyArt(e.name))||`<span class="em">${e.emoji}</span>`);
const dgMini=e=>e.cow?`<span class="dgmini">${art(BY[e.cow])}</span>`:(typeof enemyArt==='function'&&enemyArt(e.name)?`<span class="dgmini">${enemyArt(e.name)}</span>`:`<span class="em">${e.emoji||'🐮'}</span>`);

/* like btn() in core.js, but with data-dg so that events.js leaves these clicks alone */
const dbtn=(act,label,arg='',cls='',off=false)=>`<button data-dg="${act}" data-arg="${arg}" class="${cls}"${off?' disabled':''}>${label}</button>`;
const dgSquad=()=>(S.dg.squad=S.dg.squad.filter(id=>S.cows[id]&&BY[id]).slice(0,3));
const dgEntry=id=>({id,lv:S.cows[id].lv,star:S.cows[id].star,fx:S.cows[id].fx||[]});
const dgEnemies=()=>encounter(S.dg.floor,S.dg.kind,mulberry32((dgSeed^0x9e3779b9)>>>0));
const dgNewSeed=()=>{dgSeed=(Math.floor(Math.random()*4e9)+1)>>>0};
dgNewSeed();
const dgPct=(a,b)=>Math.max(0,Math.min(100,a/b*100));
const dgChips=id=>{const d=cdata(id);return `<span class="dgchip">${ROLE[d.role].name}</span><span class="dgchip el-${d.el}">${EL[d.el].name}</span>`};
const dgNm=id=>BY[id].name.replace(' cow','');
const dgNow=()=>Date.now();
const dgToday=()=>day(Date.now());
const dgActName=f=>f>100?'Endless '+ACT_NAME[2]:ACT_NAME[actOf(f)];
const dgHpMax=c=>Math.round(combatStats(c.id,c.lv,c.star).hp*Math.max(.3,(1+.2*c.hpB)*(1-.15*c.cur)));
const dgClock=ms=>{const s=Math.ceil(ms/1000);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),p=n=>String(n).padStart(2,'0');return h?h+':'+p(m)+':'+p(s%60):m+':'+p(s%60)};

/* ---------- squad picker (used by runs and by practice) ---------- */
function dgCowCard(id){
  const c=S.cows[id],k=BY[id],d=cdata(id),s=combatStats(id,c.lv,c.star),on=dgSquad().includes(id),full=dgSquad().length>=3;
  const A=ABILITY[d.ab],P=d.passive&&PASSIVE[d.passive];
  return `<div class="cow dgcow${on?' sel':''}" data-rar="${k.r}">${art(k)}<h3>${k.name}</h3><span class="r r${k.r}">${R[k.r]}</span>${(c.fx||[]).length?`<div class="c-fx">${c.fx.map(f=>`<b class="c-chip" style="--fx:${FX[f].c}">${FX[f].name}</b>`).join('')}</div>`:''}
  <div class="dgchips">${dgChips(id)}</div>
  <small>Level ${c.lv} · ${c.star}★ · HP ${Math.round(s.hp)} · ATK ${s.atk.toFixed(1)} · SPD ${Math.round(s.spd)}</small>
  <small class="dgab spell" data-el="${d.el}"><b>${A.name}</b> · ${A.text}</small>${P?`<small class="dgab"><b>${P.name}</b> · ${P.text}</small>`:''}
  ${dbtn('dgpick',on?'In squad (remove)':'Add to squad',id,on?'go':'',!on&&full)}</div>`;
}
function dgSquadHTML(title){
  const sq=dgSquad(),owned=best();
  const slots=[0,1,2].map(i=>sq[i]?`<div class="dgslot on">${art(BY[sq[i]])}<b>${dgNm(sq[i])}</b></div>`:`<div class="dgslot"><span class="mute">Empty</span></div>`).join('');
  return `<h2>${title}</h2><div class="dgslots">${slots}</div>
  <div class="row" style="margin:8px 0">${dbtn('dgbest','Pick my best three','','',!owned.length)}${sq.length?dbtn('dgclear','Clear squad'):''}</div>
  <div class="grid">${owned.map(dgCowCard).join('')}</div>`;
}

/* ---------- enemies ---------- */
function dgEnemyCard(e){
  return `<div class="dgu foe dgpre${e.boss?' boss':''}"><div class="dgart">${dgArtOf(e)}</div><b class="nm">${e.name}</b>${e.boss?'<span class="dgchip boss">Boss</span>':e.elite?'<span class="dgchip boss">Elite</span>':''}
  <div class="dgchips"><span class="dgchip">${ROLE[e.role].name}</span><span class="dgchip el-${e.el}">${EL[e.el].name}</span></div>
  <small>HP ${e.hp} · ATK ${e.atk} · SPD ${Math.round(e.spd)}</small><small class="dgab spell" data-el="${e.el}"><b>${ABILITY[e.ab].name}</b></small>${e.mech?`<small class="dgab"><b>${PASSIVE[e.passive].name}</b> · ${e.mech}</small>`:''}</div>`;
}
const dgFoeMini=e=>`<div class="dgfoemini">${dgMini(e)} <b>${e.name}</b>${e.boss?' <span class="dgchip boss">Boss</span>':e.elite?' <span class="dgchip boss">Elite</span>':''} <span class="dgchip">${ROLE[e.role].name}</span><span class="dgchip el-${e.el}">${EL[e.el].name}</span> <small>HP ${e.hp} · ATK ${e.atk}</small>${e.mech?`<small class="dgab">${e.mech}</small>`:''}</div>`;

/* ---------- the home screen ---------- */
function dgPips(){const h=S.dg.hay;return Array.from({length:DG_TUNE.hayMax},(_,i)=>`<i class="dgpip${i<h?' on':''}"></i>`).join('')}
function dgHayText(){const dg=S.dg,now=dgNow();Dg.hay(dg,now);return dg.hay>=DG_TUNE.hayMax?'full':'next in '+dgClock(Dg.hayIn(dg,now))}
function dgRecapHTML(){
  const r=S.dg.recap;if(!r)return '';
  const bits=r.berries||!r.cp?[`<b>${r.berries}</b> berries`]:[];if(r.cp)bits.push(`<b>${r.cp}</b> Conveyor pull${r.cp>1?'s':''}`);if(r.epics)bits.push(`<b>${r.epics.length}</b> Epic pull${r.epics.length>1?'s':''}`);else if(r.tickets)bits.push(`<b>${r.tickets}</b> Epic pull ticket${r.tickets>1?'s':''}`);if(r.bells)bits.push(`<b>${r.bells}</b> Golden Cowbell${r.bells>1?'s':''}`);
  return `<div class="panel dgrecap ${r.newBest?'rec':''}"><div class="row"><h2 class="grow" style="margin:0">${r.newBest?'New depth record! ':''}Run over: depth ${r.depth}${r.daily?' <span class="dgchip boss">Daily</span>':''}</h2>${dbtn('dgrecapx','Close')}</div>
  <p>You cleared <b>${r.depth}</b> floor${r.depth===1?'':'s'}${r.depth>=1?' and earned '+bits.join(', ')+'.':'.'}${r.newBest&&r.prevBest?` Your old record was ${r.prevBest}.`:''}</p>
  ${(r.cows||[]).length?`<p>🐮 <b>New cow${r.cows.length>1?'s':''} from the bosses:</b> ${r.cows.map((id,i)=>BY[id].name+(r.notes&&r.notes[i]?' <small>('+r.notes[i].replace(/\.$/,'').toLowerCase()+')</small>':'')).join(', ')}.</p>`:''}
  ${(r.epics||[]).length?`<p>${ico('star')} <b>Epic pull${r.epics.length>1?'s':''} opened:</b> ${r.epics.map(e=>BY[e.id].name+' <small>('+e.note.replace(/\.$/,'').toLowerCase()+')</small>').join(', ')}.</p>`:''}
  ${(r.bosses||[]).length?`<p class="mute">Bosses beaten this run: ${r.bosses.map(b=>BOSS_NAME[b]).join(', ')}.</p>`:''}
  ${(r.unlocked||[]).length?`<p>🔓 <b>Relics unlocked:</b> ${r.unlocked.map(id=>RELICS[id].emoji+' '+RELICS[id].name).join(', ')}.</p>`:''}
  <p class="mute">${r.fights} fight${r.fights===1?'':'s'}, ${r.clovers} Clovers earned, ${r.relics.length} relic${r.relics.length===1?'':'s'}: ${r.relics.length?r.relics.map(id=>RELICS[id].emoji+' '+RELICS[id].name).join(', '):'none'}.</p></div>`;
}
function dgHomeHTML(){
  const g=S.dg,now=dgNow(),today=dgToday(),sq=dgSquad();Dg.hay(g,now);Dg.unlock(g);dgHayShown=g.hay;
  const errN=Dg.canStart(g,now,today,false),errD=Dg.canStart(g,now,today,true),next=(Math.floor(g.best/10)+1)*10;
  const daily=g.dailyLast&&g.dailyLast.day===today?`Today's daily run: depth ${g.dailyLast.depth}.`:'A new seed every day, the same for everyone. Free, once a day, 50% more berries.';
  const boss=Object.keys(BOSS_NAME).map(b=>`<span class="dgbk${g.bossKills[b]?' on':''}" title="${BOSS_NAME[b]}">${g.bossKills[b]?'✓':'·'} ${BOSS_NAME[b]}</span>`).join('');
  return dgRecapHTML()+`<div class="panel dgmain"><h2 style="margin:0 0 4px">Cow Dungeon</h2>
  <p class="mute">Take up to three cows through a run of random paths. Fight, shop, rest, find relics, and see how deep you can get. Cows are never lost and your barn keeps earning poo while you play.</p>
  <div class="dgstats"><div><small>Depth record</small><b>${g.best}</b></div><div><small>Runs</small><b>${g.runs}</b></div><div><small>Next Golden Cowbell</small><b>depth ${next}</b></div>
  <div><small>Hay · <span data-hay>${dgHayText()}</span></small><span class="dgpips" data-pips>${dgPips()}</span></div></div>
  <div class="row" style="margin-top:10px">${dbtn('dgrun','Start a run (1 Hay)','n','go',!!errN||!sq.length)}${dbtn('dgrun','Daily run (free)','d','go',!!errD||!sq.length)}</div>
  <p class="mute">${!sq.length?'Add at least one cow to your squad below to start.':errN?errN+' ':''}${daily}</p>
  <div class="dgbosses">First-time boss rewards (a new cow and an Epic pull that opens by itself): ${boss}</div></div>`
  +dgSquadHTML('Your squad')
  +`<details class="panel dgprac" data-dgp="c" ${dgPracOpen==='c'?'open':''}><summary><b>Relics (${g.relics.length} of ${RELIC_ORDER.length} unlocked)</b></summary><div class="dgrelgrid">${RELIC_ORDER.map(id=>{const R_=RELICS[id],on=g.relics.includes(id);return `<div class="dgrelc${on?'':' lock'}"><b>${on?R_.emoji+' '+R_.name:'🔒 Locked'}</b><small>${on?R_.text:'Reach depth '+R_.unlock+' to unlock.'}</small></div>`}).join('')}</div></details>`
  +dgPracticeHTML();
}
function dgPracticeHTML(){
  const g=S.dg,sq=dgSquad(),en=dgEnemies();
  return `<details class="panel dgprac" data-dgp="p" ${dgPracOpen==='p'?'open':''}><summary><b>Practice arena</b> <span class="mute">free fights, no rewards</span></summary>
  <p class="mute">Try your squad against any floor. Use the squad above. Nothing is spent and nothing is earned.</p>
  <div class="row"><b class="grow">Floor ${g.floor} · ${dgActName(g.floor)}${g.floor>100?' (+3% per floor)':''}</b>${dbtn('dgfloor','−10','-10','',g.floor<=10)}${dbtn('dgfloor','−1','-1','',g.floor<=1)}${dbtn('dgfloor','+1','1','',g.floor>=120)}${dbtn('dgfloor','+10','10','',g.floor>=111)}</div>
  <div class="row" style="margin-top:8px">${DG_KINDS.map(([k,n])=>dbtn('dgkind',n,k,g.kind===k?'go':'')).join('')}${dbtn('dgseed','Reroll enemies')}</div>
  <div class="dgfoes">${en.map(dgEnemyCard).join('')}</div>
  <div class="row" style="margin-top:12px">${dbtn('dgstart','Start practice fight','','go',!sq.length)}${sq.length?'':'<span class="mute">Add at least one cow first.</span>'}</div></details>`;
}

/* ---------- the run ---------- */
function dgSquadStatus(run){
  return `<div class="dgsq">${run.squad.map(c=>{const mx=dgHpMax(c),lv=c.hpf<.35?' low':c.hpf<.65?' mid':'';const tags=[`Ability Lv ${c.abUp+1}`,c.hpB?`+${c.hpB*20}% HP`:'',c.atkB?`+${c.atkB*15}% ATK`:'',c.cur?'Cursed':''].filter(Boolean);return `<div class="dgsqc${lv}" style="--rc:${dgRC(c.id)||'#b9dd8f'}"><div class="dgart">${art(BY[c.id])}</div><b>${dgNm(c.id)}</b>
  <div class="hpb"><i style="width:${c.hpf*100}%"></i><span>${Math.ceil(c.hpf*mx)} / ${mx}</span></div>
  <div class="dgtags">${tags.map((t,i)=>`<span class="${t==='Cursed'?'cur':i?'up':''}">${t}</span>`).join('')}</div></div>`}).join('')}</div>`;
}
function dgHud(run){
  const trail=run.trail.slice(-14).map(t=>`<span data-t="${t}" title="${NODE[t].name}">${(typeof pathArt==='function'&&pathArt(t))||NODE[t].emoji}</span>`).join('');
  return `<div class="panel dghud"><div class="row"><b class="grow">Floor ${run.floor} · ${dgActName(run.floor)}${run.daily?' <span class="dgchip boss">Daily</span>':''}</b><span class="dgclv" title="Clovers only exist during a run">🍀 <b>${run.clovers}</b> Clovers</span>
  ${dgRetire?`<b>End the run here?</b>${dbtn('dgretire2','Yes, end it','','go')}${dbtn('dgcancel','Keep going')}`:dbtn('dgretire','End run')}</div>
  ${trail?`<div class="dgtrail" aria-label="Path so far">${trail}<span class="dgnow">▶</span></div>`:''}
  ${dgSquadStatus(run)}
  ${run.relics.length?`<details class="dgrelwrap" data-dgp="r" ${dgPracOpen==='r'?'open':''}><summary>Relics (${run.relics.length})</summary><div class="dgrelgrid">${run.relics.map(id=>`<div class="dgrelc"><b>${RELICS[id].emoji} ${RELICS[id].name}</b><small>${RELICS[id].text}</small></div>`).join('')}</div></details>`:'<p class="mute" style="margin:6px 0 0">No relics yet. Elites and bosses always drop one; plain fights almost never do.</p>'}</div>`;
}
function dgMapHTML(run){
  return `<div class="panel dgshopbar"><div class="row">${dgKeeper(run)}<div class="grow"><h3 style="margin:0">Wandering Shop</h3><p class="mute" style="margin:2px 0 0">Open on every floor. Browsing never costs you the floor, and the stock changes on the next one. You have <b>${run.clovers}</b> Clovers.</p></div>${dbtn('dgshop','Visit the shop','','go')}</div></div>
  <h2>Choose your path</h2><div class="dgbans">${run.nodes.map((n,i)=>{
    const N=NODE[n.type],foes=Dg.preview(n,run.floor);
    return `<div class="dgban ${n.type}" data-dg="dgtake" data-arg="${i}" role="button" tabindex="0" aria-label="${N.name}: ${n.type==='boss'?'Face the boss':'Take this path'}"><div class="dgbin">${dgPart(n.type)}<h3>${N.name}</h3><p>${N.text}</p>
    ${foes.length?`<div class="dgfoemin">${foes.map(dgFoeMini).join('')}</div>`:''}
    </div></div>`}).join('')}</div>`;
}
function dgFightIntro(run){
  const foes=Dg.preview(run.node,run.floor),N=NODE[run.node.type];
  return `<div class="panel dgintro"><div class="row">${dgPart(run.node.type)}<div class="grow"><h2 style="margin:0">${N.name}</h2><p class="mute" style="margin:2px 0 0">${dgSum?'':'This fight was in progress. It starts again from the beginning with the same enemies.'}</p></div></div>
  <div class="dgfoes">${foes.map(dgEnemyCard).join('')}</div><div class="row" style="margin-top:12px">${dbtn('dgbegin','Begin fight','','go')}</div></div>`;
}
function dgPickHTML(run){
  const from={elite:'You beat the elite!',boss:'The boss is down!',fight:'You found something on the way!',event:'The offer is on the table.'}[run.pick.from]||'';
  return `<div class="panel"><h2 style="margin:0">Choose a relic</h2><p class="mute">${from} A relic lasts for the rest of the run. Pick one of three.</p></div>
  <div class="dgnodes">${run.pick.opts.map((id,i)=>{const R_=RELICS[id],fits=R_.fits&&R_.fits(run.squad);return `<div class="panel dgnode relic"><div class="row"><span class="dgn-em">${R_.emoji}</span><div class="grow"><h3>${R_.name}</h3>${fits?'<span class="dgchip boss">Fits your squad</span>':''}</div></div><p>${R_.text}</p><div class="row">${dbtn('dgchoose','Take it',i,'go')}</div></div>`}).join('')}</div>`;
}
const DG_SHOPITEM={heal:[`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 30c0-9 8-15 18-15s18 6 18 15-8 11-18 11S6 39 6 30z" fill="#f0c24a" stroke="#16212b" stroke-width="2.5"/><path d="M12 28l8-6M20 33l10-9M30 35l8-8" stroke="#a8741a" stroke-width="2.5" stroke-linecap="round"/><path d="M6 32h36" stroke="#16212b" stroke-width="2.5"/></svg>`,'Fresh Hay',`Heals every cow for ${Math.round(DG_TUNE.shopHeal*100)}% of its max HP.`],feed:[`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 22h32l-4 16a4 4 0 0 1-4 3H16a4 4 0 0 1-4-3z" fill="#9a6a3a" stroke="#16212b" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 22c0-6 4-10 10-10s10 4 10 10" fill="#ff8a3c" stroke="#16212b" stroke-width="2.5"/><path d="M20 14l2-6 3 5" fill="none" stroke="#5fd36a" stroke-width="3" stroke-linecap="round"/></svg>`,'Hearty Feed','One cow gets +20% max HP for the rest of the run (up to 5 times).'],horns:[`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 38C5 24 12 12 24 12" fill="none" stroke="#16212b" stroke-width="9" stroke-linecap="round"/><path d="M7 38C5 24 12 12 24 12" fill="none" stroke="#f4e3c1" stroke-width="5" stroke-linecap="round"/><path d="M41 38c2-14-5-26-17-26" fill="none" stroke="#16212b" stroke-width="9" stroke-linecap="round"/><path d="M41 38c2-14-5-26-17-26" fill="none" stroke="#f4e3c1" stroke-width="5" stroke-linecap="round"/></svg>`,'Sharpened Horns','One cow gets +15% ATK for the rest of the run (up to 5 times).'],train:[`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 10h24a6 6 0 0 1 6 6v24H14a6 6 0 0 1-6-6z" fill="#4aa8ff" stroke="#16212b" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 40a6 6 0 0 1 0-12h24" fill="none" stroke="#16212b" stroke-width="2.5"/><path d="M16 17h14M16 23h10" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M36 6l1.6 4 4 1.6-4 1.6L36 17l-1.6-3.8-4-1.6 4-1.6z" fill="#ffd24a"/></svg>`,'Training Day','One cow\'s ability gets +1 level: +15% effect and 8% shorter cooldown (up to level 4).']};
function dgShopHTML(run){
  const sh=run.shop;
  return `<div class="panel"><div class="row">${dgKeeper(run)}<div class="grow"><h2 style="margin:0">Shop</h2><p class="dgsay">“${DG_KEEP[(run.floor+run.seed)%DG_KEEP.length]}”</p><p class="mute" style="margin:2px 0 0">You have <b>${run.clovers}</b> Clovers.${sh.disc<1?` Prices are ${Math.round((1-sh.disc)*100)}% lower thanks to your squad.`:''}</p></div>${dbtn('dgleave','Back to the path','','go')}</div></div>
  <div class="dgnodes">${sh.items.map((it,i)=>{
    const sold=it.sold,poor=run.clovers<it.price;let name,text,em;
    if(it.k==='relic'){const R_=RELICS[it.id];em=R_.emoji;name=R_.name;text=R_.text}else{[em,name,text]=DG_SHOPITEM[it.k]}
    const owned=it.k==='relic'&&run.relics.includes(it.id);
    const act=`<div class="row">${sold?'<b>Sold</b>':owned?'<b>Already owned</b>':Dg.needsTarget(it)?run.squad.map((c,t)=>dbtn('dgbuy',dgNm(c.id),i+':'+t,'',poor||!Dg.canTarget(run,it,t))).join(''):dbtn('dgbuy','Buy','' +i,'go',poor)}</div>`;
    return `<div class="panel dgnode shopi${sold?' sold':''}"><div class="row"><span class="dgn-em">${em}</span><div class="grow"><h3>${name}</h3></div><b class="dgprice">🍀 ${it.price}</b></div><p>${text}</p>${act}</div>`}).join('')}</div>`;
}
function dgRestHTML(run){
  return `<div class="panel"><div class="row"><span class="dgn-em">🏕️</span><div class="grow"><h2 style="margin:0">Rest</h2><p class="mute" style="margin:2px 0 0">The herd catches its breath. Choose one.</p></div></div></div>
  <div class="dgnodes"><div class="panel dgnode"><h3>Heal</h3><p>Every cow heals ${Math.round(DG_TUNE.restHeal*100)}% of its max HP.</p>${dbtn('dgrest','Heal the herd','heal','go')}</div>
  <div class="panel dgnode"><h3>Train</h3><p>One cow's ability gets +1 level for the rest of the run: +15% effect and 8% shorter cooldown (up to level 4).</p><div class="row">${run.squad.map((c,t)=>dbtn('dgrest',`${dgNm(c.id)} (Lv ${c.abUp+1})`,'train:'+t,'',c.abUp>=DG_TUNE.abMax)).join('')}</div></div></div>`;
}
function dgEventHTML(run){
  const e=Dg.eventOf(run),ev=run.event;
  return `<div class="panel dgnode event"><div class="row"><span class="dgn-em">${e.emoji}</span><div class="grow"><h2 style="margin:0">${e.name}</h2></div><span class="dgclv">🍀 <b>${run.clovers}</b></span></div><p>${e.text}</p>
  ${ev.done?`<div class="dgresult"><p><b>${ev.msg}</b></p>${dbtn('dgleave',run.pick?'See the offer':'Continue','','go')}</div>`
   :`<div class="dgopts">${e.opts.map((o,i)=>dbtn('dgevent',Dg.val(o.label,run)+(o.need&&typeof o.label!=='function'?` <small>(${Dg.val(o.need,run)} Clovers)</small>`:''),i,'',!!o.need&&run.clovers<Dg.val(o.need,run))).join('')}</div>`}</div>`;
}
function dgRunHTML(){
  const run=S.dg.run;let body='';
  if(run.stage==='map')body=run.shopOpen&&run.shop?dgShopHTML(run):dgMapHTML(run);
  else if(run.stage==='fight')body=dgFightIntro(run);
  else if(run.stage==='pick')body=dgPickHTML(run);
  else if(run.stage==='shop')body=dgShopHTML(run);
  else if(run.stage==='rest')body=dgRestHTML(run);
  else if(run.stage==='event')body=dgEventHTML(run);
  return dgHud(run)+body;
}

/* ---------- the arena ---------- */
function dgUnitHTML(u){
  const b=dgB,A=u.ab&&ABILITY[u.ab],pc=dgPct(u.hp,u.maxhp);
  const rc=!u.side&&u.cow?dgRC(u.cow):'';
  return `<div class="dgu${rc?' cw':''}${u.side?' foe':''}${u.side&&DG_BOSSN.has(u.name)?' boss':''}${u.alive?'':' down'}${b.focus&&b.focus.uid===u.uid&&b.focus.until>b.t?' focused':''}${u.tmp?' tmp':''}" id="dgu${u.uid}" data-el="${u.el}" style="--bd:${(1+u.uid*.83%2.4).toFixed(2)}s;--el:${DG_EL[u.el]||'#fff'}${rc?';--rc:'+rc:''}" ${u.side&&u.alive?`data-dg="tgt" data-arg="${u.uid}" role="button" tabindex="0" aria-label="Focus ${u.name}"`:''}>
  <div class="fl"></div><span class="wring" aria-hidden="true"></span><span class="eld" title="${u.el}"></span><div class="dgart">${dgArtOf(u)}</div>
  <b class="nm">${u.name}</b>
  <div class="hpb" data-lv="${pc<25?'low':pc<60?'mid':'ok'}"><em class="gh" style="width:${pc}%"></em><i style="width:${pc}%"></i><em class="shd"></em><span>${Math.ceil(u.hp)} / ${Math.ceil(u.maxhp)}</span></div>
  <div class="barb"><i style="width:${Math.min(100,u.bar)}%"></i></div>
  <div class="stt"></div><small class="abn"><i class="cdr"></i>${A?A.name:'Nudge'}</small></div>`;
}
const dgLogIc=t=>/heal|restor|recover/i.test(t)?'heal':/burn|chill|shock|soak|poison|weaken|stun|sleep|status|asleep/i.test(t)?'st':/wind|charg|prepar/i.test(t)?'wu':/fall|down|defeat|faint|dies|slain/i.test(t)?'kd':/begin|rally|focus|call/i.test(t)?'ev':'hit';
const dgLogRows=()=>dgLog.map(x=>`<div class="lg-${dgLogIc(x)}">${x}</div>`).join('');
const dgLoot=a=>`<div class="loot">${a.filter(Boolean).map(([i,n,l])=>`<span class="lt"><i>${i}</i><b>${n}</b><small>${l}</small></span>`).join('')}</div>`;
const dgArenaInner=()=>{const us=dgB.units.filter(u=>!(u.tmp&&!u.alive));
  return `<div class="dgside">${us.filter(u=>!u.side).map(dgUnitHTML).join('')}</div><div class="dgvs">VS</div><div class="dgside">${us.filter(u=>u.side).map(dgUnitHTML).join('')}</div>`};

function dgBannerHTML(){const u=dgB.units.find(x=>x.side&&DG_BOSSN.has(x.name));return u?`<div class="dgbanner" aria-hidden="true"><small>${dgRunFight&&S.dg.run?'Floor '+S.dg.run.floor:'Practice'}</small><b>${u.name}</b></div>`:''}
function dgBossIntro(){if(dgB&&dgB.units.some(x=>x.side&&DG_BOSSN.has(x.name))){dgBannerOn=true;dgStop=performance.now()+1600;setTimeout(()=>{dgBannerOn=false;const el=document.querySelector('.dgbanner');if(el)el.remove()},2300)}}
const dgBoss=()=>dgB&&dgB.units.find(x=>x.side&&DG_BOSSN.has(x.name));
function dgPlateHTML(){const u=dgBoss();if(!u)return '';const pc=dgPct(u.hp,u.maxhp);
  return `<div class="dgplate" id="dgPlate"><div class="pn"><b>${u.name}</b><span class="dgchip boss">Boss</span><span class="dgchip el-${u.el}">${EL[u.el]?EL[u.el].name:u.el}</span></div><div class="pbar"><em class="gh" style="width:${pc}%"></em><i style="width:${pc}%"></i><span>${Math.ceil(u.hp)} / ${Math.ceil(u.maxhp)}</span></div></div>`}
function dgFightHTML(){
  const b=dgB,g=S.dg,run=dgRunFight?g.run:null,node=run&&run.node;
  const title=run?`Floor ${run.floor} · ${node?NODE[node.type].name:'Fight'} · ${dgActName(run.floor)}`:`Practice · Floor ${g.floor} · ${dgActName(g.floor)}`;
  const fl=run?`Floor ${run.floor}`:`Floor ${g.floor}`,det=run?`${node?NODE[node.type].name:'Fight'} · ${dgActName(run.floor)}`:`Practice · ${dgActName(g.floor)}`;
  return `<div class="panel dghead"><div class="dghfloor">${fl}</div><div class="row"><span class="grow dghd">${det} · <span id="dgT">${b.t.toFixed(0)}</span>s</span>
  ${[1,2,4].map(n=>dbtn('dgspeed','×'+n,n,dgSpeed===n?'go':'',b.over)).join('')}${dbtn('dgskip','Skip','','',b.over)}</div></div>
  <div id="dgRes" class="dgmerge dgresbox">${b.over?dgResultHTML():''}</div>
  ${dgBannerOn?dgBannerHTML():''}${dgPlateHTML()}<div id="dgArena" class="dgb">${dgArenaInner()}</div>
  <div class="row dgcalls"><button id="dgRally" data-dg="rally" class="go">Rally</button><button id="dgFocus" data-dg="focus" aria-pressed="${dgArmed}">Focus</button><span class="mute" id="dgHint"></span></div>`;
}
function dgResultHTML(){
  const b=dgB,r=b.result(),mine=r.units.filter(u=>u.side===0&&!u.tmp),left=mine.reduce((a,u)=>a+u.hp,0),tot=mine.reduce((a,u)=>a+u.maxhp,0);
  const down=mine.filter(u=>!u.alive).length,head=r.win?'Victory!':b.t>=b.maxT?'Out of time':'Defeat';
  const stats=`${r.win?'Your squad cleared the floor':'Your squad was beaten'} in <b>${r.t.toFixed(1)}</b> seconds. ${r.win?`Health left: <b>${Math.round(left/tot*100)}%</b>, cows down: <b>${down}</b>.`:''}`;
  if(dgRunFight){
    const sum=dgSum,run=S.dg.run,rec=S.dg.recap;
    if(!sum)return '';
    if(!r.win)return `<div class="panel dgres lose"><h2 style="margin:0">${head}</h2><p>${stats}</p><p>The run ends at <b>depth ${rec?rec.depth:0}</b>.${rec&&rec.newBest?' <b>That is a new record!</b>':''} Your rewards are already in.</p><div class="row">${dbtn('dgback','See your rewards','','go')}</div></div>`;
    return `<div class="panel dgres win"><h2 style="margin:0">${sum.boss?'Boss beaten!':head}</h2><p>${stats} <b>+${sum.clovers}</b> Clovers.${sum.skipped?` <b>You skipped ${sum.skipped} floors.</b>`:''}${sum.fallback?` You own every relic, so here are ${sum.fallback} more Clovers.`:''}${sum.relicOffer?' <b>A relic is waiting for you.</b>':''}${sum.boss&&!S.dg.bossKills[sum.boss]?` <span class="mute">First time beating ${BOSS_NAME[sum.boss]}: the reward is paid when the run ends.</span>`:''}</p>${dgLoot([['🍀','+'+sum.clovers,'Clovers'],sum.skipped?['\u23E9','+'+sum.skipped,'Floors']:0,sum.relicOffer?['🎁','1','Relic offer']:0,sum.fallback?['🍀','+'+sum.fallback,'Bonus']:0,sum.boss?['👑','✓',BOSS_NAME[sum.boss]]:0])}<div class="row">${dbtn('dgcont',run&&run.stage==='pick'?'Choose a relic':'Continue','','go')}</div></div>`;
  }
  return `<div class="panel dgres ${r.win?'win':'lose'}"><h2 style="margin:0">${head}</h2>
  <p>${stats} <span class="mute">Practice fight: no rewards.</span></p>${r.win&&r.clovers?dgLoot([['🍀','+'+r.clovers,'Clovers']]):''}
  <div class="row">${dbtn('dgagain','Replay this fight','','go')}${dbtn('dgnew','New enemies')}${dbtn('dgback','Back to squad')}</div></div>`;
}
function dungeonHTML(){
  if(S.dg.run&&S.dg.run.stage==='over'&&!dgB)dgEndRun();
  if(dgB)return dgFightHTML();
  return S.dg.run?dgRunHTML():dgHomeHTML();
}

/* ---------- drawing a running fight ---------- */
function dgFloat(uid,text,cls,style){
  const el=document.querySelector('#dgu'+uid+' .fl');if(!el)return;
  while(el.childNodes.length>7)el.removeChild(el.firstChild);
  const s=document.createElement('span');s.className=cls;s.textContent=text;s.style.cssText=(style||'')+';--dx:'+Math.round(dgRnd(-18,18))+'px';el.appendChild(s);setTimeout(()=>s.remove(),1200);
}
/* an expanding ring on a unit, in a colour (hits, heals, statuses) */
function dgFx(uid,col,cls){
  const el=document.querySelector('#dgu'+uid+' .fl');if(!el)return;
  while(el.childNodes.length>7)el.removeChild(el.firstChild);
  const i=document.createElement('i');i.className='fxr'+(cls?' '+cls:'');i.style.setProperty('--c',col||'#fff');el.appendChild(i);setTimeout(()=>i.remove(),600);
}
function dgFlash(uid,cls){const el=document.getElementById('dgu'+uid);if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
function dgShake(cls){const el=document.getElementById('dgArena');if(!el)return;el.classList.remove('shk1','shk2');void el.offsetWidth;el.classList.add(cls)}
function dgSay(t){dgLog.push(t);if(dgLog.length>7)dgLog.shift()}
function dgEvents(evs,animate=true){
  const b=dgB,nm=i=>i>=0&&b.units[i]?b.units[i].name:'Someone';
  for(const e of evs){
    switch(e.k){
      case 'act':if(e.ab!=='nudge'){const u=b.units[e.u];if(animate){dgFloat(e.u,ABILITY[e.ab].name,'abil');dgFlash(e.u,'cast');dgSnd('dgAbility',{gap:140,rate:dgRnd(.9,1.2)})}dgSay(`${u.name} uses ${ABILITY[e.ab].name}.`);}break;
      case 'hit':case 'dot':case 'counter':case 'reflect':
        if(e.amt>=.5&&animate){
          const tu=b.units[e.to],foe=!!tu.side,frac=e.amt/Math.max(1,tu.maxhp),big=frac>=.2,huge=frac>=.4,col=foe||e.el!=='neutral'?(DG_ELT[e.el]||DG_ELT.neutral):DG_ELT.neutral;
          if(e.k==='dot'){dgFloat(e.to,Math.round(e.amt),'dmg dot','color:'+col)}
          else{
            dgFloat(e.to,'−'+Math.round(e.amt)+(huge?'!!':big?'!':''),'dmg'+(foe?' e':'')+(huge?' s3':big?' s2':' s1'),'color:'+col);
            dgFlash(e.to,'hit');dgFx(e.to,DG_EL[e.el]||'#fff',big?'big':'');
            if(e.k==='hit'&&e.u>=0&&e.u!==e.to)dgFlash(e.u,'lunge');
            if(huge){dgShake('shk2');dgStop=Math.max(dgStop,performance.now()+120)}else if(big)dgShake('shk1');
            if(e.k==='hit'){
              if(!foe)dgSnd('dgCowHurt',{gap:650});
              dgSnd(b.units[e.u]&&b.units[e.u].side&&DG_BOSSN.has(b.units[e.u].name)?'dgHit3':'dgHit'+(1+Math.floor(Math.random()*2)),{gap:70,rate:dgRnd(.93,1.07)});
            }
          }
        }
        break;
      case 'heal':if(animate&&e.amt>=.5){dgFloat(e.to,'+'+Math.round(e.amt),'heal');dgFx(e.to,'#6be08a','soft');dgSnd('dgHeal',{gap:220})}break;
      case 'absorb':if(animate){dgFloat(e.to,'Blocked','st','color:#1e90d0');dgFx(e.to,'#8fd8ff','soft');dgSnd('dgBlock',{gap:140})}break;
      case 'miss':if(animate)dgFloat(e.to,'Miss','st');break;
      case 'dodge':if(animate)dgFloat(e.to,'Dodge','st','color:#6a4de0');break;
      case 'status':if(animate&&DG_SHOW.has(e.s)){dgFloat(e.to,DG_NAME[e.s]||e.s,'st stn','color:'+(DG_STCOL[e.s]||'#444'));dgFx(e.to,DG_STCOL[e.s]||'#fff','soft');if(DG_SSND[e.s])dgSnd(DG_SSND[e.s],{gap:180})}break;
      case 'combo':if(animate){dgFloat(e.to,DG_COMBO[e.c]||e.c,'combo');dgFx(e.to,'#ffb347','big');dgFlash(e.to,'hit');dgShake('shk2');dgSnd('dgCombo',{gap:250})}dgSay(`${DG_COMBO[e.c]||e.c} on ${nm(e.to)}`);break;
      case 'windup':if(animate){dgFloat(e.u,'Winding up…','abil');if(b.units[e.u]&&b.units[e.u].side&&DG_BOSSN.has(b.units[e.u].name)){const a=document.getElementById('dgArena');if(a){a.classList.remove('bflash');void a.offsetWidth;a.classList.add('bflash')}}dgSnd('dgWindup',{gap:300})}dgSay(`${nm(e.u)} is winding up ${ABILITY[e.ab].name}!`);break;
      case 'interrupt':if(animate){dgFloat(e.u,'Interrupted!','combo');dgSnd('dgInterrupt',{gap:200})}dgSay(`${nm(e.u)} was interrupted!`);break;
      case 'execute':dgSay(`${nm(e.to)} was executed.`);break;
      case 'down':if(!e.expire){dgSay(`${nm(e.to)} is down.`);if(animate){const du=b.units[e.to];if(du&&du.side){dgFloat(e.to,'💨','poof');dgSnd('dgFoeDown',{gap:200})}else dgSnd('dgCowFaint',{gap:300});dgShake('shk1')}}break;
      case 'revive':if(animate){dgFloat(e.to,'Back up!','heal');dgFx(e.to,'#fff3a0','big');dgSnd('dgHeal',{gap:200})}dgSay(`${nm(e.to)} is back on its hooves!`);break;
      case 'spawn':if(animate)dgSnd('dgAbility',{gap:200,rate:.8});dgSay(`${nm(e.to)} joins the fight.`);break;
      case 'call':dgSay(e.c==='rally'?'Rally! Your cows speed up.':`Focus! Everyone targets ${nm(e.to)}.`);if(animate)dgSnd(e.c==='rally'?'dgRally':'dgFocus',{gap:300});break;
      case 'clovers':dgSay(`+${e.n} Clovers`);if(animate)dgSnd('dgClover',{gap:300});break;
      case 'end':dgSay(e.win?'Victory!':'Your squad has fallen.');if(e.win)dgSnd('victory',{solo:1,vol:.7});else dgSnd('dgDefeat',{solo:1});break;
    }
  }
}
function dgUpdate(){
  if(!dgB||tab!=='Dungeon')return;dgDraw();
}
/* redraw the arena from dgB (also used by the Ranked Raids replay, which swaps in its own battle) */
function dgDraw(){
  const b=dgB;if(!b)return;
  const arena=$('#dgArena');if(!arena)return;
  /* a unit appeared, or one came back from the dead: redraw the board */
  const shown=arena.querySelectorAll('.dgu').length,want=b.units.filter(u=>!(u.tmp&&!u.alive)).length;
  if(shown!==want||b.units.some(u=>u.alive&&document.getElementById('dgu'+u.uid)&&document.getElementById('dgu'+u.uid).classList.contains('down'))){arena.innerHTML=dgArenaInner().replace(/data-dg="tgt"/g,b.noFocus?'':'data-dg="tgt"')}
  for(const u of b.units){
    const el=document.getElementById('dgu'+u.uid);if(!el)continue;
    el.classList.toggle('down',!u.alive);el.classList.toggle('windup',!!u.windup);
    el.classList.toggle('focused',!!(b.focus&&b.focus.uid===u.uid&&b.focus.until>b.t&&u.alive));
    const pc=dgPct(u.hp,u.maxhp)+'%',hb=el.querySelector('.hpb');
    hb.querySelector('i').style.width=pc;hb.querySelector('.gh').style.width=pc;hb.querySelector('span').textContent=Math.ceil(u.hp)+' / '+Math.ceil(u.maxhp);hb.classList.toggle('low',u.alive&&u.hp/u.maxhp<.25);hb.dataset.lv=u.hp/u.maxhp<.25?'low':u.hp/u.maxhp<.6?'mid':'ok';const sd=hb.querySelector('.shd');if(sd)sd.style.width=(u.shield&&u.shield.until>b.t&&u.shield.amt>0?Math.min(100,u.shield.amt/u.maxhp*100):0)+'%';
    el.style.setProperty('--cd',u.windup?100:Math.min(100,u.bar));el.querySelector('.barb i').style.width=(u.windup?dgPct(b.t-(u.windup.until-ABILITY[u.windup.id].windup),ABILITY[u.windup.id].windup):Math.min(100,u.bar))+'%';
    let s='';for(const k in DG_ST)if(b.get(u,k))s+=`<span class="stb s-${k}" title="${DG_NAME[k]||k}">${DG_ST[k]}</span>`;if(u.shield&&u.shield.until>b.t&&u.shield.amt>0)s+='<span class="stb s-shield" title="Shield">🔰</span>';
    const st=el.querySelector('.stt');if(st.dataset.s!==s){st.dataset.s=s;st.innerHTML=s}
    const fx=u.alive?(DG_FXP.find(k=>b.get(u,k))||''):'';if((el.dataset.fx||'')!==fx){if(el.dataset.fx)el.classList.remove('fx-'+el.dataset.fx);if(fx)el.classList.add('fx-'+fx);el.dataset.fx=fx}
  }
  const bu=dgBoss(),pl=$('#dgPlate');if(bu&&pl){const q=dgPct(bu.hp,bu.maxhp)+'%';pl.querySelector('i').style.width=q;pl.querySelector('.gh').style.width=q;pl.querySelector('span').textContent=Math.ceil(bu.hp)+' / '+Math.ceil(bu.maxhp);pl.classList.toggle('down',!bu.alive)}
  const T=$('#dgT');if(T)T.textContent=b.t.toFixed(0);
  const r=$('#dgRally'),f=$('#dgFocus'),h=$('#dgHint');
  if(r){const c=b.callCd.rally;r.disabled=b.over||c>0;r.textContent=c>0&&!b.over?`Rally ${Math.ceil(c)}s`:'Rally'}
  if(f){const c=b.callCd.focus;f.disabled=b.over||c>0;f.setAttribute('aria-pressed',dgArmed);f.textContent=c>0&&!b.over?`Focus ${Math.ceil(c)}s`:dgArmed?'Tap an enemy':'Focus'}
  if(h)h.textContent=b.over?'':b.callCd.focus<=0?'Tap an enemy to Focus it.':'';
  const L=$('#dgLog');if(L)L.innerHTML=dgLogRows();
  if(b.over&&$('#dgRes')&&!$('#dgRes').innerHTML){const R=$('#dgRes');R.innerHTML=dgResultHTML();if(R.classList.contains('dgresbox'))R.scrollIntoView({block:'nearest'})}      // the result sits above the arena: bring it into view if it is off screen
}

function dgStart(seed){          /* a practice fight */
  const sq=dgSquad();if(!sq.length)return;
  if(seed!==undefined)dgSeed=seed;
  dgB=new Battle(sq.map(dgEntry),dgEnemies(),dgSeed,{});dgRunFight=false;dgSum=null;
  dgLog=[];dgAcc=0;dgArmed=false;dgSay('The fight begins!');dgBossIntro();dgSnd(S.dg.kind==='boss'?'dgFightStart':'dgFightStart',{gap:300});
}
function dgStartRunFight(){      /* a fight of the run: same enemies and seed every time this node is started */
  const run=S.dg.run;if(!run||run.stage!=='fight')return;
  dgB=Dg.battle(run);dgRunFight=true;dgSettled=false;dgSum=null;dgLog=[];dgAcc=0;dgArmed=false;dgSay('The fight begins!');dgBossIntro();
}
/* the fight is over: the run takes the result and is saved straight away. A lost fight ends the run and pays out. */
function dgSettle(){
  if(!dgB||!dgB.over||!dgRunFight||dgSettled||!S.dg.run)return;
  dgSettled=true;dgSum=Dg.fightDone(S.dg.run,dgB,S.dg);
  if(!dgSum.win)dgEndRun();else if(dgSum.boss)dgSnd('victory',{solo:1,vol:.7});
  save();
}
function dgEndRun(){
  const run=S.dg.run;if(!run)return;
  const rec=Dg.end(S.dg,run,dgToday());
  {const [p,b]=cpSplit(rec.berries);rec.cp=p;rec.berries=b;S.cp+=p}      // big payouts swap some berries for Conveyor pulls
  S.money+=rec.berries;S.bells+=rec.bells;
  lastPulls=[];for(const id of rec.cows)give(BY[id]);
  rec.notes=lastPulls.map(p=>p.note+'.');
  /* every first-time boss kill pays an Epic pull. It opens by itself now (no ticket waiting in the Pulls tab) and
     joins the boss cows in one reel. These count towards the 100-pull track like any other pull. */
  const nb=lastPulls.length;
  for(let i=0;i<rec.tickets;i++)give(roll(EPIC),rollFx());
  rec.epics=lastPulls.slice(nb).map(p=>({id:p.c.id,note:p.note,nw:!!p.nw}));
  S.pulls+=rec.epics.length;
  const pulls=lastPulls.slice();lastPulls=[];
  if(pulls.length||rec.newBest)dgSnd('victory',{solo:1,vol:.7});else if(rec.berries||rec.cp)dgSnd('coins');
  if(pulls.length)setTimeout(()=>{try{playReel('epic',pulls)}catch(e){}},500);
  dgRetire=false;save();
}
function dgSkip(){
  const b=dgB;if(!b||b.over)return;let n=0;const from=b.events.length;
  while(!b.over&&n++<2000)b.step();
  dgEvents(b.events.slice(from),false);
  dgSettle();render();dgUpdate();
}
/* one real-time tick: advance the battle by (50 ms x speed) of fight time */
setInterval(()=>{
  const b=dgB;if(!b||b.over||tab!=='Dungeon'||document.hidden)return;
  if(performance.now()<dgStop){dgUpdate();return}      // hit-stop: a crit freezes the fight for a blink
  dgAcc+=.05*dgSpeed;let evs=[];
  while(dgAcc>=FIGHT.DT&&!b.over){dgAcc-=FIGHT.DT;evs=evs.concat(b.step())}
  if(evs.length)dgEvents(evs);
  dgSettle();dgUpdate();
},50);
/* Hay refills while you watch: update the counter, and redraw the home screen when a new Hay arrives */
setInterval(()=>{
  if(tab!=='Dungeon'||document.hidden||dgB||S.dg.run)return;
  const el=$('[data-hay]');if(!el)return;
  const h=S.dg.hay;el.textContent=dgHayText();
  if(S.dg.hay!==dgHayShown)render();
},1000);
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.dgp;if(k!==undefined&&e.target.isConnected)dgPracOpen=e.target.open?(k||true):false},true);

/* ---------- clicks ---------- */
function dgClick(e){
  const t=e.target.closest('[data-dg]');if(!t)return;
  if(t.tagName!=='BUTTON'&&t.dataset.dg!=='tgt'&&t.dataset.dg!=='dgtake')return;
  const a=t.dataset.dg,x=t.dataset.arg,g=S.dg,run=g.run;
  if(a==='tgt'){if(dgB&&!dgB.over&&dgB.call('focus',+x)){dgArmed=false;dgEvents(dgB.events.slice(-1));dgUpdate()}return}
  if(a==='rally'){if(dgB&&dgB.call('rally')){dgEvents(dgB.events.slice(-1));dgUpdate()}return}
  if(a==='focus'){dgArmed=!dgArmed;dgUpdate();return}
  if(a==='dgskip'){dgSkip();return}
  if(a==='dgspeed'){dgSpeed=+x;render();dgUpdate();return}
  /* squad and practice */
  if(a==='dgpick'){const sq=dgSquad(),i=sq.indexOf(x);if(i>=0)sq.splice(i,1);else if(sq.length<3)sq.push(x)}
  if(a==='dgbest')g.squad=best().slice(0,3);
  if(a==='dgclear')g.squad=[];
  if(a==='dgfloor')g.floor=Math.max(1,Math.min(120,g.floor+(+x)));
  if(a==='dgkind'){g.kind=x;if(x==='boss')g.floor=bossFloorFrom(g.floor)}
  if(a==='dgseed')dgNewSeed();
  if(a==='dgstart'){dgPracOpen='p';dgStart()}
  if(a==='dgagain')dgStart(dgB?dgB.seed:undefined);
  if(a==='dgnew'){dgNewSeed();dgStart()}
  if(a==='dgback'){dgB=null;dgRunFight=false;dgSum=null;if(!run)dgNewSeed()}
  /* the home screen */
  if(a==='dgrecapx')g.recap=null;
  if(a==='dgrun'){
    const daily=x==='d',now=dgNow(),today=dgToday();
    const r=Dg.start(g,S.cows,dgSquad(),daily?Dg.dailySeed(today):(Math.floor(Math.random()*4e9)+1)>>>0,daily,now,today);
    if(r.err)toast(r.err);else{g.recap=null;dgRetire=false;dgPracOpen=false;dgSnd('whoosh',{gap:300})}
  }
  /* the run */
  if(run){
    if(a==='dgtake'){if(Dg.take(run,+x,g)){if(run.stage==='fight')dgSnd('dgFightStart',{gap:300});else if(run.stage==='event')dgSnd('dgEvent',{gap:300})}}
    if(a==='dgshop'){if(Dg.openShop(run,g))dgSnd('dgShopOpen',{gap:200})}
    if(a==='dgbegin')dgStartRunFight();
    if(a==='dgcont'){dgB=null;dgRunFight=false;dgSum=null;dgSettled=false}
    if(a==='dgchoose'){if(Dg.choose(run,+x))dgSnd('dgRelic',{solo:1})}
    if(a==='dgbuy'){const [i,tg]=x.split(':');if(Dg.buy(run,+i,tg===undefined?undefined:+tg)){dgSnd('cash');const bi=run.shop&&run.shop.items[+i];if(bi&&bi.k==='relic')dgSnd('dgRelic',{solo:1})}}
    if(a==='dgleave')Dg.leave(run);
    if(a==='dgrest'){const [c,tg]=x.split(':');if(Dg.rest(run,c,tg===undefined?undefined:+tg))dgSnd(c==='heal'?'plop':'hammer',{solo:1})}
    if(a==='dgevent'){if(Dg.eventPick(run,+x,g))dgSnd('moo1',{gap:300})}
    if(a==='dgretire')dgRetire=true;
    if(a==='dgcancel')dgRetire=false;
    if(a==='dgretire2'){dgEndRun();dgB=null}
  }
  save();render();dgUpdate();
}
document.addEventListener('click',dgClick);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&(e.target.dataset.dg==='tgt'||e.target.dataset.dg==='dgtake')){e.preventDefault();dgClick({target:e.target})}});
