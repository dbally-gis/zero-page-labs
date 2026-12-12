import {lessons} from './instructor.mjs'
import {reconstruction} from './reconstruct.mjs'
import {readProfile,recommendation} from './coach.mjs'
const catalog={...lessons,incident:['County incident','','Recorded traffic or road boundary event.','Review your approach and the available space.']}
import {mph} from './drive.mjs'

const $=id=>document.getElementById(id)
const feet=m=>Number.isFinite(m)?(m*3.28084).toFixed(1)+' ft':'—'
const seconds=t=>t!=null&&Number.isFinite(t)?t.toFixed(2)+' s':'—'
export function metrics(e){
 const assist=[e.assisted?'Steered':null,e.auto?'Braked':null].filter(Boolean).join(' + ')
 const input=e.response===null?e.held?'Already braking':'No new input':e.action+' · '+seconds(e.response)
 return [
  ['First control change',input],
  ['Closest body gap',e.hit?'0 ft':feet(e.gap)],
  ['Minimum following time',seconds(e.headway)],
  ['Lane boundary',e.departure?'Crossed':'Held'],
  ['Assistance',assist||(e.assist?'Enabled, idle':'Off')],
  ['At the cue',e.cue!==null?mph(e.entry)+' mph':'—'],
  ['Contact',e.hit?'Yes':e.reason==='Left the road'?'Road edge':'None'],
  [e.hit?e.ownSpeed?'Speed before contact':'Relative impact speed':'Brake to stop',e.hit?mph(e.impact)+' mph':feet(e.distance)]
 ]
}
export function describe(e){
 if(e.reason==='Junction unfinished')return (e.violation?e.violation+' ':'')+'Complete the maneuver before the lesson ends.'
 if(e.reason)return e.reason+'. '+(e.reason==='Left the road'?'Review your steering input.':'Try again and keep moving on approach.')
 const lines=[]
 if(e.violation)lines.push(e.violation)
 if(e.hit)lines.push('Contact recorded. Inspect the closing speed in replay.')
 else if(e.near)lines.push('Close pass with less than 4 ft of estimated clearance.')
 if(!e.hit&&e.shortGap)lines.push('Following time fell below one second. Review how the gap closed.')
 if(e.departure)lines.push('The car crossed a lane boundary. Check the replay for available space.')
 if(e.id==='tail'&&e.peak>5)lines.push('Braking was abrupt with a vehicle close behind.')
 if(['rescue','engine'].includes(e.id)&&!e.edgeStop)lines.push('No stop at the right edge was recorded.')
 if(e.id==='tire'&&!e.stopped)lines.push('The vehicle did not come to a stop.')
 if(e.abs||e.tc)lines.push([e.abs?'ABS':'',e.tc?'Traction control':''].filter(Boolean).join(' and ')+' active.')
 if(e.damage)lines.push('Simulated damage reduced grip and power.')
 if(e.manual&&!lines.length)return 'You marked this moment outside a timed encounter. Review what caught your eye.'
 if(!lines.length)lines.push(e.result==='Clear'?'Clear pass with manual controls.':'Clear pass with assistance enabled.')
 return lines.join(' ')
}
export function debrief(){
 let s,index=0,camera=2,at=0,playing=false
 function select(i){
  index=i
  const e=s.results[i],exam=s.exam
  $('summary').textContent=e.manual?'Your observation':catalog[e.id][0]
  const passed=s.results.filter(a=>a.result==='Clear').length
  $('verdict').textContent=s.county?(s.final?'INDEPENDENT DRIVE  /  ':'COUNTY EXAM  /  ')+(s.complete?'COMPLETE':'INCOMPLETE'):exam?'ASSESSMENT  /  '+passed+' OF '+s.ids.length+' CLEAR'+(s.results.length<s.ids.length?' · ENDED EARLY':''):s.mode.toUpperCase()+'  /  '+e.result.toUpperCase()
  const list=$('reviewList')
  list.hidden=!exam;list.replaceChildren()
  s.results.forEach((item,j)=>{
   const b=document.createElement('button')
   b.textContent=(j+1)+' · '+item.result;b.setAttribute('aria-pressed',String(i===j))
   b.onclick=()=>select(j);list.append(b)
  })
  const panel=$('findings');panel.replaceChildren()
  function line(title,body){
   const p=document.createElement('p'),b=document.createElement('strong')
   b.textContent=title+'  ';p.append(b,body);panel.append(p)
  }
  if(s.county){
   line((s.seconds/60)+' minutes', (s.distance/1609).toFixed(1)+' mi · '+s.impacts+' contacts · '+s.badLights+' red lights · '+s.results.length+' clips')
   line('Time recorded',Math.round(s.speeding)+' s over target · '+Math.round(s.outside)+' s outside lane · '+Math.round(s.short)+' s close following')
   if(s.final)line('Errands',s.visits+' of 3 stops completed')
   line('Judgment',s.stops+' stop or yield errors · '+s.impacts+' contacts')
   const timed=s.results.filter(a=>a.cue!=null),marked=timed.filter(a=>a.mark!=null)
   line('Anticipation',marked.length+' of '+timed.length+' scripted cues marked · '+timed.filter(a=>a.held).length+' already braking')
   line('Control',Math.round(s.moving/60)+' min moving · '+Math.round(s.wet/60)+' min on wet pavement')
   line('Consistency','Incidents in each third · '+s.thirds.join(' / '))
   if(!s.complete)line('Incomplete','Drive one mile, move for '+s.seconds/120+' minutes and encounter traffic.'+(s.final?' Complete three stops.':''))
  }
  if(e.id!=='incident')line(e.cue===null?'Expected cue':'Watch for',catalog[e.id][2])
  if(e.quiet)line('Variation','The initial cue did not develop into a conflict.')
  const scans=s.county?s:e
  line('View inputs',(scans.left||0)+' left · '+(scans.right||0)+' right · '+(scans.mirrors||0)+' mirror selections')
  if(e.recall!=null)line('Scene recall',e.recall?'Correct':'Review the recorded scene.')
  if(e.secondGap!=null)line('Second hazard',e.secondHit?'Contact':feet(e.secondGap)+' closest gap')
  line('Recognition', (e.manual?'Self-marked clip':e.mark!=null?seconds(e.mark)+' after cue':e.cue==null?'No timed cue':'Unmarked')+' · '+(s.county?(s.freeMarks||0)+' untimed marks, ungraded':(s.falseAlarms||0)+' unmatched marks this session'))
  if(e.id!=='incident')line('Brake input',e.held?'Already braking':e.brake!=null?seconds(e.brake-e.cue)+' after cue':'No brake recorded')
  const dl=document.createElement('dl')
  for(const [name,value] of metrics(e)){
   const cell=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
   dt.textContent=name;dd.textContent=value;cell.append(dt,dd);dl.append(cell)
  }
  panel.append(dl)
  const distances=[['Braking estimate at cue',e.estimate],['Gap ahead at cue',e.available],['Actual brake to stop',e.distance]].filter(([,value])=>Number.isFinite(value))
  const scale=Math.max(1,...distances.map(([,value])=>value))
  for(const [title,value] of distances){
   const track=document.createElement('div'),fill=document.createElement('span')
   track.className='distance'
   fill.style.width=100*value/scale+'%'
   track.append(fill,title+' · '+feet(value));panel.append(track)
  }
  line('Observed',describe(e))
  line('Next time',catalog[e.id][3])
  const history=readProfile()
  const attempts=history.flatMap(h=>h.attempts||[]).filter(a=>a.id===e.id)
  const late=attempts.filter(a=>a.late).length
  if(late>=2)line('Pattern',late+' of '+attempts.length+' manual attempts had a brake input more than 1.65 s after the cue. Compare an earlier response in What if.')
  const focus=e.secondHit||e.recall===false||late>=2?e.id:s.stops?'stop':s.short>s.moving*.03?'ripple':recommendation(history)
  line('Suggested practice',catalog[focus][0])
  if(s.unsaved)line('Storage','Progress could not be saved in this browser.')
  $('compare').disabled=!s.frames.some(f=>f.time>=(e.cue??e.start)&&f.time<=e.end)
  $('compare').onclick=()=>reconstruction(s,e)
  $('retryLesson').textContent=exam?'Retry drive':'Retry'
  $('varyLesson').textContent=exam?'New drive':'New variation'
  $('watch').disabled=!s.frames.some(f=>f.time>=e.start&&f.time<=e.end)
 }
 function seek(t){
  const e=s.results[index]
  at=Math.max(e.start,Math.min(e.end,t));playing=false
 }
 $('seek').oninput=()=>seek(Number($('seek').value))
 $('cueFrame').onclick=()=>seek(s.results[index].markTime??s.results[index].cue??s.results[index].start)
 $('reactionFrame').onclick=()=>{const e=s.results[index];seek(e.cue+e.response)}
 $('angle').onclick=()=>camera=({0:2,2:3,3:4,4:0})[camera]
 function jog(dir){
  const e=s.results[index],clip=s.frames.filter(f=>f.time>=e.start&&f.time<=e.end)
  const f=dir>0?clip.find(f=>f.time>at+.00001):clip.findLast(f=>f.time<at-.00001)
  seek(f?.time??(dir>0?e.end:e.start))
 }
 $('earlier').onclick=()=>jog(-1)
 $('later').onclick=()=>jog(1)
 $('playClip').onclick=()=>{
  if(at>=s.results[index].end)at=s.results[index].start
  playing=!playing
 }
 return {
  show(school,reset){
   s=school
   select(reset?0:index)
   $('report').scrollTop=0
  },
  start(){
   const e=s.results[index]
   $('seek').min=e.start;$('seek').max=e.end
   $('cueFrame').textContent=e.manual?'Your mark':'First cue'
   $('cueFrame').disabled=e.cue===null&&!e.manual
   $('reactionFrame').disabled=e.response===null
   seek((e.markTime??e.cue??e.start)-1.3);playing=true
  },
  frame(dt){
   const e=s.results[index]
   if(playing){
    at=Math.min(e.end,at+dt*.65)
    if(at===e.end)playing=false
   }
   const f=s.frames.find(f=>f.time>=at-.00001&&f.time<=e.end)||s.frames.findLast(f=>f.time<=e.end)
   const t=at-(e.cue??e.start)
   $('seek').value=at
   $('playClip').textContent=playing?'Pause':'Play'
   $('angle').textContent=['Driver','','Chase','Witness','Other vehicle'][camera]+' · K'
   $('moment').textContent=(e.manual?'Your mark · '+(at-e.markTime).toFixed(2)+' s':e.cue===null?'Approach':Math.abs(t)<.08?'FIRST CUE':(t<0?'Before cue · ':'After cue · ')+seconds(Math.abs(t)))
   $('controls').textContent=[mph(f.v)+' mph',f.brake?'Brake':f.gas?'Gas':'Coast',f.turn?'Steer':'',f.life.autoBrake?'Auto brake':'',Math.abs(f.life.guide)>.0001?'Auto steer':'',f.life.abs?'ABS':''].filter(Boolean).join(' · ')
   return {...f,life:{...f.life,camera}}
  }
 }
}
