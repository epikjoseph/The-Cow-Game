/* Achievements: tiered, shown as a grid of icons with details on hover, each one pays a reward.
   rw on a family = the reward per tier: m berries, n free Normal pulls, c Conveyor pulls, e Epic pulls. A tier without one pays 1 Epic pull. */
const ROMAN=n=>{let s='';for(const [v,r] of [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){s+=r;n-=v}return s};
const TITLES=['Pioneer','Intermediate','Expert','Master'];
const tierTitle=t=>t<=4?TITLES[t-1]:'Master '+ROMAN(t-4);
const nextDay=s=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)};

const FAM=[
 {k:'cow',name:'Cow Game',bracket:1,icon:'cow',steps:[5,10,15,20,25,30],desc:n=>`Log in ${n} days in a row.`,val:()=>S.streak},
 {k:'dis',name:'Discipline',bracket:1,icon:'cal',steps:[7,14,30,90,180,365],desc:n=>`Play the game on ${n} different days.`,val:()=>S.days},
 {k:'pas',name:'Pasture',bracket:1,icon:'barn',steps:[10,25,50,100,COWS.length],desc:n=>`Collect ${n} different cows.`,val:()=>Object.keys(S.cows).length},
 {k:'bell',name:"Let's do this one last time",icon:'bell',steps:[50,100,500,1000],desc:n=>`Have ${n} Golden Cowbells.`,val:()=>S.bells},
 {k:'farm',name:'Farm',icon:'silo',steps:[10,25,50],desc:n=>`Grow your barn to level ${n} (${names[n-1]}).`,val:()=>S.tier+1},
 {k:'gmo',name:'GMO Expert',icon:'star',steps:[5,10],desc:n=>`Raise a cow to ${n} stars.`,val:()=>Math.max(0,...Object.values(S.cows).map(c=>c.star||0))},
 {k:'coin',name:'Coins',bracket:1,icon:'coin',steps:[3,5,10],desc:n=>`Reach a streak of ${n} in Coin Flip Streak, betting at least half your poo.`,val:()=>S.cfBest||0},
 {k:'dice',name:'Dice',bracket:1,icon:'dice',steps:[3,5,10],desc:n=>`Hit Lucky 7 ${n} times in Over/Under 7, betting at least half your poo each time.`,val:()=>S.sevens||0},
 {k:'rkr',name:'Ranked: Climber',icon:'star',steps:[1,2,3,4,5],desc:n=>`Reach ${RK_NAMES[n]} rank in Ranked Raids.`,val:()=>rankedInfo((S.ranked&&S.ranked.best)||0).rank},
 {k:'rkw',name:'Ranked: Winner',bracket:1,icon:'cow',steps:[1,10,50,100],desc:n=>`Win ${n} Ranked Raid${n>1?'s':''}.`,val:()=>(S.ranked&&S.ranked.w)||0},
 {k:'rks',name:'Ranked: On Fire',icon:'rocket',steps:[3,5,10],desc:n=>`Win ${n} Ranked Raids in a row.`,val:()=>(S.ranked&&S.ranked.bs)||0},
 {k:'rock',name:'Rocket',bracket:1,icon:'rocket',steps:[3,5,10,50],desc:n=>`Cash out at ${n}x or higher in Rocket Crash, betting at least half your poo.`,val:()=>S.crBest||0},
 /* the families below keep their early tiers small: berries or Normal pulls first, then Conveyor pulls, and Epic pulls only at the end */
 {k:'pul',name:'Pull Addict',bracket:1,icon:'gem',steps:[50,250,1000,5000],rw:[{n:1},{n:2},{c:2},{e:2}],desc:n=>`Pull ${n.toLocaleString('en-US')} cows.`,val:()=>S.ploop*100+S.pulls},
 {k:'fed',name:'Overfed',bracket:1,icon:'cow',steps:[25,75,150,250],rw:[{m:50},{m:150},{c:1},{e:1}],desc:n=>`Raise a cow to level ${n}.`,val:()=>Math.max(0,...Object.values(S.cows).map(c=>c.lv||0))},
 {k:'pie',name:'Pie Hunter',bracket:1,icon:'pie',steps:[1,10,50,200],rw:[{m:50},{n:2},{c:1},{e:1}],desc:n=>`Catch ${n} Golden Poo Pie${n>1?'s':''}.`,val:()=>S.pies||0},
 {k:'cnv',name:'Conveyor Shopper',bracket:1,icon:'belt',steps:[5,25,100,500],rw:[{m:75},{n:2},{c:2},{e:1}],desc:n=>`Take ${n} cows off the conveyors.`,val:()=>S.cbuys||0},
 {k:'eff',name:'Side Effects',bracket:1,icon:'potion',steps:[1,10,30,75],rw:[{m:75},{n:2},{c:2},{e:2}],desc:n=>n>1?`Own ${n} cows with an effect.`:'Own a cow with an effect.',val:()=>Object.values(S.cows).filter(c=>(c.fx||[]).length).length},
 {k:'moo',name:'Great Moo-ver',bracket:1,icon:'bell',steps:[1,3,8,15],rw:[{n:2},{c:1},{c:2},{e:1}],desc:n=>`Do the Great Moo-ving ${n>1?n+' times':'once'}.`,val:()=>S.resets||0},
 {k:'dgd',name:'Dungeon: Delver',bracket:1,icon:'door',steps:[10,30,60,100],rw:[{n:1},{c:1},{c:2},{e:2}],desc:n=>`Clear ${n} floors in one Dungeon run.`,val:()=>(S.dg&&S.dg.best)||0},
 {k:'dgr',name:'Dungeon: Regular',bracket:1,icon:'door',steps:[1,15,60,200],rw:[{m:75},{n:2},{c:2},{e:1}],desc:n=>`Finish ${n} Dungeon run${n>1?'s':''}.`,val:()=>(S.dg&&S.dg.runs)||0},
 {k:'hrd',name:'GMO Herd',bracket:1,icon:'star',steps:[1,10,30,60,COWS.filter(c=>!c.ex).length],rw:[{n:2},{c:1},{c:3},{e:2},{e:5}],desc:n=>`Own ${n} cow${n>1?'s':''} with 10 stars.`,val:()=>Object.values(S.cows).filter(c=>c.star>=10).length}
];
/* rewards */
const RW1={e:1};
const rwList=r=>[r.m?r.m+' berries':'',r.n?r.n+' Normal pull'+(r.n>1?'s':''):'',r.c?cpTxt(r.c):'',r.e?r.e+' Epic pull'+(r.e>1?'s':''):''].filter(Boolean);
const rwPay=r=>{S.money+=r.m||0;S.free+=r.n||0;S.cp+=r.c||0;S.epic+=r.e||0};
const rwSum=l=>l.reduce((o,a)=>{for(const k in a.rw)o[k]=(o[k]||0)+a.rw[k];return o},{});
let crBig=false;
const ACH=[];
FAM.forEach(f=>f.steps.forEach((goal,i)=>{const tier=i+1,of=f.steps.length;
 ACH.push({id:f.k+tier,tier,of,goal,fam:f,pal:Math.ceil(tier*6/of),icon:f.icon,name:f.bracket?`${f.name} ${tierTitle(tier)}`:f.name,desc:f.desc(goal),val:f.val,rw:f.rw?f.rw[i]:RW1,test:()=>f.val()>=goal})}));
