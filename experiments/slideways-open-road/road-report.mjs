import {X} from './roadcraft.mjs'
import {examSummary,skillRows} from './examiner.mjs'
import {pathChart} from './maneuvers.mjs'
import {fleet} from './town.mjs'
import {readProfile,planPractice} from './coach.mjs'
const $=id=>document.getElementById(id)
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function button(host,caption,click){
 const b=document.createElement('button');b.textContent=caption;b.onclick=click;host.append(b)
 return b
}
function overhead(s){
 const panel=$('journey'),e=s.results[0],frames=s.frames
 const near=frames.reduce((a,b)=>Math.abs(a.time-e.closest)<Math.abs(b.time-e.closest)?a:b)
 const coords=p=>(p.x-X).toFixed(2)+','+p.z.toFixed(2)
 function rect(p,color,w,l){
  const x=p.x-X,z=p.z
  return '<rect x="'+(x-w/2)+'" y="'+(z-l/2)+'" width="'+w+'" height="'+l+'" rx=".32" fill="'+color+'" transform="rotate('+(p.h*180/Math.PI)+' '+x+' '+z+')"/>'
 }
 let shapes='<rect x="-8" y="-28" width="16" height="56" fill="#425058"/><rect x="-25" y="-8" width="50" height="16" fill="#425058"/>'
 shapes+='<path d="M0 -28 V-8 M0 8 V28 M-25 0 H-8 M8 0 H25" stroke="#eaba54" stroke-width=".19"/>'
 shapes+='<polyline points="'+frames.map(coords).join(' ')+'" fill="none" stroke="#5eedc8" stroke-width=".45"/>'
 for(const b of near.actors)shapes+=rect(b,'#ff9a65',b.w,b.l)
 panel.hidden=false
 panel.innerHTML='<strong>Closest approach · '+near.time.toFixed(1)+' s</strong><svg role="img" aria-label="Your path and traffic at closest approach" height="220" viewBox="-24 -20 48 48">'+shapes+rect(near,'#6effd5',1.92,4.3)+'</svg>Mint · your path　Orange · other road users'
}
export function practiceRows(s,line){
 const rows=skillRows(s,s.previous||[])
 $('targetPractice').hidden=!rows.length||!!s.book
 if(!rows.length||s.book)return
 line('Progress','Previous five sessions → this run’s successful checks')
 for(const [skill,prior,current] of rows)line(skill,prior+' → '+current)
 $('targetPractice').textContent='5 min · '+planPractice(readProfile()).skill
}
export function roadReport(s,line,jump){
 const book=s.book,list=$('reviewList'),target=$('journey')
 list.hidden=false;list.replaceChildren();target.hidden=true
 $('watch').disabled=!s.frames.length
 $('compare').hidden=true
 $('targetPractice').hidden=true
 $('retryLesson').textContent=book?'Restart exam':'Retry'
 $('varyLesson').textContent=book?'New exam':'New run'
 $('nextTask').hidden=!book||examSummary(book).finished
 $('printDrive').hidden=!book
 if(book){
  const {totals,finished,result}=examSummary(book)
  $('summary').textContent=result
  $('verdict').textContent='MOCK EXAM / '+book.minutes+' MIN · '+clock(book.spent)
  for(const [index,part] of book.parts.entries()){
   const title=(index+1)+' · '+part.assignment
   line(title,clock(part.time)+' · '+(part.complete?'Completed':'Incomplete'))
   button(list,title,()=>jump(part,0,0))
   for(const note of part.notes){
    const time=note.at??0
    const clip=note.clip??part.results.findIndex(e=>e.start<=time&&time<=e.end)
    const label=note.level+' · '+clock(time)+' · '+note.text
    if(clip<0)line(note.level,note.text)
    else button($('findings'),label,()=>jump(part,clip,time))
   }
  }
  if(!finished)$('nextTask').textContent='Continue · '+(book.parts.length+1)+' of '+book.tasks.length
  line('Conditions',fleet[book.vehicle].name+' · '+({1:'Midday',2:'Rain',4:'Golden hour'})[book.weather]+' on the road')
  line('Faults',totals.Critical+' critical · '+totals.Serious+' serious · '+totals.Minor+' minor')
  line('Practice target','Finish each task with no serious or critical faults and fewer than five minor faults. Simulated exercise only. No licensing result.')
  if(s.county){
   line('County route',s.visits+' / '+s.route.length+' stops · '+Math.round(s.moving)+' s moving')
   s.results.forEach((e,i)=>button($('findings'),'Clip '+(i+1)+' · '+(e.subject||e.id),()=>jump(s,i,e.start)))
  }
  if(s.yard)pathChart(target,s,fleet[s.frames[0].vehicle].wheelbase)
 }else{
  $('summary').textContent=s.results[0].subject
  $('verdict').textContent='ROADCRAFT / '+(s.complete?s.results[0].result.toUpperCase():'INCOMPLETE')
  for(const n of s.notes)button($('findings'),n.level+' · '+clock(n.at)+' · '+n.text,()=>jump(s,0,n.at))
 }
 if(s.road){
  const e=s.results[0]
  if(!s.road.high){
   overhead(s)
   line('Time waiting',(s.waited||0).toFixed(1)+' s near the intersection')
  }else{
   line('Merge speed',s.entry==null?'No merge':Math.round(s.entry*2.237)+' mph')
   line('Lane changes',s.checks+' of '+s.changes+' with a recent shoulder input')
   line('Route',s.missed+' missed exits · '+s.short.toFixed(1)+' s following under one second')
  }
  if(Number.isFinite(e.gap)){
   line('Estimated clearance',Math.max(0,e.gap).toFixed(2)+' m · '+e.other+' · approximate body outlines')
   button(list,'Closest approach',()=>jump(s,0,e.closest))
  }
  line('View inputs',(s.mirrors||0)+' mirror · '+(s.left||0)+' left · '+(s.right||0)+' right')
  if(!book)practiceRows(s,line)
 }
}
