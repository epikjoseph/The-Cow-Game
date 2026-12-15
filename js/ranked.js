/* Ranked Raids: ladder logic. Pure except rankedPlay(), which applies a match to the save (S).
   Needs data.js, cowdata.js and combat.js loaded first (COWS, BY, cdata, combatStats, mulberry32, fight, FIGHT). */

const RK_NAMES=['Bronze','Silver','Gold','Platinum','Diamond','Survivor'];
/* rank reward cows (ids come from data.js RKIDS): reaching a rank gives that cow and every cow below it, once */
const RK_MULT=[1,2,3,5,8,12];
/* PR needed to reach each of the 18 tiers (rank x 3 divisions) */
const RK_PR=[0,100,200,300,450,600,750,950,1150,1350,1600,1850,2100,2400,2700,3000,3350,3700];
/* opponent strength at the start of each of the 18 tiers (Bronze 1 to Survivor 3). In between it rises smoothly with PR, so there is
   no wall between divisions. Strength s gives the opponents' average rarity, level and stars (see rkFoe). */
const RK_HARD=[12,34,46,52,55,58,60.5,62.2,63.2,64.5,66.5,68.7,71.5,77,80.5,84,86,87.5];
const rkHard=pr=>{const t=rankedTier(pr),n=RK_PR.length-1,a=RK_HARD[t];return t>=n?a+Math.min(12,(pr-RK_PR[n])/50):a+(RK_HARD[t+1]-a)*(pr-RK_PR[t])/(RK_PR[t+1]-RK_PR[t])};
const rkFoe=s=>({r:Math.min(4.7,s*.05),lv:5+s*1.5,st:Math.min(10,s*.1)});
const RK_FLOOR_RANKS=3; /* Bronze, Silver, Gold can never be demoted out of their rank */
const RK_MODES={
 '1':{n:[1,1],label:'1v1',win:{pr:15,b:20,cows:0,epic:0},lose:{pr:10,take:0,stam:1}},
 '3':{n:[3,3],label:'3v3',win:{pr:30,b:60,cows:1,epic:0},lose:{pr:25,take:0,stam:1}},
 '5':{n:[5,5],label:'5v5',win:{pr:50,b:150,cows:1,epic:.25},lose:{pr:45,take:1,stam:0}},
 'b':{n:[10,20],label:'Barn vs Barn',win:{pr:90,b:400,cows:2,epic:1},lose:{pr:80,take:2,stam:1}}};

const rankedTier=pr=>{let t=0;for(let i=0;i<RK_PR.length;i++)if(pr>=RK_PR[i])t=i;return t};
function rankedInfo(pr){
 const t=rankedTier(pr),rank=t/3|0,div=t%3,top=t>=RK_PR.length-1,next=top?null:RK_PR[t+1];
 const lo=RK_PR[t],pct=top?100:Math.max(0,Math.min(100,(pr-lo)/(next-lo)*100));
 return {tier:t,rank,div:div+1,name:RK_NAMES[rank],label:RK_NAMES[rank]+' '+(div+1),mult:RK_MULT[rank],next,pct,top,
  floor:rank<RK_FLOOR_RANKS?RK_PR[rank*3]:0};
}
/* apply a PR change: never below 0, and never out of a Bronze, Silver or Gold rank */
function rankedApply(pr,d){
 const f=d<0?rankedInfo(pr).floor:0;
 return Math.max(0,f,pr+d);
}

/* a team of n real cows for this PR. Same pr, n and seed always give the same team. */
function rankedGen(pr,n,seed){
 const rng=mulberry32(seed),g=rkFoe(rkHard(pr)),lo=Math.floor(g.r),hi=Math.min(5,lo+1),share=g.r-lo;
 const diff=.85+rng()*.3; /* the match difficulty roll, about +-15% on level */
 const used=new Set(),sup=id=>{const r=cdata(id).role;return r==='tank'||r==='support'};
 const cands=(r,need,reuse)=>COWS.filter(c=>c.r===r&&!c.ex&&(reuse||!used.has(c.id))&&(!need||sup(c.id)));
 const enemies=[];
 for(let i=0;i<n;i++){
  const need=n>=3&&i===0,r=rng()<share?hi:lo,o=lo+hi-r;
  let p=cands(r,need,0);
  if(!p.length)p=cands(o,need,0);
  if(!p.length)p=cands(r,need,1);
  if(!p.length)p=cands(o,need,1);
  if(!p.length)p=cands(r,0,1);
  const c=p[Math.floor(rng()*p.length)];used.add(c.id);
  const lv=Math.max(1,Math.round(g.lv*(.9+rng()*.2)*diff)),st=Math.round(g.st-1+rng()*2);
  enemies.push({id:c.id,lv,star:Math.max(0,Math.min(10,st)),fx:[]});
 }
 return {enemies,diff};
}

