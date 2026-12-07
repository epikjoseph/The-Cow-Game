/* Sound effects live in sounds/. They follow the "Sound effects" toggle; ambience has its own toggle. */
const SFX={
 hammer:['sounds/hammering.wav',.8],shine:['sounds/shine.wav',.55],juicy:['sounds/juicy.wav',.9],lessJuicy:['sounds/less_juicy.mp3',.8],
 moo1:['sounds/moo1.mp3',.8],moo2:['sounds/moo2.mp3',.3],pie:['sounds/pie.mp3',.9],plop:['sounds/plop1.wav',.7],
 pull:['sounds/pull.mp3',.5],pullEpic:['sounds/pull.mp3',.5],whoosh:['sounds/whoosh.mp3',.9],
 cash:['sounds/cash_register.mp3',.8],coins:['sounds/coins.mp3',.8],victory:['sounds/victory_royale.mp3',.8],
 /* ---- Dungeon sounds still to be recorded. Entry = [file, volume, fallback]. Until a name is listed in SFX_ADDED below, the fallback (an existing sound, pitched/quietened) plays instead,
    so nothing is silent and no missing file is ever requested. Drop the file in sounds/, add its name to SFX_ADDED, done. ---- */
 dgHitLight:['sounds/dg_hit_light.wav',.7,{s:'plop',rate:1}],dgHitHeavy:['sounds/dg_hit_heavy.wav',.9,{s:'hammer',rate:.75,vol:.8}],dgCrit:['sounds/dg_crit.wav',1,{s:'hammer',rate:.6,vol:1}],
 dgCowHurt:['sounds/dg_cow_hurt.wav',.6,{s:'moo2',rate:1.5,vol:2}],dgFoeDown:['sounds/dg_foe_down.wav',.8,{s:'plop',rate:.55,vol:1.1}],dgCowFaint:['sounds/dg_cow_faint.wav',.8,{s:'moo1',rate:.65,vol:.8}],
 dgAbility:['sounds/dg_ability.wav',.7,{s:'whoosh',rate:1.15,vol:.6}],dgWindup:['sounds/dg_windup.wav',.7,{s:'whoosh',rate:.6,vol:.7}],dgInterrupt:['sounds/dg_interrupt.wav',.8,{s:'hammer',rate:1.8,vol:.6}],
 dgBurn:['sounds/dg_burn.wav',.6,{s:'lessJuicy',rate:1.3,vol:.7}],dgChill:['sounds/dg_chill.wav',.6,{s:'shine',rate:1.7,vol:.5}],dgShock:['sounds/dg_shock.wav',.6,{s:'shine',rate:2.3,vol:.5}],
 dgPoison:['sounds/dg_poison.wav',.6,{s:'juicy',rate:1.3,vol:.6}],dgSoak:['sounds/dg_soak.wav',.6,{s:'juicy',rate:.9,vol:.5}],dgStun:['sounds/dg_stun.wav',.7,{s:'hammer',rate:1.5,vol:.5}],
 dgSleep:['sounds/dg_sleep.wav',.5,{s:'shine',rate:.6,vol:.4}],dgWeaken:['sounds/dg_weaken.wav',.5,{s:'lessJuicy',rate:.7,vol:.6}],
 dgShield:['sounds/dg_shield_up.wav',.6,{s:'shine',rate:.85,vol:.55}],dgBlock:['sounds/dg_block.wav',.7,{s:'hammer',rate:1.25,vol:.5}],dgHeal:['sounds/dg_heal.wav',.6,{s:'shine',rate:1.25,vol:.5}],
 dgCombo:['sounds/dg_combo.wav',.9,{s:'shine',rate:1,vol:.9}],dgRally:['sounds/dg_rally.wav',.8,{s:'moo1',rate:1.1,vol:.8}],dgFocus:['sounds/dg_focus.wav',.7,{s:'whoosh',rate:1.6,vol:.6}],
 dgFightStart:['sounds/dg_fight_start.wav',.8,{s:'whoosh',rate:.7,vol:.8}],dgBoss:['sounds/dg_boss_intro.wav',1,{s:'hammer',rate:.5,vol:1}],dgDefeat:['sounds/dg_defeat.wav',.9,{s:'moo1',rate:.5,vol:.9}],
 dgRelic:['sounds/dg_relic.wav',.8,{s:'shine',rate:1,vol:1}],dgShopOpen:['sounds/dg_shop_open.wav',.7,{s:'coins',rate:1.2,vol:.5}],dgClover:['sounds/dg_clover.wav',.7,{s:'coins',rate:1.4,vol:.5}],
 dgStep:['sounds/dg_step.wav',.6,{s:'whoosh',rate:.8,vol:.5}]
};
const SFX_ADDED=new Set([]);   // names from the list above whose real file now exists in sounds/, e.g. new Set(['dgHitHeavy','dgCowHurt'])
const sfxBase={},sfxLast={},sfxLive={};
const sfxEl=n=>sfxBase[n]||(sfxBase[n]=Object.assign(new Audio(SFX[n][0]),{preload:'auto'}));
function sfx(n,o={}){
 if(!sndOn||!SFX[n])return null;
 const now=performance.now();if(o.gap&&now-(sfxLast[n]||0)<o.gap)return null;sfxLast[n]=now;
 const fb=SFX[n][2];
 if(fb&&!SFX_ADDED.has(n)){const o2=Object.assign({},o);delete o2.gap;o2.rate=(o.rate||1)*(fb.rate||1);o2.vol=(o.vol==null?1:o.vol)*(fb.vol||1);return sfx(fb.s,o2)}
 try{
  const a=sfxEl(n).cloneNode(true);a.volume=Math.min(1,(o.vol==null?1:o.vol)*SFX[n][1]);
  if(o.rate){a.preservesPitch=a.mozPreservesPitch=a.webkitPreservesPitch=!!o.keepPitch;a.playbackRate=o.rate}
  if(o.solo){const p=sfxLive[n];if(p)p.pause();sfxLive[n]=a}
  const p=a.play();if(p&&p.catch)p.catch(()=>{});return a;
 }catch(e){return null}
}
function sfxStop(a,ms){
 if(!a)return;const v=a.volume,t0=performance.now(),d=ms||180;
 const f=()=>{const k=(performance.now()-t0)/d;if(k>=1){a.pause();return}a.volume=Math.max(0,v*(1-k));requestAnimationFrame(f)};f();
}
const moo=()=>sfx(Math.random()<.5?'moo1':'moo2',{gap:350});
const plop=()=>sfx('plop',{gap:70,rate:.9+Math.random()*.25});
(function mooLoop(){setTimeout(()=>{if(tab==='Barn'&&!document.hidden&&!pullBusy)moo();mooLoop()},30000+Math.random()*30000)})();

