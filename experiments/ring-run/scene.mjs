import { riderArt } from './art/meta.mjs';
import { courseGates, targetY, gallopBob } from './rules.mjs';
const NS='http://www.w3.org/2000/svg';
export function el(tag,attrs={},parent){const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;}
const text=(p,x,y,s,size=18)=>{const n=el('text',{x,y,'text-anchor':'middle',fill:'#4b2d14','font-family':'Georgia,serif','font-weight':700,'font-size':size,stroke:'#fff1c8','stroke-width':3,'paint-order':'stroke'},p);n.textContent=s;return n;};
export const TIP_X=600;
const screenY=y=>205+y*1.1;
export function createScene(svg,aim){
 svg.innerHTML='';aim.innerHTML='';
 const defs=el('defs',{},svg),gradient=el('linearGradient',{id:'brass',x1:0,y1:0,x2:1,y2:1},defs);
 for(const[o,c]of[[0,'#fff0a8'],[.27,'#dcac47'],[.6,'#83501d'],[.84,'#f9da7c'],[1,'#a76b21']])el('stop',{offset:o,'stop-color':c},gradient);
 el('image',{href:'art/field-v2.webp',x:0,y:0,width:1200,height:600,preserveAspectRatio:'xMidYMid slice'},svg);
 const scenery=el('g',{},svg),dust=el('g',{},svg),supports=el('g',{},svg),horse=el('g',{},svg);
 const rider=el('image',{href:'art/rider-v2.webp',x:0,y:0,width:riderArt.width,height:riderArt.height},horse);
 // Rotate the painted body and its measured glove together; the lance remains attached.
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
  el('ellipse',{cx:150,cy:549,rx:31,ry:6,fill:'#49351e',opacity:.16},stand);
  el('image',{href:'art/stand-v2.webp',x:-14,y:40,width:196,height:510,preserveAspectRatio:'none'},stand);
  const rings={};
  for(const kind of ['safe','risk']){
   const group=el('g',{},targets),r=gate[kind].radius*1.1;
   const chain=el('path',{fill:'none',stroke:'#61431f','stroke-width':3,'stroke-dasharray':'3 2'},group);
   const shadow=el('ellipse',{cx:1,rx:r*.68+1,ry:r+1,fill:'none',stroke:'#573719','stroke-width':7,opacity:.5},group);
   const ring=el('ellipse',{cx:0,rx:r*.68,ry:r,fill:'none',stroke:'url(#brass)','stroke-width':6},group);
   const inner=el('ellipse',{cx:0,rx:r*.68-3,ry:r-3,fill:'none',stroke:'#fff0b3','stroke-width':1},group);
   const plate=el('rect',{x:-66,width:40,height:23,rx:7,fill:'#f7e9c5',stroke:'#a37e38','stroke-width':1},group);
   const label=text(group,-46,0,kind==='safe'?'10':'30',15);
   rings[kind]={group,chain,shadow,ring,inner,plate,label};
  }
  return {gate,stand,rings};
 });course=c;}
 // Large aiming view uses the same 0–260 coordinates as rules and lance steering.
 const aimDefs=el('defs',{},aim);
 const wood=el('linearGradient',{id:'lance-wood',x1:0,y1:0,x2:1,y2:0},aimDefs);
 for(const[o,c]of[[0,'#68401e'],[.3,'#d8b471'],[.56,'#fff0be'],[1,'#98672e']])el('stop',{offset:o,'stop-color':c},wood);
 const metal=el('linearGradient',{id:'aim-brass',x1:0,y1:0,x2:1,y2:1},aimDefs);
 for(const[o,c]of[[0,'#fff1b5'],[.25,'#cc983a'],[.6,'#77501e'],[.86,'#f6d87b'],[1,'#b18532']])el('stop',{offset:o,'stop-color':c},metal);
 el('image',{href:'art/field-v2.webp',x:0,y:0,width:400,height:260,preserveAspectRatio:'xMidYMax slice'},aim);
 el('rect',{width:400,height:260,fill:'#f7eaca',opacity:.76},aim);
 el('path',{d:'M0 260L170 35M400 260L230 35',fill:'none',stroke:'#c6ac6c','stroke-width':1,opacity:.45},aim);
 el('line',{x1:200,x2:200,y1:0,y2:260,stroke:'#83734d','stroke-width':1,'stroke-dasharray':'3 7',opacity:.5},aim);
 const aimRings={};
 for(const kind of ['safe','risk']){
  const g=el('g',{},aim),shadow=el('circle',{cx:201,fill:'none',stroke:'#5b3b23','stroke-width':7,opacity:.4},g),ring=el('circle',{cx:200,fill:'#fcf2cc44',stroke:'url(#aim-brass)','stroke-width':5},g);
  const shine=el('circle',{cx:200,fill:'none',stroke:'#fff0b6','stroke-width':1},g);
  const label=text(g,285,0,kind==='safe'?'10 pts':'30 pts',16);aimRings[kind]={g,shadow,ring,shine,label};
 }
 const shaft=el('path',{fill:'url(#lance-wood)',stroke:'#714426','stroke-width':2},aim);
 const bands=Array.from({length:4},()=>el('path',{fill:'#953824',opacity:.9},aim));
 const spear=el('path',{fill:'#d8d5bd',stroke:'#645d43','stroke-width':1},aim);
 const marker=el('circle',{cx:200,r:5,fill:'#bc3528',stroke:'#fff5d9','stroke-width':2},aim);
 const bar=el('rect',{x:8,y:249,height:4,fill:'#9c422b',width:0},aim);
 const arrival=text(aim,65,25,'',14);
 const burst=el('g',{'pointer-events':'none',visibility:'hidden'},svg);
 const halo=el('circle',{r:28,fill:'#fff0a755',stroke:'#ffe495','stroke-width':5},burst);
 const rays=Array.from({length:12},(_,i)=>el('line',{stroke:i%2?'#fff5c4':'#e6b332','stroke-width':4,'stroke-linecap':'round'},burst));
 const reward=text(burst,75,-35,'',40);
 const result=el('g',{'pointer-events':'none',visibility:'hidden'},aim);
 el('rect',{x:8,y:76,width:117,height:107,rx:15,fill:'#183e2e',stroke:'#e2bb55','stroke-width':3},result);
 const resultIcon=el('path',{d:'M43 105l12 12 23-28',fill:'none',stroke:'#fce49e','stroke-width':6,'stroke-linecap':'round','stroke-linejoin':'round'},result);
 const resultPoints=text(result,66,158,'',33);
 resultPoints.setAttribute('fill','#fff0b8');resultPoints.setAttribute('stroke','none');

 return {draw(run,active){
  if(course!==run.course)populate(run.course);
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t=run.time,bob=active?gallopBob(t,run.course*.6):0;
  const y=screenY(run.aim+bob),hb=active?Math.sin(t*13.2)*3:0;
  const rock=active?Math.sin(t*13.2+.8)*1.3:0,a=rock*Math.PI/180;
  const px=riderArt.pivot[0]*riderArt.width,py=riderArt.pivot[1]*riderArt.height;
  horse.setAttribute('transform',`translate(${riderArt.x} ${riderArt.y+hb}) rotate(${rock} ${px} ${py})`);
  const gx=riderArt.glove[0]*riderArt.width-px,gy=riderArt.glove[1]*riderArt.height-py;
  const handX=riderArt.x+px+gx*Math.cos(a)-gy*Math.sin(a),handY=riderArt.y+hb+py+gx*Math.sin(a)+gy*Math.cos(a);
  for(const line of [lanceBack,lance,stripe]){line.setAttribute('x1',handX);line.setAttribute('y1',handY);line.setAttribute('x2',TIP_X-10);line.setAttribute('y2',y);}
  tip.setAttribute('d',`M${TIP_X},${y}l-20,-5 2,10Z`);glint.setAttribute('cx',TIP_X);glint.setAttribute('cy',y);
  for(let i=0;i<particles.length;i++){const p=particles[i],u=(t*2+i*.13)%1;p.setAttribute('cx',210-u*160);p.setAttribute('cy',510-u*40+Math.sin(i)*8);p.setAttribute('opacity',active?(1-u)*.45:0);}
  tufts.forEach((p,i)=>p.setAttribute('transform',`translate(${((i*90-t*(260+course*35))%1500+1500)%1500-100} ${535+i%3*19})`));
  const speed=260+course*35;
  for(const n of nodes){const x=TIP_X+(n.gate.at-t)*speed;n.stand.setAttribute('transform',`translate(${x},0)`);
   for(const kind of ['safe','risk']){const r=n.rings[kind],ty=screenY(targetY(n.gate,kind,t));r.group.setAttribute('transform',`translate(${x},0)`);const top=ty-n.gate[kind].radius*1.1,lower=n.gate[kind].y>Math.min(n.gate.safe.y,n.gate.risk.y);
    r.chain.setAttribute('d',lower?`M33 124V${top-22}Q33 ${top} 0 ${top}`:`M0 124V${top}`);r.shadow.setAttribute('cy',ty+1);r.ring.setAttribute('cy',ty);r.inner.setAttribute('cy',ty);r.plate.setAttribute('y',ty-12);r.label.setAttribute('y',ty+5);r.group.setAttribute('opacity',run.judged.includes(n.gate.id)?.25:1);}
  }
  const next=courseGates(course).find(g=>!run.judged.includes(g.id));
  for(const kind of ['safe','risk']){const n=aimRings[kind];n.g.setAttribute('visibility',next?'visible':'hidden');if(next){const ty=targetY(next,kind,t);n.ring.setAttribute('cy',ty);n.ring.setAttribute('r',next[kind].radius);n.shadow.setAttribute('cy',ty+1);n.shadow.setAttribute('r',next[kind].radius+1);n.shine.setAttribute('cy',ty);n.shine.setAttribute('r',next[kind].radius-2);n.label.setAttribute('y',ty+5);}}
  const tipY=run.aim+bob;shaft.setAttribute('d',`M110 260L196 ${tipY+13}L200 ${tipY}L204 ${tipY+13}L145 260Z`);marker.setAttribute('cy',tipY);
  bands.forEach((band,i)=>{const f=.28+i*.15,ff=f+.065;const point=v=>[200+(125-200)*v,tipY+12+(270-tipY-12)*v];const [x1,y1]=point(f),[x2,y2]=point(ff),w=3+f*7;band.setAttribute('d',`M${x1-w} ${y1}L${x1+w} ${y1}L${x2+w} ${y2}L${x2-w} ${y2}Z`);});
  spear.setAttribute('d',`M200 ${tipY}L194 ${tipY+18}L200 ${tipY+14}L206 ${tipY+18}Z`);
  const left=next?Math.max(0,next.at-t):0;arrival.textContent=next?`${left.toFixed(1)}s`:'Clear!';bar.setAttribute('width',next?384*Math.max(0,1-left/3):384);
  const event=run.events.at(-1),age=event&&event.course===run.course?t-event.time:Infinity;
  const visible=age>=0&&age<1.6,hit=event&&event.kind!=='miss';
  result.setAttribute('visibility',visible?'visible':'hidden');
  burst.setAttribute('visibility',visible&&hit?'visible':'hidden');
  if(visible){
   resultPoints.textContent=hit?`+${event.points}`:'MISS';
   resultPoints.setAttribute('font-size',hit?33:25);
   result.querySelector('rect').setAttribute('fill',hit?'#183e2e':'#55534b');
   result.querySelector('rect').setAttribute('stroke',hit?'#e2bb55':'#c9c2aa');
   resultIcon.setAttribute('d',hit?'M43 105l12 12 23-28':'M49 96l24 24M73 96l-24 24');
   resultIcon.setAttribute('stroke',hit?'#fce49e':'#ded7c3');
   if(hit){
    const gate=courseGates(course)[event.gate],impactY=screenY(targetY(gate,event.kind,event.time));
    const u=reduced?0:Math.min(1,age/.65),r=22+u*48;
    burst.setAttribute('transform',`translate(${TIP_X} ${impactY})`);
    burst.setAttribute('opacity',Math.max(0,1-age/1.6));
    halo.setAttribute('r',r);halo.setAttribute('opacity',1-u);
    rays.forEach((ray,i)=>{const a=i*Math.PI/6;ray.setAttribute('x1',Math.cos(a)*(r-9));ray.setAttribute('y1',Math.sin(a)*(r-9));ray.setAttribute('x2',Math.cos(a)*(r+12));ray.setAttribute('y2',Math.sin(a)*(r+12));ray.setAttribute('opacity',1-u);});
    reward.textContent=`+${event.points}`;reward.setAttribute('y',reduced?-35:-35-age*20);
   }
  }
  return next;
 }};
}