/* the fight wrapper: squad entries are {id,lv,star,fx}. A timeout is a loss. downed[i] is true if squad[i] was downed. */
function rankedFight(squad,enemies,seed){
 const r=fight(squad,enemies,seed);
 return {win:r.win,t:r.t,timeout:!r.win&&r.t>=FIGHT.MAXT,downed:squad.map((_,i)=>!r.units[i].alive)};
}
/* estimated win chance (0 to 100) by playing the match a few times with throwaway seeds */
function rankedOdds(squad,enemies,runs){
 runs=runs||(squad.length>10?6:10);let w=0;
 for(let i=1;i<=runs;i++)if(fight(squad,enemies,i*7919).win)w++;
 return Math.round(w/runs*100);
}
const rankedLabel=p=>p>=60?'Good odds':p>=40?'Risky':'Long shot';

/* what a result is worth. downed = indexes into the squad. Pure: only uses the rng it is given. */
function rankedSettle(mode,win,pr,downed,rng){
 const M=RK_MODES[mode],inf=rankedInfo(pr),o={win,dpr:0,berries:0,cows:0,epic:0,take:[],stam:[]};
 if(win){
  const w=M.win;o.dpr=w.pr;o.berries=w.b*inf.mult;o.cows=w.cows;o.epic=w.epic>=1?1:rng()<w.epic?1:0;
 }else{
  const l=M.lose,pool=downed.slice();
  o.dpr=-l.pr;
  for(let i=0;i<l.take&&pool.length;i++)o.take.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
  if(l.stam)o.stam=pool;
 }
 return o;
}

