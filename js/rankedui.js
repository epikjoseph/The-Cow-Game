/* Ranked Raids UI: Casual / Ranked toggle, then two tabs (My team, Fight). The leaderboard is on the profile page, under Friends. Needs ranked.js. */
let rkOn=true,rkTab='team',rkMode='1',rkSel=[],rkSrc='gen',rkOddsKey='',rkOddsVal=0;
/* fight replay: the match is already decided and saved; this replays it with the same seed so you can watch it */
let rkAvOpen=false,rkB=null,rkBLog=[],rkBAcc=0,rkBSpeed=1,rkBEnd=null,rkBInfo=null,rkSlot=-1,rkRev=null,rkMM=null;
const rkOpen={inv:true,rev:true,def:true};
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.rks;if(k&&e.target.isConnected)rkOpen[k]=e.target.open},true);
let rkGh={key:'',st:'idle',list:[]},rkBd={st:'idle',list:[],at:0},rkPubd=false;
const RK_COL=['#cd7f32','#c3ccd6','#ffc933','#5fe0d0','#6ab7ff','#ff4a6a'];
const rkRoman=['I','II','III'];
const rkEligible=()=>S.barn.filter(id=>S.cows[id]&&S.cows[id].st>=1);
const rkPower=id=>{const c=S.cows[id],s=combatStats(id,c.lv,c.star);return s.hp*s.atk};
/* rank badges: one detailed SVG per rank (the shape is the rank's material), divisions I to III glow more and sparkle more */
let rkBn=0;
function rkSprite(rank,div){
 const u='rk'+(++rkBn),g=(a,b,c)=>`<linearGradient id="${u}${a}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
 const shine=`<path d="M18 14q14-8 28 0" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".55"/>`;
 const spk=[[10,12],[54,14],[52,50],[12,48],[32,4]].slice(0,div+1).map(([x,y],k)=>`<path class="rksp" style="animation-delay:${k*.4}s" d="M${x} ${y-4}l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z" fill="#fff"/>`).join('');
 let d='',body='';
 if(rank===0){ /* Bronze: a struck medal on a ribbon */
  d=g('a','#f6b47a','#8a4a1c')+g('b','#c9773a','#5a2c0e');
  body=`<path d="M22 2h8l4 14h-8zM42 2h-8l-4 14h8z" fill="#b8402c" stroke="#5a1a10" stroke-width="1.5"/><circle cx="32" cy="38" r="22" fill="url(#${u}b)" stroke="#3a1a06" stroke-width="2.5"/><circle cx="32" cy="38" r="17" fill="url(#${u}a)" stroke="#7a3e14" stroke-width="1.5" stroke-dasharray="2 2.2"/><path d="M32 27l3.2 6.6 7.3 1-5.3 5.1 1.3 7.2L32 43.5l-6.5 3.4 1.3-7.2-5.3-5.1 7.3-1z" fill="#ffd6a8" stroke="#7a3e14" stroke-width="1.5"/><path d="M19 30q6-9 18-9" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>`;
 }else if(rank===1){ /* Silver: a knight's shield with crossed swords */
  d=g('a','#ffffff','#9aa6b4')+g('b','#dfe6ee','#5e6b7a');
  body=`<path d="M8 20l6-6 4 4M56 20l-6-6-4 4" stroke="#7a8796" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M32 6l22 7v17c0 15-10 24-22 30C20 54 10 45 10 30V13z" fill="url(#${u}b)" stroke="#2c343e" stroke-width="2.5"/><path d="M32 11l17 5.5V30c0 11.5-7.5 18.5-17 23.5C22.5 48.5 15 41.5 15 30V16.5z" fill="url(#${u}a)"/><path d="M32 16v32M22 26h20" stroke="#6a7888" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="26" r="4" fill="#4ac0ff" stroke="#1e3a5a" stroke-width="1.5"/>${shine}`;
 }else if(rank===2){ /* Gold: a jewelled crown */
  d=g('a','#fff3a0','#e0a010')+g('b','#ffd84a','#9a6400');
  body=`<path d="M8 22l10 10 7-18 7 14 7-14 7 18 10-10-4 28H12z" fill="url(#${u}a)" stroke="#5a3a00" stroke-width="2.5" stroke-linejoin="round"/><rect x="11" y="46" width="42" height="9" rx="3" fill="url(#${u}b)" stroke="#5a3a00" stroke-width="2.5"/><circle cx="8" cy="21" r="3.5" fill="#fff3a0" stroke="#5a3a00" stroke-width="1.5"/><circle cx="25" cy="13" r="3.5" fill="#fff3a0" stroke="#5a3a00" stroke-width="1.5"/><circle cx="39" cy="13" r="3.5" fill="#fff3a0" stroke="#5a3a00" stroke-width="1.5"/><circle cx="56" cy="21" r="3.5" fill="#fff3a0" stroke="#5a3a00" stroke-width="1.5"/><path d="M32 34l5 6-5 6-5-6z" fill="#ff3a5a" stroke="#5a0010" stroke-width="1.5"/><circle cx="20" cy="50.5" r="2.5" fill="#3ad07a"/><circle cx="44" cy="50.5" r="2.5" fill="#4ac0ff"/><path d="M15 30q6 6 6 14" stroke="#fff" stroke-width="2" opacity=".55" fill="none" stroke-linecap="round"/>`;
 }else if(rank===3){ /* Platinum: a polished hexagonal plate with a cut gem */
  d=g('a','#f0fffd','#7fd6cc')+g('b','#bff3ec','#3a8f88');
  body=`<path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="url(#${u}b)" stroke="#123c3a" stroke-width="2.5"/><path d="M32 9l20 11.5v23L32 55 12 43.5v-23z" fill="url(#${u}a)" stroke="#3a8f88" stroke-width="1.2"/><path d="M32 18l10 7v12l-10 7-10-7V25z" fill="#5fe0d0" stroke="#0e4a46" stroke-width="2"/><path d="M32 18v26M22 25l20 12M42 25L22 37" stroke="#e8fffc" stroke-width="1" opacity=".8"/><path d="M14 22l9-5" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`;
 }else if(rank===4){ /* Diamond: a faceted brilliant cut */
  d=g('a','#e8f6ff','#4a9cff')+g('b','#9fd4ff','#1a5ad0');
  body=`<path d="M14 10h36l10 14-28 36L4 24z" fill="url(#${u}b)" stroke="#0a2a6a" stroke-width="2.5" stroke-linejoin="round"/><path d="M4 24h56M14 10l8 14 10-14 10 14 8-14M22 24l10 36 10-36" stroke="#0a2a6a" stroke-width="1.5" fill="none" stroke-linejoin="round"/><path d="M22 24l10-14 10 14z" fill="url(#${u}a)"/><path d="M4 24l10-14 8 14zM42 24l8-14 10 14z" fill="#cfe9ff" opacity=".85"/><path d="M22 24h20l-10 36z" fill="#6ab7ff" opacity=".7"/><path d="M17 15l4 6" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
 }else{ /* Survivor: the Survivor cow's colours: black hide, red horns, claw marks, spiked halo, dashed ring */
  d=g('a','#2a0a10','#000')+g('b','#ff2e3d','#8f0f20');
  body=`<g class="rkspin"><circle cx="32" cy="34" r="29" fill="none" stroke="#e01a33" stroke-width="1.8" stroke-dasharray="7 5"/></g><g class="rkspin rev"><circle cx="32" cy="34" r="25" fill="none" stroke="#f2e9d8" stroke-width="1" stroke-dasharray="1.5 6"/></g><path d="M18 22l-8-7 1-10 6 7zM46 22l8-7-1-10-6 7z" fill="url(#${u}b)" stroke="#000" stroke-width="1.5"/><path d="M32 12l18 6v14c0 13-8 20-18 25-10-5-18-12-18-25V18z" fill="url(#${u}a)" stroke="#e01a33" stroke-width="2.5"/><path d="M22 22l8 14M27 20l8 14M32 19l7 13" stroke="#e01a33" stroke-width="2.4" stroke-linecap="round" class="rkpl"/><circle cx="25" cy="38" r="2.4" fill="#ff2e3d" class="rkpl"/><circle cx="39" cy="38" r="2.4" fill="#ff2e3d" class="rkpl"/><path d="M32 52c-5-4-6-8-3-9 1.3 0 3 .7 3 2 0-1.3 1.7-2 3-2 3 1 2 5-3 9z" fill="#ff2e3d"/><path d="M20 8l4-6 4 5 4-6 4 6 4-5 4 6" stroke="#e01a33" stroke-width="2.2" fill="none" stroke-linejoin="round"/>`;
 }
 return `<svg viewBox="-4 -4 72 72" aria-hidden="true"><defs>${d}</defs>${body}${spk}</svg>`;
}
const rkBadge=pr=>{const i=rankedInfo(pr);return `<span class="rkb r${i.rank} d${i.div}" style="--rk:${RK_COL[i.rank]}" role="img" aria-label="${i.label}">${rkSprite(i.rank,i.div)}<b>${rkRoman[i.div-1]}</b></span>`};
const rkPrs=n=>Math.round(n).toLocaleString('en-US');
const rkEsc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rkNet=()=>window.rkNet&&window.rkNet.on()?window.rkNet:null;
const rkPublish=()=>{const n=rkNet();if(n){n.publish();rkPubd=true}};
function rkToggle(){return `<div class="seg rktog" role="group" aria-label="Raid type">${[['casual','Casual'],['ranked','Ranked']].map(([k,l])=>`<button data-act="rkview" data-arg="${k}" aria-pressed="${(k==='ranked')===rkOn}">${l}</button>`).join('')}</div>`}
function rkTabs(){return `<div class="seg rktabs" role="group" aria-label="Ranked section">${[['team','My team'],['fight','Fight']].map(([k,l])=>`<button data-act="rktab" data-arg="${k}" aria-pressed="${k===rkTab}">${l}</button>`).join('')}</div>`}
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
 n.board().then(l=>{rkBd={st:'ok',list:l,at:Date.now()};rkBoardDraw()}).catch(()=>{rkBd={st:'err',list:[],at:Date.now()};rkBoardDraw()});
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
const rkEditMode=()=>rkTab==='team'?'def':rkMode;
function rkTeam(mode){
 const k=mode||rkEditMode(),rk=rkState(),M=k==='def'?{n:[0,5]}:RK_MODES[k];
 let t=Array.isArray(rk.teams[k])?rk.teams[k]:[];
 t=t.slice(0,M.n[1]).map(id=>id&&S.cows[id]?id:'');
 const seen=new Set();t=t.map(id=>{if(!id||seen.has(id))return '';seen.add(id);return id});
 while(t.length<M.n[1])t.push('');
 rk.teams[k]=t;return t;
}
const rkOk=id=>!!(S.cows[id]&&S.barn.includes(id)&&S.cows[id].st>=1);
const rkPicked=()=>rkTeam(rkMode).filter(Boolean);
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
  else{addDup(o,BY[t.id].r,dupsIn(t.data,BY[t.id].r)+1);o.lv=Math.max(o.lv,t.data.lv);o.fx=[...new Set([...(o.fx||[]),...(t.data.fx||[])])]}
  msg='You won back '+nm+'! +10 berries.';
 }else{S.cows[me].st=Math.max(0,S.cows[me].st-1);msg=rn+' was beaten and lost 1 stamina. '+nm+' is still out there.'}
 save();
 rkBegin(sq,en,seed,'Revenge raid · '+rn+' vs '+nm,()=>({win:f.win,line:msg}));
 rkBEnd=()=>{if(!f.win)sfx('dgCowFaint')};
}

/* matchmaking is over: pick the opponent (a real player's team when one is near your PR, else a generated one) and fight */
function rkStartRanked(){
 if(rkB)return;const sel=rkPicked();if(rankedLeft()<1){toast('No ranked fights left today.');return}if(rankedCheck(rkMode,sel)){toast('Your squad changed. Check it and try again.');return}
 const rk=rkState(),n=sel.length;let o=rankedOpp(n),ghost=null;
 if(rkNet()&&rkMode!=='b'&&rkGh.st==='ok'){const ok=rkGh.list.filter(g=>g.team.length>=n);if(ok.length){const g=ok[rk.seed%ok.length],en=rankedGhostTeam(g,n);ghost={name:g.name,enemies:en};o={enemies:en}}}
 const sq=rankedSquad(sel),en=o.enemies.map(e=>({...e,fx:(e.fx||[]).slice()}));
 const r=rankedPlay(rkMode,sel,ghost);if(!r)return;
 const after=rankedInfo(rk.pr),nc=(rk.cgNew||[]).splice(0);
 save();rkPublish();
 rkBegin(sq,en,r.seed,RK_MODES[r.mode].label+(r.foe?' · vs '+rkEsc(r.foe):''),()=>({win:r.win,line:r.win?`Your squad won in <b>${r.t}</b> seconds. +${rkPrs(r.berries)} berries${r.cp?' and '+cpTxt(r.cp):''}.`:r.timeout?'Time ran out, so it counts as a loss.':`Your squad was beaten in <b>${r.t}</b> seconds.${r.taken.length?' They took '+r.taken.map(id=>BY[id].name).join(' and ')+'.':''}`}));
 rkBEnd=()=>{
  if(!r.win)sfx('dgCowFaint');
  if(r.rankChange>0){setTimeout(()=>sfx('shine'),700);toast('Rank up! You are now '+after.label+'.'+(nc.length?' Rank reward: '+nc.join(', ')+'.':''))}
  else if(r.rankChange<0){setTimeout(()=>sfx('lessJuicy'),700);toast('Dropped to '+after.label+'.')}
  else if(r.win&&(rk.streak===5||rk.streak===10||rk.streak%25===0))toast('Win streak: '+rk.streak+'!');
 };
}
/* start a replayed fight in the Raids arena. res() returns {win,line} for the result box. */
function rkBegin(sq,en,seed,title,res){
 rkB=new Battle(sq,en,seed,{});rkB.noFocus=1;rkBLog=[];rkBAcc=0;rkBEnd=null;rkBInfo={title,res};
 rkWith(()=>dgSay('The fight begins!'));sfx('dgFightStart');
}
/* ---- friends: saved by friend code (their cloud id). A friendly fight has no PR, rewards or losses. ---- */
function rkAddFriend(code){
 const n=rkNet(),rk=rkState(),uid=String(code||'').trim().replace(/[^A-Za-z0-9]/g,'');
 if(!n){toast('Friends need cloud saving.');return}
 if(uid.length<6){toast('Paste a friend code first.');return}
 if(uid===n.uid()){toast('That is your own code.');return}
 if(rk.friends.some(f=>f.uid===uid)){toast('Already a friend.');return}
 n.player(uid).then(g=>{if(!g){toast('No player found with that code. They need to play a Ranked fight first.');return}
  rk.friends.push({uid,name:g.name});save();toast(g.name+' added to your friends.');render()}).catch(()=>toast('Could not look that code up. Try again.'));
}
function rkFriendly(uid){
 const n=rkNet();if(!n||rkB||rkMM)return;if(!isOpen('Raids')){toast('Raids unlock at barn level '+UNLOCK.Raids+'.');return}
 rkMM={msg:'Loading your friend’s team…',t0:Date.now()};
 n.player(uid).then(g=>{
  rkMM=null;if(!g){toast('That player has no team yet.');render();return}
  const f=rkState().friends.find(x=>x.uid===uid);if(f)f.name=g.name;
  let sel=rkPicked();if(rkMode==='b'||rankedCheck(rkMode,sel))sel=rkEligible().sort((p,q)=>rkPower(q)-rkPower(p)).slice(0,3);
  if(!sel.length){toast('You need a barn cow with stamina.');render();return}
  const k=Math.min(sel.length,g.team.length);sel=sel.slice(0,k);
  const sq=rankedSquad(sel),en=rankedGhostTeam(g,k);
  rkTab='fight';tab='Raids';
  rkBegin(sq,en,(Math.random()*4294967296)>>>0,'Friendly · vs '+rkEsc(g.name),()=>({win:rkB.win,line:'Friendly fight: no PR, rewards or stamina lost.'}));
  rkBEnd=()=>{if(!rkB.win)sfx('dgCowFaint')};
  render();
 }).catch(()=>{rkMM=null;toast('Could not load that team. Try again.');render()});
}

/* ---- profiles: a card over the page with a player's picture, name, rank, headline numbers and top 5 cows ---- */
function rkProfClose(){const d=document.getElementById('rkprof');if(d)d.remove();document.removeEventListener('keydown',rkProfKey)}
function rkProfKey(e){if(e.key==='Escape')rkProfClose()}
function rkProfData(uid){
 const n=rkNet(),me=n&&n.uid()===uid||uid==='me';
 if(me){const r=rkState();return Promise.resolve({uid,me:1,name:r.name||'Farmer',avatar:r.avatar<0?0:r.avatar,pr:r.pr,w:r.w,l:r.l,prof:rankedMyProf()})}
 const b=rkBd.list.find(g=>g.uid===uid);if(b&&b.prof)return Promise.resolve(b);
 return n?n.player(uid):Promise.resolve(null);
}
function rkProfHTML(p){
 const inf=rankedInfo(p.pr),pf=p.prof||{},rk=rkState(),fr=rk.friends.some(f=>f.uid===p.uid);
 const pnl=pf.pnl||0,games=p.w+p.l,wr=games?Math.round(p.w/games*100):0;
 const stat=(ic,lab,val,cls='')=>`<div class="rkst2 ${cls}"><small>${lab}</small><b>${ic}${val}</b></div>`;
 const top=(pf.top||[]).filter(c=>BY[c.id]);
 return `<div class="rkpcard" style="--rk:${RK_COL[inf.rank]}" role="dialog" aria-modal="true" aria-label="${rkEsc(p.name)}'s profile">
  <button class="rkpx" data-act="rkprofx" aria-label="Close">✕</button>
  <div class="rkphead"><span class="rkav huge">${avatarSVG(p.avatar)}</span><div class="grow"><h2>${rkEsc(p.name)}</h2><div class="rkprank">${rkBadge(p.pr)}<span><b>${inf.label}</b><br><small>${rkPrs(p.pr)} PR · ${p.w}W / ${p.l}L${games?' · '+wr+'% wins':''}</small></span></div></div></div>
  <div class="rkstats2">${stat('💩 ','Poo',fmtS(pf.poo||0))}${stat('🔔 ','Golden Cowbells',rkPrs(pf.bells||0))}${stat('','Cows collected',(pf.col||0).toFixed(0)+'%')}${stat('','Achievements',(pf.ach||0).toFixed(0)+'%')}${stat('','Gambling profit',typeof pnlTxt==='function'?pnlTxt(pnl):rkPrs(pnl),pnl>0?'up':pnl<0?'down':'')}</div>
  <h3>Top cows</h3>${top.length?`<div class="rkptop">${top.map(c=>{const k=BY[c.id];return `<div class="rkinv" data-rar="${k.r}"><div class="rka">${art(k)}</div><b>${k.name.replace(' cow','')}</b><small>Lv ${rkPrs(c.lv)} · ${c.star}★</small></div>`}).join('')}</div>`:'<small class="mute">No cows shared yet.</small>'}
  ${p.me?'':`<div class="row rkpbtn">${btn('rkffight','Fight',p.uid,'go',!!rkMM||!!rkB)}</div>`}</div>`;
}
function rkProfOpen(uid){
 rkProfClose();
 const d=document.createElement('div');d.id='rkprof';d.className='rkpov';d.innerHTML='<div class="rkpcard"><div class="rkmm sm"><span class="rkspin"></span><b>Loading profile…</b></div></div>';
 d.addEventListener('click',e=>{if(e.target===d)rkProfClose()});
 document.body.appendChild(d);document.addEventListener('keydown',rkProfKey);
 rkProfData(uid).then(p=>{if(!document.getElementById('rkprof'))return;
  if(!p){d.innerHTML=`<div class="rkpcard"><button class="rkpx" data-act="rkprofx" aria-label="Close">✕</button><p>This player has not shared a profile yet.</p></div>`;return}
  if(!p.prof)p.prof={};d.innerHTML=rkProfHTML(p)}).catch(()=>{d.innerHTML=`<div class="rkpcard"><button class="rkpx" data-act="rkprofx" aria-label="Close">✕</button><p>Could not load this profile. Try again.</p></div>`});
}
function rkAct(a,x){
 if(a==='rkview'){return true}
 if(a==='rktab'){rkTab=x;rkSlot=-1;if(!rkPubd)rkPublish();return true}
 if(a==='rkmode'){rkMode=x;rkSlot=-1;return true}
 if(a==='rksrc'){rkSrc=x;return true}
 if(a==='rkslot'){rkSlot=rkSlot===+x?-1:+x;return true}
 if(a==='rkslotx'){rkSlot=-1;return true}
 if(a==='rkput'){if(rkTab==='team')setTimeout(rkPublish,0);const t=rkTeam();if(rkSlot<0||rkSlot>=t.length)return true;const j=t.indexOf(x);if(j>=0)t[j]=t[rkSlot];t[rkSlot]=x;rkSlot=-1;return true}
 if(a==='rkrem'){if(rkTab==='team')setTimeout(rkPublish,0);const t=rkTeam();if(rkSlot>=0)t[rkSlot]='';rkSlot=-1;return true}
 if(a==='rkauto'){if(rkTab==='team')setTimeout(rkPublish,0);const t=rkTeam(),b=rkEligible().sort((p,q)=>rkPower(q)-rkPower(p));for(let i=0;i<t.length;i++)t[i]=b[i]||'';rkSlot=-1;return true}
 if(a==='rkempty'){if(rkTab==='team')setTimeout(rkPublish,0);const t=rkTeam();t.fill('');rkSlot=-1;return true}
 if(a==='rkrev'){rkRevenge(+x);return true}
 if(a==='rkclear'){rkState().last=null;rkB=null;rkBInfo=null;return true}
 if(a==='rkspeed'){rkBSpeed=+x;return true}
 if(a==='rkskip'){rkSkip();return true}
 if(a==='rkclaim'){const c=rankedClaim();sfx('cash');toast('Season rewards: '+rkPrs(c.b)+' berries'+(c.cp?', '+cpTxt(c.cp):'')+(c.e?', '+c.e+' Epic pull'+(c.e>1?'s':''):'')+(c.bl?', '+c.bl+' Golden Cowbell'+(c.bl>1?'s':''):''));return true}
 if(a==='rkavx'){rkAvOpen=!rkAvOpen;return true}
 if(a==='rkav'){rkState().avatar=+x;rkAvOpen=false;rkPublish();rkBd.st='idle';return true}
 if(a==='rkprof'){rkProfOpen(x);return false}
 if(a==='rkprofx'){rkProfClose();return false}
 if(a==='rkrefresh'){rkLoadBoard(true);return true}
 if(a==='rkfight'){
  if(rkB||rkMM)return true;const err=rankedLeft()<1?'No ranked fights left today.':rankedCheck(rkMode,rkPicked());if(err){toast(err);return true}
  if(rkNet()&&rkMode!=='b')rkLoadGhosts(rkState().pr);
  const ms=2000+Math.random()*3000;rkMM={msg:'Finding an opponent…',t0:Date.now()};sfx('whoosh');
  setTimeout(()=>{rkMM=null;rkStartRanked();render()},ms);
  return true}
 if(a==='rkmmx'){return true}
 if(a==='rkfadd'){const el=document.getElementById('rkfcode');rkAddFriend(el?el.value:'');return true}
 if(a==='rkfrem'){const rk=rkState();rk.friends=rk.friends.filter(f=>f.uid!==x);return true}
 if(a==='rkfstar'){const pn=document.querySelector('#rkprof h2'),g=rkBd.list.find(p=>p.uid===x)||(pn?{name:pn.textContent}:null),rk=rkState();if(pn)rkProfClose();if(g&&!rk.friends.some(f=>f.uid===x)){rk.friends.push({uid:x,name:g.name});toast(g.name+' added to your friends.')}return true}
 if(a==='rkffight'){rkProfClose();rkFriendly(x);return true}
 if(a==='rkcopy'){try{navigator.clipboard.writeText(x);toast('Friend code copied.')}catch(e){}return true}
 return false;
}
function rkResultHTML(r){
 const nm=id=>BY[id].name,list=a=>a.map(nm).join(', ');
 const rows=[];
 rows.push(`<li>${r.dpr>0?'+':''}${r.dpr} PR (${rkPrs(r.from)} → ${rkPrs(r.pr)})${r.rankChange>0?' · <b>Promoted to '+rankedInfo(r.pr).label+'!</b>':r.rankChange<0?' · <b>Dropped to '+rankedInfo(r.pr).label+'</b>':''}</li>`);
 if(r.win){
  rows.push(`<li>+${rkPrs(r.berries)} berries</li>`);if(r.cp)rows.push(`<li>+${cpTxt(r.cp)}</li>`);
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
  const {b,cp,e,bl}=rkRewSum(rk.rewards);
  h+=`<div class="panel rkrew"><div class="row"><div class="grow"><b>Season rewards waiting</b><br><small class="mute">${rkPrs(b)} berries${cp?', '+cpTxt(cp):''}${e?', '+e+' Epic pull'+(e>1?'s':''):''}${bl?', '+bl+' Golden Cowbell'+(bl>1?'s':''):''}</small></div>${btn('rkclaim','Claim','','go')}</div></div>`;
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
 const dt=rkTeam('def'),dn=dt.filter(Boolean).length;
 let dh=`<small class="mute">Real players can meet this team in their Fight tab${rkNet()?'':' (needs cloud saving to be shared)'}. ${dn?'':'Leave it empty and your 5 strongest barn cows defend.'}</small>
 <div class="row rkteamh"><span class="grow"><small class="mute">${dn}/5</small></span><button data-act="rkauto">Auto-fill best</button>${dn?btn('rkempty','Clear','','ghost'):''}</div>
 <div class="rkslots" style="--cols:5">${dt.map(rkSlotHTML).join('')}</div>`;
 if(rkSlot>=0&&rkSlot<dt.length)dh+=rkPickerHTML(dt);
 h+=rkSec('def','Defence team',dn||null,dh);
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
 const M=RK_MODES[rkMode],team=rkTeam(),sel=team.filter(Boolean),n=sel.length,left=rankedLeft(),err=left<1?'No ranked fights left today. You get '+RK_DAILY+' more tomorrow.':rankedCheck(rkMode,sel);
 let h=rkModesHTML();
 const W=M.win,L=M.lose,mult=inf.mult;
 h+=`<div class="panel rkrules"><div><b>Win</b> +${W.pr} PR, ${payTxt(W.b*mult)}${W.cows?', '+W.cows+' enemy cow'+(W.cows>1?'s':''):''}${W.epic>=1?', 1 Epic pull':W.epic?', '+Math.round(W.epic*100)+'% chance of an Epic pull':''}</div>
 <div><b>Lose</b> −${L.pr} PR${L.take?', '+L.take+' downed cow'+(L.take>1?'s':'')+' taken':''}${L.stam?(L.take?', other downed cows':', downed cows')+' lose 1 stamina':''}</div></div>`;
 h+=`<div class="row rkteamh"><h3 class="grow rkh3">Your squad <small class="mute">${n}/${M.n[1]}${M.n[0]!==M.n[1]?' (min '+M.n[0]+')':''}</small></h3><button data-act="rkauto">Auto-fill best</button>${n?btn('rkempty','Clear','','ghost'):''}</div>`;
 h+=`<div class="rkslots${M.n[1]>5?' many':''}" style="--cols:${M.n[1]>5?5:M.n[1]}">${team.map(rkSlotHTML).join('')}</div>`;
 if(rkSlot>=0&&rkSlot<team.length)h+=rkPickerHTML(team);
 if(rkMM)h+=`<div class="rkmm" role="status"><span class="rkspin" aria-hidden="true"></span><b>${rkMM.msg}</b><small class="mute">Matching you with a farm near your rank</small></div>`;
 else{
  const why=err?(left>0&&n<M.n[0]?'Fill '+(M.n[0]-n)+' more slot'+(M.n[0]-n>1?'s':'')+' to fight. Tap an empty slot.':err):'';
  h+=`<button class="rkbig go" data-act="rkfight"${err?' disabled':''}>${ico('sword')}<span>Fight</span></button><p class="mute rkwhy">Ranked fights left today: <b>${left}</b>/${RK_DAILY}</p>${why?`<p class="mute rkwhy">${ico('lock')} ${why}</p>`:''}`;
 }
 return h;
}

/* ---- the fight replay (uses the Dungeon arena drawing by swapping rkB in as dgB for a moment) ---- */
function rkWith(fn){const b0=dgB,l0=dgLog;dgB=rkB;dgLog=rkBLog;try{return fn()}finally{rkBLog=dgLog;dgB=b0;dgLog=l0}}
function rkDone(){if(rkBEnd){const f=rkBEnd;rkBEnd=null;f()}}
function rkSkip(){if(!rkB||rkB.over)return;const from=rkB.events.length;let n=0;while(!rkB.over&&n++<5000)rkB.step();rkWith(()=>dgEvents(rkB.events.slice(from),false));rkDone()}
const rkResBox=o=>`<div class="panel dgres ${o.win?'win':'lose'}"><h2 style="margin:0">${o.win?'Victory!':'Defeat'}</h2>${o.line?`<p>${o.line}</p>`:''}<div class="row">${btn('rkclear','Continue','','go')}</div></div>`;
function rkArenaHTML(){
 const big=rkB.units.filter(u=>!u.tmp).length>10,b=rkB,inf=rkBInfo||{title:'Fight',res:()=>({win:b.win,line:''})};
 const inner=rkWith(()=>dgArenaInner()).replace(/data-dg="tgt"/g,'');
 return `<div class="rkview"><div class="panel dghead"><div class="row"><span class="grow dghd">${inf.title} · <span id="dgT">${b.t.toFixed(0)}</span>s</span>
 ${[1,2,4].map(n=>btn('rkspeed','×'+n,n,rkBSpeed===n?'go':'',b.over)).join('')}${btn('rkskip','Skip','','',b.over)}</div></div>
 <div id="dgArena" class="dgb${big?' rkbig':''}">${inner}</div>
 <div class="panel dgmerge"><div id="dgLog" class="dglog">${rkWith(()=>dgLogRows())}</div><div id="dgRes">${b.over?rkResBox(inf.res()):''}</div></div>
 </div>`;
}
setInterval(()=>{
 const b=rkB;if(!b||b.over||tab!=='Raids'||document.hidden)return;
 if(!document.getElementById('dgArena'))return;
 rkBAcc+=.05*rkBSpeed;let evs=[];
 while(rkBAcc>=FIGHT.DT&&!b.over){rkBAcc-=FIGHT.DT;evs=evs.concat(b.step())}
 rkWith(()=>{if(evs.length)dgEvents(evs);dgDraw()});
 if(b.over){rkDone();render()}
},50);

/* the profile tab (avatar button in the nav): your name and picture, friends, then the leaderboard */
function rkSocialHTML(){
 const rk=rkState(),net=rkNet();let h='';
 if(!net)return `<div class="panel"><small class="mute">${ico('lock')} Profiles, friends and the leaderboard need cloud saving. Turn it on in Settings, then come back.</small></div>`+rkSeasonHTML(rk);
 if(!rkPubd&&isOpen('Raids'))rkPublish();
 rkLoadBoard();
 const me0=net.uid(),fr=rk.friends;
 h+=`<div class="panel rkfr"><h3 class="rkh3" style="margin-top:0">Friends</h3><small class="mute">Friendly fights use your squad for the selected mode against their defence team. You can fight anyone on the leaderboard. No PR, rewards or stamina are lost.</small>
 <div class="row rkcode"><span class="grow">Your friend code: <code>${rkEsc(me0)}</code></span>${btn('rkcopy','Copy',rkEsc(me0),'ghost')}</div>
 <div class="row"><input id="rkfcode" type="text" maxlength="64" placeholder="Paste a friend code" autocomplete="off" class="grow">${btn('rkfadd','Add friend','','')}</div>
 ${rkMM?`<div class="rkmm sm" role="status"><span class="rkspin" aria-hidden="true"></span><b>${rkMM.msg}</b></div>`:''}
 ${fr.length?`<ul class="rkfl">${fr.map(f=>`<li><button class="rkwho grow" data-act="rkprof" data-arg="${f.uid}"><b>${rkEsc(f.name)}</b><small class="mute">View profile</small></button>${btn('rkffight','Fight',f.uid,'go',!!rkMM)}${btn('rkfrem','Remove',f.uid,'ghost')}</li>`).join('')}</ul>`:'<small class="mute">No friends yet. Share your code, or paste a friend’s code above. You can fight anyone on the leaderboard too.</small>'}</div>`;
 h=h.replace('<div class="panel rkfr">',`<div class="panel rkme"><div class="row"><button class="rkav big" data-act="rkavx" aria-label="Change your picture">${avatarSVG(rk.avatar<0?0:rk.avatar)}<i>✎</i></button><div class="grow"><b class="rkmen">${rkEsc(rk.name||'Farmer')}</b><br><small class="mute">${ico('lock')} Names are permanent. An admin can change rude ones.</small></div>${btn('rkprof','View profile',me0,'')}</div>${rkAvOpen?`<div class="avpick">${AVATARS.map((_,i)=>`<button data-act="rkav" data-arg="${i}" aria-pressed="${i===rk.avatar}" aria-label="Picture ${i+1}">${avatarSVG(i)}</button>`).join('')}</div>`:''}</div><div class="panel rkfr">`);
 return h+rkSeasonHTML(rk)+'<div id="rkbox">'+rkBoardHTML()+'</div>';
}
/* redraw only the player list when it loads, so a friend code being typed above it is not wiped */
function rkBoardDraw(){const b=document.getElementById('rkbox');if(b)b.innerHTML=rkBoardHTML()}
function rkSeasonHTML(rk){
 return `<div class="panel"><h3 class="rkh3" style="margin-top:0">Leaderboard</h3><div class="row"><b class="grow">Season ${rk.season}</b><small class="mute">ends in ${rkLeft()}</small></div>
 <small class="mute">At season end your PR is multiplied by ${RK_KEEP}, and you get a reward for the best rank you reached.</small>
 <details><summary>Season rewards</summary><ul class="rkrewl">${RK_NAMES.map((n,i)=>`<li><b>${n}</b>: ${payTxt(RK_REWARD.b[i])}${RK_REWARD.epic[i]?', '+RK_REWARD.epic[i]+' Epic':''}${RK_REWARD.bells[i]?', '+RK_REWARD.bells[i]+' Cowbell'+(RK_REWARD.bells[i]>1?'s':''):''}</li>`).join('')}</ul></details></div>`;
}
function rkBoardHTML(){
 let h='';
 h+=`<div class="row"><h3 class="grow rkh3">Top players</h3>${btn('rkrefresh','Refresh','','ghost')}</div>`;
 if(rkBd.st==='loading'&&!rkBd.list.length)h+='<div class="panel"><small class="mute">Loading…</small></div>';
 else if(rkBd.st==='err')h+='<div class="panel"><small class="mute">Could not load the leaderboard. Try Refresh in a moment.</small></div>';
 else if(!rkBd.list.length)h+='<div class="panel"><small class="mute">Nobody is on the board yet this season. Win a fight to be first.</small></div>';
 else{
  const me=window.rkNet.uid();
  h+=`<ol class="rkboard">${rkBd.list.map((g,i)=>`<li class="${g.uid===me?'me':''}"><span class="pos">${i+1}</span>${rkBadge(g.pr)}<button class="rkwho grow" data-act="rkprof" data-arg="${g.uid}"><span class="rkav">${avatarSVG(g.avatar)}</span><span><b>${rkEsc(g.name)}</b><br><small class="mute">${rankedInfo(g.pr).label} · ${g.w}W / ${g.l}L</small></span></button><b>${rkPrs(g.pr)}</b>${g.uid===me?'':btn('rkffight','Fight',g.uid,'go sm',!!rkMM)}</li>`).join('')}</ol>`;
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
 h+=rkTab==='fight'?rkFightHTML(rk,inf):rkTeamHTML();
 return h;
}
