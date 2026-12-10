/* Profile pictures: 25 cow portraits drawn as small SVGs. Pick one with avatarSVG(index). No animation.
   Each entry: background (two colours + a pattern), hide, spots, muzzle, horn colour, eye style and an accessory. */
const AVATARS=[
 {bg:['#ffd36b','#ff8a3d'],pt:'rays',hide:'#ffffff',spot:'#2b2b2b',mz:'#ffb3c1',horn:'#f3e2b3',eye:'dot',acc:'none'},
 {bg:['#8fe3ff','#3a8dff'],pt:'dots',hide:'#f4efe6',spot:'#7a4a2a',mz:'#f6c1a8',horn:'#e8d6a8',eye:'happy',acc:'flower'},
 {bg:['#c7f59a','#3fb86a'],pt:'rings',hide:'#8b5a3c',spot:'#5a3522',mz:'#f0c9a0',horn:'#fff3d6',eye:'dot',acc:'leaf'},
 {bg:['#ffb3d9','#e0428a'],pt:'hearts',hide:'#ffe1ec',spot:'#ff7aa8',mz:'#ff9ab8',horn:'#fff',eye:'lash',acc:'bow'},
 {bg:['#d0b8ff','#6a3fd0'],pt:'stars',hide:'#2b2440',spot:'#14101f',mz:'#9a85d6',horn:'#ffd84a',eye:'glow',acc:'crown'},
 {bg:['#fff0b8','#f2b134'],pt:'dots',hide:'#ffe066',spot:'#e0a010',mz:'#fff3c4',horn:'#fff',eye:'dot',acc:'shades'},
 {bg:['#a8f0e6','#1aa39a'],pt:'waves',hide:'#ffffff',spot:'#1f6f8a',mz:'#a8e0f0',horn:'#d8e6ef',eye:'happy',acc:'headphones'},
 {bg:['#ffcaa8','#ff6a3d'],pt:'rays',hide:'#c0602a',spot:'#7a3410',mz:'#ffd0a8',horn:'#fff3d6',eye:'dot',acc:'bandana'},
 {bg:['#e6e6e6','#7a8796'],pt:'rings',hide:'#3a3f47',spot:'#1c1f24',mz:'#b9c2cc',horn:'#e9e2d0',eye:'dot',acc:'tophat'},
 {bg:['#bdf4ff','#5fb7ff'],pt:'snow',hide:'#ffffff',spot:'#b9e3ff',mz:'#ffd6e0',horn:'#e8f6ff',eye:'happy',acc:'beanie'},
 {bg:['#ffe3a8','#d98a2a'],pt:'dots',hide:'#d9a066',spot:'#8a5a2a',mz:'#ffe0b8',horn:'#fff',eye:'lash',acc:'straw'},
 {bg:['#ff9aa8','#c4243a'],pt:'stars',hide:'#ffffff',spot:'#c4243a',mz:'#ffc1cc',horn:'#ffe9a8',eye:'dot',acc:'star'},
 {bg:['#b8ffcf','#2fae68'],pt:'clover',hide:'#e9fff0',spot:'#3fbf6f',mz:'#ffd6c8',horn:'#fff',eye:'happy',acc:'clover'},
 {bg:['#2a2f5a','#0d1030'],pt:'stars',hide:'#4a5bd0',spot:'#2a3590',mz:'#a8b6ff',horn:'#ffe066',eye:'glow',acc:'moon'},
 {bg:['#ffd9f0','#a35fd0'],pt:'hearts',hide:'#f6e9ff',spot:'#c59af0',mz:'#ffc4e6',horn:'#fff',eye:'lash',acc:'flower'},
 {bg:['#ffe8c2','#ff9f43'],pt:'waves',hide:'#ff9f43',spot:'#ffffff',mz:'#ffe0c2',horn:'#fff',eye:'happy',acc:'none'},
 {bg:['#c9f0ff','#2a7fd0'],pt:'bubbles',hide:'#2a7fd0',spot:'#145090',mz:'#9fd0ff',horn:'#e8f6ff',eye:'dot',acc:'goggles'},
 {bg:['#f4ffb8','#9ad02a'],pt:'dots',hide:'#ffffff',spot:'#6a9a10',mz:'#f6c1a8',horn:'#f3e2b3',eye:'dot',acc:'cap'},
 {bg:['#ffd0c4','#ff5f6d'],pt:'rings',hide:'#2b2b2b',spot:'#ffffff',mz:'#ff9fb0',horn:'#ffe9a8',eye:'happy',acc:'headphones'},
 {bg:['#e8dcff','#7f6aff'],pt:'bubbles',hide:'#ffffff',spot:'#7f6aff',mz:'#ffd6e8',horn:'#fff',eye:'lash',acc:'bow'},
 {bg:['#fff6d6','#e0b84a'],pt:'rays',hide:'#f2d27a',spot:'#c9962a',mz:'#fff0c4',horn:'#fff',eye:'glow',acc:'crown'},
 {bg:['#d6fff6','#36c9b0'],pt:'snow',hide:'#cfe9ff',spot:'#7fb6e0',mz:'#ffffff',horn:'#e8f6ff',eye:'happy',acc:'scarf'},
 {bg:['#ffc4a8','#b8481c'],pt:'dots',hide:'#5a3020',spot:'#2a140a',mz:'#d89a7a',horn:'#fff3d6',eye:'dot',acc:'shades'},
 {bg:['#1a0a10','#5a0a18'],pt:'rings',hide:'#0b0b10',spot:'#e01a33',mz:'#3a1118',horn:'#e01a33',eye:'red',acc:'none'},
 {bg:['#fff','#ffd84a'],pt:'stars',hide:'#ffffff',spot:'#ffb3c1',mz:'#ffc1cc',horn:'#ffe066',eye:'happy',acc:'halo'}
];
let avN=0;
function avatarSVG(i){
 const a=AVATARS[((i|0)%AVATARS.length+AVATARS.length)%AVATARS.length],u='av'+(++avN);
 const P=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`,C=(x,y,r,f,s='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s}/>`;
 const W='rgba(255,255,255,.28)';
 const pat={
  rays:[...Array(12)].map((_,k)=>`<path d="M32 32L${32+40*Math.cos(k*Math.PI/6)} ${32+40*Math.sin(k*Math.PI/6)}L${32+40*Math.cos(k*Math.PI/6+.26)} ${32+40*Math.sin(k*Math.PI/6+.26)}z" fill="${W}"/>`).join(''),
  dots:[[10,12],[52,10],[8,44],[56,40],[20,56],[46,57],[30,6]].map(([x,y])=>C(x,y,3,W)).join(''),
  rings:`<circle cx="32" cy="32" r="22" fill="none" stroke="${W}" stroke-width="3"/><circle cx="32" cy="32" r="29" fill="none" stroke="${W}" stroke-width="2"/>`,
  hearts:[[10,14],[54,12],[8,46],[55,44]].map(([x,y])=>P(`M${x} ${y+3}c-3-2-4-4-2.5-5 1 0 2 .5 2.5 1.5.5-1 1.5-1.5 2.5-1.5 1.5 1 .5 3-2.5 5z`,W)).join(''),
  stars:[[10,12,3],[54,10,2.5],[7,42,2],[57,44,3],[30,5,2]].map(([x,y,r])=>P(`M${x} ${y-r*1.6}l${r*.5} ${r*1.1} ${r*1.1} ${r*.5}-${r*1.1} ${r*.5}-${r*.5} ${r*1.1}-${r*.5}-${r*1.1}-${r*1.1}-${r*.5} ${r*1.1}-${r*.5}z`,'rgba(255,255,255,.55)')).join(''),
  waves:`<path d="M-2 14q8-6 16 0t16 0 16 0 16 0M-2 52q8-6 16 0t16 0 16 0 16 0" stroke="${W}" stroke-width="3" fill="none"/>`,
  snow:[[10,12],[54,14],[8,46],[56,48],[30,6]].map(([x,y])=>`<path d="M${x-3} ${y}h6M${x} ${y-3}v6M${x-2} ${y-2}l4 4M${x+2} ${y-2}l-4 4" stroke="rgba(255,255,255,.6)" stroke-width="1.2"/>`).join(''),
  clover:[[10,12],[54,12],[9,48],[55,48]].map(([x,y])=>C(x-1.5,y,1.8,W)+C(x+1.5,y,1.8,W)+C(x,y-2.2,1.8,W)).join(''),
  bubbles:[[10,14,4],[54,10,3],[8,46,3],[56,44,5],[46,58,2.5]].map(([x,y,r])=>C(x,y,r,'none',`stroke="${W}" stroke-width="1.5"`)).join('')
 }[a.pt]||'';
 const ln='#2a1a14',st=`stroke="${ln}" stroke-width="1.6" stroke-linejoin="round"`;
 /* ears, horns, head */
 let s=`<defs><radialGradient id="${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${a.bg[0]}"/><stop offset="1" stop-color="${a.bg[1]}"/></radialGradient><clipPath id="${u}c"><circle cx="32" cy="32" r="32"/></clipPath></defs>`;
 s+=`<g clip-path="url(#${u}c)"><rect width="64" height="64" fill="url(#${u})"/>${pat}`;
 /* shoulders */
 s+=P('M8 66q2-16 24-17 22 1 24 17z',a.hide,st)+P('M20 66q2-9 12-10',a.spot,'opacity=".6"');
 if(a.acc==='scarf')s+=P('M14 54q18 8 36 0l2 6q-20 8-40 0z','#ff6a5a',st)+P('M40 58l6 10h-7l-3-9z','#e0442f',st);
 if(a.acc==='bandana')s+=P('M14 52q18 9 36 0l-18 13z','#e0442f',st)+C(26,56,1.2,'#fff')+C(36,56,1.2,'#fff')+C(31,60,1.2,'#fff');
 const horns=P('M19 17q-6-6-4-12 4 4 9 7z',a.horn,st)+P('M45 17q6-6 4-12-4 4-9 7z',a.horn,st);
 if(a.acc!=='tophat'&&a.acc!=='beanie'&&a.acc!=='cap')s+=horns;
 s+=P('M15 22q-11-2-12 5 7 4 14 0z',a.hide,st)+P('M12 24q-5 0-6 2.5 4 1.5 7 0z',a.mz)+P('M49 22q11-2 12 5-7 4-14 0z',a.hide,st)+P('M52 24q5 0 6 2.5-4 1.5-7 0z',a.mz);
 s+=P('M32 10c11 0 17 8 17 18 0 6-2 11-4 15H19c-2-4-4-9-4-15 0-10 6-18 17-18z',a.hide,st);
 s+=P('M18 18q5-6 11-4-1 7-7 9-4 0-4-5z',a.spot)+P('M44 30q4-1 4.5 3-2 4-5 2z',a.spot);
 /* muzzle */
 s+=`<ellipse cx="32" cy="42" rx="14" ry="9" fill="${a.mz}" ${st}/>`+`<ellipse cx="26.5" cy="42" rx="2" ry="2.6" fill="${ln}" opacity=".75"/><ellipse cx="37.5" cy="42" rx="2" ry="2.6" fill="${ln}" opacity=".75"/>`+P('M29 47q3 2 6 0',' none',`stroke="${ln}" stroke-width="1.4" stroke-linecap="round"`);
 /* eyes and cheeks */
 const eye=(x)=>a.eye==='happy'?P(`M${x-3.5} 29q3.5-4 7 0`,'none',`stroke="${ln}" stroke-width="2.2" stroke-linecap="round"`)
  :a.eye==='lash'?`<ellipse cx="${x}" cy="28.5" rx="3" ry="3.6" fill="${ln}"/>${C(x+1,27.3,1.1,'#fff')}`+P(`M${x-3} 25.5l-2-2M${x+3} 25.5l2-2M${x} 24.6v-2.4`,'none',`stroke="${ln}" stroke-width="1.2" stroke-linecap="round"`)
  :a.eye==='glow'?`<ellipse cx="${x}" cy="28.5" rx="3.2" ry="3.8" fill="#fff6a8" stroke="${ln}" stroke-width="1.2"/>${C(x,29,1.4,'#ff9a1f')}`
  :a.eye==='red'?`<ellipse cx="${x}" cy="28.5" rx="3.2" ry="3" fill="#ff2e3d"/>${C(x+1,27.6,.9,'#fff')}`
  :`<ellipse cx="${x}" cy="28.5" rx="2.8" ry="3.4" fill="${ln}"/>${C(x+1,27.3,1,'#fff')}`;
 s+=eye(24)+eye(40)+`<ellipse cx="19" cy="35" rx="3" ry="1.8" fill="#ff7a8a" opacity=".45"/><ellipse cx="45" cy="35" rx="3" ry="1.8" fill="#ff7a8a" opacity=".45"/>`;
 /* accessories */
 const acc={
  flower:C(46,14,3,'#ffd84a',st)+[0,1,2,3,4].map(k=>C(46+5*Math.cos(k*1.256),14+5*Math.sin(k*1.256),3,'#ff8ac0',st)).join('')+C(46,14,2.4,'#ffd84a'),
  leaf:P('M44 8q10-2 12 8-8 3-12-8z','#6fd05a',st)+P('M45 9q5 3 10 6','none',`stroke="${ln}" stroke-width="1"`),
  bow:P('M32 12l-9-5v10zM32 12l9-5v10z','#ff4f8f',st)+C(32,12,2.6,'#ff8ab8',st),
  crown:P('M21 14l3-9 5 5 3-7 3 7 5-5 3 9z','#ffd84a',st)+C(32,4,1.6,'#ff3a5a')+C(24,6,1.3,'#4ac0ff')+C(40,6,1.3,'#3ad07a'),
  shades:P('M17 26h13l-1 5q-1 3-5 3h-2q-4 0-5-3zM34 26h13l-1 5q-1 3-5 3h-2q-4 0-5-3z','#16161d',st)+P('M30 27h4','none',`stroke="${ln}" stroke-width="1.6"`)+P('M19 27.5l4 0','none','stroke="#fff" stroke-width="1.2" opacity=".7"')+P('M36 27.5l4 0','none','stroke="#fff" stroke-width="1.2" opacity=".7"'),
  headphones:P('M13 30q0-22 19-22t19 22','none',`stroke="#2a2f3a" stroke-width="3.5"`)+`<rect x="9" y="25" width="7" height="12" rx="3" fill="${a.spot==='#ffffff'?'#ff5f6d':'#4ac0ff'}" ${st}/><rect x="48" y="25" width="7" height="12" rx="3" fill="${a.spot==='#ffffff'?'#ff5f6d':'#4ac0ff'}" ${st}/>`,
  tophat:`<rect x="21" y="0" width="22" height="13" rx="1.5" fill="#1c1f24" ${st}/>`+P('M15 14h34v3H15z','#1c1f24',st)+`<rect x="21" y="9" width="22" height="3" fill="#c4243a"/>`,
  beanie:P('M15 20q0-15 17-15t17 15z','#ff6a5a',st)+`<rect x="14" y="17" width="36" height="5" rx="2.5" fill="#ffffff" ${st}/>`+C(32,4,3.2,'#ffffff',st),
  straw:P('M8 17q24-9 48 0-24 6-48 0z','#f2d27a',st)+P('M20 15q0-9 12-9t12 9z','#f2d27a',st)+P('M20 14q12 2 24 0','none','stroke="#c4243a" stroke-width="2"'),
  star:P('M47 6l2.3 4.6 5 .7-3.6 3.5.9 5-4.6-2.4-4.6 2.4.9-5-3.6-3.5 5-.7z','#ffd84a',st),
  clover:C(46,11,2.8,'#3fbf6f',st)+C(51,11,2.8,'#3fbf6f',st)+C(48.5,7,2.8,'#3fbf6f',st)+P('M48.5 12l1 5','none',`stroke="#2a7a3a" stroke-width="1.4"`),
  moon:P('M48 4a7 7 0 1 0 6 11 6 6 0 1 1-6-11z','#ffe066',st),
  goggles:`<rect x="14" y="23" width="36" height="4" fill="#2a2f3a"/><circle cx="24" cy="28.5" r="6" fill="rgba(160,220,255,.45)" stroke="#2a2f3a" stroke-width="2.4"/><circle cx="40" cy="28.5" r="6" fill="rgba(160,220,255,.45)" stroke="#2a2f3a" stroke-width="2.4"/>`,
  cap:P('M15 20q0-14 17-14t17 14z','#3a8dff',st)+P('M30 19q14-3 24 2-10 2-24 0z','#2a6fd0',st)+C(32,6.5,1.8,'#ffffff',st),
  halo:`<ellipse cx="32" cy="5" rx="12" ry="3" fill="none" stroke="#ffd84a" stroke-width="2.6"/>`
 }[a.acc]||'';
 s+=acc+'</g>';
 return `<svg viewBox="0 0 64 64" aria-hidden="true">${s}<circle cx="32" cy="32" r="31" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/></svg>`;
}
