/* Cloud saves for The Cow Game (Stage 1): Firebase Auth + Firestore.
   Loaded as <script type="module">, so it runs after every classic game script
   and can use their globals (S, load, save, tick, render, toast, tab, attack...). */
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInAnonymously,GoogleAuthProvider,linkWithPopup,signInWithPopup,signInWithCredential,signOut}
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,runTransaction,serverTimestamp,collection,query,where,getDocs,setDoc,orderBy,limit}
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig={
  apiKey:'AIzaSyB2anfLnKIMjMS8B-SBvN3ok77WuHatjbg',
  authDomain:'cow-game-15601.firebaseapp.com',
  projectId:'cow-game-15601',
  storageBucket:'cow-game-15601.firebasestorage.app',
  messagingSenderId:'107212867935',
  appId:'1:107212867935:web:d6584a8cecdb7fa5c8ceea'
};

/* ---- tuning (every write counts against the free Firestore quota) ---- */
const MIN_GAP=30e3;        // never upload more often than this
const FORCE_EVERY=10*6e4;  // upload at least this often while the page is open and visible
const CHECK_EVERY=5e3;     // how often we look for meaningful changes
const MAX_BYTES=900e3;     // Firestore docs max out at 1 MiB

const META_KEY='cowCloud',DEV_KEY='cowDev',OFF_KEY='cowCloudOff';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);

const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
let dev=lsGet(DEV_KEY);if(!dev){dev=Math.random().toString(36).slice(2,10);lsSet(DEV_KEY,dev)}

/* status shown in Settings: off | connecting | synced | pending | offline | conflict | error */
const N={status:'connecting',msg:'Connecting…',user:null,lastSync:0,busy:false,conflict:null};
let meta=(()=>{try{return JSON.parse(lsGet(META_KEY))||{}}catch(e){return{}}})();
const saveMeta=()=>lsSet(META_KEY,JSON.stringify(meta));
let lastSig='',lastUpload=0,dirty=false,paused=false;

const num=n=>Number.isFinite(n)?Math.floor(n).toLocaleString('en-US'):'?';
const setStatus=(s,m)=>{N.status=s;N.msg=m;redraw()};
function redraw(){if(typeof tab!=='undefined'&&tab==='Settings'&&typeof render==='function')render()}

/* a signature of the things worth uploading right away (idle poo income is not one of them) */
function sig(){
  const c=Object.keys(S.cows).sort().map(id=>{const o=S.cows[id];return id+':'+o.lv+'.'+o.star+'.'+(o.fx||[]).join('')}).join(',');
  const d=S.dg||{};
  return [S.money,S.tier,S.cloud,S.bells,S.epic,S.pulls,S.free,S.days,S.resets,S.fights,S.guard,S.taken.length,(S.ranked&&S.ranked.pr)||0,S.barn.join(','),c,d.best,d.runs,(d.relics||[]).length,Object.keys(d.bossKills||{}).length,Object.keys(S.ach||{}).length].join('|');
}
function summary(s){
  return{days:s.days||0,cows:Object.keys(s.cows||{}).length,tier:s.tier||0,bells:s.bells||0,poo:num(s.poo),money:num(s.money),dgBest:(s.dg&&s.dg.best)||0,rk:(s.ranked&&s.ranked.pr)||0,played:s.last||Date.now()};
}
const isFresh=()=>S.pulls===0&&!Object.keys(S.cows).length;

/* ---- replace the running game with a cloud copy ---- */
function adopt(text,rev){
  const s=load(text);          // throws on a bad save
  attack=null;showAttack();
  {const w=document.getElementById('welcomeDlg');if(w)w.remove()}
  S=s;S.last=Math.min(S.last,Date.now());lastPulls=[];tick();
  meta={uid:N.user.uid,rev,dev};saveMeta();
  lastSig=sig();dirty=false;save();render();
}

