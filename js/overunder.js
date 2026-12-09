/* ---------- Charity game 2: Over/Under 7 (two dice) ----------
   Fair dice. Under 7 = 15/36, Over 7 = 15/36, exactly 7 = 6/36.
   Under/Over pay 2.3x, a lucky 7 pays 5.7x. The round is settled and saved BEFORE the animation. */
const OU_MIN=100;
const OU={U:{m:2.3,w:15,l:'Under 7'},S:{m:5.7,w:6,l:'Lucky 7'},O:{m:2.3,w:15,l:'Over 7'}};
/* cube rotation [x,y] that brings each face to the front */
const OU_BASE={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
const OU_PIPS={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
let ouBusy=false,ouRot=[[...OU_BASE[3]],[...OU_BASE[4]]],ouDone=false,ouTotal=0,ouLast='',ouMsg=null,ouPile=0,ouBet=null;

const ouEl=()=>$('#oum');
const ouBetVal=()=>{const u=CF_U[ouBet.i];return Math.floor(+ouBet.n||0)*u[1]};
const ouFace=v=>`<div class="of">${OU_PIPS[v].map(p=>`<i style="grid-area:${Math.ceil(p/3)}/${(p-1)%3+1}"></i>`).join('')}</div>`;
const ouDie=i=>`<div class="odie d${i}"><div class="ocube" id="ouc${i}" style="transform:rotateX(${ouRot[i][0]}deg) rotateY(${ouRot[i][1]}deg)">${[1,2,3,4,5,6].map(ouFace).join('')}</div></div>`;

/* ----- synthesized sound (no files needed). Follows the Sound effects toggle ----- */
let ouAC=null,ouNB=null;
function ouAudio(){
 try{
  if(typeof sndOn!=='undefined'&&!sndOn)return null;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  if(!ouAC){ouAC=new C();const n=Math.floor(ouAC.sampleRate*.2),b=ouAC.createBuffer(1,n,ouAC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;ouNB=b}
  if(ouAC.state==='suspended')ouAC.resume();return ouAC;
 }catch(e){return null}
}
function ouClack(at,vol,pitch){
 const c=ouAudio();if(!c)return;const t=c.currentTime+at;
 const s=c.createBufferSource();s.buffer=ouNB;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1600*pitch;f.Q.value=1.1;
 const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+.06);
 const o=c.createOscillator(),g2=c.createGain();o.frequency.setValueAtTime(280*pitch,t);o.frequency.exponentialRampToValueAtTime(110*pitch,t+.06);
 g2.gain.setValueAtTime(vol*.7,t);g2.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g2);g2.connect(c.destination);o.start(t);o.stop(t+.1);
}
function ouTone(at,f,dur,type,vol,f2){
 const c=ouAudio();if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.02);
}
function ouRattle(){
 for(let i=0;i<16;i++)ouClack(i*.055+Math.random()*.02,.09+Math.random()*.06,.8+Math.random()*.7);
 [.95,1.1,1.28].forEach((t,i)=>ouClack(t,.16-i*.03,.9+Math.random()*.3));
 ouClack(1.42,.3,.75);ouClack(1.62,.3,.65);
}
function ouJingle(big){const n=big?[523,659,784,1047,1319]:[523,659,784];n.forEach((f,i)=>ouTone(i*.09,f,.28,'triangle',.18))}
function ouWah(){ouTone(0,246,.35,'sawtooth',.08,185);ouTone(.3,185,.55,'sawtooth',.08,98)}