/* ambience: day and night loops that follow the sky on the farm */
let ambOn=true,amb=null,ambKind='',ambFade=0,ambGo=false;let ambVol=.5;
try{ambOn=localStorage.getItem('cowAmb')!=='0';const v=parseFloat(localStorage.getItem('cowAmbVol'));if(v>=0&&v<=1)ambVol=v}catch(e){}
const AMBVOL=()=>ambVol*.7;
const isNight=()=>((Date.now()+farmShift)%(PHASE*2))>=PHASE;
function ambVolume(){if(amb&&!ambFade)amb.volume=ambOn?AMBVOL()*(pullBusy?.35:1):0}
function ambSync(){
 if(!ambOn||!ambGo||document.hidden||tab!=='Barn'){if(amb)amb.pause();return}
 const k=isNight()?'night':'day';
 if(!amb){amb=new Audio();amb.loop=true}
 if(ambKind!==k){ambKind=k;amb.src=k==='night'?'sounds/night_ambience.mp3':'sounds/day_ambience.mp3';amb.volume=0;const t0=performance.now();clearInterval(ambFade);ambFade=setInterval(()=>{const f=Math.min(1,(performance.now()-t0)/2000);amb.volume=AMBVOL()*f*(pullBusy?.35:1);if(f>=1){clearInterval(ambFade);ambFade=0;ambVolume()}},60)}
 ambVolume();if(amb.paused){const p=amb.play();if(p&&p.catch)p.catch(()=>{})}
}
document.addEventListener('pointerdown',()=>{ambGo=true;ambSync()},{once:true});
document.addEventListener('visibilitychange',ambSync);
setInterval(ambSync,2000);

/* Great Moo-ving: the screen spins into a black hole, the reset happens inside it, then everything spins back out */
function blackHole(cb){
 sfx('whoosh');
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){cb();return}
 const root=document.documentElement,cx=innerWidth/2,cy=innerHeight/2;
 const kids=()=>[...document.body.children].filter(e=>!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)&&!e.hidden&&e.id!=='hole'&&e.id!=='atip');
 const hole=document.createElement('div');hole.id='hole';hole.innerHTML='<i class="hd"></i><i class="hc"></i>';document.body.append(hole);
 root.style.overflow='hidden';
 const spin=(el,from,to,dur,ease)=>{const r=el.getBoundingClientRect();el.style.transformOrigin=(cx-r.left)+'px '+(cy-r.top)+'px';return el.animate([from,to],{duration:dur,easing:ease,fill:'forwards'})};
 const IN=1700,OUT=800;
 let anims=kids().map(el=>spin(el,{transform:'rotate(0) scale(1)',opacity:1},{transform:'rotate(720deg) scale(.02)',opacity:.25},IN,'cubic-bezier(.55,0,.9,.55)'));
 hole.animate([{background:'rgba(0,0,0,0)'},{background:'rgba(0,0,0,.94)'}],{duration:IN,easing:'ease-in',fill:'forwards'});
 hole.querySelector('.hc').animate([{width:'0',height:'0'},{width:'30vmin',height:'30vmin'}],{duration:IN,easing:'cubic-bezier(.4,0,.9,.6)',fill:'forwards'});
 hole.querySelector('.hd').animate([{opacity:0,transform:'scale(.2) rotate(0)'},{opacity:1,transform:'scale(1) rotate(900deg)'}],{duration:IN,easing:'ease-in',fill:'forwards'});
 setTimeout(()=>{
  anims.forEach(a=>a.cancel());
  try{cb()}catch(e){console.error(e)}
  anims=kids().map(el=>spin(el,{transform:'rotate(-540deg) scale(.02)',opacity:0},{transform:'rotate(0) scale(1)',opacity:1},OUT,'cubic-bezier(.1,.7,.2,1)'));
  hole.animate([{opacity:1},{opacity:0}],{duration:OUT,easing:'ease-out',fill:'forwards'});
  setTimeout(()=>{anims.forEach(a=>a.cancel());kids().forEach(el=>el.style.transformOrigin='');hole.remove();root.style.overflow=''},OUT+60);
 },IN);
}
document.addEventListener('input',e=>{if(e.target.id!=='ambvol')return;ambVol=e.target.value/100;try{localStorage.setItem('cowAmbVol',String(ambVol))}catch(x){}ambVolume();if(ambOn)ambSync()});
