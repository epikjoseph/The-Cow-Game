/* Ranked Raids UI: Casual / Ranked toggle, mode and squad pickers, opponent preview, result screen. Needs ranked.js. */
let rkOn=false,rkMode='1',rkSel=[],rkOddsKey='',rkOddsVal=0;
const RK_COL=['#cd7f32','#c3ccd6','#ffc933','#5fe0d0','#6ab7ff','#ff4a6a'];
const rkRoman=['I','II','III'];
const rkEligible=()=>S.barn.filter(id=>S.cows[id]&&S.cows[id].st>=1);
const rkPower=id=>{const c=S.cows[id],s=combatStats(id,c.lv,c.star);return s.hp*s.atk};
const rkBadge=pr=>{const i=rankedInfo(pr);return `<span class="rkb" style="--rk:${RK_COL[i.rank]}" role="img" aria-label="${i.label}"><b>${rkRoman[i.div-1]}</b></span>`};
const rkPrs=n=>Math.round(n).toLocaleString('en-US');
function rkToggle(){return `<div class="seg rktog" role="group" aria-label="Raid type">${[['casual','Casual'],['ranked','Ranked']].map(([k,l])=>`<button data-act="rkview" data-arg="${k}" aria-pressed="${(k==='ranked')===rkOn}">${l}</button>`).join('')}</div>`}
function rkAct(a,x){
 if(a==='rkview'){rkOn=x==='ranked';return true}
 if(a==='rkmode'){rkMode=x;rkSel=[];return true}
 if(a==='rkpick'){const M=RK_MODES[rkMode],i=rkSel.indexOf(x);
  if(i>=0)rkSel.splice(i,1);else if(M.n[1]===1)rkSel=[x];else if(rkSel.length<M.n[1])rkSel.push(x);return true}
 if(a==='rkauto'){rkSel=rkEligible().sort((p,q)=>rkPower(q)-rkPower(p)).slice(0,RK_MODES[rkMode].n[1]);return true}
 if(a==='rkclear'){rkState().last=null;return true}
 if(a==='rkfight'){const r=rankedPlay(rkMode,rkSel.slice());rkSel=[];if(r){sfx(r.win?'victory':'dg_cow_faint');save()}return true}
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
 return `<div class="rres ${r.win?'win':'lose'} rkres" role="status">${ico(r.win?'star':'bolt')}<div class="grow"><b>${r.win?'Victory!':r.timeout?'Time ran out, counted as a loss.':'Defeat.'}</b> <small class="mute">${RK_MODES[r.mode].label} · ${r.t}s</small><ul>${rows.join('')}</ul></div>${btn('rkclear','OK','','ghost')}</div>`;
}
function rankedHTML(){
 const rk=rkState(),inf=rankedInfo(rk.pr),M=RK_MODES[rkMode],el=rkEligible();
 rkSel=rkSel.filter(id=>el.includes(id)).slice(0,M.n[1]);
 const n=rkSel.length,err=rankedCheck(rkMode,rkSel),need=M.n[0]===M.n[1]?M.n[0]:M.n[0]+' to '+M.n[1];
 let h=rkToggle();
 h+=`<div class="panel hero rkhero"><div class="row">${rkBadge(rk.pr)}<div class="grow"><h2 style="margin:0">${inf.label} <small>· ${rkPrs(rk.pr)} PR</small></h2><small class="mute">${inf.top?'Top division. PR keeps counting.':'Next division at '+rkPrs(inf.next)+' PR'}</small></div><span class="cnt" title="Berry reward multiplier">x${inf.mult}</span></div>
 <div class="pbar big rkbar"><i style="width:${inf.pct}%;background:${RK_COL[inf.rank]}"></i></div>
 <div class="row rkstats"><span>${rk.w}W / ${rk.l}L</span><span>Win streak ${rk.streak}</span><span>Best ${rkPrs(rk.best)} PR</span></div>
 <small class="mute">${inf.floor?'Rank floor: you can drop divisions but not out of '+inf.name+'.':'You can be demoted from '+inf.name+'.'}</small></div>`;
 if(rk.last)h+=rkResultHTML(rk.last);
 h+=`<h2 class="step"><span>1</span>Pick a mode</h2><div class="seg rkmodes" role="group" aria-label="Mode">${Object.keys(RK_MODES).map(k=>`<button data-act="rkmode" data-arg="${k}" aria-pressed="${k===rkMode}">${RK_MODES[k].label}</button>`).join('')}</div>`;
 const W=M.win,L=M.lose,mult=inf.mult;
 h+=`<div class="panel rkrules"><div><b>Win</b> +${W.pr} PR, ${rkPrs(W.b*mult)} berries${W.cows?', '+W.cows+' enemy cow'+(W.cows>1?'s':''):''}${W.epic>=1?', 1 Epic pull':W.epic?', '+Math.round(W.epic*100)+'% chance of an Epic pull':''}</div>
 <div><b>Lose</b> −${L.pr} PR${L.take?', '+L.take+' downed cow'+(L.take>1?'s':'')+' taken':''}${L.stam?(L.take?', other downed cows':', downed cows')+' lose 1 stamina':''}</div></div>`;
 h+=`<h2 class="step"><span>2</span>Choose your squad <small class="mute">${n}/${M.n[1]}${M.n[0]!==M.n[1]?' (min '+M.n[0]+')':''}</small></h2><div class="row"><button data-act="rkauto">Auto-pick best</button></div>`;
 if(el.length<M.n[0])h+=emptyHTML(`${M.label} needs ${need} cows with stamina in the barn. You have ${el.length}.`,'<button data-tab="Barn">Open the barn</button>','sm');
 else h+='<div class="grid">'+el.map(id=>card(id,'rk')).join('')+'</div>';
 /* opponent preview: only once the squad is complete, because the team size sets the opponent */
 h+=`<h2 class="step"><span>3</span>Opponent</h2>`;
 if(err){h+=`<div class="panel rkopp"><small class="mute">${ico('lock')} ${err}</small></div>`}
 else{
  const opp=rankedOpp(n),sq=rankedSquad(rkSel),key=rk.pr+':'+rk.seed+':'+sq.map(c=>c.id+c.lv+c.star+c.fx.join()).join();
  if(key!==rkOddsKey){rkOddsKey=key;rkOddsVal=rankedOdds(sq,opp.enemies)}
  const p=rkOddsVal;
  h+=`<div class="panel rkopp"><div class="row"><div class="ring ${p>=60?'hi':p>=40?'mid':'lo'}" style="--p:${p}" role="img" aria-label="${p}% win chance"><b>${p}%</b></div><div class="grow"><b>${rankedLabel(p)}</b><br><small class="mute">${inf.label} opponent, ${n} cow${n>1?'s':''}</small></div></div>
  <div class="rkfoes">${opp.enemies.map(e=>{const k=BY[e.id];return `<span class="rkfoe" data-rar="${k.r}" ${tap(e.id)}><i class="c-rib-dot"></i>${k.name.replace(' cow','')} <small>Lv ${e.lv} · ${e.star}★ · ${R[k.r]}</small></span>`}).join('')}</div></div>`;
 }
 h+=`<div class="row" style="margin-top:12px">${btn('rkfight','Fight','','go',!!err)}</div>`;
 return h;
}
