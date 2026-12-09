/* Ranked Raids UI: Casual / Ranked toggle, then three tabs (My team, Fight, Leaderboard). Needs ranked.js. */
let rkOn=false,rkTab='team',rkMode='1',rkSel=[],rkSrc='gen',rkOddsKey='',rkOddsVal=0;
let rkGh={key:'',st:'idle',list:[]},rkBd={st:'idle',list:[],at:0},rkPubd=false;
const RK_COL=['#cd7f32','#c3ccd6','#ffc933','#5fe0d0','#6ab7ff','#ff4a6a'];
const rkRoman=['I','II','III'];
const rkEligible=()=>S.barn.filter(id=>S.cows[id]&&S.cows[id].st>=1);
const rkPower=id=>{const c=S.cows[id],s=combatStats(id,c.lv,c.star);return s.hp*s.atk};
const rkBadge=pr=>{const i=rankedInfo(pr);return `<span class="rkb" style="--rk:${RK_COL[i.rank]}" role="img" aria-label="${i.label}"><b>${rkRoman[i.div-1]}</b></span>`};
const rkPrs=n=>Math.round(n).toLocaleString('en-US');
const rkEsc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rkNet=()=>window.rkNet&&window.rkNet.on()?window.rkNet:null;
const rkPublish=()=>{const n=rkNet();if(n){n.publish();rkPubd=true}};
function rkToggle(){return `<div class="seg rktog" role="group" aria-label="Raid type">${[['casual','Casual'],['ranked','Ranked']].map(([k,l])=>`<button data-act="rkview" data-arg="${k}" aria-pressed="${(k==='ranked')===rkOn}">${l}</button>`).join('')}</div>`}
function rkTabs(){return `<div class="seg rktabs" role="group" aria-label="Ranked section">${[['team','My team'],['fight','Fight'],['board','Leaderboard']].map(([k,l])=>`<button data-act="rktab" data-arg="${k}" aria-pressed="${k===rkTab}">${l}</button>`).join('')}</div>`}
const rkLeft=()=>{const ms=Math.max(0,rankedSeasonEnd()-Date.now()),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d?d+'d '+h+'h':h+'h '+Math.floor(ms%36e5/6e4)+'m'};

/* ---- async loaders: they fill a cache, then redraw ---- */
function rkLoadGhosts(pr){
 const n=rkNet(),key=pr+':'+S.ranked.season;
 if(!n||(rkGh.key===key&&rkGh.st!=='idle'))return;
 rkGh={key,st:'loading',list:[]};
 n.ghosts(pr).then(l=>{if(rkGh.key===key){rkGh={key,st:'ok',list:l};render()}}).catch(()=>{if(rkGh.key===key){rkGh={key,st:'err',list:[]};render()}});
}
function rkLoadBoard(force){
 const n=rkNet();if(!n)return;
 if(!force&&rkBd.st!=='idle'&&Date.now()-rkBd.at<6e4)return;
 rkBd={st:'loading',list:rkBd.list,at:Date.now()};
 n.board().then(l=>{rkBd={st:'ok',list:l,at:Date.now()};render()}).catch(()=>{rkBd={st:'err',list:[],at:Date.now()};render()});
}
/* the opponent for the current squad size: a real player's ghost if asked for and available, else a generated team */
function rkResolveOpp(n){
 if(rkSrc==='ghost'&&rkMode!=='b'&&rkNet()){
  const rk=rkState();rkLoadGhosts(rk.pr);
  if(rkGh.st==='loading')return {loading:1};
  const ok=rkGh.list.filter(g=>g.team.length>=n);
  if(ok.length){const g=ok[rk.seed%ok.length],en=rankedGhostTeam(g,n);return {enemies:en,ghost:{name:g.name,enemies:en},who:g.name,gpr:g.pr}}
  return {...rankedOpp(n),note:'No real teams near your PR yet, so this one is generated.'};
 }
 return rankedOpp(n);
}

