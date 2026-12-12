import {clamp} from './drive.mjs'

const words={cow:'MOOOVE!',duck:'QUAAACK!',squirrel:'NUTS!',armadillo:'CLONK!',opossum:'EEK!',deer:'OH DEER!',raccoon:'YIKES!'}
const kinds={child:'child',guard:'pedestrian',worker:'pedestrian',person:'pedestrian',dog:'dog',motorcycle:'cyclist',bike:'cyclist'}
export function contactKind(type){
 return kinds[type]|| (Object.hasOwn(words,type)?type:'')
}
export function closingSpeed(g,b){
 const v=b.v||0,angle=b.h-g.h+(b.turn||0)
 return Math.hypot(g.v-v*Math.cos(angle),v*Math.sin(angle))
}
export function impact(g,speed,side=0,species='',traffic=false){
 const l=g.life
 if(!l)return
 const force=clamp(Math.abs(speed)/23,.09,1)
 const serious=['pedestrian','dog','cyclist','child'].includes(species)
 l.impact={at:g.elapsed,force,side:clamp(side,-1,1),species,serious,traffic:traffic&&!species,speed:Math.abs(speed),braking:!!l.pedal,auto:!!l.autoBrake}
 // Replace damage records instead of mutating them: clip frames share their references.
 if(force>.43&&(traffic||serious)&&force>=(l.fracture?.force||0))l.fracture=l.impact
 if(force>.43&&traffic&&!species&&force>=(l.crush?.force||0))l.crush=l.impact
 l.soundAt=g.elapsed
 if(serious){
  l.sound='critical';l.shock=.4+.6*force;l.camera=0
  return
 }
 l.sound=species?'animal':'bump'
 if(species)l.species=species
 else l.shock=force
}
export function restoreBody(l){
 delete l.fracture;delete l.crush;delete l.impact
 l.damage=0;l.wear=0
}
export function changeBody(g,vehicle){
 if(vehicle===g.vehicle)return
 const l=g.life,bodies=l.bodies||{}
 const {wear,damage,fracture,crush}=l
 l.bodies={...bodies,[g.vehicle]:{wear,damage,fracture,crush}}
 restoreBody(l)
 Object.assign(l,bodies[vehicle])
 g.vehicle=vehicle
}
export function crushShape(g){
 const fx=g.life?.crush
 if(!fx)return null
 const age=g.elapsed-fx.at
 if(age<0)return null
 return {age,side:fx.side<0?-1:1,depth:fx.force*clamp(age*11,0,1)}
}
export function recoil(g){
 const fx=g.life?.impact
 if(!fx||fx.species&&!fx.serious||g.walk)return 0
 const t=g.elapsed-fx.at
 return t<0||t>.86?0:fx.force*Math.exp(-5*t)*(Math.sin(36*t)+.31*Math.sin(91*t))
}
function burst(c,count,r,inner){
 c.beginPath()
 for(let i=0;i<count*2;i++){
  const a=i*Math.PI/count,d=i%2?inner:r*(1+.09*Math.sin(i*17))
  c.lineTo(Math.cos(a)*d,Math.sin(a)*d)
 }
 c.closePath();c.fill();c.stroke()
}
function comic(c,fx,t,w,h){
 const side=fx.side<0?-1:1
 const scale=Math.min(w/1340,h/735)
 const pop=1-Math.exp(-11*t)*Math.cos(25*t)
 c.globalAlpha=clamp((1.22-t)*5,0,1)
 c.translate(w*(.5+side*(.15+.16*Math.min(1,t*1.6))),h*(.5-.23*Math.sin(t*2.15)))
 c.scale(scale*pop,scale*pop)
 c.rotate(side*(.14-.29*t))
 c.lineJoin='round';c.strokeStyle='#231933'
 for(let i=0;i<7;i++){
  const a=i*2.4+t*side,r=93+25*Math.sin(i+6*t)
  c.save();c.translate(Math.cos(a)*r*1.6,Math.sin(a)*r);c.rotate(a+t*5)
  c.fillStyle=i%2?'#ffd937':'#fff7c2';c.lineWidth=2.5;burst(c,5,13,6);c.restore()
 }
 c.save();c.scale(1.83,1)
 c.lineWidth=4;c.fillStyle='#ff7040';burst(c,15,73,44)
 c.fillStyle='#ffe354';c.lineWidth=2;burst(c,15,59,38)
 c.restore()
 c.font='italic 1000 41px Arial';c.textAlign='center';c.textBaseline='middle'
 const word=words[fx.species]||'BOING!'
 c.lineWidth=8;c.strokeText(word,0,4,211);c.fillStyle='#fffcdf';c.fillText(word,0,2,211)
}
// Stable radial fractures, with the same pattern when replayed or scrubbed.
export function windscreenImpact(c,g,w,h,reduce){
 const fx=g.life?.impact,glass=g.life?.fracture
 if(glass&&g.elapsed>=glass.at)drawStrike(c,glass,g.elapsed-glass.at,w,h,reduce,true)
 if(!fx||fx===glass||fx.at===glass?.at)return
 const t=g.elapsed-fx.at
 if(t<0||t>2.8||fx.serious)return
 if(fx.species){
  if(t<1.22){c.save();comic(c,fx,reduce?.48:t,w,h);c.restore()}
 }else drawStrike(c,fx,t,w,h,reduce,false)
}
function drawStrike(c,fx,t,w,h,reduce,persistent){
 c.save()
 const f=fx.force,side=fx.side<0?-1:1
 const shade=c.createRadialGradient(w/2,h/2,h*.19,w/2,h/2,w*.57)
 shade.addColorStop(0,'#260e0800');shade.addColorStop(1,'#250d09')
 c.globalAlpha=f*Math.exp(-3*t);c.fillStyle=shade;c.fillRect(0,0,w,h)
 c.translate(w*(.5+side*.213),h*.51)
 let seed=1+Math.floor(fx.at*997)
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 if(f>.43){
  c.globalAlpha=(persistent?.68+.32*Math.exp(-t):Math.min(1,(2.8-t)*1.6))*f
  c.lineWidth=1;c.strokeStyle='#e1f4ff';c.shadowColor='#10202e';c.shadowOffsetY=1
  c.beginPath()
  const spokes=[]
  for(let i=0;i<17;i++){
   let x=0,y=0,a=(i+random()*.7)*Math.PI*2/17
   const length=h*(.09+random()*.41)*f*(reduce?1:Math.min(1,.12+10*t))
   c.moveTo(0,0);const points=[]
   for(let j=0;j<10;j++){
    a+=(random()-.5)*.44
    x+=Math.cos(a)*length*.1;y+=Math.sin(a)*length*.1
    points.push([x,y]);c.lineTo(x,y)
    if(random()<.23){c.lineTo(x+Math.cos(a+.6)*length*.11,y+Math.sin(a+.6)*length*.11);c.moveTo(x,y)}
   }
   spokes.push(points)
  }
  for(let i=0;i<17;i++)for(let j=0;j<5;j++)if(random()>.22+j*.14){
   c.moveTo(...spokes[i][j]);c.lineTo(...spokes[(i+1)%17][j])
  }
  c.stroke();c.shadowOffsetY=0
  // A milky crushed center with splintered laminated glass around it.
  const core=h*f*.058*(reduce?1:Math.min(1,.15+t*14))
  const frost=c.createRadialGradient(0,0,0,0,0,core*1.9)
  frost.addColorStop(0,'#e3f3ff');frost.addColorStop(.29,'#cedde9aa');frost.addColorStop(1,'#b6e0ff00')
  c.fillStyle=frost;c.fillRect(-core*2,-core*2,4*core,4*core)
  for(let i=0;i<56;i++){
   const a=random()*6.28,r=core*random()**.65
   const x=Math.cos(a)*r,y=Math.sin(a)*r
   c.fillStyle=i%3?'#f5fbffba':'#172a3a91'
   c.beginPath();c.moveTo(x,y);c.lineTo(x+core*(random()-.5)*.42,y+core*.13)
   c.lineTo(x*1.6,y*1.6);c.fill()
  }
 }
 if(!reduce&&t<.73){
  c.globalAlpha=f*(1-t/.73)
  for(let i=0;i<70*f;i++){
   const a=random()*6.28,d=t*h*(.15+random()*1.43)
   c.save();c.translate(d*Math.cos(a),d*Math.sin(a)+h*t*t*1.36);c.rotate(a+11*t)
   c.fillStyle=['#f0faff','#183039','#99bcca','#ffcb78'][i%4]
   const r=2+random()*8;c.beginPath();c.moveTo(-r,0);c.lineTo(0,r*.56);c.lineTo(r*1.4,-1);c.fill();c.restore()
  }
 }
 c.restore()
}