/* ----- UI ----- */
function ouOpen(){
 let m=ouEl();if(!m){m=document.createElement('div');m.id='oum';document.body.append(m)}
 if(!ouBet){const d=cfSplit(S.poo/10);ouBet={n:d.n,i:d.i}}
 ouBusy=false;ouLast='';ouMsg=null;ouPile=0;m.hidden=false;ouDraw();
}
function ouClose(){if(ouBusy)return;const m=ouEl();if(m)m.hidden=true;render()}
function ouDraw(){
 const m=ouEl();if(!m)return;
 const msg=ouMsg||{t:'Pick a side and roll the dice.',c:''};
 const side=(k,cls,em)=>`<button class="oub ${cls}" data-ou="roll" data-v="${k}"><em>${em}</em><b>${OU[k].l}</b><span>${OU[k].m}x</span><small>${cfPct(OU[k].w/36)} chance</small><u class="pay" data-k="${k}"></u></button>`;
 const tot=ouDone?`<span>Total</span><b>${ouTotal}</b><i>${ouTotal<7?'UNDER':ouTotal>7?'OVER':'LUCKY 7'}</i>`:`<span>Total</span><b>?</b>`;
 m.innerHTML=`<div class="cfbox oubox ${ouLast==='L'?'bad':''}"><div class="cflights"><span></span><span></span><span></span><span></span><span></span></div>
 <header><h2>Over/Under 7</h2><button class="x" data-ou="close" aria-label="Close"${ouBusy?' disabled':''}>✕</button></header><div class="cfbal"><span>Poo</span>${slotHTML(cfF(S.poo),'oubal')}</div>
 <div class="cfbody"><div class="oustage" id="oustage">${ouDie(0)}${ouDie(1)}</div>
 <div class="outot${ouDone&&ouTotal===7?' seven':''}" id="outot">${tot}</div>
 <p class="cfmsg ${msg.c}" id="oumsg">${msg.t}</p>
 <div class="cfpanel"><div class="cfl">Your bet<div class="cfbetrow"><input id="oun" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="${ouBet.n}" aria-label="Bet amount, up to 3 digits"><select id="ouu" aria-label="Bet unit">${CF_U.map((u,i)=>`<option value="${i}"${i===ouBet.i?' selected':''}>${u[0]}</option>`).join('')}</select></div></div>
 <div class="cfq"><button data-ou="q" data-v="min">Min</button><button data-ou="q" data-v="10">10%</button><button data-ou="q" data-v="25">25%</button><button data-ou="q" data-v="50">50%</button><button data-ou="q" data-v="max">All in</button></div>
 <div class="oubs">${side('U','u','⬇')}${side('S','s','🍀')}${side('O','o','⬆')}</div>
 <p class="ouhint" id="ouhint"></p></div></div><div class="cfpile">${cfPileHTML(ouPile)}</div></div>`;
 ouInfo();
}
function ouInfo(){
 const m=ouEl();if(!m||!$('#oun'))return;
 const bet=ouBetVal(),ok=bet>=OU_MIN&&bet<=Math.floor(S.poo);
 m.querySelectorAll('.oub').forEach(b=>{b.disabled=!ok||ouBusy});
 m.querySelectorAll('.pay').forEach(p=>{p.textContent=bet>0?'Win '+cfF(Math.floor(bet*OU[p.dataset.k].m)):''});
 $('#ouhint').textContent=ouBusy?'':!bet||bet<OU_MIN?'Minimum bet is 100 poo':bet>Math.floor(S.poo)?'Not enough poo':'Tap a side to place your bet and roll';
}
function ouRoll(side){
 if(ouBusy)return;
 const bet=ouBetVal();if(bet<OU_MIN||bet>Math.floor(S.poo))return;
 const a=1+Math.floor(Math.random()*6),b=1+Math.floor(Math.random()*6),t=a+b;
 const res=t<7?'U':t>7?'O':'S',win=res===side,pay=win?Math.floor(bet*OU[side].m):0;
 /* settle and save BEFORE the animation so nothing can be undone */
 if(win&&side==='S'&&bet*2>=S.poo)S.sevens=(S.sevens||0)+1;
 S.poo=S.poo-bet+pay;donPush({g:'ou',w:win,bet,pay,d:'Rolled '+a+'+'+b+'='+t+', picked '+OU[side].l+' ('+OU[side].m+'x)'});save();
 ouBusy=true;
 const m=ouEl();m.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);
 const mg=$('#oumsg');mg.textContent='Rolling...';mg.className='cfmsg';
 const st=$('#oustage');st.classList.remove('up');void st.offsetWidth;st.classList.add('up');
 [a,b].forEach((v,i)=>{
  const el=$('#ouc'+i),[cx,cy]=ouRot[i],[bx,by]=OU_BASE[v];
  const nx=bx+360*(Math.ceil((cx-bx)/360)+2+(Math.random()*2|0)),ny=by+360*(Math.ceil((cy-by)/360)+3+(Math.random()*2|0));
  ouRot[i]=[nx,ny];
  el.style.transition=`transform ${1.4+i*.2}s cubic-bezier(.15,.7,.25,1)`;
  el.style.transform=`rotateX(${nx}deg) rotateY(${ny}deg)`;
 });
 ouRattle();
 setTimeout(()=>{
  ouBusy=false;ouDone=true;ouTotal=t;ouLast=win?'W':'L';
  ouMsg=win?{t:(res==='S'?'LUCKY SEVEN! ':'Winner! ')+'You won '+cfF(pay)+' poo ('+OU[side].m+'x)',c:'win'}
           :{t:'You rolled '+a+' + '+b+' = '+t+'. The Cow Charity thanks you for your donation.',c:'lose'};
  ouPile=win?(res==='S'?40:20):0;
  ouDraw();
  const bx=ouEl().querySelector('.cfbox');
  if(win){bx&&bx.classList.add('flash');try{sfx('coins');if(res==='S')sfx('victory');else sfx('shine')}catch(e){}ouJingle(res==='S');winBurst(bx,$('#outot'),res==='S'?64:34)}
  else{bx&&bx.classList.add('shake');ouWah()}
  top_();
 },1700);
}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-ou],[data-cf="ou"]');if(!t||t.disabled)return;
 const a=t.dataset.ou||'open';
 if(a==='open')ouOpen();
 else if(a==='close')ouClose();
 else if(a==='roll')ouRoll(t.dataset.v);
 else if(a==='q'){const v=t.dataset.v,w=Math.floor(S.poo),d=cfSplit(v==='min'?OU_MIN:v==='max'?w:w*(+v)/100);ouBet={n:d.n,i:d.i};$('#oun').value=d.n;$('#ouu').value=d.i;ouInfo()}
});
document.addEventListener('input',e=>{if(e.target.id==='oun'){e.target.value=e.target.value.replace(/\D/g,'').slice(0,3);ouBet.n=+e.target.value||0;ouInfo()}});
document.addEventListener('change',e=>{if(e.target.id==='ouu'){ouBet.i=+e.target.value;ouInfo()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ouEl()&&!ouEl().hidden)ouClose()});
setInterval(()=>{const m=ouEl();if(!m||m.hidden||ouBusy)return;const b=$('#oubal');slotSet(b,cfF(S.poo));ouInfo()},500);
