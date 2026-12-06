/* ---------- Charity tab: banners + Coin Flip Streak ---------- */
const CF_MIN=100,CF_MULT=1.8;
/* streak bonus: flip 1 pays 1.8x, then +0.2x per win in a row, capped at 3.0x */
const cfM=n=>Math.min(3,Math.round((CF_MULT+.2*n)*10)/10);
let cfPhase='bet',cfCall='',cfBusy=false,cfRot=0,cfPile=0,cfFace='H',cfLastMsg='';
const cfP=(bet,worth)=>Math.min(.6,.5+.1*(bet/Math.max(worth,1)));
const cfPct=p=>(Math.round(p*1000)/10).toFixed(1)+'%';

function charityHTML(){
 const ban=(cls,title,sub,svg,tag,act)=>`<button class="cban ${cls}" data-cf="${act}" aria-label="${title}"><span class="cglow"></span><span class="cart">${svg}</span><span class="ctitle">${title}</span><span class="csub">${sub}</span><span class="ctag">${tag}</span></button>`;
 const coin='<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#ffc933" stroke="#b87400" stroke-width="4"/><circle cx="32" cy="32" r="20" fill="none" stroke="#b87400" stroke-width="2.5" stroke-dasharray="4 3"/><text x="32" y="41" text-anchor="middle" font-size="26" font-weight="700" fill="#7a4b22" font-family="Fredoka,sans-serif">$</text></svg>';
 const lock='<svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="28" rx="6" fill="#ffffff55" stroke="#fff" stroke-width="3"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#fff" stroke-width="4"/><circle cx="32" cy="42" r="4" fill="#fff"/></svg>';
 const resume=S.cf?`<span class="cresume">Streak in progress: ${fmtS(S.cf.pot)} poo</span>`:'';
 return `<div class="phead"><div><h2>Cow Charity</h2><p class="mute">Donate to the non-profit Cow Charity, which thrives off your losses. Every poo you lose makes a very fat cow very happy.</p></div></div>
 <div class="cbans">${ban('gold','Coin Flip Streak','Call it. Win and your pot grows 1.8x. Greed is free.',coin,S.cf?'Resume':'Min 100 poo','coin')}${ban('pink','Coming soon','The cows are still counting your money.',lock,'Locked','soon')}${ban('teal','Coming soon','Another way to donate. Soon.',lock,'Locked','soon')}${ban('red','Coming soon','You will lose here too.',lock,'Locked','soon')}</div>${resume}`;
}

