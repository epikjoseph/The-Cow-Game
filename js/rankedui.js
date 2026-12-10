/* Ranked Raids UI: Casual / Ranked toggle, then three tabs (My team, Fight, Leaderboard). Needs ranked.js. */
let rkOn=true,rkTab='team',rkMode='1',rkSel=[],rkSrc='gen',rkOddsKey='',rkOddsVal=0;
/* fight replay: the match is already decided and saved; this replays it with the same seed so you can watch it */
let rkB=null,rkBLog=[],rkBAcc=0,rkBSpeed=1,rkBEnd=null,rkBInfo=null,rkSlot=-1,rkRev=null;
const rkOpen={inv:true,rev:true,def:true};
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.rks;if(k&&e.target.isConnected)rkOpen[k]=e.target.open},true);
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

/* ---- saved squads: one per mode, kept in S.ranked.teams. A slot is a cow id or '' (empty). ---- */
function rkTeam(mode){
 const rk=rkState(),M=RK_MODES[mode||rkMode],k=mode||rkMode;
 let t=Array.isArray(rk.teams[k])?rk.teams[k]:[];
 t=t.slice(0,M.n[1]).map(id=>id&&S.cows[id]?id:'');
 const seen=new Set();t=t.map(id=>{if(!id||seen.has(id))return '';seen.add(id);return id});
 while(t.length<M.n[1])t.push('');
 rk.teams[k]=t;return t;
}
const rkOk=id=>!!(S.cows[id]&&S.barn.includes(id)&&S.cows[id].st>=1);
const rkPicked=()=>rkTeam().filter(Boolean);
/* revenge: win back a stolen cow with one of your cows (your 1v1 cow if it can fight, else your strongest) */
function rkRaider(){const one=rkTeam('1')[0];if(one&&rkOk(one))return one;return rkEligible().sort((p,q)=>rkPower(q)-rkPower(p))[0]||''}
function rkRevenge(i){
 const t=S.taken[i],me=rkRaider();if(!t||!me||fightsLeft()<1||rkB)return;
 const d=day(Date.now());if(S.fday!==d){S.fday=d;S.fights=0}S.fights++;
 const sq=rankedSquad([me]),en=[{id:t.id,lv:t.data.lv||1,star:t.data.star||0,fx:(t.data.fx||[]).slice()}];
 const seed=(Math.random()*4294967296)>>>0,f=fight(sq,en,seed),nm=BY[t.id].name,rn=BY[me].name;
 let msg;
 if(f.win){
  S.money+=10;S.taken.splice(i,1);const o=S.cows[t.id];
  if(!o){S.cows[t.id]=t.data;if(S.barn.length<CAP[S.tier]){S.barn.push(t.id);sortBarn()}}
  else{o.star=Math.min(10,o.star+t.data.star+1);o.lv=Math.max(o.lv,t.data.lv);o.fx=[...new Set([...(o.fx||[]),...(t.data.fx||[])])]}
  msg='You won back '+nm+'! +10 berries.';
 }else{S.cows[me].st=Math.max(0,S.cows[me].st-1);msg=rn+' was beaten and lost 1 stamina. '+nm+' is still out there.'}
 save();
 rkRev={win:f.win,msg};
 rkB=new Battle(sq,en,seed,{});rkB.noFocus=1;rkBLog=[];rkBAcc=0;
 rkBInfo={title:'Revenge raid · '+rn+' vs '+nm,res:()=>`<div class="rres ${rkRev.win?'win':'lose'} rkres" role="status">${ico(rkRev.win?'star':'bolt')}<div class="grow"><b>${rkRev.win?'Victory!':'Defeat.'}</b><ul><li>${rkRev.msg}</li></ul></div>${btn('rkclear','OK','','ghost')}</div>`};
 rkWith(()=>dgSay('The fight begins!'));sfx('dgFightStart');
 rkBEnd=()=>{if(!f.win)sfx('dgCowFaint')};
}

