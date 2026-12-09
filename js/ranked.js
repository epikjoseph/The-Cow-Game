/* Ranked Raids: ladder logic. Pure except rankedPlay(), which applies a match to the save (S).
   Needs data.js, cowdata.js and combat.js loaded first (COWS, BY, cdata, combatStats, mulberry32, fight, FIGHT). */

const RK_NAMES=['Bronze','Silver','Gold','Platinum','Diamond','Survivor'];
const RK_MULT=[1,2,3,5,8,12];
/* PR needed to reach each of the 18 tiers (rank x 3 divisions) */
const RK_PR=[0,100,200,300,450,600,750,950,1150,1350,1600,1850,2100,2400,2700,3000,3350,3700];
/* opponent bands per rank: rarity low/high, level range, star range */
const RK_GEN=[
 {r:[0,1],lv:[1,10],st:[0,1]},{r:[1,2],lv:[8,25],st:[0,3]},{r:[2,3],lv:[20,50],st:[2,5]},
 {r:[3,4],lv:[40,80],st:[4,7]},{r:[4,5],lv:[70,120],st:[6,9]},{r:[4,5],lv:[100,150],st:[8,10]}];
const RK_SHARE=[.2,.45,.7],RK_SHARE_TOP=[.6,.75,.9];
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
 const rng=mulberry32(seed),t=rankedTier(pr),rank=t/3|0,d=t%3,g=RK_GEN[rank];
 const share=(rank===5?RK_SHARE_TOP:RK_SHARE)[d];
 /* division 1 uses the lower part of each range, division 3 the upper part */
 const w0=d*.3,w1=.4+d*.3,at=(rg,f)=>rg[0]+(rg[1]-rg[0])*f;
 const diff=.85+rng()*.3; /* the match difficulty roll, about +-15% on level */
 const used=new Set(),sup=id=>{const r=cdata(id).role;return r==='tank'||r==='support'};
 const cands=(r,need,reuse)=>COWS.filter(c=>c.r===r&&!c.ex&&(reuse||!used.has(c.id))&&(!need||sup(c.id)));
 const enemies=[];
 for(let i=0;i<n;i++){
  const need=n>=3&&i===0,r=rng()<share?g.r[1]:g.r[0],o=g.r[0]+g.r[1]-r;
  let p=cands(r,need,0);
  if(!p.length)p=cands(o,need,0);
  if(!p.length)p=cands(r,need,1);
  if(!p.length)p=cands(o,need,1);
  if(!p.length)p=cands(r,0,1);
  const c=p[Math.floor(rng()*p.length)];used.add(c.id);
  const lv=Math.max(1,Math.round(at(g.lv,w0+(w1-w0)*rng())*diff)),st=Math.round(at(g.st,w0+(w1-w0)*rng()));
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
function rkState(){
 S.ranked=Object.assign({pr:0,best:0,w:0,l:0,streak:0,seed:0,last:null},S.ranked);
 if(!S.ranked.seed)S.ranked.seed=(Math.random()*4294967296)>>>0||1;
 return S.ranked;
}
let rkOppKey='',rkOppVal=null;
function rankedOpp(n){
 const r=rkState(),k=r.pr+':'+n+':'+r.seed;
 if(k!==rkOppKey){rkOppKey=k;rkOppVal=rankedGen(r.pr,n,r.seed)}
 return rkOppVal;
}
function rankedSquad(ids){return ids.map(id=>{const c=S.cows[id];return {id,lv:c.lv,star:c.star,fx:(c.fx||[]).slice()}})}
function rankedCheck(mode,ids){
 const M=RK_MODES[mode];if(!M)return 'Pick a mode.';
 if(new Set(ids).size!==ids.length)return 'Duplicate cow.';
 if(ids.length<M.n[0]||ids.length>M.n[1])return M.n[0]===M.n[1]?'Pick exactly '+M.n[0]+'.':'Pick '+M.n[0]+' to '+M.n[1]+' cows.';
 for(const id of ids)if(!S.cows[id]||!S.barn.includes(id)||S.cows[id].st<1)return 'Every cow must be in the barn and have stamina.';
 return '';
}
function rankedPlay(mode,ids){
 if(rankedCheck(mode,ids))return null;
 const rk=rkState(),before=rankedInfo(rk.pr),opp=rankedOpp(ids.length),squad=rankedSquad(ids);
 const seed=(Math.random()*4294967296)>>>0,f=rankedFight(squad,opp.enemies,seed);
 const dn=[];f.downed.forEach((d,i)=>{if(d)dn.push(i)});
 const rng=mulberry32(seed^0x9e3779b9),s=rankedSettle(mode,f.win,rk.pr,dn,rng);
 const res={mode,win:f.win,timeout:f.timeout,t:f.t,seed,from:rk.pr,pr:0,dpr:s.dpr,berries:s.berries,epic:s.epic,
  gained:[],taken:[],hurt:[],downed:dn.map(i=>ids[i]),enemy:opp.enemies.map(e=>e.id),odds:null};
 rk.pr=rankedApply(rk.pr,s.dpr);res.pr=rk.pr;rk.best=Math.max(rk.best,rk.pr);
 if(f.win){rk.w++;rk.streak++;S.money+=s.berries;S.epic+=s.epic;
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
