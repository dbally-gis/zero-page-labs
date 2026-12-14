import {scan} from './academy.mjs'
import {situations,clues,perception,junctions,launch} from './situations.mjs'
import {prepare,inspect,capture} from './perception.mjs'
import {reportDelay,impact} from './impact.mjs'
import {clamp} from './drive.mjs'
import {edges,point,relative,shift} from './network.mjs'
import {enable} from './living.mjs'
import {create,put,simulate,fleet} from './town.mjs'

// Each cue marks the start of a scripted change, never an inferred gaze or intent.
export const catalog={
 text:['Centerline drift','WA','An oncoming sedan begins drifting over the yellow lines.','Ease off and make space on your side. Watch for a second correction.'],
 gps:['Missed exit','IJ','The car in the right lane slows and cuts left without signaling.','Leave space for the crossing car. Check the lane before moving.'],
 eating:['Uneven pace','IJ','The lead car wanders and its speed starts falling.','Ease off early. Build a gap before the next slowdown.'],
 passenger:['Late reaction','IJ','The front car brakes. The driver between you waits before braking hard.','Look beyond the car ahead. Respond to the shrinking gap.'],
 rubberneck:['Roadside distraction','IJ','The driver beside a stopped car drifts toward the shoulder and snaps back.','Avoid drawing alongside. Allow room for the return.'],
 reach:['Sudden swerve','WA','An approaching car makes a sharp sideways movement.','Reduce speed and keep clear of the centerline.'],
 fatigue:['Repeated weaving','IJ','The car on your right starts weaving across the broken line.','Fall back out of the overlap. Leave room for a second drift.'],
 tail:['Close follower','IJ','A fast follower closes up in the mirror while traffic ahead slows.','Create room ahead gradually. Avoid sudden braking.'],
 blind:['Blind spot merge','IJ','The right-hand car in your mirror signals and starts moving across.','Check the right mirror. Let the car move ahead before closing the gap.'],
 passing:['Unsafe overtake','WA','An oncoming driver pulls out from behind another vehicle.','Reduce speed early and leave room for the passing driver to return.'],
 rage:['Aggressive cut-in','IJ','A driver accelerates past on the right, cuts in and brakes.','Do not compete for the space. Drop back and rebuild your gap.'],
 red:['Red-light runner','WP','Cross traffic enters the intersection despite your green light.','Look across the junction. Wait for crossing traffic to clear.'],
 blocked:['Obstructed intersection','WP','A parked van hides a car emerging from the right.','Slow before the obstruction and check the side road.'],
 yield:['Failure to yield','WP','A driver rolls into your path from the left.','Check for movement from both sides before entering.'],
 rescue:['Siren behind','WA','A response vehicle approaches in the rear mirror with lights and siren.','Check right. Move toward the clear right edge and stop until it passes.'],
 double:['Two threats','IJ','A driver cuts in from the right as the car ahead brakes.','Check both paths. Leave room for the merge and the slowing queue.'],
 tire:['Tire failure','WA','A tire loses pressure and the car starts pulling to one side.','Keep steering steady. Ease off and come to a controlled stop.'],
 engine:['Loss of power','WA','Engine power drops and the service light comes on.','Check behind, signal and move to the clear right edge as you slow.'],
 wet:['Wet emergency stop','IJ','Brake lights come on ahead on wet pavement.','Brake in time for the reduced grip. Keep the front wheels directed along the road.']
}
export const lessons={...situations,...catalog}
const smooth=t=>{const x=clamp(t,0,1);return x*x*(3-2*x)}
function pick(seed){
 const pool=['gps','eating','passenger','rubberneck','fatigue','tail','blind','rage','double']
 const list=[]
 for(let i=0;i<3;i++){
  seed=(seed*1664525+1013904223)>>>0
  list.push(pool.splice(Math.floor(seed/4294967296*pool.length),1)[0])
 }
 return list
}
export function lesson(mode,id,seed=Math.random(),assist=0,vehicle='sedan'){
 const exam=mode==='assessment',ids=exam?pick(Math.floor(seed*4294967296)):[id]
 const g=create('free',seed)
 enable(g)
 const edge=lessons[ids[0]][1],road=edges[edge]
 Object.assign(g,{vehicle,assist:exam?0:assist,cars:[],folks:[],events:[],elapsed:edge==='WP'?4:0})
 Object.assign(g.life,{practice:'school',encounters:[],camera:0})
 put(g,road,situations[id]&&!exam?launch(id,road):edge==='WP'?road.len-91:edge==='WA'?212:315)
 g.sessionLabel=mode.toUpperCase()
 g.v=edge==='WP'?12:edge==='WA'?13:edge==='IJ'?18:13
 if(!exam&&id==='snow'){g.life.season=3;g.life.pack=.81}
 if(id==='descent'&&!exam)g.life.heat=.57
 g.school={mode,ids,seed,results:[],frames:[],time:0,exam,done:false}
 begin(g)
 return g
}
export function surprise(seed,vehicle){
 // Split the random draw into independent scene, branch, traffic and timing choices.
 const n=Math.floor(seed*16),r=seed*16-n
 const id=['ball','hidden','fawn','weave'][n%4]
 const g=lesson('practice',id,r,0,vehicle)
 g.sessionLabel='EXPECT THE UNEXPECTED'
 g.school.surprise=true;g.school.seed=seed
 Object.assign(g.school.event,{quiet:!!(n&4),overlap:id!=='weave'&&!!(n&8),followDelay:1.64+r*.93})
 prepare(g,g.school.event,0)
 return g
}
function begin(g){
 const s=g.school,index=s.results.length,id=s.ids[index],r=(s.seed+index*.413)%1
 const delay=(s.exam?5:2.6)+r*1.3
 s.event={id,start:s.time,delay,r,trip:g.trip,u:g.u,edge:g.edge,v:Math.max(g.v,11),gap:Infinity,headway:Infinity,contacts:0,assisted:false,auto:false,
  response:null,action:'',cue:null,brake:null,departure:false,peak:0,entry:0,stopped:false,edgeStop:false,near:false}
 s.event.quiet=clues.includes(id)?r>.64:perception.includes(id)&&r>.78
 g.cars=traffic(s.event,0)
 if(situations[id])prepare(g,s.event,0)
}
function traffic(e,t){
 const {id,delay,r,v,u,edge}=e,road=edges[edge],a=t-delay,x=Math.max(0,a)
 const cars=[],base=u+v*t
 const add=(s,d,speed=v,braking=false,extra={})=>{
  const p=point(road,s,d)
  if(speed<0)p.h+=Math.PI
  cars.push({...p,v:Math.abs(speed),u:s,d,edge,braking,...extra})
 }
 const oncoming=(d,speed=14,offset=0)=>add(u+v*delay+82+r*8-a*speed+offset,d,-speed)
 const lead=(gap,slow=0,d=2.15,wait=0)=>{
  const b=Math.max(0,a-wait),m=Math.min(b,2)
  add(base+gap-slow*(m*m/4+Math.max(0,b-2)),d,v-slow*m/2,slow>0&&b>0&&b<2.4)
 }
 const pulse=(start,length)=>smooth((x-start)/.94)-smooth((x-start-length)/.78)
 switch(id){
  case 'text':oncoming(-2.15+3.31*pulse(0,2.85)+.64*pulse(4,1));break
  case 'reach':oncoming(-2.15+3.75*(smooth(x/.61)-smooth((x-2.46)/.7)),16);break
  case 'passing':oncoming(-2.15,10,-15);oncoming(-2.15+4*pulse(0,2.82),18);break
  case 'red':case 'blocked':case 'yield':{
   const dir=id==='yield'?-1:1,center=point(road,road.len)
   const side=dir*(id==='blocked'?12:21)-dir*x*(id==='blocked'?3.8:6.5)
   const p=shift(center,side,id==='yield'?2:-2)
   cars.push({...p,h:center.h-dir*Math.PI/2,v:a<0?0:id==='blocked'?3.8:6.5,edge,u:road.len,cross:true})
   if(id==='blocked')add(road.len-14,5.2,0,false,{van:true})
   break
  }
  case 'rescue':add(u+v*delay-47+a*20,2.15-4.24*smooth(x/1.7),20,false,{service:'rescue',lit:a>=0});break
  case 'tire':case 'engine':oncoming(-2.15,12);break
  case 'gps':lead(22+r*4,9,6.16-4*smooth(x/1.6));break
  case 'eating':lead(33+r*6,11,2.15+Math.sin(x*2.8)*.75);break
  case 'passenger':lead(55,15);lead(31+r*4,15,2.15,1.24);break
  case 'rubberneck':add(u+v*delay+58,8.3,0,false,{parked:true});lead(21,8,6.1+.61*pulse(0,1.25)-3.83*pulse(1.4,2.81));break
  case 'fatigue':lead(21,6,6.16-3.91*pulse(0,1.34)-3.96*pulse(2.78,2.24));break
  case 'tail':lead(47,7);add(base-23+17*smooth(x/2.4),2.15,v+7*(x<2.4),x>2);break
  case 'blind':case 'rage':{
   const angry=id==='rage',w=angry?8:4
   const b=Math.max(0,x-2.65)
   add(base-5+a*w-(angry?13:4)*(Math.max(0,b-1)+Math.min(1,b)**2/2),6.16-4*smooth((x-1.34)/1.65),v+w-(angry?13:4)*Math.min(1,b),angry&&b>0&&b<1.6,{indicator:a>=0&&x<3?-1:0})
   break
  }
  case 'double':lead(47,13);lead(23,11,6.16-4*smooth(x/1.73));break
  case 'wet':lead(39+r*4,v);break
 }
 // Background opposing traffic is present throughout the expressway drive.
 if(edge==='IJ')for(let j=0;j<3;j++)add(u+109+j*132-t*19,-(j%2?6:2.2),-19,false,{background:true})
 return cars
}

