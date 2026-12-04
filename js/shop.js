/* the compact barn side pane: one row per cow, tap to upgrade, hover for details */
let upAmt=1,tipId=null;
const upCostN=(id,n)=>{let t=0;for(let i=0;i<n;i++)t+=Math.ceil(COST[BY[id].r]*1.15**(S.cows[id].lv-1+i));return t};
const POO_ICON='<svg class="pi" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 14q-3-1-1-4 0-3 3-3 0-3 3-3-1-2 1-3 4 2 3 6 3 0 2 3 3 3 0 4z" fill="#a86b32" stroke="#4d2f12"/></svg>';

function cowRow(id){
 const c=S.cows[id],k=BY[id],inB=S.barn.includes(id),cost=upCostN(id,upAmt);
 return `<div class="urow${inB?'':' rest'}" data-tip="${id}" style="--c:${RC[k.r]}"><button class="ubuy" data-act="upn" data-arg="${id}" aria-label="Upgrade ${k.name} by ${upAmt} for ${fmtS(cost)} poo"${S.poo<cost?' disabled':''}><span class="uart">${art(k)}</span><span class="utext"><span class="uname">${k.name}</span><span class="ucost">${POO_ICON}${fmtS(cost)}</span></span><span class="ulv"><small>Lv</small>${c.lv}</span></button><span class="umore" role="button" ${tap(id)} title="Info and options">⋯</span></div>`;
}
function shopHTML(owned){
 const last=S.tier===49,pas=owned.filter(id=>!S.barn.includes(id));
 let h=`<div class="shead"><div class="shtop"><b>${names[S.tier]}</b><small>${S.barn.length}/${CAP[S.tier]} cows</small></div>
 <div class="amts"><span>Upgrade</span>${[1,10,100].map(n=>`<button data-act="amt" data-arg="${n}" aria-pressed="${upAmt===n}">×${n}</button>`).join('')}</div></div>`;
 h+=last?'<p class="mute">Biggest barn reached.</p>':`<div class="urow barnrow"><button class="ubuy" data-act="barn" data-arg=""${S.poo<PRICE[S.tier+1]?' disabled':''}><span class="uart"><svg viewBox="0 0 48 44" aria-hidden="true"><path d="M3 18L12 6l12-4 12 4 9 12z" fill="#6e2a22"/><path d="M7 18h34v24H7z" fill="#c4433a"/><path d="M16 42V26h16v16M16 26l16 16M32 26L16 42" stroke="#fff" stroke-width="2" fill="none"/></svg></span><span class="utext"><span class="uname">${names[S.tier+1]}</span><span class="ucost">${POO_ICON}${fmtS(PRICE[S.tier+1])}</span></span><span class="ulv"><small>Room</small>${CAP[S.tier+1]}</span></button></div>`;
 h+=`<div class="stools"><button id="scoop" data-act="scoop">Scoop poo</button>${btn('best','Fill with rarest')}</div>`;
 if(S.free)h+=`<div class="stools">${btn('pull','Open '+S.free+' free pulls','start','go')}</div>`;
 h+=`<h4>In the barn</h4>${S.barn.length?S.barn.map(cowRow).join(''):'<p class="mute">No cows here yet. Pull some, then move them in.</p>'}`;
 if(pas.length)h+=`<h4>Pasture (${pas.length})</h4>${pas.map(cowRow).join('')}`;
 return h;
}
/* extra actions shown on the info card */
function manageHTML(id){
 if(tab!=='Barn')return'';
 const inB=S.barn.includes(id);
 return btn('move',inB?'Send to pasture':'Move into barn',id,'',!inB&&S.barn.length>=CAP[S.tier])+(inB?btn('guard',S.guard===id?'Stop guarding':'Make guard',id):'')+(Object.keys(S.cows).length<2?'':sellId===id?btn('sell2','Yes, sell for '+sellVal(id),id,'go')+btn('cancel','Cancel'):btn('sell','Sell: '+sellVal(id)+' money',id));
}

/* hover panel */
function tipDraw(){
 let t=$('#tip');if(!t){t=document.createElement('div');t.id='tip';t.setAttribute('role','tooltip');document.body.append(t)}
 const row=tipId&&tab==='Barn'&&!info&&paneOpen&&$(`#view [data-tip="${tipId}"]`);
 t.hidden=!row||!S.cows[tipId];if(t.hidden)return;
 const id=tipId,c=S.cows[id],k=BY[id],inB=S.barn.includes(id),now=rate1(id);
 const next=rateAt(k.r,c.lv+upAmt,c.star,c.st,c.mut||0),cost=upCostN(id,upAmt);
 t.style.setProperty('--c',RC[k.r]);
 t.innerHTML=`<div class="thead"><span class="uart">${art(k)}</span><div class="grow"><b>${k.name}</b><span class="r r${k.r}">${R[k.r]}</span></div><span class="ucost${S.poo<cost?' no':''}">${POO_ICON}${fmtS(cost)}</span></div>
 <p class="tdesc">“${DESC[id]||'No description yet.'}”</p>
 <ul><li>Level <b>${c.lv}</b> · ${c.star}★ · Stamina ${c.st}/3${c.mut?' · '+MUT[c.mut][0]:''}</li><li>${inB?'Makes':'Resting. In the barn it makes'} <b>${fmt(now)}</b> poo/s</li><li>Upgrade ×${upAmt}: <b class="gain">+${fmt(next-now)}</b> poo/s</li>${S.guard===id?'<li><b>On guard</b></li>':''}</ul>`;
 const a=row.getBoundingClientRect(),p=$('#view').getBoundingClientRect();
 const side=p.right+10+t.offsetWidth<=innerWidth;
 t.style.left=(side?p.right+10:Math.max(8,innerWidth-t.offsetWidth-8))+'px';
 const y=side?a.top:(a.bottom+t.offsetHeight+8<innerHeight?a.bottom+6:a.top-t.offsetHeight-6);
 t.style.top=Math.max(8,Math.min(y,innerHeight-t.offsetHeight-8))+'px';
}
function tipOver(e){if(e.pointerType==='touch')return;const r=e.target.closest?.('#view [data-tip]'),id=r?r.dataset.tip:null;if(id!==tipId){tipId=id;tipDraw()}}
document.addEventListener('pointerover',tipOver);
document.documentElement.addEventListener('pointerleave',()=>{tipId=null;tipDraw()});
document.addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible'))return;const r=e.target.closest('#view [data-tip]');tipId=r?r.dataset.tip:null;tipDraw()});
document.addEventListener('scroll',()=>{if(tipId){tipId=null;tipDraw()}},true);
document.addEventListener('click',()=>setTimeout(tipDraw));
