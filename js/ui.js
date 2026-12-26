/* the full game guide: Settings button and welcome screen link */
const GUIDE_URL='https://drive.google.com/file/d/1f6DpeqUBQfx1icu6A12YBPcsr_ax0wzp/view?usp=sharing';
const NAVIC={Barn:'<path d="M3 11 12 4l9 7v9H3zM9 20v-5h6v5"/>',Conveyor:'<rect x="3" y="14" width="18" height="5" rx="2.5"/><path d="M8 10h8m-3-3 3 3-3 3"/>',Pulls:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',Raids:'<path d="M5 19 17 7m0 0V3h4v4h-4M7 17l-3 3m2-6 4 4"/>',Dungeon:'<path d="M5 21V10a7 7 0 0 1 14 0v11zM9 21v-7a3 3 0 0 1 6 0v7"/>',Farm:'<path d="M12 21V8M12 13c-3.5 0-5-2.3-5-5 3.5 0 5 2.3 5 5zM12 17c3.5 0 5-2.3 5-5-3.5 0-5 2.3-5 5z"/>',Charity:'<path d="M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.5C20 15 12 20 12 20z"/>'};
const NAVC={Barn:'#ffb347',Conveyor:'#4ac0ff',Pulls:'#ff5fa2',Raids:'#ff6a5a',Dungeon:'#9a3fe0;--on:#fff',Farm:'#72d84a',Charity:'#ffd24a'};
function bump(s,v){const e=$(s);if(!e||e.textContent===String(v))return;const had=e.textContent!=='';e.textContent=v;if(had){e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}}
const btn=(act,label,arg='',cls='',off=false)=>`<button data-act="${act}" data-arg="${arg}" class="${cls}"${off?' disabled':''}>${label}</button>`;
const sellVal=id=>Math.round(.75*BELT[BY[id].r]*(1+FXBUMP*(S.cows[id].fx||[]).length));
function sellCow(id){if(!S.cows[id]||Object.keys(S.cows).length<2)return;const v=sellVal(id),n=BY[id].name;delete S.cows[id];S.barn=S.barn.filter(x=>x!==id);if(S.guard===id)S.guard='';if(picked===id)picked='';S.money+=v;sfx('coins');toast('Sold '+n+' for '+v+' berries.')}
function card(id,mode){const c=S.cows[id],k=BY[id],inB=S.barn.includes(id);
 const sel=(mode==='raid'&&picked===id)||(mode==='rk'&&rkSel.includes(id));
 let h=`<div class="cow${sel?' sel':''}${inB?'':' rest'}${c.st<3?' hurt':''}${c.st<1?' tired':''}" data-rar="${k.r}" ${tap(id)}>${cowHead(k,fxSmoke(c)+(sel?'<span class="c-chk">'+ico('check')+'<span class="sr">Chosen raider</span></span>':''))}<h3>${k.name}</h3>${cowFx(c,id)}${cowStats(id,c,inB)}`;
 if(mode==='raid')h+=btn('pick',picked===id?'Chosen raider':'Choose',id,picked===id?'go':'',c.st<1);
 else if(mode==='rk')h+=btn('rkpick',sel?'In squad':'Add to squad',id,sel?'go':'',c.st<1);
 else h+=btn('up','Upgrade<span class="bc">'+fmtS(upCost(id))+' poo</span>',id,'go',S.poo<upCost(id))+btn('up10','Upgrade x10<span class="bc">'+fmtS(upCost10(id))+' poo</span>',id,'go',S.poo<upCost10(id))+btn('move',inB?'Send to pasture':'Move into barn',id,'',!inB&&S.barn.length>=CAP[S.tier])+(inB?btn('guard',S.guard===id?'Stop guarding':'Make guard',id):'')+(Object.keys(S.cows).length<2?'':sellId===id?`<div class="row"><b>Sell for ${sellVal(id)} berries?</b>`+btn('sell2','Yes, sell',id,'go')+btn('cancel','Cancel')+'</div>':btn('sell','Sell<span class="bc">'+sellVal(id)+' berries</span>',id));
 return h+'</div>'}
const resetIn=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Toronto',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}).formatToParts(Date.now()),g=k=>+p.find(x=>x.type===k).value,l=86400-(g('hour')*3600+g('minute')*60+g('second'));return Math.floor(l/3600)+'h '+String(Math.floor(l%3600/60)).padStart(2,'0')+'m'};
const pstat=p=>{const c=S.cows[p.c.id];if(!c)return'';if(/^Max/.test(p.note))return'+'+REFUND[p.c.r]+' berries';if(/to the next star/.test(p.note))return'Star progress';const d=p.nw?rate1(p.c.id):rate1(p.c.id)/(1+c.star);return'+'+fmt(d)+' poo/s'+(S.barn.includes(p.c.id)?'':' once in the barn')};
function pullUi(){document.querySelectorAll('[data-reset]').forEach(e=>e.textContent=resetIn());document.querySelectorAll('[data-cur]').forEach(e=>{const k=e.dataset.cur,v=k==='money'?S.money:k==='epic'?S.epic:k==='cp'?S.cp:S.bells;e.querySelector('b').textContent=v;e.classList.toggle('ready',(k==='money'&&v>=PULLP)||(k==='epic'&&v>=1))});document.querySelectorAll('[data-afford]').forEach(e=>{const n=Math.floor(S.money/PULLP);e.textContent=n+(n===1?' pull':' pulls')})}
function render(){
 if(!isOpen(tab))tab='Barn';
 document.body.dataset.tab=tab;
 const v=$('#view'),owned=best();let h='';
 if(tab==='Barn')h+=shopHTML(owned);
 if(tab==='Pulls'){
  const ready=S.daily<day(Date.now()),nextMs=ACH.find(a=>!a.secret&&a.rw.e&&!S.ach[a.id]),aff=Math.floor(S.money/PULLP),epicOn=S.epic>0;
  const pill=(cur,label,val,tip)=>`<span class="pcur${(cur==='money'&&val>=PULLP)||(cur==='epic'&&val>=1)?' ready':''}" data-cur="${cur}" title="${tip}"><small>${ico(cur==='money'?'berry':cur==='epic'?'star':cur==='cp'?'belt':'bell')}${label}</small><b>${val}</b></span>`;
  const bars=arr=>arr.map((v,i)=>i>=4?`<div class="rb"><span class="r r${i}">${R[i]}</span><div class="pbar"></div><b>???</b></div>`:v?`<div class="rb"><span class="r r${i}">${R[i]}</span><div class="pbar"><i style="width:${Math.max(2,v)}%;background:${RC[i]}"></i></div><b>${v}%</b></div>`:'').join('');
  const pm=pmult(),pcl=S.pclaim,prior=PTRACK.slice(0,3).every(k=>pcl[k]);
  const prow=(n,txt,btns)=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><b style="min-width:70px">${n} pulls</b><span class="grow">${txt}</span>${pcl[n]?'<span class="ptag">Claimed</span>':S.pulls>=n?btns:`<small class="mute">${S.pulls}/${n}</small>`}</div>`;
  const msTip={10:'Berries or cowbells',25:'Rare+ cow',50:'Free Epic pull',100:'Legendary+ cow'};
  const msBar=`<div class="mtrack" style="--p:${Math.min(100,S.pulls)}"><div class="mfill"><i></i></div>${PTRACK.map(n=>`<span class="ms ${pcl[n]?'done':S.pulls>=n?'ready':''}" style="--at:${n}" title="${n} pulls: ${msTip[n]}">${ico('chest')}<b>${n}</b><small>${pcl[n]?'Claimed':S.pulls>=n?'Ready!':msTip[n]}</small></span>`).join('')}</div>`;
  const track=`<div class="panel ptrack"><div class="row"><h3 class="grow" style="margin:0">Pull rewards${S.ploop?` <span class="ptag purple">Loop ${S.ploop+1}</span>`:''}</h3><b>${Math.min(S.pulls,100)} / 100 pulls</b></div>${msBar}<p class="mute">Every cow you pull counts. After the 100 pull reward the track starts over.</p>
  ${prow(10,`+${250*pm} berries <i>or</i> +${10*pm} Golden Cowbells`,btn('pclaim','+'+250*pm+' berries','10:m','go')+btn('pclaim','+'+10*pm+' cowbells','10:b','go'))}
  ${prow(25,'Guaranteed Rare+ cow',btn('pclaim','Claim','25','go'))}
  ${prow(50,`+${pm} free Epic pull${pm>1?'s':''}`,btn('pclaim','Claim','50','go'))}
  ${prow(100,'Guaranteed Legendary+ cow, then the track loops',btn('pclaim',prior?'Claim':'Claim 10, 25 and 50 first','100','go',!prior))}</div>`;
  h+=`<div class="phead"><div><h2>Pasture Pulls</h2><p class="mute">Summon new cows to boost your Poo output, raids, and collection.</p></div><div class="pcurs">${pill('money','Berries',S.money,'A Normal pull costs '+PULLP+' berries')}${pill('epic','Epic pulls',S.epic,'Earned from achievements. Each one is a free Epic pull')}${pill('cp','Conveyor pulls',S.cp,'Each one takes any cow off the Conveyor for free. Used before berries.')}${pill('bell','Golden Cowbells',S.bells,'Each Golden Cowbell adds +2% poo. You earn them with the Great Moo-ving.')}</div></div>`;
  if(S.free)h+=`<div class="panel row"><span class="grow">You have ${S.free} free Normal pull${S.free===1?'':'s'} waiting.</span>${btn('pull','Open '+S.free+' free pull'+(S.free===1?'':'s'),'start','go')}</div>`;
  h+=`<div class="pcards">
  <div class="pw daily ${ready?'on':'off'}"><div class="pcard daily ${ready?'on':'off'}"><div class="pin"><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4" stroke="#e0a100" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="10" fill="#ffc933" stroke="#e0a100" stroke-width="2"/></svg><h3>Daily pull</h3>${ready?`<span class="ptag">1× free today</span><p class="mute">Your free pull is ready.</p><div class="pbtns">${btn('pull','Claim free daily pull','daily','go')}</div>`:`<span class="ptag grey">Used today</span><p class="mute">Resets at midnight · <b data-reset>${resetIn()}</b></p><p class="mute">Meanwhile, a Normal pull is ${PULLP} berries.</p><div class="pbtns">${btn('pull','Daily pull used','daily','',1)}</div>`}</div></div></div>
  <div class="pw normal on"><div class="pcard normal"><div class="pin"><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#ffc933" stroke="#b87400" stroke-width="3"/><circle cx="24" cy="24" r="13" fill="none" stroke="#b87400" stroke-width="2"/><text x="24" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#7a4b22">${PULLP}</text></svg><h3>Normal pull</h3><span class="ptag grey">${PULLP} berries each</span><p class="mute">Can afford: <b data-afford>${aff} ${aff===1?'pull':'pulls'}</b></p><div class="pbtns">${btn('pull','Pull ×1 ('+PULLP+' berries)','normal','go',S.money<PULLP)}${btn('pull','Pull ×10 ('+PULLP*10+' berries)','normal10','go',S.money<PULLP*10)}</div></div></div></div>
  <div class="pw epic${epicOn?' on':' off'}"><div class="pcard epic${epicOn?' on':''}"><div class="pin"><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l15 9-15 29L9 14z" fill="#b25cff" stroke="#6b2fb0" stroke-width="3" stroke-linejoin="round"/><path d="M9 14h30M17 14l7 29 7-29" fill="none" stroke="#6b2fb0" stroke-width="2"/></svg><h3>Epic pull</h3><div class="pbig">${S.epic}</div>${epicOn?`<span class="ptag purple">Ready</span><div class="pbtns">${btn('pull','Epic pull ×1','epic','go')}${btn('pull','Epic pull ×10','epic10','go',S.epic<10)}</div>`:`${lockHTML('Earn Epic pulls from achievements.'+(nextMs?' Next: '+nextMs.desc:''))}<div class="pbtns"><button data-tab="Farm">See achievements on Farm</button></div>`}</div></div></div>
  </div>`;
  h+=track;
  h+=`<div class="panel"><h3 style="margin:0 0 6px">Drop rates</h3><p class="mute">Any pull has an ${Math.round(FXCHANCE*100)}% chance to carry an effect: Midas, Non-Euclidian or Crashout. On a duplicate, the effect is added to the cow you already own.</p><div class="pdrop"><div><b>Daily and Normal pulls</b>${bars(ODDS)}</div><div><b>Epic pulls</b>${bars(EPIC)}</div></div></div>`;
  h+=`<div class="panel"><div class="row"><b class="grow">Cows collected: ${owned.length} / ${COWS.length}</b><small class="mute">${Math.round(owned.length/COWS.length*100)}%</small></div><div class="pbar big"><i style="width:${owned.length/COWS.length*100}%"></i></div></div>`;
 }
 if(tab==='Conveyor'){
  h+=`<div class="panel how"><div class="row"><b class="grow">How it works</b><span class="chipbal" style="border-color:#4ac0ff" title="Conveyor pulls: each one takes any cow for free">${ico('belt')}<b data-cpn>${S.cp}</b></span><span class="chipbal">${ico('berry')}<b>${S.money}</b></span></div>
  <ol class="steps"><li>${ico('clock')}<span>Cows walk across. Buy one before it leaves.</span></li><li>${ico('info')}<span>Tap a cow to see its info.</span></li><li>${ico('star')}<span>Buy a cow you own to add a star and its effect.</span></li><li>${ico('belt')}<span>A Conveyor pull takes any cow for free, and is used before berries. Earn them in the Dungeon, Ranked Raids and from achievements.</span></li></ol>
  <div class="legend" aria-label="Effects"><span class="fxb midas">Midas</span><span class="fxb noneuc">Non-Euclidian</span><span class="fxb crashout">Crashout</span></div>
  <details><summary>More about effects</summary><p class="mute">Some cows carry an effect (Midas, Non-Euclidian or Crashout) and cost a bit more. Buy one you already own and the effect is added to it.</p></details></div>
  <div class="bezel field"><div class="bhead"><span class="plate">Out in the field</span></div><div id="belt" class="scn field"><div class="gl g0"></div><div class="gl g1"></div><div id="bc" class="wbc">${beltHTML()}</div></div></div>`;
  h+=cbeltHTML()+hwayHTML();
 }
 if(tab==='Raids')h+=rankedHTML();
 else if(tab==='RaidsCasualOld'){
  rivals();if(!S.cows[picked]||!S.barn.includes(picked)||S.cows[picked].st<1)picked='';
  const can=picked&&fightsLeft()>0,left=Math.ceil((S.lockUntil-Date.now())/6e4),wait=Math.ceil((S.lockReady-Date.now())/6e4);
  const pk=picked?S.cows[picked]:null,pr=picked?BY[picked]:null;
  const gauge=pct=>`<div class="ring ${pct>=60?'hi':pct>=40?'mid':'lo'}" style="--p:${pct}" role="img" aria-label="${pct}% win chance"><b>${pct}%</b></div>`;
  const target=(id,arg)=>{const k=BY[id],pct=picked?Math.round(odds(BY[picked].r,k.r)*100):0;return `<div class="cow tgt" data-rar="${k.r}" ${tap(id)}>${cowHead(k)}<h3>${k.name}</h3>${picked?`<div class="odds">${gauge(pct)}<small>${pct>=60?'Good odds':pct>=40?'Risky':'Long shot'}</small></div>`:`<small class="odds">${ico('lock')} Choose a raider</small>`}${btn('raid',picked?'Raid':'Raid',arg,'go',!can)}</div>`};
  const fl=fightsLeft(),won=/^You stole|chased the raiders away|won it back/i.test(fightMsg),bad=fightMsg&&!won&&/took|chased off|lost/i.test(fightMsg);
  const lockRing=left>0?Math.max(0,Math.min(100,left/5*100)):0;
  h+=`<div class="panel hero raidhero"><div class="row"><h2 class="grow" style="margin:0">Raid board</h2><span class="cnt" title="Raids left today">${ico('sword')}<b>${fl}</b>/10</span></div>
  <div class="hazard" aria-hidden="true"></div>
  <ol class="steps"><li>${ico('star')}<span>Win: take the cow plus 10 berries.</span></li><li>${ico('bolt')}<span>Lose: your raider loses 1 stamina. Each missing bolt cuts its poo by 25%.</span></li><li>${ico('clock')}<span>Stamina returns every 2 hours.</span></li></ol>
  ${fightMsg?`<div class="rres ${won?'win':bad?'lose':''}" role="status">${ico(won?'star':'bolt')}<b>${fightMsg}</b></div>`:''}
  <div class="lockrow"><div class="sring${left>0?' on':''}" style="--p:${lockRing}">${ico('shield')}</div><div class="grow"><b>${left>0?`Barn locked, ${left} min left`:wait>0?`Lock ready in ${wait} min`:'Barn lock ready'}</b><small class="mute">Rivals can take your cows while you play. Make a strong cow your guard on the Barn tab.</small></div>${btn('lock',left>0?'Locked':wait>0?'Cooling down':'Lock for 5 min','','',wait>0||left>0)}</div></div>
  <div class="rbar${pr?' on':''}" aria-live="polite">${pr?`<span class="rb-name" data-rar="${pr.r}"><i class="c-rib-dot"></i>Your raider: <b>${pr.name}</b></span><span class="c-bolts" aria-label="Stamina ${pk.st} of 3">${[0,1,2].map(i=>`<i class="${i<pk.st?'':'off'}">${ico('bolt')}</i>`).join('')}</span>`:`<span class="rb-name">${ico('sword')} No raider chosen yet</span>`}</div>
  <h2 class="step"><span>1</span>Choose your raider</h2>${S.barn.length?'<div class="grid">'+S.barn.map(id=>card(id,'raid')).join('')+'</div>':emptyHTML('Only cows in the barn can raid.','<button data-tab="Barn">Open the barn</button>')}<div class="hazard sep" aria-hidden="true"></div><h2 class="step"><span>2</span>Pick a target</h2>`;
  if(S.taken.length)h+=`<h3 class="wanted"><span>Your stolen cows</span></h3><div class="grid">${S.taken.map((t,i)=>target(t.id,'t:'+i)).join('')}</div>`;
  h+=rivals().map((f,i)=>`<h3 class="wanted"><span>${FARMS[i]}</span></h3>${f.some(x=>x)?'<div class="grid">'+f.map((id,j)=>id?target(id,i+':'+j):'').join('')+'</div>':emptyHTML('Cleared out. New cows arrive tomorrow.','','sm')}`).join('');
 }
 if(tab==='Dungeon')h+=dungeonHTML();
 if(tab==='Charity')h+=charityHTML();
 if(tab==='Profile')h+=rkSocialHTML();
 if(tab==='Settings'){
  const sw=(act,label,on)=>`<div class="swrow"><span>${label}</span><button type="button" role="switch" class="sw" data-act="${act}" aria-checked="${on}" aria-label="${label}"><i></i><em>${on?'On':'Off'}</em></button></div>`;
  const hd=(ic,t)=>`<div class="shd"><span class="sic">${ico(ic)}</span><h3>${t}</h3></div>`;
  h+=`<div class="panel sset">${hd('sound','Sound')}${sw('amb','Ambience',ambOn)}${sw('snd','Sound effects',sndOn)}<label class="swrow"><span>Effects volume</span><input id="sfxvol" type="range" class="rng" min="0" max="100" value="${Math.round(sfxVol*100)}" aria-label="Sound effects volume"></label><label class="swrow"><span>Ambience volume</span><input id="ambvol" type="range" class="rng" min="0" max="100" value="${Math.round(ambVol*100)}"></label><p class="mute">Music lives in the ♪ Radio, bottom right.</p></div>
  <div class="panel sset">${hd('display','Display')}<p class="mute">Theme. Auto follows your device.</p><div class="row">${['auto','light','dark'].map(k=>`<button data-act="theme" data-arg="${k}" class="swatch ${k}" aria-pressed="${document.documentElement.dataset.pref===k}"><i></i>${{auto:'Auto',light:'Light',dark:'Dark'}[k]}</button>`).join('')}</div>${sw('fx','Reduce effects',document.body.classList.contains('fxoff'))}<p class="mute" style="margin:2px 0 0">Turns off ambient loops (smoke, shimmer, glow pulses, light rays). Good for older phones.</p></div>
  ${typeof cloudHTML==='function'?cloudHTML():''}
  <div class="panel sset">${hd('info','How to play')}<p class="mute">Read the full game guide. It opens in a new tab.</p><div class="row"><button type="button" class="go" onclick="window.open(GUIDE_URL,'_blank','noopener')">Guide</button><button data-welcome="open">Show welcome guide</button></div></div>`;
 }
 if(tab==='Farm'){
  const n=bellsNow();
  h+=`<div class="panel hero moohero"><div class="sun" aria-hidden="true"></div><h3>The Great Moo-ving</h3>
  <div class="bigbell">${ico('bell')}<b>+${n}</b><small>Golden Cowbells if you move now</small></div>
  <div class="row bellrow"><span class="cnt">${ico('bell')}<b>${S.bells}</b> owned</span><span class="cnt">+${S.bells*2}% poo</span></div>
  <details><summary>What resets?</summary><p class="mute">Resets poo, cow levels and barn tier. You keep your berries, every Legendary and Mythic cow, every reward cow from the Dungeon and Ranked, and up to 2 other cows of your choice (with their stars). All remaining cows leave the farm. Each Golden Cowbell adds 2% production.</p></details>
  ${confirmWhat==='moo'?'<p><b>Legendary, Mythic and reward cows stay automatically. Choose up to 2 more to keep ('+keepSel.length+'/2)</b></p><div class="row">'+best().filter(id=>!mooSafe(id)).map(id=>`<button data-act=\"keep\" data-arg=\"${id}\" aria-pressed=\"${keepSel.includes(id)}\">${BY[id].name} · ${R[BY[id].r]} · ${S.cows[id].star}★</button>`).join('')+'</div><div class=\"row\" style=\"margin-top:12px\"><button class=\"hold danger\" data-act=\"moo2\" aria-label=\"Hold to move, or press Enter\"><i></i><span>Hold to move</span></button>'+btn('cancel','Cancel','','ghost')+'</div>':btn('moo','Start the Great Moo-ving','','go',n<1)}</div>
  ${achPanelHTML()}
`;
 }
 if(!storageOK)h='<div class="panel"><b>This browser is blocking saves.</b> Your progress can only be kept if cloud saving is on (see Settings).</div>'+h;
  v.innerHTML=h;
 {const hb=$('header.bar');if(hb)document.documentElement.style.setProperty('--hdr',(hb.getBoundingClientRect().bottom+6)+'px')}
 $('#nav').innerHTML=['Barn','Conveyor','Pulls','Raids','Dungeon','Farm','Charity','Profile','Settings'].map(t=>t==='Profile'?`<button data-tab="Profile" class="gear avnav" style="--tab:#ff6a5a" aria-label="Your profile" title="Your profile" aria-pressed="${tab==='Profile'}">${avatarSVG(S.ranked&&S.ranked.avatar>=0?S.ranked.avatar:0)}</button>`:t==='Settings'?`<button data-tab="Settings" class="gear" style="--tab:#4b5563" aria-label="Settings" title="Settings" aria-pressed="${tab==='Settings'}"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="12" r="7"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(0 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(45 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(90 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(135 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(180 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(225 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(270 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(315 12 12)"/></g><circle cx="12" cy="12" r="3" fill="var(--card)"/></svg></button>`:!isOpen(t)?`<button data-tab="${t}" class="nlock" aria-pressed="false" aria-label="${t}, unlocks at barn level ${UNLOCK[t]}" title="Unlocks at barn level ${UNLOCK[t]}" style="--tab:${NAVC[t]}">${ico('lock')}<span>${t}</span><small>Barn Lv ${UNLOCK[t]}</small></button>`:`<button data-tab="${t}" aria-pressed="${t===tab}" style="--tab:${NAVC[t]}"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true">${NAVIC[t]}</svg><span>${t}</span>${t==='Farm'&&tab!=='Farm'&&S.achNew.length?'<i class="ndot"></i>':''}</button>`).join('');
 {const n=$('#nav'),a=n.querySelector('[aria-pressed=true]');if(a)n.scrollLeft=a.offsetLeft-n.clientWidth/2+a.offsetWidth/2}
 top_();
 rangeInit($('#view'));
 infoDraw();
 farmSync();
 tipDraw();achTipDraw();
 if(typeof musTabSync==='function')musTabSync();
}
/* the poo counter always shows 2 decimals from a million up (1.50, not 1.5), so it never changes width from tick to tick */
const HUD_U=[[1e18,'quintillion','Qi'],[1e15,'quadrillion','Qa'],[1e12,'trillion','T'],[1e9,'billion','B'],[1e6,'million','M']];
function hudNum(n,short){const u=HUD_U.find(k=>n>=k[0]);if(!u)return fmt(n);const v=(Math.floor(n/u[0]*100+1e-7)/100).toFixed(2);return short?v+u[2]:v+' '+u[1]}
function top_(){$('#vPoo').textContent=hudNum(Math.floor(S.poo),innerWidth<=1000);$('#vRate').textContent='+'+hudNum(rate(),1)+'/s';if(typeof barnBar==='function')barnBar();bump('#vMoney',S.money);$('#vBrate').textContent=midasRate()>0?'+'+midasTxt(midasRate()*60)+'/min':'';bump('#vBell',S.bells)}
/* enable buttons as resources grow, without rebuilding the page */
function refresh(){top_();pullUi();document.querySelectorAll('[data-cpn]').forEach(e=>e.textContent=S.cp);tipDraw();achTipDraw();document.querySelectorAll('[data-act]').forEach(b=>{const a=b.dataset.act,x=b.dataset.arg;if(a==='up')b.disabled=S.poo<upCost(x);if(a==='up10')b.disabled=S.poo<upCost10(x);if(a==='upn')b.disabled=S.poo<upCostN(x,upAmt);if(a==='barn')b.disabled=S.poo<PRICE[S.tier+1];if(a==='cloud')b.disabled=S.poo<CLOUDP;if(a==='pull'&&x==='normal')b.disabled=S.money<PULLP;if(a==='pull'&&x==='normal10')b.disabled=S.money<PULLP*10;if(a==='pull'&&x==='epic10')b.disabled=S.epic<10;if(a==='buy'){const o=belt.find(k=>k.key==x);b.disabled=!o||!(S.cp>0)&&S.money<o.price;if(o){const l=buyTxt(o.price);if(b.textContent!==l)b.textContent=l}}if(a==='moo')b.disabled=bellsNow()<1})}
