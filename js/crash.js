/* ---------- Charity game 3: Rocket Crash ----------
   The crash point is drawn (and saved to the console) when you place the bet, hidden until the rocket pops.
   95% RTP: P(crash >= m) = 0.95 / m for every target m, plus a 5% instant bust at 1.00x.
   Bet is taken and saved BEFORE takeoff; a cash out is paid and saved the instant you click it. */
const CR_MIN=100,CR_RATE=.06,CR_EDGE=.05,CR_MAX=1000;
let crPhase='bet',crBet=null,crBetAmt=0,crCashed=0,crPoint=1,crT=0,crM=1,crLast=0,crRaf=0,crCool=0,crGrid=0,crShake=0,crEng=null,crTip=[40,150],crParts=[],crLogged=1;

const crBetVal=()=>Math.floor(+crBet.n||0)*CF_U[crBet.i][1];
const crDisp=()=>Math.max(1,Math.floor(crM*100+1e-9)/100);
const crOn=()=>{const m=$('#crm');return m&&!m.hidden};
function crPick(){const r=Math.random();if(r<CR_EDGE)return 1;return Math.min(CR_MAX,Math.floor(((1-CR_EDGE)/(1-r))*100)/100)}
/* log the finished round to the shared Recent donations list (once per round) */
function crLog(){
 if(crLogged||!crBetAmt)return;crLogged=1;
 const P=crPoint.toFixed(2)+'x',pay=crCashed?Math.floor(crBetAmt*crCashed):0;
 donPush(crCashed?{g:'cr',w:1,bet:crBetAmt,pay,d:'Cashed out @ '+crCashed.toFixed(2)+'x, crashed @ '+P,x:'Missed out on +'+cfF(Math.max(0,Math.floor(crBetAmt*crPoint)-pay))}
  :{g:'cr',w:0,bet:crBetAmt,pay:0,d:'Crashed @ '+P+' before cashing out'});
}

/* ----- sound (synth, reuses the Over/Under audio helpers; follows the Sound effects toggle) ----- */
function crEngine(on){
 try{
  if(crEng){const{o,g,c}=crEng;g.gain.setTargetAtTime(.0001,c.currentTime,.05);o.stop(c.currentTime+.3);crEng=null}
  if(on){const c=ouAudio();if(!c)return;const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
   o.type='sawtooth';o.frequency.value=70;f.type='lowpass';f.frequency.value=520;g.gain.value=.03;o.connect(f);f.connect(g);g.connect(c.destination);o.start();crEng={o,g,c}}
 }catch(e){}
}
function crBoom(){
 try{
  const c=ouAudio();if(!c)return;const t=c.currentTime;
  [0,.07,.15].forEach((d,i)=>{const s=c.createBufferSource();s.buffer=ouNB;s.loop=true;const f=c.createBiquadFilter();f.type='lowpass';
   f.frequency.setValueAtTime(1800,t+d);f.frequency.exponentialRampToValueAtTime(110,t+d+.55);
   const g=c.createGain();g.gain.setValueAtTime(.5-i*.12,t+d);g.gain.exponentialRampToValueAtTime(.001,t+d+.6);
   s.connect(f);f.connect(g);g.connect(c.destination);s.start(t+d);s.stop(t+d+.65)});
  ouTone(0,150,.55,'sine',.4,30);
 }catch(e){}
}

