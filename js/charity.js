/* ---------- Charity tab: banners + Coin Flip Streak ---------- */
const CF_MIN=100,CF_MULT=1.8;
/* streak bonus: flip 1 pays 1.8x, then +0.2x per win in a row, capped at 3.0x */
const cfM=n=>Math.min(3,Math.round((CF_MULT+.2*n)*10)/10);
let cfPhase='bet',cfCall='',cfBusy=false,cfRot=0,cfPile=0,cfFace='H',cfLastMsg='';
/* popup number format: Qt (not Qi) for 1e18, to match the bet unit list */
const cfF=n=>fmtS(n).replace(/Qi$/,'Qt');
const CF_U=[['poo',1],['K',1e3],['M',1e6],['B',1e9],['T',1e12],['Qa',1e15],['Qt',1e18]];
/* turn an amount into a 1-999 number plus unit, rounded to the nearest whole number (never above what you own) */
function cfSplit(v){v=Math.max(CF_MIN,Math.floor(v));let i=0;while(i<CF_U.length-1&&v/CF_U[i][1]>=999.5)i++;let n=Math.round(v/CF_U[i][1]);if(n>=1000&&i<CF_U.length-1){i++;n=Math.round(v/CF_U[i][1])}n=Math.min(n,999);if(n*CF_U[i][1]>S.poo&&n>1)n--;return{n,i}}
/* does this bet count as half your poo (achievements)? Bets are whole numbers of a unit, so the 50% button can land under half (1M of 2.8M).
   Anything the 50% button gives counts, with a little room for poo made while you pick. Call it before the bet is taken away. */
const cfHalf=bet=>{if(bet*2>=S.poo)return true;const d=cfSplit(S.poo*.45);return bet>=d.n*CF_U[d.i][1]};
const cfBet=()=>{const n=Math.floor(+($('#cfn')?.value)||0),u=CF_U[+($('#cfu')?.value)||0][1];return n*u};
const cfP=(bet,worth)=>Math.min(.6,.5+.1*(bet/Math.max(worth,1)));
/* Recent donations: one shared list for all charity games, newest first, oldest dropped past 10.
   entry: {g:'cf'|'ou'|'cr', w:1 won / 0 lost, bet, pay (poo paid back), d:detail, x:extra} */
function donPush(e){const a=S.don||(S.don=[]);a.unshift(e);if(a.length>10)a.length=10;S.pnl=(S.pnl||0)+(e.pay-e.bet)}   /* S.pnl: running total over every charity game, poo won minus poo bet */
const pnlTxt=n=>n===0?'0':(n>0?'+':'\u2212')+cfF(Math.abs(n));
function donHTML(){
 const G={cf:'Coin Flip Streak',ou:'Over/Under 7',cr:'Rocket Crash'},a=S.don||[];
 return `<div class="don"><h3>Recent donations <small>last 10</small></h3>${a.length?a.map(x=>`<div class="dr ${x.w?'w':'l'}"><b>${G[x.g]}</b><span class="dn">${x.w?'WON +'+cfF(x.pay-x.bet):'LOST -'+cfF(x.bet)}</span><span class="dd">Bet ${cfF(x.bet)} · ${x.d}${x.x?' · <em>'+x.x+'</em>':''}</span></div>`).join(''):'<p class="mute">No donations yet. The cows are waiting.</p>'}</div>`;
}
const cfPct=p=>(Math.round(p*1000)/10).toFixed(1)+'%';