function rkAct(a,x){
 if(a==='rkview'){return true}
 if(a==='rktab'){rkTab=x;rkSlot=-1;if(x==='board')rkLoadBoard();if(!rkPubd)rkPublish();return true}
 if(a==='rkmode'){rkMode=x;rkSlot=-1;return true}
 if(a==='rksrc'){rkSrc=x;return true}
 if(a==='rkslot'){rkSlot=rkSlot===+x?-1:+x;return true}
 if(a==='rkslotx'){rkSlot=-1;return true}
 if(a==='rkput'){const t=rkTeam();if(rkSlot<0||rkSlot>=t.length)return true;const j=t.indexOf(x);if(j>=0)t[j]=t[rkSlot];t[rkSlot]=x;rkSlot=-1;return true}
 if(a==='rkrem'){const t=rkTeam();if(rkSlot>=0)t[rkSlot]='';rkSlot=-1;return true}
 if(a==='rkauto'){const t=rkTeam(),b=rkEligible().sort((p,q)=>rkPower(q)-rkPower(p));for(let i=0;i<t.length;i++)t[i]=b[i]||'';rkSlot=-1;return true}
 if(a==='rkempty'){const t=rkTeam();t.fill('');rkSlot=-1;return true}
 if(a==='rkrev'){rkRevenge(+x);return true}
 if(a==='rkclear'){rkState().last=null;rkB=null;rkBInfo=null;return true}
 if(a==='rkspeed'){rkBSpeed=+x;return true}
 if(a==='rkskip'){rkSkip();return true}
 if(a==='rkclaim'){const c=rankedClaim();sfx('cash');toast('Season rewards: '+rkPrs(c.b)+' berries'+(c.e?', '+c.e+' Epic pull'+(c.e>1?'s':''):'')+(c.bl?', '+c.bl+' Golden Cowbell'+(c.bl>1?'s':''):''));return true}
 if(a==='rkname'){const el=document.getElementById('rkname'),v=rkClean(el?el.value:'');
  if(v.length<2){toast('Pick a name with at least 2 letters or digits.');return true}
  rkState().name=v;rkPublish();rkBd.st='idle';toast('Name saved: '+v);return true}
 if(a==='rkrefresh'){rkLoadBoard(true);return true}
 if(a==='rkfight'){
  if(rkB)return true;const sel=rkPicked(),rk=rkState(),before=rankedInfo(rk.pr),n=sel.length,o=rkResolveOpp(n);
  if(o.loading)return true;
  const sq=rankedSquad(sel),en=o.enemies.map(e=>({...e,fx:(e.fx||[]).slice()}));
  const r=rankedPlay(rkMode,sel,o.ghost||null);
  if(r){
   const after=rankedInfo(rk.pr),nc=(rk.cgNew||[]).splice(0);
   save();rkPublish();
   rkB=new Battle(sq,en,r.seed,{});rkB.noFocus=1;rkBInfo={title:RK_MODES[r.mode].label+(r.foe?' · vs '+rkEsc(r.foe):''),res:()=>rk.last?rkResultHTML(rk.last):btn('rkclear','OK','','ghost')};rkBLog=[];rkBAcc=0;
   rkWith(()=>dgSay('The fight begins!'));sfx('dgFightStart');
   rkBEnd=()=>{
   if(!r.win)sfx('dgCowFaint');
   if(r.rankChange>0){setTimeout(()=>sfx('shine'),700);toast('Rank up! You are now '+after.label+'.'+(nc.length?' Rank reward: '+nc.join(', ')+'.':''))}
   else if(r.rankChange<0){setTimeout(()=>sfx('lessJuicy'),700);toast('Dropped to '+after.label+'.')}
   else if(r.win&&(rk.streak===5||rk.streak===10||rk.streak%25===0))toast('Win streak: '+rk.streak+'!');
   };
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
  if(r.taken.length)rows.push(`<li>Taken: ${list(r.taken)}. Raid ${r.taken.length>1?'them':'it'} back under Revenge raids on the My team tab.</li>`);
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

/* ---- tab 1: My team: three collapsible sections ---- */
const rkStam=c=>`<span class="c-bolts rkst" aria-label="Stamina ${c.st} of 3">${[0,1,2].map(i=>`<i class="${i<c.st?'':'off'}">${ico('bolt')}</i>`).join('')}</span>`;
function rkMiniCow(id){const c=S.cows[id],k=BY[id],inB=S.barn.includes(id);
 return `<div class="rkinv" data-rar="${k.r}" ${tap(id)}><div class="rka">${art(k)}</div><b>${k.name.replace(' cow','')}</b><small>Lv ${c.lv} · ${c.star}★</small>${rkStam(c)}<small class="mute">${inB?'In barn':'Pasture'}</small></div>`}
function rkSec(k,title,count,body){return `<details class="panel rksec" data-rks="${k}" ${rkOpen[k]?'open':''}><summary><b>${title}</b>${count!=null?` <span class="cnt">${count}</span>`:''}</summary>${body}</details>`}
function rkTeamHTML(){
 const own=Object.keys(S.cows).sort((p,q)=>rkPower(q)-rkPower(p));
 let h=rkSec('inv','Your cows',own.length,own.length?`<small class="mute">Only cows in the barn with stamina can fight. Tap a cow for its details.</small><div class="rkinvg">${own.map(rkMiniCow).join('')}</div>`:emptyHTML('You have no cows yet.','','sm'));
 const me=rkRaider(),fl=fightsLeft();
 let rv='';
 if(!S.taken.length)rv=emptyHTML('No stolen cows. If a rival farm takes one of your cows, you can raid it back here.','','sm');
 else{
  rv=`<small class="mute">Win a 1v1 fight against your stolen cow to bring it home (+10 berries). Lose and your raider loses 1 stamina. Raids left today: <b>${fl}</b>/10.</small>
  <div class="rkraider">${me?`Your raider: <b>${BY[me].name}</b> <small class="mute">(your 1v1 cow on the Fight tab, or your strongest cow)</small>`:`${ico('lock')} No barn cow with stamina can raid right now.`}</div><div class="rkrevl">`;
  rv+=S.taken.map((t,i)=>{const k=BY[t.id],en={id:t.id,lv:t.data.lv||1,star:t.data.star||0,fx:t.data.fx||[]};
   const p=me?rankedOdds(rankedSquad([me]),[en],6):0;
   return `<div class="rkrev" data-rar="${k.r}"><div class="rka" ${tap(t.id)}>${art(k)}</div><div class="grow"><b>${k.name}</b><br><small class="mute">Lv ${en.lv} · ${en.star}★ · held by ${FARMS[t.farm]||'a rival farm'}</small>${me?`<br><small>${p}% win chance · ${rankedLabel(p)}</small>`:''}</div>${btn('rkrev','Raid back',i,'go',!me||fl<1||!!rkB)}</div>`}).join('')+'</div>';
 }
 h+=rkSec('rev','Revenge raids',S.taken.length,rv);
 const mine=rankedMyTeam();
 h+=rkSec('def','Defence team',null,mine.length?`<small class="mute">Real players can meet this team in their Fight tab. It is your 5 strongest barn cows${rkNet()?'':' (needs cloud saving to be shared)'}.</small><div class="rkfoes">${mine.map(c=>{const k=BY[c.id];return `<span class="rkfoe" data-rar="${k.r}" ${tap(c.id)}><i class="c-rib-dot"></i>${k.name.replace(' cow','')} <small>Lv ${c.lv} · ${c.star}★</small></span>`}).join('')}</div>`:emptyHTML('Put cows in your barn to build a defence team.','','sm'));
 return h;
}

/* ---- tab 2: Fight: the saved squad for the mode, slot by slot ---- */
function rkSlotHTML(id,i){
 const on=rkSlot===i;
 if(!id)return `<button class="rkslot empty${on?' on':''}" data-act="rkslot" data-arg="${i}" aria-label="Empty slot ${i+1}, choose a cow"><span class="rkplus">+</span><small>Empty</small></button>`;
 const c=S.cows[id],k=BY[id],bad=!S.barn.includes(id)?'Not in barn':c.st<1?'No stamina':'';
 return `<button class="rkslot${on?' on':''}${bad?' bad':''}" data-rar="${k.r}" data-act="rkslot" data-arg="${i}" aria-label="${k.name}, slot ${i+1}, tap to swap"><div class="rka">${art(k)}</div><b>${k.name.replace(' cow','')}</b><small>Lv ${c.lv} · ${c.star}★</small>${bad?`<em>${bad}</em>`:rkStam(c)}</button>`;
}
function rkPickerHTML(team){
 const cur=team[rkSlot],list=S.barn.filter(id=>S.cows[id]).sort((p,q)=>rkPower(q)-rkPower(p));
 let h=`<div class="panel rkpick" role="dialog" aria-label="Choose a cow for slot ${rkSlot+1}"><div class="row"><b class="grow">${cur?'Swap '+BY[cur].name.replace(' cow','')+' (slot '+(rkSlot+1)+')':'Choose a cow for slot '+(rkSlot+1)}</b>${cur?btn('rkrem','Remove','','bad'):''}${btn('rkslotx','Cancel','','ghost')}</div>`;
 if(!list.length)return h+emptyHTML('No cows in your barn.','<button data-tab="Barn">Open the barn</button>','sm')+'</div>';
 h+='<div class="rkpickg">'+list.map(id=>{const c=S.cows[id],k=BY[id],j=team.indexOf(id),tired=c.st<1;
  return `<button class="rkpc${id===cur?' cur':''}" data-rar="${k.r}" data-act="rkput" data-arg="${id}"${tired||id===cur?' disabled':''}><div class="rka">${art(k)}</div><b>${k.name.replace(' cow','')}</b><small>Lv ${c.lv} · ${c.star}★</small>${tired?'<em>No stamina</em>':j>=0?`<em class="in">Slot ${j+1}${id===cur?'':' (swap)'}</em>`:rkStam(c)}</button>`}).join('')+'</div></div>';
 return h;
}
function rkFightHTML(rk,inf){
 const M=RK_MODES[rkMode],team=rkTeam(),sel=team.filter(Boolean),n=sel.length,err=rankedCheck(rkMode,sel);
 let h=rkModesHTML();
 const W=M.win,L=M.lose,mult=inf.mult;
 h+=`<div class="panel rkrules"><div><b>Win</b> +${W.pr} PR, ${rkPrs(W.b*mult)} berries${W.cows?', '+W.cows+' enemy cow'+(W.cows>1?'s':''):''}${W.epic>=1?', 1 Epic pull':W.epic?', '+Math.round(W.epic*100)+'% chance of an Epic pull':''}</div>
 <div><b>Lose</b> −${L.pr} PR${L.take?', '+L.take+' downed cow'+(L.take>1?'s':'')+' taken':''}${L.stam?(L.take?', other downed cows':', downed cows')+' lose 1 stamina':''}</div></div>`;
 h+=`<div class="row rkteamh"><h3 class="grow rkh3">Your squad <small class="mute">${n}/${M.n[1]}${M.n[0]!==M.n[1]?' (min '+M.n[0]+')':''}</small></h3><button data-act="rkauto">Auto-fill best</button>${n?btn('rkempty','Clear','','ghost'):''}</div>`;
 h+=`<div class="rkslots${M.n[1]>5?' many':''}" style="--cols:${M.n[1]>5?5:M.n[1]}">${team.map(rkSlotHTML).join('')}</div>`;
 if(rkSlot>=0&&rkSlot<team.length)h+=rkPickerHTML(team);
 if(rkNet()&&rkMode!=='b')h+=`<div class="seg rksrc" role="group" aria-label="Opponent">${[['gen','Generated'],['ghost','Real players']].map(([k,l])=>`<button data-act="rksrc" data-arg="${k}" aria-pressed="${k===rkSrc}">${l}</button>`).join('')}</div>`;
 h+=`<h3 class="rkh3">Opponent</h3>`;
 if(err){h+=`<div class="panel rkopp"><small class="mute">${ico('lock')} ${n<M.n[0]?'Fill '+(M.n[0]-n)+' more slot'+(M.n[0]-n>1?'s':'')+' to fight. Tap an empty slot.':err}</small></div>`;return h+`<div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',true)}</div>`+(rk.last?rkResultHTML(rk.last):'')}
 const o=rkResolveOpp(n);
 if(o.loading)return h+`<div class="panel rkopp"><small class="mute">Looking for a real team near your PR…</small></div><div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',true)}</div>`;
 const sq=rankedSquad(sel),key=rk.pr+':'+rk.seed+':'+(o.who||'')+':'+sq.map(c=>c.id+c.lv+c.star+c.fx.join()).join();
 if(key!==rkOddsKey){rkOddsKey=key;rkOddsVal=rankedOdds(sq,o.enemies)}
 const p=rkOddsVal;
 h+=`<div class="panel rkopp"><div class="row"><div class="ring ${p>=60?'hi':p>=40?'mid':'lo'}" style="--p:${p}" role="img" aria-label="${p}% win chance"><b>${p}%</b></div><div class="grow"><b>${rankedLabel(p)}</b><br><small class="mute">${o.who?rkEsc(o.who)+' · '+rkPrs(o.gpr)+' PR':inf.label+' opponent'}, ${n} cow${n>1?'s':''}</small>${o.note?`<br><small class="mute">${o.note}</small>`:''}</div></div>
 <div class="rkfoes">${o.enemies.map(e=>{const k=BY[e.id];return `<span class="rkfoe" data-rar="${k.r}" ${tap(e.id)}><i class="c-rib-dot"></i>${k.name.replace(' cow','')} <small>Lv ${e.lv} · ${e.star}★ · ${R[k.r]}</small></span>`}).join('')}</div></div>`;
 h+=`<div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',false)}</div>`;
 if(rk.last)h+=rkResultHTML(rk.last);
 return h;
}

/* ---- the fight replay (uses the Dungeon arena drawing by swapping rkB in as dgB for a moment) ---- */
function rkWith(fn){const b0=dgB,l0=dgLog;dgB=rkB;dgLog=rkBLog;try{return fn()}finally{rkBLog=dgLog;dgB=b0;dgLog=l0}}
function rkDone(){if(rkBEnd){const f=rkBEnd;rkBEnd=null;f()}}
function rkSkip(){if(!rkB||rkB.over)return;const from=rkB.events.length;let n=0;while(!rkB.over&&n++<5000)rkB.step();rkWith(()=>dgEvents(rkB.events.slice(from),false));rkDone()}
function rkArenaHTML(){
 const big=rkB.units.filter(u=>!u.tmp).length>10,b=rkB,inf=rkBInfo||{title:'Fight',res:()=>''};
 const inner=rkWith(()=>dgArenaInner()).replace(/data-dg="tgt"/g,'');
 return `<div class="rkview"><div class="panel dghead"><div class="row"><span class="grow dghd">${inf.title} · <span id="dgT">${b.t.toFixed(0)}</span>s</span>
 ${[1,2,4].map(n=>btn('rkspeed','×'+n,n,rkBSpeed===n?'go':'',b.over)).join('')}${btn('rkskip','Skip','','',b.over)}</div></div>
 <div id="dgArena" class="dgb${big?' rkbig':''}">${inner}</div>
 <div class="panel dgmerge"><div id="dgLog" class="dglog">${rkWith(()=>dgLogRows())}</div></div>
 </div>${b.over?inf.res():''}`;
}
setInterval(()=>{
 const b=rkB;if(!b||b.over||tab!=='Raids'||document.hidden)return;
 if(!document.getElementById('dgArena'))return;
 rkBAcc+=.05*rkBSpeed;let evs=[];
 while(rkBAcc>=FIGHT.DT&&!b.over){rkBAcc-=FIGHT.DT;evs=evs.concat(b.step())}
 rkWith(()=>{if(evs.length)dgEvents(evs);dgDraw()});
 if(b.over){rkDone();render()}
},50);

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
 rkSel=rkPicked();
 if(rkB)return rkHeroHTML(rk,inf)+rkArenaHTML();
 let h=rkHeroHTML(rk,inf)+rkTabs();
 h+=rkTab==='fight'?rkFightHTML(rk,inf):rkTab==='board'?rkBoardHTML(rk):rkTeamHTML();
 return h;
}