/* ----- UI ----- */
function crOpen(){
 let m=$('#crm');if(!m){m=document.createElement('div');m.id='crm';document.body.append(m)}
 if(!crBet){const d=cfSplit(S.poo/10);crBet={n:d.n,i:d.i}}
 crPhase='bet';crT=0;crM=1;crBetAmt=0;crCashed=0;crParts=[];crShake=0;crLast=0;
 m.hidden=false;crBuild();crUpdate();
 cancelAnimationFrame(crRaf);crRaf=requestAnimationFrame(crLoop);
}
function crClose(){
 if(crPhase==='fly'&&crBetAmt&&!crCashed){toast('Cash out first, or ride it to the end.');return}
 if(crPhase==='fly'&&crCashed)crLog();
 crEngine(0);cancelAnimationFrame(crRaf);crRaf=0;const m=$('#crm');if(m)m.hidden=true;render();
}
function crBuild(){
 $('#crm').innerHTML=`<div class="cfbox crbox" id="crbox"><header><h2>Rocket Crash</h2><button class="x" data-cr="close" aria-label="Close">✕</button></header>
 <div class="cfbal"><span>Poo</span>${slotHTML(cfF(S.poo),'crbal')}</div>
 <div class="cfbody">
 <div class="crstage"><canvas id="crc"></canvas><div class="crx" id="crx"><b id="crv">1.00x</b><small id="crsub"></small></div></div>
 <p class="cfmsg" id="crmsg">Set your bet and launch. Cash out before it crashes.</p>
 <div class="cfpanel"><div class="cfl">Your bet<div class="cfbetrow"><input id="crn" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="${crBet.n}" aria-label="Bet amount, up to 3 digits"><select id="cru" aria-label="Bet unit">${CF_U.map((u,i)=>`<option value="${i}"${i===crBet.i?' selected':''}>${u[0]}</option>`).join('')}</select></div></div>
 <div class="cfq"><button data-cr="q" data-v="min">Min</button><button data-cr="q" data-v="10">10%</button><button data-cr="q" data-v="25">25%</button><button data-cr="q" data-v="50">50%</button><button data-cr="q" data-v="max">All in</button></div>
 <button class="go crgo" id="crgo" data-cr="go"></button></div></div></div>`;
}
function crMsg(t,c){const e=$('#crmsg');if(e){e.textContent=t;e.className='cfmsg '+(c||'')}}
function crBtn(){
 const b=$('#crgo');if(!b)return;let cls='go crgo',txt,dis=true;
 if(crPhase==='bet'){const bet=crBetVal(),ok=bet>=CR_MIN&&bet<=Math.floor(S.poo);dis=!ok;
  txt=!bet||bet<CR_MIN?'Minimum bet is 100 poo':bet>Math.floor(S.poo)?'Not enough poo':'Place bet: '+cfF(bet)+' poo'}
 else if(crPhase==='fly'){
  if(crCashed)txt='Cashed out @ '+crCashed.toFixed(2)+'x';
  else{dis=false;cls+=' cash';txt='Cash Out '+cfF(Math.floor(crBetAmt*crDisp()))+' poo'}}
 else txt='Next round in '+Math.ceil(crCool)+'s';
 if(b.disabled!==dis)b.disabled=dis;if(b.className!==cls)b.className=cls;if(b.textContent!==txt)b.textContent=txt;
}
function crUpdate(){
 const v=$('#crv');if(!v)return;
 const dead=crPhase==='crash',d=dead?crPoint:crDisp();
 v.textContent=d.toFixed(2)+'x';
 $('#crx').className='crx'+(dead?' dead':d>=100?' c100':d>=10?' c10':d>=5?' c5':d>=2?' c2':'');
 $('#crsub').textContent=dead?'CRASHED @ '+crPoint.toFixed(2)+'x':crCashed?'You cashed out @ '+crCashed.toFixed(2)+'x':'';
 const lock=crPhase!=='bet';
 $('#crn').disabled=lock;$('#cru').disabled=lock;$('#crm').querySelectorAll('[data-cr="q"]').forEach(b=>b.disabled=lock);
 crBtn();
}