function charityHTML(){
 const ban=(cls,title,sub,svg,tag,act,lockReq)=>`<button class="cban ${cls}${lockReq?' locked':''}" data-cf="${act}" aria-label="${title}${lockReq?', locked. '+lockReq:''}"><span class="cglow"></span><span class="cart">${svg}</span><span class="ctitle">${title}</span><span class="csub">${sub}</span>${lockReq?`<span class="ctag lk">${ico('lock')}${lockReq}</span>`:`<span class="ctag">${tag}</span>`}</button>`;
 const coin='<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#ffc933" stroke="#b87400" stroke-width="4"/><circle cx="32" cy="32" r="20" fill="none" stroke="#b87400" stroke-width="2.5" stroke-dasharray="4 3"/><text x="32" y="41" text-anchor="middle" font-size="26" font-weight="700" fill="#7a4b22" font-family="Fredoka,sans-serif">$</text></svg>';
 const dice='<svg viewBox="0 0 96 64"><g transform="rotate(-14 28 36)"><rect x="6" y="14" width="40" height="40" rx="9" fill="#fffef0" stroke="#b9a77a" stroke-width="3"/><circle cx="17" cy="25" r="4" fill="#2b1b0e"/><circle cx="35" cy="25" r="4" fill="#2b1b0e"/><circle cx="26" cy="34" r="4" fill="#2b1b0e"/><circle cx="17" cy="43" r="4" fill="#2b1b0e"/><circle cx="35" cy="43" r="4" fill="#2b1b0e"/></g><g transform="rotate(12 68 34)"><rect x="48" y="12" width="40" height="40" rx="9" fill="#fffef0" stroke="#b9a77a" stroke-width="3"/><circle cx="58" cy="22" r="4" fill="#2b1b0e"/><circle cx="78" cy="22" r="4" fill="#2b1b0e"/><circle cx="58" cy="32" r="4" fill="#2b1b0e"/><circle cx="78" cy="32" r="4" fill="#2b1b0e"/><circle cx="58" cy="42" r="4" fill="#2b1b0e"/><circle cx="78" cy="42" r="4" fill="#2b1b0e"/></g></svg>';
 const lock='<svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="28" rx="6" fill="#ffffff55" stroke="#fff" stroke-width="3"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#fff" stroke-width="4"/><circle cx="32" cy="42" r="4" fill="#fff"/></svg>';
 const rocket='<svg viewBox="0 0 64 64"><g transform="rotate(-40 32 32)"><path d="M8 32q-10-4-6 0 4 4 6 0z" fill="#ffb02e"/><path d="M12 32L2 22l14 4zM12 32L2 42l14-4z" fill="#e0432f" stroke="#1a2548" stroke-width="2" stroke-linejoin="round"/><path d="M60 32Q44 16 14 24v16q30 8 46-8z" fill="#f4f6ff" stroke="#1a2548" stroke-width="3" stroke-linejoin="round"/><rect x="14" y="24" width="7" height="16" fill="#e0432f"/><circle cx="40" cy="32" r="6" fill="#7ad0ff" stroke="#1a2548" stroke-width="3"/></g></svg>';
 const resume=S.cf?`<span class="cresume">Streak in progress: ${cfF(S.cf.pot)} poo</span>`:'';
 return `<div class="phead marq"><i class="mq a"></i><i class="mq b"></i><i class="mq c"></i><div><h2>Cow Charity</h2><p class="mute">Donate to the non-profit Cow Charity, which thrives off your losses. Every poo you lose makes a very fat cow very happy.</p></div><div class="pnl ${(S.pnl||0)>0?'up':(S.pnl||0)<0?'down':''}" title="Poo won minus poo bet across Coin Flip, Over/Under and Rocket Crash"><small>Total profit / loss</small>${slotHTML(pnlTxt(S.pnl||0),'pnlv')}<span>${(S.pnl||0)>0?'You are up':(S.pnl||0)<0?'The charity is up':'Even so far'}</span></div></div>
 <div class="cbans">${ban('gold','Coin Flip Streak','Call it. Win and your pot grows 1.8x. Greed is free.',coin,S.cf?'Resume':'Min 100 poo','coin')}${ban('felt','Over/Under 7','Two dice. Under, over or lucky 7. Pays up to 5.7x.',dice,'Min 100 poo','ou')}${ban('crash','Rocket Crash','Watch the multiplier climb. Cash out before it explodes. Up to 1000x.',rocket,'Min 100 poo','cr')}${ban('red','Coming soon','You will lose here too.',lock,'Locked','soon','Opens in a later update')}</div>${resume}${donHTML()}`;
}

