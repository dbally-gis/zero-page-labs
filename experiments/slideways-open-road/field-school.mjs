import {yard,yardStep,separation} from './maneuvers.mjs'
import {shift} from './network.mjs'
import {eyeSide} from './driver-seat.mjs'
import {sight,eyeHeight} from './sight.mjs'
import {fleet} from './town.mjs'
import {mirrorSpec,backupSpec} from './mirror-field.mjs'

export const vehicles=['sedan','suv','truck']
export const stations={
 bumper:['Front bumper','Estimate the gap to the parked car, then reveal it.'],
 flank:['Side clearance','Estimate the nearest gap alongside the parked car.'],
 line:['Stop line','Drive forward and stop with your front bumper just short of the white line.'],
 gates:['Narrow gaps','Clear three progressively tighter pairs of posts. Stop beyond the last pair.'],
 blind:['Behind a van','A person is beside the van. Lean across the cabin and check the edge of the van.'],
 rider:['Passing cyclist','Find the cyclist near your rear quarter. Compare the mirrors with a shoulder view.'],
 behind:['Following car','Compare the center mirror with both side mirrors. Trace the car from above.']
}
export function setupStation(id,vehicle='sedan',seed=.5){
 const g=yard('three',seed,vehicle),y=g.yard,o=y.origin
 const boxes=y.boxes=[]
 const add=(type,x,z,w,l)=>boxes.push({...shift(o,x,-z),w,l,type})
 const length=fleet[vehicle].wheelbase+1.47
 const gap=id==='bumper'?.6+seed*3.8:.26+seed*1.12
 y.station=id;y.line=id==='line'?-10:id==='gates'?-19:null;y.bays=[]
 y.goal={...o,w:3,l:6}
 if(id==='bumper')add('car',0,-(gap+length/2+2.2),1.94,4.4)
 if(id==='flank')add('car',1.93+gap,-1.8,1.94,4.4)
 if(id==='gates')for(let j=0;j<3;j++)for(const sign of [-1,1]){
  add('post',sign*(1.55-.18*j+.36)+[.3,-.25,.12][j],-5-j*5,.72,.72)
 }
 if(id==='blind'){add('van',2.1,-5.8,1.9,4.3);boxes[0].h=Math.PI}
 g.cars=[];g.school.frames=[];g.school.event.gap=Infinity
 yardStep(g,{},0)
 for(const b of g.actors){b.type='car';b.width=b.w/2;b.length=b.l/2;b.parked=true}
 const subject={blind:['person',2.85,-15.6],rider:['bike',2.75,1.45],behind:['car',-.1,10]}[id]
 if(subject){
  const [type,x,z]=subject
  const target={...shift(o,x,-z),type,id:'focus',paint:0xcd6035,phase:1,turn:0,width:type==='car'?.97:.34,length:type==='car'?2.2:.65}
  y.subject=target;g.actors.push(target);g.focusActor='focus'
 }
 g.life.lean=0;g.life.look=0;g.life.mirror=0
 return g
}
export function measure(g){
 const {station,boxes,origin,line}=g.yard
 if(station==='bumper'||station==='flank')return separation({...g,w:1.92,l:g.bodyLength},boxes[0])
 const ext=.96*Math.abs(Math.sin(g.h))+g.bodyLength/2*Math.abs(Math.cos(g.h))
 return g.z-origin.z-line+(station==='line'?-ext:ext)
}
export function move(g,input,dt){
 if(g.school.done)return
 yardStep(g,input,dt)
 if(g.yard.station==='gates'&&Math.abs(g.x-g.yard.origin.x)>1.38)g.yard.offCourse=true
 if(Math.max(Math.abs(g.x-g.yard.origin.x),Math.abs(g.z-g.yard.origin.z))>28){
  g.school.done=true;g.school.event.reason='Outside the course'
 }
}
export function outcome(g,guess){
 const d=measure(g),id=g.yard.station,cm=v=>Math.round(Math.abs(v)*100)+' cm'
 if(id==='bumper'||id==='flank')return 'Actual gap '+cm(d)+' · Your estimate '+cm(guess)+' · '+cm(guess-d)+' off'
 if(g.school.done)return g.school.event.reason+' · Try again'
 if(Math.abs(g.v)>.03)return 'Stop before measuring.'
 if(id==='line')return cm(d)+(d<0?' past the line':' short of the line')+(Math.abs(g.x-g.yard.origin.x)>1.5?' · Outside the lane':'')
 if(g.yard.offCourse)return 'Outside the gate course · Restart to try again'
 return d>0?'Rear bumper still '+cm(d)+' short of the finish':'Cleared · Tightest gap '+cm(g.school.event.gap)
}
// Plan view at ground level. Trace each ray to the first parked vehicle.
export function rayLimit(p,a,boxes,limit=17){
 for(const b of boxes){
  let near=0,far=limit
  for(const [delta,v,r] of [[b.x-p.x,Math.sin(a),b.w/2],[b.z-p.z,Math.cos(a),b.l/2]]){
   if(Math.abs(v)<1e-8){if(Math.abs(delta)>r)far=-1;continue}
   const t1=(delta-r)/v,t2=(delta+r)/v
   near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2))
  }
  if(near<=far)limit=Math.min(limit,near)
 }
 return limit
}
export function coverage(g,side){
 const backing=!side&&g.surround&&g.reverse
 const m=backing?backupSpec:mirrorSpec(side,g.life.mirror)
 const o=backing?shift(g,0,m.offset):shift(g,side?side*m.arm:eyeSide(g.life))
 const half=Math.atan(Math.tan(m.fov*Math.PI/360)*m.aspect)
 const angle=-g.h+(side?side*m.angle:0)
 const target=g.actors.find(b=>b.id==='focus')
 const points=[o]
 for(let i=0;i<=48;i++){
  const a=angle+half*(i/24-1),d=rayLimit(o,a,g.yard.boxes)
  points.push({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d})
 }
 if(!target)return {points,inside:false}
 const dx=target.x-o.x,dz=target.z-o.z,a=Math.atan2(dx,dz)
 return {points,inside:Math.cos(a-angle)>=Math.cos(half)&&Math.hypot(dx,dz)<=rayLimit(o,a,g.yard.boxes,80)}
}
export function visibleFrom(g){
 const target=g.actors.find(b=>b.id==='focus')
 const seen=sight(g,null,target)
 return {direct:seen.visible,why:seen.reason,eye:shift(g,eyeSide(g.life)),height:eyeHeight(g),mirrors:[-1,0,1].map(side=>coverage(g,side))}
}
