/* Shared by tools/simulate-run.js and tools/test-dungeon.js: loads the real game code into a sandbox and plays runs with a simple bot.
   Nothing here is part of the game itself. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..');
const src=['data.js','cowdata.js','combat.js','enemies.js','dungeon.js'].map(f=>fs.readFileSync(path.join(root,'js',f),'utf8')).join('\n;\n');
const G=vm.runInNewContext(src+'\n;({COWS,BY,R,Dg,RELICS,RELIC_ORDER,DG_TUNE,NODE,EVENTS,BOSS_COW,cdata,mulberry32,FIGHT,Battle,fight,encounter,ABILITY,ROLE,combatStats,isBossFloor,bossOf,actSpan,actOf,bossFloorFrom,floorBudget})');
const {Dg,RELICS,DG_TUNE,mulberry32}=G;
const avgHp=run=>run.squad.reduce((a,c)=>a+c.hpf,0)/run.squad.length;
/* the bot: a sensible but not clever player */
function botRun(ids,seed,lv,star,dg,stats,o={}){
  const cows={};for(const id of ids)cows[id]={lv,star,fx:[]};
  const st=Dg.start(dg,cows,ids,seed,false,1e9,'x');if(st.err)throw new Error(st.err);
  let run=st.run,guard=0;
  while(dg.run&&guard++<4000){
    if(o.roundtrip){const c=Dg.clean(JSON.parse(JSON.stringify(dg.run)));if(!c)throw new Error('run failed to survive a save: stage '+dg.run.stage);dg.run=c;run=c}
    const hp=avgHp(run);
    if(run.stage==='map'){
      const n=run.nodes;let i=0;const has=t=>n.findIndex(x=>x.type===t);
      const score=x=>({boss:99,rest:hp<.6?9:hp<.8?4:0,shop:run.clovers>=45?7:run.clovers>=20&&hp<.7?6:1,elite:hp>.8&&run.floor>3?6:0,event:hp>.5?3:1,fight:5})[x.type];
      let b=-1;n.forEach((x,k)=>{const s=score(x);if(s>b){b=s;i=k}});
      Dg.take(run,i,dg);stats.nodes[run.node.type]=(stats.nodes[run.node.type]||0)+1;
    }else if(run.stage==='fight'){
      const hpIn=avgHp(run),isBoss=run.node.type==='boss',fl=run.floor;
      const b=Dg.battle(run,{auto:true});let g=0;while(!b.over&&g++<5000)b.step();
      const sum=Dg.fightDone(run,b,dg);stats.fights++;stats.fightT.push(b.t);if(b.t>=90)stats.timeouts++;
      if(isBoss){const a=stats.boss[fl]||(stats.boss[fl]={n:0,w:0,hp:[]});a.n++;a.hp.push(hpIn);if(b.win)a.w++}
      else if(!b.win)stats.lossHp.push(hpIn);
      if(!b.win){stats.diedAt[run.node.type]=(stats.diedAt[run.node.type]||0)+1;stats.diedFloor.push(run.floor);Dg.end(dg,run,'x');break}
    }else if(run.stage==='pick'){
      const o=run.pick.opts;let k=o.findIndex(id=>RELICS[id].fits&&RELICS[id].fits(run.squad));if(k<0)k=0;
      stats.picked[o[k]]=(stats.picked[o[k]]||0)+1;stats.offered++;if(RELICS[o[k]].fits&&RELICS[o[k]].fits(run.squad))stats.fitPick++;Dg.choose(run,k);
    }else if(run.stage==='shop'){
      stats.shopClovers.push(run.clovers);const items=run.shop.items;
      let acted=true;while(acted){acted=false;
        const lowest=run.squad.reduce((a,c,i)=>c.hpf<run.squad[a].hpf?i:a,0);
        const rk={relic:0,heal:avgHp(run)<.65?-1:1,feed:2,horns:3,train:4};
        const order=items.map((it,i)=>i).sort((a,b)=>rk[items[a].k]-rk[items[b].k]);
        for(const i of order){const it=items[i];if(it.sold||run.clovers<it.price)continue;if(it.k==='heal'&&avgHp(run)>.75)continue;
          const tg=it.k==='feed'?lowest:run.squad.findIndex((c,k)=>Dg.canTarget(run,it,k));
          if(Dg.needsTarget(it)&&tg<0)continue;
          if(Dg.buy(run,i,tg)){stats.bought[it.k]=(stats.bought[it.k]||0)+1;acted=true;break}}
      }
      Dg.leave(run);
    }else if(run.stage==='rest'){
      if(hp<.75||run.squad.every(c=>c.abUp>=DG_TUNE.abMax)){Dg.rest(run,'heal');stats.rested.heal++}
      else{const i=run.squad.reduce((a,c,k)=>c.abUp<run.squad[a].abUp?k:a,0);Dg.rest(run,'train',i);stats.rested.train++}
    }else if(run.stage==='event'){
      const e=Dg.eventOf(run);stats.events[e.id]=(stats.events[e.id]||0)+1;
      let k=e.opts.findIndex((o,i)=>(!o.need||run.clovers>=o.need)&&o.label!=='Bet everything'&&!/^(Leave|Walk|Decline)/.test(o.label));if(k<0)k=e.opts.length-1;
      if(e.id==='trough'&&hp>.7)k=1;if(e.id==='scarecrow'&&hp<.6)k=1;
      Dg.eventPick(run,k,dg);Dg.leave(run);
    }
  }
  return dg.recap;
}

const freshDg=(all=false)=>{const dg={best:all?999:0,runs:0,hay:5,hayAt:0,relics:[],daily:'',run:null,bossKills:{},bellPaid:0,dailyLast:null,recap:null};Dg.unlock(dg);return dg};
const newStats=()=>({boss:{},lossHp:[],nodes:{},fights:0,fightT:[],timeouts:0,diedAt:{},diedFloor:[],picked:{},offered:0,fitPick:0,shopClovers:[],bought:{},rested:{heal:0,train:0},events:{}});
module.exports={G,botRun,freshDg,newStats,avgHp};
