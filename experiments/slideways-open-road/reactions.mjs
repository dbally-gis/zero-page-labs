import {clamp} from './drive.mjs'
import {edges,point,relative} from './network.mjs'

// Predict the nearest approach to a curb over the next few seconds. Keep the
// state on the simulation so rewind, save and retry use the same reaction.
export function curbResponse(g,id,curb,dt){
 const memory=g.curbMemory??={}
 const state=memory[id]??={alarm:0,check:0,at:g.elapsed}
 if(g.elapsed-state.at>2)state.alarm=state.check=0
 state.at=g.elapsed
 let alarm=0,check=0
 for(const car of [g,...g.cars]){
  const {side,ahead}=relative(car,curb)
  if(ahead< -4||ahead>65||Math.abs(side)>9)continue
  const t=Math.max(0,ahead)/Math.max(1,car.v)
  const clearance=Math.abs(side-Math.sin(car.steer||0)*Math.min(9,Math.max(0,ahead)))
  const closing=clamp((car.v-1)/6,0,1)
  check=Math.max(check,closing*clamp((4.8-t)/2,0,1))
  alarm=Math.max(alarm,closing*clamp((3.3-t)/1.8,0,1)*clamp((6-clearance)/3,0,1))
 }
 if(g.life.horn&&Math.hypot(g.x-curb.x,g.z-curb.z)<42)alarm=check=1
 const smooth=(v,target)=>v+(target-v)*(1-Math.exp(-dt*(target>v?6:1.3)))
 state.rethink=alarm>.49?1.4:Math.max(0,(state.rethink||0)-dt)
 if(state.rethink>0)check=1
 state.check=smooth(state.check,check);state.alarm=smooth(state.alarm,alarm)
 return state
}

// Anticipate a slowing leader before reaching the hard spacing limit.
// Distracted drivers take longer to notice a response in the queue.
export function followLeader(car,leader,gap,dt){
 const closing=car.v-leader.v
 const wanted=5+car.v*(car.follow||1.25)+Math.max(0,closing)*.85
 const urgent=gap<wanted&&(closing>.5||leader.braking)
 car.notice=urgent?(car.notice||0)+dt:0
 if(car.notice<(car.style==='distracted'?.94:car.style==='timid'?.22:.44))return Infinity
 return Math.max(0,leader.v+(gap-wanted)*.38)
}

export const chains={
 crossing:['The waiting pedestrian','Watch the gap past a stopping car. A second person may follow.'],
 animals:['The straggler','Check the verge after the first birds clear the road.'],
 space:['The brake wave','The first brake lights appear beyond the car directly ahead.'],
 debris:['The rolling cart','A cart rolls off the verge. Watch the response of the driver ahead.']
}
export const chainKey=id=>id?.startsWith('chain-')?id.slice(6):null
// Actor positions are integrated at the physics tick. Only decisions, never
// render callbacks, advance an event. The trailing car reacts to the leader.
export function cascade(g,e,dt){
 const key=chainKey(e.id),road=edges[e.edge],site=e.site
 const speed=clamp(e.v,7,14),queue=key==='space'
 const s=e.sequence??={lead:{u:e.u+(queue?37:24),v:speed},tail:{u:e.u+18,v:speed},progress:0}
 const out=[]
 function add(type,u,d,width,length,props={}){
  const p=point(road,u,d)
  out.push({...p,type,u,d,width,length,h:p.h+(props.turn||0),...props})
 }
 const lead=s.lead,t=g.elapsed-e.start
 const trigger=site-lead.u<Math.max(23,lead.v*1.04+lead.v**2/10)
 if(trigger)s.cue??=t
 const age=t-(s.cue??t)
 if(s.cue!=null&&age>(key==='crossing'?.28:.18))s.signal??=t
 // A walker checks that the approaching car is actually yielding.
 if(s.cue!=null&&age>.18&&(key!=='crossing'||lead.braking||lead.v<1))s.go??=t
 if(s.go!=null)s.progress+=dt
 const p=s.progress
 if(key==='crossing'){
  for(let j=0;j<2;j++){
   const a=Math.max(0,p-j*1.33)
   add('person',site+j,5.1-a*1.83,.28,.33,{phase:a*8,turn:-1.57,glance:a<.5?.86:0,secondary:!!j})
  }
 }else if(key==='animals'){
  for(let j=0;j<4;j++){
   const a=Math.max(0,p-j*.33-(j===3?1.28:0))
   add('duck',site+j*.42,4.8-a*2.38,.23,.27,{turn:-1.57,phase:a*15,small:j>0,secondary:j===3})
  }
 }else if(key==='debris'){
  add('cart',site+p*.3,5.7-p*1.37,.42,.57,{turn:-1.36,phase:p*6})
 }else{
  add('car',site,5,.96,2.2,{tall:true,parked:true,loading:true})
  const roll=clamp(p/2.2,0,1)
  add('box',site-3,4.72-6.9*roll,.71,.64,{tilt:roll*Math.PI*2,lift:.61+Math.max(0,.67-3*p*p)+.22*Math.abs(Math.sin(roll*Math.PI*4))})
 }
 const blocked=out.some(b=>!b.parked&&b.d>-.2&&b.d<6)
 function advance(a,brake){
  a.braking=brake
  a.v=clamp(a.v+dt*(brake?-5.5:2.6),0,speed);a.u+=a.v*dt
  // Leave a sightline to the first brake lamp past the nearer vehicle.
  const lane=queue?(a===lead?1.4:2.76):2.15
  add('car',a.u,lane,.96,2.2,{braking:brake,v:a.v,travel:a.u,paint:a===lead?0xac4934:0x627c92,observe:a===lead})
 }
 advance(lead,s.cue!=null&&age>.28&&blocked)
 if(queue){
  const target=followLeader(s.tail,lead,lead.u-s.tail.u,dt)
  advance(s.tail,target<s.tail.v||lead.u-s.tail.u<8)
 }
 return out.filter(b=>b.u<road.len&&Math.abs(b.d)<14)
}
