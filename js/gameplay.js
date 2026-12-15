/* pull-count reward track: loops every 100 pulls, the rewards stay the same */
const rollMin=m=>{const t=ODDS.reduce((a,v,i)=>i>=m?a+v:a,0);return roll(ODDS.map((v,i)=>i>=m?v/t*100:0))};
const PTRACK=[10,25,50,100],pmult=()=>1;
function pclaim(arg){
 const [n0,opt]=String(arg).split(':'),n=+n0,m=pmult();
 if(!PTRACK.includes(n)||S.pulls<n||S.pclaim[n])return null;
 if(n===100&&!PTRACK.slice(0,3).every(k=>S.pclaim[k]))return null;
 lastPulls=[];S.pclaim[n]=1;let kind=null;
 if(n===10){if(opt==='b'){S.bells+=10*m;toast('+'+10*m+' Golden Cowbells')}else{S.money+=250*m;toast('+'+250*m+' berries')}}
 if(n===25){give(rollMin(2),rollFx());kind='reward'}
 if(n===50){S.epic+=m;toast('+'+m+' free Epic pull'+(m>1?'s':''))}
 if(n===100){give(rollMin(4),rollFx());kind='epic';S.pulls-=100;S.pclaim={};S.ploop++;toast('Pull track complete! It starts over from 0.')}
 return kind;
}
const fightsLeft=()=>10-(S.fday===day(Date.now())?S.fights:0);
const odds=(a,d)=>WIN[a]/(WIN[a]+WIN[d]);
const defOdds=(a,d)=>2*WIN[a]/(2*WIN[a]+WIN[d]);
function rivals(){const d=day(Date.now());if(!S.rivals||S.rivals.day!==d)S.rivals={day:d,farms:FARMS.map(()=>[roll(ODDS).id,roll(ODDS).id,roll(ODDS).id])};return S.rivals.farms}
function raid(arg){
 const [f,slot]=arg.split(':'),me=S.cows[picked];if(!me||!S.barn.includes(picked)||me.st<1||fightsLeft()<1)return;
 const back=f==='t',target=back?(S.taken[slot]||{}).id:rivals()[f][slot];if(!target)return;
 const d=day(Date.now());if(S.fday!==d){S.fday=d;S.fights=0}S.fights++;
 if(Math.random()<odds(BY[picked].r,BY[target].r)){
  S.money+=10;sfx('victory');
  if(back){const t=S.taken.splice(slot,1)[0],o=S.cows[t.id];if(!o){S.cows[t.id]=t.data;if(S.barn.length<CAP[S.tier]){S.barn.push(t.id);sortBarn()}}else{addDup(o,BY[t.id].r,dupsIn(t.data,BY[t.id].r)+1);o.lv=Math.max(o.lv,t.data.lv);o.fx=[...new Set([...(o.fx||[]),...(t.data.fx||[])])]}fightMsg='You won back '+BY[target].name+'! +10 berries.'}
  else{rivals()[f][slot]=null;lastPulls=[];give(BY[target]);fightMsg='You stole '+BY[target].name+'! '+lastPulls[0].note+'. +10 berries.';lastPulls=[]}
 }else{me.st--;fightMsg=BY[picked].name+' was chased off and lost 1 stamina.'}
}
/* the conveyor: cows walk past and leave if nobody buys them */
let belt=[],beltNo=0,nextCow=0,nextHw=0,nextCb=0,HODDS=BODDS,CBODDS=[0,50,30,15,4,1],CBP=50e9,HSTAY=[9,9,8,8,7,7],CLOUDP=2e6,beltView='field';try{beltView=localStorage.getItem('cowBeltView')==='belt'?'belt':'field'}catch(e){}
function beltTick(){
 const now=Date.now(),n=belt.length;belt=belt.filter(b=>b.until>now);let changed=n!==belt.length;
 if(now>=nextCow&&belt.filter(b=>!b.hw&&!b.cb).length<4){const c=roll(BODDS),fx=rollFx();
  belt.push({key:++beltNo,id:c.id,fx,price:Math.round(BELT[c.r]*(1+FXBUMP*fx.length)),until:now+STAY[c.r]*1000});nextCow=now+(12+Math.random()*6)*1000;changed=true}
 if(S.cloud&&now>=nextHw&&belt.filter(b=>b.hw).length<5){const c=roll(HODDS),dur=c.r===4?1000+Math.random()*4000:c.r===5?200+Math.random()*2300:HSTAY[c.r]*1000,off=c.r>=4?0:1000,fx=rollFx();
  belt.push({key:++beltNo,hw:1,id:c.id,fx,price:Math.round(BELT[c.r]*(1+FXBUMP*fx.length)),until:now+dur,dur,off});nextHw=now+(.5+Math.random()*2)*1000;changed=true}
 /* the Conveyor Belt (bought): no commons, a new cow every 3 to 10 s, each one rides past in 7 to 10 s */
 if(S.belt2&&now>=nextCb&&belt.filter(b=>b.cb).length<5){const c=roll(CBODDS),dur=7000+Math.random()*3000,fx=rollFx();
  belt.push({key:++beltNo,cb:1,id:c.id,fx,price:Math.round(BELT[c.r]*(1+FXBUMP*fx.length)),until:now+dur,dur,off:0});nextCb=now+(3+Math.random()*7)*1000;changed=true}
 return changed;
}
const buyTxt=p=>S.cp>0?'Free: 1 Conveyor pull':'Buy: '+p;
const beltHTML=hw=>{const now=Date.now();return belt.filter(b=>hw==='cb'?b.cb:!b.cb&&!!b.hw===!!hw).map(b=>{const k=BY[b.id],timed=b.hw||b.cb,off=timed?b.off:3000,stay=timed?b.dur:STAY[k.r]*1000,walk=stay-off,left=Math.max(0,b.until-now);
 return `<div class="wc l${b.hw?0:b.key%2}${b.fx.length?' fx':''}" ${tap(b.id,b.fx)} style="--c:${RC[k.r]};animation-duration:${walk}ms;animation-delay:-${Math.max(0,stay-left)}ms"><div class="wa">${art(k)}</div><div class="wt"><b>${S.cows[b.id]?'✓ ':''}${k.name}</b><div class="wr"><span class="r r${k.r}">${R[k.r]}</span>${b.fx.length?`<em>${fxNames(b.fx)}</em>`:''}</div><div class="wr">${btn('buy',buyTxt(b.price),b.key,'go',!(S.cp>0)&&S.money<b.price)}<small>${b.hw&&k.r>=4?'Zoom!':`<span data-until="${b.until-off}">${Math.max(0,Math.ceil((left-off)/1000))}</span>s`}</small></div></div></div>`}).join('')};
