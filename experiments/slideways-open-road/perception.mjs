import {relative,edges} from './network.mjs'
import {impact} from './impact.mjs'
import {stage,actorGap} from './situations.mjs'
import {mph} from './drive.mjs'

export function recognize(g){
 const s=g.school,e=s.event
 if(s.done||s.next||s.time-(s.lastMark??-1)<.32)return
 s.lastMark=s.time
 if(e&&e.cue!=null&&s.time-e.cue<=6&&e.hitAt==null){
  e.mark??=s.time-e.cue
 }else if(s.county){
  // Ordinary unscripted traffic has no objective cue time. Save a limited sample for review.
  s.freeMarks=(s.freeMarks||0)+1
  if(!e&&(s.markClips||0)<5&&s.time-(s.lastClip??-15)>14&&s.time<s.seconds-6)s.pendingClip=true
 }else s.falseAlarms=(s.falseAlarms||0)+1
}
export function prepare(g,e,t){
 if(e.id==='zipper'&&g.life.blink===1)e.signalAt??=t
 if(e.id==='shoulder'&&t<e.delay+1)e.riderU=g.u
 g.actors=stage(e,t)
 const a=t-e.delay
 const water=g.actors.find(b=>b.wet)
 g.life.split=water&&Math.abs(water.u-g.u)<10&&Math.abs(g.d-2.1)<1.85?.74:0
 if(e.id==='sirens'){g.controlEdge=e.edge;g.controlLight=a<1.8?'red':'green'}
 if(e.id==='arrow'||e.id==='stop'||e.id==='peek'){
  g.controlEdge=e.edge;g.controlLight=e.id!=='arrow'?'open':a>=4?'green':'red'
 }
}
export function inspect(g,e,t){
 const id=e.id,a=t-e.delay
 if(e.hit)return
 if(id==='circle'&&g.edge===e.edge&&g.d<0)e.violation='Drove left of the island.'
 const line=edges[e.edge].len-g.u
 if(g.edge===e.edge&&line<17&&line>=9&&g.v<.35)e.lineStop=true
 if(id==='sirens'&&line<10&&a<1.8)e.violation='Entered before the light changed.'
 if(id==='peek'&&g.edge===e.edge){
  if(line<9&&!e.lineStop)e.violation='Crossed the stop line without stopping.'
  if(line<9&&line>5&&g.v>0&&g.v<2.5)e.crept=true
  if(line<5&&!e.crept)e.violation??='Entered the blind corner without a slow approach.'
 }
 if(id==='stop'&&line<9&&g.edge===e.edge&&!e.lineStop)e.violation='Rolled through the stop line.'
 if(id==='arrow'&&g.edge===e.edge&&line<10&&a<4)e.violation='Entered before the protected arrow.'
 if(id==='arrow'&&g.edge!==e.edge&&g.edge!=='MS')e.violation='The route called for a left turn.'
 if(id==='works'&&a<6&&g.u>g.actors[0].u-2)e.violation='Entered the work area on red.'
 if(id==='train'&&a<8&&g.u>376)e.violation='Crossed the gate while the warning lights were active.'
 if(id==='dismissal'&&g.u>156&&a<7)e.violation='Passed the crossing guard’s stop sign.'
 if(id==='spray'&&g.life.split&&g.v>14)e.violation='Entered standing water at '+mph(g.v)+' mph.'
 for(const b of g.actors){
  if(!b.width)continue
  const d=actorGap(g,b),r=relative(g,b)
  if(b.secondary){
   e.secondGap=Math.min(e.secondGap??Infinity,Math.max(0,d))
   if(d<=0)e.secondHit=true
  }
  e.gap=Math.min(e.gap,Math.max(0,d))
  if(d>0&&d<.9&&g.v>3)e.near=true
  if(b.v!=null&&r.ahead>4.4&&Math.abs(r.side)<1.9&&g.v>2&&Math.cos(b.h-g.h)>.8){
   e.headway=Math.min(e.headway,(r.ahead-4.4)/g.v)
   if(e.headway<1)e.shortGap=true
  }
  const kind=({child:'child',guard:'pedestrian',worker:'pedestrian',person:'pedestrian',dog:'dog',motorcycle:'cyclist',duck:'duck',squirrel:'squirrel',bike:'cyclist',deer:'deer'})[b.type]||''
  if(d>0||kind&&g.v<.35)continue
  e.hit=true;e.hitAt=g.elapsed;e.contacts++;g.bumps++
  e.impact=Math.hypot(g.v-(b.v||0)*Math.cos(b.h-g.h),(b.v||0)*Math.sin(b.h-g.h))
  impact(g,kind?g.v:e.impact,r.side,kind)
  if(!kind)g.life.damage=Math.min(.85,(g.life.damage||0)+.025*e.impact)
  g.v=0;g.cruise=0
  return
 }
}
export function capture(g,input,time,county=false){
 const {school,history,log,best,...frame}=g
 const l=g.life
 const life={...l,springs:[...l.springs],loads:l.loads?.slice(),patches:l.patches?.slice()}
 if(county){
  life.encounters=l.encounters.filter(o=>Math.abs(g.x-o.x)<160&&Math.abs(g.z-o.z)<160).map(o=>({...o,members:o.members.map(m=>({...m}))}))
  life.days={...l.days};frame.cars=g.cars.map(c=>({...c}))
 }
 return {...frame,time,life,gas:!!input.gas,brake:!!input.brake,turn:input.turn||0}
}
