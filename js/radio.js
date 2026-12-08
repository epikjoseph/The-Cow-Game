/* Cow FM: popup radio docked bottom-right. Engine (musNext, musPrev, musToggle, musFav, musSetCategory) is in audio.js */
(()=>{
const I={
 prev:'<svg viewBox="0 0 24 24"><path d="M6 5h2.4v14H6zM20 5v14L9.5 12z" fill="currentColor"/></svg>',
 next:'<svg viewBox="0 0 24 24"><path d="M15.6 5H18v14h-2.4zM4 5v14l10.5-7z" fill="currentColor"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z" fill="currentColor"/></svg>',
 heart:'<svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15 3.5 8.9C3.5 6.2 5.6 4.3 8 4.3c1.7 0 3.2.9 4 2.3.8-1.4 2.3-2.3 4-2.3 2.4 0 4.5 1.9 4.5 4.6 0 6.1-8.5 11.6-8.5 11.6z" fill="currentColor"/></svg>',
 vol:'<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15 9a4.5 4.5 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
};
const btn=document.createElement('button');btn.id='radioBtn';btn.type='button';btn.setAttribute('aria-label','Open radio');btn.innerHTML='<i></i><i></i><i></i><span>Radio</span>';
const el=document.createElement('section');el.id='radio';el.hidden=true;el.setAttribute('aria-label','Cow FM radio');
el.innerHTML=`<header><b>COW FM</b><span class="rd-dots"><i></i><i></i><i></i></span><button type="button" class="rd-x" aria-label="Close radio">&times;</button></header>
<div class="rd-lcd"><div class="rd-vis">${'<i></i>'.repeat(9)}</div><div class="rd-txt"><div class="rd-name"><span>Loading&hellip;</span></div><div class="rd-sub"><em class="rd-cat">MIX</em><em class="rd-fv" hidden>&hearts; FAV</em></div></div><div class="rd-time"><b>-0:00</b><small>0:00</small></div></div>
<input id="rdSeek" class="rd-seek" type="range" min="0" max="1000" value="0" aria-label="Seek">
<div class="rd-ctl"><button type="button" data-r="prev" aria-label="Previous song">${I.prev}</button><button type="button" data-r="play" class="rd-play" aria-label="Play or pause">${I.play}</button><button type="button" data-r="next" aria-label="Next song">${I.next}</button><button type="button" data-r="fav" class="rd-heart" aria-label="Favourite" title="Favourites play 3x as often">${I.heart}</button>
<select id="rdCat" aria-label="Music type"><option value="all">Mix</option><option value="ambient">Ambient</option><option value="edm">EDM</option><option value="fav">Favourites</option></select></div>
<label class="rd-vol">${I.vol}<input id="musvol" type="range" min="0" max="100" value="${Math.round(musVol*100)}" aria-label="Volume"></label>`;
document.body.append(btn,el);
const q=s=>el.querySelector(s),seek=q('#rdSeek'),vol=q('#musvol');vol.addEventListener('input',()=>vol.style.setProperty('--p',vol.value+'%'));let drag=false,open=false,locked=false;
try{open=localStorage.getItem('cowRadio')==='1'}catch(e){}
const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function setOpen(o){open=o;el.hidden=!o;btn.classList.toggle('on',o);try{localStorage.setItem('cowRadio',o?'1':'0')}catch(e){}if(o)radioSync()}
window.radioSync=function(k){
 if(locked&&k!=='lock')return;      // frozen while the Dungeon tab is open
 const playing=musOn&&mus&&!mus.paused;
 btn.classList.toggle('playing',!!playing);
 if(!open)return;
 const d=mus&&isFinite(mus.duration)?mus.duration:0,t=mus?mus.currentTime:0;
 q('.rd-time b').textContent='-'+fmt(d?d-t:0);q('.rd-time small').textContent=fmt(d);
 if(!drag)seek.value=d?Math.round(t/d*1000):0;
 seek.style.setProperty('--p',(seek.value/10)+'%');
 vol.style.setProperty('--p',vol.value+'%');
 if(k==='t')return;
 el.classList.toggle('playing',!!playing);
 q('[data-r=play]').innerHTML=playing?I.pause:I.play;
 const n=q('.rd-name span'),nm=cur?cur.name:'Loading…';
 if(n.textContent!==nm){n.textContent=nm;n.classList.remove('mq')}
 n.classList.toggle('mq',n.scrollWidth>n.parentNode.clientWidth);
 const f=cur&&favs.includes(cur.id);
 q('.rd-heart').classList.toggle('on',!!f);q('.rd-fv').hidden=!f;
 q('.rd-cat').textContent=cur&&cur.cat?cur.cat.toUpperCase():'MIX';
 q('#rdCat').value=musCat;
};
btn.onclick=()=>setOpen(!open);
q('.rd-x').onclick=()=>setOpen(false);
el.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;const r=b.dataset.r;
 if(r==='play')musToggle();
 if(r==='next'){musOn=true;musSave();musNext()}
 if(r==='prev'){musOn=true;musSave();musPrev()}
 if(r==='fav')musFav()});
q('#rdCat').onchange=e=>musSetCategory(e.target.value);
seek.addEventListener('input',()=>{drag=true;seek.style.setProperty('--p',(seek.value/10)+'%')});
seek.addEventListener('change',()=>{drag=false;if(mus&&isFinite(mus.duration))mus.currentTime=seek.value/1000*mus.duration});
addEventListener('keydown',e=>{if(e.key==='Escape'&&open&&!document.querySelector('#info:not([hidden])'))setOpen(false)});
setOpen(open);
/* the radio never plays on the Dungeon tab: the song pauses, every control is greyed and frozen, and it picks up again when you leave */
const lockUI=on=>{el.classList.toggle('locked',on);btn.classList.toggle('locked',on);el.querySelectorAll('button:not(.rd-x),input,select').forEach(c=>c.disabled=on)};
setInterval(()=>{const L=typeof tab!=='undefined'&&tab==='Dungeon';if(L===locked)return;
 if(L){if(mus)mus.pause();lockUI(true);locked=true;radioSync('lock')}
 else{locked=false;lockUI(false);if(musOn&&cur)musPlay();radioSync()}
},150);
})();