ACH.push({id:'secret',secret:1,rw:RW1,icon:'balloon',name:'Up, up and away',desc:'Click the hot air balloon.',test:()=>!!S.balloon});
ACH.push({id:'secret2',secret:1,rw:RW1,icon:'rocket100',name:'To the moon',desc:'Cash out in Rocket Crash at 100x.',test:()=>!!S.cr100});
ACH.push({id:'secret3',secret:1,rw:{c:2},icon:'potion',name:'Triple scoop',desc:'Own a cow with all three effects.',test:()=>Object.values(S.cows).some(c=>FXK.every(k=>(c.fx||[]).includes(k)))});

/* 12x12 pixel glyphs. a/b = the tier material (dark/light), the rest are fixed colours */
const GL={
 cow:['ab........ba','aaooooooooaa','oowwwwwwwwoo','owwkkwwwwwwo','owwkkwwwwwwo','owwewwwwewwo','owwwwwwwwwwo','.owwppppwwo.','.owpoppopwo.','.owppppppwo.','..owwwwwwo..','...oooooo...'],
 cal:['..ab....ab..','oooooooooooo','oaaaaaaaaaao','oaaaaaaaaaao','owwwwwwwwwwo','owwwwwwwggwo','owwwwwwggwwo','owgwwwggwwwo','owwgwggwwwwo','owwwggwwwwwo','owwwwwwwwwwo','oooooooooooo'],
 barn:['....oooo....','..oooaaooo..','.ooaaaaaaoo.','ooaaaaaaaaoo','orrrrrrrrrro','orrrrrrrrrro','orrrkkkkrrro','orrrkkkkrrro','orrrkkkkrrro','orrrkkkkrrro','oooooooooooo','gggggggggggg'],
 bell:['....oooo....','....oaao....','...obaaao...','..obbaaaao..','..obbaaaao..','.obbaaaaaao.','.obbaaaaaao.','obbaaaaaaaao','oaaaaaaaaaao','oooooooooooo','....okko....','.....oo.....'],
 silo:['....oooo....','...oaaaao...','..oabaaaao..','..oooooooo..','..owwwwwwo..','..owwwwwwo..','..oooooooo..','..owwwwwwo..','..owwwwwwo..','..oooooooo..','..orrrrrro..','gggggggggggg'],
 star:['.....oo.....','....oaao....','....oaao....','...oabbao...','oooabbbbaooo','oaabbbbbbaao','.oaabbbbaao.','..oabbbbao..','..oabbbbao..','.oabbaabbao.','.oaao..oaao.','..oo....oo..'],
 coin:['....oooo....','..ooaaaaoo..','.oaabbbbaao.','.oabbbbbbao.','oabbobbobbao','oabbbbbbbbao','oabbbppbbbao','oabbbbbbbbao','.oabbbbbbao.','.oaabbbbaao.','..ooaaaaoo..','....oooo....'],
 dice:['.oooooooooo.','obbbbbbbbbbo','obwwaaaawwao','obwwaaaawwao','obaaaaaaaaao','obaaaawwaaao','obaaaawwaaao','obaaaaaaaaao','obwwaaaawwao','obwwaaaawwao','oaaaaaaaaaao','.oooooooooo.'],
 rocket:['.....oo.....','....oaao....','...oaaaao...','...owwwwo...','...owbbwo...','...owbbwo...','...owwwwo...','..oaowwoao..','.oaaowwoaao.','.oaa.oo.aao.','....yyyy....','.....yy.....'],
 pie:['............','....oooo....','..ooyyyyoo..','.oyybbbbyyo.','.oybbaabbyo.','oyybaaaabyyo','oyybaaaabyyo','.oybbaabbyo.','.oyybbbbyyo.','..ooyyyyoo..','....oooo....','............'],
 belt:['............','...oooooo...','...oaaaao...','...oabbao...','...oabbao...','...oaaaao...','oooooooooooo','okkkkkkkkkko','okwkkwwkkwko','okkkkkkkkkko','oooooooooooo','............'],
 potion:['....oooo....','....onno....','....owwo....','....owwo....','...owwwwo...','..owaaaawo..','.owaabbaawo.','.oaabbbbaao.','.oaaabbaaao.','.oaaaaaaaao.','..oaaaaaao..','...oooooo...'],
 door:['...oooooo...','..oaaaaaao..','.oaakkkkaao.','.oakkkkkkao.','oaakkkkkkaao','oaakkkkkkaao','oaakkkyykaao','oaakkkyykaao','oaakkkkkkaao','oaakkkkkkaao','oaakkkkkkaao','oooooooooooo'],
 gem:['............','..oooooooo..','.oabbbbbbao.','oabbaaaabbao','oooooooooooo','oaabbbbbbaao','.oaabbbbaao.','..oaabbaao..','...oaabao...','....oaao....','.....oo.....','............'],
 balloon:['...oooooo...','..orrrrrro..','.orrryyrrro.','.orryyyyrro.','.orryyyyrro.','.orrryyrrro.','..orryyrro..','...oryyro...','....oooo....','....o..o....','....onno....','....oooo....']
};
GL.rocket100=GL.rocket.map(r=>r.replace(/a/g,'r').replace(/b/g,'y'));
const TP=[null,{a:'#c4803f',b:'#f0b274'},{a:'#aab4c0',b:'#f2f6fb'},{a:'#f2b705',b:'#fff0a0'},{a:'#35c7e8',b:'#c6f7ff'},{a:'#a35cf0',b:'#e6ccff'},{a:'#ff5fb0',b:'#fff3a0'}];
const FIXED={o:'#2b1b12',w:'#fffaf0',k:'#3d3d3d',e:'#111',p:'#ff9db4',g:'#4cc24a',r:'#d8483c',y:'#ffd93d',n:'#a9713f'};
const glyph=(icon,pal)=>pixels(GL[icon],Object.assign({},FIXED,TP[pal]||{}));

