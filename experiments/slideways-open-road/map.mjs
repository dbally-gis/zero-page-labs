import {uk,lettering} from './driving-side.mjs'
import {roads,edges,point,places,plan,trace} from './network.mjs'
export const coords=p=>[218+p.x*.121,400+p.z*.163]
export function atlas(canvas,g){
 const c=canvas.getContext('2d')
 c.setTransform(2,0,0,2,0,0)
 c.fillStyle='#142c2c';c.fillRect(0,0,580,600)
 function stroke(points,color,width){
  c.beginPath()
  points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p))
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function label(s,x,y,color,size=13){
  c.font='bold '+size+'px system-ui';c.fillStyle=color;c.textAlign='center';lettering(c,s,x,y)
 }
 for(let i=0;i<600;i+=25){
  stroke([[i,0],[i,600]],'#1c3635',1);stroke([[0,i],[580,i]],'#1c3635',1)
 }
 c.fillStyle='#225b67';c.beginPath();c.ellipse(88,403,33,12,-.36,0,Math.PI*2);c.fill()
 for(let i=0;i<130;i++){
  const x=(i*137%401)+80,y=(i*79%94)+96
  c.fillStyle='#224640';c.beginPath();c.moveTo(x,y-9);c.lineTo(x+6,y+5);c.lineTo(x-6,y+5);c.fill()
 }
 const {dest}=plan(g)
 for(const r of roads){
  const e=edges[r.a+r.b],line=[]
  for(let u=0;u<e.len;u+=14)line.push(coords(point(e,u)))
  line.push(coords(point(e,e.len)))
  stroke(line,'#0a2223',12);stroke(line,r.dirt?'#a88a5b':'#62807a',7)
 }
 stroke(trace(g).map(coords),'#ffc452',5)
 label('P I N E   R I D G E',293,247,'#91ada1')
 label('CEDAR CREEK',386,48,'#84b5ba',11)
 label('M A I N   S T',317,398,'#a2bcb1',10)
 label('CEDAR LOOP',290,568,'#91ada1',11)
 label('N ↑',546,32,'#e0ece0',14)
 for(const p of Object.values(places)){
  const [x,y]=coords(p),active=dest===p
  c.beginPath();c.arc(x,y,active?10:6,0,Math.PI*2)
  c.fillStyle=active?'#ffc452':g.found.includes(p.id)?'#89e4c6':'#efecdc';c.fill()
  label(p.label,x,y+(['fuel','school','dock','cafe','stars'].includes(p.id)?24:-14),active?'#ffcf69':'#fff6e0',11)
 }
 const [x,y]=coords(g.walk||g)
 c.save();c.translate(x,y);c.rotate((g.walk||g).h);c.fillStyle='#fdfcf3';c.strokeStyle='#0d2221';c.lineWidth=3
 c.beginPath();c.moveTo(0,-15);c.lineTo(10,12);c.lineTo(0,7);c.lineTo(-10,12);c.closePath();c.stroke();c.fill();c.restore()
}
export function mapHit(canvas,event){
 const rect=canvas.getBoundingClientRect()
 const x=(uk?rect.right-event.clientX:event.clientX-rect.left)*580/rect.width,y=(event.clientY-rect.top)*600/rect.height
 return Object.values(places).sort((p,q)=>{const d=a=>Math.hypot(coords(a)[0]-x,coords(a)[1]-y);return d(p)-d(q)}).find(p=>{
  const [a,b]=coords(p);return Math.abs(a-x)<37&&Math.abs(y-b)<26
 })
}
