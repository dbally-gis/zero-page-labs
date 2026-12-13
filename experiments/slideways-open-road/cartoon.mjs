import {clamp} from './drive.mjs'

// Coat, ears, first exclamation, comeback, voice, playback rate.
export const cast={
 squirrel:['#e68132','#91432a','NUTS!','MY ACORN!','critter-yell-v2',1.06],
 duck:['#ffe347','#ff9826','QUAAACK!','FOWL PLAY!','duck-yell-v1',1],
 deer:['#c9824b','#8c4938','OH DEER!','NO AUTOGRAPHS!','cartoon-yell-v2',1.19],
 dog:['#eda04b','#733d2b','WOOF?!','AGAIN! AGAIN!','driver-whoops-v1',1.46],
 raccoon:['#9395aa','#37304c','YOINK!','TRASH TAX!','raccoon-yell-v1',1],
 opossum:['#ded9e4','#59536d','EEEEK!','STILL ACTING!','opossum-yell-v1',1.07],
 armadillo:['#b8a0bc','#694d75','CLONK!','I MEANT THAT!','armadillo-yell-v1',.98],
 cat:['#ffa153','#ed6c28','MREEOW!','NAILED IT!','cartoon-yell-v2',1.62],
 cow:['#fff5df','#42324c','MOOO!','UDDER CHAOS!','cartoon-yell-v2',.84]
}
export const gagTime=2.65
const ink='#251635',paper='#fff9df',tau=2*Math.PI
function oval(c,x,y,w,h,color,stroke=4,angle=0){
 c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fillStyle=color;c.fill()
 if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.stroke()}
}
function star(c,x,y,n,r,ratio,color,angle=0){
 c.beginPath()
 for(let i=0;i<n*2;i++){
  const a=angle+i*Math.PI/n,d=r*(i%2?ratio:1+.08*Math.cos(i*4))
  c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))
 }
 c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=Math.max(2,r*.037);c.stroke()
}
function face(c,k,t){
 const [coat,ear]=cast[k],duck=k==='duck',cow=k==='cow',dog=k==='dog',dillo=k==='armadillo'
 const wobble=Math.sin(t*18)
 c.lineCap='round'
 if(k==='squirrel'){
  oval(c,-72,-41,37,71,ear,5,-.65)
  oval(c,-84,-60,23,48,coat,0,-.65)
 }
 if(!duck)for(const side of [-1,1]){
  if(k==='deer'||cow){
   c.beginPath();c.moveTo(side*34,-40);c.quadraticCurveTo(side*61,-72,side*49,-94)
   if(!cow){c.moveTo(side*52,-71);c.lineTo(side*80,-88);c.moveTo(side*66,-79);c.lineTo(side*66,-97)}
   c.strokeStyle=ink;c.lineWidth=15;c.stroke();c.strokeStyle='#ffe2a1';c.lineWidth=8;c.stroke()
  }
  if(k==='cat'){
   c.beginPath();c.moveTo(side*23,-49);c.lineTo(side*65,-91);c.lineTo(side*66,-16)
   c.closePath();c.fillStyle=ear;c.fill();c.lineWidth=5;c.strokeStyle=ink;c.stroke();continue
  }
  const floppy=dog||cow
  oval(c,side*57,floppy?-23:-51,floppy?21:18,dog?51:26,ear,5,side*(floppy?-.87+.28*wobble:.62))
  if(!dog)oval(c,side*57,floppy?-23:-51,10,16,'#ff94a7',0,side*(floppy?-.87:.62))
 }
 oval(c,0,0,70,60,coat,5)
 if(k==='cat')for(const s of [-1,1])for(let j=-1;j<=1;j++){
  c.beginPath();c.moveTo(s*36,14+j*5);c.lineTo(s*90,15+j*18);c.strokeStyle=ink;c.lineWidth=3;c.stroke()
 }
 if(duck)for(const s of [-1,1])oval(c,s*6,-59,8,18,coat,3,s*.6)
 if(dillo){
  for(let i=0;i<3;i++){
   c.beginPath();c.arc(0,4,68-i*8,3.68,5.75);c.strokeStyle=ear;c.lineWidth=6;c.stroke()
  }
 }
 if(cow)oval(c,-30,-20,30,34,ear,0)
 if(k==='raccoon')for(const s of [-1,1])oval(c,s*32,-6,38,25,ear,0,-s*.32)
 // Elastic eyeballs, a cross-eyed take, then a blink.
 for(const s of [-1,1]){
  c.save();c.translate(s*26,-17+3*s*wobble)
  const blink=1-.94*Math.exp(-((t-1.19)**2)*900)
  c.scale(1,blink*(1+.34*Math.sin(29*t)*Math.exp(-3*t)))
  oval(c,0,0,25,32,'#ffffff')
  const x=-s*8+6*Math.sin(13*t),y=4+7*Math.cos(15*t+s)
  oval(c,x,y,10,15,ink,0);oval(c,x+3,y-5,3.8,4.4,'white',0)
  c.restore()
 }
 const jaw=clamp(1.8-t*1.4,.12,1)
 oval(c,0,34,28,11+21*jaw,ink,2)
 if(duck){
  oval(c,2,43+13*jaw,34,10,ear,4)
  oval(c,0,19,47,13,ear,4,-.07)
  for(const s of [-1,1])oval(c,s*9,14,3,2,ink,0)
 }else{
  oval(c,dog?7*wobble:0,49+8*jaw,15,dog?27:8,'#ff5478',3,dog?wobble*.27:0)
  if(k==='squirrel')for(const s of [-1,1]){
   c.fillStyle='white';c.fillRect(s*8-7,25,14,20);c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(s*8-7,25,14,20)
  }
  if(cow){
   oval(c,0,20,42,21,'#ff97af')
   for(const s of [-1,1])oval(c,s*17,19,6,8,ink,0)
  }else{
   for(const s of [-1,1])oval(c,s*14,17,20,13,paper,2)
   oval(c,0,9,dillo?17:13,10,k==='opossum'?'#ff8caa':ink,3)
   oval(c,-4,5,4,2,'#ffffffaa',0)
  }
 }
}
export function cartoon(c,fx,t,w,h,reduced){
 const k=fx.species,side=fx.side<0?-1:1
 if(!Object.hasOwn(cast,k)||t<0||t>=gagTime)return
 const size=Math.min(w/1340,h/735),out=clamp((t-1.83)/.76,0,1)
 c.save();c.globalAlpha=clamp((gagTime-t)*5,0,1)
 if(reduced)t=.78
 const rise=clamp(t/.32,0,1),jump=reduced?0:out
 const x=w*.5+side*size*(180+145*rise+195*jump)
 const y=h*.51+size*(100*(1-rise)-98*Math.sin(rise*Math.PI)-28*Math.abs(Math.sin(t*5))-480*jump*jump)
 c.translate(x,y);c.scale(size,size);c.lineJoin='round'
 if(!reduced)for(let i=0;i<36;i++){
  const a=i*2.4,r=(65+i%7*32)*Math.min(1,t*4)
  c.save();c.translate(r*Math.cos(a),r*Math.sin(a)+68*t*t-108*t);c.rotate(a+t*(i%6+2))
  c.fillStyle=['#ff4e84','#4bf7ed','#ffe852','#b27aff'][i%4];c.fillRect(-4,-9,8,18);c.restore()
 }
 // Rubber hose streamers and orbiting props clear the sightline with the face.
 if(!reduced)for(let j=0;j<6;j++){
  const a=j*tau/6+side*t*2.4
  c.save();c.rotate(a)
  c.beginPath()
  for(let i=0;i<=24;i++)c.lineTo(82+i*5*rise,Math.sin(i*.76+t*18)*i*.64)
  c.strokeStyle=['#ffbc18','#37dac9','#ff5486'][j%3];c.lineWidth=6;c.stroke()
  c.translate(222*rise,0);c.rotate(-a+t*5)
  if(k==='squirrel'){
   oval(c,0,0,12,17,'#efa84b',3)
   oval(c,0,-9,15,8,'#923b29',3)
  }else if(k==='dog'){
   c.fillStyle=paper;c.fillRect(-13,-4,26,8)
   for(const s of [-1,1])for(const y of [-4,4])oval(c,13*s,y,6,6,paper,1)
  }else if(k==='duck'){
   oval(c,0,0,8,19,paper,2,.5)
  }else star(c,0,0,5,18,.46,paper)
  c.restore()
 }
 c.save()
 const pop=1-Math.exp(-10*t)*Math.cos(28*t)
 c.scale(pop,pop);c.rotate(side*(.11*Math.sin(t*8)+jump*tau*2))
 star(c,15,-6,17,126,.67,'#fa4380',t*.38)
 star(c,15,-6,17,104,.69,'#ffdf46',t*.38)
 for(let i=0;i<5;i++){
  const a=i*tau/5+t*3.5
  star(c,Math.cos(a)*134,Math.sin(a)*113,5,14,.5,i%2?'#48fdf6':paper,a)
 }
 const squash=.29*Math.cos(24*t)*Math.exp(-2*t)+.065*Math.sin(t*13)
 c.scale(1+squash,1-squash);face(c,k,t);c.restore()
 c.save();c.translate(-side*39,110);c.rotate(-side*.104)
 const line=cast[k][t<1.12?2:3]
 c.font='italic 1000 46px Arial';c.textAlign='center';c.textBaseline='middle'
 c.lineWidth=13;c.strokeStyle=ink;c.strokeText(line,0,4,278)
 c.fillStyle=t<1.12?'#fff5ac':'#66fff1';c.fillText(line,0,0,278);c.restore();c.restore()
}