/* ----- round flow ----- */
function crStart(){
 if(crPhase!=='bet')return;
 const bet=crBetVal();if(bet<CR_MIN||bet>Math.floor(S.poo))return;
 crBig=bet*2>=S.poo;S.poo-=bet;save();top_();
 crBetAmt=bet;crCashed=0;crLogged=0;crPoint=crPick();
 console.log('[Rocket Crash] crashPoint = '+crPoint.toFixed(2)+'x');
 crT=0;crM=1;crParts=[];crShake=0;crPhase='fly';
 crEngine(1);try{sfx('shine')}catch(e){}
 crMsg('Liftoff! Cash out any time.','');crUpdate();
}
function crCash(){
 if(crPhase!=='fly'||!crBetAmt||crCashed)return;
 const mm=crDisp(),pay=Math.floor(crBetAmt*mm);
 crCashed=mm;S.poo+=pay;if(crBig)S.crBest=Math.max(S.crBest||0,mm);if(mm>=100)S.cr100=1;
 /* the bet is already settled, so the post-cash-out flight is just for show: stretch it a bit higher */
 crPoint=Math.min(CR_MAX,Math.max(mm,Math.floor(crPoint*(1+Math.random()*.6)*100)/100));
 console.log('[Rocket Crash] cashed out, show crashPoint stretched to '+crPoint.toFixed(2)+'x');
 save();top_();
 try{sfx('coins')}catch(e){}ouJingle(mm>=10);
 crMsg('Cashed out @ '+mm.toFixed(2)+'x! You won '+cfF(pay)+' poo. Watch where it pops...','win');crUpdate();winBurst($('#crbox'),$('.crstage'),mm>=10?64:mm>=2?40:24);
}
function crCrash(){
 crM=crPoint;crT=Math.log(crPoint)/CR_RATE;crPhase='crash';crCool=3;crShake=1;
 crEngine(0);crBoom();
 crLog();save();
 const[x,y]=crTip,cols=['#fff6b8','#ffc933','#ff8a2a','#ff4a2a','#fff'];
 for(let i=0;i<54;i++){const a=Math.random()*6.283,s=40+Math.random()*240;crParts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,life:0,max:.6+Math.random()*.9,r:2+Math.random()*4,c:cols[i%5]})}
 crParts.push({ring:1,x,y,life:0,max:.55});
 const b=$('#crbox');if(b){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')}
 if(crCashed)crMsg('It crashed @ '+crPoint.toFixed(2)+'x. Nice timing, you got out at '+crCashed.toFixed(2)+'x.','win');
 else crMsg('Crashed! The Cow Charity thanks you for your generous donation.','lose');
 crUpdate();
}
function crReady(){
 crPhase='bet';crT=0;crM=1;crBetAmt=0;crCashed=0;crParts=[];
 crMsg('Set your bet and launch. Cash out before it crashes.','');crUpdate();
}

