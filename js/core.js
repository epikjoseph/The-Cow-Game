const day=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto'}).format(t);
const fresh=()=>({v:1,poo:0,run:0,money:0,moneyAcc:0,tier:0,top:1,cloud:0,cows:{},barn:[],free:5,epic:0,cp:0,pulls:0,pnl:0,pclaim:{},ploop:0,daily:'',fday:'',fights:0,bells:0,resets:0,streak:0,lastLogin:'',days:0,ach:{},achNew:[],balloon:0,rivals:null,taken:[],guard:'',cf:null,lockUntil:0,lockReady:0,ranked:{pr:0,best:0,w:0,l:0,streak:0,seed:0,last:null},dg:{best:0,runs:0,hay:5,hayAt:0,relics:[],daily:'',run:null,squad:[],floor:1,kind:'fight',bossKills:{},bellPaid:0,dailyLast:null,recap:null},last:Date.now()});
let pullBusy=false,sellId='',keepSel=[],S=fresh(),picked='',tab='Barn',storageOK=true,lastPulls=[],fightMsg='',confirmWhat='';
const $=s=>document.querySelector(s);
function fmt(n){
 if(n<1000)return String(Math.floor(n*10+1e-7)/10);
 if(n<1e6)return Math.floor(n).toLocaleString('en-US');
 for(const [v,u] of [[1e18,'quintillion'],[1e15,'quadrillion'],[1e12,'trillion'],[1e9,'billion'],[1e6,'million']])if(n>=v)return Math.floor(n/v*100+1e-7)/100+' '+u;
}
/* Conveyor pulls (S.cp): each one takes any single cow off a conveyor for free, and they are used before berries.
   Dungeon and Ranked berry rewards of 350 or more are partly paid in them: one always, then up to half of the reward, each in place of CPV berries. */