const achTile=a=>{
 const on=!!S.ach[a.id],fresh=(S.achNew||[]).includes(a.id);
 const label=on?a.name+', unlocked':a.secret?'Secret achievement, locked':a.name+', locked';
 return `<div class="ach ${a.secret?'sec':'t'+a.pal} ${on?'on':'off'}${fresh?' fresh':''}" data-ach="${a.id}" tabindex="0" role="img" aria-label="${label}">${a.secret&&!on?'<b class="q">?</b>':glyph(a.icon,a.pal)}</div>`;
};
let achFilter='all';
const ACHT=['Bronze','Silver','Gold','Diamond','Amethyst','Rainbow'];
function achPanelHTML(){
 const n=ACH.filter(a=>S.ach[a.id]).length,pct=Math.round(n/ACH.length*100);
 const list=ACH.filter(a=>achFilter==='all'||(achFilter==='on')===!!S.ach[a.id]);
 return `<div class="panel achp"><div class="ahead"><div class="aring" style="--p:${pct}" role="img" aria-label="${n} of ${ACH.length} unlocked"><b>${pct}%</b></div><div class="grow"><h3 style="margin:0">Achievements</h3><b class="acount">${n} / ${ACH.length} unlocked</b></div></div><p class="mute">Hover or tap an icon for details and its reward: berries, free Normal pulls, Conveyor pulls or Epic pulls.</p>
 <div class="alegend" aria-label="Tiers">${ACHT.map((t,i)=>`<span class="ach t${i+1}"><i></i>${t}</span>`).join('')}</div>
 <div class="seg afilt" role="group" aria-label="Filter">${[['all','All'],['on','Unlocked'],['off','Locked']].map(([k,l])=>`<button data-act="achf" data-arg="${k}" aria-pressed="${achFilter===k}">${l}</button>`).join('')}</div>
 <div class="agrid">${list.length?list.map(achTile).join(''):'<small class="mute">Nothing here yet.</small>'}</div></div>`;
}

