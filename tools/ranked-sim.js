/* Ranked simulator. Run from the project root:  node tools/ranked-sim.js [runs]
   For every tier it plays a mirror squad (made by the same generator) against the tier's opponents, then
   the same squad with more or fewer levels and stars, to show win rates and timeouts. Tune RK_GEN and RK_PR from this. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=['data.js','cowdata.js','combat.js','ranked.js'].map(f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8')).join('\n;\n');
const G=vm.runInNewContext(src+'\n;({RK_PR,RK_NAMES,RK_MODES,rankedGen,rankedFight,rankedInfo,rankedSettle,rankedApply})');
const RUNS=+process.argv[2]||40,SIZES=[1,3,5,10];
const mid=t=>G.RK_PR[t]+((G.RK_PR[Math.min(17,t+1)]-G.RK_PR[t])>>1);
function rate(t,n,dl,ds){
 let w=0,to=0,tt=0;
 for(let i=0;i<RUNS;i++){
  const opp=G.rankedGen(mid(t),n,1000+i).enemies,me=G.rankedGen(mid(t),n,500000+i).enemies
   .map(e=>({id:e.id,lv:Math.max(1,Math.round(e.lv*(1+dl))),star:Math.max(0,Math.min(10,e.star+ds)),fx:[]}));
  const f=G.rankedFight(me,opp,i*31+7);if(f.win)w++;if(f.timeout)to++;tt+=f.t;
 }
 return {w:Math.round(w/RUNS*100),to:Math.round(to/RUNS*100),t:Math.round(tt/RUNS)};
}
const pad=(s,n)=>String(s).padEnd(n);
console.log('Mirror squad win % (timeout %) per tier. Columns: team size.   runs per cell: '+RUNS);
console.log(pad('tier',14)+SIZES.map(n=>pad(n+'v'+n,13)).join(''));
const t0=Date.now();
for(let t=0;t<18;t++){
 const inf=G.rankedInfo(G.RK_PR[t]);
 console.log(pad(inf.label,14)+SIZES.map(n=>{const r=rate(t,n,0,0);return pad(r.w+'% ('+r.to+'%)',13)}).join(''));
}
console.log('\nSensitivity at 3v3: win % when the squad has different levels or stars');
console.log(pad('tier',14)+['-20% lv','-1 star','even','+1 star','+20% lv','+2 stars'].map(s=>pad(s,10)).join(''));
for(let t=1;t<18;t+=3){
 const inf=G.rankedInfo(G.RK_PR[t]);
 console.log(pad(inf.label,14)+[[-.2,0],[0,-1],[0,0],[0,1],[.2,0],[0,2]].map(([a,b])=>pad(rate(t,3,a,b).w+'%',10)).join(''));
}
console.log('\n'+(Date.now()-t0)+' ms');