/* ---- upload ---- */
let again=false;   // an upload was asked for while another was running: run it once that one ends
async function upload(force){
  if(window.cowDup||!N.user||paused||N.status==='conflict')return false;
  if(N.busy){again=true;return false}
  const now=Date.now();
  if(!force&&now-lastUpload<MIN_GAP)return false;
  let text;try{text=JSON.stringify(S)}catch(e){return false}
  if(text.length>MAX_BYTES){setStatus('error','Save is too large to back up');return false}
  N.busy=true;
  try{
    const ref=doc(db,'saves',N.user.uid);
    const expect=meta.uid===N.user.uid?(meta.rev||0):0;
    const newRev=await runTransaction(db,async tx=>{
      const snap=await tx.get(ref);
      const cur=snap.exists()?snap.data().rev:0;
      if(cur!==expect){
        // our own device wrote it (another tab): adopt the revision and carry on
        if(!(snap.exists()&&snap.data().dev===dev))throw Object.assign(new Error('conflict'),{conflict:snap.data()});
      }
      const rev=cur+1;
      tx.set(ref,{data:text,rev,dev,schema:1,updatedAt:serverTimestamp(),summary:summary(S)});
      return rev;
    });
    meta={uid:N.user.uid,rev:newRev,dev};saveMeta();
    lastUpload=Date.now();N.lastSync=lastUpload;lastSig=sig();dirty=false;
    setStatus('synced','Saved to the cloud');return true;
  }catch(e){
    if(e&&e.conflict){showConflict(e.conflict)}
    else setStatus(navigator.onLine?'error':'offline',navigator.onLine?'Could not reach the cloud, will retry':'Offline, will back up when you reconnect');
    return false;
  }finally{
    N.busy=false;
    if(again){again=false;setTimeout(()=>upload(true),0)}
  }
}

/* ---- first look at the cloud after signing in ---- */
async function reconcile(){
  if(!N.user)return;
  setStatus('connecting','Checking your cloud save…');
  let snap;
  try{snap=await getDoc(doc(db,'saves',N.user.uid))}
  catch(e){setStatus(navigator.onLine?'error':'offline','Could not reach the cloud, will retry');return}
  if(!snap.exists()){meta={};await upload(true);return}      // nothing online yet: back up what's here
  const c=snap.data();
  if(meta.uid===N.user.uid&&meta.rev===c.rev){lastSig=sig();setStatus('synced','Up to date');return}
  if(c.dev===dev&&meta.uid===N.user.uid){meta.rev=c.rev;saveMeta();await upload(true);return}
  if(isFresh()){                                              // empty local game: just take the cloud
    try{adopt(c.data,c.rev);setStatus('synced','Loaded your cloud save');toast('Loaded your cloud save');}
    catch(e){setStatus('error','Cloud save could not be read')}
    return;
  }
  showConflict(c);
}

/* ---- conflict dialog: the player decides, nothing is overwritten silently ---- */
function showConflict(c){
  paused=true;N.conflict=c;setStatus('conflict','Two different saves found');
  const old=document.getElementById('cloudDlg');if(old)old.remove();
  const row=(s,label,when)=>`<div style="flex:1 1 200px;border:2px solid var(--line);border-radius:12px;padding:10px;background:var(--card)"><b>${label}</b><div style="color:var(--mute);font-size:12px;margin:2px 0 6px">${when}</div><div>Day ${s.days} · ${s.cows} cows · barn ${s.tier}</div><div>${s.poo} poo · ${s.money} berries</div><div>${s.bells} cowbells · dungeon best ${s.dgBest}${s.rk?' · '+s.rk+' PR':''}</div></div>`;
  const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
  const cs=c.summary||{days:'?',cows:'?',tier:'?',bells:'?',poo:'?',money:'?',dgBest:'?',played:Date.now()},ls=summary(S);
  const d=document.createElement('div');d.id='cloudDlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.style.cssText='position:fixed;inset:0;z-index:9999;background:#000a;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div style="background:var(--bg);color:var(--fg);border-radius:16px;max-width:560px;width:100%;padding:16px;max-height:90vh;overflow:auto"><h3 style="margin:0 0 6px">Which save do you want to keep?</h3><p style="margin:0 0 10px;color:var(--mute)">This device and your cloud account have different progress. Pick one. The other one will be replaced.</p><div style="display:flex;gap:10px;flex-wrap:wrap">${row(ls,'This device','played '+ago(ls.played))}${row(cs,'Cloud save','saved '+ago(cs.played))}</div><div class="row" style="margin-top:12px"><button data-cloud="usecloud" class="go">Use cloud save</button><button data-cloud="usedevice" class="danger">Keep this device</button></div></div>`;
  document.body.appendChild(d);
}
function closeConflict(){const d=document.getElementById('cloudDlg');if(d)d.remove();N.conflict=null;paused=false}

