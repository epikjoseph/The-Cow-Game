/* the living barn screen: scenery, day and night, walking cows, tappable poo */
const PHASE=6e5;            /* 10 minutes of sun, then 10 minutes of moon */
const POO_WAIT=15000;       /* how long before the same cow can poo again */
const POO_BARN=10,POO_PASTURE=2; /* a poo is worth this many seconds of that cow's production */
const POO_FLOOR=2,POO_MIN=10;  /* no poo is worth less than this many seconds of the whole farm, or this much poo */
const JACKPOT_CHANCE=.05,JACKPOT_SECONDS=60; /* golden poo: this many seconds of the whole farm */
const MAX_WALKERS=40,MAX_POOS=30;
function pooValue(id,gold){
 const normal=Math.max(POO_MIN,rate()*POO_FLOOR,rate1(id)*(S.barn.includes(id)?POO_BARN:POO_PASTURE));
 return gold?Math.max(normal,rate()*JACKPOT_SECONDS):normal;
}
const walkers=new Map(),pooReady={};
let paneOpen=innerWidth>700,farmShift=0; /* farmShift (ms) lets you preview another time of day from the console */

const rnd=(a,b)=>a+Math.random()*(b-a);
function pixels(rows,cols){let h='';rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(cols[ch])h+=`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${cols[ch]}"/>`}));return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${h}</svg>`}
const SUN=['......o......','.o....o....o.','..o.......o..','....ooooo....','...oyyyyyo...','...oywwyyo...','oo.oywyyyo.oo','...oyyyyyo...','...oyyyyyo...','....ooooo....','..o.......o..','.o....o....o.','......o......'];
const MOON=['....mmmmm....','..mmllllmm...','.mllllll.....','.mlcllm......','mllllm.......','mlllcm.......','mllllm.......','mllllmm......','.mlclllm...m.','.mllllllmmmm.','..mmlllllmm..','....mmmmm....'];

function farmBuild(){
 const f=document.createElement('div');f.id='farm';f.hidden=true;
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const at=(x,y,extra='')=>`style="left:${x}%;top:${y}%;${extra}"`;
 const tree=(cls,x,b,s,d)=>`<div class="tree ${cls}" style="left:${x}%;bottom:${b}%;--s:${s};animation-delay:-${d}s"><svg viewBox="0 0 80 110"><rect x="34" y="66" width="12" height="42" rx="3" fill="#7a4b2a"/><g class="leaf"><circle cx="40" cy="38" r="30" fill="#3f9b4a"/><circle cx="22" cy="54" r="20" fill="#358a41"/><circle cx="58" cy="54" r="21" fill="#4bad52"/><circle cx="30" cy="34" r="4" fill="#e5484d"/><circle cx="54" cy="44" r="4" fill="#e5484d"/><circle cx="45" cy="62" r="4" fill="#e5484d"/></g></svg></div>`;
 f.innerHTML=`<div class="sky"></div>
 <div class="stars">${many(70,()=>`<i ${at(rnd(0,100),rnd(0,52),`animation-delay:-${rnd(0,3)}s`)}></i>`)}</div>
 <div id="orb"></div>
 ${many(5,i=>`<div class="puff" style="top:${14+i*7}%;--s:${rnd(.6,1.3)};animation-duration:${rnd(70,140)}s;animation-delay:-${rnd(0,140)}s"></div>`)}
 <button type="button" class="balloon" data-act="balloon" aria-label="Hot air balloon"><svg viewBox="0 0 60 90"><path d="M30 2C8 2 2 22 6 34c4 14 18 22 20 30h8c2-8 16-16 20-30C58 22 52 2 30 2z" fill="#ff6b6b"/><path d="M30 2c-12 8-14 42-4 62h8c10-20 8-54-4-62z" fill="#ffd93d"/><path d="M26 64l1 14M34 64l-1 14" stroke="#5a3b22"/><rect x="23" y="76" width="14" height="11" rx="2" fill="#a9713f"/></svg></button>
 ${many(3,i=>`<div class="bird" style="top:${20+i*4}%;animation-delay:-${i*1.3+4}s"><svg viewBox="0 0 24 10"><path d="M1 8Q7 0 12 7Q17 0 23 8" fill="none" stroke="#26324a" stroke-width="2" stroke-linecap="round"/></svg></div>`)}
 <div class="land">
  <div class="hill h1"></div><div class="hill h2"></div><div class="hill h3"></div><div class="ground"></div>
  <div class="mill"><svg viewBox="0 0 100 160"><path d="M38 60h24l12 98H26z" fill="#e9dcc3" stroke="#8a7355" stroke-width="2"/><rect x="43" y="130" width="14" height="28" fill="#7a4b2a"/><g class="blades">${[0,90,180,270].map(a=>`<path d="M50 56L45 6h16l-8 50z" fill="#fff" stroke="#8a7355" stroke-width="2" transform="rotate(${a} 50 56)"/>`).join('')}<circle cx="50" cy="56" r="6" fill="#a8362a"/></g></svg></div>
 </div>
 <div class="house" id="barnArt"></div>
 <div class="land front">
  ${tree('',3,34,1,0)+tree('',22,41,.65,1.7)+tree('',90,36,1.15,.8)+tree('far',68,45,.5,2.4)}
  <div class="fence"></div>
  <div class="pond"><i></i><i></i><svg class="duck" viewBox="0 0 40 28"><ellipse cx="18" cy="19" rx="15" ry="8" fill="#ffe066"/><circle cx="29" cy="9" r="7" fill="#ffe066"/><path d="M35 9l5 2-5 3z" fill="#ff9124"/><circle cx="31" cy="7" r="1.4" fill="#222"/></svg></div>
  ${many(60,i=>`<b class="flower" ${at(rnd(0,99),rnd(63,97),`--c:${['#ff6fae','#ffd93d','#fff','#b98cff','#ff8a4c'][i%5]};animation-delay:-${rnd(0,3)}s`)}></b>`)}
 </div>
 <div id="herd"></div>
 <div class="shade"></div>
 ${many(6,i=>`<div class="fly" ${at(rnd(5,95),rnd(55,85),`--c:${['#ff8a4c','#6fc3ff','#ff6fae'][i%3]};animation-delay:-${rnd(0,14)}s`)}><i></i><i></i></div>`)}
 ${many(22,()=>`<u class="glow" ${at(rnd(0,100),rnd(45,90),`animation-delay:-${rnd(0,6)}s`)}></u>`)}
 <div id="drops"></div>`;
 document.body.prepend(f);
 const t=document.createElement('button');t.id='paneBtn';t.type='button';t.onclick=()=>{paneOpen=!paneOpen;farmSync()};document.body.append(t);
}

function mix(a,b,t){const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=p(a),y=p(b);return `rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*t))})`}
function skyTick(){
 const f=$('#farm');if(!f||f.hidden)return;
 const t=(Date.now()+farmShift)%(PHASE*2),night=t>=PHASE,p=(t%PHASE)/PHASE;
 const orb=$('#orb');
 if(orb.dataset.k!==String(night)){orb.dataset.k=night;orb.className=night?'moon':'sun';orb.innerHTML=night?pixels(MOON,{m:'#aab6e8',l:'#f1f4ff',c:'#c9d2f5'}):pixels(SUN,{o:'#ff9f1c',y:'#ffd93d',w:'#fff6b0'})}
 const left=paneOpen&&innerWidth>700?340:0,w=innerWidth-left-80;
 orb.style.left=left+10+w*p+'px';orb.style.top=52-Math.sin(Math.PI*p)*26+'%';
 /* edge is 1 right at sunrise or sunset and fades to 0 over the next 15% of the phase */
 const edge=Math.max(0,1-Math.min(p,1-p)/.15);
 f.style.setProperty('--top',mix(night?'#0b1033':'#3d9be9','#5b4b9a',edge));
 f.style.setProperty('--low',mix(night?'#27356b':'#bfeaff','#ff9a6b',edge));
 const dark=night?1-edge*.5:edge*.5;
 f.style.setProperty('--dark',dark.toFixed(3));
}

function field(){const l=paneOpen&&innerWidth>700?350:10;return{l,r:Math.max(l+10,innerWidth-135),t:innerHeight*.6,b:innerHeight-130}}
function place(w,x,y,secs){
 const el=w.el,depth=Math.max(0,Math.min(1,(y-innerHeight*.62)/(innerHeight*.35)));
 el.style.transitionDuration=secs+'s';el.style.translate=`${x}px ${y}px`;el.style.zIndex=Math.round(y);
 el.style.setProperty('--s',(.75+depth*.4).toFixed(2));w.x=x;
}
function wander(w){
 if(!w.el.isConnected)return;
 if(tab!=='Barn'){w.timer=setTimeout(()=>wander(w),1000);return} /* farm is display:none off the Barn tab, so its cows can't be measured */
 const a=field(),now=w.el.getBoundingClientRect(),x=Math.max(a.l,Math.min(a.r,now.left+rnd(-220,220))),y=rnd(a.t,Math.max(a.t,a.b));
 const secs=Math.max(2,Math.hypot(x-now.left,y-now.top)/35);
 w.el.classList.toggle('flip',x<now.left);w.el.classList.add('walking');place(w,x,y,secs);
 w.timer=setTimeout(()=>{w.el.classList.remove('walking');w.timer=setTimeout(()=>wander(w),rnd(1000,5000))},secs*1000);
}
function addWalker(id){
 const el=document.createElement('button');el.type='button';el.className='walker';
 el.setAttribute('aria-label',BY[id].name+', tap to make poo');
 el.innerHTML=`<span class="body">${art(BY[id])}</span><span class="tag">${BY[id].name}</span>`;
 el.onclick=()=>{moo();makePoo(id)};$('#herd').append(el);
 const w={el},a=field();walkers.set(id,w);place(w,rnd(a.l,a.r),rnd(a.t,Math.max(a.t,a.b)),0);
 w.timer=setTimeout(()=>wander(w),rnd(200,3000));
}
function floatText(x,y,text){const s=document.createElement('span');s.className='float';s.textContent=text;s.style.left=x+'px';s.style.top=y+'px';$('#drops').append(s);setTimeout(()=>s.remove(),1300)}
function makePoo(id){
 const w=walkers.get(id);if(!w||!S.cows[id])return;
 const box=w.el.getBoundingClientRect(),now=Date.now(),wait=(pooReady[id]||0)-now;
 if(wait>0){floatText(box.left+20,box.top,Math.ceil(wait/1000)+'s');return}
 if($('#drops').querySelectorAll('.poo').length>=MAX_POOS){floatText(box.left,box.top,'Collect some poo!');return}
 pooReady[id]=now+POO_WAIT;plop();
 w.el.classList.remove('squat');void w.el.offsetWidth;w.el.classList.add('squat');
 const p=document.createElement('button');p.type='button';const gold=Math.random()<JACKPOT_CHANCE;p.className=gold?'poo gold':'poo';p.setAttribute('aria-label','Collect poo from '+BY[id].name);
 p.innerHTML='<svg viewBox="0 0 40 36" aria-hidden="true"><g fill="#8a5a2b" stroke="#4d2f12" stroke-width="2"><ellipse cx="20" cy="28" rx="17" ry="7"/><ellipse cx="20" cy="20" rx="12" ry="6"/><path d="M13 15q0-6 8-6-2-4 1-7 8 6 5 13-7 4-14 0z"/></g><circle cx="15" cy="20" r="2" fill="#c08a52"/></svg>';
 p.style.left=Math.max(4,Math.min(innerWidth-48,box.left+(w.el.classList.contains('flip')?box.width-20:-14)))+'px';
 p.style.top=Math.min(innerHeight-50,box.bottom-34)+'px';
 p.onclick=()=>{if(!S.cows[id]){p.remove();return}plop();tick();const n=pooValue(id,gold);earn(n);floatText(parseFloat(p.style.left),parseFloat(p.style.top),(gold?'GOLDEN! +':'+')+fmt(n)+' poo');p.remove();save();refresh()};
 $('#drops').append(p);
}

/* called after every render: show the farm on the Barn tab and match the herd to the cows you own */
let farmWas=false;
/* draw the barn for the current level; it pops when you upgrade */
function houseSync(){
 const h=$('#barnArt');if(!h||h.dataset.t===String(S.tier))return;
 const up=h.dataset.t!==undefined&&S.tier>+h.dataset.t,t=barnType(S.tier);
 h.dataset.t=S.tier;h.innerHTML=barnSVG(S.tier);
 h.style.setProperty('--bs',barnScale(S.tier));h.style.setProperty('--dim',t>=14?.04:t>=12?.15:.5);   /* the cosmic barns glow at night */
 h.classList.remove('grew');if(up){void h.offsetWidth;h.classList.add('grew')}
}
function farmSync(){
 if(!$('#farm'))farmBuild();
 const on=tab==='Barn';
 $('#farm').hidden=!on;$('#paneBtn').hidden=!on;
 document.body.classList.toggle('farming',on);document.body.classList.toggle('paneshut',!paneOpen);
 $('#paneBtn').textContent=paneOpen?'Hide cows':'Show cows';
 if(!on){farmWas=false;return}
 houseSync();
 document.documentElement.style.setProperty('--hdr',$('header.bar').getBoundingClientRect().bottom+'px');
 const ids=[...S.barn,...best().filter(id=>!S.barn.includes(id))].slice(0,MAX_WALKERS);
 for(const [id,w] of walkers)if(!ids.includes(id)){clearTimeout(w.timer);w.el.remove();walkers.delete(id)}
 if(!farmWas){const a=field();for(const w of walkers.values()){clearTimeout(w.timer);w.el.classList.remove('walking');place(w,rnd(a.l,a.r),rnd(a.t,Math.max(a.t,a.b)),0);w.timer=setTimeout(()=>wander(w),rnd(500,3000))}}
 farmWas=true;
 ids.forEach(id=>{if(!walkers.has(id))addWalker(id);const w=walkers.get(id);{const fx=S.cows[id].fx||[];w.el.dataset.fx=fx.join(',');w.el.style.setProperty('--f1',fx[0]?FX[fx[0]].c:'transparent');w.el.style.setProperty('--f2',fx[1]?FX[fx[1]].c:fx[0]?FX[fx[0]].c:'transparent')}w.el.classList.toggle('resting',!S.barn.includes(id))});
 skyTick();
}
setInterval(skyTick,1000);
addEventListener('resize',()=>{if(tab!=='Barn')return;farmSync();const a=field();for(const w of walkers.values()){clearTimeout(w.timer);w.el.classList.remove('walking');place(w,rnd(a.l,a.r),rnd(a.t,Math.max(a.t,a.b)),0);w.timer=setTimeout(()=>wander(w),500)}});
