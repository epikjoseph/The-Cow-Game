/* kit.js: Cow Arcade shared parts (UI rehaul, Phase 1).
   1. icon sprite   ico('poo') -> <svg class="ico"><use href="#i-poo"/></svg>
   2. empty / locked state builders
   3. cow card head (rarity ribbon, info mark, sparkles, art spotlight) and stat block
   4. range sliders: keeps the --p fill variable in step with the value
   Loaded before ui.js. No game logic in here. */

const ICONS={
 /* currencies keep their fixed colours */
 chest:['0 0 24 24','<path d="M3 11a9 6 0 0 1 18 0z" fill="#d98a2b" stroke="#3a2208" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="11" width="18" height="9" rx="1.5" fill="#b8741a" stroke="#3a2208" stroke-width="1.6"/><path d="M8 5.6V20M16 5.6V20" stroke="#3a2208" stroke-width="1.2" opacity=".5"/><rect x="10" y="9.5" width="4" height="5" rx="1" fill="#ffd24a" stroke="#3a2208" stroke-width="1.3"/>'],
 poo:['0 0 16 16','<path d="M3 14q-3-1-1-4 0-3 3-3 0-3 3-3-1-2 1-3 4 2 3 6 3 0 2 3 3 3 0 4z" fill="#b87a3a" stroke="#4d2f12" stroke-width=".9" stroke-linejoin="round"/><path d="M5 9.5q2-1 4 0M6 12q2-1 4 0" fill="none" stroke="#e6b27a" stroke-width=".9" stroke-linecap="round"/>'],
 berry:['0 0 24 24','<g stroke="#6b0f2c" stroke-width="1.5"><circle cx="9" cy="14" r="5" fill="#ff5f8f"/><circle cx="15" cy="14" r="5" fill="#ff7aa6"/><circle cx="12" cy="18.5" r="5" fill="#ff5f8f"/></g><path d="M12 11c0-3 1.5-5 4-6-.5 3-1.8 5-4 6z" fill="#5fd36a" stroke="#1f6b2a" stroke-width="1.3"/>'],
 bell:['0 0 24 24','<path d="M12 3c-3.5 0-6 3-6 7v5l-2 3h16l-2-3v-5c0-4-2.5-7-6-7z" fill="#ffc933" stroke="#8a5200" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="20.5" r="2" fill="#8a5200"/><path d="M9 8c.8-1.4 2-2 3-2" stroke="#fff6b8" stroke-width="1.6" fill="none" stroke-linecap="round"/>'],
 belt:['0 0 24 24','<rect x="2" y="14" width="20" height="7" rx="3.5" fill="#4ac0ff" stroke="#10325a" stroke-width="1.8"/><g fill="#eaf8ff" stroke="#10325a" stroke-width="1.1"><circle cx="6" cy="17.5" r="1.6"/><circle cx="12" cy="17.5" r="1.6"/><circle cx="18" cy="17.5" r="1.6"/></g><rect x="6.5" y="4" width="11" height="9" rx="1.5" fill="#ffd24a" stroke="#8a5200" stroke-width="1.7"/><path d="M12 4v9" stroke="#8a5200" stroke-width="1.4"/>'],
 pie:['0 0 24 24','<circle cx="12" cy="13" r="9.5" fill="#ffc933" stroke="#8a5200" stroke-width="1.8"/><circle cx="12" cy="13" r="5.5" fill="#ffe680" stroke="#c98606" stroke-width="1.2"/><path d="M8 7.5c1.2-1.2 2.6-1.8 4-1.8" stroke="#fff6b8" stroke-width="1.5" fill="none" stroke-linecap="round"/>'],
 /* chunky game glyphs: fixed colour, dark outline */
 bolt:['0 0 24 24','<path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z" fill="#ffd24a" stroke="#7a4a00" stroke-width="1.8" stroke-linejoin="round"/><path d="M12.6 5.4 8.6 11" stroke="#fff6b8" stroke-width="1.4" stroke-linecap="round" fill="none"/>'],
 heart:['0 0 24 24','<path d="M12 21S3 15.5 3 9a4.8 4.8 0 0 1 9-2.3A4.8 4.8 0 0 1 21 9c0 6.5-9 12-9 12z" fill="#ff5f7a" stroke="#6b0f2c" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 8.6c.4-1.4 1.4-2.1 2.6-2.1" stroke="#ffd0d8" stroke-width="1.4" fill="none" stroke-linecap="round"/>'],
 shield:['0 0 24 24','<path d="M12 2.5 4.5 5.5v6c0 5 3.3 8.4 7.5 10 4.2-1.6 7.5-5 7.5-10v-6z" fill="#4aa8ff" stroke="#10325a" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5.5v13c-3-1.4-5-4-5-7.2v-4.2z" fill="#9fd3ff" opacity=".55"/>'],
 sword:['0 0 24 24','<path d="M20.5 3.5 10 14l-1.5-1.5L19 2zM9.2 13.3 6 16.5l1.5 1.5 3.2-3.2zM5.4 15.4l-2 2.2 3 3 2.2-2z" fill="#dfe8f2" stroke="#2a3340" stroke-width="1.6" stroke-linejoin="round"/>'],
 star:['0 0 24 24','<path d="m12 2.8 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4L12 17.5l-5.7 3 1.1-6.4L2.8 9.6l6.4-.9z" fill="#ffd24a" stroke="#8a5200" stroke-width="1.7" stroke-linejoin="round"/>'],
 /* UI glyphs: take the text colour */
 clock:['0 0 24 24','<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 6.5V12l3.5 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'],
 lock:['0 0 24 24','<rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="16" r="1.7" fill="#0b1620"/>'],
 check:['0 0 24 24','<path d="m5 12.8 4.4 4.4L19 7.4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'],
 info:['0 0 24 24','<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 11v6" stroke="#0b1620" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="7.2" r="1.7" fill="#0b1620"/>'],
 sound:['0 0 24 24','<path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
 display:['0 0 24 24','<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
 save:['0 0 24 24','<path d="M4 4h12l4 4v12H4z" fill="currentColor"/><rect x="7" y="4" width="8" height="5" fill="#0b1620" opacity=".55"/><rect x="7" y="13" width="10" height="7" rx="1" fill="#0b1620" opacity=".55"/>'],
 warn:['0 0 24 24','<path d="M12 3 22 20H2z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5" stroke="#0b1620" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.5" fill="#0b1620"/>'],
 copy:['0 0 24 24','<rect x="8" y="8" width="12" height="12" rx="2.5" fill="currentColor"/><path d="M16 5.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9.5A1.5 1.5 0 0 0 5 16h.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
 /* sleeping cow, for empty states */
 cowz:['0 0 72 52','<ellipse cx="36" cy="46" rx="27" ry="3.6" fill="currentColor" opacity=".18"/><path d="M11 40c-3-9 2-18 14-19h21c10 0 17 7 15 17-1 4-4 5-8 5H19c-4 0-7-1-8-3z" fill="#fff" stroke="#16212b" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="29" cy="30" rx="7" ry="4.6" fill="#2a3340"/><ellipse cx="48" cy="35" rx="5" ry="3.6" fill="#2a3340"/><path d="M17 26 11 20l7-1z" fill="#f4e3c1" stroke="#16212b" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="15" cy="33" rx="10" ry="8.5" fill="#fff" stroke="#16212b" stroke-width="2.5"/><ellipse cx="11" cy="37.5" rx="6.2" ry="4.2" fill="#ff9fb2" stroke="#16212b" stroke-width="2"/><circle cx="9" cy="37.5" r="1" fill="#16212b"/><circle cx="13" cy="37.5" r="1" fill="#16212b"/><path d="M13 30q2.4 2.2 4.8 0" fill="none" stroke="#16212b" stroke-width="2" stroke-linecap="round"/><path d="M50 10h8l-8 9h8M62 3h5.4l-5.4 6h5.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>']
};
(function(){
 const s='<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>'
  +Object.entries(ICONS).map(([k,[vb,body]])=>`<symbol id="i-${k}" viewBox="${vb}">${body}</symbol>`).join('')+'</defs></svg>';
 document.body.insertAdjacentHTML('afterbegin',s);
})();
const ico=(name,cls='')=>`<svg class="ico${cls?' '+cls:''}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;

/* ---- empty and locked states ---- */
/* one line, an optional button: a sleeping cow in a well */
const emptyHTML=(msg,action='',cls='')=>`<div class="empty${cls?' '+cls:''}">${ico('cowz','cz')}<p>${msg}</p>${action}</div>`;
/* a lock badge that says what unlocks it, in words */
const lockHTML=(req,cls='')=>`<span class="lockreq${cls?' '+cls:''}">${ico('lock')}<span><b>Locked.</b> ${req}</span></span>`;

/* ---- cow card pieces (used by the Barn, Raids and Dungeon squad picker) ---- */
const SPARKS=[0,0,0,1,2,3];                       /* corner sparkles by rarity: Epic 1, Legendary 2, Mythic 3 */
const cowHead=(k,extra='')=>`<span class="c-rib">${R[k.r]}</span><span class="c-inf" aria-hidden="true">${ico('info')}</span>${[...Array(SPARKS[k.r])].map((_,i)=>`<i class="c-sp s${i+1}"></i>`).join('')}<div class="c-art">${art(k)}${extra}</div>`;
const fxSmoke=c=>{const f=(c.fx||[]);return f.length?`<span class="c-smoke" aria-hidden="true">${[0,1,2,3].map(i=>`<i style="--fx:${FX[f[i%f.length]].c};--i:${i}"></i>`).join('')}</span>`:''};
const cowFx=(c,id)=>{const f=(c.fx||[]).map(k=>`<b class="c-chip" style="--fx:${FX[k].c}">${FX[k].name}</b>`).join('')+(S.guard===id?`<b class="c-chip guard">${ico('shield')}On guard</b>`:'');return f?`<div class="c-fx">${f}</div>`:''};
function cowStats(id,c,inB){
 const lv=c.lv,goal=(Math.floor(lv/25)+1)*25;
 return `<div class="c-st"><span class="c-lv" title="Level ${lv}. Production doubles at Lv ${goal}">LV <b>${lv}</b></span><span class="c-stars" role="img" aria-label="${c.star} stars">${ico('star')}<b>${c.star}</b></span><span class="c-bolts" role="img" aria-label="Stamina ${c.st} of 3">${[1,2,3].map(i=>`<i class="${i<=c.st?'on':'off'}">${ico('bolt')}</i>`).join('')}</span></div>`
  +`<div class="c-bar" aria-hidden="true"><i style="width:${(lv%25)*4}%"></i></div>`
  +`<div class="c-rate">${inB?`${ico('poo')}<b>${fmt(rate1(id))}</b> poo/s`:`${ico('cowz')}Resting in pasture`}</div>`;
}

/* ---- range sliders: fill the track up to the thumb ---- */
function rangeFill(r){const lo=+r.min||0,hi=+r.max||100;r.style.setProperty('--p',((r.value-lo)/((hi-lo)||1)*100)+'%')}
function rangeInit(root=document){root.querySelectorAll('input[type=range]').forEach(r=>{if(!r.closest('#radio'))rangeFill(r)})}
document.addEventListener('input',e=>{const r=e.target;if(r.matches&&r.matches('input[type=range]')&&!r.closest('#radio'))rangeFill(r)});

/* ---- slot-style counter: each digit sits in its own cell and rolls in when it changes (casino balance) ---- */
const slotCells=str=>[...str].map(ch=>`<i${/\d/.test(ch)?'':' class="sep"'}>${ch}</i>`).join('');
const slotLast={};
/* a popup redraw starts at the last value this counter showed, then rolls to the new one */
function slotHTML(str,id){
 const prev=slotLast[id];slotLast[id]=str;let shown=str;
 if(prev!==undefined&&prev!==str){shown=prev;requestAnimationFrame(()=>requestAnimationFrame(()=>slotSet(document.getElementById(id),str)))}
 return `<b class="slot" id="${id}" role="img" aria-label="${str}" data-v="${shown}">${slotCells(shown)}</b>`;
}
function slotSet(el,str){
 if(!el||el.dataset.v===str)return;
 el.dataset.v=str;el.setAttribute('aria-label',str);if(el.id)slotLast[el.id]=str;
 const cs=[...str],roll=c=>{c.classList.remove('roll');void c.offsetWidth;c.classList.add('roll')};
 if(cs.length!==el.children.length){el.innerHTML=slotCells(str);[...el.children].forEach(roll);return}
 cs.forEach((ch,i)=>{const c=el.children[i];if(c.textContent!==ch){c.textContent=ch;roll(c)}});
}
/* ---- win burst: confetti that flies out of an anchor inside a popup (reuses the reel's colours) ---- */
function winBurst(host,anchor,n=28,pal){
 if(!host||document.body.classList.contains('fxoff')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const hr=host.getBoundingClientRect(),ar=(anchor||host).getBoundingClientRect();
 const x=ar.left-hr.left+ar.width/2+host.scrollLeft,y=ar.top-hr.top+ar.height/2+host.scrollTop;
 pal=pal||['#ffe680','#ffc933','#fff','#ff5fa2','#4ac0ff','#7be08a'];
 for(let i=0;i<n;i++){
  const e=document.createElement('i'),a=Math.random()*6.283,d=70+Math.random()*(110+n*2);
  e.className='wb';e.style.cssText=`left:${x}px;top:${y}px;background:${pal[i%pal.length]};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-30}px;--rot:${Math.round(Math.random()*540-270)}deg;animation-delay:${(Math.random()*.12).toFixed(2)}s`;
  e.addEventListener('animationend',()=>e.remove());host.appendChild(e);
 }
}