const cbeltHTML=()=>S.belt2?`<div class="bezel belt"><div class="bhead"><span class="plate">Conveyor Belt</span><span class="hwtag">NO COMMONS</span></div><p class="mute" style="margin:0 0 8px">A new cow every 3 to 10 seconds, and each one rides off in 7 to 10. Odds: 50% Uncommon, 30% Rare, 15% Epic, 4% Legendary, 1% Mythic.</p><div class="scn belt"><div class="gl g0"></div><div class="gl g1"></div><div id="cbc" class="wbc">${beltHTML('cb')}</div></div></div>`
 :`<div class="panel"><h3>Conveyor Belt</h3><p class="mute">Build a real conveyor belt. No Common cows ever: 50% Uncommon, 30% Rare, 15% Epic, 4% Legendary, 1% Mythic. A new cow every 3 to 10 seconds, but each one is gone in 7 to 10.</p>${btn('cbelt','Build the Conveyor Belt: '+fmt(CBP)+' poo','','go',S.poo<CBP)}</div>`;
const hwayHTML=()=>S.cloud?`<div class="bezel cloudb"><div class="bhead"><span class="plate">Cloud Highway</span><span class="hwtag">FAST</span></div><p class="mute" style="margin:0 0 8px">Cows zoom across the clouds in a few seconds. Legendary cows streak past in 1 to 5 seconds and Mythic cows in as little as 0.2 to 2.5 seconds, so be quick! Odds are the same as the normal conveyor.</p><div class="scn cloud"><div class="cl cf"></div><div class="cl sun"></div><div class="cl cm"></div><div class="cl cb"></div><div class="cl cp"></div><div class="cl cx"></div><div class="cl cx2"></div><div class="cl cr"></div><div class="cl cs"></div><div class="cl cd"></div><div id="hc" class="wbc">${beltHTML(1)}</div></div></div>`
 :`<div class="panel"><h3>Cloud Highway</h3><p class="mute">Build a second conveyor in the sky. Cows zoom across fluffy clouds in just a few seconds. Legendary cows streak by in 1 to 5 seconds and Mythic cows in 0.2 to 2.5, so you need quick fingers. A one-time purchase that you keep through the Great Moo-ving.</p>${btn('cloud','Build the Cloud Highway: '+fmt(CLOUDP)+' poo','','go',S.poo<CLOUDP)}</div>`;
