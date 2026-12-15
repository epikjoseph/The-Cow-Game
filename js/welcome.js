/* First-time player welcome popup. Shows once per player (remembered in the save as S.intro,
   so it also stays dismissed on other devices once cloud saves sync).
   Edit the text in WELCOME below. */
const WELCOME={
  wait:5,   // seconds the buttons stay greyed out so new players read the popup (0 = off)
  title:'Welcome to The Cow Game!',
  intro:'Collect cows, let them make poo, and build the best farm around.',
  steps:[
    ['Your cows work for you','Cows in your barn make poo all the time, even while you are away (up to 3 hours).'],
    ['Spend poo to grow','Level up cows to make more poo, and upgrade your barn to fit more of them.'],
    ['Pull for new cows','Cows come in six rarities, Common up to Mythic. Duplicates add stars, which boost a cow even more. The last stars on a Mythic take more than one duplicate.'],
    ['Grow your barn to unlock more','Bigger barns open Charity, the Conveyor, the Dungeon and Raids. Locked tabs show the barn level they need.']
  ],
  cloudTitle:'Save your farm',
  cloudSteps:['Tap the gear icon to open Settings.','Find the Cloud save panel.','Tap Link Google account and sign in.'],
  cloudNote:'Without this, clearing your browser data can erase your farm. Linking also lets you play on other devices.'
};

/* true only for a brand-new game that has never seen the popup */
function welcomeNeeded(s){return !s.intro&&!(s.pulls>0)&&!Object.keys(s.cows||{}).length}

