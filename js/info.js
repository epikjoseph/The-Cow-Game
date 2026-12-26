/* cow info card: click any cow to open it */
const tap=(id,fx=[])=>`data-cow="${id}" data-fx="${fx.join(',')}" tabindex="0" aria-label="${BY[id].name}, show info"`;
let info=null,infoShut={},infoFrom=null;
const irow=(label,val)=>`<div class="irow"><b>${label}</b><span>${val}</span></div>`;
const isec=(key,title,body)=>`<details data-sec="${key}"${infoShut[key]?'':' open'}><summary>${title}</summary><div class="ibody">${body}</div></details>`;
const pct=n=>Math.round(n*100)+'%';
/* poo per second for any level, using the same formula as the barn */
const rateAt=(r,lv,st_,stam_)=>BASE[r]*lv*2**Math.floor(lv/25)*(1+st_)*(1-.25*(3-stam_))*(1+.02*S.bells);
function infoHTML(id){
 const k=BY[id],r=k.r,c=S.cows[id],fx=c?(c.fx||[]):info.fx,lv=c?c.lv:1,stars=c?c.star:0,stm=c?c.st:3,inB=S.barn.includes(id);
 const now=rateAt(r,lv,stars,stm),next=rateAt(r,lv+1,stars,stm),goal=(Math.floor(lv/25)+1)*25;
 const where=!c?(S.taken.some(t=>t.id===id)?'Stolen by a rival':'Not in your herd'):S.guard===id?'In the barn, on guard':inB?'In the barn':'Resting in pasture';
 const about=irow('Rarity',`<span class="r r${r}">${R[r]}</span>`)
  +irow('Status',where)+irow('Effects',fx.length?fxNames(fx):'None')+irow('Cows of this rarity',`${COWS.filter(x=>x.r===r&&S.cows[x.id]).length} / ${COWS.filter(x=>x.r===r).length} owned`);
 const prod=irow(c?(inB?'Poo per second':'Poo per second in barn'):'Poo per second at Lv 1',fmt(now))
  +(c?irow('Next level',`${fmt(next)} <span class="up">+${fmt(next-now)}</span>`):'')
  +irow('Per hour',fmt(now*3600))+irow('Base for '+R[r],fmt(BASE[r]))
  +(c&&fx.includes('midas')?irow('Berries per minute',midasTxt(midasMin(r,stars))):'')+(c?irow('Stamina',`${'●'.repeat(stm)}${'○'.repeat(3-stm)} ${stm}/3`+(stm<3?`<br><small>+1 in ${Math.max(1,Math.ceil((REGEN-c.acc)/6e4))} min</small>`:'')):'');
 const boost=irow('Level','×'+fmt(lv*2**Math.floor(lv/25)))+irow('Stars','×'+(1+stars))+irow('Golden Cowbells','×'+(1+.02*S.bells).toFixed(2))+irow('Stamina','×'+(1-.25*(3-stm)));
 const grow=c?`<div class="irow"><b>Level ${lv}</b><span><small>Production doubles at Lv ${goal}</small></span></div><div class="ibar"><i style="width:${(lv%25)*4}%"></i></div>`
  +irow('Stars',`${stars} / 10`+(stars<10?(starNeed(r,stars)>1?`<br><small>${(c&&c.dup)||0} of ${starNeed(r,stars)} duplicates to the next star</small>`:'<br><small>Get a duplicate to add one</small>'):''))+irow('Upgrade cost',fmtS(upCost(id))+' poo')+irow('Upgrade x10 cost',fmtS(upCost10(id))+' poo')+irow('Sell value',sellVal(id)+' berries')
  :irow('Upgrade cost at Lv 1',fmtS(COST[r])+' poo')+irow('Max stars','10');
 /* read-only combat identity (milestone 0): role, element, ability, passive, factions and stats at this cow's level */
 const cd=cdata(id),role=ROLE[cd.role],el=EL[cd.el],ab=ABILITY[cd.ab]||ABILITY.headbutt,ps=cd.passive&&PASSIVE[cd.passive],cs=combatStats(id,lv,stars);
 const factions=cd.faction.length?cd.faction.map(t=>FACTION[t].name).join(', '):'None';
 const abTxt=`${ab.text}<br><small>${ab.once?'Once per '+(ab.once==='run'?'run':'fight'):'Cooldown '+ab.cd+' s'} · ${ab.type[0].toUpperCase()+ab.type.slice(1)}</small>`;
 const fight=irow('Role',`${role.name}<br><small>${role.job}</small>`)
  +irow('Element',`${el.name}<br><small>${el.status==='None'?el.text:el.status+': '+el.text}</small>`)
  +irow('Ability',`<b>${ab.name}</b><br>${abTxt}`)
  +irow('Basic attack',`${NUDGE.name}<br><small>${NUDGE.text}, while the ability recharges</small>`)
  +(ps?irow('Passive',`<b>${ps.name}</b><br>${ps.text}`):'')
  +irow('Factions',factions)
  +irow(c?`Stats at Lv ${lv}, ${stars} ${stars===1?'star':'stars'}`:'Stats at Lv 1',`HP ${fmt(cs.hp)} · ATK ${cs.atk} · SPD ${cs.spd}<br><small>Acts about every ${(100/cs.spd).toFixed(1)} s</small>`);
 return `<div class="ic" role="dialog" aria-modal="true" aria-label="${k.name} info" style="--c:${RC[r]}"><header><h2>${k.name}</h2><button class="x" data-close aria-label="Close">✕</button></header>
 <div class="icols"><div><div class="iart">${art(k)}<span class="lv">${c?'LV '+lv:'NOT OWNED'}</span>${c?`<span class="st" aria-label="${stars} of 10 stars">${'★'.repeat(stars)}${'☆'.repeat(10-stars)}</span>`:''}</div>
 <p class="idesc">${DESC[id]||'No description yet.'}</p>${isec('about','Information',about)}</div>
 <div>${isec('fx','Effects',fx.length?fx.map(k=>irow(FX[k].name,FX[k].desc)).join(''):'<p class="mute">No effects. Cows can roll one from pulls and the conveyor, and a duplicate adds it to a cow you own.</p>')}${isec('prod','Production',prod)}${isec('grow','Level and value',grow)}${isec('boost','Multipliers',boost)}${isec('fight','Combat',fight)}</div></div>
 ${c?`<div class="iact">${btn('up','Upgrade<small>'+fmtS(upCost(id))+' poo</small>',id,'go',S.poo<upCost(id))}${btn('up10','Upgrade x10<small>'+fmtS(upCost10(id))+' poo</small>',id,'go',S.poo<upCost10(id))}${manageHTML(id)}</div>`:''}</div>`;
}
function infoDraw(){
 if(info&&info.owned&&!S.cows[info.id])return infoClose();
 if(!info)return;const box=$('#info'),old=box.querySelector('.ic'),y=old?old.scrollTop:0;
 box.innerHTML=infoHTML(info.id);const el=box.firstElementChild;if(old){el.classList.add('still');el.scrollTop=y}
}
function infoOpen(from){
 info={id:from.dataset.cow,fx:(from.dataset.fx||'').split(',').filter(Boolean),owned:!!S.cows[from.dataset.cow]};infoFrom=bkeyCow(from);$('#info').innerHTML='';infoDraw();$('#info').hidden=false;document.body.classList.add('noscroll');$('#info .x').focus({preventScroll:true});
}
const bkeyCow=el=>`#view [data-cow="${el.dataset.cow}"]`;
function infoClose(){
 if(!info)return;info=null;$('#info').hidden=true;$('#info').innerHTML='';document.body.classList.remove('noscroll');$(infoFrom)?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-close]')||e.target.id==='info'){infoClose();return}
 if(e.target.closest('button'))return;
 const c=e.target.closest('#view [data-cow]');if(c)infoOpen(c);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){infoClose();return}
 if((e.key==='Enter'||e.key===' ')&&!e.repeat&&e.target.matches('#view [data-cow]')){e.preventDefault();infoOpen(e.target)}
});