/* ---- browser side: applies a match to the save ---- */
/* ---- seasons: season 0 starts 9 Dec 2026 (UTC) and every season lasts one calendar month (9th to 9th) ---- */
const RK_Y0=2026,RK_M0=11,RK_D0=9,RK_LEGACY=1000; /* saves from the old weekly seasons have numbers above this */
function rankedSeason(t){const d=new Date(t||Date.now());return Math.max(0,(d.getUTCFullYear()-RK_Y0)*12+d.getUTCMonth()-RK_M0-(d.getUTCDate()<RK_D0?1:0))}
const rankedSeasonEnd=t=>Date.UTC(RK_Y0,RK_M0+rankedSeason(t)+1,RK_D0);
const RK_REWARD={b:[200,1000,3000,8000,20000,50000],epic:[0,1,2,3,5,8],bells:[0,0,0,1,2,5]}; /* by the best rank reached in the season */
const RK_KEEP=.8; /* at season end PR is multiplied by this, so everyone starts the new season a little lower */
function rkState(){
 /* fill in place: other code keeps hold of this object, so it must stay the same one */
 const def={pr:0,best:0,w:0,l:0,streak:0,bs:0,seed:0,last:null,name:'',season:null,sbest:0,sg:0,rewards:[],cg:0,teams:{},friends:[],avatar:-1,nameSet:0};
 if(!S.ranked||typeof S.ranked!=='object')S.ranked={};
 const r=S.ranked;for(const k in def)if(r[k]===undefined)r[k]=def[k];
 if(!r.seed)r.seed=(Math.random()*4294967296)>>>0||1;
 if(!Array.isArray(r.rewards))r.rewards=[];
 if(!r.teams||typeof r.teams!=='object')r.teams={};
 if(!Array.isArray(r.friends))r.friends=[];
 rkSeasonCheck(r);rkGrantCows(r);
 return r;
}
/* reaching a rank gives its cow and the cows of every rank below it, once each */
function rkGrantCows(r){
 if(!isOpen('Raids'))return []; /* Bronze is the starting rank, so without this a new farm got its cow before Ranked opened */
 const top=rankedInfo(r.best).rank,names=[];
 while(r.cg<=top&&r.cg<RKIDS.length){
  const id=RKIDS[r.cg];r.cg++;
  if(BY[id]){lastPulls=[];give(BY[id]);lastPulls=[];names.push(BY[id].name)}
 }
 if(names.length)r.cgNew=(r.cgNew||[]).concat(names);
 return names;
}
/* called whenever ranked state is read. Closes finished seasons, queues the reward, softly resets PR. Returns true if a season ended. */
function rkSeasonCheck(r){
 const cur=rankedSeason();
 if(r.season==null){r.season=cur;r.sbest=r.pr;return false}
 if(cur<=r.season&&r.season<RK_LEGACY)return false; /* a legacy weekly season number counts as finished */
 if(r.sg>0){
  const k=rankedInfo(r.sbest).rank;
  r.rewards.push({season:r.season,rank:k,b:RK_REWARD.b[k],epic:RK_REWARD.epic[k],bells:RK_REWARD.bells[k]});
  if(r.rewards.length>12)r.rewards.shift();
  r.rkEnded=k; /* the UI shows a toast once, then clears this */
 }
 r.pr=Math.floor(r.pr*RK_KEEP);r.season=cur;r.sbest=r.pr;r.sg=0;r.last=null;
 return true;
}
/* what the waiting season rewards add up to, with part of the berries swapped for Conveyor pulls */
function rkRewSum(list){let b=0,cp=0,e=0,bl=0;list.forEach(x=>{const [p,m]=cpSplit(x.b);cp+=p;b+=m;e+=x.epic;bl+=x.bells});return {b,cp,e,bl}}
function rankedClaim(){
 const r=rkState(),o=rkRewSum(r.rewards);
 S.money+=o.b;S.cp+=o.cp;S.epic+=o.e;S.bells+=o.bl;r.rewards=[];
 return o;
}
/* ---- ghost teams: a real player's saved team, used as an opponent. Data from the cloud is untrusted, so it is cleaned here. ---- */
const rkClean=t=>String(t||'').replace(/[^\p{L}\p{N} _.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,16);
function rankedGhostClean(d,uid){
 if(!d||typeof d!=='object'||!Array.isArray(d.team))return null;
 const team=[];
 for(const c of d.team.slice(0,5)){
  if(!c||!BY[c.id]||(BY[c.id].ex&&!BY[c.id].rk))continue;
  const lv=Math.max(1,Math.min(1e5,Math.floor(+c.lv)||1)),star=Math.max(0,Math.min(10,Math.floor(+c.star)||0));
  const fx=(Array.isArray(c.fx)?c.fx:[]).filter(k=>FX[k]).slice(0,3);
  team.push({id:c.id,lv,star,fx});
 }
 if(!team.length)return null;
 const num=(v,lo,hi)=>{v=+v;return isFinite(v)?Math.max(lo,Math.min(hi,v)):0};
 const pf=d.prof&&typeof d.prof==='object'?d.prof:{};
 const top=(Array.isArray(pf.top)?pf.top:[]).slice(0,5).filter(c=>c&&BY[c.id]).map(c=>({id:c.id,lv:Math.floor(num(c.lv,1,1e5))||1,star:Math.floor(num(c.star,0,10))}));
 const prof={poo:num(pf.poo,0,1e300),bells:Math.floor(num(pf.bells,0,1e9)),col:num(pf.col,0,100),ach:num(pf.ach,0,100),pnl:num(pf.pnl,-1e300,1e300),top};
 return {uid:String(uid||''),name:rkClean(d.name)||'Farmer',pr:Math.max(0,Math.floor(+d.pr)||0),team,avatar:Math.floor(num(d.avatar,0,24)),prof};
}
const rkPow=c=>{const s=combatStats(c.id,c.lv,c.star);return s.hp*s.atk};
/* the n strongest cows of a ghost team, or null if the ghost has fewer */
function rankedGhostTeam(g,n){
 if(!g||g.team.length<n)return null;
 return g.team.slice().sort((a,b)=>rkPow(b)-rkPow(a)).slice(0,n).map(c=>({id:c.id,lv:c.lv,star:c.star,fx:c.fx.slice()}));
}
/* the public profile: a few headline numbers and the 5 strongest cows owned */
function rankedMyProf(){
 const own=Object.keys(S.cows).filter(id=>BY[id]),pool=COWS.filter(c=>!c.ex).length||1;
 const ach=typeof ACH!=='undefined'&&ACH.length?ACH.filter(a=>S.ach&&S.ach[a.id]).length/ACH.length*100:0;
 const top=own.map(id=>({id,lv:S.cows[id].lv,star:S.cows[id].star})).sort((a,b)=>rkPow(b)-rkPow(a)).slice(0,5);
 return {poo:Math.floor(S.poo||0),bells:S.bells|0,col:Math.round(Math.min(100,own.filter(id=>!BY[id].ex).length/pool*100)*10)/10,ach:Math.round(ach*10)/10,pnl:Math.round(S.pnl||0),top};
}
/* what to publish for others to fight: my 5 strongest barn cows */
function rankedMyTeam(){
 const d=(S.ranked&&S.ranked.teams&&S.ranked.teams.def||[]).filter(id=>id&&S.cows[id]&&S.barn.includes(id));
 if(d.length)return d.slice(0,5).map(id=>({id,lv:S.cows[id].lv,star:S.cows[id].star,fx:(S.cows[id].fx||[]).slice()}));
 return S.barn.filter(id=>S.cows[id]).map(id=>({id,lv:S.cows[id].lv,star:S.cows[id].star,fx:(S.cows[id].fx||[]).slice()}))
  .sort((a,b)=>rkPow(b)-rkPow(a)).slice(0,5);
}
let rkOppKey='',rkOppVal=null;
function rankedOpp(n){
 const r=rkState(),k=r.pr+':'+n+':'+r.seed;
 if(k!==rkOppKey){rkOppKey=k;rkOppVal=rankedGen(r.pr,n,r.seed)}
 return rkOppVal;
}
function rankedSquad(ids){return ids.map(id=>{const c=S.cows[id];return {id,lv:c.lv,star:c.star,fx:(c.fx||[]).slice()}})}
/* ranked fights per day (resets at midnight, Toronto time). Friendly fights and revenge raids do not count. */
const RK_DAILY=10;
const rankedLeft=()=>{const r=S.ranked||{};return Math.max(0,RK_DAILY-(r.dday===day(Date.now())?r.dn||0:0))};
function rankedCheck(mode,ids){
 const M=RK_MODES[mode];if(!M)return 'Pick a mode.';
 if(new Set(ids).size!==ids.length)return 'Duplicate cow.';
 if(ids.length<M.n[0]||ids.length>M.n[1])return M.n[0]===M.n[1]?'Pick exactly '+M.n[0]+'.':'Pick '+M.n[0]+' to '+M.n[1]+' cows.';
 for(const id of ids)if(!S.cows[id]||!S.barn.includes(id)||S.cows[id].st<1)return 'Every cow must be in the barn and have stamina.';
 return '';
}
/* ghost (optional) = {name,enemies} from rankedGhostTeam: fight a real player's team instead of a generated one */
function rankedPlay(mode,ids,ghost){
 if(rankedCheck(mode,ids)||rankedLeft()<1)return null;
 const rk=rkState(),today=day(Date.now());if(rk.dday!==today){rk.dday=today;rk.dn=0}rk.dn++;
 const before=rankedInfo(rk.pr),opp=ghost||rankedOpp(ids.length),squad=rankedSquad(ids);
 const seed=(Math.random()*4294967296)>>>0,f=rankedFight(squad,opp.enemies,seed);
 const dn=[];f.downed.forEach((d,i)=>{if(d)dn.push(i)});
 const rng=mulberry32(seed^0x9e3779b9),s=rankedSettle(mode,f.win,rk.pr,dn,rng),[cpn,bn]=cpSplit(s.berries);
 const res={mode,win:f.win,timeout:f.timeout,t:f.t,seed,from:rk.pr,pr:0,dpr:s.dpr,berries:bn,cp:cpn,epic:s.epic,
  gained:[],taken:[],hurt:[],downed:dn.map(i=>ids[i]),enemy:opp.enemies.map(e=>e.id),odds:null,foe:ghost?ghost.name:''};
 rk.pr=rankedApply(rk.pr,s.dpr);res.pr=rk.pr;rk.best=Math.max(rk.best,rk.pr);rk.sbest=Math.max(rk.sbest,rk.pr);rk.sg++;rkGrantCows(rk);
 if(f.win){rk.w++;rk.streak++;rk.bs=Math.max(rk.bs,rk.streak);S.money+=bn;S.cp+=cpn;S.epic+=s.epic;
  const pool=[...new Set(opp.enemies.map(e=>e.id))];
  for(let i=0;i<s.cows&&pool.length;i++){const id=pool.splice(Math.floor(rng()*pool.length),1)[0];lastPulls=[];give(BY[id]);res.gained.push({id,note:lastPulls[0]?lastPulls[0].note:''});lastPulls=[]}
 }else{rk.l++;rk.streak=0;
  for(const i of s.take){const id=ids[i];if(Object.keys(S.cows).length<2)break;
   S.taken.push({id,farm:Math.floor(rng()*FARMS.length),data:S.cows[id]});delete S.cows[id];S.barn=S.barn.filter(x=>x!==id);if(S.guard===id)S.guard='';if(picked===id)picked='';res.taken.push(id)}
  for(const i of s.stam){const c=S.cows[ids[i]];if(c){c.st=Math.max(0,c.st-1);res.hurt.push(ids[i])}}
 }
 res.rankChange=rankedInfo(rk.pr).tier-before.tier;
 rk.last=res;rk.seed=(Math.random()*4294967296)>>>0||1; /* a new opponent for the next match */
 return res;
}
