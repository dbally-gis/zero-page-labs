import {angle,clamp} from './drive.mjs'
import {relative} from './network.mjs'
const fields=['x','z','s','d','u','v','steer','rpm','elapsed']
const pose=a=>({x:a.x,z:a.z,h:a.h,u:a.u,serial:a.serial,edge:a.edge})
function tween(a,b,f,keys){
 if(!a||a.edge!==b.edge||Math.hypot(a.x-b.x,a.z-b.z)>5||Math.abs(angle(b.h-a.h))>1)return b
 const out={...b,h:a.h+angle(b.h-a.h)*f}
 for(const key of keys)if(Number.isFinite(a[key]+b[key]))out[key]=a[key]+(b[key]-a[key])*f
 return out
}
// Keep physics authoritative. Cars advance on a separate, lower-frequency clock.
export function suspension(){
 let source,prior,oldCars,at=-1
 function reset(){source=prior=oldCars=null;at=-1}
 function before(g){
  if(source!==g||g.elapsed<at){reset();source=g}
  prior={...pose(g),bumps:g.bumps,springs:[...g.life.springs]}
  for(const k of fields)prior[k]=g[k]
  if(g.trafficTime+1/90>=.05){
   oldCars=g.cars.map(pose);at=g.elapsed
  }
 }
 function frame(g,acc){
  if(g!==source||!prior||g.walk||g.inside||g.leg===2||g.elapsed-prior.elapsed>.03||
   g.elapsed<prior.elapsed||g.bumps!==prior.bumps||g.life.impact&&g.elapsed-g.life.impact.at<1.6)return g
  const f=clamp(acc*90,0,1),v=tween(prior,g,f,fields)
  if(v===g)return g
  v.life={...g.life,springs:g.life.springs.map((x,i)=>prior.springs[i]+(x-prior.springs[i])*f)}
  if(oldCars&&g.elapsed-at<.08){
   const phase=clamp((v.elapsed-at)*18,0,1)
   v.cars=g.cars.map((b,i)=>{
    const a=oldCars[i]
    if(!a||a.serial!==b.serial)return b
    // Release smoothing near contact so the displayed gap stays honest.
    const p=relative(g,b),near=clamp((Math.hypot(p.ahead,p.side)-6)/8,0,1)
    return tween(a,b,1-(1-phase)*near,['x','z','u'])
   })
  }
  return v
 }
 return {before,frame,reset}
}

export function pedals(){
 let steer=0,gas=0,brake=0
 function reset(){steer=gas=brake=0}
 function step(keys,pad,v,dt){
  const rate=Math.min(1,Math.abs(v)/24)
  if(keys.turn*steer<0)steer=0
  steer=keys.turn?keys.turn*Math.min(1,Math.abs(steer)+dt*(8-4*rate)):0
  gas=keys.gas&&!keys.brake?Math.min(1,gas+dt*5):0
  brake=keys.brake?Math.min(1,brake+dt*14):0
  return {turn:steer||pad.turn||0,gas:gas||pad.gas||0,brake:brake||pad.brake||0}
 }
 return {reset,step}
}
export function wheelInput(axes,order='12',polarity=1,sensitivity=1){
 const read=i=>clamp((.96-polarity*axes[i])/1.92,0,1)
 if(![axes[0],axes[1],axes[2]].every(Number.isFinite))return {}
 const raw=axes[0],turn=Math.sign(raw)*clamp((Math.abs(raw)-.025)/.975*sensitivity,0,1)
 return {turn,gas:read(+order[0]),brake:read(+order[1])}
}
export const cabins={
 sedan:['TOURING','#88e1d4',0x25272a,0xadb5b8,0,1],
 coupe:['SPORT','#ff996a',0x281921,0xad6542,-10,.85],
 wagon:['ESTATE','#bee0a2',0x26332e,0xbc9a79,7,1.1],
 suv:['TRAIL','#8bd0ff',0x273440,0x9eafbe,15,1.12],
 truck:['UTILITY','#ffcd77',0x493526,0xc29b6c,19,1.2],
 van:['CARGO','#d2deeb',0x363a3b,0x75787c,25,1.25]
}
export function handPose(steer,side){
 const turn=clamp(steer*5.2,-1.8,1.8)
 const release=clamp((side*turn-.37)/1.12,0,1)
 const grip=release*release*(3-2*release)
 const a=.285+grip*1.32
 return {x:side*277*Math.cos(a),y:277*Math.sin(a),z:Math.sin(grip*Math.PI)*34,roll:-side*a}
}