/* ----- canvas ----- */
function crRocket(g,x,y,a,f){
 g.save();g.translate(x,y);g.rotate(a);
 const fl=10+f*16+Math.random()*6;
 g.fillStyle='#ff9a2e';g.beginPath();g.moveTo(-12,-5);g.quadraticCurveTo(-12-fl,0,-12,5);g.fill();
 g.fillStyle='#fff3a6';g.beginPath();g.moveTo(-12,-2.5);g.quadraticCurveTo(-12-fl*.55,0,-12,2.5);g.fill();
 g.fillStyle='#e0432f';
 g.beginPath();g.moveTo(-13,0);g.lineTo(-21,-14);g.lineTo(-4,-7);g.fill();
 g.beginPath();g.moveTo(-13,0);g.lineTo(-21,14);g.lineTo(-4,7);g.fill();
 g.fillStyle='#f4f6ff';g.strokeStyle='#1a2548';g.lineWidth=2;
 g.beginPath();g.moveTo(24,0);g.quadraticCurveTo(10,-11,-12,-7);g.lineTo(-12,7);g.quadraticCurveTo(10,11,24,0);g.closePath();g.fill();g.stroke();
 g.fillStyle='#e0432f';g.fillRect(-12,-6.5,5,13);
 g.fillStyle='#7ad0ff';g.beginPath();g.arc(6,0,4.2,0,6.283);g.fill();g.stroke();
 g.restore();
}
/* ----- scenery: sky (clouds overhead) -> clouds drop away at 5x -> space at 10x -> black hole at 100x ----- */
const CR_CL=[[.1,.08,1],[.55,.17,1.3],[.85,.04,.8],[.3,-.25,1.1],[.72,-.4,1.4],[.15,-.6,.9],[.5,-.8,1.2],[.9,-.65,1],[.35,-1,1.3]];
const CR_ST=Array.from({length:70},(_,i)=>({x:(i*.618034)%1,y:(i*2.67)%1,r:.6+((i*37)%10)/8,s:.2+((i*13)%7)/7}));
const crMix=(a,b,k)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')})`;
const crClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function crCloud(g,x,y,s){
 g.beginPath();[[0,0,22],[24,-9,28],[52,0,24],[30,6,26],[-14,8,16],[70,8,14]].forEach(c=>{g.moveTo(x+(c[0]+c[2])*s,y+c[1]*s);g.arc(x+c[0]*s,y+c[1]*s,c[2]*s,0,6.283)});g.fill();
}
function crScene(g,w,h){
 const m=crM,gr=crGrid,spT=crClamp((m-9)/2,0,1),skT=1-spT;
 const sp=g.createLinearGradient(0,0,0,h);sp.addColorStop(0,'#01020a');sp.addColorStop(1,'#101640');g.fillStyle=sp;g.fillRect(-12,-12,w+24,h+24);
 if(spT>0){
  const n=g.createRadialGradient(w*.75,h*.7,0,w*.75,h*.7,w*.6);n.addColorStop(0,'rgba(140,70,200,.35)');n.addColorStop(1,'rgba(140,70,200,0)');
  g.globalAlpha=spT;g.fillStyle=n;g.fillRect(0,0,w,h);g.fillStyle='#fff';
  CR_ST.forEach(s=>{g.globalAlpha=spT*(.35+.65*s.s);g.beginPath();g.arc(s.x*w,(s.y*h+gr*(.5+s.s)*.9)%h,s.r,0,6.283);g.fill()});
  const bh=crClamp((m-85)/15,0,1);
  if(bh>0){
   const cx=w*.3,cy=h*.42,r=Math.min(w,h)*.11;g.save();g.globalAlpha=bh*spT;
   const gl=g.createRadialGradient(cx,cy,r*.8,cx,cy,r*3.6);gl.addColorStop(0,'rgba(255,150,40,.55)');gl.addColorStop(.4,'rgba(170,60,220,.25)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.fillRect(0,0,w,h);
   g.translate(cx,cy);g.rotate(-.35);
   ['#ffe9a0','#ffb347','#ff7a2e','#c04ad8','#6a3ad0'].forEach((c,i)=>{g.beginPath();g.ellipse(0,0,r*(1.5+i*.45),r*(.38+i*.1),0,0,6.283);g.strokeStyle=c;g.lineWidth=3.2-i*.4;g.setLineDash([26-i*2,10+i*3]);g.lineDashOffset=-gr*(1.6-i*.2);g.stroke()});
   g.setLineDash([]);g.fillStyle='#000';g.beginPath();g.arc(0,0,r,0,6.283);g.fill();g.strokeStyle='rgba(255,230,170,.9)';g.lineWidth=2;g.stroke();g.restore();
  }
  g.globalAlpha=1;
 }
 if(skT>0){
  const k=crClamp((m-1)/8,0,1),sk=g.createLinearGradient(0,0,0,h);
  sk.addColorStop(0,crMix([47,134,238],[16,40,110],k));sk.addColorStop(1,crMix([150,210,255],[60,100,190],k));
  g.globalAlpha=skT;g.fillStyle=sk;g.fillRect(-12,-12,w+24,h+24);
  /* under 5x the clouds hang overhead; from 5x they slide down past the rocket and are gone by 10x */
  const down=crClamp((m-5)/5,0,1)*1.6*h;g.fillStyle='rgba(255,255,255,.93)';
  CR_CL.forEach(c=>{const y=c[1]*h+down;if(y<-70||y>h+70)return;crCloud(g,((c[0]*(w+200)+gr*.12*c[2])%(w+200))-100,y,c[2]*1.2)});
  g.globalAlpha=1;
 }
}
function crDraw(dt){
 const cv=$('#crc');if(!cv)return;
 const dpr=Math.min(2,window.devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
 if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const fly=crPhase==='fly',dead=crPhase==='crash';
 crGrid+=dt*(fly?(24+Math.min(crM,30)*5)*(crCashed?1.1:1):dead?0:12);
 if(crShake>0)crShake=Math.max(0,crShake-dt*1.6);
 g.save();if(crShake>0)g.translate((Math.random()-.5)*14*crShake,(Math.random()-.5)*14*crShake);
 crScene(g,w,h);
 /* scrolling grid */
 const gs=34;g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.beginPath();
 for(let x=-(crGrid%gs);x<w;x+=gs){g.moveTo(x,0);g.lineTo(x,h)}
 for(let y=(crGrid%gs)-gs;y<h;y+=gs){g.moveTo(0,y);g.lineTo(w,y)}
 g.stroke();
 /* curve: x = time, y = multiplier */
 const pl=16,pr=16,pt=18,pb=20,t=Math.max(crT,0),xMax=Math.max(10,t*1.08),yMax=Math.max(2.2,crM*1.2);
 const X=tt=>pl+tt/xMax*(w-pl-pr),Y=mm=>h-pb-(mm-1)/(yMax-1)*(h-pb-pt);
 g.font='11px Nunito,sans-serif';g.textAlign='right';
 [1.5,2,3,5,10,20,50,100,200,500,1000].forEach(v=>{if(v<yMax*.96){const y=Y(v);g.strokeStyle='rgba(255,255,255,.16)';g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();g.fillStyle='rgba(255,255,255,.75)';g.fillText(v+'x',w-6,y-3)}});
 const N=70,pts=[];for(let i=0;i<=N;i++){const tt=t*i/N;pts.push([X(tt),Y(Math.exp(CR_RATE*tt))])}
 const tip=pts[N],col=dead?'#ff5a4a':'#7dff9a';crTip=[tip[0],tip[1]];
 if(t>0){
  g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));
  g.save();g.lineWidth=8;g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(0,0,0,.28)';g.stroke();g.restore();
  g.save();g.lineWidth=4;g.lineJoin='round';g.lineCap='round';g.strokeStyle=col;g.shadowColor=col;g.shadowBlur=12;g.stroke();g.restore();
  g.lineTo(tip[0],h-pb);g.lineTo(pts[0][0],h-pb);g.closePath();
  const fg=g.createLinearGradient(0,pt,0,h);fg.addColorStop(0,dead?'rgba(255,90,74,.28)':'rgba(125,255,154,.25)');fg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=fg;g.fill();
 }
 /* rocket: angle follows the curve, hovers on the pad while betting */
 if(!dead){
  let a=-.75,bob=0;
  if(t>0){const q=pts[Math.max(0,N-6)];a=Math.max(-1.35,Math.min(-.15,Math.atan2(tip[1]-q[1],tip[0]-q[0])))}
  else bob=Math.sin(performance.now()/380)*2.5;
  crRocket(g,tip[0],tip[1]+bob,a,fly?1:0);
 }
 /* explosion */
 for(let i=crParts.length-1;i>=0;i--){
  const p=crParts[i];p.life+=dt;if(p.life>=p.max){crParts.splice(i,1);continue}
  const k=1-p.life/p.max;
  if(p.ring){g.strokeStyle='rgba(255,220,150,'+k+')';g.lineWidth=5*k+1;g.beginPath();g.arc(p.x,p.y,10+p.life/p.max*90,0,6.283);g.stroke();continue}
  p.vy+=180*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=k;g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r*(.4+k*.6),0,6.283);g.fill();g.globalAlpha=1;
 }
 if(crShake>.5){g.fillStyle='rgba(255,180,100,'+(crShake-.5)*.5+')';g.fillRect(-12,-12,w+24,h+24)}
 g.restore();
}
function crLoop(ts){
 if(!crOn()){crRaf=0;return}
 const dt=crLast?Math.min(.1,(ts-crLast)/1000):0;crLast=ts;
 if(crPhase==='fly'){
  crT+=dt*(crCashed?1.1:1);const mm=Math.exp(CR_RATE*crT);
  if(mm>=crPoint)crCrash();
  else{crM=mm;crUpdate();if(crEng)try{crEng.o.frequency.setTargetAtTime(70+Math.min(crM,40)*9,crEng.c.currentTime,.1)}catch(e){}}
 }else if(crPhase==='crash'){crCool-=dt;if(crCool<=0)crReady();else crBtn()}
 crDraw(dt);crRaf=requestAnimationFrame(crLoop);
}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-cr],[data-cf="cr"]');if(!t||t.disabled)return;
 const a=t.dataset.cr||'open';
 if(a==='open')crOpen();
 else if(a==='close')crClose();
 else if(a==='go'){if(crPhase==='bet')crStart();else if(crPhase==='fly')crCash()}
 else if(a==='q'){const v=t.dataset.v,w=Math.floor(S.poo),d=cfSplit(v==='min'?CR_MIN:v==='max'?w:w*(+v)/100);crBet={n:d.n,i:d.i};$('#crn').value=d.n;$('#cru').value=d.i;crBtn()}
});
document.addEventListener('input',e=>{if(e.target.id==='crn'){e.target.value=e.target.value.replace(/\D/g,'').slice(0,3);crBet.n=+e.target.value||0;crBtn()}});
document.addEventListener('change',e=>{if(e.target.id==='cru'){crBet.i=+e.target.value;crBtn()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&crOn())crClose()});
setInterval(()=>{if(!crOn())return;const b=$('#crbal');slotSet(b,cfF(S.poo));if(crPhase==='bet')crBtn()},500);
