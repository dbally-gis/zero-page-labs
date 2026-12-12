import {clamp} from './drive.mjs'
import {relative} from './network.mjs'

export const setups={
 fresh:['Road tires · normal pressure',1,1],
 worn:['Worn tread',.35,1],
 low:['Low right tire',1,.65]
}
// Four contact patches. Cornering and braking share each wheel's available grip.
export function traction(g,input,dt,base,request,brake){
 const l=g.life,v=Math.abs(g.v),[,tread,right]=setups[l.setup]||setups.fresh
 const load=clamp(-g.acceleration*.025,-.14,.21),roll=clamp(request*.014,-.17,.17)
 const wet=input.wet||l.patch==='water'
 const water=l.patch==='water'?1:wet?Math.max(l.days?.puddles||0,input.storm?.85:.26):0
 const split=l.split||0
 const weights=l.loads??=[1,1,1,1]
 const grip=l.patches??=[base,base,base,base]
 const hydro=clamp((v-11-8*tread)*.093,0,1)*water
 for(let i=0;i<4;i++){
  const side=i%2?1:-1
  weights[i]=1+(i<2?load:-load)-side*roll
  grip[i]=base*weights[i]*(1-(1-tread)*(wet?.54:.13))*(side>0?right*(1-split):1)*(1-hydro*(side>0?1:.79))
 }
 l.hydro=hydro
 const front=(grip[0]+grip[1])*.5,rear=(grip[2]+grip[3])*.5
 const remaining=Math.sqrt(Math.max(.14,1-.84*brake**2))
 const lat=clamp(request,-front*remaining,front*remaining)
 const skid=clamp((Math.abs(lat)-rear*remaining)/Math.max(1,rear),0,.45)
 l.balance=skid>.07?'OVERSTEER':Math.abs(lat-request)>1?'UNDERSTEER':''
 l.heat=clamp((l.heat||0)+dt*(brake*v*.0032-.011),0,1)
 l.fade=clamp((l.heat-.56)*.93,0,.41)
 let wind=0
 if(g.edge==='DG'||g.edge==='GI'||g.edge==='IJ'||input.storm)wind=Math.sin(g.elapsed*.83)*.15+.08*Math.sin(g.elapsed*2)
 for(const c of g.actors?.length?[...g.cars,...g.actors]:g.cars){
  if(!c.service&&!c.van&&!c.truck&&!c.bus)continue
  const r=relative(g,c)
  if(Math.abs(r.side)<6&&Math.abs(r.ahead)<13)wind+=Math.sin(r.ahead*.24)*.58*Math.sign(r.side)
 }
 l.wind=wind
 const yaw=(wind*.014+(.35*split+1-right)*(.018+.054*brake)+skid*Math.sign(lat)*.54)*clamp(v/13,0,1)
 const combined=Math.sqrt(Math.max(.26,1-.62*(lat/Math.max(1,front))**2))
 return {lat,yaw,grip:(front+rear)*.5*combined*(1-l.fade)}
}
