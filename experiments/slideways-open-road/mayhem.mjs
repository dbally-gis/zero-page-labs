// The breakers' yard is a separate arcade simulation. No town actors or saved trip.
import {clamp} from './drive.mjs'
export const arenaLimit=62
export function scrapyard(){
 const targets=[]
 for(let n=0;n<5;n++){
  const x=(n-2)*22
  for(let j=0;j<5;j++){
   const z=44-j*22,kind=(n+j)%3===0?'wreck':(j%2?'barrel':'crate')
   if(n===2&&j===0)continue
   for(let k=0;k<(kind==='wreck'?1:3);k++){
    const xx=x+(kind==='wreck'?0:(k-1)*2)
    targets.push({x:xx,z:z+(k===1?1:0),kind,h:(n+j)*.41,r:kind==='wreck'?1.9:.86,points:kind==='wreck'?500:kind==='barrel'?150:100})
   }
  }
 }
 // Driverless salvage cars on crossing circuits in the gaps between rows.
 for(let i=0;i<4;i++){
  const axis=i%2?'z':'x',lane=i<2?-33:11
  targets.push({kind:'wreck',axis,lane,x:axis==='x'?0:lane,z:axis==='z'?0:lane,phase:i*1.5,freq:.23+i*.025,h:0,r:1.9,points:850})
 }
 return {arcade:true,targets,x:0,z:53,h:0,v:0,steer:0,s:0,elapsed:0,score:0,chain:0,best:0,hits:0,
  until:0,boost:1,vehicle:'coupe',life:{paint:1},acceleration:0,events:[],remaining:90}
}
export function smashStep(g,input,dt){
 if(g.remaining<=0)return
 if(!g.elapsed&&!input.gas&&!input.brake&&!input.boost)return
 g.remaining=g.remaining<=dt+1e-8?0:g.remaining-dt;g.elapsed+=dt
 const old=g.v
 g.boosting=input.boost&&g.boost>.01&&g.v>=0&&!input.brake
 g.boost=clamp(g.boost+(g.boosting?-.44:input.boost?0:.084)*dt,0,1)
 g.v+=dt*((input.brake?(g.v>0?-26:-9):g.boosting?34:input.gas?15:0)-g.v*(.18+.009*Math.abs(g.v)))
 g.v=clamp(g.v,-12,g.boosting?48:37)
 g.acceleration=(g.v-old)/dt
 g.steer+=(input.turn*.55-g.steer)*(1-Math.exp(-10*dt))
 g.h+=g.steer*clamp(g.v*.44,-3.4,3.4)*dt
 const dx=Math.sin(g.h),dz=-Math.cos(g.h)
 g.s+=g.v*dt;g.x+=dx*g.v*dt;g.z+=dz*g.v*dt
 if(Math.abs(g.x)>arenaLimit||Math.abs(g.z)>arenaLimit){
  const side=Math.abs(g.x)>arenaLimit
  g.x=clamp(g.x,-arenaLimit,arenaLimit);g.z=clamp(g.z,-arenaLimit,arenaLimit)
  g.h=side?-g.h:Math.PI-g.h
  g.v*=.54
  g.events.push({kind:'wall',x:g.x,z:g.z,time:g.elapsed,force:Math.abs(old)})
 }
 if(g.elapsed>g.until)g.chain=0
 for(const o of g.targets){
  if(o.hit)continue
  if(o.axis){
   const a=o.phase+o.freq*g.elapsed
   o[o.axis]=Math.sin(a)*49
   o.h=(o.axis==='x'?Math.PI/2:Math.PI)+(Math.cos(a)<0?Math.PI:0)
  }
  const x=o.x-g.x,z=o.z-g.z
  if(Math.abs(x*dx+z*dz)>2.12+o.r||Math.abs(x*dz-z*dx)>1+o.r)continue
  const speed=Math.abs(g.v)
  if(speed<3)continue
  o.hit=g.elapsed;o.vx=dx*g.v*.65;o.vz=dz*g.v*.65
  g.chain=Math.min(g.chain+1,8);g.best=Math.max(g.best,g.chain);g.until=g.elapsed+3.25
  const points=o.points*g.chain
  g.score+=points;g.hits++;g.boost=Math.min(1,g.boost+.09)
  g.events.push({kind:o.kind,x:o.x,z:o.z,time:g.elapsed,points,force:speed})
  if(o.kind==='wreck')g.life.crush={force:.52,side:x*dz-z*dx,at:g.elapsed}
  g.v*=o.kind==='wreck'?.72:.94
 }
 if(g.hits===g.targets.length)g.remaining=0
 if(g.events.length>12)g.events.splice(0,g.events.length-12)
}
