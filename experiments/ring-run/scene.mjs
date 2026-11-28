import { courseGates, targetY, gallopBob, multiplier } from './rules.mjs';
const NS='http://www.w3.org/2000/svg';
export function el(tag,attrs={},parent){const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;}
const text=(p,x,y,s,size=18)=>{const n=el('text',{x,y,'text-anchor':'middle',fill:'#4b2d14','font-family':'Georgia,serif','font-weight':700,'font-size':size,stroke:'#fff1c8','stroke-width':3,'paint-order':'stroke'},p);n.textContent=s;return n;};
export const TIP_X=600;
const screenY=y=>205+y*1.1;
export function createScene(svg,aim){
 svg.innerHTML='';aim.innerHTML='';
 const defs=el('defs',{},svg),gradient=el('linearGradient',{id:'brass',x1:0,y1:0,x2:1,y2:1},defs);
 for(const[o,c]of[[0,'#fff0a8'],[.27,'#dcac47'],[.6,'#83501d'],[.84,'#f9da7c'],[1,'#a76b21']])el('stop',{offset:o,'stop-color':c},gradient);
 el('image',{href:'art/field.webp',x:0,y:0,width:1200,height:600,preserveAspectRatio:'xMidYMid slice'},svg);
 const scenery=el('g',{},svg),dust=el('g',{},svg),supports=el('g',{},svg),horse=el('g',{},svg);
 const rider=el('image',{href:'art/rider.webp',x:20,y:270,width:475,height:239},horse);
 // Glove in the sprite is at (0.71,0.21); lance originates there, not at the horse's mouth.
 const lanceBack=el('line',{'stroke':'#482b19','stroke-width':9,'stroke-linecap':'round'},svg);
 const lance=el('line',{'stroke':'#f6dfad','stroke-width':6,'stroke-linecap':'round'},svg);
 const stripe=el('line',{'stroke':'#963820','stroke-width':6,'stroke-dasharray':'14 15'},svg);
 const tip=el('path',{fill:'#d4d1bb',stroke:'#453e2d','stroke-width':2},svg);
 const glint=el('circle',{r:5,fill:'#a92f22',stroke:'#fff3cc','stroke-width':2},svg);
 const targets=el('g',{},svg);
 const particles=Array.from({length:12},(_,i)=>el('circle',{r:2+i%4,fill:'#e8c276',opacity:.4},dust));
 const tufts=Array.from({length:18},(_,i)=>el('path',{d:'M0 0l5 -6 -2 7 7 -4',stroke:i%2?'#79712e':'#aa9044','stroke-width':2,fill:'none'},scenery));
 let course=-1,nodes=[];
 function populate(c){supports.innerHTML='';targets.innerHTML='';nodes=courseGates(c).map(gate=>{
  const stand=el('g',{},supports);
  el('path',{d:'M85 530V120H-15M85 175L30 120',fill:'none',stroke:'#69431d','stroke-width':14,'stroke-linejoin':'round'},stand);
  el('path',{d:'M81 530V120H-15',fill:'none',stroke:'#bc9350','stroke-width':3},stand);
  const p=el('path',{d:'M85 146l40 12-40 19z',fill:c%2?'#203d2b':'#9d3924',stroke:'#d6b966','stroke-width':2},stand);
  const rings={};
  for(const kind of ['safe','risk']){
   const group=el('g',{},targets),r=gate[kind].radius*1.1;
   const chain=el('line',{x1:0,x2:0,y1:120,stroke:'#5e4c2c','stroke-width':2,'stroke-dasharray':'4 3'},group);
   const ring=el('ellipse',{cx:0,rx:r*.68,ry:r,fill:'none',stroke:'url(#brass)','stroke-width':6},group);
   const inner=el('ellipse',{cx:0,rx:r*.68-3,ry:r-3,fill:'none',stroke:'#fff0b3','stroke-width':1},group);
   const label=text(group,0,0,kind==='safe'?'10':'30',15);
   rings[kind]={group,chain,ring,inner,label};
  }
  return {gate,stand,rings};
 });course=c;}
 // Large aiming view uses the same 0–260 coordinates as rules and lance steering.
 el('path',{d:'M0 235Q200 205 400 235V260H0Z',fill:'#cfba7d'},aim);
 el('line',{x1:200,x2:200,y1:0,y2:260,stroke:'#83734d','stroke-width':1,'stroke-dasharray':'3 7',opacity:.5},aim);
 const aimRings={};
 for(const kind of ['safe','risk']){
  const g=el('g',{},aim),ring=el('circle',{cx:200,fill:'#fcf2cc66',stroke:kind==='safe'?'#a77722':'#99462a','stroke-width':5},g);
  const label=text(g,285,0,kind==='safe'?'10 pts':'30 pts',16);aimRings[kind]={g,ring,label};
 }
 const shaft=el('path',{fill:'#f5dfb2',stroke:'#714426','stroke-width':2},aim);
 const marker=el('circle',{cx:200,r:5,fill:'#bc3528',stroke:'#fff5d9','stroke-width':2},aim);
 const bar=el('rect',{x:8,y:249,height:4,fill:'#9c422b',width:0},aim);
 const arrival=text(aim,65,25,'',14);
 return {draw(run,active){
  if(course!==run.course)populate(run.course);
  const t=run.time,bob=active?gallopBob(t,run.course*.6):0;
  const y=screenY(run.aim+bob),hb=active?Math.sin(t*13.2)*3:0;
  horse.setAttribute('transform',`translate(0 ${hb})`);
  const handX=357,handY=320+hb;
  for(const line of [lanceBack,lance,stripe]){line.setAttribute('x1',handX);line.setAttribute('y1',handY);line.setAttribute('x2',TIP_X-10);line.setAttribute('y2',y);}
  tip.setAttribute('d',`M${TIP_X},${y}l-20,-5 2,10Z`);glint.setAttribute('cx',TIP_X);glint.setAttribute('cy',y);
  for(let i=0;i<particles.length;i++){const p=particles[i],u=(t*2+i*.13)%1;p.setAttribute('cx',210-u*160);p.setAttribute('cy',510-u*40+Math.sin(i)*8);p.setAttribute('opacity',active?(1-u)*.45:0);}
  tufts.forEach((p,i)=>p.setAttribute('transform',`translate(${((i*90-t*(260+course*35))%1500+1500)%1500-100} ${535+i%3*19})`));
  const speed=260+course*35;
  for(const n of nodes){const x=TIP_X+(n.gate.at-t)*speed;n.stand.setAttribute('transform',`translate(${x},0)`);
   for(const kind of ['safe','risk']){const r=n.rings[kind],ty=screenY(targetY(n.gate,kind,t));r.group.setAttribute('transform',`translate(${x},0)`);r.chain.setAttribute('y2',ty-n.gate[kind].radius*1.1);r.ring.setAttribute('cy',ty);r.inner.setAttribute('cy',ty);r.label.setAttribute('y',ty+51);r.group.setAttribute('opacity',run.judged.includes(n.gate.id)?.25:1);}
  }
  const next=courseGates(course).find(g=>!run.judged.includes(g.id));
  for(const kind of ['safe','risk']){const n=aimRings[kind];n.g.setAttribute('visibility',next?'visible':'hidden');if(next){const ty=targetY(next,kind,t);n.ring.setAttribute('cy',ty);n.ring.setAttribute('r',next[kind].radius);n.label.setAttribute('y',ty+5);}}
  const tipY=run.aim+bob;shaft.setAttribute('d',`M110 260L196 ${tipY+13}L200 ${tipY}L204 ${tipY+13}L145 260Z`);marker.setAttribute('cy',tipY);
  const left=next?Math.max(0,next.at-t):0;arrival.textContent=next?`${left.toFixed(1)}s`:'Clear!';bar.setAttribute('width',next?384*Math.max(0,1-left/3):384);
  return next;
 }};
}
