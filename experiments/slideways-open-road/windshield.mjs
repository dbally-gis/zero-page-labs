import {clamp} from './drive.mjs'
const tau=2*Math.PI
export function sweep(t){return .02+.735*(1-Math.cos(t*tau/1.2))}
export function swept(x,y,w,edge,k,from,to){
 for(const base of [.42,.82]){
  const dx=w*base-x,dy=edge-8*k-y,r=Math.hypot(dx,dy)
  const a=Math.atan2(dy,dx)
  if(r<w*.34&&r>w*.084&&a>=Math.min(from,to)-.02&&a<=Math.max(from,to)+.02)return true
 }
 return false
}
export function windshield(c){
 let drops=[],last=0,previous=.02,wet=false
 function bead(w,edge){
  return {x:Math.random()*w,y:Math.random()*edge,r:.6+Math.random()*2.15}
 }
 const dust=Array.from({length:140},()=>[Math.random(),Math.random(),Math.random()*2])
 return (g,sky,w,h,k,look,wipers)=>{
  const t=g.elapsed,edge=h-k*184,dt=clamp(t-last,0,.1),blade=wipers?sweep(t):.02
  if(sky.rain&&(!wet||t<last))drops=Array.from({length:410},()=>bead(w,edge))
  last=t;wet=sky.rain
  c.save();c.translate(-look*w*.61,0)
  const tint=c.createLinearGradient(0,0,0,edge)
  tint.addColorStop(0,'#0d324955');tint.addColorStop(.24,'#16202c00');tint.addColorStop(.89,'#f7edc400');tint.addColorStop(1,'#e7efd822')
  c.fillStyle=tint;c.fillRect(0,0,w,edge)
  if((sky.rain||g.life.season===2)&&!g.life.window){
   const mist=c.createRadialGradient(w*.5,edge*.49,w*.22,w*.5,edge*.49,w*.58)
   mist.addColorStop(0,'#e4eeff00');mist.addColorStop(1,'#cedfec77');c.fillStyle=mist;c.fillRect(0,0,w,edge)
  }
  c.fillStyle='#65462766'
  for(const [u,v,r] of dust.slice(0,Math.floor(g.life.dirt||0)))c.fillRect(u*w,v*edge,r*2,r)
  if(t-g.life.washed<1.4)for(let i=0;i<100;i++)drops.push(bead(w,edge))
  const heading=g.h
  const diff=Math.atan2(Math.sin((Math.cos(sky.solar)>0?.406:-2.736)-heading),Math.cos((Math.cos(sky.solar)>0?.406:-2.736)-heading))
  if(Math.abs(diff)<1&&sky.sun&&sky.elevation<.55){
   const x=w*(.5+diff*.52),y=h*(.45-.94*Math.max(.08,.12+sky.elevation))
   const glow=c.createRadialGradient(x,y,0,x,y,w*.45)
   glow.addColorStop(0,'#fffbeeb0');glow.addColorStop(.25,'#ffc4663c');glow.addColorStop(1,'#ffd38900')
   c.globalAlpha=sky.sun*clamp((.55-sky.elevation)*2.6,0,1)
   c.fillStyle=glow;c.fillRect(0,0,w,edge);c.globalAlpha=1
   c.fillStyle='#fff7d138'
   for(let i=0;i<Math.min(dust.length,g.life.dirt||0);i++){
    const [u,v,r]=dust[i]
    c.beginPath();c.arc(u*w,v*edge,1+4*r,0,tau);c.fill()
   }
  }
  if(g.life.spray>0){
   const veil=c.createLinearGradient(0,0,0,edge)
   veil.addColorStop(0,'#cbddeb00');veil.addColorStop(.62,'#ced9e8ef');veil.addColorStop(1,'#c0d4e477')
   c.globalAlpha=g.life.spray;c.fillStyle=veil;c.fillRect(0,0,w,edge);c.globalAlpha=1
   for(let i=0;i<Math.floor(dt*850*g.life.spray)&&drops.length<1450;i++)drops.push(bead(w,edge))
  }
  if(sky.rain||g.life.spray||t-g.life.washed<2.4){
   const cells=new Map()
   for(let i=0;i<Math.round(dt*(sky.storm?540:255))&&drops.length<1450;i++)drops.push(bead(w,edge))
   drops=drops.filter(d=>{
    d.y+=dt*Math.max(0,d.r-1.85)**2*17
    if(d.y>=edge||wipers&&swept(d.x,d.y,w,edge,k,previous,blade))return false
    const id=Math.floor(d.y/6)*10000+Math.floor(d.x/6),other=cells.get(id)
    if(other){other.r=Math.min(5.2,Math.hypot(d.r,other.r));return false}
    cells.set(id,d)
    if(d.r>2.3){
     // Clear center, dark refracted rim and a short wet trail on running drops.
     c.fillStyle='#c3edff20';c.fillRect(d.x-d.r*.4,d.y-d.r*3.3,d.r*.8,d.r*3)
     c.strokeStyle='#13242c87';c.lineWidth=.75
     c.beginPath();c.ellipse(d.x,d.y,d.r,d.r*1.37,0,0,tau);c.stroke()
     c.strokeStyle=sky.night?'#ffe3ad9c':'#e0f5ffaf'
     c.beginPath();c.arc(d.x,d.y+d.r*.29,d.r*.84,.46,2.16);c.stroke()
    }
    c.fillStyle=d.r>2.3?'#26425333':'#11263365';c.beginPath();c.ellipse(d.x,d.y,d.r,d.r*1.35,0,0,tau);c.fill()
    c.fillStyle='#f0faffba';c.fillRect(d.x-d.r*.58,d.y-d.r*.85,d.r,.82)
    return true
   })
  }
  previous=blade;c.restore()
 }
}