let welcomeLocked=false,welcomeTimer=0,welcomeLeft=0,welcomeAv=Math.floor(Math.random()*25);
/* name and profile picture: chosen once. The name cannot be changed later (only an admin can rename a bad one). */
const named=()=>!!(S.ranked&&S.ranked.nameSet);
/* no name box on screen = the player already has a name (guide reopened from Settings) */
const nameOk=()=>{const el=document.getElementById('welcomeName');return el?rkClean(el.value).length>=2:named()};
function nameStepHTML(){
  return `<div style="margin:0 0 12px;border:2px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--card)">
    <b>Choose your farmer name and picture</b>
    <div style="display:flex;gap:10px;align-items:center;margin:8px 0"><span id="welcomeAvBig" style="flex:none;width:56px;height:56px">${avatarSVG(welcomeAv)}</span>
    <input id="welcomeName" type="text" maxlength="16" placeholder="Your name (2 to 16 letters)" autocomplete="off" style="flex:1;min-width:0;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid var(--line);background:var(--well,#fff);color:var(--fg);font:inherit"></div>
    <div class="avpick" role="group" aria-label="Profile picture">${AVATARS.map((_,i)=>`<button type="button" data-av="${i}" aria-pressed="${i===welcomeAv}" aria-label="Picture ${i+1}">${avatarSVG(i)}</button>`).join('')}</div>
    <p style="margin:8px 0 0;font-size:13px;color:var(--mute)">Your name shows on the Ranked leaderboard and <b>cannot be changed later</b>. Keep it friendly: an admin can change any name that is rude or offensive.</p></div>`;
}
function nameGate(){
  const d=document.getElementById('welcomeDlg');if(!d)return;
  const ok=nameOk(),note=d.querySelector('#welcomeWait');
  d.querySelectorAll('button[data-welcome]').forEach(b=>{const off=welcomeLeft>0||!ok;b.disabled=off;b.style.opacity=off?'.45':'';b.style.cursor=off?'not-allowed':''});
  if(note&&welcomeLeft<=0)note.textContent=ok?'':'Type a name with at least 2 letters or digits to continue.';
}
function nameSave(){
  const el=document.getElementById('welcomeName');if(!el)return;
  const r=rkState();r.name=rkClean(el.value);r.avatar=welcomeAv;r.nameSet=1;
  try{save();rkPublish()}catch(e){}
}
/* players from before names existed: ask once */
function nameOnlyShow(){
  if(document.getElementById('welcomeDlg'))return;
  const d=document.createElement('div');d.id='welcomeDlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.style.cssText='position:fixed;inset:0;z-index:9990;background:#000b;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  d.innerHTML=`<div style="background:var(--bg);color:var(--fg);border:3px solid var(--line);border-radius:18px;max-width:480px;width:100%;padding:18px;max-height:92vh;overflow:auto;box-shadow:0 10px 40px #0008">
    <h2 style="margin:0 0 8px;font-family:var(--disp)">Pick your farmer name</h2>${nameStepHTML()}
    <div class="row"><button data-welcome="close" class="go" id="welcomeGo">Save</button></div><p id="welcomeWait" style="margin:10px 0 0;font-size:13px;color:var(--mute)"></p></div>`;
  document.body.appendChild(d);welcomeLeft=0;nameGate();
}
function welcomeLock(d,secs){
  const bs=[...d.querySelectorAll('button[data-welcome]')],note=d.querySelector('#welcomeWait');
  welcomeLeft=secs;welcomeLocked=true;
  const paint=()=>{
    const left=welcomeLeft;
    bs.forEach(b=>{b.textContent=b.dataset.label+(left>0?' ('+left+')':'')});
    if(note)note.textContent=left>0?'Take a moment to read this. The buttons unlock in '+left+' second'+(left===1?'':'s')+'.':'';
    nameGate();
  };
  bs.forEach(b=>{b.dataset.label=b.textContent;b.disabled=true;b.style.opacity='.45';b.style.cursor='not-allowed'});
  paint();
  clearInterval(welcomeTimer);
  welcomeTimer=setInterval(()=>{
    if(!document.getElementById('welcomeDlg')){clearInterval(welcomeTimer);welcomeLocked=false;return}  // closed by something else
    welcomeLeft--;
    if(welcomeLeft<=0){
      clearInterval(welcomeTimer);welcomeLocked=false;
      paint();const p=d.querySelector('#welcomeGo');if(p&&p.focus)p.focus();
      return;
    }
    paint();
  },1000);
}

function welcomeClose(){
  clearInterval(welcomeTimer);welcomeLocked=false;
  const d=document.getElementById('welcomeDlg');if(d)d.remove();
  document.removeEventListener('keydown',welcomeKey);
  if(!S.intro){S.intro=1;try{save()}catch(e){}}
}
function welcomeKey(e){if(e.key==='Escape'&&!welcomeLocked&&nameOk()){nameSave();welcomeClose()}}

function welcomeShow(force){
  if(document.getElementById('welcomeDlg'))return;
  const free=S.free||0;
  const d=document.createElement('div');d.id='welcomeDlg';
  d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','welcomeT');
  d.style.cssText='position:fixed;inset:0;z-index:9990;background:#000b;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  d.innerHTML=`<div style="background:var(--bg);color:var(--fg);border:3px solid var(--line);border-radius:18px;max-width:480px;width:100%;padding:18px;max-height:92vh;overflow:auto;box-shadow:0 10px 40px #0008">
    <h2 id="welcomeT" style="margin:0 0 4px;font-family:var(--disp)">${esc(WELCOME.title)}</h2>
    <p style="margin:0 0 12px;color:var(--mute)">${esc(WELCOME.intro)}</p>${named()?'':nameStepHTML()}
    <ol style="list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:8px">
      ${WELCOME.steps.map((s,i)=>`<li style="display:flex;gap:10px;align-items:flex-start;background:var(--card);border:2px solid var(--line);border-radius:12px;padding:9px 10px"><span aria-hidden="true" style="flex:none;width:26px;height:26px;border-radius:50%;background:#f2b134;color:#1d1206;font-weight:800;display:flex;align-items:center;justify-content:center">${i+1}</span><span><b>${esc(s[0])}</b><br><span style="color:var(--mute)">${esc(s[1])}</span></span></li>`).join('')}
    </ol>
    <p style="margin:0 0 12px">Want to know everything? <a href="${GUIDE_URL}" target="_blank" rel="noopener" style="color:var(--infotx);font-weight:800;text-decoration:underline">Read the full game guide</a> (opens in a new tab).</p>
    <div style="margin:0 0 14px;border:2px solid #f2b134;border-radius:12px;padding:10px 12px;background:var(--card)"><b>${esc(WELCOME.cloudTitle)}</b><ol style="margin:6px 0 6px;padding-left:20px">${WELCOME.cloudSteps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol><span style="font-size:13px;color:var(--mute)">${esc(WELCOME.cloudNote)}</span></div>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap">
      ${free?`<button data-welcome="pulls" class="go" id="welcomeGo">Open my ${free} free pull${free===1?'':'s'}</button>`:''}
      <button data-welcome="settings">Take me to Settings</button>
      <button data-welcome="close" class="${free?'ghost':'go'}"${free?'':' id="welcomeGo"'}>${free?(named()?'Close':'Maybe later'):'Let’s go'}</button>
    </div><p id="welcomeWait" style="margin:10px 0 0;font-size:13px;color:var(--mute)"></p></div>`;
  document.body.appendChild(d);
  document.addEventListener('keydown',welcomeKey);
  const box=d.firstElementChild;if(box){box.setAttribute('tabindex','-1');if(box.focus)box.focus()}
  if(!force&&WELCOME.wait>0)welcomeLock(d,WELCOME.wait);
  else{welcomeLocked=false;welcomeLeft=0;nameGate()}
}

document.addEventListener('input',e=>{if(e.target.id==='welcomeName')nameGate()});
document.addEventListener('click',e=>{
  const v=e.target.closest('#welcomeDlg button[data-av]');
  if(v){welcomeAv=+v.dataset.av;document.querySelectorAll('#welcomeDlg button[data-av]').forEach(x=>x.setAttribute('aria-pressed',x===v));const g=document.getElementById('welcomeAvBig');if(g)g.innerHTML=avatarSVG(welcomeAv);return}
  const b=e.target.closest('button[data-welcome]');if(!b)return;
  const a=b.dataset.welcome;
  if(a==='open'){welcomeShow(true);return}
  if(welcomeLocked||!nameOk())return;
  nameSave();welcomeClose();
  if(a==='settings'){tab='Settings';render();return}
  if(a==='pulls'){tab='Pulls';render();if(typeof ambSync==='function')try{ambSync()}catch(err){}}
});

/* decide at startup: show for brand-new players, quietly mark everyone else as seen */
(function(){
  let done=false;
  const go=()=>{
    if(done)return;done=true;
    if(welcomeNeeded(S))welcomeShow();
    else{if(!S.intro){S.intro=1;try{save()}catch(e){}}if(!rkState().nameSet)nameOnlyShow()}
  };
  // wait for the first cloud check so someone signing back in on a new device is not greeted as new
  document.addEventListener('cowcloud-ready',()=>setTimeout(go,300),{once:true});
  setTimeout(go,4000);
})();
