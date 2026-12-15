/* the compact barn side pane: one row per cow, tap to upgrade, hover for details */
let upAmt=1,tipId=null;
const upCostN=(id,n)=>{let t=0;for(let i=0;i<n;i++)t+=Math.ceil(COST[BY[id].r]*growth(id)**(S.cows[id].lv-1+i));return t};
const POO_ICON=ico('poo','pi');

function cowRow(id){
 const c=S.cows[id],k=BY[id],inB=S.barn.includes(id),cost=upCostN(id,upAmt);
 return `<div class="urow${inB?'':' rest'}" data-tip="${id}" style="--c:${RC[k.r]}"><button class="ubuy" data-act="upn" data-arg="${id}" aria-label="Upgrade ${k.name} by ${upAmt} for ${fmtS(cost)} poo"${S.poo<cost?' disabled':''}><span class="uart">${art(k)}</span><span class="utext"><span class="uname">${k.name}</span><span class="ucost">${POO_ICON}${fmtS(cost)}</span></span><span class="ulv"><small>Lv</small>${c.lv}</span></button><span class="umore" role="button" ${tap(id)} title="Info and options">⋯</span></div>`;
}
/* the barn on top: level first, then one big button for the next one */
const barnPct=()=>S.tier>=49?100:Math.min(100,S.poo/PRICE[S.tier+1]*100);
function barnBar(){const i=$('#bbar');if(i)i.style.width=barnPct().toFixed(1)+'%'}
function barnHTML(){
 const t=S.tier,n=t+1,cos=k=>barnType(k)>=12?' cosmic':'',full=S.barn.length>=CAP[t];
 const h=`<div class="bhero${cos(t)}"><span class="bart">${barnSVG(t)}</span><div class="binfo"><div class="blv"><small>Level</small><b>${n}</b></div><span class="bname">${names[t]}</span><span class="bspace${full?' full':''}">${S.barn.length}/${CAP[t]} cows${full?' · full':''}</span></div></div>`;
 if(t>=49)return h+'<div class="bmax">Max level. There is no bigger barn.</div>';
 const look=barnType(n)!==barnType(t),opens=Object.keys(UNLOCK).filter(k=>!isOpen(k)&&UNLOCK[k]===n+1);
 return h+`<button class="bup" data-act="barn" data-arg="" aria-label="Upgrade the barn to level ${n+1}, ${names[n]}, for ${fmtS(PRICE[n])} poo"${S.poo<PRICE[n]?' disabled':''}><span class="btop"><span class="bnext${cos(n)}">${barnSVG(n)}</span><span class="bwhat"><small>Upgrade to level ${n+1}</small><b>${names[n]}</b><span>Room ${CAP[t]} → ${CAP[n]} cows</span>${opens.length?`<span class="bnew">★ Unlocks ${opens.join(' and ')}</span>`:look?'<span class="bnew">★ All-new barn</span>':''}</span></span><span class="bprice">${POO_ICON}${fmtS(PRICE[n])}</span><span class="bbar"><i id="bbar" style="width:${barnPct().toFixed(1)}%"></i></span></button>`;
}
function shopHTML(owned){
 const pas=owned.filter(id=>!S.barn.includes(id));
 let h=barnHTML()+`<div class="stools">${btn('best','Fill with rarest')}</div>`;
 if(S.free)h+=`<div class="stools">${btn('pull','Open '+S.free+' free pull'+(S.free===1?'':'s'),'start','go')}</div>`;
 h+=`<div class="shead"><div class="amts"><span>Cow upgrades</span>${[1,10,100].map(n=>`<button data-act="amt" data-arg="${n}" aria-pressed="${upAmt===n}">×${n}</button>`).join('')}</div></div>`;
 h+=`<h4>In the barn</h4>${S.barn.length?S.barn.map(cowRow).join(''):emptyHTML('No cows here yet. Pull some, then move them in.','<button data-tab="Pulls" class="go">Go to Pulls</button>')}`;
 if(pas.length)h+=`<h4>Pasture (${pas.length})</h4>${pas.map(cowRow).join('')}`;
 return h;
}
/* extra actions shown on the info card */
function manageHTML(id){
 if(tab!=='Barn')return'';
 const inB=S.barn.includes(id);
 return btn('move',inB?'Send to pasture':'Move into barn',id,'',!inB&&S.barn.length>=CAP[S.tier])+(inB?btn('guard',S.guard===id?'Stop guarding':'Make guard',id):'')+(Object.keys(S.cows).length<2?'':sellId===id?btn('sell2','Yes, sell for '+sellVal(id),id,'go')+btn('cancel','Cancel'):btn('sell','Sell: '+sellVal(id)+' berries',id));
}

/* hover panel */
function tipDraw(){
 let t=$('#tip');if(!t){t=document.createElement('div');t.id='tip';t.setAttribute('role','tooltip');document.body.append(t)}
 const row=tipId&&tab==='Barn'&&!info&&paneOpen&&$(`#view [data-tip="${tipId}"]`);
 t.hidden=!row||!S.cows[tipId];if(t.hidden)return;
 const id=tipId,c=S.cows[id],k=BY[id],inB=S.barn.includes(id),now=rate1(id);
 const next=rateAt(k.r,c.lv+upAmt,c.star,c.st),cost=upCostN(id,upAmt);
 t.style.setProperty('--c',RC[k.r]);
 t.innerHTML=`<div class="thead"><span class="uart">${art(k)}</span><div class="grow"><b>${k.name}</b><span class="r r${k.r}">${R[k.r]}</span></div><span class="ucost${S.poo<cost?' no':''}">${POO_ICON}${fmtS(cost)}</span></div>
 <p class="tdesc">“${DESC[id]||'No description yet.'}”</p>
 <ul><li>Level <b>${c.lv}</b> · ${c.star}★ · Stamina ${c.st}/3${(c.fx||[]).length?' · '+fxNames(c.fx):''}</li><li>${inB?'Makes':'Resting. In the barn it makes'} <b>${fmt(now)}</b> poo/s</li><li>Upgrade ×${upAmt}: <b class="gain">+${fmt(next-now)}</b> poo/s</li>${S.guard===id?'<li><b>On guard</b></li>':''}</ul>`;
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
