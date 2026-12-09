/* animated one-of-a-kind sprites */
const P=(d,f,c='',x='')=>`<path d="${d}" fill="${f}"${c?` class="${c}"`:''} ${x}/>`;
const L=(d,col,w,c='',x='')=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${c?` class="${c}"`:''} ${x}/>`;
const C=(x,y,r,f,c='',st='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${c?` class="${c}"`:''}${st?` style="${st}"`:''}/>`;
const star=(x,y,s,f,c='')=>P(`M${x} ${y-s}Q${x} ${y} ${x+s} ${y}Q${x} ${y} ${x} ${y+s}Q${x} ${y} ${x-s} ${y}Q${x} ${y} ${x} ${y-s}Z`,f,c);
const sparks=(cols,n,c)=>Array.from({length:n},(_,i)=>C(2+(i*29)%76,50-(i*13)%26,1.2+(i%3)*.6,cols[i%cols.length],c,`animation-delay:-${(i*.37).toFixed(2)}s`)).join('');
const orbit=(inner,delay)=>`<g class="orb" style="animation-delay:-${delay}s"><g transform="scale(1.25)">${inner}</g></g>`;
function cowParts(m){
 const leg=(x,c)=>`<g class="leg ${c}"><rect x="${x}" y="45" width="7" height="16" rx="2" fill="${m.leg||m.hide}" stroke="${m.line}" stroke-width="2"/><rect x="${x}" y="56" width="7" height="5" fill="${m.hoof}"/></g>`;
 return {
  legs:leg(16,'a')+leg(27,'b')+leg(42,'b')+leg(52,'a'),
  tail:`<g class="tail">${L('M11 31Q-1 34 2 50',m.line,2.5)}${P('M2 47q-7 8 0 13q7-5 0-13z',m.tuft)}</g>`,
  torso:`<rect x="10" y="22" width="52" height="30" rx="13" fill="${m.hide}" stroke="${m.line}" stroke-width="2"/>`,
  head:(extra='')=>`<g class="head"><g stroke="${m.line}" stroke-width="2"><path fill="${m.horn}" d="${m.horns||'M53 14q-8-3-7-12q5 6 11 7M73 14q8-3 7-12q-5 6-11 7'}"/><path class="ear" fill="${m.hide}" d="M51 19q-11-3-9 6q5 3 10 0z"/><rect x="50" y="10" width="26" height="30" rx="11" fill="${m.hide}"/><rect x="50" y="29" width="26" height="13" rx="6" fill="${m.muzzle}"/></g><g class="eyes">${C(58,22,3,m.eye)}${C(69,22,m.bigEye||3,m.eye)}${C(58.8,21,1,'#fff')}${C(69.8,21,1,'#fff')}</g>${C(58,36,1.6,'#222')}${C(68,36,1.6,'#222')}${extra}</g>`};
}
function mythArt(id){
 let m,back='',marks='',head='',front='';
 if(id==='fallen'){
  m={hide:'#45435a',line:'#121019',muzzle:'#8d6f86',horn:'#241f2e',eye:'#ff3b55',hoof:'#121019',tuft:'#121019'};
  const wing='M36 28C28 0 10-16-18-12l12 6-13 4 15 3-12 8 15 0-8 10 15-2-3 11 13-4 6 10z';
  back=`<ellipse class="pulse" cx="36" cy="64" rx="38" ry="7" fill="#7a1030" opacity=".45"/><g transform="translate(14 -3)"><g class="wing far">${P(wing,'#171520')}</g></g><g class="wing">${P(wing,'#2c2839','','stroke="#0e0d13" stroke-width="1.5"')}${L('M32 24Q14-2-14-11M30 25Q12 8-12 4','#5b5370',1.2)}</g>`;
  marks=L('M26 23l5 9-5 5 8 6-3 8M44 24l-3 8 7 5','#ff3b55',1.6,'pulse');
  head=`<g class="halo"><ellipse cx="66" cy="-5" rx="13" ry="4" fill="none" stroke="#d8bd6a" stroke-width="2.8" stroke-dasharray="30 8" transform="rotate(-14 66 -5)"/></g>`;
  front=[[4,-6,0],[30,-14,1.1],[50,-4,2],[18,2,.5],[78,0,1.6]].map(([x,y,d])=>P(`M${x} ${y}q9 3 7 12q-8-3-7-12z`,'#26222f','drift',`style="animation-delay:-${d}s"`)).join('')+sparks(['#ff3b55','#ff8a3b'],6,'rise');
 }
 if(id==='chaos'){
  m={hide:'#5d2186',line:'#1c0630',muzzle:'#ff7ac8',horn:'#7dffb0',eye:'#fff36b',bigEye:4.5,hoof:'#7dffb0',tuft:'#ff4fa3',horns:'M54 13l-12-13 9 2-1-12 12 21M73 14l3-12 5 4 1-13 3 17-6 8'};
  back=`<g class="spin">${L('M36-18a48 48 0 1 1-1 0','#ff4fa3',2,'','stroke-dasharray="18 22"')}</g><g class="spin rev">${L('M36-8a38 38 0 1 1-1 0','#38d6ff',2,'','stroke-dasharray="8 16"')}</g>`;
  marks=`<g class="hue">${P('M18 26l12 3-7 11-9-6zM37 37l13 4-8 9-9-3zM40 24l9 1-4 8z','#ff4fa3')}</g>`;
  head=`<g class="hue">${P('M63 10l4 6-4 5-4-5z','#38d6ff')}</g>`;
  front=`<g class="spin">${P('M36-22l6 10-11-2z','#7dffb0')}${P('M86 30l-3 11-7-9z','#ff5a3d')}${P('M-14 34l11-3-3 11z','#38d6ff')}${P('M36 76l-5-9 11 1z','#fff36b')}</g>`+L('M20-18l-6 13h9l-8 15','#fff36b',2.5,'zap')+L('M84 4l-7 9h8l-6 12','#38d6ff',2,'zap late');
 }
 if(id==='celestial'){
  m={hide:'#17214f',line:'#a9c4ff',muzzle:'#b9a6f2',horn:'#ffe9a3',eye:'#ffffff',hoof:'#ffd86b',tuft:'#ffd86b'};
  const wing=L('M34 26Q16-16-18-8M32 28Q12-2-18 8M31 31Q14 14-10 22','#6c86e6',4.5,'','opacity=".9"');
  back=`<g class="spin slow" opacity=".7">${L('M36-16a46 46 0 1 1-1 0','#c9b6ff',1,'','stroke-dasharray="2 9"')}</g><g class="wing">${wing}${star(-18,-8,5,'#fff','tw')}${star(-18,8,4,'#ffe9a3','tw d2')}${star(-10,22,3,'#fff','tw d3')}</g>`+L('M-16-18l16 10','#fff',1.5,'shoot');
  marks=L('M20 30L30 42L40 31L52 44','#8fa9ee',.8)+[[20,30,4],[30,42,3],[40,31,5],[52,44,3]].map(([x,y,r],i)=>star(x,y,r,'#fff','tw d'+(i%3+1))).join('');
  head=`<g class="halo">${P('M57-12a11 11 0 1 0 17 9a9 9 0 1 1-17-9z','#ffe9a3')}</g>${star(63,15,3.5,'#ffe9a3','tw')}`;
  front=orbit(C(0,0,5,'#ffd86b')+C(-2,-1,1.5,'#d9a93a'),0)+orbit(C(0,0,3,'#7cd6ff'),2)+star(84,52,4,'#8fa9ee','tw d2')+star(86,-6,6,'#ffd86b','tw d3');
 }
 if(id==='immortal'){
  m={hide:'#fff3cf',line:'#8a5a00',muzzle:'#f6b58f',horn:'#ffc02e',eye:'#a32600',hoof:'#e8a000',tuft:'#ff7a1a'};
  back=`<g class="spin slow">${Array.from({length:12},(_,i)=>P('M36-22l3 20h-6z','#ffd45c','',`opacity=".55" transform="rotate(${i*30} 36 30)"`)).join('')}</g><g class="aura">${P('M0 54C-14 32 10 32 4 10c14 8 13 18 13 18C16 8 34 4 33-18c13 12 17 28 14 36c8-5 7-16 7-16c11 12 8 24 8 24c9-2 14-14 14-14c10 22-4 42-22 42H18C8 62 3 60 0 54z','#ff8a1f')}</g><g class="aura late">${P('M10 55C2 40 17 38 15 24c10 7 9 15 9 15C25 25 38 20 37 8c11 12 12 25 10 30c8-3 9-12 9-12c8 18-1 32-14 32H22q-9 0-12-3z','#ffd23f')}</g>`;
  marks=L('M18 30q8-8 14 2t16 0M20 45q10-8 20 0','#e8a000',2.5,'pulse');
  head=`<g class="halo">${L('M63-6c-5-9-17-7-17 0s12 9 17 0s17-9 17 0s-12 9-17 0','#ffc02e',3)}</g>`;
  front=sparks(['#ff7a1a','#ffc02e','#ff4d1a'],12,'rise');
 }
 if(id==='elemental'){
  m={hide:'#22283a',line:'#0b0e17',muzzle:'#5b6478',horn:'#b98a52',eye:'#8ff6ff',hoof:'#8a6a45',leg:'#3a3340',tuft:'#37b6ff',horns:'M54 13l-10-5 1-12 6 8 6 0 0 7zM72 14l10-5-1-12-6 8-6 0 0 7z'};
  const flame=(x,y,h,d)=>`<g class="flame" style="animation-delay:-${d}s">${P(`M${x-6} ${y}q-3-${h*.5} 6-${h}q-1 ${h*.4} 5 ${h*.55}q4 ${h*.25}-1 ${h*.45}z`,'#ff5a1f')}${P(`M${x-3} ${y}q-1-${h*.3} 3-${h*.6}q5 ${h*.35} 1 ${h*.6}z`,'#ffd23f')}</g>`;
  const rune=`<g class="spin slow">${L('M36-20a50 50 0 1 1-1 0','#8ff6ff',1.5,'','opacity=".8"')}${L('M36-14a44 44 0 1 1-1 0','#b98a52',3,'','stroke-dasharray="3 8"')}${L('M36-20L79 55H-7ZM36 80L-7 5H79Z','#8ff6ff',.8,'','opacity=".45"')}</g>`;
  back=rune+flame(18,26,28,0)+flame(29,24,38,.3)+flame(40,24,30,.55)+flame(49,25,22,.15);
  marks=L('M14 34q8-6 14 2l-4 8 8 7','#ff6a2a',2.4,'pulse')+L('M34 24l-2 10 9 6-3 11','#37d6ff',2.4,'pulse late')+L('M44 30q8 2 8 10t8 6','#6fe05a',2.4,'pulse')
   +P('M12 30q3-9 14-8l-3 7-7 4zM40 51l6-8 9 2 3 5q-8 4-18 1z','#8a6a45','','stroke="#0b0e17" stroke-width="1.2"')+C(36,37,6,'#fff','core')+C(36,37,3,'#8ff6ff');
  head=P('M63 11l4 5-4 6-4-6z','#8ff6ff','core')+flame(63,10,17,.4);
  const fire=C(0,0,6,'#ff5a1f')+P('M-5-2q-1-9 5-13q0 7 5 10z','#ff8a1f')+C(0,1,3,'#ffd23f');
  const water=P('M0-10q9 11 5 15q-5 5-10 0q-4-4 5-15z','#1f9bff')+C(-2,1,2,'#c8efff');
  const earth=P('M-7-2l5-6 8 3 1 8-8 5-6-4z','#9a7447','','stroke="#4a3620" stroke-width="1.5"')+P('M-3-6q5-6 9-2q-5 4-9 2z','#6fe05a');
  const air=C(0,0,7,'#e6fbff')+L('M-4-1q4-5 8 0t-4 3','#3aa9c4',1.8);
  front=orbit(fire,0)+orbit(water,1)+orbit(earth,2)+orbit(air,3)+L('M-14 46q22 14 48 8M44 62q28 2 38-18','#7fe3f5',2,'wind')+L('M-8 8l-8 8h7l-8 11','#fff36b',2,'zap')+sparks(['#ff8a1f','#37d6ff','#6fe05a','#e6fbff'],8,'rise');
 }

 if(id==='survivor'){
  m={hide:'#0b0b10',line:'#000',muzzle:'#3a1118',horn:'#e01a33',eye:'#ff2e3d',hoof:'#8f0f20',tuft:'#e01a33',leg:'#16161d',horns:'M54 13l-10-5 1-12 6 8 6 0 0 7zM72 14l10-5-1-12-6 8-6 0 0 7z'};
  back=`<ellipse class="pulse" cx="36" cy="64" rx="40" ry="7" fill="#d3122b" opacity=".5"/><g class="spin slow" opacity=".85">${L('M36-18a48 48 0 1 1-1 0','#e01a33',2,'','stroke-dasharray="14 10"')}</g><g class="spin rev slow" opacity=".6">${L('M36-9a39 39 0 1 1-1 0','#f2e9d8',1,'','stroke-dasharray="2 12"')}</g>${P('M40 24L12 20L0 58l10-4 6 9 8-9 8 9 6-10z','#12060a','','stroke="#e01a33" stroke-width="1.5"')}`;
  marks=L('M18 26l14 20M25 24l14 20M32 23l12 20','#e01a33',2.2,'pulse')+L('M12 30L58 46','#8f0f20',4)+[[20,33],[36,39],[50,44]].map(([x,y])=>C(x,y,1.6,'#f2e9d8')).join('')+P('M36 52c-8-6-9-12-4-14 2 0 4 1 4 3 0-2 2-3 4-3 5 2 4 8-4 14z','#ff2e3d','core');
  head=`${P('M50 15q13-8 26 0l-2 6q-11-5-22 0z','#e01a33','','stroke="#000" stroke-width="1.5"')}${P('M76 17l9 3-3 3 6 4-10-1z','#b3001b','drift')}<g class="halo">${L('M52-4l4-8 4 6 4-9 4 9 4-6 4 8','#e01a33',2.4)}</g>`;
  front=sparks(['#ff2e3d','#e01a33','#f2e9d8'],10,'rise')+star(84,52,4,'#ff2e3d','tw d2')+star(-10,48,3,'#f2e9d8','tw d3');
 }
 if(id==='time'){
  m={hide:'#e9dcc0',line:'#3a2a14',muzzle:'#c9a55f',horn:'#c9a55f',eye:'#3a2a14',hoof:'#2f8a45',tuft:'#5fe08a'};
  back=`<g class="spin slow" opacity=".8">${L('M36-18a48 48 0 1 1-1 0','#6fe08f',2.4,'','stroke-dasharray="1.5 10"')}</g><g class="spin rev slow" opacity=".7">${L('M36-8a38 38 0 1 1-1 0','#2f9a55',3,'','stroke-dasharray="1 18.9"')}</g><g class="spin">${L('M36 30V-14','#7dffa8',3)}</g><g class="spin slow">${L('M36 30V4','#8a6a2b',4)}</g>`;
  marks=`<circle cx="36" cy="37" r="9" fill="#effff0" stroke="#1f5a30" stroke-width="1.5"/>`+L('M36 29.5v1.5M36 43v1.5M27.5 37H29M43 37h1.5','#3a2a14',1.2)+L('M36 37V31M36 37l5 3','#1f5a30',1.8,'pulse');
  head=`<g class="halo">${P('M58-10h10l-5 7 5 7H58l5-7z','#9dffb8')}${L('M57-10h12M57 4h12','#c9a55f',1.8)}</g>`;
  front=sparks(['#9dffb8','#ffe9a3','#5fe08a'],9,'rise')+star(86,52,4,'#9dffb8','tw d2');
 }
 if(id==='paradox'){
  m={hide:'#2b1650',line:'#0d0620',muzzle:'#7a5fd0',horn:'#38d6ff',eye:'#ffffff',hoof:'#38d6ff',tuft:'#ff4fa3'};
  const g=cowParts(m);
  back=`<g class="spin slow" opacity=".7">${L('M36-16a46 46 0 1 1-1 0','#ff4fa3',1.6,'','stroke-dasharray="3 7"')}</g><g class="spin rev slow" opacity=".7">${L('M36-6a36 36 0 1 1-1 0','#38d6ff',1.6,'','stroke-dasharray="3 7"')}</g><g opacity=".35" transform="translate(72 -8) scale(-1 1)">${g.legs}${g.torso}</g>`;
  marks=L('M36 38C36 30 46 30 46 38C46 46 36 46 36 38C36 30 26 30 26 38C26 46 36 46 36 38','#ff4fa3',2.2,'pulse')+L('M20 28q8 8 16 0','#38d6ff',1.4,'pulse late');
  head=`<g class="halo">${L('M52-6a11 4 0 1 0 22 0a11 4 0 1 0-22 0','#38d6ff',2.5)}${L('M54-2a9 3.5 0 1 0 18 0a9 3.5 0 1 0-18 0','#ff4fa3',1.5)}</g>`;
  front=orbit(C(0,0,4,'#38d6ff'),0)+orbit(C(0,0,4,'#ff4fa3'),2)+star(84,52,4,'#fff','tw d2')+star(-10,50,3,'#38d6ff','tw d3');
 }
 const c=cowParts(m);
 return `<svg class="myth ${id}" viewBox="-24 -28 128 104" aria-hidden="true">${back}<g class="body">${c.tail}${c.legs}<g class="breathe">${c.torso}${marks}</g>${c.head(head)}</g>${front}</svg>`;
}
/* one sprite per cow: [hide, mark colour, markings, details drawn on top, options] */
const el=(c,d,x='')=>`<path d="${d}" fill="${c}" ${x}/>`, ln=(c,d,w=2,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`,
 dot=(x,y,r,c,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${a}/>`, tw=(x,y,s,c)=>el(c,`M${x} ${y-s}Q${x} ${y} ${x+s} ${y}Q${x} ${y} ${x} ${y+s}Q${x} ${y} ${x-s} ${y}Q${x} ${y} ${x} ${y-s}Z`,'class="s-tw"');
const spots=c=>el(c,'M16 31a9 6 0 1 0 18 0a9 6 0 1 0-18 0M34 44a8 5 0 1 0 16 0a8 5 0 1 0-16 0')+dot(57,17,4,c);
const stripes=c=>ln(c,'M21 24v26M33 23v28M45 23v28',5);
const drop=(x,y,c)=>el(c,`M${x} ${y-7}q7 8 3 11q-3 3-6 0q-4-3 3-11z`);
const flame=(x,y)=>`<g class="s-fl">${el('#ff5a1f',`M${x-6} ${y}q-3-9 5-17q-1 6 5 9q4 5-2 8z`)}${el('#ffd23f',`M${x-3} ${y}q0-5 3-9q5 5 1 9z`)}</g>`;
const bolt=(x,y,c)=>el(c,`M${x} ${y}l-7 11h6l-4 10l12-14h-6l5-7z`,'class="s-tw"');
const gem=(x,y,s,c)=>el(c,`M${x} ${y-s}l${s} ${s}l-${s} ${s*1.4}l-${s} -${s*1.4}z`,'stroke="#fff" stroke-width="1"');
const crown=(c,g)=>el(c,'M52 11l-1-14 7 7 5-10 5 10 7-7-1 14z','stroke="#6b4a00" stroke-width="1.5"')+dot(63,6,2.2,g);
const cap=c=>el(c,'M51 14q1-13 12-13t12 13z','stroke="#222" stroke-width="1.5"');
const horns2=c=>el(c,'M54 13q-10-4-7-15q3 8 12 9zM72 13q10-4 7-15q-3 8-12 9z','stroke="#222" stroke-width="1.5"');
const wing=(c,l)=>`<g class="s-wg">${el(c,'M34 28Q18-4-4 2l9 5-8 5 12 2-6 8 13 0-2 8z',`stroke="${l}" stroke-width="1.5"`)}</g>`;
const champBelt=(s,p)=>el(s,'M29 23h9v29h-9z')+el(p,'M23 31h21l4 7-4 8H23l-4-8z','stroke="#6b4a00" stroke-width="1.5"')+dot(33.5,38.5,4,'#fff3b0');
const shine=ln('#fff','M17 29q5-5 16-4M53 15q5-3 9-1',2.5,'opacity=".85"');
const rivets=c=>[[16,28],[56,28],[16,46],[56,46],[36,26],[36,48]].map(([x,y])=>dot(x,y,1.8,c)).join('');
const fang=el('#fff','M55 41l3 7 2-7zM66 41l2 7 3-7z','stroke="#555" stroke-width=".6"');
const SPR={
 red:['#d9483b','#9e2a20'],blue:['#3f7fd6','#22508f'],green:['#4caf50','#2c7a31'],pink:['#ff9ec4','#e0679a'],
 black:['#34343a','#111114'],white:['#ffffff','#e4e4ea'],yellow:['#ffd93d','#d6a700'],orange:['#ff9330','#c9600a'],
 purple:['#9457c9','#612f92'],brown:['#9a6236','#65391a'],grey:['#a3a8ad','#6c7278'],
 grass:['#8ccf5a','#4f9a2c',null,ln('#2f7d1f','M16 24l-2-9M20 23l1-10M25 23l4-8M38 23l-3-9M43 23v-11M48 23l4-8M62 11l-2-9M66 10l2-8',2.5)+dot(20,13,2.5,'#fff')],
 stone:['#8d8f93','#66686d',null,el('#66686d','M16 28l9-3 6 7-8 6zM36 40l10-4 7 8-11 5z')+ln('#3d3f43','M38 23l-4 8 6 5-2 6',1.5)],
 leaf:['#c4e39a','#5a9e3a',null,el('#4c9a3a','M18 40q2-16 20-14q-3 17-20 14zM36 48q4-11 17-9q-4 12-17 9zM62 9q0-14 15-14q-1 13-15 14z')+ln('#2f6b22','M19 39l14-10M64 7l9-8',1.5)],
 wood:['#b98250','#7a4f2a',null,ln('#7a4f2a','M16 29q10 4 22 0t18 1M14 44q12-4 24 0t20-1',1.8)+ln('#7a4f2a','M28 37a5 3 0 1 0 10 0a5 3 0 1 0-10 0',1.5)],
 paper:['#fdfcf5','#ddd',null,ln('#8db4e8','M13 29h46M11 35h50M11 41h50M13 47h45',1)+ln('#e8737d','M22 23v28',1.2)+el('#e4e1d2','M50 22h12v12z','stroke="#999"')],
 sand:['#ead39a','#c9a85f',null,[[18,30],[27,44],[34,29],[45,40],[22,38],[52,30],[40,47],[31,36]].map(([x,y])=>dot(x,y,1.3,'#b08c45')).join('')+el('#d9b96c','M2 64q12-9 24 0z')],
 wool:['#f5efe2','#ddd2ba',null,[[15,25],[24,21],[34,20],[44,21],[54,25],[58,34],[14,35],[55,10],[63,7],[71,10]].map(([x,y])=>dot(x,y,6,'#fffaf0','stroke="#cbbd9c" stroke-width="1"')).join('')],
 rubber:['#e8559a','#b93474',null,ln('#fff','M16 30q4-6 14-6',3,'opacity=".6"')+ln('#5a1136','M14 44q22 8 46 0',2)],
 plastic:['#35c4c9','#1c8e94',null,shine+ln('#13767b','M36 23v29',1.5)+[[22,23],[48,23]].map(([x,y])=>el('#35c4c9',`M${x-5} ${y}v-5h10v5z`,'stroke="#2b2b2b" stroke-width="1.5"')).join('')],
 egg:['#fff8e6','#f0e2b8',null,dot(30,37,10,'#fff')+dot(31,38,6,'#ffc21a')+el('#fff8e6','M51 15l4-9 4 5 4-8 4 8 4-5 4 9z','stroke="#8a7a4a" stroke-width="1.5"')],
 pancake:['#e8b96a','#b87a2e',null,el('#8a4513','M12 29q6-11 24-8t24 7q-3 10-8 2q-4 13-10 2q-6 8-11 0q-5 12-10 1q-4 6-9-4z')+el('#ffe066','M30 14h13v9H30z','stroke="#c99a00"')],
 coffee:['#7b4a2b','#d9b48f',null,el('#d9b48f','M14 30q14-10 22 2t22 0v6q-14 10-22-2t-22 0z')+el('#fff','M28 11h14v8q-7 6-14 0z','stroke="#555"')+ln('#555','M42 13q7 1 0 6',1.5)+ln('#a99','M32 8q-4-4 0-8M38 8q-4-4 0-8',1.5,'class="s-tw"')],
 cloud:['#eef6ff','#cfe2f7',null,[[16,30],[28,21],[42,22],[55,30],[22,48],[44,49]].map(([x,y])=>dot(x,y,8,'#fff','stroke="#a9c6e6" stroke-width="1"')).join('')+drop(18,62,'#6bb4f0')+drop(46,63,'#6bb4f0')],
 snow:['#f4fbff','#bfe0f5',null,[[24,34,5],[42,43,4],[46,29,3],[14,6,4],[34,10,3]].map(([x,y,s])=>ln('#4fa8de',`M${x-s} ${y}h${2*s}M${x} ${y-s}v${2*s}M${x-s*.7} ${y-s*.7}l${s*1.4} ${s*1.4}M${x+s*.7} ${y-s*.7}l-${s*1.4} ${s*1.4}`,1.3)).join('')+el('#d9483b','M50 38h26v5H50zM52 43h6v11h-6z')],
 iron:['#6d737b','#474c53',null,ln('#474c53','M26 23v29M46 23v29',2)+rivets('#2a2e33')+el('#5a6068','M50 17h26v-5q-13-9-26 0z')],
 copper:['#c8703a','#4fae93',null,spots('#4fae93')+shine],
 glass:['#d8f4fb','#a9dcea',null,shine+ln('#fff','M40 47l14-17M46 49l9-11',2)+dot(30,38,4,'none','stroke="#6fbdd0" stroke-width="1"'),{op:.7,line:'#4a97ab'}],
 bronze:['#a9743b','#7c5124',null,shine+dot(33,37,9,'#c8924f','stroke="#6e451c" stroke-width="2"')+el('#6e451c','M31 32h4v10h-4z')],
 metal:['#b9c0c8','#8b939d',null,ln('#8b939d','M14 31h44M14 43h44M30 23v8M44 31v12M26 43v9',1.5)+rivets('#59616b')+dot(66,5,2.5,'#e5484d')+ln('#59616b','M66 11V6',1.5)],
 fire:['#f26a2e','#c83a10',null,spots('#ffc233')+flame(20,23)+flame(34,22)+flame(48,23)],
 water:['#4aa8e8','#2275b8',null,ln('#cdeeff','M13 33q6-6 12 0t12 0t12 0t11 0M14 43q6-6 12 0t12 0t12 0t10 0',2)+drop(20,13,'#4aa8e8')+drop(36,9,'#7fc8f5')],
 earth:['#8a6a45','#4f9a3a',null,el('#4f9a3a','M11 31q6-11 24-9t26 8q-5 6-10 0q-5 7-11 0q-6 7-12 0q-6 8-17 1z')+el('#6b4d2e','M20 42l8-3 5 7-9 3zM42 41l9 2-3 6z')+ln('#2f6b22','M34 21v-9',2)+el('#4f9a3a','M34 13q2-8 10-7q-2 8-10 7z')],
 air:['#e3f7fb','#b6e1ea',null,ln('#4fa9bd','M16 33h18q8-1 5-7M18 41h26q9 1 4 8M0 16h18q7-2 3-8M-2 55h14',2)],
 bone:['#2f2f33','#eee8d8',null,ln('#eee8d8','M17 30h38M23 30v17M31 30v18M39 30v18M47 30v17',3)+el('#eee8d8','M52 14q11-7 22 0v13H52z')+dot(58,22,4,'#2f2f33')+dot(69,22,4,'#2f2f33'),{eye:'#ff6b4a'}],
 hot:['#e5372b','#a81810',null,el('#3f9a35','M58 10q-1-11 8-14q-3 8 2 14z')+ln('#fff','M20 15q-5-5 0-9M31 15q-5-5 0-9M42 15q-5-5 0-9',2,'class="s-tw"')+dot(54,32,3,'#ff8a80')+drop(79,20,'#8fd0ff')],
 milk:['#ffffff','#222',null,spots('#222')+el('#eaf6ff','M26 12h14v12H26z','stroke="#4a7fb0" stroke-width="1.5"')+el('#4a7fb0','M26 12l7-7 7 7z')+dot(33,18,3,'#4a7fb0')],
 crystal:['#cbb6f5','#9a7ae0',null,gem(22,19,6,'#a98bf0')+gem(34,12,8,'#7fd8f0')+gem(47,19,6,'#d79bf0')+gem(32,34,5,'#e7dcff')+tw(8,12,5,'#9a7ae0')],
 star:['#27346b','#ffd23f',null,tw(24,33,8,'#ffd23f')+tw(42,43,6,'#ffd23f')+tw(46,29,4,'#fff')+tw(63,5,7,'#ffd23f'),{line:'#0e1436',eye:'#fff'}],
 moon:['#c9ccd8','#9a9fb0',null,dot(22,32,5,'#9a9fb0')+dot(40,44,4,'#9a9fb0')+dot(45,29,2.5,'#9a9fb0')+el('#ffe27a','M22-6a11 11 0 1 0 15 13a9 9 0 1 1-15-13z')],
 comet:['#2e4a7d','#8fe3ff',null,ln('#8fe3ff','M-4 12q20 4 36 22M0 24q14 2 24 14M10 6q18 6 28 18',3,'class="s-tw"')+dot(36,36,8,'#dff8ff')+dot(36,36,4,'#7fd0ff'),{line:'#122247',eye:'#fff'}],
 pixel:['#ffffff','#333',null,[[16,26,'#333'],[22,26,'#333'],[22,32,'#333'],[40,38,'#333'],[46,38,'#333'],[46,44,'#333'],[34,26,'#e5484d'],[28,44,'#3f7fd6'],[52,26,'#4caf50'],[4,8,'#e5484d'],[12,2,'#3f7fd6'],[63,2,'#4caf50']].map(([x,y,c])=>el(c,`M${x} ${y}h6v6h-6z`)).join('')],
 silver:['#dfe4ea','#aab4c0',null,spots('#b6c0cc')+shine+tw(36,32,6,'#fff')+tw(10,12,5,'#8d9bac')],
 ice:['#bfeaff','#6fc3ee',null,el('#e8faff','M13 28l8-18 5 14 7-20 6 18 8-14 4 20z','stroke="#4aa6d6" stroke-width="1.5"')+el('#8fd6f7','M20 51l3 10 3-10zM38 51l3 8 3-8z')+shine,{line:'#2f7da8'}],
 dark:['#22202b','#3b3750',null,spots('#3b3750')+ln('#7a5cff','M4 10q10-6 18 2t18-2',2,'class="s-tw"'),{line:'#07060a',eye:'#b69cff',muzzle:'#5a4a63'}],
 cyber:['#2b333d','#27e0c0',null,ln('#27e0c0','M15 31h12l5 7h14l5-6M20 45h14l5-5',1.8)+dot(15,31,2.5,'#27e0c0')+dot(51,32,2.5,'#27e0c0')+el('#e5484d','M53 18h22v7H53z','opacity=".85" class="s-tw"'),{eye:'#27e0c0',muzzle:'#76828f'}],
 neon:['#17111f','#ff2bd6',null,ln('#ff2bd6','M18 28h36q6 9 0 18H18q-6-9 0-18',3,'class="s-tw"')+ln('#2bffb0','M24 34l8 7 8-7 8 7',3)+ln('#2be8ff','M52 8q11-8 22 0',3),{line:'#2be8ff',eye:'#fff36b',muzzle:'#ff2bd6'}],
 titan:['#7d6a5a','#52443a',null,el('#b9c0c8','M10 30q8-16 26-9l-4 12-14 6z','stroke="#444" stroke-width="2"')+rivets('#2f2620')+horns2('#d8d0c0')+ln('#ffb347','M30 38l10 4-4 5',2),{eye:'#ffb347'}],
 monster:['#6cbf3f','#3f8a22',null,el('#8a4fc0','M14 24l5-12 5 11 6-13 5 12 6-11 5 13z')+dot(63,14,5,'#fff','stroke="#222"')+dot(63,14,2,'#222')+fang+ln('#2f6b18','M20 36l14 8M22 43l4-6M28 46l4-6',2)],
 knight:['#aeb6bf','#7d8792',null,el('#c9d0d8','M50 22V11q13-11 26 0v11H66v-6h-5v6z','stroke="#444" stroke-width="1.5"')+el('#d9483b','M62 4q-2-14 14-13q-8 4-8 13z')+el('#3659b0','M26 28h18v10q-9 14-18 0z','stroke="#ffd23f" stroke-width="2"')+ln('#ffd23f','M35 31v12M30 35h10',2)],
 laser:['#4a4f5c','#ff3030',null,spots('#2f333d')+ln('#ff2020','M58 22L-6 4M69 22L88 52',2.5,'class="s-tw"')+dot(58,22,3,'#ff2020')+dot(69,22,3,'#ff2020')],
 silly:['#ffe66d','#ff6fae',null,dot(22,32,6,'#ff6fae')+dot(41,43,5,'#4ac0ff')+dot(44,28,4,'#6cd04a')+el('#7a4fd0','M55 11l8-20 8 20z')+dot(63,-9,3.5,'#ff5a5a')+dot(58,22,5,'#fff','stroke="#222"')+dot(60,24,2,'#222')+el('#ff5f86','M60 40q3 14 9 0z')],
 gold:['#ffcb2e','#d99c00',null,spots('#e6a800')+shine+tw(8,12,6,'#e6a800')+tw(38,14,5,'#ffcb2e')+tw(80,4,5,'#e6a800')],
 sun:['#ffb52e','#ff7a1a',null,`<g class="s-sp">${Array.from({length:10},(_,i)=>el('#ffd23f','M34 -8l4 13h-8z',`transform="rotate(${i*36} 34 20)"`)).join('')}</g>`+dot(34,36,9,'#fff07a','stroke="#ff7a1a" stroke-width="2"'),{backFirst:1}],
 shadow:['#2d2a38','#15121d',null,spots('#15121d')+el('#4a3f66','M4 62q8-10 16-3q10-9 20 0q10-8 22 3z','class="s-tw"'),{line:'#000',eye:'#c04bff',muzzle:'#3f3650',echo:1}],
 ghost:['#eef0ff','#cfd3f5',null,el('#eef0ff','M12 44v18l7-6 6 6 7-6 6 6 7-6 6 6 8-6V44z','stroke="#8f95c9" stroke-width="1.5"')+dot(63,36,3,'#333')+dot(10,10,3,'#cfd3f5','class="s-tw"'),{op:.85,line:'#8f95c9',noLegs:1,fl:1}],
 platinum:['#eef1f4','#b9c4d0',null,shine+crown('#cfd8e3','#4ac0ff')+champBelt('#8fa0b4','#e6edf5')+tw(10,10,6,'#8fa0b4')+tw(80,30,5,'#8fa0b4')],
 lava:['#3a2a2a','#ff6a1a',null,ln('#ff6a1a','M14 34l12 4 4-10 10 12 8-8 12 8M24 51l6-10M46 40l-3 11',3,'class="s-tw"')+flame(26,23)+flame(46,23)+drop(34,62,'#ff6a1a'),{eye:'#ffd23f'}],
 poison:['#8e4bb5','#7bea3a',null,spots('#7bea3a')+`<g class="s-up">${dot(18,14,4,'#7bea3a')+dot(32,8,3,'#7bea3a')+dot(44,15,2.5,'#7bea3a')}</g>`+drop(62,50,'#7bea3a'),{eye:'#c8ff5a'}],
 lightning:['#34507d','#ffe53b',null,bolt(36,26,'#ffe53b')+bolt(14,-6,'#ffe53b')+bolt(80,24,'#ffe53b')+ln('#ffe53b','M52 9l6-7-1 7 8-8',2.5),{line:'#15233f',eye:'#ffe53b'}],
 vampire:['#d8d3e0','#8a1030',null,el('#8a1030','M42 20L8 16L2 56l12-8 8 10 8-12z','stroke="#33060f" stroke-width="1.5"')+el('#1c1520','M50 14q13-10 26 0l-8 1-5 6-5-6z')+fang,{eye:'#d9102a',capeBack:1}],
 cursed:['#5f6b52','#2e3528',null,ln('#1c2117','M18 28l10 10M28 28L18 38M38 40l9 8M47 40l-9 8M58 13l7 6M65 13l-7 6',2.5)+ln('#9a5fe0','M2 14q8-10 14 0t14-2M40 10q6-8 12-2',2,'class="s-tw"'),{eye:'#c27bff'}],
 demon:['#b8242c','#6e0f15',null,horns2('#2a1012')+el('#6e0f15','M6 32l-10-6 2 14z')+wing('#4a0c12','#200406')+ln('#ffb02e','M28 34l8 10 8-10',2.5),{eye:'#ffd23f',wingBack:1}],
 nightmare:['#191426','#6b2fd6',null,flame(20,23)+flame(34,22)+flame(48,23)+dot(30,38,5,'#fff')+dot(30,38,2,'#d9102a')+ln('#ff3b6b','M56 38l3 4 3-4 3 4 3-4 3 4',1.5),{eye:'#ff3b6b',line:'#6b2fd6',flameHue:1}],
 astral:['#3b2d7a','#8f6bff',null,ln('#c9b6ff','M0 40a36 12-15 1 0 72-8a36 12-15 1 0-72 8',1.5)+tw(24,31,6,'#fff')+tw(43,42,5,'#8ff6ff')+dot(63,8,3,'#8ff6ff','class="s-tw"')+tw(6,8,6,'#8f6bff'),{eye:'#8ff6ff',fl:1}],
 wrestlemania:['#e8b48a','#c0392b',null,el('#c0392b','M51 27V17q12-11 25 0v10l-6-1v-9h-13v9z','stroke="#6b150d"')+ln('#ffd23f','M54 13l9 4 9-4',2)+champBelt('#111','#ffcb2e')+tw(8,10,6,'#ffcb2e')+tw(40,8,5,'#c0392b')],
 'royale-rumble':['#4b64c8','#ffd23f',null,stripes('#33489a')+el('#e5484d','M50 14h26v5H50zM50 17l-9 9 2-11z')+ln('#fff','M14 10v40M-2 18h18M-2 28h16M-2 38h14',2)+dot(34,37,9,'#e5484d','stroke="#fff" stroke-width="2"')+tw(34,37,6,'#fff')],
 champion:['#f4e8d0','#c9962e',null,spots('#c9962e')+champBelt('#7a1f2b','#ffcb2e')+el('#ffcb2e','M2 -2h16v6q-1 9-8 9t-8-9zM7 13h6v6h4v3H3v-3h4z','stroke="#6b4a00"')+crown('#ffcb2e','#e5484d')],
 wizard:['#6a5acd','#ffd23f',null,tw(24,34,5,'#ffd23f')+tw(42,43,4,'#ffd23f')+el('#35247a','M47 13q17-2 33 0l-9-2-8-22-8 22z','stroke="#ffd23f" stroke-width="1.5"')+ln('#8a5a2b','M78 54L84 18',3)+tw(84,13,7,'#8ff6ff')],
 fat:['#ffffff','#333',null,`<ellipse cx="34" cy="39" rx="32" ry="22" fill="#fff" stroke="#2b2b2b" stroke-width="2"/>`+el('#333','M10 32q10-12 18-2t-8 12zM38 50q4-13 18-6q-4 12-18 6z')+el('#f2a23c','M22 6h16l-3 12H25z')+dot(30,5,5,'#ff7a9c'),{fatBody:1}],
 diamond:['#c5f4ff','#4fd0f0',null,gem(24,33,8,'#6fdcff')+gem(43,40,6,'#a6ecff')+gem(63,3,9,'#6fdcff')+tw(8,10,7,'#2fb4dc')+tw(38,12,5,'#2fb4dc')+tw(82,36,6,'#2fb4dc'),{line:'#1f7f9e',fl:1}],
 galaxy:['#1b1446','#d36bff',null,ln('#d36bff','M20 38q4-12 18-9t8 14q-8 8-17 1t3-10q8-2 8 4',2.5)+dot(18,29,1.5,'#fff')+dot(52,44,1.5,'#fff')+`<g class="s-sp">${dot(34,-8,4,'#ffb347')+dot(66,40,3,'#5ad6ff')+dot(2,40,2.5,'#ff6fae')}</g>`+tw(8,10,6,'#8f6bff'),{line:'#7a4fe0',eye:'#fff',fl:1}],
 ruby:['#c2123f','#ff5b7f',null,gem(22,20,7,'#ff3b66')+gem(35,15,9,'#e0103f')+gem(48,20,7,'#ff3b66')+gem(63,3,6,'#ff7a99')+shine+tw(6,10,7,'#ff3b66')+tw(80,40,5,'#ff3b66'),{line:'#5c0018',eye:'#ffe3ea',fl:1}],
 emerald:['#0f9d62','#5ee0a0',null,gem(22,20,7,'#2fd68a')+gem(35,15,9,'#0fbf74')+gem(48,20,7,'#2fd68a')+gem(33,36,8,'#7af0b8')+crown('#ffcb2e','#0f9d62')+tw(6,10,7,'#0fbf74'),{line:'#04482c',eye:'#eafff4',fl:1}],
 sapphire:['#1c4fc4','#6f9bff',null,gem(33,36,11,'#4d84ff')+gem(15,23,5,'#8fb4ff')+gem(52,23,5,'#8fb4ff')+gem(63,3,8,'#4d84ff')+shine+tw(6,8,7,'#4d84ff')+tw(80,38,6,'#4d84ff'),{line:'#0a2263',eye:'#eaf1ff',fl:1}],
 angel:['#fffdf5','#ffe9a3',null,wing('#ffe7a0','#b8860b')+`<ellipse cx="63" cy="-4" rx="13" ry="4" fill="none" stroke="#f2c12e" stroke-width="3"/>`+tw(40,10,5,'#f2c12e')+tw(82,38,5,'#f2c12e'),{line:'#b8942e',fl:1,wingBack:1}],
 void:['#07060d','#8b2cff',null,`<g class="s-sp">${ln('#8b2cff','M34 24a14 14 0 1 1-13 9',2.5)+ln('#c9a0ff','M34 30a8 8 0 1 1-7 5',2)}</g>`+dot(34,38,4,'#000','stroke="#fff" stroke-width="1"')+dot(4,10,3,'#8b2cff','class="s-tw"')+dot(40,6,2,'#8b2cff','class="s-tw"')+dot(82,40,3,'#8b2cff','class="s-tw"'),{line:'#8b2cff',eye:'#fff',muzzle:'#33204d',fl:1}],
 glitched:['#e8e8e8','#222',null,`<g class="s-gl">${el('#ff2bd6','M4 28h30v5H4z')+el('#2be8ff','M30 40h40v4H30z')+el('#111','M16 33h22v7H16z')+el('#2bff6a','M52 12h28v4H52z')+el('#ff2bd6','M60-4h8v8h-8z')+el('#2be8ff','M-4 46h12v8H-4z')}</g>`,{echo:1}],
 radiant:['#fff6b8','#ffc21a',null,`<g class="s-sp">${Array.from({length:12},(_,i)=>el('#ffd23f','M34 -14l3 18h-6z',`transform="rotate(${i*30} 34 24)"`)).join('')}</g>`+tw(33,36,11,'#fff')+tw(63,2,8,'#ffc21a'),{line:'#c98a00',fl:1,backFirst:1}],
 sovereign:['#5b2a86','#ffcb2e',null,el('#a3122e','M40 20L10 18L2 58l14-5 10 8 8-14z','stroke="#ffcb2e" stroke-width="2.5"')+crown('#ffcb2e','#e5484d')+champBelt('#ffcb2e','#ffcb2e')+ln('#ffcb2e','M80 60V26',3)+gem(80,22,6,'#4ac0ff')+tw(8,8,6,'#ffcb2e'),{line:'#2a0f45',eye:'#ffe27a',fl:1,capeBack:1}],
/* new cows (milestone 0) */
 mud:['#7a5a3a','#4e3820',null,[[18,30,5],[30,44,4],[46,31,6],[54,45,3.5],[24,24,3],[14,46,3]].map(([x,y,r])=>dot(x,y,r,'#4e3820')).join('')+el('#4e3820','M2 64q14-10 28 0z')+dot(8,6,1.8,'#222','class="s-tw"')+dot(14,0,1.8,'#222','class="s-tw"'),{line:'#2e2012',eye:'#fff3d0',muzzle:'#5a4128'}],
 hay:['#e6c35a','#b8902a',null,ln('#b8902a','M14 28l10 6M24 25l8 9M38 24l-4 10M46 28l-8 8M16 42l12-4M30 46l12-6M44 44l10-6',2)+ln('#c9a23a','M58 8l-6-10M66 8v-12M72 10l8-9',2.5)+ln('#d9b34a','M70 40l13 6',2.5),{line:'#7a5a14',muzzle:'#f2dc8c'}],
 puddle:['#7fb8d8','#4a86ab',null,`<ellipse cx="34" cy="64" rx="34" ry="5" fill="#7fb8d8" opacity=".6"/>`+ln('#cdeeff','M14 32q6-5 12 0t12 0t12 0M16 43q6-5 12 0t12 0',2)+drop(18,14,'#a5d8f2')+drop(72,6,'#a5d8f2')+ln('#4a86ab','M4 64q30 8 60 0',1.5),{op:.92,line:'#2f6a8c',muzzle:'#b9e0f2'}],
 rust:['#b5651d','#7a3a10',null,spots('#8a3d12')+ln('#4a2209','M20 26l5 8-4 4M44 30l-3 8 6 3',1.5)+rivets('#6a300c')+dot(60,10,2,'#8a3d12'),{line:'#4a2209',eye:'#ffd7a0',muzzle:'#8a6a55'}],
 icecream:['#ffd9e6','#ff9ec4',null,[[18,30,'#e5484d'],[26,44,'#3f7fd6'],[34,29,'#ffcb2e'],[44,40,'#4caf50'],[22,38,'#9457c9'],[52,31,'#e5484d'],[40,47,'#3f7fd6']].map(([x,y,c])=>ln(c,`M${x} ${y}l3-2`,2.2)).join('')+el('#ffd9e6','M16 52q0 11 4 11q4 0 4-11z','stroke="#c26a8c" stroke-width="1.5"')+el('#fff0f5','M50 15q-1-14 13-14t13 14q-13 5-26 0z','stroke="#c26a8c" stroke-width="1.5"')+dot(63,-2,3.5,'#e5484d'),{line:'#c26a8c',muzzle:'#fff3d6'}],
 disco:['#cfd4ff','#ff6fd8',null,ln('#fff','M14 30h44M14 38h44M14 46h44M24 22v30M36 22v30M48 22v30',1.2,'opacity=".8"')+tw(8,10,6,'#ff6fd8')+tw(80,38,5,'#2be8ff')+tw(38,8,4,'#ffcb2e')+dot(80,-4,7,'#dfe3f5','stroke="#5a5fa8" stroke-width="1.5"')+ln('#5a5fa8','M73-4h14M80-11v14',1),{line:'#5a5fa8'}],
 storm:['#5b6578','#cfe3ff',null,[[16,28],[28,22],[42,22],[54,28]].map(([x,y])=>dot(x,y,7,'#8a95aa')).join('')+bolt(34,30,'#ffe53b')+ln('#cfe3ff','M-4 40h14M-2 50h10',2,'class="s-tw"')+drop(14,62,'#8fd0ff')+drop(52,62,'#8fd0ff'),{line:'#222a3a',eye:'#ffe53b',muzzle:'#8a95aa',fl:1}],
 jester:['#f4f0e6','#d9483b',null,el('#d9483b','M22 37l8-8 8 8-8 8z')+el('#3f7fd6','M38 37l8-8 8 8-8 8z')+el('#7a4fd0','M50 14L44-8L56 6L63-12L70 6L82-8L76 14z','stroke="#2b2b2b" stroke-width="1.5"')+[[44,-8],[63,-12],[82,-8]].map(([x,y])=>dot(x,y,3,'#ffcb2e')).join('')+dot(58,22,2.6,'#222'),{}],
 phoenix:['#ff8a1f','#ffd23f',null,wing('#ffb02e','#a83200')+flame(20,23)+flame(34,22)+flame(48,23)+flame(8,34)+tw(8,10,5,'#ffd23f')+tw(80,40,5,'#ff5a1f'),{line:'#8a2a00',eye:'#fff3a0',wingBack:1,fl:1}],
 'tag-team':['#ffffff','#d9483b',null,el('#d9483b','M23 22H36V52H23Q10 52 10 39V35Q10 22 23 22z')+el('#3f7fd6','M36 22H49Q62 22 62 35V39Q62 52 49 52H36z')+tw(8,10,5,'#ffcb2e'),{echo:1}],
 clover:['#7ed86a','#2f9a3a',null,[[31,33],[41,33],[31,43],[41,43]].map(([x,y])=>dot(x,y,5.5,'#2f9a3a')).join('')+ln('#1f5a22','M36 38q-2 8-8 12',2)+[[60,0],[67,0],[60,7],[67,7]].map(([x,y])=>dot(x,y,3.2,'#2f9a3a')).join('')+tw(8,10,5,'#ffe27a')+tw(80,36,4,'#ffe27a'),{line:'#1f5a22',muzzle:'#c9f0b8'}],
 mirror:['#e8f4ff','#a9d4f5',null,el('#fff','M16 52L34 22h8L24 52z','opacity=".6"')+el('#fff','M44 52L58 28h5L52 52z','opacity=".5"')+shine+tw(8,10,6,'#8fd0ff')+tw(82,36,5,'#fff'),{op:.92,line:'#5b88a8',eye:'#2f6a8c',muzzle:'#cfe9ff',echo:1,fl:1}],
 'hollow-mudlord':['#8a5a2e','#5a3618',null,el('#3a2412','M40 20L8 16L0 58l14-4 12 8 8-12z','stroke="#e0a030" stroke-width="2.5"')+[[18,30,5],[32,44,4],[46,31,6],[54,45,3.5]].map(([x,y,r])=>dot(x,y,r,'#5a3618')).join('')+el('#6fd04a','M14 38q8-9 18-2q-2 7-9 7zM40 44q7-6 14 0q-3 6-10 5z')+el('#7a4f26','M50 12l-2-17 6 9 5-14 5 14 6-9-2 17z','stroke="#2e1f10" stroke-width="1.5"')+[[48,-5],[59,-9],[70,-5]].map(([x,y])=>dot(x,y,2.6,'#ffb02e')).join('')+el('#5a3618','M16 52q0 11 4 11q4 0 4-11zM44 52q0 9 3 9q3 0 3-9z')+`<g class="s-up">${dot(8,12,3,'#b9854a')+dot(16,4,2,'#b9854a')+dot(2,0,2.5,'#6fd04a')}</g>`+tw(80,36,5,'#ffb02e'),{line:'#2e1f10',eye:'#ffe03a',muzzle:'#b9854a',capeBack:1}],
 'thistle-queen':['#b04fe0','#ff6fd8',null,el('#3fa84a','M40 20L10 18L0 56l14-5 10 8 8-14z','stroke="#1f6b2a" stroke-width="2"')+el('#ff6fd8','M22 30l3-8 3 8zM32 26l3-9 3 9zM42 30l3-8 3 8z')+spots('#7a2fb0')+el('#3fa84a','M50 12l-3-16 6 7 4-13 4 13 6-7-3 16z','stroke="#1f6b2a" stroke-width="1.5"')+[[47,-4],[57,-9],[67,-4],[74,-4]].map(([x,y],i)=>dot(x,y,3,i%2?'#ff4fc8':'#ffe3ff')).join('')+ln('#2f8a3a','M82 62V26',3)+dot(82,21,5.5,'#ff4fc8')+ln('#2f8a3a','M76 18l-4-5M88 18l4-5M82 14v-6',2)+ln('#1f6b2a','M12 28l-6-5M16 24l-4-8M56 24l4-8',2)+tw(8,8,6,'#ff9ae8')+tw(88,46,5,'#ffe3ff'),{line:'#4a1a6a',eye:'#fff36b',muzzle:'#f0b8ff',capeBack:1}],
 'prize-heifer':['#fff6d8','#b8742a',null,`<g class="s-sp">${Array.from({length:12},(_,i)=>el('#ffd23f','M34 -8l4 13h-8z',`opacity=".7" transform="rotate(${i*30} 34 24)"`)).join('')}</g>`+spots('#b8742a')+el('#2f6bd6','M14 24h34v12H14z','stroke="#ffd23f" stroke-width="2.5"')+[[22,30],[31,30],[40,30]].map(([x,y])=>tw(x,y,4,'#ffd23f')).join('')+el('#2f6bd6','M40 50l-4 14 7-5 5 9 3-16z','stroke="#14357f" stroke-width="1.5"')+dot(46,43,8.5,'#e5484d','stroke="#7a1018" stroke-width="2"')+dot(46,43,6,'#2f6bd6','stroke="#14357f" stroke-width="1.2"')+tw(46,43,5,'#fff3b0')+dot(56,48,3.5,'#ffcb2e','stroke="#8a5a00" stroke-width="1.5"')+ln('#ffcb2e','M52 10q10-9 20 0',2.5)+shine+tw(8,8,6,'#ffd23f')+tw(86,40,5,'#fff3b0'),{line:'#8a5a1a',muzzle:'#f7b07a',backFirst:1}]
};
function sprite(k){
 const [hide,mark,,extra,o={}]=SPR[k.id]||['#fff','#4a4a4a'],line=o.line||'#2b2b2b';
 const legs=o.noLegs?'':`<path d="M18 46v14h7V48M48 48v12h7V46" fill="${hide}" stroke="${line}" stroke-width="2"/>`;
 let back='',top=extra===undefined?spots(mark):extra;
 /* capes, wings and sun rays sit behind the cow */
 if(o.wingBack){const i=top.indexOf('<g class="s-wg">'),j=top.indexOf('</g>',i)+4;back=top.slice(i,j);top=top.slice(0,i)+top.slice(j)}
 if(o.capeBack){const j=top.indexOf('/>')+2;back=top.slice(0,j);top=top.slice(j)}
 if(o.backFirst){const j=top.indexOf('</g>')+4;back=top.slice(0,j);top=top.slice(j)}
 const body=`${legs}<rect x="10" y="22" width="52" height="30" rx="13" fill="${hide}" stroke="${line}" stroke-width="2"/>`;
 const head=`<g stroke="${line}" stroke-width="2"><path d="M53 14l-5-8 10 4M73 14l5-8-10 4" fill="#e8d7a8"/><rect x="50" y="10" width="26" height="30" rx="11" fill="${hide}"/><rect x="50" y="29" width="26" height="13" rx="6" fill="${o.muzzle||'#f4a9b4'}"/></g>`;
 const face=`${dot(58,22,2.4,o.eye||'#222')}${dot(69,22,2.4,o.eye||'#222')}${dot(58,36,1.6,'#222')}${dot(68,36,1.6,'#222')}`;
 /* head details that cover the face are drawn after it */
 return `<svg class="spr${o.fl||k.r===4?' s-float':''}" viewBox="-6 -16 96 82" aria-hidden="true">${o.echo?`<g opacity=".3" transform="translate(-7 -2)">${body}</g>`:''}${back}<g opacity="${o.op||1}">${ln(line,'M10 32q-9 4-6 18')}${body}${o.fatBody?'':''}${head}</g>${face}${top}</svg>`;
}
function art(k){return k.r===5?mythArt(k.id):sprite(k)}