// Separating axes of both oriented vehicle bodies, with dimensions in metres.
export function clearance(a,b){
 const da=relative(a,b),db=relative(b,a)
 const angle=a.h-b.h,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
 const lateral=.96*(1+c)+2.2*s,longitudinal=2.2*(1+c)+.96*s
 return Math.max(Math.abs(da.side)-lateral,Math.abs(da.ahead)-longitudinal,Math.abs(db.side)-lateral,Math.abs(db.ahead)-longitudinal)
}
export const stopping=(speed,grip)=>speed*speed/(2*Math.max(1,grip))
function observe(g,e,input){
 const l=g.life
 if(e.id==='zipper'&&!e.merged&&g.d>4.15){
  e.merged=true;e.checkedBefore=!!e.right;e.signaledBefore=l.blink===1
 }
 if(input.turn||input.gas||input.brake)e.engaged=true
 if(g.assist&&Math.abs(l.guide||0)>.0001)e.assisted=true
 if(l.autoBrake)e.auto=true
 if(!(junctions.includes(e.id)&&g.u>edges[e.edge].len-14||junctions.includes(e.id)&&g.edge!==e.edge)&&(g.d<.96||g.d>(e.id==='zipper'?7.38:['rescue','engine','tire'].includes(e.id)?4.85:3.43)))e.departure=true
 if(e.cue!==null){
 if(e.response===null&&g.school.time>e.cue){
  const action=input.brake&&!e.priorBrake?'Brake':input.turn&&!e.priorTurn?'Steering':!input.gas&&e.priorGas?'Lifted off':''
  if(action){e.response=g.school.time-e.cue;e.action=action}
 }
 e.peak=Math.max(e.peak,-g.acceleration)
 if(g.v<.45){e.stopped=true;if(g.d>3&&g.d<4.85)e.edgeStop=true}
 if(input.brake&&e.brake===null){e.brake=g.school.time;e.brakeAt=e.held?(e.preBrakeAt??g.trip):g.trip}
 if(e.brake!==null&&!e.hit&&g.v<.25&&e.distance===undefined)e.distance=g.trip-e.brakeAt
 if(l.abs)e.abs=true
 if(l.tc)e.tc=true
 }
 let following=Infinity
 for(const b of g.cars){
  const gap=clearance(g,b),r=relative(g,b)
  if(!b.background){
   e.gap=Math.min(e.gap,Math.max(0,gap))
   if(r.ahead>4.4&&Math.abs(r.side)<1.95&&Math.cos(g.h-b.h)>.8&&g.v>2)following=Math.min(following,(r.ahead-4.4)/g.v)
   if(gap>0&&gap<1.2&&Math.abs(g.v-b.v*Math.cos(g.h-b.h))>2)e.near=true
  }
  if(gap<=0&&!e.hit){
   e.hit=true;e.contacts++;g.bumps++
   const speed=Math.hypot(g.v-b.v*Math.cos(g.h-b.h),b.v*Math.sin(g.h-b.h))
   e.impact=speed;l.damage=clamp((l.damage||0)+speed*.022,.05,.85)
   impact(g,speed,r.side,'',true);e.hitAt=g.elapsed
   g.v=clamp((g.v+b.v*Math.cos(g.h-b.h))*.44,0,25)
   l.pull=(r.side>0?-1:1)*l.damage*.013
  }
 }
 e.headway=Math.min(e.headway,following)
 if(following>=1)e.closeSince=null
 else {
  e.closeSince??=g.school.time
  // A cut-in can create a momentary short gap even with prompt braking.
  if(['wet','passenger','eating','tail'].includes(e.id)||g.school.time-e.closeSince>=1.5)e.shortGap=true
 }
}
function finish(g,why=''){
 const s=g.school,e=s.event
 e.end=s.time;e.reason=why;e.travel=g.trip-e.trip;e.assist=g.assist
 if(!e.hit&&!e.reason){
  if(!e.engaged)e.reason='No driving inputs recorded'
  else if(e.cue===null||e.travel<10||e.entry<3)e.reason='Insufficient approach speed'
 }
 const stopNeeded=['engine','tire','rescue'].includes(e.id)
 if(!e.hit&&!e.reason&&junctions.includes(e.id)&&g.edge===e.edge)e.reason='Junction unfinished'
 if(e.id==='zipper'&&e.merged){
  if(!e.checkedBefore)e.violation='No right shoulder input before entering the other lane.'
  if(!e.signaledBefore)e.violation='No right signal at the lane change.'
 }
 if(e.id==='shoulder'&&!e.right)e.violation='No right shoulder view recorded.'
 const review=e.violation||e.reason||e.hit||e.near||e.departure||stopNeeded&&!e.stopped||['rescue','engine'].includes(e.id)&&!e.edgeStop||e.id==='tail'&&e.peak>5||e.shortGap
 e.damage=g.life.damage||0
 e.result=e.reason?'Incomplete':review?'Review':e.auto||e.assisted||e.assist?'Assisted':'Clear'
 s.results.push(e)
 if(s.results.length===s.ids.length||why||g.u>edges[g.edge].len-420&&s.exam){s.done=true;return}
 s.next=true
}
export function step(g,input,dt){
 const s=g.school
 if(s.done)return
 s.time+=dt
 scan(g,input)
 if(s.next){
  if(g.v<15||s.time-s.event.end<2){
   if(s.time-s.event.end>22){s.done=true;return}
   g.cars=[];simulate(g,input,dt);return
  }
  s.next=false;begin(g)
 }
 const e=s.event,t=s.time-e.start
 if(e.hitAt!==undefined){
  // Keep the impact in simulation time so pause and replay use the same clock.
  g.elapsed+=dt
  const age=g.elapsed-e.hitAt
  g.life.shock=g.life.sound==='animal'?0:Math.max(0,g.life.impact.force-3*age)
  if(s.time-s.frames.at(-1).time>=.032){
   const last=s.frames.at(-1)
   s.frames.push({...last,time:s.time,elapsed:g.elapsed,life:{...last.life,shock:g.life.shock}})
  }
  if(age>=reportDelay(g.life.impact,.48+.72*g.life.impact.force))finish(g)
  return
 }
 g.cars=traffic(e,t)
 if(situations[e.id])prepare(g,e,t)
 if(e.id==='tail'){
  const rear=g.cars[1]
  e.rear??=g.u-23
  const delta=g.u-e.rear
  e.rearSpeed??=e.v
  const desired=23-15*smooth((t-e.delay)/4)
  const target=g.v+clamp((delta-desired)*.9,-9,6)
  e.rearSpeed+=clamp(target-e.rearSpeed,-6.1*dt,3.4*dt)
  e.rear+=Math.max(0,e.rearSpeed)*dt
  Object.assign(rear,point(edges[e.edge],e.rear,2.15),{v:Math.max(0,e.rearSpeed),u:e.rear,braking:target<e.rearSpeed})
 }
 if(t>=e.delay&&e.cue===null){
  e.cue=s.time;e.entry=g.v;e.estimate=stopping(g.v,fleet[g.vehicle].grip*(input.wet?.62:1)*(1-(g.life.damage||0)*.36))
  for(const b of g.cars){
   const r=relative(g,b)
   if(Math.abs(r.side)<1.95&&r.ahead>4.4&&Math.cos(b.h-g.h)>.8)e.available=Math.min(e.available??Infinity,r.ahead-4.4)
  }
  e.held=!!input.brake
  if(e.id==='tire'){g.life.flat=true;g.life.pull=.012;g.life.shock=1}
  if(e.id==='engine')g.life.powerLoss=true
 }
 if(s.exam){g.assist=0;g.cruise=0}
 const prev=g.edge
 simulate(g,input,dt)
 if(e.id==='train')g.life.crossing=t>=e.delay&&t<e.delay+1
 observe(g,e,input)
 if(situations[e.id])inspect(g,e,t)
 if(e.cue===null&&!input.brake)delete e.preBrakeAt
 if(e.cue===null&&input.brake&&!e.priorBrake)e.preBrakeAt=g.trip
 e.priorBrake=!!input.brake;e.priorTurn=!!input.turn;e.priorGas=!!input.gas
 if(t===0||e.hit||s.time===e.cue||e.response!==null&&Math.abs(s.time-e.cue-e.response)<.00001||!s.frames.length||s.time-s.frames.at(-1).time>=.06){
  s.frames.push(capture(g,input,s.time))
 }
 if(g.edge!==prev&&e.edge!=='WP'&&!junctions.includes(e.id)||g.bumps>e.contacts+s.results.reduce((n,a)=>n+a.contacts,0))return finish(g,'Left the road')
 if(t-e.delay>(junctions.includes(e.id)?18:['works','train','dismissal'].includes(e.id)?13:8.5)&&!e.hit)finish(g)
}
