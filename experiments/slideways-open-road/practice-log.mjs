import {skills,readProfile,tally,planPractice} from './coach.mjs'
import {reviewAt,sets} from './anticipation.mjs'

const ratio=([ok,total])=>total?ok+' / '+total:'—'
export function practiceLog(history,now=Date.now()){
 const rows=[]
 for(const skill of Object.keys(skills)){
  const entries=history.filter(h=>h[skill]?.[1])
  if(!entries.length)continue
  const solo=entries.filter(h=>h.support==='independent')
  const n=Math.min(3,Math.floor(solo.length/2))
  const recent=tally(entries.slice(-5),skill)
  const date=sets[skill]?reviewAt(entries.at(-1).date,...recent):null
  const earlier=tally(solo.slice(0,n),skill),latest=tally(solo.slice(-n),skill)
  rows.push([skill,ratio(tally(entries.filter(h=>h.support==='coached'),skill)),ratio(tally(solo,skill)),
   n?ratio(earlier)+' → '+ratio(latest):'—',date==null?'—':date<=now?'Due now':new Date(date).toLocaleDateString()])
 }
 return {rows,plan:planPractice(history,now),today:history.some(h=>h.daily&&new Date(h.date).toDateString()===new Date(now).toDateString())}
}
export function openLog(launch){
 const dialog=document.createElement('dialog')
 dialog.id='progressLab';document.body.append(dialog)
 const {rows,plan,today}=practiceLog(readProfile())
 dialog.innerHTML=`<small>CEDAR COUNTY &nbsp; / &nbsp; ${new Date().toLocaleDateString()}</small>
 <h2>Personal driving instructor</h2>
 <p>Today’s five minutes · <strong>${plan.skill}</strong> · ${today?'Completed':'Ready'}</p>
 <p>${plan.reason} Practice in traffic or try a single related scene without hints.</p>
 <div><button>Start 5 min</button><button>Try another scene</button><button>Print</button><button>Close</button></div>
 ${rows.length?`<table><thead><tr><th>Skill</th><th>Coached</th><th>Independent</th><th>First → recent</th><th>Review</th></tr></thead>
 <tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table>`:'<p>Finish a lesson to record your first checks here.</p>'}
 <p>Checks met / observed · First and latest groups of up to three independent drives. Older drives without coaching labels only inform scheduling. Review after two days for missed checks or seven for clean runs in the practice rotation.</p>
 <small>Last 60 saved sessions on this browser · Practice estimates only</small>`
 const [go,trial,print,close]=dialog.querySelectorAll('button')
 go.onclick=()=>{dialog.close();launch({session:'focus'})}
 trial.onclick=()=>{dialog.close();launch({session:'practice',lesson:plan.pool[0]})}
 print.onclick=()=>window.print();close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
}
