import {edges,point} from './network.mjs'
import {clamp} from './drive.mjs'
function clear(g,a,lane){
 return ![g,...g.cars,...(g.actors||[])].some(b=>{
  if(b===a||(b.edge??g.edge)!==a.edge||Math.abs((b.d??b.lateral??2.15)-lane)>2.1)return false
  const dx=b.u-a.u,closing=Math.sign(dx)*(a.v-b.v)
  return Math.abs(dx)<8+Math.max(0,closing)*1.8
 })
}
export function planLane(g,a,passing,dt){
 const d=a.lateral||2.15
 const goal=passing&&a.passUntil>a.u?1:-1
 if(!passing){a.proposal=0;a.decision=0;a.scanning=0;return false}
 const change=goal>0?d<6.16:d>2.16
 if(!change){a.proposal=0;a.decision=0;a.scanning=0;return goal>0}
 const safe=clear(g,a,goal>0?6.17:2.15)
 const origin=goal>0?d<4.16:d>4.16
 if(!safe&&origin&&a.decision===goal){
  a.abortUntil=g.elapsed+2;a.decision=0;a.scanning=0
  if(goal>0)a.passUntil=0
 }
 if(a.abortUntil>g.elapsed)return d>4.16
 a.scanning=safe?(a.scanning||0)+dt:0
 if(a.decision!==goal&&a.scanning>.52)a.decision=goal
 a.proposal=goal
 return a.decision===goal?goal>0:d>4.16
}
export function intentions(g,a,e,next,gap,speed,dt){
 const t=g.elapsed
 if(a.proposal){a.indicator=a.proposal;a.proposal=0}
 const express=e.road.zone==='express'
 const slow=g.cars.some(b=>b!==a&&b.edge===a.edge&&b.u>a.u&&b.u-a.u<19&&b.v<4)
 const filtering=express&&a.motorcycle&&a.v<7&&slow&&gap>200&&a.u>185
 a.filtering=!!filtering
 a.split=(a.split||0)+clamp((filtering?4.16-(a.lateral||2.15):0)-(a.split||0),-dt,dt)
 if(a.split){a.bias=a.split;speed=Math.min(speed,5)}
 const exitBlocked=gap<32&&g.cars.some(b=>b.edge===next.id&&b.u<13&&b.v<1)
 a.blocking=exitBlocked&&a.style==='aggressive'&&gap<9
 if(exitBlocked&&gap>9&&a.style!=='aggressive')speed=Math.min(speed,Math.max(0,gap-11)*.65)
 if(a.blocking)speed=0
 if(a.style==='tourist'&&gap<29&&gap>12){
  a.indicator=a.serial%2?1:-1
  speed=Math.min(speed,3.2)
 }
 if(a.style==='patient'&&a.v<1&&gap<14&&gap>9&&edges[g.edge]?.to===e.to&&a.edge!==g.edge&&edges[g.edge].len-g.u<20&&a.offer!==a.round){
  a.offer=a.round;a.waveUntil=t+2.35
 }
 a.invite=a.waveUntil>t
 if(a.invite){a.flash=Math.sin(t*10)>0;speed=0}
 // Keep passenger movement tied to the stopped vehicle, including early queues.
 if(!express&&!a.service&&!a.motorcycle&&a.serial%9===3&&a.u>75&&gap>72&&a.round!==a.unloaded){
  a.drop??={edge:a.edge,time:0}
 }
 const stop=a.drop
 if(stop){
  if(stop.edge!==a.edge||gap<28||stop.time>=6){a.unloaded=a.round;delete a.drop}
  else{
   speed=0;a.indicator=1
   if(a.v<.35)stop.time+=dt
   if(stop.time>.95){
    const s=stop.time-.95,p=point(e,a.u+s*.64,4.95+Math.min(2,s))
    g.community.push({...p,h:p.h+Math.max(0,1.1-s),type:'person',bag:true,width:.28,length:.31,phase:7*s,glance:-Math.max(0,1-s)})
   }
  }
 }
 a.pullIn=(a.pullIn||0)+clamp((a.drop?1.65:0)-(a.pullIn||0),-dt,dt)
 if(a.pullIn)a.bias=a.pullIn
 const rescue=g.cars.find(b=>b.service==='rescue'&&b.edge===a.edge&&b.u<a.u&&a.u-b.u<88)
 if(rescue&&!a.service&&gap>32&&!a.drop){
  a.indicator=1
  speed=Math.min(speed,Math.max(2,(a.u-rescue.u-46)*.27))
 }
 return speed
}