const CPV=350,CP_MAX=10;
const cpSplit=n=>{const p=n>=CPV?Math.min(CP_MAX,Math.max(1,Math.floor(n/(CPV*2)))):0;return [p,n-p*CPV]};
const cpTxt=n=>n+' Conveyor pull'+(n===1?'':'s');
/* "1,100 berries and 2 Conveyor pulls" for a reward of n berries */
const payTxt=n=>{const [p,b]=cpSplit(n);return (b||!p?b.toLocaleString('en-US')+' berries':'')+(p?(b?' and ':'')+cpTxt(p):'')};
const stam=c=>c.st;
/* tab locks. S.top = the best barn level ever reached. A tab someone already used before the locks existed stays open. */
const usedTab=t=>t==='Raids'?!!S.ranked&&((S.ranked.w||0)+(S.ranked.l||0)>0):t==='Dungeon'?!!S.dg&&(S.dg.runs>0||!!S.dg.run):t==='Conveyor'?!!(S.cloud||S.belt2):t==='Charity'?!!(S.pnl||S.cf||S.cfBest||S.sevens||S.crBest):false;
const isOpen=t=>!UNLOCK[t]||Math.max(S.top||1,S.tier+1)>=UNLOCK[t]||usedTab(t);
const rate1=id=>{const c=S.cows[id],r=BY[id].r;return BASE[r]*c.lv*2**Math.floor(c.lv/25)*(1+c.star)*(1-.25*(3-c.st))*(1+.02*S.bells)};
const rate=()=>S.barn.reduce((a,id)=>a+rate1(id),0);
const fmtS=n=>{if(n<1e6)return Math.floor(n).toLocaleString('en-US');for(const [v,u] of [[1e18,'Qi'],[1e15,'Qa'],[1e12,'T'],[1e9,'B'],[1e6,'M']])if(n>=v)return (Math.floor(n/v*100+1e-7)/100)+u;return String(n)};
const hasFx=(id,k)=>{const c=S.cows[id];return !!c&&Array.isArray(c.fx)&&c.fx.includes(k)};
const growth=id=>hasFx(id,'noneuc')?1+.15*.8:1.15;
const midasMin=(r,star)=>MIDAS[r]*(1+star);
const midasRate=()=>S.barn.reduce((a,id)=>hasFx(id,'midas')?a+midasMin(BY[id].r,S.cows[id].star)/60:a,0);
const upCost=id=>Math.ceil(COST[BY[id].r]*growth(id)**(S.cows[id].lv-1));
const upCost10=id=>{let t=0;for(let i=0;i<10;i++)t+=Math.ceil(COST[BY[id].r]*growth(id)**(S.cows[id].lv-1+i));return t};
const earn=n=>{S.poo+=n;S.run+=n};
/* advance the game by ms of elapsed time */
function advance(ms){
 earn(rate()*ms/1000);
 for(const c of Object.values(S.cows)){if(c.st<3){c.acc+=ms;while(c.acc>=REGEN&&c.st<3){c.acc-=REGEN;c.st++}}if(c.st>=3)c.acc=0}
 const mr=midasRate();if(mr>0){S.moneyAcc+=mr*ms/1000;const n=Math.floor(S.moneyAcc);S.moneyAcc-=n;S.money+=n}else S.moneyAcc=0;
}
/* clock set backwards pays nothing */
function tick(){
 const now=Date.now();let gap=now-S.last;if(gap<=0)return 0;S.last=now;gap=Math.min(gap,OFFMAX);
 const before=S.poo;for(let left=gap;left>0;left-=6e4)advance(Math.min(left,6e4));return S.poo-before;
}
function load(text){const d=JSON.parse(text);if(!d||d.v!==1||typeof d.poo!=='number'||typeof d.cows!=='object'||!Array.isArray(d.barn))throw 0;const s=Object.assign(fresh(),d);if(d.top===undefined)s.top=s.resets>0?50:s.tier+1;const move={};for(const id of Object.keys(s.cows)){const m=/^(\d)-(\d+)$/.exec(id);if(!m)continue;const c=COWS.filter(k=>k.r===+m[1])[m[2]-1];if(c){s.cows[c.id]=s.cows[id];move[id]=c.id}else s.free++;delete s.cows[id]}s.barn=s.barn.map(id=>move[id]||id);s.barn=s.barn.filter(id=>BY[id]&&s.cows[id]).slice(0,CAP[s.tier]);for(const id in s.cows)if(!BY[id])delete s.cows[id];s.dg=Object.assign(fresh().dg,s.dg&&typeof s.dg==='object'?s.dg:{});s.dg.squad=(Array.isArray(s.dg.squad)?s.dg.squad:[]).filter(id=>s.cows[id]).slice(0,3);if(!['fight','elite','boss'].includes(s.dg.kind))s.dg.kind='fight';s.dg.floor=Math.max(1,Math.min(99,Math.floor(+s.dg.floor)||1));s.dg.bossKills=s.dg.bossKills&&typeof s.dg.bossKills==='object'&&!Array.isArray(s.dg.bossKills)?s.dg.bossKills:{};for(const k of ['best','runs','bellPaid'])s.dg[k]=Math.max(0,Math.floor(+s.dg[k])||0);s.dg.run=s.dg.run?Dg.clean(s.dg.run):null;if(!s.dg.recap||typeof s.dg.recap!=='object')s.dg.recap=null;if(!s.dg.dailyLast||typeof s.dg.dailyLast!=='object')s.dg.dailyLast=null;if(typeof s.dg.daily!=='string')s.dg.daily='';Dg.unlock(s.dg);Dg.hay(s.dg,Date.now());s.moneyAcc=0;for(const c of Object.values(s.cows)){delete c.mut;if(!Array.isArray(c.fx))c.fx=[]}for(const t of s.taken||[]){if(t.data){delete t.data.mut;if(!Array.isArray(t.data.fx))t.data.fx=[]}}return s}
function save(){if(window.cowDup)return;try{localStorage.setItem(KEY,JSON.stringify(S));storageOK=true}catch(e){storageOK=false}}
function toast(t,k){const e=$('#toast');e.hidden=true;void e.offsetWidth;e.textContent=t;e.dataset.k=k||'';e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,3500)}
function roll(odds){let x=Math.random()*100,r=0;for(;r<5;r++){x-=odds[r];if(x<0)break}while(!odds[r])r--;const pool=COWS.filter(c=>c.r===r&&!c.ex);return pool[Math.floor(Math.random()*pool.length)]}
/* stars: c.dup = duplicates saved up toward the next star */
const starNeed=(r,star)=>r===5?MSTAR[star]||1:1;
const addDup=(o,r,n)=>{o.dup=(o.dup||0)+n;while(o.star<10&&o.dup>=starNeed(r,o.star)){o.dup-=starNeed(r,o.star);o.star++}if(o.star>=10)o.dup=0};
/* how many duplicates went into a cow so far */
const dupsIn=(c,r)=>{let n=c.dup||0;for(let i=0;i<(c.star||0);i++)n+=starNeed(r,i);return n};
function give(c,fx=[]){
 let o=S.cows[c.id],note,added=[];
 if(!o){S.cows[c.id]={lv:1,star:0,st:3,acc:0,fx:[...fx]};added=[...fx];if(S.barn.length<CAP[S.tier]){S.barn.push(c.id);sortBarn();note='New, moved into the barn'}else note='New, waiting in the pasture'}
 else{
  if(!Array.isArray(o.fx))o.fx=[];
  added=fx.filter(k=>!o.fx.includes(k));o.fx.push(...added);
  if(o.star<10){const was=o.star;addDup(o,c.r,1);note=o.star>was?'Duplicate, now '+o.star+(o.star===1?' star':' stars'):'Duplicate, '+o.dup+' of '+starNeed(c.r,o.star)+' to the next star'}
  else{S.money+=REFUND[c.r];note='Max stars, refunded '+REFUND[c.r]+' berries'}
 }
 if(added.length)note+=', '+(o?'gained ':'with ')+fxNames(added);
 lastPulls.push({c,note,nw:!o,fx:[...fx]});
}
function pull(kind){
 lastPulls=[];
 if(kind==='start'){if(!S.free)return;while(S.free){S.free--;give(roll(ODDS),rollFx())}}
 if(kind==='daily'){const d=day(Date.now());if(S.daily>=d)return;S.daily=d;give(roll(ODDS),rollFx())}
 if(kind==='normal'){if(S.money<PULLP)return;S.money-=PULLP;give(roll(ODDS),rollFx())}
 if(kind==='normal10'){if(S.money<PULLP*10)return;S.money-=PULLP*10;for(let i=0;i<10;i++)give(roll(ODDS),rollFx())}
 if(kind==='epic'){if(!S.epic)return;S.epic--;give(roll(EPIC),rollFx())}
 if(kind==='epic10'){if(S.epic<10)return;S.epic-=10;for(let i=0;i<10;i++)give(roll(EPIC),rollFx())}
 S.pulls+=lastPulls.length;
}