/* unlock check: also keeps the login streak and days played */
function achCheck(){
 const t=day(Date.now());
 if(!S.lastLogin||t>S.lastLogin){S.streak=S.lastLogin&&nextDay(S.lastLogin)===t?(S.streak||0)+1:1;S.lastLogin=t;S.days=(S.days||0)+1}
 let n=0;
 for(const a of ACH)if(!S.ach[a.id]&&a.test()){S.ach[a.id]=Date.now();rwPay(a.rw);S.achNew.push(a.id);ribbonQ.push(a);n++}
 return n;
}

/* hover details */
let achTipId=null;
function achTipDraw(){
 let t=$('#atip');if(!t){t=document.createElement('div');t.id='atip';t.setAttribute('role','tooltip');t.hidden=true;document.body.append(t)}
 const a=ACH.find(x=>x.id===achTipId),el=a&&tab==='Farm'&&$(`#view [data-ach="${a.id}"]`);
 if(!el){t.hidden=true;return}
 const on=S.ach[a.id],hide=a.secret&&!on,cur=a.val?Math.min(a.val(),a.goal):0;
 t.innerHTML=`<b class="atn">${hide?'Secret achievement':a.name}</b><span class="att">${a.secret?'Secret':'Tier '+a.tier+' of '+a.of}</span><p>${hide?'???':a.desc}</p>`
  +(!on&&a.val?`<div class="apb"><i style="width:${Math.round(cur/a.goal*100)}%"></i></div><small>Progress ${fmtS(cur)} / ${fmtS(a.goal)}</small>`:'')
  +(on?`<small class="ok">Unlocked ${new Date(on).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}</small>`:'')
  +`<small class="rw">Reward: ${hide?'???':rwList(a.rw).join(', ')}${on?' (claimed)':''}</small>`;
 let fa=getComputedStyle(el).getPropertyValue('--fa').trim();if(!fa||fa==='transparent')fa='#ff8ae6';t.style.setProperty('--fa',fa);
 t.hidden=false;
 const r=el.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
 let y=r.top-h-8;if(y<8)y=r.bottom+8;
 t.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';t.style.top=y+'px';
}
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target.closest&&e.target.closest('#view [data-ach]'),id=el?el.dataset.ach:null;if(id!==achTipId){achTipId=id;achTipDraw()}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('#view [data-ach]');achTipId=el?el.dataset.ach:null;achTipDraw()});
document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('#view [data-ach]');if(el){achTipId=el.dataset.ach;achTipDraw()}});
document.addEventListener('focusout',()=>{achTipId=null;achTipDraw()});
document.addEventListener('scroll',()=>{if(achTipId){achTipId=null;achTipDraw()}},true);

