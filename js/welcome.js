/* First-time player welcome popup. Shows once per player (remembered in the save as S.intro,
   so it also stays dismissed on other devices once cloud saves sync).
   Edit the text in WELCOME below. */
const WELCOME={
  wait:10,   // seconds the buttons stay greyed out so new players read the popup (0 = off)
  title:'Welcome to The Cow Game!',
  intro:'Collect cows, let them make poo, and build the best farm around.',
  steps:[
    ['Your cows work for you','Cows in your barn make poo all the time, even while you are away (up to 8 hours).'],
    ['Spend poo to grow','Level up cows to make more poo, and upgrade your barn to fit more of them.'],
    ['Pull for new cows','Cows come in six rarities, Common up to Mythic. Duplicates add stars, which boost a cow even more.'],
    ['Raids and the Dungeon','Raid rival farms to win their cows, and send a squad into the Dungeon to fight your way up the floors.']
  ],
  cloudTitle:'Save your farm',
  cloudSteps:['Tap the gear icon to open Settings.','Find the Cloud save panel.','Tap Link Google account and sign in.'],
  cloudNote:'Without this, clearing your browser data can erase your farm. Linking also lets you play on other devices.'
};

/* true only for a brand-new game that has never seen the popup */
function welcomeNeeded(s){return !s.intro&&!(s.pulls>0)&&!Object.keys(s.cows||{}).length}

let welcomeLocked=false,welcomeTimer=0;
function welcomeLock(d,secs){
  const bs=[...d.querySelectorAll('button[data-welcome]')],note=d.querySelector('#welcomeWait');
  let left=secs;welcomeLocked=true;
  const paint=()=>{
    bs.forEach(b=>{b.textContent=b.dataset.label+(left>0?' ('+left+')':'')});
    if(note)note.textContent=left>0?'Take a moment to read this. The buttons unlock in '+left+' second'+(left===1?'':'s')+'.':'';
  };
  bs.forEach(b=>{b.dataset.label=b.textContent;b.disabled=true;b.style.opacity='.45';b.style.cursor='not-allowed'});
  paint();
  clearInterval(welcomeTimer);
  welcomeTimer=setInterval(()=>{
    if(!document.getElementById('welcomeDlg')){clearInterval(welcomeTimer);welcomeLocked=false;return}  // closed by something else
    left--;
    if(left<=0){
      clearInterval(welcomeTimer);welcomeLocked=false;
      bs.forEach(b=>{b.disabled=false;b.style.opacity='';b.style.cursor=''});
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
function welcomeKey(e){if(e.key==='Escape'&&!welcomeLocked)welcomeClose()}

function welcomeShow(force){
  if(document.getElementById('welcomeDlg'))return;
  const free=S.free||0;
  const d=document.createElement('div');d.id='welcomeDlg';
  d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','welcomeT');
  d.style.cssText='position:fixed;inset:0;z-index:9990;background:#000b;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  d.innerHTML=`<div style="background:var(--bg);color:var(--fg);border:3px solid var(--line);border-radius:18px;max-width:480px;width:100%;padding:18px;max-height:92vh;overflow:auto;box-shadow:0 10px 40px #0008">
    <h2 id="welcomeT" style="margin:0 0 4px;font-family:var(--disp)">${esc(WELCOME.title)}</h2>
    <p style="margin:0 0 12px;color:var(--mute)">${esc(WELCOME.intro)}</p>
    <ol style="list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:8px">
      ${WELCOME.steps.map((s,i)=>`<li style="display:flex;gap:10px;align-items:flex-start;background:var(--card);border:2px solid var(--line);border-radius:12px;padding:9px 10px"><span aria-hidden="true" style="flex:none;width:26px;height:26px;border-radius:50%;background:#f2b134;color:#1d1206;font-weight:800;display:flex;align-items:center;justify-content:center">${i+1}</span><span><b>${esc(s[0])}</b><br><span style="color:var(--mute)">${esc(s[1])}</span></span></li>`).join('')}
    </ol>
    <div style="margin:0 0 14px;border:2px solid #f2b134;border-radius:12px;padding:10px 12px;background:var(--card)"><b>${esc(WELCOME.cloudTitle)}</b><ol style="margin:6px 0 6px;padding-left:20px">${WELCOME.cloudSteps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol><span style="font-size:13px;color:var(--mute)">${esc(WELCOME.cloudNote)}</span></div>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap">
      ${free?`<button data-welcome="pulls" class="go" id="welcomeGo">Open my ${free} free pull${free===1?'':'s'}</button>`:''}
      <button data-welcome="settings">Take me to Settings</button>
      <button data-welcome="close" class="${free?'ghost':'go'}"${free?'':' id="welcomeGo"'}>${free?'Maybe later':'Let’s go'}</button>
    </div><p id="welcomeWait" style="margin:10px 0 0;font-size:13px;color:var(--mute)"></p></div>`;
  document.body.appendChild(d);
  document.addEventListener('keydown',welcomeKey);
  const box=d.firstElementChild;if(box){box.setAttribute('tabindex','-1');if(box.focus)box.focus()}
  if(!force&&WELCOME.wait>0)welcomeLock(d,WELCOME.wait);
  else{welcomeLocked=false;const b=document.getElementById('welcomeGo');if(b&&b.focus)b.focus()}
}

document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-welcome]');if(!b)return;
  const a=b.dataset.welcome;
  if(welcomeLocked&&a!=='open')return;
  if(a==='open'){welcomeShow(true);return}
  welcomeClose();
  if(a==='settings'){tab='Settings';render();return}
  if(a==='pulls'){tab='Pulls';render();if(typeof ambSync==='function')try{ambSync()}catch(err){}}
});

/* decide at startup: show for brand-new players, quietly mark everyone else as seen */
(function(){
  let done=false;
  const go=()=>{
    if(done)return;done=true;
    if(welcomeNeeded(S))welcomeShow();
    else if(!S.intro){S.intro=1;try{save()}catch(e){}}
  };
  // wait for the first cloud check so someone signing back in on a new device is not greeted as new
  document.addEventListener('cowcloud-ready',()=>setTimeout(go,300),{once:true});
  setTimeout(go,4000);
})();
