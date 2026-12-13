import {create,put} from './town.mjs'
import {enable} from './living.mjs'
import {edges,point} from './network.mjs'

export const duration=90
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const ramp=t=>clamp(t,0,1)
const ease=t=>ramp(t)**2*(3-2*ramp(t))
export function site(x,d=0){
 return x<340?point(edges.WP,x,d):point(edges.PM,x-340,d)
}
export function trip(){
 const g=create('free',.481)
 put(g,edges.WP,25);enable(g)
 g.life.season=1;g.life.encounters=[];g.folks=[];g.cars=[]
 g.assist=0
 return g
}
// Integral of an 8 m/s cruise with a three-second stop approach and release.
export function reference(t){
 const down=ramp((t-56)/3),up=ramp((t-63)/3)
 return {x:25+8*t-12*down**2-8*Math.max(0,t-59)+12*up**2+8*Math.max(0,t-66),
  v:8*(1-down+up),d:2.15,yaw:0,steer:0,braking:t>=56&&t<63}
}
export function castAt(t){
 const actors=[]
 function add(id,type,x,d,attrs={}){
  const p=site(x,d)
  actors.push({...p,h:p.h+(attrs.turn||0),id,type,d,along:x,phase:t*8,...attrs})
 }
 const dip=ease((t-18)/1.3)-ease((t-22.4)/.7)
 add('phone','car',497-12*t,-2.15+1.71*(ease((t-19)/2.7)-ease((t-22)/1.55)),
  {turn:Math.PI,v:12,dip,paint:0x336278})
 add('walker','person',88-1.12*t,6.3,{turn:Math.PI})
 add('terrier','dog',86.95-1.12*t,5.66,{turn:Math.PI,leash:.9})
 add('van','car',494.5,4.44,{tall:true,parked:true,paint:0xe5dbc8})
 add('coat','person',499,6.15-12.25*ramp((t-57.1)/7),{turn:-Math.PI/2,phase:clamp(t-57.1,0,7)*10})
 add('jogger','person',326+t*2.25,-6.4,{phase:t*10})
 add('return','car',1410-10*t,-2.15,{turn:Math.PI,v:10,paint:0x993a20})
 add('evening','person',729-1.3*t,6.3,{turn:Math.PI})
 return actors
}
export function manualStep(state,t,keys,dt){
 const steer=state.steer+(keys.turn-state.steer)*(1-Math.exp(-dt*8))
 const v=clamp(state.v+(keys.brake?-4.6:keys.gas?2.6:1.35)*dt,0,8)
 const yaw=state.yaw+(steer*.24-state.yaw)*(1-Math.exp(-dt*4))
 const next={x:state.x+v*Math.cos(yaw)*dt,d:state.d+v*Math.sin(yaw)*dt,v,yaw,steer,braking:keys.brake}
 if(Math.abs(next.d)>3.82)next.contact='Road edge'
 for(const a of castAt(t)){
  const car=a.type==='car'
  if(Math.abs(next.x-a.along)<(car?4.4:2.48)&&Math.abs(next.d-a.d)<(car?1.92:1.23)){
   next.contact=car?'Vehicle':a.type==='dog'?'Dog':'Pedestrian'
  }
 }
 return next
}
export function place(g,t,s){
 const p=site(s.x,s.d)
 Object.assign(g,p,{edge:s.x<340?'WP':'PM',u:s.x<340?s.x:s.x-340,h:p.h+s.yaw,
  d:s.d,v:s.v,s:s.x,trip:s.x-25,elapsed:t,rpm:830+155*s.v,gear:s.v>5?2:1,steer:s.steer*.27,
  actors:castAt(t).filter(a=>Math.abs(s.x-a.along)<158)})
 g.life.pedal=s.braking
 return g
}