/* grassy ribbon: waits until a pull animation is done, bundles several unlocks into one */
const ribbonQ=[];let ribbonOn=false;
function ribbonPump(){
 if(ribbonOn||pullBusy||document.hidden||!ribbonQ.length)return;
 const list=ribbonQ.splice(0),n=list.length;ribbonOn=true;
 const r=document.createElement('button');r.id='ribbon';r.type='button';r.setAttribute('role','status');
 const head=n===1?'Achievement unlocked!':n+' achievements unlocked!';
 const name=n===1?list[0].name:list.slice(0,2).map(a=>a.name).join(' · ')+(n>2?' and '+(n-2)+' more':'');
 const desc=n===1?list[0].desc:'';
 r.innerHTML=`<span class="rt rl"></span><span class="rb"><span class="rk">${head}</span><b>${name}</b>${desc?`<span class="rd">${desc}</span>`:''}<small>+${rwList(rwSum(list)).join(', ')} · tap to see it on the Farm tab</small></span><span class="rt rr"></span>`;
 const end=()=>{clearTimeout(tm);r.classList.add('out');setTimeout(()=>{r.remove();ribbonOn=false;ribbonPump()},350)};
 const tm=setTimeout(end,6500);
 r.onclick=()=>{if(tab!=='Farm'){tab='Farm';confirmWhat='';sellId='';render()}end()};
 document.body.append(r);sfx('pie');
}
setInterval(ribbonPump,500);
