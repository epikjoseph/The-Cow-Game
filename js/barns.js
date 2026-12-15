/* Barn art: one drawing per barn type (18 types, 50 levels). Pure SVG strings, no game state.
   barnSVG(tier) = the drawing for a barn level (tier 0 to 49). Small / Medium / Large share a drawing and differ in size and decorations.
   viewBox 200 x 200, the ground is y = 190, the middle is x = 100. Motion lives in css/barns.css (classes bsp, bfl, bpu, btw, borb). */
(function(){
const TYPES=['shack','enclosure','shed','corral','stable','redbarn','farmstead','dairyland','village','tower','city','country','planet','moon','solar','galactic','universe','multiverse'];
let u='',seq=0;
const ref=n=>`url(#${u}${n})`;
const q=(x,y,w,h,f,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
const P=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`;
const L=(d,s,w=2,e='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" ${e}/>`;
const C=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E=(x,y,a,b,f,e='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const G=(t,s,e='')=>`<g transform="${t}" ${e}>${s}</g>`;
const K=(c,s,e='')=>`<g class="${c}" ${e}>${s}</g>`;
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const stops=a=>a.map((c,i)=>{const [k,o]=c.split('/');return `<stop offset="${i/(a.length-1)}" stop-color="${k}"${o?` stop-opacity="${o}"`:''}/>`}).join('');
const lg=(n,a,x2=0,y2=1)=>`<linearGradient id="${u}${n}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(a)}</linearGradient>`;
const rg=(n,a,cx=.5,cy=.5)=>`<radialGradient id="${u}${n}" cx="${cx}" cy="${cy}" r=".5" fx="${cx}" fy="${cy}">${stops(a)}</radialGradient>`;
const hsh=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};

/* a window: blue by day, lit from inside at night (.bl follows --dark) */
const Wn=(x,y,w,h,t='#fff',f='#8fd6ff')=>q(x,y,w,h,f,`stroke="${t}" stroke-width="2"`)+q(x+1,y+1,w-2,h-2,'#ffd56b','class="bl"')+L(`M${x+w/2} ${y}v${h}M${x} ${y+h/2}h${w}`,t,1.2);
const Wr=(x,y,r,t='#fff')=>C(x,y,r,'#8fd6ff',`stroke="${t}" stroke-width="2.5"`)+C(x,y,r-1.2,'#ffd56b','class="bl"')+L(`M${x-r} ${y}h${2*r}M${x} ${y-r}v${2*r}`,t,1.2);
const planks=(x,y,w,h,step=9,o=.16)=>L(many(Math.floor((w-1)/step),i=>`M${x+(i+1)*step} ${y}v${h}`),`rgba(0,0,0,${o})`,1.2);
const door=(x,y,w,h,f='#a8362a',t='#fff')=>q(x,y,w,h,f,`stroke="${t}" stroke-width="2.5"`)+L(`M${x+w/2} ${y}v${h}M${x} ${y}l${w/2} ${h}M${x+w} ${y}l${-w/2} ${h}`,t,1.8);
const smoke=(x,y)=>K('bsm',C(x,y,5,'#eee'))+K('bsm s2',C(x,y,5,'#eee'));
const flag=(x,y,c,h=16)=>L(`M${x} ${y}v${-h}`,'#6b5a48',1.6)+K('bfg',P(`M${x} ${y-h}l14 4-14 5z`,c));
const bale=(x,y,s=1)=>G(`translate(${x} ${y}) scale(${s})`,q(-11,-13,22,13,'#e8bf4c','rx="2" stroke="#a87a1e" stroke-width="1.4"')+L('M-4 -13v13M5 -13v13','#a87a1e',1.3)+L('M-9 -9h3M-2 -5h5M7 -8h3','#f8e08a',1.3));
const lamp=(x,y,c='#ffd56b')=>L(`M${x} ${y}v-30`,'#4a3a2c',2.4)+C(x,y-33,4,c,'stroke="#4a3a2c" stroke-width="1.4"')+C(x,y-33,13,c,'class="bl" opacity=".3" style="--k:.35"');
const star=(x,y,r,c)=>P(`M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}z`,c);
const twinkle=(n,cols,seed,x0=0,y0=0,w=200,h=200,r=5)=>many(n,i=>K('btw',star(+(x0+hsh(seed+i)*w).toFixed(1),+(y0+hsh(seed+i+50)*h).toFixed(1),+(1.5+hsh(seed+i+90)*r).toFixed(1),cols[i%cols.length]),`style="animation-delay:-${(hsh(seed+i+20)*3).toFixed(2)}s"`));
/* lights running along an ellipse: round dashes of length 0 on a 100 long path */
const orbit=(cx,cy,a,b,c,w,n,sec,rot=0,back=0)=>`<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${b}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" pathLength="100" stroke-dasharray="0.01 ${(100/n-.01).toFixed(3)}" class="borb${back?' r':''}" style="animation-duration:${sec}s" transform="rotate(${rot} ${cx} ${cy})"/>`;
const ring=(cx,cy,a,b,c,w,rot=0,o=1)=>`<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${b}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"/>`;
/* only the near half of a ring, to draw in front of what it circles */
const front=(cx,cy,a,b,c,w,rot=0,o=1)=>L(`M${cx-a} ${cy}A${a} ${b} 0 0 0 ${cx+a} ${cy}`,c,w,`opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"`);
const rays=(cx,cy,r1,r2,n,f,wd=.5)=>P(many(n,i=>{const a=i/n*Math.PI*2,d=Math.PI/n*wd,p=(r,t)=>`${(cx+Math.cos(t)*r).toFixed(1)} ${(cy+Math.sin(t)*r).toFixed(1)}`;return `M${p(r1,a-d)}L${p(r2,a)}L${p(r1,a+d)}z`}),f);

/* the classic gambrel barn, 116 wide and 94 tall, standing on 0,0 */
function barn(o={}){
 const w=o.wall||'#c4433a',r=o.roof||'#6e2a22',t=o.trim||'#fff',d=o.door||'#a8362a';
 return P('M-50 0V-54L-36 -78L0 -91L36 -78L50 -54V0z',w)+(o.plain?'':planks(-50,-54,100,54,10))
 +P('M26 0V-82L36 -78L50 -54V0z','rgba(0,0,0,.13)')
 +P('M-60 -50L-41 -82L0 -97L41 -82L60 -50L50 -50L36 -75L0 -88L-36 -75L-50 -50z',r)+L('M-57 -52L-40 -80L0 -94.500L40 -80L57 -52','rgba(255,255,255,.28)',1.6)
 +q(-50,-53,100,3,t)+(o.noWin?'':Wr(0,-69,9,t)+Wn(-43,-42,15,15,t)+Wn(28,-42,15,15,t))+(o.inside||door(-21,-42,42,42,d,t));
}
const cowPatch='M0 0c8-6 18-3 17 5s-10 6-13 11-12 3-11-5 2-7 7-11z';
/* a cow's face, about 60 wide, centred on 0,0 */
const face=(o={})=>{const a=o.a||'#fff',b=o.b||'#2a3340',l=o.l||'#16212b',n=o.n||'#ff9fb2',h=o.h||'#f4e3c1',e=o.e||l;
 return P('M-15 -18c-9-2-13-12-10-19 2 8 9 8 16 11zM15 -18c9-2 13-12 10-19-2 8-9 8-16 11z',h,`stroke="${l}" stroke-width="2"`)
 +P('M-19 -8c-10-6-18-2-17 4s11 8 18 4zM19 -8c10-6 18-2 17 4s-11 8-18 4z',b,`stroke="${l}" stroke-width="2"`)
 +E(0,0,21,23,a,`stroke="${l}" stroke-width="2.4"`)+P('M-20 -5c0-10 6-17 14-17 3 7-1 18-8 20-3 1-5-1-6-3z',b)
 +C(-8,-3,o.er||2.8,e)+C(8,-3,o.er||2.8,e)+E(0,13,14,9,n,`stroke="${l}" stroke-width="2"`)+C(-5,13,1.8,l)+C(5,13,1.8,l)};

const ART={
 shack:()=>q(54,124,92,66,'#9c7448')+planks(54,124,92,66,11,.25)+L('M54 146h92M54 168h92','rgba(0,0,0,.14)',1)
  +P('M122 124h24v66h-24z','rgba(0,0,0,.14)')+P('M42 128L60 96L150 88L162 120z','#8795a0')+L('M66 96l-12 31M84 94l-9 32M102 92l-5 32M120 91l0 32M138 89l6 32','rgba(0,0,0,.2)',2)
  +P('M100 98l24-3 3 14-24 3z','#b0623a')+C(103,101,1,'#fff')+C(122,98,1,'#fff')
  +q(76,146,28,44,'#5d3f25','transform="rotate(-2 90 190)" stroke="#3d2815" stroke-width="2"')+L('M77 158l26-1M78 176l25-1','#3d2815',2)+C(99,168,1.8,'#e0b060')
  +Wn(116,142,18,16,'#6b4a2c')+L('M112 146l27 9','#b98b57',4)+P('M46 190l3-10 3 10 3-14 3 14zM146 190l3-12 3 12 3-8 2 8z','#5f9a3a')+bale(160,190,.8),
 enclosure:()=>P('M44 128L100 92L156 128z','#6a7d3a')+P('M44 128L100 92L156 128L148 128L100 99L52 128z','#8ba54c')+q(56,128,88,52,'#4c3423')+q(52,124,8,66,'#a9764a')+q(140,124,8,66,'#a9764a')+q(96,124,7,60,'#8d5f3a')
  +E(78,182,22,9,'#e3b94a')+E(122,183,20,8,'#d3a63a')+L('M66 178l6 4M82 176l5 5M112 179l6 4M128 178l4 4','#f7df8e',1.6)
  +G('translate(78 152) scale(.5)',face())+many(8,i=>q(16+i*23,160,6,30,'#c49662','rx="2"'))+q(12,166,176,5,'#dcb47e')+q(12,178,176,5,'#dcb47e')+L('M88 108h24','#e9d2a0',3)+L('M14 190h172','rgba(0,0,0,.18)',2),
 shed:()=>q(48,118,104,72,'#4f8f86')+planks(48,118,104,72,9)+q(128,118,24,72,'rgba(0,0,0,.14)')+q(48,182,104,8,'#6e7c84')
  +P('M36 122L100 70L164 122L152 124L100 82L48 124z','#3a4657')+P('M48 121L100 79L152 121z','#5aa198')+Wr(100,104,9,'#fdf3d8')+L('M38 121L100 71L162 121','#73869c',2.500)
  +q(82,136,36,54,'#2f5e5a','stroke="#fdf3d8" stroke-width="2.5"')+L('M83 162h34M83 137l34 24M117 163l-34 26','#fdf3d8',1.8)+C(112,164,2,'#ffcf4a')+Wn(56,134,17,17,'#fdf3d8')+Wn(127,134,17,17,'#fdf3d8')
  +q(55,153,19,5,'#8a5a34')+many(4,i=>C(58+i*4.500,151,2.4,['#ff6fae','#ffd93d','#fff','#ff8a4c'][i]))+L('M162 190l-6-42','#a9764a',2.500)+P('M150 138l12-2 2 13-12 2z','#b8c4ce')+bale(34,190,.95),
 corral:()=>P('M30 126L58 88H142L170 126z','#7a4a2a')+L('M40 116h120M47 106h106M53 97h94','rgba(0,0,0,.2)',2)+q(42,126,116,58,'#35241a')+many(4,i=>q(40+i*37,122,9,68,'#b27a45'))+q(36,120,128,8,'#d19a5c')
  +G('translate(67 154) scale(.52)',face({b:'#8a4f2a'}))+G('translate(134 154) scale(.52)',face())+many(3,i=>q(49+i*37,168,28,5,'#d9a96c')+q(49+i*37,179,28,5,'#d9a96c'))
  +q(80,62,7,66,'#8d5f3a')+q(113,62,7,66,'#8d5f3a')+q(72,58,56,11,'#b27a45','rx="3" stroke="#6b4426" stroke-width="1.6"')+L('M93 80a9 9 0 1 1 14 0','#dfe6ec',5)+L('M93 80a9 9 0 1 1 14 0','#97a5b2',1.4)
  +L('M80 69l-12 20M120 69l12 20','#8d5f3a',4)+bale(22,190)+bale(178,190)+bale(22,177,.9),
 stable:()=>q(22,122,156,68,'#e2c08f')+planks(22,122,156,68,12,.1)+P('M10 126L34 86H166L190 126z','#39566e')+L('M18 115h164M24 105h152M30 95h140','rgba(255,255,255,.16)',2)
  +P('M74 124L100 84L126 124z','#f3dcb3')+P('M66 126L100 76L134 126L126 126L100 88L74 126z','#2b4357')+Wr(100,110,7,'#7a4b2a')
  +q(90,52,20,24,'#f3dcb3')+P('M84 54L100 36L116 54z','#2b4357')+q(95,59,10,14,'#22313d')+L('M100 36v-14M92 26h16','#e0b040',2)+P('M100 20l8-5v9z','#e0b040')
  +[30,78,126].map((x,i)=>q(x+4,134,38,56,'#3a281b','stroke="#7a4b2a" stroke-width="3"')+(i===1?'':G(`translate(${x+23} 152) scale(.56)`,face(i?{a:'#f0d2a6',b:'#a7683a'}:{})))+q(x+4,162,38,28,'#a5643a','stroke="#7a4b2a" stroke-width="3"')+L(`M${x+5} 163l36 26M${x+41} 163l-36 26`,'#7a4b2a',2)).join('')+lamp(16,190)+lamp(184,190),
 redbarn:()=>q(138,86,13,34,'#7d3b30')+q(136,84,17,5,'#a3564a')+smoke(144,78)+G('translate(100 190) scale(1.34 1.3)',barn())+L('M100 63V46M91 52h18','#e0b040',2.500)+P('M96 44c2-5 8-6 11-2l3-2-1 6h-12z','#e0b040')+bale(26,190)+bale(176,190),
 farmstead:()=>q(22,86,30,104,'#b9c6d0')+q(42,86,10,104,'rgba(0,0,0,.14)')+P('M22 87a15 16 0 0 1 30 0z','#d9534a')+L('M22 108h30M22 128h30M22 148h30M22 168h30','#8b9aa6',1.6)
  +q(54,104,24,86,'#cfdae2')+q(70,104,8,86,'rgba(0,0,0,.13)')+P('M54 105a12 13 0 0 1 24 0z','#4a90c8')+L('M54 124h24M54 146h24M54 168h24','#96a6b2',1.5)
  +G('translate(110 190) scale(1.04)',barn())+q(142,134,50,56,'#fff6e4')+planks(142,134,50,56,50)+P('M134 137L167 106L200 137z','#4a6d8c')+q(178,104,9,22,'#a3564a')+smoke(182,98)
  +Wn(148,144,13,13,'#4a6d8c')+Wn(174,144,13,13,'#4a6d8c')+q(160,160,15,30,'#c8663a','stroke="#7d3b20" stroke-width="1.6"')+C(171,176,1.4,'#ffd93d')+q(140,187,56,3,'#b8a484'),
 dairyland:()=>lg('st',['#f7fbff','#a7bccd','#e9f3fa'],1,0)+q(20,100,32,82,ref('st'),'rx="15"')+L('M27 182v8M45 182v8','#75889a',4)+L('M20 128h32M20 156h32','#8ba1b4',1.5)+L('M36 100V86H70','#a7bccd',5)
  +q(58,104,114,86,'#fff')+q(148,104,24,86,'rgba(20,50,90,.1)')+`<g fill="#26344a">${[[66,122,1.1],[122,114,1],[148,150,1.1],[70,158,.8]].map(([x,y,s])=>`<path d="${cowPatch}" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}</g>`
  +P('M50 108L72 78H158L180 108z','#2f87d0')+L('M60 98h110M67 88h96','rgba(255,255,255,.35)',2)+q(58,106,114,4,'#ffd24a')
  +q(94,142,42,48,'#2f87d0','stroke="#fff" stroke-width="3"')+L('M95 154h40M95 166h40M95 178h40','#fff',1.6)+Wn(64,140,18,16,'#2f87d0')+Wn(148,128,16,14,'#2f87d0')
  +P('M100 72V48c0-8 6-10 6-18h18c0 8 6 10 6 18v24z','#f4fbff','stroke="#7fa6c4" stroke-width="2"')+P('M102 70V54h26v16z','#fff')+q(104,24,22,7,'#e5484d','rx="2"')+G('translate(115 58) scale(.36)',face())
  +[[182,190],[190,190]].map(([x,y])=>P(`M${x-6} ${y}v-15l3-5h6l3 5v15z`,ref('st'),'stroke="#75889a" stroke-width="1.2"')).join(''),
 village:()=>{const cot=(x,y,w,c,r)=>q(x,y-w*.6,w,w*.6,c)+P(`M${x-5} ${y-w*.58}L${x+w/2} ${y-w*1.12}L${x+w+5} ${y-w*.58}z`,r)+Wn(x+w*.12,y-w*.45,w*.2,w*.2,'#fff')+Wn(x+w*.68,y-w*.45,w*.2,w*.2,'#fff')+q(x+w*.4,y-w*.38,w*.22,w*.38,'#6b4426');
  return cot(6,176,42,'#f7d9a8','#b5553c')+cot(150,176,42,'#cfe6c0','#3f7a5a')+q(84,66,32,114,'#f3e4c6')+q(106,66,10,114,'rgba(0,0,0,.1)')+P('M78 70L100 26L122 70z','#7c4fa8')+L('M100 26V14','#e0b040',2)+C(100,12,3,'#ffd24a')
  +C(100,86,12,'#fff','stroke="#7c4fa8" stroke-width="3"')+L('M100 86v-8M100 86l6 3','#2a2440',2)+q(90,104,20,16,'#3b2a50')+P('M94 116c0-10 12-10 12 0z','#ffcf4a')+C(100,117,1.6,'#a87a1e')
  +cot(42,186,50,'#fff0d0','#d0702f')+cot(108,186,50,'#f6cfd0','#3f74a8')+q(130,128,7,14,'#a3564a')+smoke(133,122)+G('translate(100 190) scale(.42)',barn())
  +L('M10 142Q55 160 84 128M116 128Q150 160 190 142','#5b4a3a',1.2)+many(7,i=>C([18,32,48,64,134,152,172][i],[147,150,149,143,147,150,148][i],2.2,['#ff6fae','#ffd93d','#7be08a','#6fc3ff'][i%4]))+lamp(30,190)+lamp(170,190)},
 tower:()=>lg('tw',['#f4f8ff','#bccbe6'],1,0)+P('M62 190L70 66h60l8 124z',ref('tw'))+P('M112 66h18l8 124h-20z','rgba(30,40,90,.13)')+`<g fill="#2a3340">${[[76,82,1],[112,104,.9],[74,134,1.1],[108,152,1]].map(([x,y,s])=>`<path d="${cowPatch}" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}</g>`
  +many(4,i=>Wn(90,76+i*25,20,12,'#8c9cc4'))+q(58,180,84,10,'#8c9cc4')+P('M84 190v-13a16 14 0 0 1 32 0v13z','#d9534a','stroke="#fff" stroke-width="2"')
  +E(100,66,46,9,'#8c9cc4')+E(100,63,46,9,'#dfe8fb')+many(9,i=>C(60+i*10,67-Math.abs(4-i)*-.2,1.8,'#ffd56b','class="btw"'))
  +G('translate(100 34) scale(1.16)',face())+L('M100 8V-14','#8c9cc4',2.500)+K('bpu',C(100,-16,4.500,'#ff4a4a')+C(100,-16,11,'#ff4a4a','opacity=".3"'))
  +L('M68 108L28 190M132 108L172 190','#a9b8d8',1.6)+flag(28,190,'#ff6fae',26)+flag(172,190,'#4aa8ff',26),
 city:()=>{const b=(x,w,h,c,s)=>q(x,190-h,w,h,c)+q(x+w*.74,190-h,w*.26,h,'rgba(0,0,0,.18)')+many(Math.floor((h-12)/11),j=>many(Math.floor((w-5)/8),i=>hsh(s+j*7+i)>.28?q(x+4+i*8,190-h+7+j*11,4.500,6,hsh(s+i*3+j)>.5?'#ffe08a':'#9be7ff'):''));
  return b(8,26,84,'#4d5f92',1)+b(30,30,124,'#5d4f9a',9)+b(140,30,136,'#3f6ea6',4)+b(166,28,92,'#70488f',6)+b(56,34,96,'#35457a',2)+b(112,34,104,'#35457a',12)
  +lg('sk',['#8fb4ff','#4a5fb8'])+P('M80 190V34L100 10L120 34V190z',ref('sk'))+P('M100 10L120 34V190H100z','rgba(0,0,20,.2)')+many(13,j=>many(4,i=>q(84+i*9,76+j*8.800,5,5,hsh(j*5+i+70)>.35?'#ffe9a0':'#b8f2ff')))
  +L('M100 10V-12','#cfe0ff',2)+K('bpu',C(100,-13,3.500,'#ff5a7a'))+G('translate(100 50) scale(.6)',face({a:'#ffd6f0',b:'#ff4aa8',l:'#5a1450',n:'#ff8ac4',h:'#fff3a6'}))
  +q(40,92,22,13,'#141038','stroke="#ff5fa2" stroke-width="1.8"')+L('M44 102v-6l3 4 3-4v6M53 99a3 3 0 1 0 .1 0','#ff9ed0',1.6)+q(142,80,26,13,'#0a2038','stroke="#4affe0" stroke-width="1.8"')+L('M147 90v-6l3 4 3-4v6M157 84v6M161 84v6','#a0fff0',1.6)
  +G('translate(100 190) scale(.46)',barn())+q(0,187,200,3,'#39425f')},
 country:()=>lg('mb',['#fffdf4','#d9cdb0'])+lg('gd',['#fff3a6','#ffc933','#b87400'])+q(10,180,180,10,'#cbbd9c')+q(18,172,164,9,'#e6dabd')
  +q(24,116,152,56,ref('mb'))+q(24,112,152,7,'#e0b040')+[28,38,155,165].map(x=>Wn(x,128,7,20,'#c9a040')).join('')+many(2,i=>q(48+i*96,122,8,50,'#fff','stroke="#d9cdb0"'))
  +P('M58 116L100 88L142 116z','#fff8e4','stroke="#e0b040" stroke-width="3"')+G('translate(100 108) scale(.3)',face({a:'#ffe680',b:'#c98606',n:'#ffc933',h:'#fff3a6'}))+many(6,i=>q(62+i*14,118,6.500,54,'#fff','stroke="#cfc1a0" stroke-width="1"'))+q(92,138,16,34,'#7a3028')
  +q(72,74,56,16,ref('mb'))+many(6,i=>q(76+i*8.500,77,4,11,'#8fb8d8'))+P('M68 75C68 36 88 26 100 24C112 26 132 36 132 75z',ref('gd'))+L('M84 74C83 50 92 34 100 26M116 74C117 50 108 34 100 26M100 74V26','#a86a00',1.2)+P('M78 70c0-20 7-32 15-38-4 12-7 24-7 38z','#fff','opacity=".45"')
  +L('M100 24V2','#e0b040',2.500)+K('bfg',P('M101 2h22l-5 6 5 6h-22z','#fff','stroke="#2a3340" stroke-width="1"')+C(108,8,2.6,'#2a3340')+C(114,6,1.8,'#2a3340'))+flag(30,113,'#d9534a',24)+flag(170,113,'#2f87d0',24)
  +K('btw',star(86,42,7,'#fff'))+P('M86 190l6-18h16l6 18z','#c03a40'),
 planet:()=>rg('pg',['#fff','#f3f7ff','#aebfe6'],.38,.35)+rg('ha',['#8fe0ff/0','#8fe0ff/.0','#8fe0ff/.55','#8fe0ff/0'])+C(100,108,98,ref('ha'),'class="bpu"')+ring(100,112,92,20,'#ffcf6a',7,-14,.9)+ring(100,112,78,15,'#ff8ac4',4,-14,.8)
  +K('bfl',C(100,112,56,ref('pg'))+`<clipPath id="${u}pc"><circle cx="100" cy="112" r="56"/></clipPath><g clip-path="url(#${u}pc)"><g fill="#2c3856">${[[56,88,2],[104,66,1.7],[118,112,2.3],[66,134,1.9],[92,104,1]].map(([x,y,s])=>`<path d="${cowPatch}" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}</g>${P('M100 56a56 56 0 1 1 -40 96a62 62 0 0 0 40-96z','rgba(20,20,80,.28)')}</g>`
  +E(100,60,30,7,'#6fcf5a')+G('translate(100 60) scale(.52)',barn())+P('M76 60c-1-9 8-12 8-5M124 60c2-10-8-12-8-5','#3f9b4a')+E(84,122,0,0,'none'))
  +front(100,112,92,20,'#ffe09a',7,-14)+front(100,112,78,15,'#ffb0dc',4,-14)+orbit(100,112,92,20,'#fff',7,3,9,-14)+twinkle(9,['#fff','#ffe680','#9be7ff'],11),
 moon:()=>rg('mn',['#fdfdff','#c9cfe6'],.4,.1)+rg('er',['#9fe8ff','#3a8ae0','#173a8a'],.35,.3)+lg('gl',['#d9f6ff/.95','#6fb8ff/.45'])+K('bfl',C(166,34,21,ref('er'))+P('M152 28c6-6 12-2 14 2s-4 8-8 7-9-4-6-9zM170 40c6-2 12 0 10 5s-8 8-12 4 0-8 2-9z','#5fd07a')+C(166,34,25,'#8fd8ff','opacity=".18"'))
  +P('M-4 192C20 158 60 150 100 150S180 158 204 192z',ref('mn'))+E(28,178,11,4,'#a9b0cc')+E(172,180,13,4.500,'#a9b0cc')+E(140,162,7,2.500,'#b4bbd6')
  +P('M26 164a24 24 0 0 1 48 0z',ref('gl'),'stroke="#eef4ff" stroke-width="2"')+G('translate(50 164) scale(.34)',face())+P('M126 166a20 20 0 0 1 40 0z',ref('gl'),'stroke="#eef4ff" stroke-width="2"')+P('M134 166c2-12 8-12 10 0zM146 166c2-16 9-14 11 0z','#4fb86a')
  +L('M70 162h14M116 162h14','#dfe6f6',8)+G('translate(100 168) scale(1.02)',barn({wall:'#e9eef8',roof:'#5568a8',trim:'#7fd8ff',door:'#8fa4d8'}))+C(100,98,15,'#7fd8ff','class="bpu" opacity=".35"')
  +G('translate(14 150)',P('M-9 12V-18C-9 -34 0 -44 0 -44S9 -34 9 -18V12z','#fff','stroke="#8c9cc4" stroke-width="1.6"')+P('M-7 -26C-5 -37 0 -44 0 -44S5 -37 7 -26z','#e5484d')+P('M-9 0l-9 14h9zM9 0l9 14h-9z','#e5484d')+C(0,-14,4,'#6fc3ff','stroke="#8c9cc4" stroke-width="1.6"')+K('bpu',P('M-6 12h12l-6 18z','#ffb347')))
  +L('M186 168v-42','#c9d2ee',2.500)+P('M176 122a12 12 0 0 1 20 10z','#eef2ff','stroke="#8c9cc4" stroke-width="1.5"')+K('bpu',C(190,118,2.6,'#ff5a7a'))+twinkle(10,['#fff','#cfe4ff'],31,0,-10,150,110,4),
 solar:()=>rg('su',['#fffdf0','#ffe680','#ffb02e','#ff6a1a'])+rg('co',['#fff3a6/.9','#ffb347/.5','#ff6a1a/0'])+lg('gd',['#fff6c2','#ffc933','#c9720a'])+lg('pn',['#4ac0ff','#14407a'])
  +C(100,84,112,ref('co'),'class="bpu"')+K('bsp',rays(100,84,60,104,16,'#ffd24a',.55),'opacity=".9"')+K('bsp r',rays(100,84,58,88,24,'#ff8a2e',.5),'opacity=".85"')+C(100,84,62,ref('su'))
  +L('M50 64q10-12 22-5M140 110q8-10 14-24M64 120q14 12 28 6','#fff3a6',3,'opacity=".8" stroke-linecap="round"')+ring(100,92,106,24,'#ffe680',3,-10,.9)
  +P('M14 178L40 162H160L186 178L150 190H50z','#8a3f0c')+P('M14 178L40 162H160L186 178L150 183H50z','#ffb347')+many(5,i=>P(`M${52+i*22} 190l8 0-4 ${12+hsh(i)*14}z`,'#ff8a2e','opacity=".8"'))
  +G('translate(100 178) scale(1.16)',barn({wall:ref('gd'),roof:'#9a2f0a',trim:'#fffbe0',door:'#d9660a'}))+[[22,168,-1],[178,168,1]].map(([x,y,s])=>L(`M${x} ${y}v-18`,'#7a3a10',3)+G(`translate(${x} ${y-24}) skewY(${s*14})`,q(-17,-11,34,22,ref('pn'),'stroke="#fff3a6" stroke-width="2"')+L('M-6 -11v22M6 -11v22M-17 0h34','#9be7ff',1.2))).join('')
  +front(100,92,106,24,'#fffbe0',3,-10)+orbit(100,92,106,24,'#fff',8,4,7,-10)+twinkle(12,['#fff','#fff3a6'],57,-10,-30,220,190,6),
 galactic:()=>rg('ga',['#fff/1','#ffb8f4/.95','#9a4dff/.7','#2a3cff/.35','#1a1060/0'])+lg('cr',['#f3d6ff','#9a6bff','#3f2aa8'])+lg('cr2',['#7ff6ff','#5a5cff','#b04aff'])
  +K('bpu',E(100,86,122,104,ref('ga')))+K('bsp',many(4,i=>L('M100 86C112 60 150 52 168 84C180 110 160 146 124 152',['#ff9af0','#8fd8ff','#c79aff','#fff'][i],[9,6,8,3][i],`opacity="${[.55,.6,.55,.85][i]}" stroke-linecap="round" transform="rotate(${i*90} 100 86)"`))+many(26,i=>{const a=i*.9,r=24+i*3;return C(+(100+Math.cos(a)*r).toFixed(1),+(86+Math.sin(a)*r).toFixed(1),+(1+hsh(i)*2).toFixed(1),['#fff','#ffe680','#9be7ff'][i%3])}),'style="animation-duration:38s"')
  +ring(100,120,112,26,'#8ff0ff',3,12,.8)+ring(100,120,104,30,'#ff8af0',2.500,-16,.8)
  +K('bfl',P('M30 158Q100 138 170 158L146 176L122 182L104 206L88 184L58 178z','#2c1c66')+P('M30 158Q100 138 170 158Q100 174 30 158z','#7a4dff')+P('M58 178l14-12 8 14zM122 182l10-16 12 10z','#5a3ac0')
   +[[40,156,1,'#7ff6ff'],[158,156,1.15,'#ff9af0'],[52,160,.6,'#c79aff'],[148,161,.6,'#8fd8ff']].map(([x,y,s,c])=>G(`translate(${x} ${y}) scale(${s})`,P('M-8 0L-5 -26L0 -38L6 -24L8 0z',c,'stroke="#fff" stroke-width="1.4"')+P('M0 -38L6 -24L8 0H1z','rgba(40,10,110,.3)'))).join('')
   +G('translate(100 160) scale(1.1)',barn({wall:ref('cr2'),roof:ref('cr'),trim:'#fff',door:'#4a2ad0'}))+K('bpu',Wr(100,84,11,'#fff')+star(100,84,17,'#fff')))
  +front(100,120,112,26,'#d8fbff',3,12)+front(100,120,104,30,'#ffd0fa',2.500,-16)+orbit(100,120,112,26,'#7ff6ff',9,3,8,12)+orbit(100,120,104,30,'#ffd24a',7,4,11,-16,1)+twinkle(18,['#fff','#ffb8f4','#8ff0ff','#ffe680'],83,-20,-40,240,230,7),
 universe:()=>rg('nb',['#ffffff/0','#ff5fd0/.75','#5a3cff/.6','#12b8ff/.3','#0a0a40/0'])+rg('vd',['#000','#05010f','#1a0a4a'])+lg('ob',['#0a0620','#3a1a7a','#0b1446'])+lg('rm',['#ffe680','#ff6ad0','#6a5cff','#4affe0'],1,0)
  +K('bpu',E(100,78,138,122,ref('nb')))+K('bsp r',rays(100,78,70,132,20,ref('rm'),.16),'opacity=".55" style="animation-duration:60s"')
  +K('bsp',`<circle cx="100" cy="78" r="78" fill="none" stroke="${ref('rm')}" stroke-width="15" stroke-dasharray="90 18 40 12" opacity=".9"/>`,'style="animation-duration:22s"')+K('bsp r',`<circle cx="100" cy="78" r="65" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 9 26 8"/>`,'style="animation-duration:14s"')
  +C(100,78,60,ref('vd'),'stroke="#fff" stroke-width="2"')+twinkle(16,['#fff','#ffb8f4','#8ff0ff'],140,50,28,100,96,3)
  /* the cow constellation */
  +K('bpu',L('M70 44L78 62L64 74L80 82L84 108L100 118L116 108L120 82L136 74L122 62L130 44M78 62L100 54L122 62M84 108L100 98L116 108','#8ff0ff',1.8,'opacity=".9"')+[[70,44],[130,44],[78,62],[122,62],[64,74],[136,74],[80,82],[120,82],[84,108],[116,108],[100,118],[100,54],[100,98]].map(([x,y],i)=>C(x,y,i<2?3.600:2.600,'#fff')).join('')+star(89,78,9,'#ffe680')+star(111,78,9,'#ffe680'))
  +ring(100,112,134,30,'#ffd24a',4,-8,.9)+ring(100,112,122,40,'#4affe0',2.500,18,.8)
  +K('bfl',P('M22 160L100 140L178 160L152 178L118 186L100 214L82 186L48 178z','#120a38')+P('M22 160L100 140L178 160L100 176z','#5a3cff')+P('M22 160L100 140L178 160L100 176z','none','stroke="#8ff0ff" stroke-width="2"')
   +[[42,160,.62],[158,160,.62]].map(([x,y,s])=>G(`translate(${x} ${y}) scale(${s})`,P('M-14 0V-62L0 -92L14 -62V0z',ref('ob'),'stroke="#c79aff" stroke-width="2.5"')+q(-4,-58,8,40,'#ffd24a')+K('bpu',star(0,-92,13,'#fff')))).join('')
   +G('translate(100 168) scale(1.02)',barn({wall:ref('ob'),roof:ref('rm'),trim:'#ffe9a0',door:'#1a0a4a',inside:q(-21,-42,42,42,'#fff','stroke="#ffe9a0" stroke-width="3"')+q(-19,-40,38,40,ref('rm'),'class="bpu"')+star(0,-20,20,'#fff')})))
  +front(100,112,134,30,'#fff3a6',4,-8)+front(100,112,122,40,'#b8fff4',2.500,18)+orbit(100,112,134,30,'#ff6ad0',12,3,10,-8)+orbit(100,112,134,30,'#fff',5,9,10,-8)+orbit(100,112,122,40,'#6ab0ff',10,2,14,18,1)+twinkle(26,['#fff','#ffe680','#ff9af0','#8ff0ff'],211,-40,-60,280,260,8),
 multiverse:()=>{const hue=['#ff4a6a','#ff9a2e','#ffe14a','#4ae08a','#4ac0ff','#8a5cff','#ff5fd0'];
  const rb=lg('rb',hue,1,0)+lg('rb2',[...hue].reverse(),1,1)+lg('wh',['#ffffff','#e8dcff','#b8f0ff'])+rg('au',['#fff/1','#fff0a0/.8','#ff5fd0/.55','#5a5cff/.4','#12e0ff/.22','#0a0a40/0'])+rg('pt',['#fff','#b8f6ff','#7a5cff','#1a0648']);
  /* a barn whose doorway holds the next barn, four worlds deep */
  const worlds=[{wall:'#fff',roof:ref('rb'),trim:'#ffd24a'},{wall:'#3a1a8a',roof:'#ff5fd0',trim:'#8ff0ff'},{wall:'#ff9a2e',roof:'#c4243a',trim:'#fff3a6'},{wall:'#1fae7a',roof:'#0b4a6a',trim:'#fff'}];
  const nest=i=>barn(Object.assign({},worlds[i],{plain:i===0},i===0?{wall:ref('wh')}:{},i<3?{inside:q(-22,-46,44,46,ref('pt'),`stroke="${worlds[i].trim}" stroke-width="3"`)+G('translate(0 0) scale(.36 .44)',nest(i+1))}:{}));
  const isle=(x,y,s,o,c,d)=>G(`translate(${x} ${y}) scale(${s})`,K('bfl',C(0,-40,66,c,'opacity=".28"')+`<circle cx="0" cy="-40" r="64" fill="none" stroke="${c}" stroke-width="5"/><circle cx="0" cy="-40" r="56" fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"/>`+P('M-46 0Q0 -10 46 0L20 12L0 28L-20 12z','#2a1a5a')+P('M-46 0Q0 -10 46 0Q0 9 -46 0z',c)+G('scale(.72)',barn(o)),`style="animation-delay:-${d}s"`));
  return rb+K('bpu',E(100,74,172,150,ref('au')))+K('bsp',rays(100,74,30,172,28,ref('rb'),.42),'opacity=".5" style="animation-duration:70s"')+K('bsp r',rays(100,74,30,142,14,'#fff',.2),'opacity=".5" style="animation-duration:44s"')
  +K('bhue',K('bsp',`<circle cx="100" cy="74" r="112" fill="none" stroke="${ref('rb')}" stroke-width="10" stroke-dasharray="120 14 60 10"/>`,'style="animation-duration:26s"')
   +K('bsp r',`<circle cx="100" cy="74" r="97" fill="none" stroke="${ref('rb2')}" stroke-width="7" stroke-dasharray="40 8"/>`,'style="animation-duration:18s"')+K('bsp',`<circle cx="100" cy="74" r="86" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="2 10 30 10"/>`,'style="animation-duration:12s"'))
  +C(100,74,78,ref('pt'),'opacity=".92"')+K('bsp',many(6,i=>L('M100 74C118 50 146 58 152 88',hue[i],6,`opacity=".55" stroke-linecap="round" transform="rotate(${i*60} 100 74)"`)),'style="animation-duration:9s"')
  +isle(0,60,.52,{wall:'#4ac0ff',roof:'#1a4ab0',door:'#1a6ac0'},'#4ac0ff',1)+isle(200,60,.52,{wall:'#4ae08a',roof:'#0b6a4a',door:'#1a9a5a'},'#4ae08a',2.4)+isle(38,-32,.4,{wall:'#ff9a2e',roof:'#a8300a',door:'#d0501a'},'#ff9a2e',3.2)+isle(162,-32,.4,{wall:'#c06aff',roof:'#4a148a',door:'#7a2ac0'},'#c06aff',.4)
  +ring(100,118,158,34,ref('rb'),5,-7,.95)+ring(100,118,146,46,'#fff',2,15,.75)
  +K('bfl',P('M2 164L100 138L198 164L166 182L126 190L100 226L74 190L34 182z','#180a48')+P('M34 182l28-12 12 20zM166 182l-26-12-14 20z','#3a1f96')+P('M2 164L100 138L198 164L100 184z',ref('rb2'))+P('M2 164L100 138L198 164L100 184z','rgba(255,255,255,.32)','stroke="#fff" stroke-width="2"')
   +[[26,162,.9,'#8ff0ff'],[174,162,.9,'#ff9af0'],[42,168,.6,'#ffe680'],[158,168,.6,'#9affc0']].map(([x,y,s,c])=>G(`translate(${x} ${y}) scale(${s})`,P('M-8 0L-5 -30L0 -46L6 -28L8 0z',c,'stroke="#fff" stroke-width="1.5"')+P('M0 -46L6 -28L8 0H1z','rgba(30,10,90,.25)'))).join('')
   +G('translate(100 172) scale(1.42)',nest(0))
   /* the crown */
   +P('M76 36L70 10L86 22L100 -2L114 22L130 10L124 36z','#ffd24a','stroke="#fff" stroke-width="2"')+[[70,9,'#ff4a6a'],[100,-4,'#4ac0ff'],[130,9,'#4ae08a']].map(([x,y,c])=>K('btw',C(x,y,4.500,c,'stroke="#fff" stroke-width="1.5"'))).join('')+K('bpu',star(100,20,12,'#fff')))
  +front(100,118,158,34,ref('rb'),6,-7)+front(100,118,146,46,'#fff',2.500,15)+orbit(100,118,158,34,'#fff',13,5,9,-7)+orbit(100,118,158,34,ref('rb2'),9,5,9,-7)+orbit(100,118,146,46,'#ffe14a',8,6,13,15,1)
  +twinkle(40,['#fff',...hue],307,-70,-90,340,300,9)}
};

/* Medium and Large versions get more around them */
function extras(t,size){
 if(!size)return '';
 if(t>=12)return twinkle(size*6,['#fff','#ffe680','#9be7ff'],400+t*9+size,-10,-20,220,190,5)+(size>1?orbit(100,120,108,30,'#fff',5,6,12,8):'');
 const bunting=size>1?L('M4 112Q52 138 100 110Q148 138 196 112','#5b4a3a',1.3)+many(12,i=>{const x=12+i*16,f=(x%96)/96,y=112+Math.sin(f*Math.PI)*12;return P(`M${x-4} ${y.toFixed(1)}h8l-4 9z`,['#ff6fae','#ffd93d','#4aa8ff','#7be08a'][i%4])}):'';
 return lamp(4,190)+lamp(196,190)+(size>1?bale(-6,190,1.05)+bale(206,190,1.05)+(t<9?bunting:''):'');
}
/* tiers 0-47 go Small, Medium, Large for 16 types; the last two levels are one of a kind */
window.barnType=tier=>tier>=48?tier-32:Math.floor(tier/3);
window.barnSize=tier=>tier>=48?2:tier%3;
/* how wide the drawing is on the farm, compared to the standard 1 */
window.barnScale=tier=>tier===49?1.2:tier===48?1.16:[.88,1,1.12][tier%3];
window.barnSVG=function(tier){
 const t=barnType(tier),k=TYPES[t];u='bn'+(seq++)+'-';
 const back=tier>=48||t<12?'':extras(t,barnSize(tier));
 return `<svg viewBox="0 0 200 200" class="barnsvg b-${k}" aria-hidden="true">${back}${ART[k]()}${t<12?extras(t,barnSize(tier)):''}</svg>`;
};
})();
