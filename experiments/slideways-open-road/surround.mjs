import {move,setupStation,visibleFrom,rayLimit} from './field-school.mjs'
import {yardStep} from './maneuvers.mjs'
import {relative,shift} from './network.mjs'
import {fleet} from './town.mjs'
import {forwardAxis,eyeSide} from './driver-seat.mjs'
import {verticalFov} from './sight.mjs'

export function surround(mode,vehicle){
 const rider=mode==='cyclist'
 const g=setupStation(rider?'rider':'line',vehicle)
 const y=g.yard
 y.station='surround-'+mode
 y.line=null
 g.surround={mode,frozen:false,noticed:false,autoPause:false}
 if(rider){
  g.actors[0].z=g.z+8
 }else{
  // A reversing bay between two cars, with a staggered pair ahead.
  for(const [x,z,type] of [[-3.55,5.8,'van'],[3.55,5.8,'car'],[-4,-4,'car'],[5,-6,'van']]){
   y.boxes.push({...shift(y.origin,x,-z),w:1.94,l:4.5,type})
  }
  y.goal={...shift(y.origin,0,-5.8),w:3.25,l:6.4}
  y.bays=[y.goal]
  yardStep(g,{},0)
 }
 return g
}

export function cycleState(g){
 const info=visibleFrom(g)
 if(info.direct)return g.life.look?'shoulder':'front'
 if(info.mirrors.some(m=>m.inside))return 'mirror'
 return 'hidden'
}

export function advance(g,input,dt){
 const s=g.surround,y=g.yard
 if(s.frozen||g.school.done)return
 const bike=y.subject
 if(bike){
  // The rider follows a fixed lane in the world, independent of steering and speed.
  bike.z=y.origin.z+8-(g.elapsed+dt)*1.7
  bike.phase=(g.elapsed+dt)*8
  if(bike.z<y.origin.z-31){y.subject=null;g.focusActor=null}
 }
 move(g,input,dt)
 if(g.school.done){s.frozen=true;return}
 if(!y.subject)return
 const {side,ahead}=relative(g,bike)
 const beside=Math.abs(side)>1&&Math.abs(side)<5&&Math.abs(ahead)<.5
 if(s.autoPause&&!s.noticed&&beside&&cycleState(g)==='hidden'){
  s.noticed=true;s.frozen=true
 }
}

// Roll the same rear axle as yardStep at a constant steering angle.
export function tracks(g,reverse){
 const wb=fleet[g.vehicle].wheelbase,ds=(reverse?-1:1)*.1
 const delta=ds*Math.tan(g.steer)/wb
 let axle=shift(g,0,-wb/2)
 const paths=[[],[]]
 for(let i=0;i<=45;i++){
  const bumper=shift(axle,0,wb/2+(reverse?-1:1)*g.bodyLength/2)
  for(let j=0;j<2;j++)paths[j].push(shift(bumper,j?.96:-.96))
  axle={...shift({...axle,h:axle.h+delta/2},0,ds),h:axle.h+delta}
 }
 return paths
}

export function viewFan(g){
 const life=g.life,look=life.look,eye=shift(g,eyeSide(life))
 const span=Math.tan(verticalFov(life.aspect,life.days?.zoom)*Math.PI/360)*life.aspect
 const points=[eye]
 for(let i=0;i<=64;i++){
  const a=g.h+look+Math.atan((i/64-forwardAxis(look))*2*span)
  points.push(shift({...eye,h:a},0,rayLimit(eye,Math.PI-a,g.yard.boxes)))
 }
 return points
}

export function viewport(w,h){
 const width=Math.floor(Math.min(.266*w,.36*h)),height=Math.round(width*1.46)
 return {width,height,x:Math.round(.87*w)-width,y:Math.round((h-height)*.49),half:6}
}
