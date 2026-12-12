import {courseDrive,turns} from './roadcraft.mjs'
import {yard,drillsLow} from './maneuvers.mjs'
import {countyExam} from './county-exam.mjs'

export function mock(seed,vehicle,minutes){
 const pick=(list,n)=>list[Math.floor(((seed+n)%1)*list.length)]
 const tasks=[pick(['parallel','blind','three'],0),pick(Object.keys(turns),.31)]
 if(minutes>=20)tasks.push('freeway')
 if(minutes===30)tasks.push('parallel'===tasks[0]?'blind':'parallel')
 tasks.push('county')
 return {seed,vehicle,minutes,tasks,parts:[],spent:0,weather:pick([1,4,2],.61)}
}
export function nextTask(book){
 const index=book.parts.length,id=book.tasks[index],seed=(book.seed+index*.271)%1
 const {vehicle}=book
 let g
 if(id==='county'){
  g=countyExam(seed,vehicle,true)
  const s=g.school
  s.seconds=Math.max(1,60*book.minutes-book.spent)
  s.route=seed<.5?['books','market','fuel']:['school','fuel','market']
  s.route.length=book.minutes/10
  s.program=s.program.slice(0,book.minutes/5).map((p,i)=>({...p,at:25+i*110+p.r*24}))
  s.direction='Pull away when ready. Follow the directions.'
  s.announcement=s.direction
  s.routeUpdate=4
  g.life.days.offset=0;g.life.days.auto=false
 }else g=drillsLow[id]?yard(id,seed,vehicle):courseDrive(id,seed,vehicle)
 const s=g.school
 s.book=book;s.part=index;s.mode='mock';s.exam=true
 s.assignment=s.yard?drillsLow[id][0]:s.road?g.sessionLabel:'Independent county drive'
 s.announcement=s.announcement||drillsLow[id]?.[1]
 s.weather=s.yard?1:book.weather
 return g
}
export function gradePart(s){
 if(!s.book||s.graded)return
 const b=s.book
 s.graded=true
 s.notes??=[]
 if(s.county){
  for(const [clip,e] of s.results.entries()){
   const note=(level,text)=>s.notes.push({level,text,at:e.markTime??e.hitAt??e.sampleTime??e.start,clip})
   if(e.hit)note('Critical','Contact during the county drive.')
   if(e.violation)note('Serious',e.violation)
   if(e.shortGap)note('Serious','Following gap below one second.')
   if(e.departure)note('Minor','Outside the lane during this clip.')
   if(e.near&&!e.hit)note('Serious','Close pass.')
  }
  if(!s.complete)s.notes.push({level:'Serious',text:'Independent route incomplete.',at:s.time})
  if(s.speeding>5)s.notes.push({level:'Minor',text:Math.round(s.speeding)+' seconds over target speed.',at:s.firstFast})
 }else if(s.yard){
  const e=s.results[0]
  s.complete=e.result==='Clear'
  if(!s.complete)s.notes.push({level:e.hit?'Critical':'Serious',text:e.reason,at:s.time})
  if(s.changes>5)s.notes.push({level:'Minor',text:'More than five changes of direction.',at:s.time})
 }
 b.spent+=s.time;b.parts.push(s)
}
export function examSummary(b){
 const totals={Critical:0,Serious:0,Minor:0}
 for(const part of b.parts)for(const n of part.notes)totals[n.level]++
 const finished=b.parts.length===b.tasks.length
 const result=!finished?'In progress':b.parts.some(p=>!p.complete)?'Incomplete':totals.Critical||totals.Serious||totals.Minor>=5?'Review needed':'Practice target met'
 return {totals,finished,result}
}
export function teach(g){
 const s=g.school
 if(s.book||s.done||s.pressure||!(s.road||s.focus||s.mode==='instruction'))return
 if(s.time>s.until)s.tip=''
 if(s.time<(s.speakAfter||4)||s.announcement||s.event?.hit)return
 let key,tip
 if(s.historyCue&&s.time<10){
  key='history';tip=s.historyCue
 }else if(s.road?.high){
  if(s.short>.8){key='gap';tip='The following gap has been closing.'}
  else if(s.entry!=null&&s.checks){key='entry';tip='You checked beside you before changing lanes.'}
  else if(-g.z>380&&!s.mirrors){key='mirrors';tip='Where is the traffic behind you?'}
 }else if(s.road){
  if(s.entered!=null)return
  if(s.road.right&&!s.right){key='right';tip='Who could be approaching on your right?'}
  else if(['screened','flashLeft'].includes(s.road.id)){key='hidden';tip='What can you see beyond the stopped vehicle?'}
  else if(s.waited>1){key='wait';tip='Watch both lanes for the next gap.'}
 }else if(s.focus){
  if(s.short>1){key='gap';tip='You’ve been following closely.'}
  else if(s.time>18&&s.moving>8&&!s.mirrors){key='mirrors';tip='Where is the traffic behind you?'}
  else if(s.time>6&&s.time<12){key='focus';tip='Today’s focus is '+s.focus.skill.toLowerCase()+'.'}
 }else if(s.event?.action==='Lifted off'&&s.event.response<1.2&&s.time-s.event.cue>3){
  key='early';tip='You lifted off early. What changed next?'
 }
 if(!tip||s.said?.includes(key))return
 ;(s.said??=[]).push(key)
 s.tip=tip;s.until=s.time+4.5;s.speakAfter=s.time+13;s.coachVoice=tip
}
export function skillRows(s,history){
 const rows=[]
 for(const [skill,value] of Object.entries(s.observed||{})){
  if(skill==='attempts'||!Array.isArray(value)||!value[1])continue
  const [ok,n]=history.slice(-5).reduce(([a,b],h)=>[a+(h[skill]?.[0]||0),b+(h[skill]?.[1]||0)],[0,0])
  rows.push([skill,n?Math.round(100*ok/n)+'%':'—',value[0]+' / '+value[1]])
 }
 return rows
}
