import {axis} from './driving-side.mjs'
import {courses,nextStudy,quizCheck} from './academy.mjs'
import {readProfile} from './coach.mjs'
import {relative} from './network.mjs'
import {lessons} from './instructor.mjs'
const $=id=>document.getElementById(id)
export function academy(menu){
 const list=$('courses'),history=readProfile()
 list.replaceChildren()
 courses.forEach(([name,...ids],i)=>{
  const {choice,complete,reason}=nextStudy(history,ids)
  const b=document.createElement('button')
  for(const [tag,value] of [['em',String(i+1).padStart(2,'0')],['strong',name],['span',complete+' / '+ids.length],['small',(lessons[choice]?.[0]||'30 minutes')+' · '+reason]]){
   const text=document.createElement(tag);text.textContent=value;b.append(text)
  }
  b.onclick=()=>{
   $('academy').close()
   $('session').value=choice==='final'?'final':'instruction'
   if(choice!=='final')$('lesson').value=choice
   $('support').value='0';menu();$('go').focus()
  }
  list.append(b)
 })
 $('academy').showModal()
}
function diagram(q){
 const canvas=$('memoryMap'),c=canvas.getContext('2d')
 canvas.hidden=false
 const r=relative(q.frame,q.target)
 const scale=Math.min(23,235/Math.max(1,Math.abs(r.ahead)),78/Math.max(1,Math.abs(r.side)))
 c.fillStyle='#091b20';c.fillRect(0,0,640,230)
 c.strokeStyle='#335057';c.setLineDash([6,5])
 for(const y of [-2,2]){
  c.beginPath();c.moveTo(0,115+y*scale);c.lineTo(640,115+y*scale);c.stroke()
 }
 c.setLineDash([])
 c.fillStyle='#ffca67';c.fillRect(320-2*scale,115-scale,4*scale,2*scale)
 c.font='bold 17px system-ui';c.textAlign='center'
 c.fillText('YOU  →',320,115+scale+22)
 const x=320+r.ahead*scale,y=115+axis*r.side*scale
 c.fillStyle=q.target.paint?'#'+q.target.paint.toString(16):'#62e8cf';c.beginPath();c.arc(x,y,8,0,2*Math.PI);c.fill()
 c.fillStyle='#62e8cf'
 c.fillText(q.target.type.toUpperCase(),x,y+(y>170?-18:26))
}
export function freeze(s,held,stop){
 const q=quizCheck(s)
 if(!q)return false
 stop();held.clear()
 const dialog=$('recall'),answers=$('answers'),resume=$('resumeQuiz')
 $('question').textContent=q.prompt;answers.replaceChildren()
 $('memoryMap').hidden=resume.hidden=true;$('skipQuiz').hidden=false
 $('reveal').textContent='Choose what you remember. The drive will stay paused.'
 q.options.forEach((option,i)=>{
  const b=document.createElement('button')
  b.textContent=option
  b.onclick=()=>{
   s.event.recall=i===q.answer
   for(const button of answers.children)button.disabled=true
   answers.children[q.answer].className='correct'
   if(!s.event.recall)b.className='wrong'
   $('reveal').textContent=(s.event.recall?'Correct. ':'Review the recorded positions. ')+q.detail
   diagram(q);resume.hidden=false;$('skipQuiz').hidden=true;resume.focus()
  }
  answers.append(b)
 })
 $('skipQuiz').onclick=resume.onclick=()=>dialog.close()
 dialog.showModal()
 return true
}