/* ---- auth ---- */
async function anon(){try{await signInAnonymously(auth)}catch(e){setStatus('error','Cloud sign-in failed ('+(e.code||'error')+')')}}
async function google(){
  const p=new GoogleAuthProvider();lsDel(OFF_KEY);
  try{
    if(auth.currentUser&&auth.currentUser.isAnonymous){await linkWithPopup(auth.currentUser,p);toast('Google account linked. Your farm is backed up.');}
    else await signInWithPopup(auth,p);
    N.user=auth.currentUser;await upload(true);redraw();
  }catch(e){
    if(e.code==='auth/credential-already-in-use'||e.code==='auth/email-already-in-use'){
      // this Google account already has a farm: switch to it (conflict check follows)
      const cred=GoogleAuthProvider.credentialFromError(e);
      try{meta={};saveMeta();await signInWithCredential(auth,cred)}catch(e2){setStatus('error','Sign-in failed ('+(e2.code||'error')+')')}
    }else if(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request'){/* ignore */}
    else if(e.code==='auth/unauthorized-domain')toast('Add epikjoseph.github.io to Firebase → Authentication → Settings → Authorized domains.');
    else if(e.code==='auth/popup-blocked')toast('Your browser blocked the sign-in popup. Allow popups for this site and try again.');
    else setStatus('error','Google sign-in failed ('+(e.code||'error')+')');
  }
}
async function out(){
  await upload(true);lsSet(OFF_KEY,'1');meta={};saveMeta();
  try{await signOut(auth)}catch(e){}
  N.user=null;setStatus('off','Cloud saving is off');
}

onAuthStateChanged(auth,async u=>{
  if(window.cowDup)return;   // another tab owns the game
  if(!u){N.user=null;if(lsGet(OFF_KEY)==='1'){setStatus('off','Cloud saving is off');document.dispatchEvent(new Event('cowcloud-ready'))}else anon();return}
  N.user=u;await reconcile();redraw();fetchGifts();document.dispatchEvent(new Event('cowcloud-ready'));
});

/* ---- when to upload ---- */
setInterval(()=>{
  if(!N.user||document.hidden||paused)return;
  const s=sig(),now=Date.now();
  if(s!==lastSig)dirty=true;
  if(dirty&&now-lastUpload>=MIN_GAP)upload(false);
  else if(now-lastUpload>=FORCE_EVERY)upload(true);
},CHECK_EVERY);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&N.user&&!paused){tickSafe();upload(true)}});
addEventListener('online',()=>{if(N.user&&!paused)upload(true)});
const tickSafe=()=>{try{save()}catch(e){}};

/* ---- Settings panel (ui.js calls window.cloudHTML) ---- */
let nowAt=0;const NOW_CD=15e3,nowLeft=()=>Math.max(0,Math.ceil((nowAt+NOW_CD-Date.now())/1e3));
const nowBtn=()=>{const l=nowLeft();return `<button data-cloud="now"${l?' disabled':''}>Back up now${l?' ('+l+'s)':''}</button>`};
window.cloudHTML=function(){
  const u=N.user,linked=u&&!u.isAnonymous;
  const dot={synced:'#3fe08a',pending:'#f2b134',connecting:'#f2b134',offline:'#9db3c7',conflict:'#ff6a5a',error:'#ff6a5a',off:'#9db3c7'}[N.status]||'#9db3c7';
  const when=N.lastSync?' · '+new Date(N.lastSync).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
  let body;
  if(N.status==='off')body=`<p class="mute">Cloud saving is off on this device.</p><div class="row"><button data-cloud="google" class="go">Sign in with Google</button><button data-cloud="anon">Back up without an account</button></div>`;
  else if(linked)body=`<p class="mute">Signed in as <b>${(u.email||'Google account').replace(/[<>&]/g,'')}</b>. Sign in with the same Google account on another device to load this farm there.</p><div class="row">${nowBtn()}<button data-cloud="out" class="ghost">Sign out</button></div>`;
  else body=`<p class="mute">Your farm is backed up to an anonymous cloud account. If you clear your browser data you lose access to it. <b>Link a Google account</b> so you can get it back and play on other devices.</p><div class="row"><button data-cloud="google" class="go">Link Google account</button>${nowBtn()}</div>`;
  return `<div class="panel sset"><div class="shd"><span class="sic">${ico('save')}</span><h3>Cloud save</h3></div><p style="margin:0 0 8px"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${dot};margin-right:6px"></span>${N.msg}${when}</p>${body}</div>`;
};

