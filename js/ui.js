const NAVIC={Barn:'<path d="M3 11 12 4l9 7v9H3zM9 20v-5h6v5"/>',Conveyor:'<rect x="3" y="14" width="18" height="5" rx="2.5"/><path d="M8 10h8m-3-3 3 3-3 3"/>',Pulls:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',Raids:'<path d="M5 19 17 7m0 0V3h4v4h-4M7 17l-3 3m2-6 4 4"/>',Dungeon:'<path d="M5 21V10a7 7 0 0 1 14 0v11zM9 21v-7a3 3 0 0 1 6 0v7"/>',Farm:'<path d="M12 21V8M12 13c-3.5 0-5-2.3-5-5 3.5 0 5 2.3 5 5zM12 17c3.5 0 5-2.3 5-5-3.5 0-5 2.3-5 5z"/>',Charity:'<path d="M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.5C20 15 12 20 12 20z"/>'};
const NAVC={Barn:'#ffb347',Conveyor:'#4ac0ff',Pulls:'#ff5fa2',Raids:'#ff6a5a',Dungeon:'#9a3fe0;--on:#fff',Farm:'#72d84a',Charity:'#ffd24a'};
function bump(s,v){const e=$(s);if(!e||e.textContent===String(v))return;const had=e.textContent!=='';e.textContent=v;if(had){e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}}
const btn=(act,label,arg='',cls='',off=false)=>`<button data-act="${act}" data-arg="${arg}" class="${cls}"${off?' disabled':''}>${label}</button>`;
const sellVal=id=>Math.round(.75*BELT[BY[id].r]*(1+FXBUMP*(S.cows[id].fx||[]).length));
function sellCow(id){if(!S.cows[id]||Object.keys(S.cows).length<2)return;const v=sellVal(id),n=BY[id].name;delete S.cows[id];S.barn=S.barn.filter(x=>x!==id);if(S.guard===id)S.guard='';if(picked===id)picked='';S.money+=v;sfx('coins');toast('Sold '+n+' for '+v+' berries.')}
function card(id,mode){const c=S.cows[id],k=BY[id],inB=S.barn.includes(id);
 let h=`<div class="cow" ${tap(id)}>${art(k)}<h3>${k.name}</h3><span class="r r${k.r}">${R[k.r]}</span>${(c.fx||[]).map(k=>`<b>${FX[k].name}</b>`).join('')}${S.guard===id?'<b>On guard</b>':''}<small>Level ${c.lv} · ${c.star}★ · Stamina ${c.st}/3</small><small>${inB?fmt(rate1(id))+' poo/s':'Resting in pasture'}</small>`;
 if(mode==='raid')h+=btn('pick',picked===id?'Chosen raider':'Choose',id,picked===id?'go':'',c.st<1);
 else h+=btn('up','Upgrade<span class="bc">'+fmtS(upCost(id))+' poo</span>',id,'go',S.poo<upCost(id))+btn('up10','Upgrade x10<span class="bc">'+fmtS(upCost10(id))+' poo</span>',id,'go',S.poo<upCost10(id))+btn('move',inB?'Send to pasture':'Move into barn',id,'',!inB&&S.barn.length>=CAP[S.tier])+(inB?btn('guard',S.guard===id?'Stop guarding':'Make guard',id):'')+(Object.keys(S.cows).length<2?'':sellId===id?`<div class="row"><b>Sell for ${sellVal(id)} berries?</b>`+btn('sell2','Yes, sell',id,'go')+btn('cancel','Cancel')+'</div>':btn('sell','Sell<span class="bc">'+sellVal(id)+' berries</span>',id));
 return h+'</div>'}
const resetIn=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Toronto',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}).formatToParts(Date.now()),g=k=>+p.find(x=>x.type===k).value,l=86400-(g('hour')*3600+g('minute')*60+g('second'));return Math.floor(l/3600)+'h '+String(Math.floor(l%3600/60)).padStart(2,'0')+'m'};
const pstat=p=>{const c=S.cows[p.c.id];if(!c)return'';if(/^Max/.test(p.note))return'+'+REFUND[p.c.r]+' berries';const d=p.nw?rate1(p.c.id):rate1(p.c.id)/(1+c.star);return'+'+fmt(d)+' poo/s'+(S.barn.includes(p.c.id)?'':' once in the barn')};
function pullUi(){document.querySelectorAll('[data-reset]').forEach(e=>e.textContent=resetIn());document.querySelectorAll('[data-cur]').forEach(e=>{const k=e.dataset.cur,v=k==='money'?S.money:k==='epic'?S.epic:S.bells;e.querySelector('b').textContent=v;e.classList.toggle('ready',(k==='money'&&v>=50)||(k==='epic'&&v>=1))});document.querySelectorAll('[data-afford]').forEach(e=>{const n=Math.floor(S.money/50);e.textContent=n+(n===1?' pull':' pulls')})}
function render(){
 document.body.dataset.tab=tab;
 const v=$('#view'),owned=best();let h='';
 if(tab==='Barn')h+=shopHTML(owned);
 if(tab==='Pulls'){
  const ready=S.daily<day(Date.now()),nextMs=ACH.find(a=>!a.secret&&!S.ach[a.id]),aff=Math.floor(S.money/50),epicOn=S.epic>0;
  const pill=(cur,label,val,tip)=>`<span class="pcur${(cur==='money'&&val>=50)||(cur==='epic'&&val>=1)?' ready':''}" data-cur="${cur}" title="${tip}"><small>${label}</small><b>${val}</b></span>`;
  const bars=arr=>arr.map((v,i)=>i>=4?`<div class="rb"><span class="r r${i}">${R[i]}</span><div class="pbar"></div><b>???</b></div>`:v?`<div class="rb"><span class="r r${i}">${R[i]}</span><div class="pbar"><i style="width:${Math.max(2,v)}%;background:${RC[i]}"></i></div><b>${v}%</b></div>`:'').join('');
  const pm=pmult(),pcl=S.pclaim,prior=PTRACK.slice(0,3).every(k=>pcl[k]);
  const prow=(n,txt,btns)=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><b style="min-width:70px">${n} pulls</b><span class="grow">${txt}</span>${pcl[n]?'<span class="ptag">Claimed</span>':S.pulls>=n?btns:`<small class="mute">${S.pulls}/${n}</small>`}</div>`;
  const track=`<div class="panel"><div class="row"><h3 class="grow" style="margin:0">Pull rewards${S.ploop?` <span class="ptag purple">Loop ${S.ploop+1}</span>`:''}</h3><b>${Math.min(S.pulls,100)} / 100 pulls</b></div><div class="pbar big"><i style="width:${Math.min(100,S.pulls)}%"></i></div><p class="mute">Every cow you pull counts. After the 100 pull reward the track starts over with bigger rewards.</p>
  ${prow(10,`+${250*pm} berries <i>or</i> +${10*pm} Golden Cowbells`,btn('pclaim','+'+250*pm+' berries','10:m','go')+btn('pclaim','+'+10*pm+' cowbells','10:b','go'))}
  ${prow(25,'Guaranteed Rare+ cow',btn('pclaim','Claim','25','go'))}
  ${prow(50,`+${pm} free Epic pull${pm>1?'s':''}`,btn('pclaim','Claim','50','go'))}
  ${prow(100,'Guaranteed Legendary+ cow, then the track loops',btn('pclaim',prior?'Claim':'Claim 10, 25 and 50 first','100','go',!prior))}</div>`;
  h+=`<div class="phead"><div><h2>Pasture Pulls</h2><p class="mute">Summon new cows to boost your Poo output, raids, and collection.</p></div><div class="pcurs">${pill('money','Berries',S.money,'A Normal pull costs 50 berries')}${pill('epic','Epic pulls',S.epic,'Earned from achievements. Each one is a free Epic pull')}${pill('bell','Golden Cowbells',S.bells,'Each Golden Cowbell adds +2% poo. You earn them with the Great Moo-ving.')}</div></div>`;
  if(S.free)h+=`<div class="panel row"><span class="grow">You have ${S.free} free pulls waiting.</span>${btn('pull','Open '+S.free+' free pulls','start','go')}</div>`;
  h+=`<div class="pcards">
  <div class="pcard daily ${ready?'on':'off'}"><div class="pin"><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4" stroke="#e0a100" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="10" fill="#ffc933" stroke="#e0a100" stroke-width="2"/></svg><h3>Daily pull</h3>${ready?`<span class="ptag">1× free today</span><p class="mute">Your free pull is ready.</p><div class="pbtns">${btn('pull','Claim free daily pull','daily','go')}</div>`:`<span class="ptag grey">Used today</span><p class="mute">Resets at midnight · <b data-reset>${resetIn()}</b></p><p class="mute">Meanwhile, a Normal pull is 50 berries.</p><div class="pbtns">${btn('pull','Daily pull used','daily','',1)}</div>`}</div></div>
  <div class="pcard normal"><div class="pin"><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#ffc933" stroke="#b87400" stroke-width="3"/><circle cx="24" cy="24" r="13" fill="none" stroke="#b87400" stroke-width="2"/><text x="24" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#7a4b22">50</text></svg><h3>Normal pull</h3><span class="ptag grey">50 berries each</span><p class="mute">Can afford: <b data-afford>${aff} ${aff===1?'pull':'pulls'}</b></p><div class="pbtns">${btn('pull','Pull ×1 (50 berries)','normal','go',S.money<50)}${btn('pull','Pull ×10 (500 berries)','normal10','go',S.money<500)}</div></div></div>
  <div class="pcard epic${epicOn?' on':''}"><div class="pin"><svg class="pic" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l15 9-15 29L9 14z" fill="#b25cff" stroke="#6b2fb0" stroke-width="3" stroke-linejoin="round"/><path d="M9 14h30M17 14l7 29 7-29" fill="none" stroke="#6b2fb0" stroke-width="2"/></svg><h3>Epic pull</h3><div class="pbig">${S.epic}</div>${epicOn?`<span class="ptag purple">Ready</span><div class="pbtns">${btn('pull','Epic pull ('+S.epic+' left)','epic','go')}</div>`:`<span class="ptag grey">Locked</span><p class="mute">Earned from achievements.${nextMs?' Next: '+nextMs.desc:''}</p><div class="pbtns"><button data-tab="Farm">See achievements on Farm</button></div>`}</div></div>
  </div>`;
  h+=track;
  h+=`<div class="panel"><h3 style="margin:0 0 6px">Drop rates</h3><p class="mute">Any pull has an ${Math.round(FXCHANCE*100)}% chance to carry an effect: Midas, Non-Euclidian or Crashout. On a duplicate, the effect is added to the cow you already own.</p><div class="pdrop"><div><b>Daily and Normal pulls</b>${bars(ODDS)}</div><div><b>Epic pulls</b>${bars(EPIC)}</div></div></div>`;
  h+=`<div class="panel"><div class="row"><b class="grow">Cows collected: ${owned.length} / ${COWS.length}</b><small class="mute">${Math.round(owned.length/COWS.length*100)}%</small></div><div class="pbar big"><i style="width:${owned.length/COWS.length*100}%"></i></div></div>`;
 }
 if(tab==='Conveyor'){
  h+=`<div class="panel"><b>Cows walk across the screen. Buy one before it walks off. Click a cow to see its info.</b><p class="mute">Some cows carry an effect (Midas, Non-Euclidian or Crashout) and cost a bit more. Buy one you already own and the effect is added to it.</p></div><div class="row" style="margin-top:12px"><h2 class="grow" style="margin:0">${beltView==='belt'?'On the conveyor belt':'Out in the field'}</h2>${btn('bview','Scene: '+(beltView==='belt'?'Conveyor belt':'Green field'))}<b>Berries ${S.money}</b></div><div id="belt" class="scn ${beltView}"><div class="gl g0"></div><div class="gl g1"></div><div id="bc" class="wbc">${beltHTML()}</div></div>`;
  h+=hwayHTML();
 }
 if(tab==='Raids'){
  rivals();if(!S.cows[picked]||!S.barn.includes(picked)||S.cows[picked].st<1)picked='';
  const can=picked&&fightsLeft()>0,left=Math.ceil((S.lockUntil-Date.now())/6e4),wait=Math.ceil((S.lockReady-Date.now())/6e4);
  const target=(id,arg)=>{const k=BY[id];return `<div class="cow" ${tap(id)}>${art(k)}<h3>${k.name}</h3><span class="r r${k.r}">${R[k.r]}</span>${btn('raid',picked?`Raid (${Math.round(odds(BY[picked].r,k.r)*100)}% win)`:'Choose a raider first',arg,'go',!can)}</div>`};
  h+=`<div class="panel"><b>${fightsLeft()} of 10 raids left today.</b><p class="mute">Win and you take the cow plus 10 berries. Lose and your raider loses 1 stamina. Each missing stamina cuts its poo by 25%, and stamina returns every 2 hours.</p>${fightMsg?`<p role="status"><b>${fightMsg}</b></p>`:''}<div class="row">${btn('lock',left>0?`Barn locked, ${left} min left`:wait>0?`Lock ready in ${wait} min`:'Lock barn for 5 minutes','','',wait>0)}</div><p class="mute">Rivals can take your cows while you play. Make a strong cow your guard on the Barn tab.</p></div>
  <h2>1. Choose your raider</h2>${S.barn.length?'<div class="grid">'+S.barn.map(id=>card(id,'raid')).join('')+'</div>':'<p class="mute">Only cows in the barn can raid.</p>'}<h2>2. Pick a target</h2>`;
  if(S.taken.length)h+=`<h3>Your stolen cows</h3><div class="grid">${S.taken.map((t,i)=>target(t.id,'t:'+i)).join('')}</div>`;
  h+=rivals().map((f,i)=>`<h3 style="margin:14px 0 8px">${FARMS[i]}</h3>${f.some(x=>x)?'<div class="grid">'+f.map((id,j)=>id?target(id,i+':'+j):'').join('')+'</div>':'<p class="mute">Cleared out. New cows arrive tomorrow.</p>'}`).join('');
 }
 if(tab==='Dungeon')h+=dungeonHTML();
 if(tab==='Charity')h+=charityHTML();
 if(tab==='Settings'){
  h+=`<div class="panel"><h3>Sound</h3><div class="row">${btn('amb','Ambience: '+(ambOn?'on':'off'))}${btn('snd','Sound effects: '+(sndOn?'on':'off'))}</div><p class="mute"><label>Ambience volume <input id="ambvol" type="range" min="0" max="100" value="${Math.round(ambVol*100)}" style="vertical-align:middle;width:150px;accent-color:var(--accent)"></label></p><p class="mute">Music lives in the ♪ Radio, bottom right.</p></div>
  <div class="panel"><h3>Display</h3><p class="mute">Theme. Auto follows your device.</p><div class="row">${['auto','light','dark'].map(k=>`<button data-act="theme" data-arg="${k}" class="swatch ${k}" aria-pressed="${document.documentElement.dataset.pref===k}"><i></i>${{auto:'Auto',light:'Light',dark:'Dark'}[k]}</button>`).join('')}</div></div>
  <div class="panel"><h3>Save backup</h3><p class="mute">The game saves on this device by itself. Export a code now and then and keep it somewhere safe.</p>
  <div class="row">${btn('export','Export save')}${btn('copy','Copy code')}</div>
  <p><textarea id="out" readonly placeholder="Your save code appears here" aria-label="Exported save code"></textarea></p>
  <p><textarea id="in" placeholder="Paste a save code here" aria-label="Save code to import"></textarea></p>
  ${confirmWhat==='imp'?'<div class="row"><b>Replace your current game?</b>'+btn('imp2','Yes, replace','','go')+btn('cancel','Cancel')+'</div>':btn('imp','Import save')}</div>`;
 }
 if(tab==='Farm'){
  const n=bellsNow();
  h+=`<div class="panel"><h3>The Great Moo-ving</h3><p class="mute">Resets poo, cow levels and barn tier. You keep your berries, every Legendary and Mythic cow, and up to 2 other cows of your choice (with their stars). All remaining cows leave the farm. Each Golden Cowbell adds 2% production.</p><p>Moving now earns <b>${n}</b> cowbells.</p>${confirmWhat==='moo'?'<p><b>Legendary and Mythic cows stay automatically. Choose up to 2 more to keep ('+keepSel.length+'/2)</b></p><div class="row">'+best().filter(id=>BY[id].r<4).map(id=>`<button data-act=\"keep\" data-arg=\"${id}\" aria-pressed=\"${keepSel.includes(id)}\">${BY[id].name} · ${R[BY[id].r]} · ${S.cows[id].star}★</button>`).join('')+'</div><div class=\"row\" style=\"margin-top:10px\"><b>Reset this run?</b>'+btn('moo2','Yes, move','','go')+btn('cancel','Cancel')+'</div>':btn('moo','Start the Great Moo-ving','','go',n<1)}</div>
  ${achPanelHTML()}
`;
 }
 if(!storageOK)h='<div class="panel"><b>This browser is blocking saves.</b> Export your save before closing.</div>'+h;
 const keep=['out','in'].map(i=>$('#'+i)?.value);
 v.innerHTML=h;
 ['out','in'].forEach((i,x)=>{if(keep[x]&&$('#'+i))$('#'+i).value=keep[x]});
 $('#nav').innerHTML=['Barn','Conveyor','Pulls','Raids','Dungeon','Farm','Charity','Settings'].map(t=>t==='Settings'?`<button data-tab="Settings" class="gear" style="--tab:#3fe0c0" aria-label="Settings" title="Settings" aria-pressed="${tab==='Settings'}"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="12" r="7"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(0 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(45 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(90 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(135 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(180 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(225 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(270 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(315 12 12)"/></g><circle cx="12" cy="12" r="3" fill="var(--card)"/></svg></button>`:`<button data-tab="${t}" aria-pressed="${t===tab}" style="--tab:${NAVC[t]}"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true">${NAVIC[t]}</svg><span>${t}</span>${t==='Farm'&&tab!=='Farm'&&S.achNew.length?'<i class="ndot"></i>':''}</button>`).join('');
 {const n=$('#nav'),a=n.querySelector('[aria-pressed=true]');if(a)n.scrollLeft=a.offsetLeft-n.clientWidth/2+a.offsetWidth/2}
 top_();
 infoDraw();
 farmSync();
 tipDraw();achTipDraw();
 if(typeof musTabSync==='function')musTabSync();
}
function top_(){$('#vPoo').textContent=fmt(Math.floor(S.poo));$('#vRate').textContent='+'+fmt(rate())+'/s';bump('#vMoney',S.money);$('#vBrate').textContent=midasRate()>0?'+'+fmt(midasRate()*60)+'/min':'';bump('#vBell',S.bells)}
/* enable buttons as resources grow, without rebuilding the page */
function refresh(){top_();pullUi();tipDraw();achTipDraw();document.querySelectorAll('[data-act]').forEach(b=>{const a=b.dataset.act,x=b.dataset.arg;if(a==='up')b.disabled=S.poo<upCost(x);if(a==='up10')b.disabled=S.poo<upCost10(x);if(a==='upn')b.disabled=S.poo<upCostN(x,upAmt);if(a==='barn')b.disabled=S.poo<PRICE[S.tier+1];if(a==='cloud')b.disabled=S.poo<CLOUDP;if(a==='pull'&&x==='normal')b.disabled=S.money<50;if(a==='pull'&&x==='normal10')b.disabled=S.money<500;if(a==='buy'){const o=belt.find(k=>k.key==x);b.disabled=!o||S.money<o.price}if(a==='moo')b.disabled=bellsNow()<1})}
