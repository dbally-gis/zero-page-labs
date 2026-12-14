import {relative,edges,places} from './network.mjs'
import {actorGap} from './situations.mjs'
import {members,animals} from './living.mjs'

// Time from a change in the scene to the next movement, in scenario seconds.
const intervals={delivery:1.35,trailing:1.94,undercar:2.94,glance:1.4,ball:1.55,wheels:1.35,leash:1.3,hidden:1.12,ripple:1.62,freight:1.65,fawn:2,weave:2,loading:1.93,escape:1.35}
const secondMovement=e=>e.id==='fawn'&&e.followDelay!=null?e.followDelay:intervals[e.id]
export function anticipated(e){
 if(e.closing&&e.assessed)return e.early
 const span=secondMovement(e)
 if(!span||e.cue==null||e.quiet||e.reason||e.assist||e.auto||e.assisted||e.entry<3)return
 if(e.held)return true
 const change=e.action==='Lifted off'?e.response:null
 if(change!=null&&change<span||e.brake!=null&&e.brake-e.cue<span)return true
 if(e.end-e.cue>=span)return false
}
export function readiness(e){
 const early=anticipated(e)
 if(early==null)return ''
 if(e.closing)return early?'Lifted or braked while the lead vehicle was still more than two seconds away at the closing speed.':'The gap closed to a projected two seconds before a lift or brake.'
 return (early?'Lifted off or braked before':'No lift or braking recorded before')+' the second movement at +'+secondMovement(e).toFixed(2)+' s.'
}
export const sets={
 'Anticipation':['delivery','leash','trailing','undercar','glance'],
 'Shoulder checks':['shoulder','zipper','merge'],
 'Observation':['hidden','loading','glance','delivery'],
 'Following distance':['ripple','freight','weave'],
 'Intersection judgment':['courtesy','missing','loading'],
 'Speed management':['undercar','fawn','wheels'],
 'Emergency response':['escape','weave','tailstop'],
 'Lane control':['weave','glance','returner'],
 'Passenger comfort':['leash','delivery','ball'],
 'Recovery':['escape','missing','trailing']
}
export function reviewAt(last,ok,total){
 return last==null?null:last+(total&&ok===total?7:2)*86400000
}
export function planPractice(history,now=Date.now()){
 let chosen,priority=-1
 for(const [skill,pool] of Object.entries(sets)){
  const recent=history.filter(h=>h[skill]?.[1]).slice(-5)
  const [ok,total]=recent.reduce(([a,b],h)=>[a+h[skill][0],b+h[skill][1]],[0,0])
  const last=recent.at(-1)?.date
  const due=last!=null&&now>=reviewAt(last,ok,total)
  const score=total?(total-ok)/total+(due ? .48 : 0)+(total>ok ? .35 : 0):.22
  if(score>priority){
   priority=score
   const prev=history.flatMap(h=>h.attempts||[]).slice(-12)
   const rotation=pool.slice().sort((a,b)=>prev.findLastIndex(x=>x.id===a)-prev.findLastIndex(x=>x.id===b))
   const reason=total?ok+' of '+total+' recent checks met the practice target.'+(due?' Due for another look.':''):'Try a baseline drive.'
   chosen={skill,pool:rotation,reason}
  }
 }
 return chosen
}
export function configureTrip(g,mode,plan){
 const s=g.school
 if(mode==='focus'){
  g.sessionLabel='FIVE-MINUTE PRACTICE'
  s.mode=mode;s.focus=plan||planPractice([]);s.seconds=300
  s.program=Array.from({length:6},(_,i)=>({at:14+43*i+8*((s.seed+i*.47)%1),choice:(i*.27+s.seed)%1,r:(s.seed+i*.618034)%1,id:s.focus.pool[i%s.focus.pool.length]}))
 }else if(mode==='saturday'){
  g.sessionLabel='SATURDAY MORNING'
  s.mode=mode;s.route=['market','fuel','lake','home']
  s.errands=['Groceries','Prescription locker','Meet at the park','Return home']
  s.seconds=1200;s.program=[]
  // The county clock advances 24x by default. Saturday runs at 12x.
  g.life.days.morning=true;g.life.days.offset=1.62
 }
 s.track=[];s.rough=0;s.junctions=0;s.recoveries=0;s.settled=0
}
export function traceTrip(g,dt,previous,before){
 const s=g.school
 if(!s.track)return
 if(!s.track.length||s.time-s.track.at(-1).t>=1||previous!==g.edge){
  s.track.push({x:g.x,z:g.z,t:s.time})
 }
 if(previous!==g.edge&&edges[previous].to===edges[g.edge].from)s.junctions++
 if(g.v>1&&(Math.abs(g.acceleration)>4||Math.abs(g.v*g.v*Math.tan(g.steer)/2.7)>4))s.rough+=dt
 if(g.bumps>before){
  s.recoveries++;s.resumeBy=s.time+18;s.steady=0
 }
 if(s.resumeBy>=s.time){
  s.steady=g.v>2&&Math.abs(g.d-2.15)<1.2&&Math.abs(g.acceleration)<3?(s.steady||0)+dt:0
  if(s.steady>=3){s.settled++;s.resumeBy=0}
 }
}
// Sample actual lead traffic, without spawning a vehicle or changing its motion.
export function closingLead(g){
 if(g.v<5)return
 let best
 for(const c of g.cars){
  if(c.edge!==g.edge||c.u<=g.u||g.v-c.v<2||c.u-g.u>70)continue
  const r=relative(g,c),gap=r.ahead-4.4,seconds=gap/(g.v-c.v)
  if(Math.abs(r.side)>1.8||seconds<3||seconds>4||best&&gap>=best.gap)continue
  best={serial:c.serial,gap}
 }
 return best
}
export function watchLead(g,e,input){
 const c=g.cars.find(b=>b.serial===e.serial)
 if(!c||c.edge!==g.edge)return
 const r=relative(g,c)
 if(Math.abs(r.side)>1.9||r.ahead<0)return
 const gap=Math.max(0,r.ahead-4.4)
 e.gap=Math.min(e.gap,gap)
 if(gap<1.15&&g.v>3)e.near=true
 if(e.assessed)return
 const critical=gap<=2*Math.max(0,g.v-c.v)
 if(critical||input.brake||e.pg&&!input.gas){
  e.assessed=true;e.early=!critical
 }
}
export function closePass(g){
 if(g.v<3)return
 let gap=1.15,subject,serial
 function check(b,width,length,kind){
  if(Math.abs(g.x-b.x)>7||Math.abs(g.z-b.z)>7)return
  const d=actorGap(g,{...b,width,length})
  if(d>0&&d<gap){gap=d;subject=kind;serial=b.serial}
 }
 for(const b of g.cars)check(b,b.motorcycle?.38:.96,b.motorcycle?1.07:2.2,'traffic')
 for(const b of g.folks)if(!b.away)check(b,.27,.31,'pedestrian')
 for(const b of g.community||[])if(['person','child','dog','bike','duck','squirrel'].includes(b.type))check(b,b.width||.27,b.length||.31,b.type)
 for(const o of g.life.encounters)if(!o.clear&&animals[o.kind]&&o.t>=0&&Math.abs(o.x-g.x)<15&&Math.abs(o.z-g.z)<15){
  for(const b of members(o))check(b,b.radius,b.radius,o.kind)
 }
 if(subject)return {gap,subject,serial}
}
export function tripScores(s){
 const rows={},put=(key,ok,n)=>{if(n>0)rows[key]=[Math.max(0,ok),n]}
 const events=s.results.filter(e=>!e.manual&&!e.reason&&!e.assist&&!e.auto&&!e.assisted)
 const early=events.map(anticipated).filter(x=>x!=null)
 put('Anticipation',early.filter(Boolean).length,early.length)
 const observed=events.filter(e=>e.recall!=null||e.id==='shoulder')
 put('Observation',observed.filter(e=>e.id==='shoulder'?e.right&&e.recall!==false:e.recall).length,observed.length)
 const urgent=events.filter(e=>['escape','weave','tailstop','rescue','engine','tire','double','text'].includes(e.id))
 put('Emergency response',urgent.filter(e=>e.result==='Clear').length,urgent.length)
 if(s.track){
  const n=s.moving
  for(const [label,bad] of [['Speed management',s.speeding],['Lane control',s.outside],['Passenger comfort',s.rough]])put(label,n-bad,n)
  put('Following distance',s.following-s.short,s.following)
  const errors=s.stops+s.badLights
  put('Intersection judgment',s.junctions-errors,Math.max(s.junctions,errors))
  put('Recovery',s.settled,s.recoveries)
 }
 return rows
}
export const stopName=(s,i)=>s.errands?s.errands[i]+' · '+places[s.route[i]].name:places[s.route[i]].name