function rkAct(a,x){
 if(a==='rkview'){rkOn=x==='ranked';if(rkOn)rkState();return true}
 if(a==='rktab'){rkTab=x;if(x==='board')rkLoadBoard();if(!rkPubd)rkPublish();return true}
 if(a==='rkmode'){rkMode=x;rkSel=[];return true}
 if(a==='rksrc'){rkSrc=x;return true}
 if(a==='rkpick'){const M=RK_MODES[rkMode],i=rkSel.indexOf(x);
  if(i>=0)rkSel.splice(i,1);else if(M.n[1]===1)rkSel=[x];else if(rkSel.length<M.n[1])rkSel.push(x);return true}
 if(a==='rkauto'){rkSel=rkEligible().sort((p,q)=>rkPower(q)-rkPower(p)).slice(0,RK_MODES[rkMode].n[1]);return true}
 if(a==='rkclear'){rkState().last=null;return true}
 if(a==='rkclaim'){const c=rankedClaim();sfx('cash');toast('Season rewards: '+rkPrs(c.b)+' berries'+(c.e?', '+c.e+' Epic pull'+(c.e>1?'s':''):'')+(c.bl?', '+c.bl+' Golden Cowbell'+(c.bl>1?'s':''):''));return true}
 if(a==='rkname'){const el=document.getElementById('rkname'),v=rkClean(el?el.value:'');
  if(v.length<2){toast('Pick a name with at least 2 letters or digits.');return true}
  rkState().name=v;rkPublish();rkBd.st='idle';toast('Name saved: '+v);return true}
 if(a==='rkrefresh'){rkLoadBoard(true);return true}
 if(a==='rkfight'){
  const rk=rkState(),before=rankedInfo(rk.pr),n=rkSel.length,o=rkResolveOpp(n);
  if(o.loading)return true;
  const r=rankedPlay(rkMode,rkSel.slice(),o.ghost||null);rkSel=[];
  if(r){
   const after=rankedInfo(rk.pr),nc=(rk.cgNew||[]).splice(0);
   sfx(r.win?'victory':'dgCowFaint');
   if(r.rankChange>0){setTimeout(()=>sfx('shine'),700);toast('Rank up! You are now '+after.label+'.'+(nc.length?' Rank reward: '+nc.join(', ')+'.':''))}
   else if(r.rankChange<0){setTimeout(()=>sfx('lessJuicy'),700);toast('Dropped to '+after.label+'.')}
   else if(r.win&&(rk.streak===5||rk.streak===10||rk.streak%25===0))toast('Win streak: '+rk.streak+'!');
   save();rkPublish();
  }
  return true}
 return false;
}
function rkResultHTML(r){
 const nm=id=>BY[id].name,list=a=>a.map(nm).join(', ');
 const rows=[];
 rows.push(`<li>${r.dpr>0?'+':''}${r.dpr} PR (${rkPrs(r.from)} → ${rkPrs(r.pr)})${r.rankChange>0?' · <b>Promoted to '+rankedInfo(r.pr).label+'!</b>':r.rankChange<0?' · <b>Dropped to '+rankedInfo(r.pr).label+'</b>':''}</li>`);
 if(r.win){
  rows.push(`<li>+${rkPrs(r.berries)} berries</li>`);
  r.gained.forEach(g=>rows.push(`<li>Won ${nm(g.id)}: ${g.note}</li>`));
  if(r.epic)rows.push('<li>+1 free Epic pull</li>');
 }else{
  if(r.taken.length)rows.push(`<li>Taken: ${list(r.taken)}. Raid ${r.taken.length>1?'them':'it'} back from your stolen cows on the Casual tab.</li>`);
  if(r.hurt.length)rows.push(`<li>Lost 1 stamina: ${list(r.hurt)}</li>`);
 }
 if(r.downed.length&&r.win)rows.push(`<li>Downed: ${list(r.downed)}</li>`);
 return `<div class="rres ${r.win?'win':'lose'} rkres" role="status">${ico(r.win?'star':'bolt')}<div class="grow"><b>${r.win?'Victory!':r.timeout?'Time ran out, counted as a loss.':'Defeat.'}</b> <small class="mute">${RK_MODES[r.mode].label} · ${r.t}s${r.foe?' · vs '+rkEsc(r.foe):''}</small><ul>${rows.join('')}</ul></div>${btn('rkclear','OK','','ghost')}</div>`;
}
function rkModesHTML(){
 return `<div class="seg rkmodes" role="group" aria-label="Mode">${Object.keys(RK_MODES).map(k=>`<button data-act="rkmode" data-arg="${k}" aria-pressed="${k===rkMode}">${RK_MODES[k].label}</button>`).join('')}</div>`;
}
function rkHeroHTML(rk,inf){
 let h=`<div class="panel hero rkhero"><div class="row">${rkBadge(rk.pr)}<div class="grow"><h2 style="margin:0">${inf.label} <small>· ${rkPrs(rk.pr)} PR</small></h2><small class="mute">${inf.top?'Top division. PR keeps counting.':'Next division at '+rkPrs(inf.next)+' PR'}</small></div><span class="cnt" title="Berry reward multiplier">x${inf.mult}</span></div>
 <div class="pbar big rkbar"><i style="width:${inf.pct}%;background:${RK_COL[inf.rank]}"></i></div>
 <div class="row rkstats"><span>${rk.w}W / ${rk.l}L</span><span>Win streak ${rk.streak}</span><span>Best ${rkPrs(rk.best)} PR</span></div>
 <small class="mute">${inf.floor?'Rank floor: you can drop divisions but not out of '+inf.name+'.':'You can be demoted from '+inf.name+'.'} Season ends in ${rkLeft()}.</small></div>`;
 if(rk.rewards.length){
  const b=rk.rewards.reduce((s,x)=>s+x.b,0),e=rk.rewards.reduce((s,x)=>s+x.epic,0),bl=rk.rewards.reduce((s,x)=>s+x.bells,0);
  h+=`<div class="panel rkrew"><div class="row"><div class="grow"><b>Season rewards waiting</b><br><small class="mute">${rkPrs(b)} berries${e?', '+e+' Epic pull'+(e>1?'s':''):''}${bl?', '+bl+' Golden Cowbell'+(bl>1?'s':''):''}</small></div>${btn('rkclaim','Claim','','go')}</div></div>`;
 }
 return h;
}

