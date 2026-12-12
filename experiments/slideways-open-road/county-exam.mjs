import {pressureDrive,pressureStep} from './pressure.mjs'
import {configureTrip,closePass,traceTrip,closingLead,watchLead} from './anticipation.mjs'
import {scan,routeStep} from './academy.mjs'
import {create,put,simulate,seriousStop} from './town.mjs'
import {relative,edges,strip} from './network.mjs'
import {enable} from './living.mjs'
import {initialize} from './days.mjs'
import {capture,prepare,inspect} from './perception.mjs'
import {perception,clues} from './situations.mjs'

export const duration=1200
export function countyExam(seed=Math.random(),vehicle='sedan',final=false,mode='',plan){
 if(mode==='saturday'||mode==='pressure')final=true
 const seconds=final?1800:duration
 const g=create('free',seed)
 enable(g);initialize(g)
 put(g,final?edges.WP:edges.WA,final?46:102)
 if(final)g.life.days.offset=seed*7
 g.vehicle=vehicle;g.assist=0;g.sessionLabel=final?'INDEPENDENT DRIVE':'COUNTY EXAM'
 let state=seed*4294967296>>>0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const count=(final?6:3)+Math.floor(random()*10)
 const program=Array.from({length:count},(_,i)=>({
  at:24+(i+.63*random())*(seconds-69)/count,r:random(),choice:random()
 }))
 g.school={seed,mode:final?'final':'county',seconds,final,visits:0,route:seed<.5?['books','school','market']:['lake','market','school'],county:true,exam:true,time:0,ids:[],results:[],frames:[],ring:[],program,done:false,
  distance:0,moving:0,speeding:0,outside:0,short:0,badLights:0,impacts:0,missed:0,near:0,wet:0,following:0}
 configureTrip(g,mode,plan)
 if(mode==='pressure')pressureDrive(g,plan.kind,plan.baseline)
 return g
}
export const limit=g=>({express:65,town:25,ranch:30,forest:35,hills:40,lake:25,park:35})[edges[g.edge].road.zone]||(['WE','EW','we','ew'].includes(g.edge)?45:25)
function event(g,id,r=0){
 const s=g.school
 s.event={id,r,start:s.time,trip:g.trip,edge:g.edge,u:g.u,v:g.v,delay:id==='incident'?0:2.4,
  entry:g.v,cue:null,response:null,brake:null,action:'',gap:Infinity,headway:Infinity,contacts:0,peak:0,quiet:clues.includes(id)?r>.64:perception.includes(id)&&r>.78,
  departure:false,assist:0,damage:0,previous:g.bumps}
 if(id==='incident'){
  s.event.start=s.ring[0]?.time??s.time
  s.frames.push(...s.ring)
 }
}
function close(g){
 const s=g.school,e=s.event
 e.end=s.time;e.travel=g.trip-e.trip;e.damage=g.life.damage||0
 e.result=e.hit||e.near||e.departure||e.shortGap||e.violation?'Review':'Clear'
 if(e.manual&&e.result==='Clear')e.result='Marked'
 s.ids.push(e.id);s.results.push(e)
 s.event=null;g.actors=[];g.life.split=0;s.ring=[]
}
function monitor(g,input,dt){
 const s=g.school,e=s.event,road=edges[g.edge]
 const crossing=g.u<14||road.len-g.u<14
 const cross=Math.abs(g.d-strip(road,g.u))>1.45&&!(road.road.zone==='express'&&Math.abs(g.d-6.15)<1.55)
 if(g.v>1){
  s.moving+=dt
  if(input.wet)s.wet+=dt
  if(g.v*2.237>limit(g)+3){s.speeding+=dt;s.firstFast??=s.time}
  if(cross&&!crossing){s.outside+=dt;if(e)e.departure=true}
 }
 let gap=Infinity
 for(const c of g.cars){
  if(c.edge!==g.edge||c.u<g.u||c.u-g.u>95)continue
  const r=relative(g,c)
  if(r.ahead>4.4&&Math.abs(r.side)<1.95&&g.v>2)gap=Math.min(gap,(r.ahead-4.4)/g.v)
 }
 if(Number.isFinite(gap))s.following=(s.following||0)+dt
 if(gap<1)s.short+=dt
 if(e){
  e.headway=Math.min(e.headway,gap)
  if(gap<1)e.shortGap=true
 }
}
export function countyStep(g,input,dt){
 const s=g.school
 if(s.done)return
 s.time+=dt
 scan(g,input)
 if(s.final)routeStep(g,dt)
 if(s.book&&s.visits===s.route.length){
  s.direction='Drive independently · '+Math.ceil(s.seconds-s.time)+' s remaining'
  if(!s.independent){s.independent=true;s.announcement='Continue on a route of your choice.'}
 }
 const faults=g.stopFaults||0
 g.assist=0;g.cruise=0
 const road=edges[g.edge],next=s.program[0]
 if(!s.event&&next&&s.time>=next.at&&g.v>6&&road.len-g.u>155&&g.u>25&&!seriousStop(g)&&s.time<s.seconds-13){
  const pool=road.road.zone==='express'?['ripple','freight','weave']:['hills','ranch','forest','park'].includes(road.road.zone)?['fawn','weave']:perception.filter(k=>!['fawn','freight','ripple'].includes(k))
  if(s.final&&['town',undefined].includes(road.road.zone))pool.push('missing','escape','returner','loading','tailstop','courtesy')
  const choices=pool.filter(id=>id!==s.lastScene)
  const highway=road.road.zone==='express'
  const fits=next.id&&(['freight','ripple'].includes(next.id)?highway:!highway)
  s.lastScene=fits?next.id:next.id&&highway?'ripple':next.id?'weave':choices[Math.floor(next.choice*choices.length)]
  event(g,s.lastScene,next.r)
  s.program.shift()
 }
 if(s.pendingClip){
  s.pendingClip=false
  if(!s.event){
   event(g,'incident');s.event.manual=true;s.event.markTime=s.lastMark
   s.lastClip=s.time;s.markClips=(s.markClips||0)+1
  }
 }
 let e=s.event
 if(e&&e.id!=='incident'&&!e.hit){
  prepare(g,e,s.time-e.start)
  if(e.cue===null&&s.time-e.start>=e.delay){e.cue=s.time;e.entry=g.v;e.held=!!input.brake}
 }
 const before=g.bumps,reds=g.reds,v=g.v,previous=g.edge
 simulate(g,input,dt)
 traceTrip(g,dt,previous,before)
 if(s.pressure)pressureStep(g)
 if(!e&&(s.book||s.pressure||s.mode==='saturday')&&s.results.length<28&&s.time>(s.checkPass||0)&&s.time<s.seconds-6){
  s.checkPass=s.time+.09
  const pass=closePass(g)
  const lead=!pass&&s.time>(s.nextLead||0)&&closingLead(g)
  const firstFast=s.book&&!s.fastClip&&g.v*2.237>limit(g)+3
  if(firstFast)s.fastClip=true
  if(firstFast||pass||lead||s.time>=(s.landmark??90)||s.visits>(s.savedStops||0)){
   event(g,'incident');e=s.event
   e.subject=pass?.subject||'Route sample';e.serial=pass?.serial;e.gap=pass?.gap??Infinity;e.near=!!pass
   if(pass&&s.pressure)s.passes++
   if(lead){
    e.subject='Closing on traffic';e.serial=lead.serial;e.closing=true;e.gap=lead.gap
    s.nextLead=s.time+40
   }
   e.entry=v;e.sampleTime=s.time;s.landmark=s.time+120;s.savedStops=s.visits
  }
 }
 if(!e&&(g.bumps>before||g.reds>reds||g.stopFaults>faults)&&s.results.length<32){
  event(g,'incident');e=s.event;e.entry=v
 }
 if(e){
  if(g.bumps>before){
   if(e.subject==='Route sample')e.subject='County incident'
   if(!e.hit){e.hit=true;e.hitAt=g.elapsed;e.impact=v;e.ownSpeed=true}
   e.contacts++
  }
  if(g.stopFaults>faults)e.violation=g.rule
  if(g.reds>reds)e.violation='Entered the intersection on red.'
  if(e.cue!==null&&!e.hit){
   if(e.response===null&&s.time>e.cue){
    const action=input.brake&&!e.pb?'Brake':input.turn&&!e.pt?'Steering':!input.gas&&e.pg?'Lifted off':''
    if(action){e.response=s.time-e.cue;e.action=action}
   }
   if(input.brake&&e.brake===null)e.brake=s.time
   inspect(g,e,s.time-e.start)
  }
  if(e.closing)watchLead(g,e,input)
  e.pb=input.brake;e.pt=input.turn;e.pg=input.gas
 }
 monitor(g,input,dt)
 s.stops=g.stopFaults||0
 const third=Math.min(2,Math.floor(3*s.time/s.seconds))
 const period=(s.thirds??=[0,0,0])
 if(g.bumps>before||g.reds>reds||g.stopFaults>faults)period[third]++
 s.distance=g.trip;s.badLights=g.reds;s.impacts=g.bumps
 if(e?.markTime!=null&&s.time-e.markTime<dt*1.5||e?.cue===s.time||e?.hitAt===g.elapsed||s.time-(s.lastFrame??-1)>=.12){
  const frame=capture(g,input,s.time,true)
  s.lastFrame=s.time
  if(e)s.frames.push(frame)
  else {s.ring.push(frame);if(s.ring.length>24)s.ring.shift()}
 }
 if(e&&(e.hit?g.elapsed-e.hitAt>4.2:s.time-e.start>12))close(g)
 if(s.time>=s.seconds-1e-7||(s.pressure||s.mode==='saturday')&&s.visits===s.route.length){
  if((s.book||s.pressure)&&!s.event&&s.ring.length)event(g,'incident')
  if(s.event)close(g)
  if((s.pressure||s.mode==='saturday')&&s.time<s.seconds)s.seconds=s.time
  s.done=true;s.time=s.seconds;s.missed=s.program.length
  s.track.push({x:g.x,z:g.z,t:s.time})
  s.complete=s.pressure?s.visits===s.route.length:g.trip>=(s.focus?500:1609)&&(s.mode==='saturday'||s.moving>=s.seconds/2)&&s.results.some(a=>!a.manual||a.hit||a.violation)&&(!s.final||s.visits===s.route.length)
  if(s.book)s.complete=s.visits===s.route.length&&s.moving>=s.seconds*.4
  if(!s.results.length){
   event(g,'incident');s.event.reason='Insufficient driving';close(g);s.results[0].result='Incomplete'
  }
 }
}
