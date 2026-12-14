import {edges,point,relative,dist} from './network.mjs'
import {clamp} from './drive.mjs'

// Keep these small records on the simulation. Leaving a district, a frame
// drop or a change of graphics preset must not restart the activity.
const dens={BC:196,CD:158,DG:220,AB:210,GI:155,NH:120,JE:174}
export function verge(g){
 const e=edges[g.edge],road=e.road.a+e.road.b,site=dens[road]
 delete g.vergeFox
 if(!site||g.school||g.yard||g.road)return
 const at=e.rev?e.len-g.u:g.u
 if(Math.abs(site-at)>94)return
 const visits=g.dens??={}
 if(g.elapsed-visits[road]?.fled>95&&Math.abs(site-at)>60)delete visits[road]
 const m=visits[road]??={start:g.elapsed}
 const dusk=g.hour<8||g.hour>17
 const age=g.elapsed-m.start
 const patrol=dusk?Math.min(age,9)*.85:0
 if(m.fled==null&&(Math.abs(site+patrol-at)<Math.max(13,g.v*1.7)||g.life.horn)){
  m.fled=g.elapsed;m.position=site+patrol
 }
 const run=m.fled==null?0:g.elapsed-m.fled
 if(run>2.4)return
 const u=(m.position??site+patrol)+run*2.8
 g.vergeFox={edge:g.edge,u:e.rev?e.len-u:u,side:(e.rev?-1:1)*(5.22+run*4.1),
  turn:(e.rev?Math.PI:0)+(run?.97:dusk&&age<9?0:-1.17),gait:run?2:dusk&&age<9?1:0}
}

// Each actual delivery stop generates one out-and-back walk. Advance it
// off screen as well. A courier is a normal, collidable community member.
export function deliveries(g,items){
 for(const a of g.cars){
  if(a.service!=='delivery')continue
  const stopped=a.curb>1.1&&a.v<.45
  if(stopped&&!a.unloading&&!a.parcel&&g.hour>=6&&g.hour<19){
   a.parcel={edge:a.edge,u:a.u-2.6,start:g.elapsed}
  }
  a.unloading=stopped
  const job=a.parcel
  if(!job)continue
  const t=g.elapsed-job.start
  if(t>=6){delete a.parcel;a.delivered=(a.delivered||0)+1;continue}
  const s=Math.min(1,t/2.5,(6-t)/2.5)
  const p=point(edges[job.edge],job.u+s*1.9,5.13+s*2.33)
  if(dist(p,g)>120)continue
  items.push({...p,h:p.h+(t<3?.88:.88+Math.PI),type:'person',width:.28,length:.32,bag:t<3,
   phase:s<1?t*7:0,glance:t>4?-1:0,courier:true})
 }
}

// Followers carry the effect of an abrupt stop through the next junction.
export function caution(g,a,leader,distance,speed){
 if(a.service||g.school)return speed
 if(leader&&leader.braking&&a.v>4&&distance<5+a.v*1.35){
  a.alertUntil=g.elapsed+(a.style==='timid'?28:16)
  a.cause=leader.serial??'player'
 }
 const remaining=(a.alertUntil||0)-g.elapsed
 if(remaining<=0)return speed
 const amount=clamp(remaining/5,0,1)
 a.follow+=.58*amount
 return speed*(1-.14*amount)
}