function cfEl(){return $('#cfm')}
function cfOpen(){
 let m=cfEl();if(!m){m=document.createElement('div');m.id='cfm';document.body.append(m)}
 m.hidden=false;cfPhase=S.cf?'call':'bet';cfCall='';cfBusy=false;cfRot=0;cfPile=S.cf?Math.min(36,4+S.cf.streak*5):0;cfDraw();
}
function cfClose(){if(cfBusy)return;const m=cfEl();if(m)m.hidden=true;render()}
function cfPileHTML(n){let h='';for(let i=0;i<n;i++){const x=(i*37)%92+2,y=(i*13)%34,r=(i*53)%360;h+=`<i style="left:${x}%;bottom:${y}px;transform:rotate(${r}deg);animation-delay:${Math.min(i*20,500)}ms"></i>`}return h}
function cfDraw(keepCoin){
 const m=cfEl();if(!m)return;
 const c=S.cf,ph=cfPhase;
 let body='';
 const coinHTML=`<div class="cftoss"><div class="coin" id="cfcoin" data-f="${cfFace}"><div class="face fh"><span>🐮</span><b>HEADS</b></div><div class="face ft"><span>💩</span><b>TAILS</b></div></div></div>`;
 if(ph==='bet'){
  const dflt=Math.min(Math.max(CF_MIN,Math.floor(S.poo/10)),Math.max(S.poo,CF_MIN));
  body=`${coinHTML}<div class="cfpanel"><label class="cfl">Your bet (poo)<input id="cfbet" type="number" min="${CF_MIN}" step="1" value="${Math.floor(dflt)}" inputmode="numeric"></label>
  <div class="cfq"><button data-cf="q" data-v="min">Min</button><button data-cf="q" data-v="10">10%</button><button data-cf="q" data-v="25">25%</button><button data-cf="q" data-v="50">50%</button><button data-cf="q" data-v="max">All in</button></div>
  <div class="cfinfo" id="cfinfo"></div><button class="go cfgo" data-cf="start" id="cfstart">Place bet and start</button><p class="cfnote">Streak bonus: each win in a row raises the next payout by +0.2x, up to 3.0x. The bet leaves your poo the moment you press the button. Walking away does not bring it back.</p></div>`;
 }else if(ph==='call'||ph==='flip'){
  const m=cfM(c.streak),nextPot=Math.floor(c.pot*m);
  body=`<div class="cfstats"><div><small>Streak</small><b>${c.streak}</b></div><div class="mid"><small>Pot</small><b id="cfpot">${fmtS(c.pot)}</b></div><div><small>Win chance</small><b>${cfPct(c.p)}</b></div></div>${coinHTML}
  <p class="cfmsg" id="cfmsg">${ph==='flip'?'Flipping...':c.streak?(cfLastMsg+' Winner! Cash out or push your luck?'):'Call it in the air.'}</p>
  <div class="cfcall"><button class="heads" data-cf="call" data-v="H"${ph==='flip'?' disabled':''}>🐮 Heads</button><button class="tails" data-cf="call" data-v="T"${ph==='flip'?' disabled':''}>💩 Tails</button></div>
  <p class="cfnote">Call a side to flip for <b>${fmtS(nextPot)}</b> poo (<b>${m.toFixed(1)}x</b>${c.streak?' streak bonus'+(m>=3?', max':''):''}).</p>
  ${c.streak?`<button class="cfcash" data-cf="cash"${ph==='flip'?' disabled':''}>Cash out ${fmtS(c.pot)} poo</button>`:''}`;
 }else if(ph==='lost'){
  body=`${coinHTML}<p class="cfmsg lose">${cfLastMsg}<br>Lost! The Cow Charity thanks you for your generous donation.</p><div class="cfcall"><button class="go" data-cf="again">Donate more</button><button data-cf="close">Walk away</button></div>`;
 }else if(ph==='cashed'){
  body=`${coinHTML}<p class="cfmsg win">Cashed out! Your poo has been banked.</p><div class="cfcall"><button class="go" data-cf="again">Play again</button><button data-cf="close">Done</button></div>`;
 }
 m.innerHTML=`<div class="cfbox ${ph==='lost'?'bad':''}"><div class="cflights"><span></span><span></span><span></span><span></span><span></span></div><header><h2>Coin Flip Streak</h2><button class="x" data-cf="close" aria-label="Close"${cfBusy?' disabled':''}>✕</button></header><div class="cfbal">Poo <b id="cfbal">${fmtS(S.poo)}</b></div><div class="cfbody">${body}</div><div class="cfpile" id="cfpile">${cfPileHTML(cfPile)}</div></div>`;
 if(ph==='bet')cfInfo();
}
function cfInfo(){
 const i=$('#cfbet'),o=$('#cfinfo'),b=$('#cfstart');if(!i||!o)return;
 const bet=Math.floor(+i.value||0),ok=bet>=CF_MIN&&bet<=Math.floor(S.poo),p=cfP(Math.max(bet,0),S.poo);
 o.innerHTML=`<div><small>Win chance</small><b>${cfPct(p)}</b></div><div><small>Win pays</small><b>1.8x</b></div><div><small>You'd get</small><b>${fmtS(Math.floor(bet*CF_MULT)||0)}</b></div>`;
 b.disabled=!ok;b.textContent=bet<CF_MIN?'Minimum bet is 100 poo':bet>Math.floor(S.poo)?'Not enough poo':'Place bet and start';
}
function cfStart(){
 const bet=Math.floor(+$('#cfbet').value||0);
 if(S.cf||bet<CF_MIN||bet>Math.floor(S.poo))return;
 const p=cfP(bet,S.poo);
 S.poo-=bet;S.cf={bet,p,pot:bet,streak:0};save();top_();sfx('coins');
 cfPhase='call';cfPile=4;cfDraw();
}
function cfFlip(call){
 const c=S.cf;if(!c||cfBusy)return;
 const win=Math.random()<c.p;
 /* resolve and save BEFORE the animation so nothing can be undone */
 if(win){c.pot=Math.floor(c.pot*cfM(c.streak));c.streak++}else S.cf=null;
 save();
 cfBusy=true;cfPhase='flip';
 const showHeads=win?call==='H':call!=='H';
 const m=cfEl();
 m.querySelectorAll('.cfcall button,.cfcash,.x').forEach(b=>b.disabled=true);
 $('#cfmsg').textContent='Flipping...';
 const coin=$('#cfcoin'),toss=m.querySelector('.cftoss');
 const target=360*5+(showHeads?0:180);
 coin.removeAttribute('data-f');coin.style.transition='none';coin.style.transform='rotateY(0deg)';void coin.offsetWidth;
 toss.classList.remove('up');void toss.offsetWidth;toss.classList.add('up');
 coin.style.transition='transform 1.6s cubic-bezier(.2,.7,.2,1)';coin.style.transform=`rotateY(${target}deg)`;
 try{sfx('shine',{solo:1})}catch(e){}
 setTimeout(()=>{
  cfBusy=false;toss.classList.remove('up');cfFace=showHeads?'H':'T';cfLastMsg='Landed on '+(showHeads?'HEADS':'TAILS')+'. You called '+(call==='H'?'HEADS':'TAILS')+'.';
  if(win){cfPhase='call';cfPile=Math.min(36,4+S.cf.streak*5);try{sfx('coins')}catch(e){}cfDraw()}
  else{cfPhase='lost';cfPile=0;cfDraw();try{sfx('coins')}catch(e){}}
  if(win){const b=m.querySelector('.cfbox');b&&b.classList.add('flash')}
  top_();
 },1700);
}
function cfCash(){
 const c=S.cf;if(!c||cfBusy||!c.streak)return;
 S.poo+=c.pot;S.cf=null;save();top_();try{sfx('coins')}catch(e){}
 cfPhase='cashed';cfPile=40;cfDraw();
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-cf]');if(!t||t.disabled)return;
 const a=t.dataset.cf;
 if(a==='coin')cfOpen();
 else if(a==='soon')toast('Locked. The cows are still planning how to take your money.');
 else if(a==='close')cfClose();
 else if(a==='q'){const v=t.dataset.v,w=Math.floor(S.poo),n=v==='min'?CF_MIN:v==='max'?w:Math.floor(w*(+v)/100);$('#cfbet').value=Math.max(0,n);cfInfo()}
 else if(a==='start')cfStart();
 else if(a==='call')cfFlip(t.dataset.v);
 else if(a==='cash')cfCash();
 else if(a==='again'){cfPhase=S.cf?'call':'bet';cfPile=0;cfDraw()}
});
document.addEventListener('input',e=>{if(e.target.id==='cfbet')cfInfo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cfEl()&&!cfEl().hidden)cfClose()});
setInterval(()=>{const m=cfEl();if(!m||m.hidden)return;const b=$('#cfbal');if(b)b.textContent=fmtS(S.poo);if(cfPhase==='bet')cfInfo()},500);
