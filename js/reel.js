/* pull animation: a horizontal slot reel, bigger and flashier for epic pulls */
const RC=['#c9c9bd','#7ed957','#4aa8ff','#b25cff','#ffc933','#ff5fa2'];
function ping(f,g,d,type,when){if(!sndOn||!AC)return;try{const t=AC.currentTime+(when||0),o=AC.createOscillator(),v=AC.createGain();o.type=type||'sine';o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g*sfxVol,t+.005);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v).connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function chime(r,epic){const sc=[523,587,659,784,880,1047,1175,1319],n=Math.min(8,Math.round(2+r*(epic?1.3:1)));for(let i=0;i<n;i++)ping(sc[i],.07,.7,i%2?'triangle':'sine',i*.09)}
let reelClose=null,reelSkip=null;
function playReel(kind,pulls){
 if(!pulls.length||pullBusy)return;
 const epic=kind==='epic'||kind==='epic10',rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const best=pulls.reduce((a,b)=>b.c.r>a.c.r?b:a),win=best.c;
 pullBusy=true;musVolume();const psnd=rm?null:sfx(epic?'pullEpic':'pull');
 const vw=innerWidth,W=Math.round(Math.min(168,Math.max(112,vw*.34))),N=epic?84:58,WI=N-6;
 const items=[];for(let i=0;i<N;i++)items.push(i===WI?win:(epic&&Math.random()<.6?roll(EPIC):roll(ODDS)));
 const col=RC[win.r],o=document.createElement('div');o.id='reel';o.className=epic?'epic':'';o.setAttribute('role','dialog');o.setAttribute('aria-label','Pull animation');
 o.style.setProperty('--vc',col);
 if(epic){o.style.setProperty('--vb',(18+win.r*2)+'vmin');o.style.setProperty('--vs',(8+win.r*1.5)+'vmin')}else{o.style.setProperty('--vb',(12+win.r*2)+'vmin');o.style.setProperty('--vs',(3+win.r*1.5)+'vmin')}
 o.classList.add('v'+win.r);if(epic||win.r>=4)o.classList.add('rfl');
 o.innerHTML=`<div class="rbg"></div><div class="rays"></div><div class="rtitle">${epic?'EPIC PULL!':'Pulling…'}</div><div class="rwin"><div class="rstrip" style="width:${N*W}px">${items.map(k=>`<div class="ri" style="width:${W}px;--c:${RC[k.r]}"><div class="rin">${art(k)}<b>${k.name}</b><span class="r r${k.r}">${R[k.r]}</span></div></div>`).join('')}</div></div><div class="rmark"></div><div class="vig"></div><div class="flash"></div><div class="rout"></div><button class="rskip">Skip</button>`;
 if(!rm){
  for(let i=0;i<(epic?46:20);i++){const s=document.createElement('span');s.className='st';s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;animation-delay:${Math.random()*1.4}s;transform:scale(${.5+Math.random()})${epic&&Math.random()<.4?';background:#ffe066':''}`;o.insertBefore(s,o.querySelector('.rtitle'))}
  for(let i=0;i<(epic?28:14);i++){const s=document.createElement('span');s.className='ln';s.style.cssText=`top:${Math.random()*100}%;width:${80+Math.random()*220}px;animation-duration:${(epic?.35:.6)+Math.random()*.6}s;animation-delay:${-Math.random()}s`;o.insertBefore(s,o.querySelector('.rtitle'))}
 }
 document.body.appendChild(o);
 const strip=o.querySelector('.rstrip'),els=[...strip.children],x0=vw/2-W/2,xf=vw/2-(WI*W+W/2+(Math.random()-.5)*W*.6),D=rm?1400:epic?9000:5600;
 const anim=strip.animate([{transform:`translateX(${x0}px)`},{transform:`translateX(${xf}px)`}],{duration:D,delay:rm?0:450,easing:'cubic-bezier(.1,.68,.08,1)',fill:'both'});
 let done=false,last=-1,lastT=0,tmo=[];
 const loop=()=>{if(done)return;const m=new DOMMatrix(getComputedStyle(strip).transform),idx=Math.floor((vw/2-m.m41)/W);
  if(idx!==last&&idx>=0&&idx<N){if(els[last])els[last].classList.remove('on');last=idx;els[idx].classList.add('on');const n=performance.now();if(n-lastT>45){lastT=n;ping(epic?900:700,.045,.04,'triangle')}}
  requestAnimationFrame(loop)};
 const close=()=>{done=true;sfxStop(psnd,120);tmo.forEach(clearTimeout);o.remove();pullBusy=false;musVolume();reelClose=reelSkip=null;document.removeEventListener('keydown',key)};
 const finish=()=>{
  if(done)return;done=true;sfxStop(psnd,120);sfx(win.r>=3?'juicy':'lessJuicy');o.querySelector('.rskip').hidden=true;
  els.forEach(e=>e.classList.remove('on'));els[WI].classList.add('win');
  o.classList.add('reveal');if(epic&&!rm)o.classList.add('shake');
  const t=o.querySelector('.rtitle');t.textContent=R[win.r].toUpperCase()+'!';t.style.color=col;
  chime(win.r,epic);
  if(!rm){const pal=[col,'#fff','#ffe14a','#ff5fa2','#4ac0ff','#7ed957'],n=(epic?50:20)+win.r*10;
   for(let i=0;i<n;i++){const p=document.createElement('span'),a=Math.random()*6.283,d=(epic?260:170)+Math.random()*(epic?520:300);p.className='pt';p.style.cssText=`background:${win.r===5||Math.random()<.5?pal[Math.floor(Math.random()*pal.length)]:col};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d}px;--rot:${Math.random()*720-360}deg;animation-delay:${Math.random()*.15}s`;o.appendChild(p)}}
  tmo.push(setTimeout(()=>{
   const rout=o.querySelector('.rout');
   rout.innerHTML=(pulls.length>1?`<h2 style="margin:0;font:700 24px var(--disp);text-shadow:0 2px 8px #000">Your ${pulls.length} cows</h2><div class="rgrid">${pulls.slice().sort((a,b)=>b.c.r-a.c.r).map(p=>`<div class="rc" style="--c:${RC[p.c.r]}">${art(p.c)}<h3>${p.c.name}</h3><span class="r r${p.c.r}">${R[p.c.r]}</span>${p.nw?'<span class="ptag new">NEW!</span>':''}${fxTags(p.fx)}<b class="pst">${pstat(p)}</b><small>${p.note}</small></div>`).join('')}</div>`:`<div class="rcard">${art(win)}<h2>${win.name}</h2><span class="r r${win.r}">${R[win.r]}</span>${best.nw?'<span class="ptag new">NEW!</span>':''}${fxTags(best.fx)}<b class="pst">${pstat(best)}</b><p>${best.note}</p></div>`)+'<button class="go rdone">Collect</button>';
   o.classList.add('show');rout.querySelector('.rdone').onclick=close;rout.querySelector('.rdone').focus();reelSkip=null;reelClose=close},epic?1400:900))};
 anim.onfinish=finish;
 reelSkip=()=>{if(!done)anim.finish()};
 o.querySelector('.rskip').onclick=()=>reelSkip&&reelSkip();
 const key=e=>{if(e.key==='Escape'){if(reelClose)reelClose();else if(reelSkip)reelSkip()}};document.addEventListener('keydown',key);
 requestAnimationFrame(loop);
}