function buy(key){const i=belt.findIndex(b=>b.key==key),b=belt[i];if(!b||b.until<Date.now())return;const free=S.cp>0;if(!free&&S.money<b.price)return;if(free)S.cp--;else S.money-=b.price;S.cbuys=(S.cbuys||0)+1;sfx('cash');belt.splice(i,1);lastPulls=[];give(BY[b.id],b.fx);toast(BY[b.id].name+': '+lastPulls[0].note+(free?'. Conveyor pulls left: '+S.cp:''));lastPulls=[]}
/* rival raids only happen while someone is actively playing */
let attack=null,nextAttack=Date.now()+(360+Math.random()*360)*1000,lastInput=Date.now();
/* bigger farms are raided less: every raid try succeeds at the first farm, about 1 in 100 at the last */
const raidChance=()=>Math.max(.01,1-.99*Math.min(1,S.tier/49));
function startAttack(){
 const pool=S.barn.filter(id=>id!==S.guard);if(!pool.length||Object.keys(S.cows).length<4)return false;
 attack={target:pool[Math.floor(Math.random()*pool.length)],by:roll(ODDS).r,farm:Math.floor(Math.random()*3),until:Date.now()+45000};
 if(hasFx(attack.target,'crashout'))offerCrash(attack.target);else showAttack();return true;
}
const rollR=r=>{const p=COWS.filter(c=>c.r===r&&!c.ex);return p[Math.floor(Math.random()*p.length)]};
/* a Crashout cow beat the raider: offer the raider's cow, the player must confirm */
function offerCrash(by){attack.crash={cow:rollR(attack.by).id,by};attack.until=Date.now()+45000;showAttack()}
function crashTake(take){
 if(!attack||!attack.crash)return;const {cow,by}=attack.crash;
 if(take){lastPulls=[];give(BY[cow]);toast('Crashout! '+BY[by].name+' stole '+BY[cow].name+'. '+lastPulls[0].note+'.');lastPulls=[]}
 else toast('You let the raider go.');
 attack=null;showAttack();
}
const defender=()=>S.guard&&S.barn.includes(S.guard)&&S.cows[S.guard]&&S.cows[S.guard].st>0?S.guard:'';
function showAttack(){
 const e=$('#alarm');if(!attack){e.hidden=true;return}
 if(attack.crash){const k=BY[attack.crash.cow],b=BY[attack.crash.by];e.dataset.sev='good';e.innerHTML=`<b>${ico('sword')}<span>Crashout! ${b.name} went after the raider from ${FARMS[attack.farm]}.</span></b><p>Take their ${k.name} (${R[k.r]})? <span id="count"></span>s left.</p><div class="row">${btn('crash','Take the cow','1','go')}${btn('crash','Let it go','0')}</div>`;e.hidden=false;$('#count').textContent=Math.ceil((attack.until-Date.now())/1000);return}
 const g=defender(),t=attack.target,canLock=Date.now()>=S.lockReady;
 e.dataset.sev='bad';e.innerHTML=`<b>${ico('shield')}<span>${FARMS[attack.farm]} is after your ${BY[t].name}!</span></b><p>Their raider is ${R[attack.by]}. <span id="count"></span>s left.</p><div class="row">${g?btn('def',`Guard fights (${Math.round(defOdds(BY[g].r,attack.by)*100)}%)`,g,'go'):''}${g!==t&&S.cows[t].st>0?btn('def',`${BY[t].name} fights (${Math.round(defOdds(BY[t].r,attack.by)*100)}%)`,t):''}${canLock?btn('lock','Lock the barn'):''}</div>`;
 e.hidden=false;$('#count').textContent=Math.ceil((attack.until-Date.now())/1000);
}
function loseCow(id){const f=attack.farm;S.taken.push({id,farm:f,data:S.cows[id]});delete S.cows[id];S.barn=S.barn.filter(x=>x!==id);if(S.guard===id)S.guard='';fightMsg=FARMS[f]+' took '+BY[id].name+'. Raid them to win it back.'}
function resolve(who){
 if(!attack)return;if(attack.crash){attack=null;showAttack();return}const t=attack.target;
 if(S.cows[t]&&S.barn.includes(t)){
  if(who&&Math.random()<defOdds(BY[who].r,attack.by)){fightMsg=BY[who].name+' chased the raiders away.';sfx('victory');if(hasFx(who,'crashout')){offerCrash(who);return}}
  else{if(who&&who!==t)S.cows[who].st=Math.max(0,S.cows[who].st-1);loseCow(t)}
  toast(fightMsg);
 }
 attack=null;showAttack();
}
function lockBarn(){const now=Date.now();if(now<S.lockReady)return;S.lockUntil=now+5*6e4;S.lockReady=now+20*6e4;attack=null;showAttack();toast('Barn locked for 5 minutes.')}
function attackTick(){
 const now=Date.now(),away=document.hidden||now-lastInput>12e4;
 if(!isOpen('Raids')){nextAttack=now+(360+Math.random()*360)*1000;return} /* no thieves until stolen cows can be won back */
 if(attack){if(away){attack=null;showAttack()}else if(now>=attack.until){resolve(defender());achCheck();render()}else $('#count').textContent=Math.ceil((attack.until-now)/1000);return}
 if(now>=nextAttack&&!away&&now>=S.lockUntil&&!pullBusy){if(Math.random()<raidChance())startAttack();nextAttack=now+(360+Math.random()*360)*1000}
}
const bellsNow=()=>Math.floor(10*Math.sqrt(S.run/1e9));
const best=()=>Object.keys(S.cows).sort((a,b)=>BY[b].r-BY[a].r||rate1(b)-rate1(a));
/* a cow that enters the barn slots into place (best first) instead of going to the back */
const sortBarn=()=>{const o=best();S.barn.sort((a,b)=>o.indexOf(a)-o.indexOf(b))};
/* cows that survive the Great Moo-ving by themselves: Legendary, Mythic and every reward cow (Dungeon bosses and ranks), since those are only given once */
const mooSafe=id=>BY[id].r>=4||!!BY[id].ex;
function mooving(){const n=bellsNow();keepSel=keepSel.filter(id=>S.cows[id]).slice(0,2);if(n<1)return;S.top=Math.max(S.top||1,S.tier+1);S.bells+=n;S.resets++;S.poo=0;S.run=0;S.tier=0;for(const id of Object.keys(S.cows))if(!keepSel.includes(id)&&!mooSafe(id))delete S.cows[id];for(const c of Object.values(S.cows))c.lv=1;if(!S.cows[S.guard])S.guard='';keepSel=[];S.barn=best().slice(0,CAP[0]);toast('The Great Moo-ving earned '+n+' Golden Cowbells.')}