document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-cloud]');if(!b)return;
  const a=b.dataset.cloud;
  if(a==='google')await google();
  if(a==='anon'){lsDel(OFF_KEY);await anon()}
  if(a==='out')await out();
  if(a==='now'){if(nowLeft()){toast('Wait '+nowLeft()+'s before backing up again');return}nowAt=Date.now();const cd=setInterval(()=>{redraw();if(!nowLeft())clearInterval(cd)},1000);const ok=await upload(true);toast(ok?'Backed up to the cloud':'Could not back up right now')}
  if(a==='usecloud'&&N.conflict){try{adopt(N.conflict.data,N.conflict.rev);closeConflict();setStatus('synced','Loaded your cloud save');toast('Loaded your cloud save')}catch(err){closeConflict();setStatus('error','Cloud save could not be read')}}
  if(a==='usedevice'&&N.conflict){meta={uid:N.user.uid,rev:N.conflict.rev,dev};saveMeta();closeConflict();await upload(true);toast('Your cloud save now matches this device')}
  redraw();
});

/* ================= gifts =================
   mail/{id}   : personal gift  {to:uid, type, amount|cow, fx?, note?, claimed:false, expiresAt?}
   gifts/{id}  : gift for everyone (claimed ids are remembered in the player's save as S.gifts)
   Types: poo, money (berries), epic (epic pulls), bells (golden cowbells), cow */
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let gifts=[],lastGiftCheck=0;
const GIFT_NUM=['poo','money','epic','bells'];
function giftOK(g){
  if(g.type==='cow')return !!BY[g.cow]&&(!g.fx||g.fx.every(k=>FX[k]));
  return GIFT_NUM.includes(g.type)&&Number.isFinite(g.amount)&&g.amount>=1&&g.amount<=1e18;
}
function giftText(g){
  if(g.type==='poo')return num(g.amount)+' poo';
  if(g.type==='money')return num(g.amount)+' berries';
  if(g.type==='epic')return g.amount+' Epic pull'+(g.amount===1?'':'s');
  if(g.type==='bells')return g.amount+' Golden Cowbell'+(g.amount===1?'':'s');
  if(g.type==='cow'){const c=BY[g.cow];return c.name+' ('+R[c.r]+')'+(g.fx&&g.fx.length?' with '+fxNames(g.fx):'')}
  return 'a gift';
}
function applyGift(g){
  if(g.type==='poo')earn(g.amount);
  else if(g.type==='money')S.money+=g.amount;
  else if(g.type==='epic')S.epic+=g.amount;
  else if(g.type==='bells')S.bells+=g.amount;
  else if(g.type==='cow'){lastPulls=[];give(BY[g.cow],g.fx||[]);lastPulls=[]}
}
async function fetchGifts(force){
  if(!N.user||paused)return;
  const now=Date.now();if(!force&&now-lastGiftCheck<5*6e4)return;lastGiftCheck=now;
  try{
    S.gifts=S.gifts||{};
    const [m,a]=await Promise.all([
      getDocs(query(collection(db,'mail'),where('to','==',N.user.uid),where('claimed','==',false))),
      getDocs(collection(db,'gifts'))]);
    const out=[],live=x=>!(x.expiresAt&&x.expiresAt.toMillis&&x.expiresAt.toMillis()<now);
    m.forEach(d=>{const x=d.data();if(live(x)&&giftOK(x))out.push({kind:'mail',id:d.id,...x})});
    a.forEach(d=>{const x=d.data();if(!S.gifts[d.id]&&live(x)&&giftOK(x))out.push({kind:'global',id:d.id,...x})});
    gifts=out;
  }catch(e){return}
  giftBtn();
}
const GICON={poo:'💩',money:'🍓',epic:'💎',bells:'🔔',cow:'🐄'};
const GTITLE={poo:'Poo',money:'Berries',epic:'Epic pulls',bells:'Golden Cowbells',cow:'A new cow'};
let shownKey='';
function giftBtn(){
  let b=document.getElementById('giftBtn');
  if(!gifts.length){if(b)b.remove();const d=document.getElementById('giftDlg');if(d)giftDlg();return}
  if(!b){
    b=document.createElement('button');b.id='giftBtn';b.setAttribute('data-gift','open');
    document.body.appendChild(b);
  }
  b.innerHTML='<span class="gb-ic" aria-hidden="true">🎁</span><span>'+gifts.length+(gifts.length===1?' gift':' gifts')+' waiting</span>';
  b.setAttribute('aria-label',gifts.length+' gifts waiting. Open to claim.');
  // pop the big window by itself the first time a new set of gifts shows up (not over the welcome guide)
  const key=gifts.map(g=>g.kind+g.id).join(',');
  if(key!==shownKey&&!document.getElementById('welcomeDlg')&&!document.getElementById('cloudDlg')){shownKey=key;giftDlg(true)}
}
function giftRow(g,i){
  const big=g.type==='cow'?esc(BY[g.cow].name):esc(num(g.amount));
  const unit=g.type==='cow'?esc(R[BY[g.cow].r])+(g.fx&&g.fx.length?' · '+esc(fxNames(g.fx)):''):esc(GTITLE[g.type]);
  return `<div class="gf-row"><span class="gf-ic" aria-hidden="true">${GICON[g.type]||'🎁'}</span><div class="gf-tx"><b class="gf-big">${big}</b><span class="gf-unit">${unit}</span>${g.note?`<span class="gf-note">“${esc(g.note)}”</span>`:''}</div><button data-gift="claim" data-i="${i}" class="go gf-claim">Claim</button></div>`;
}
function giftDlg(fresh){
  let d=document.getElementById('giftDlg');
  if(!gifts.length){if(d)d.remove();document.removeEventListener('keydown',giftKey);return}
  if(!d){
    d=document.createElement('div');d.id='giftDlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','giftT');
    document.body.appendChild(d);document.addEventListener('keydown',giftKey);fresh=true;
  }
  d.innerHTML=`<div class="gf-box${fresh?' pop':''}" tabindex="-1">
    <div class="gf-burst" aria-hidden="true"></div>
    <div class="gf-head"><span class="gf-bigic" aria-hidden="true">🎁</span><h2 id="giftT">${gifts.length===1?'You got a gift!':'You got '+gifts.length+' gifts!'}</h2><p>Tap Claim to add ${gifts.length===1?'it':'them'} to your farm.</p></div>
    <div class="gf-list">${gifts.map(giftRow).join('')}</div>
    <div class="gf-foot">${gifts.length>1?'<button data-gift="all" class="go gf-all">Claim all</button>':''}<button data-gift="close" class="ghost">Later</button></div></div>`;
  const bx=d.firstElementChild;if(fresh&&bx&&bx.focus)bx.focus();
}
function giftKey(e){if(e.key==='Escape'){const d=document.getElementById('giftDlg');if(d)d.remove();document.removeEventListener('keydown',giftKey)}}
async function claimGift(g){
  if(g.kind==='mail'){
    const ref=doc(db,'mail',g.id);
    await runTransaction(db,async tx=>{                 // mark it claimed first so it can never be taken twice
      const snap=await tx.get(ref);
      if(!snap.exists()||snap.data().claimed)throw new Error('gone');
      tx.update(ref,{claimed:true,claimedAt:serverTimestamp()});
    });
  }else{S.gifts=S.gifts||{};if(S.gifts[g.id])throw new Error('gone')}
  applyGift(g);
  if(g.kind==='global')S.gifts[g.id]=Date.now();
  gifts=gifts.filter(x=>!(x.kind===g.kind&&x.id===g.id));
  try{achCheck()}catch(e){}
  save();render();upload(true);
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-gift]');if(!b)return;
  const a=b.dataset.gift;
  if(a==='open'){await fetchGifts(true);giftDlg();return}
  if(a==='close'){const d=document.getElementById('giftDlg');if(d)d.remove();document.removeEventListener('keydown',giftKey);return}
  const list=a==='all'?gifts.slice():[gifts[+b.dataset.i]].filter(Boolean);
  b.disabled=true;let got=[];
  for(const g of list){
    try{await claimGift(g);got.push(giftText(g))}
    catch(err){if(!(err&&err.message==='gone'))toast('Could not claim that gift right now. Try again.')}
  }
  if(got.length){toast('Received '+got.join(', '));try{if(typeof sfx==='function')sfx('coins')}catch(e){}}
  giftBtn();giftDlg();
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fetchGifts(false)});
setInterval(()=>{if(!document.hidden)fetchGifts(false)},30*6e4);