// A short, peak-bounded mix of crumple transients, panel resonance and loose glass.
export function crunch(rate,force,serious=false){
 const hard=force>.43
 const samples=new Float32Array(Math.ceil(rate*(hard?2.85:1.12)))
 let seed=719,low=0
 for(let i=0;i<samples.length;i++){
  const t=i/rate
  const n=((seed=Math.imul(seed,16807)>>>0)/2147483648)-1
  low+=.18*(n-low)
  const thud=Math.sin(6.283*(41*t+2.5*(1-Math.exp(-24*t))))*Math.exp(-11*t)
  const bend=Math.sin(6.283*(350*t-185*t*t)+2*Math.sin(81*t))*Math.exp(-7*t)
  let fold=0
  for(const at of [0,.027,.081,.108,.197,.307])if(t>=at)fold+=Math.exp(-49*(t-at)-4*at)
  const ring=t<.16?0:Math.sin(19701*t+Math.sin(230*t))*Math.abs(Math.sin(t*39))**12*Math.exp(-3*(t-.16))
  // Secondary suspension kick and a falling panel pitch under the initial burst.
  const age=Math.max(0,t-.114)
  const slam=Math.sin(6.283*(49*age+2*(1-Math.exp(-43*age))))*Math.exp(-12*age)
  const scrape=Math.sin(6.283*(73*t+19*(1-Math.exp(-6*t)))+low*3)*Math.exp(-4*t)
  const shell=serious?.36:1
  samples[i]=(.15+.85*force)*(.76*thud+shell*(.32*bend+fold*(low*2+n*.56)+force*.16*ring+force*.43*scrape)+force*.86*slam)
 }
 if(hard){
  // A dense initial break followed by individual fragments bouncing on the dash.
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<Math.floor(force*(serious?53:138));j++){
   let at=.035+rand()**3*1.96,delay=.055+rand()*.16
   const freq=1350+rand()*4720,decay=21+rand()*68
   let level=(.06+rand()*.18)*force/(1+at*2)
   for(let bounce=0;bounce<3;bounce++){
    const start=Math.floor(at*rate)
    for(let i=start;i<Math.min(samples.length,start+rate*5/decay);i++){
     const u=(i-start)/rate,phase=u*6.283*freq
     samples[i]+=level*Math.exp(-u*decay)*(Math.sin(phase)+.35*Math.sin(phase*1.43))
    }
    at+=delay;delay*=.61;level*=.54
   }
  }
 }
 for(let i=0;i<samples.length;i++)samples[i]=(serious?.32:.57)*Math.tanh(samples[i])
 return samples
}
export function cabinGain(g){
 const fx=g.life?.impact
 if(!fx||fx.species&&!fx.serious)return 1
 const t=g.elapsed-fx.at
 if(t<0)return 1
 const hold=fx.serious?3.5:.15+fx.force*.62
 const recovery=clamp((t-hold)/(fx.serious?.7:1.35),0,1)
 return 1-(fx.serious?.975:.91*fx.force)*(1-recovery*recovery*(3-2*recovery))
}
