/* remember which sections the player folded away */
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.sec;if(k&&e.target.isConnected)infoShut[k]=!e.target.open},true);
let pieT;
function schedulePie(){setTimeout(()=>{if(!document.hidden&&!pullBusy&&rate()>0){const p=$('#pie');p.style.left=(10+Math.random()*80)+'%';p.style.top=(12+Math.random()*76)+'%';p.hidden=false;pieT=setTimeout(()=>$('#pie').hidden=true,20000)}schedulePie()},(180+Math.random()*300)*1000)}
$('#pie').onclick=()=>{sfx('pie');const n=rate()*600;earn(n);S.pies=(S.pies||0)+1;achCheck();$('#pie').hidden=true;clearTimeout(pieT);toast('+'+fmt(n)+' poo');save();refresh()};
try{const t=localStorage.getItem(KEY);if(t)S=load(t)}catch(e){storageOK=false}
const got=tick();achCheck();render();if(got>=1)toast('While you were away your cows made '+fmt(got)+' poo.');
let sig='';
for(const ev of ['pointerdown','keydown','scroll','pointermove'])addEventListener(ev,()=>lastInput=Date.now(),{passive:true});
setInterval(()=>{if(document.hidden){if(attack){attack=null;showAttack()}return}
 if(beltTick()&&tab==='Conveyor'){$('#bc').innerHTML=beltHTML();if($('#hc'))$('#hc').innerHTML=beltHTML(1);if($('#cbc'))$('#cbc').innerHTML=beltHTML('cb')};
 document.querySelectorAll('[data-until]').forEach(e=>e.textContent=Math.max(0,Math.ceil((e.dataset.until-Date.now())/1000)));
 attackTick()},500);
setInterval(()=>{tick();const s=Object.values(S.cows).map(c=>c.st).join('')+day(Date.now());if(sig&&s!==sig&&tab!=='Farm'&&tab!=='Conveyor'&&tab!=='Settings')render();sig=s;if(achCheck()&&tab==='Farm')render();refresh();save()},1000);
addEventListener('pagehide',save);schedulePie();