window.Net=N;

/* ================= Ranked Raids: leaderboard and ghost teams =================
   ranked/{uid} : {name, pr, best, w, l, season, team:[{id,lv,star,fx}], updatedAt}. Anyone signed in can read; you write only your own.
   The UI (rankedui.js) calls window.rkNet. Everything read from here is untrusted and cleaned by rankedGhostClean(). */
let rkTimer=0,rkLast=0,rkCache={},rkNameChecked=false;
window.rkNet={
  on:()=>!!N.user&&!paused,
  uid:()=>N.user?N.user.uid:'',
  /* publish my row soon (debounced), at most about once every 20 s */
  publish(){
    if(!N.user||paused||!S.ranked)return;
    clearTimeout(rkTimer);
    rkTimer=setTimeout(async()=>{
      try{
        const r=S.ranked;if(!r.nameSet)return;
        /* an admin may have renamed this player: that name wins (nameset/{uid}, written only with the admin tool) */
        if(!rkNameChecked){try{const ns=await getDoc(doc(db,'nameset',N.user.uid));if(ns.exists()&&ns.data().name){r.name=rkClean(ns.data().name)||r.name;save()}rkNameChecked=true}catch(e){}}
        const name=rkClean(r.name)||'Farmer',team=rankedMyTeam();
        if(!team.length)return;
        await setDoc(doc(db,'ranked',N.user.uid),{name,pr:r.pr|0,best:r.best|0,w:r.w|0,l:r.l|0,season:r.season|0,team,avatar:Math.max(0,Math.min(24,r.avatar|0)),prof:rankedMyProf(),nameLocked:true,updatedAt:serverTimestamp()});
        rkLast=Date.now();rkCache={};
      }catch(e){console.warn('ranked publish failed',e)}
    },Math.max(4000,20000-(Date.now()-rkLast)));
  },
  /* top players this season */
  async board(){
    const k='b'+S.ranked.season,c=rkCache[k];
    if(c&&Date.now()-c.t<6e4)return c.v;
    const q=query(collection(db,'ranked'),where('season','==',S.ranked.season),orderBy('pr','desc'),limit(25));
    const out=[];(await getDocs(q)).forEach(d=>{const x=d.data(),g=rankedGhostClean(x,d.id);if(g)out.push({...g,w:x.w|0,l:x.l|0})});
    rkCache[k]={t:Date.now(),v:out};return out;
  },
  /* one player's row by their uid (friend code), or null */
  async player(uid){
    uid=String(uid||'').replace(/[^A-Za-z0-9]/g,'').slice(0,64);if(!uid)return null;
    const d=await getDoc(doc(db,'ranked',uid));if(!d.exists())return null;
    const x=d.data(),g=rankedGhostClean(x,d.id);return g?{...g,w:x.w|0,l:x.l|0}:null;
  },
  /* real teams with PR close to mine (not me), strongest first. Cached for 2 minutes. */
  async ghosts(pr){
    const season=S.ranked.season,lo=Math.max(0,pr-150),hi=pr+150,k='g'+season+':'+(lo/50|0),c=rkCache[k];
    if(c&&Date.now()-c.t<12e4)return c.v;
    const q=query(collection(db,'ranked'),where('season','==',season),where('pr','>=',lo),where('pr','<=',hi),orderBy('pr','desc'),limit(20));
    const out=[];(await getDocs(q)).forEach(d=>{if(d.id===N.user.uid)return;const g=rankedGhostClean(d.data(),d.id);if(g)out.push(g)});
    rkCache[k]={t:Date.now(),v:out};return out;
  }
};