/* ---- tab 1: My team ---- */
function rkTeamHTML(){
 const M=RK_MODES[rkMode],el=rkEligible(),n=rkSel.length,need=M.n[0]===M.n[1]?M.n[0]:M.n[0]+' to '+M.n[1];
 let h=`<h2 class="step"><span>1</span>Pick a mode</h2>${rkModesHTML()}`;
 h+=`<h2 class="step"><span>2</span>Choose your squad <small class="mute">${n}/${M.n[1]}${M.n[0]!==M.n[1]?' (min '+M.n[0]+')':''}</small></h2><div class="row"><button data-act="rkauto">Auto-pick best</button>${n>=M.n[0]?`<button data-act="rktab" data-arg="fight" class="go">To the fight</button>`:''}</div>`;
 if(el.length<M.n[0])h+=emptyHTML(`${M.label} needs ${need} cows with stamina in the barn. You have ${el.length}.`,'<button data-tab="Barn">Open the barn</button>','sm');
 else h+='<div class="grid">'+el.map(id=>card(id,'rk')).join('')+'</div>';
 const mine=rankedMyTeam();
 if(mine.length)h+=`<h3 class="rkh3">Your defence team</h3><small class="mute">Real players can meet this team in their Fight tab. It is your 5 strongest barn cows${rkNet()?'':' (needs cloud saving to be shared)'}.</small><div class="rkfoes">${mine.map(c=>{const k=BY[c.id];return `<span class="rkfoe" data-rar="${k.r}" ${tap(c.id)}><i class="c-rib-dot"></i>${k.name.replace(' cow','')} <small>Lv ${c.lv} · ${c.star}★</small></span>`}).join('')}</div>`;
 return h;
}

/* ---- tab 2: Fight ---- */
function rkFightHTML(rk,inf){
 const M=RK_MODES[rkMode],n=rkSel.length,err=rankedCheck(rkMode,rkSel);
 let h=`<h2 class="step"><span>1</span>Mode</h2>${rkModesHTML()}`;
 const W=M.win,L=M.lose,mult=inf.mult;
 h+=`<div class="panel rkrules"><div><b>Win</b> +${W.pr} PR, ${rkPrs(W.b*mult)} berries${W.cows?', '+W.cows+' enemy cow'+(W.cows>1?'s':''):''}${W.epic>=1?', 1 Epic pull':W.epic?', '+Math.round(W.epic*100)+'% chance of an Epic pull':''}</div>
 <div><b>Lose</b> −${L.pr} PR${L.take?', '+L.take+' downed cow'+(L.take>1?'s':'')+' taken':''}${L.stam?(L.take?', other downed cows':', downed cows')+' lose 1 stamina':''}</div></div>`;
 if(rkNet()&&rkMode!=='b')h+=`<div class="seg rksrc" role="group" aria-label="Opponent">${[['gen','Generated'],['ghost','Real players']].map(([k,l])=>`<button data-act="rksrc" data-arg="${k}" aria-pressed="${k===rkSrc}">${l}</button>`).join('')}</div>`;
 h+=`<h2 class="step"><span>2</span>Opponent</h2>`;
 if(err){h+=`<div class="panel rkopp"><small class="mute">${ico('lock')} ${err} <button data-act="rktab" data-arg="team">Pick on My team</button></small></div>`;return h+`<div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',true)}</div>`}
 const o=rkResolveOpp(n);
 if(o.loading)return h+`<div class="panel rkopp"><small class="mute">Looking for a real team near your PR…</small></div><div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',true)}</div>`;
 const sq=rankedSquad(rkSel),key=rk.pr+':'+rk.seed+':'+(o.who||'')+':'+sq.map(c=>c.id+c.lv+c.star+c.fx.join()).join();
 if(key!==rkOddsKey){rkOddsKey=key;rkOddsVal=rankedOdds(sq,o.enemies)}
 const p=rkOddsVal;
 h+=`<div class="panel rkopp"><div class="row"><div class="ring ${p>=60?'hi':p>=40?'mid':'lo'}" style="--p:${p}" role="img" aria-label="${p}% win chance"><b>${p}%</b></div><div class="grow"><b>${rankedLabel(p)}</b><br><small class="mute">${o.who?rkEsc(o.who)+' · '+rkPrs(o.gpr)+' PR':inf.label+' opponent'}, ${n} cow${n>1?'s':''}</small>${o.note?`<br><small class="mute">${o.note}</small>`:''}</div></div>
 <div class="rkfoes">${o.enemies.map(e=>{const k=BY[e.id];return `<span class="rkfoe" data-rar="${k.r}" ${tap(e.id)}><i class="c-rib-dot"></i>${k.name.replace(' cow','')} <small>Lv ${e.lv} · ${e.star}★ · ${R[k.r]}</small></span>`}).join('')}</div></div>`;
 h+=`<div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',false)}</div>`;
 if(rk.last)h+=rkResultHTML(rk.last);
 return h;
}