function cfEl(){return $('#cfm')}
function cfOpen(){
 let m=cfEl();if(!m){m=document.createElement('div');m.id='cfm';document.body.append(m)}
 m.hidden=false;cfPhase=S.cf?'call':'bet';cfCall='';cfBusy=false;cfRot=0;cfPile=S.cf?Math.min(36,4+S.cf.streak*5):0;cfDraw();
}
function cfClose(){if(cfBusy)return;const m=cfEl();if(m)m.hidden=true;render()}
function cfPileHTML(n){let h='';for(let i=0;i<n;i++){const x=(i*37)%92+2,y=(i*13)%34,r=(i*53)%360;h+=`<i style="left:${x}%;bottom:${y}px;transform:rotate(${r}deg);animation-delay:${Math.min(i*20,500)}ms"></i>`}return h}
/* win-streak ladder: seven rungs, 1.8x up to the 3.0x cap. Won rungs tick green, the next flip's rung glows */
function cfLadder(n){
 const top=Math.min(n,6);
 return `<ol class="cfladder" aria-label="Win streak ladder. The next flip pays ${cfM(n).toFixed(1)} times.">${[0,1,2,3,4,5,6].map(i=>`<li class="${i<top?'done':i===top?'now':''}" style="--h:${i}"><b>${cfM(i).toFixed(1)}x</b>${i<top?ico('check'):''}</li>`).join('')}</ol>`;
}
function cfDraw(keepCoin){
 const m=cfEl();if(!m)return;
 const c=S.cf,ph=cfPhase;
 let body='';
 const coinHTML=`<div class="cftoss"><div class="coin" id="cfcoin" data-f="${cfFace}"><div class="face fh"><span>🐮</span><b>HEADS</b></div><div class="face ft"><span>💩</span><b>TAILS</b></div></div></div>`;
 if(ph==='bet'){
  const d=cfSplit(S.poo/10);
  body=`${coinHTML}<div class="cfpanel"><div class="cfl">Your bet<div class="cfbetrow"><input id="cfn" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="${d.n}" aria-label="Bet amount, up to 3 digits"><select id="cfu" aria-label="Bet unit">${CF_U.map((u,i)=>`<option value="${i}"${i===d.i?' selected':''}>${u[0]}</option>`).join('')}</select></div></div>
  <div class="cfq"><button data-cf="q" data-v="min">Min</button><button data-cf="q" data-v="10">10%</button><button data-cf="q" data-v="25">25%</button><button data-cf="q" data-v="50">50%</button><button data-cf="q" data-v="max">All in</button></div>
  <div class="cfinfo" id="cfinfo"></div><button class="go cfgo" data-cf="start" id="cfstart">Place bet and start</button><p class="cfbonus">Streak bonus: each win in a row raises the next payout by <b>+0.2x</b>, up to <b>3.0x</b></p></div>`;
 }else if(ph==='call'||ph==='flip'){
  const m=cfM(c.streak),nextPot=Math.floor(c.pot*m);
  body=`${cfLadder(c.streak)}<div class="cfstats"><div><small>Streak</small><b>${c.streak}${c.streak>=3?' 🔥':''}</b></div><div class="mid"><small>Pot</small><b id="cfpot">${cfF(c.pot)}</b></div><div><small>Win chance</small><b>${cfPct(c.p)}</b></div></div>${coinHTML}
  <p class="cfmsg" id="cfmsg">${ph==='flip'?'Flipping...':c.streak?'Winner! Cash out or push your luck?':'Call it in the air.'}</p>
  <div class="cfcall"><button class="heads" data-cf="call" data-v="H"${ph==='flip'?' disabled':''}>🐮 Heads</button><button class="tails" data-cf="call" data-v="T"${ph==='flip'?' disabled':''}>💩 Tails</button></div>
  <div class="cfnext"><small>Call a side to flip for</small><b>${cfF(nextPot)} poo</b><span>${m.toFixed(1)}x${c.streak?' streak bonus'+(m>=3?' (max)':''):''}</span></div>
  ${c.streak?`<button class="cfcash" data-cf="cash"${ph==='flip'?' disabled':''}>Cash out ${cfF(c.pot)} poo</button>`:''}`;
 }else if(ph==='lost'){
  body=`${coinHTML}<p class="cfmsg lose">Lost! The Cow Charity thanks you for your generous donation.</p><div class="cfcall"><button class="go" data-cf="again">Donate more</button><button data-cf="close">Walk away</button></div>`;
 }else if(ph==='cashed'){
  body=`${coinHTML}<p class="cfmsg win">Cashed out! Your poo has been banked.</p><div class="cfcall"><button class="go" data-cf="again">Play again</button><button data-cf="close">Done</button></div>`;
 }
 m.innerHTML=`<div class="cfbox ${ph==='lost'?'bad':''}"><div class="cflights"><span></span><span></span><span></span><span></span><span></span></div><header><h2>Coin Flip Streak</h2><button class="x" data-cf="close" aria-label="Close"${cfBusy?' disabled':''}>✕</button></header><div class="cfbal"><span>Poo</span>${slotHTML(cfF(S.poo),'cfbal')}</div><div class="cfbody">${body}</div><div class="cfpile" id="cfpile">${cfPileHTML(cfPile)}</div></div>`;
 if(ph==='bet')cfInfo();
}
function cfInfo(){
 const i=$('#cfn'),o=$('#cfinfo'),b=$('#cfstart');if(!i||!o)return;
 const bet=cfBet(),ok=bet>=CF_MIN&&bet<=Math.floor(S.poo),p=cfP(Math.max(bet,0),S.poo);
 o.innerHTML=`<div><small>Win chance</small><b>${cfPct(p)}</b></div><div><small>Win pays</small><b>1.8x</b></div><div><small>You'd get</small><b>${cfF(Math.floor(bet*CF_MULT)||0)}</b></div>`;
 b.disabled=!ok;b.textContent=!bet||bet<CF_MIN?'Minimum bet is 100 poo':bet>Math.floor(S.poo)?'Not enough poo':'Place bet and start';
}
function cfStart(){
 const bet=cfBet();
 if(S.cf||bet<CF_MIN||bet>Math.floor(S.poo))return;
 const p=cfP(bet,S.poo);
 const big=cfHalf(bet);S.poo-=bet;S.cf={bet,p,pot:bet,streak:0,big};save();top_();sfx('coins');
 cfPhase='call';cfPile=4;cfDraw();
}
function cfFlip(call){
 const c=S.cf;if(!c||cfBusy)return;
 const win=Math.random()<c.p;
 /* resolve and save BEFORE the animation so nothing can be undone */
 if(win){c.pot=Math.floor(c.pot*cfM(c.streak));c.streak++;if(c.big)S.cfBest=Math.max(S.cfBest||0,c.streak)}else{donPush({g:'cf',w:0,bet:c.bet,pay:0,d:'Lost on flip '+(c.streak+1),x:c.streak?'Could have cashed out '+cfF(c.pot):''});S.cf=null}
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
 S.poo+=c.pot;donPush({g:'cf',w:1,bet:c.bet,pay:c.pot,d:'Cashed out after '+c.streak+' win'+(c.streak>1?'s':'')+' ('+(c.pot/c.bet).toFixed(1)+'x)'});S.cf=null;save();top_();try{sfx('coins')}catch(e){}
 cfPhase='cashed';cfPile=40;cfDraw();
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-cf]');if(!t||t.disabled)return;
 const a=t.dataset.cf;
 if(a==='coin')cfOpen();
 else if(a==='soon')toast('Locked. The cows are still planning how to take your money.');
 else if(a==='close')cfClose();
 else if(a==='q'){const v=t.dataset.v,w=Math.floor(S.poo),amt=v==='min'?CF_MIN:v==='max'?w:w*(+v)/100,d=cfSplit(amt);$('#cfn').value=d.n;$('#cfu').value=d.i;cfInfo()}
 else if(a==='start')cfStart();
 else if(a==='call')cfFlip(t.dataset.v);
 else if(a==='cash')cfCash();
 else if(a==='again'){cfPhase=S.cf?'call':'bet';cfPile=0;cfDraw()}
});
document.addEventListener('input',e=>{if(e.target.id==='cfn'){e.target.value=e.target.value.replace(/\D/g,'').slice(0,3);cfInfo()}});
document.addEventListener('change',e=>{if(e.target.id==='cfu')cfInfo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cfEl()&&!cfEl().hidden)cfClose()});
setInterval(()=>{const m=cfEl();if(!m||m.hidden)return;const b=$('#cfbal');slotSet(b,cfF(S.poo));if(cfPhase==='bet')cfInfo()},500);
