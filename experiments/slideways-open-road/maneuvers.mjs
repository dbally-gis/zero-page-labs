import {clamp,angle} from './drive.mjs'
import {shift,relative} from './network.mjs'
import {fleet} from './town.mjs'
import {lesson} from './instructor.mjs'
import {capture} from './perception.mjs'
import {market,marketRows,marketTraffic,marketContact} from './market-lot.mjs'
import {prepareTrip,lotTraffic,lotSensors,progressTrip} from './parking-trip.mjs'
import {scan} from './academy.mjs'

export const drillsLow={
 market:['Market parking lot','Back out between parked vans. Watch the aisle, then stop inside the gold box.'],
 parallel:['Parallel parking','Reverse into the gold bay on your right. Finish facing forward.'],
 three:['Three-point turn','Turn around between the curbs. Reverse at least once and return through the gold bay.'],
 blind:['Blind driveway','Back out past the vans. Stop in the gold bay facing the driveway.'],
 garage:['Parking garage','Turn right between the columns. Park nose first in gold.'],
 hill:['Hill start','Hold ↓ to prevent rollback. Release it and press ↑ to climb. Stop in the gold bay.']
}
export function yard(id,seed,vehicle,options={}){
 const g=lesson('practice','wheels',seed,0,vehicle),s=g.school
 const origin={x:id==='hill'?-2400:-2200,z:200,h:0}
 const boxes=[],add=(type,x,z,w,l,h=0)=>boxes.push({...shift(origin,x,-z),type,w,l,h})
 const curb=(x,z,w,l)=>add('curb',x,z,w,l)
 const car=(x,z,tall=false)=>add(tall?'van':'car',x,z,1.94,tall?5.4:4.4)
 const bay=(x,z,h=0,w=3,l=6.8)=>({...shift(origin,x,-z),w,l,h})
 let goal
 if(id==='lot'){goal=bay(0,0)}else if(id==='market'){
  goal=bay(0,7,0,3.72,6.8)
  marketRows(add);s.market=market(seed);g.cars=[]
 }else if(id==='parallel'){
  goal=bay(3,6,0,2.8,7.6)
  const extra=Math.max(0,fleet[vehicle].wheelbase-2.7)
  car(3,-.65-extra);car(3,12+.9*seed+extra);curb(4.5,4,.24,48);curb(-5,4,.24,48)
 }else if(id==='three'){
  goal=bay(-3,6,Math.PI,4.3,7)
  curb(-7,0,.24,50);curb(4,0,.24,50)
 }else if(id==='blind'){
  goal=bay(0,8,0,3.5,6.4)
  for(const sign of [-1,1])car(sign*2.95,1,true)
  curb(0,12,65,.22)
 }else if(id==='garage'){
  goal=bay(8,-9,Math.PI/2,3.3,6.4)
  for(const x of [-4,4,12])for(const z of [4,-5,-13])add('post',x,z,.72,.72)
  curb(0,-15,30,.25);curb(12,-5,.25,25)
 }else{
  goal=bay(0,-13)
  curb(-3,-6,.2,36);curb(3,-6,.2,36);curb(0,5,6,.24)
 }
 const y={id,origin,goal,boxes}
 Object.assign(g,origin,{v:0,steer:0,yard:y,actors:[],sessionLabel:drillsLow[id]?.[0]})
 Object.assign(s,{mode:'yard',ids:[id],yard:y,changes:0,rollback:0,hold:0})
 if(id==='lot')prepareTrip(g,options)
 Object.assign(s.event,{id,subject:g.sessionLabel})
 yardStep(g,{},0)
 return g
}
// Separation on both rectangles' local axes. Positive values are a conservative margin.
export function separation(a,b){
 function project(p,q){
  const {side,ahead}=relative(p,q),c=Math.abs(Math.cos(p.h-q.h)),s=Math.abs(Math.sin(p.h-q.h))
  return Math.max(Math.abs(side)-(p.w+c*q.w+s*q.l)/2,Math.abs(ahead)-(p.l+s*q.w+c*q.l)/2)
 }
 return Math.max(project(a,b),project(b,a))
}
export function yardStep(g,i,dt){
 const s=g.school,e=s.event,{id,boxes,origin,goal}=g.yard
 if(s.done)return
 s.time+=dt;g.elapsed+=dt
 const lot=s.market
 if(lot?.finish){
  s.done=s.time>=lot.finish
  if(s.done){e.end=s.time;e.result='Review';s.results=[e]}
  if(s.done||s.time>=s.sample){s.frames.push(capture(g,{},s.time));s.sample=s.time+.05}
  return
 }
 if(s.lot?.phase==='visit'){i={brake:true};g.v=0}
 scan(g,i)
 const wb=fleet[g.vehicle].wheelbase,hill=id==='hill',rev=!!i.reverse
 g.reverse=rev;g.braking=!!i.brake
 g.steer+=clamp(.63*(i.turn||0)-g.steer,-dt*1.55,dt*1.55)
 const throttle=rev?-1:Number(i.gas||0)
 const force=throttle*2.25-(hill&&s.time>3?.98:0)
 const friction=(i.brake?5.8*Number(i.brake):.25)*dt
 const v=g.v+(i.brake?0:force)*dt
 g.v=clamp(v-clamp(v,-friction,friction),-2.1,3.5)
 g.load=Math.abs(throttle);g.rpm=850+Math.abs(g.v)*340+g.load*240
 g.s+=g.v*dt;g.life.pedal=!!i.brake
 const d=g.v*dt,axle=shift(g,0,-wb/2),dh=d*Math.tan(g.steer)/wb
 const rear=shift({...axle,h:g.h+dh/2},0,d)
 Object.assign(g,shift({...rear,h:angle(g.h+dh)},0,wb/2))
 g.trip+=Math.abs(d)
 if(hill&&d<0)s.rollback-=d
 if(Math.abs(g.v)>.08){
  if(s.last&&s.last!==Math.sign(d))s.changes++
  s.last=Math.sign(d)
 }

 const obstacles=boxes.slice()
 const subject=g.yard.subject
 if(id==='blind')obstacles.push({...shift(origin,((s.time+2+s.seed)*5)%54-27,-8),h:Math.PI/2,type:'car',w:1.94,l:4.4})
 if(lot){
  g.yard.parked??=boxes.filter(b=>b.type!=='curb').map((b,j)=>({...b,id:'parked-'+j,type:'car',tall:b.type==='van',parked:true,loading:!!s.lot&&Math.abs(b.x-origin.x)>15&&b.h===0,paint:[0x547589,0x334451,0xefe0b9,0x8e433e,0xb1b7b3][j%5]}))
  const moving=s.lot?lotTraffic(g,i):marketTraffic(g,i)
  const door=s.lot?.door
  const parked=door?g.yard.parked.map(b=>b.x===door.x&&b.z===door.z?door:b):g.yard.parked
  g.actors=[...parked,...moving]
  obstacles.push(...moving)
 }else g.actors=obstacles.filter(b=>['car','van'].includes(b.type)).map((b,j)=>({...b,...(g.yard.station?{type:'car',parked:true,width:b.w/2,length:b.l/2}:{}),tall:b.type==='van',paint:[0x517d92,0xf2e1be,0xbf4638][j]}))
 if(subject){
  g.actors.push(subject)
  obstacles.push({...subject,w:2*subject.width,l:2*subject.length})
 }
 const body={x:g.x,z:g.z,h:g.h,w:1.92,l:wb+1.47}
 g.bodyLength=body.l
 let gap=Infinity,hit
 for(const b of obstacles){
  if(b.decor)continue
  const margin=separation(body,b)
  if(lot&&b.moving&&Math.abs(g.v)>.05)lot.nearest=Math.min(lot.nearest,margin)
  if(margin<gap){gap=margin;hit=b}
 }
 if(s.lot)lotSensors(g,body,obstacles,separation)
 g.margin=gap
 e.gap=Math.min(e.gap,gap)
 if(gap<=0&&lot){
  if(s.lot){
   s.lot.contact=hit.id||g.yard.parked.find(b=>b.x===hit.x&&b.z===hit.z)?.id
   if(!hit.id)s.market.tip=hit.type==='curb'?'Watch the path of your front corners as you steer.':'Check the distance to the parked row before changing direction.'
  }
  marketContact(g,hit);s.direction=e.reason
  s.frames.push(capture(g,i,s.time));s.sample=s.time+.05
  return
 }
 if(gap<=0){e.hit=true;e.reason='Contact with '+hit.type;g.v=0;if(hit.type==='curb')g.life.springs[0]=.11}
 if(s.lot){
  progressTrip(g,i,dt)
  if(s.done||s.time>=(s.sample||0)){
   s.frames.push(capture(g,i,s.time));s.sample=s.time+.1
   if(s.frames.length>3600){
    s.frames=s.frames.filter((_,j)=>j%2===0||j>3000)
   }
  }
  return
 }
 const {side,ahead}=relative(goal,g),yaw=Math.abs(angle(goal.h-g.h))
 const aligned=Math.abs(side)+(body.w+body.l*Math.sin(yaw))/2<=goal.w/2&&Math.abs(ahead)+(body.l+body.w*Math.sin(yaw))/2<=goal.l/2&&yaw<.15
 const ready=aligned&&(id!=='three'||!!g.surround||s.changes>=2)
 s.hold=ready&&Math.abs(g.v)<.08?s.hold+dt:0
 // These yards are open practice. A successful park or elapsed time never ends the drive.
 if(g.yard.station){
  if(g.surround?.mode==='parking')g.surround.parked=s.hold>=1
  if(e.hit){s.done=true;e.result='Review'}
  return
 }
 const prompt=hill&&s.time<3?'Hold ↓ · '+Math.ceil(3-s.time):ready?'Stop and hold':aligned?'Use reverse during the turn':drillsLow[id][1]
 s.direction=(aligned||hill&&s.time<3?prompt:({parallel:'Reverse right into gold',three:'Turn around · return in gold',blind:'Back out · watch for traffic',garage:'Turn right · park in gold',hill:'Stop uphill in gold'})[id])+' · '+(gap<2?'Clearance '+Math.max(0,Math.round(gap*100))+' cm':Math.hypot(side,ahead).toFixed(1)+' m to bay')
 if(lot){
  const left=goal.z-g.z
  s.direction=ready?'Hold the brake':left<-.9?'Pull forward into gold':left<1.1?'Straighten inside gold':lot.start==null?'Check both sides · B to back out':'Stop in gold · '+Math.max(0,left).toFixed(1)+' m'
  if(s.hold>=1)e.reason='Stopped clear in the aisle'
 }
 if(s.hold>=1||e.hit||s.time>=120||Math.hypot(side,ahead)>34){
  e.end=s.time;e.result=s.hold>=1?'Clear':'Review'
  e.reason??=s.hold>=1?'Aligned inside the bay':s.time>=120?'Time expired':'Left practice area'
  s.results=[e];s.done=true
 }
 if(s.done||s.time>=(s.sample||0)){s.frames.push(capture(g,i,s.time));s.sample=s.time+.1}
}
export function pathChart(el,s,wb){
 const {origin,goal,boxes}=s.yard
 const rect=(b,c)=>{const x=b.x-origin.x,z=b.z-origin.z;return '<rect x="'+(x-b.w/2)+'" y="'+(z-b.l/2)+'" width="'+b.w+'" height="'+b.l+'" transform="rotate('+b.h*180/Math.PI+' '+x+' '+z+')" fill="'+c+'"/>'}
 const points=s.frames.map(p=>relative(origin,p))
 const x=Math.min(s.lot?-21:s.market?-16:-7,...points.map(p=>p.side-4)),z=Math.min(s.market?-5:-9,...points.map(p=>-p.ahead-5))
 const w=Math.max(s.lot?32:s.market?16:13,...points.map(p=>p.side+4))-x,h=Math.max(s.market?18:15,...points.map(p=>-p.ahead+5))-z
 let svg='<svg height="235" viewBox="'+[x,z,w,h].join(' ')+'">'+(s.yard.bays||[goal]).map(b=>rect(b,'#997827')).join('')+boxes.map(b=>rect(b,'#65888a')).join('')
 for(const side of [-.78,.78])for(const axle of [-1,1]){
  const path=s.frames.map(p=>shift(p,side,axle*wb/2)).map(p=>(p.x-origin.x)+','+(p.z-origin.z)).join(' ')
  svg+='<polyline points="'+path+'" stroke="'+(axle>0?'#62eadc':'#fff')+'" fill="none" stroke-width=".11"/>'
 }
 el.hidden=false;el.innerHTML='<strong>Tire paths</strong>'+svg+'</svg>Teal front · White rear · Gold target'
}