/* ---- tab 3: Leaderboard ---- */
function rkBoardHTML(rk){
 const net=rkNet();
 let h=`<div class="panel"><div class="row"><b class="grow">Season ${rk.season}</b><small class="mute">ends in ${rkLeft()}</small></div>
 <small class="mute">At season end your PR is multiplied by ${RK_KEEP}, and you get a reward for the best rank you reached.</small>
 <details><summary>Season rewards</summary><ul class="rkrewl">${RK_NAMES.map((n,i)=>`<li><b>${n}</b>: ${rkPrs(RK_REWARD.b[i])} berries${RK_REWARD.epic[i]?', '+RK_REWARD.epic[i]+' Epic':''}${RK_REWARD.bells[i]?', '+RK_REWARD.bells[i]+' Cowbell'+(RK_REWARD.bells[i]>1?'s':''):''}</li>`).join('')}</ul></details></div>`;
 if(!net)return h+`<div class="panel"><small class="mute">${ico('lock')} The leaderboard and real-player opponents need cloud saving. Turn it on in Settings, then come back.</small></div>`;
 h+=`<div class="panel"><div class="row"><label class="grow" for="rkname"><b>Your name</b></label><input id="rkname" type="text" maxlength="16" value="${rkEsc(rk.name)}" placeholder="Farmer" autocomplete="off">${btn('rkname','Save','','')}</div></div>`;
 h+=`<div class="row"><h3 class="grow rkh3">Top players</h3>${btn('rkrefresh','Refresh','','ghost')}</div>`;
 if(rkBd.st==='loading'&&!rkBd.list.length)h+='<div class="panel"><small class="mute">Loading…</small></div>';
 else if(rkBd.st==='err')h+='<div class="panel"><small class="mute">Could not load the leaderboard. Try Refresh in a moment.</small></div>';
 else if(!rkBd.list.length)h+='<div class="panel"><small class="mute">Nobody is on the board yet this season. Win a fight to be first.</small></div>';
 else{
  const me=window.rkNet.uid();
  h+=`<ol class="rkboard">${rkBd.list.map((g,i)=>`<li class="${g.uid===me?'me':''}"><span class="pos">${i+1}</span>${rkBadge(g.pr)}<span class="grow"><b>${rkEsc(g.name)}</b><br><small class="mute">${rankedInfo(g.pr).label} · ${g.w}W / ${g.l}L</small></span><b>${rkPrs(g.pr)}</b></li>`).join('')}</ol>`;
 }
 return h;
}

function rankedHTML(){
 const rk=rkState(),inf=rankedInfo(rk.pr);
 if(rk.cgNew&&rk.cgNew.length){toast('Rank reward: '+rk.cgNew.join(', ')+' added to your farm.');rk.cgNew=[]}
 if(rk.rkEnded!=null){toast('A new ranked season started. Your '+RK_NAMES[rk.rkEnded]+' reward is ready to claim.');delete rk.rkEnded;rkPublish()}
 const M=RK_MODES[rkMode];
 rkSel=rkSel.filter(id=>rkEligible().includes(id)).slice(0,M.n[1]);
 let h=rkToggle()+rkHeroHTML(rk,inf)+rkTabs();
 h+=rkTab==='fight'?rkFightHTML(rk,inf):rkTab==='board'?rkBoardHTML(rk):rkTeamHTML();
 return h;
}
