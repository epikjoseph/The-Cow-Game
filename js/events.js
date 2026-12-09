try{if(localStorage.getItem('cowFxOff')==='1')document.body.classList.add('fxoff')}catch(e){}
let lastScoop=0;
document.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()});
document.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.tab){if(tab==='Farm'&&t.dataset.tab!=='Farm')S.achNew=[];tab=t.dataset.tab;confirmWhat='';sellId='';render();ambSync();return}
 const a=t.dataset.act,x=t.dataset.arg;if(!a)return;tick();
 if(a==='scoop'){const n=performance.now();if(n-lastScoop<120)return;lastScoop=n;earn(Math.max(1,rate()*.05));save();refresh();return}
 if(a==='up'&&S.poo>=upCost(x)){S.poo-=upCost(x);S.cows[x].lv++;sfx('shine',{solo:1})}
 if(a==='up10'&&S.poo>=upCost10(x)){S.poo-=upCost10(x);S.cows[x].lv+=10;sfx('shine',{solo:1})}
 if(a==='barn'&&S.tier<49&&S.poo>=PRICE[S.tier+1]){S.poo-=PRICE[++S.tier];sfx('hammer',{solo:1})}
 if(a==='upn'&&S.poo>=upCostN(x,upAmt)){S.poo-=upCostN(x,upAmt);S.cows[x].lv+=upAmt;sfx('shine',{solo:1})}
 if(a==='amt')upAmt=+x;
 if(a==='move'){const i=S.barn.indexOf(x);if(i>=0)S.barn.splice(i,1);else if(S.barn.length<CAP[S.tier]){S.barn.push(x);sortBarn()}}
 if(a==='best')S.barn=best().slice(0,CAP[S.tier]);
 if(a==='pull'){pull(x);tab='Pulls';if(lastPulls.length)playReel(x,lastPulls.slice())}
 if(a==='pclaim'){const g=pclaim(x);if(g)playReel(g,lastPulls.slice())}
 if(a==='raid')raid(x);
 if(a==='pick')picked=x;
 if(a==='guard')S.guard=S.guard===x?'':x;
 if(a==='buy')buy(x);
 if(a==='def')resolve(x);
 if(a==='crash')crashTake(x==='1');
 if(a==='balloon')S.balloon=1;
 if(a==='lock')lockBarn();
 if(a==='moo2'&&e.detail>0)return;
 if(a==='achf'){achFilter=x}
 if(a==='moo'||a==='imp'){confirmWhat=a;keepSel=[]}
 if(a==='cancel'){confirmWhat='';sellId=''}
 if(a==='sell')sellId=x;
 if(a==='sell2'){sellCow(x);sellId=''}
 if(a==='keep'){const i=keepSel.indexOf(x);if(i>=0)keepSel.splice(i,1);else if(keepSel.length<2)keepSel.push(x)}
 if(a==='cloud'&&!S.cloud&&S.poo>=CLOUDP){S.poo-=CLOUDP;S.cloud=1;nextHw=0;toast('The Cloud Highway is open!')}
 if(a==='bview'){beltView=x==='belt'||x==='field'?x:beltView==='belt'?'field':'belt';try{localStorage.setItem('cowBeltView',beltView)}catch(e){}}
 if(a==='mus'){musOn=!musOn;musSave();if(musOn)musPlay();else if(mus)mus.pause()}
 if(a==='theme'){setTheme(x);return}
 if(a==='amb'){ambOn=!ambOn;try{localStorage.setItem('cowAmb',ambOn?'1':'0')}catch(e){}ambSync()}
 if(a==='fx'){const on=document.body.classList.toggle('fxoff');try{localStorage.setItem('cowFxOff',on?'1':'0')}catch(e){}}
 if(a==='snd'){sndOn=!sndOn;try{localStorage.setItem('cowSnd',sndOn?'1':'0')}catch(e){}}
 if(a==='moo2'){if(bellsNow()>=1){blackHole(()=>{mooving();confirmWhat='';achCheck();save();render()});return}mooving();confirmWhat=''}
 if(a==='export'){save();$('#out').value=btoa(JSON.stringify(S));return}
 if(a==='copy'){const o=$('#out');if(!o.value)o.value=btoa(JSON.stringify(S));const fail=()=>{o.select();toast('Press and hold or Ctrl+C to copy the selected code.')};navigator.clipboard?navigator.clipboard.writeText(o.value).then(()=>toast('Save code copied'),fail):fail();return}
 if(a==='imp2'){confirmWhat='';attack=null;showAttack();try{S=load(atob($('#in').value.trim()));S.last=Math.min(S.last,Date.now());lastPulls=[];tick();toast('Save imported');$('#in').value=''}catch(err){toast('That code is not a valid save. Copy the whole code and try again.')}}
 achCheck();save();render();
});

/* hold to confirm the Great Moo-ving: a mouse or touch click is ignored, a 0.9s hold (or Enter) goes through */
(()=>{let tm=0;const stop=()=>{clearTimeout(tm);tm=0;document.querySelectorAll('button.hold').forEach(b=>b.classList.remove('holding'))};
 document.addEventListener('pointerdown',e=>{const b=e.target.closest('button.hold');if(!b||b.disabled)return;b.classList.add('holding');tm=setTimeout(()=>{tm=0;document.querySelector('button.hold')?.click()},900)});
 ['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,e=>{if(tm&&(t!=='pointerleave'||e.target.closest?.('button.hold')))stop()},true));
 document.addEventListener('contextmenu',e=>{if(e.target.closest('button.hold'))e.preventDefault()});
})();
