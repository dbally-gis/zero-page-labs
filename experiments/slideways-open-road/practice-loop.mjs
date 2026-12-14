import {uk} from './driving-side.mjs'
import {chains} from './reactions.mjs'
import {sampleRun,findings,whatIf,transferDrive,transferResult,alternatives,attempt,prediction,questions,recorder,retry,summarize} from './second-chance.mjs'
import {skillFor,profileKey,skills,lessonOutcome,priority,historyOf} from './habits.mjs'
import {relative} from './network.mjs'
import {mph} from './drive.mjs'

const $=id=>document.getElementById(id)
function element(parent,tag,text){
 const node=document.createElement(tag)
 if(text!=null)node.textContent=text
 parent.append(node)
 return node
}
function compare(parent,runs){
 const base=runs[0],analysis=findings(base)
 const controls=element(parent,'div');controls.className='branchControls'
 const selector=element(controls,'select')
 selector.setAttribute('aria-label','Compare a simulated alternative')
 selector.add(new Option(runs.length>1?'Actual retry':'Recorded drive','actual'))
 const hit=base.track.find(f=>f.bumps>base.state.bumps)
 const brake=base.track.find(f=>f.brake&&(!hit||f.time<hit.time))
 if(base.inputs?.length){
  if((brake??hit)?.time-base.state.elapsed>=.5)
   selector.add(new Option(brake?'What if I braked 0.5 s earlier?':'What if I braked 0.5 s before contact?','brake'))
  if(base.state.v>=2.2352)selector.add(new Option('What if I started 5 mph slower?','speed'))
 }
 selector.hidden=selector.length<2
 const note=element(controls,'small',analysis.tip+'Sightlines are estimates. Keys record controls, never gaze.')
 const content=element(parent,'div')
 let play=trace(content,runs,analysis)
 selector.onchange=()=>{
  const copy=selector.value==='actual'?null:whatIf(base,selector.value)
  content.replaceChildren()
  note.textContent=copy?'Simulated from the first run with the same steering and weather. Traffic may react differently. No score change.':analysis.tip+'Sightlines are estimates. Keys record controls, never gaze.'
  play=trace(content,copy?[base,copy]:runs,analysis)
 }
 return ()=>play()
}
function trace(content,runs,analysis){
 const metrics=element(content,'div');metrics.className='runs'
 const canvas=element(content,'canvas');canvas.width=1440;canvas.height=448
 canvas.setAttribute('aria-label','Recorded positions seen from above. The colored vehicle is yours. Red lights show braking.')
 const ctx=canvas.getContext('2d');ctx.scale(2,2)
 const bar=element(content,'label','Time from start')
 const slider=element(bar,'input');slider.type='range';slider.min=0;slider.step=.01
 const output=element(bar,'output')
 const duration=Math.max(...runs.map(r=>r.end-r.state.elapsed))
 const origin=runs[0].state
 const hit=runs[0].track.find(p=>p.bumps>origin.bumps)
 const cue=runs[0].track.find(p=>p.cue!=null)?.cue
 slider.max=duration;slider.value=cue!=null?Math.max(0,cue-origin.elapsed):(hit?hit.time-origin.elapsed:duration)
 const events=element(content,'div');events.className='moments'
 for(const event of analysis.events){
  const jump=element(events,'button',event.name+' '+event.time.toFixed(1)+'s')
  jump.onclick=()=>{slider.value=event.time;slider.oninput()}
 }
 const colors=['#ffcb63','#66e3c3']
 const fields=runs.map(({track},i)=>{
  const panel=element(metrics,'div'),s=summarize(track)
  element(panel,'strong',(runs[i].label||(i?'Second Chance':'First attempt'))+' · '+(s.contact?'Contact at ~'+mph(s.speed)+' mph':'No contact'))
  element(panel,'div',(s.brake==null?'No braking':'Brake at '+s.brake.toFixed(2)+' s')+' · '+(isFinite(s.gap)?s.gap.toFixed(1)+' m min gap':'No gap sample'))
  return element(panel,'div')
 })
 function draw(){
  const time=Number(slider.value)
  output.textContent=time.toFixed(2)+' s'
  runs.forEach(({track,state},i)=>{
   const f=track.findLast(p=>p.time<=state.elapsed+time+.0051)||track[0]
   fields[i].textContent='At cursor · '+mph(f.v)+' mph'+(f.bumps>state.bumps?' after contact':'')+(f.brake?' · Braking':'')+(f===track.at(-1)?' · End':'')+(f.sight?' · '+f.sight:'')
   ctx.save();ctx.translate(i*366,0)
   const w=runs.length===1?720:354
   ctx.beginPath();ctx.rect(0,0,w,224);ctx.clip()
   ctx.fillStyle='#192f2f';ctx.fillRect(0,0,w,224)
   ctx.save();if(uk){ctx.translate(w,0);ctx.scale(-1,1)}
   const x=w/2,scale=5.2,center=relative(origin,f).ahead
   ctx.fillStyle='#35464a';ctx.fillRect(x-6.45*scale,0,8.6*scale,224)
   ctx.strokeStyle='#f1e4bd8c';ctx.lineWidth=1.3
   for(const lane of [-6.45,-2.15,2.15]){
    ctx.setLineDash(lane===-2.15?[9,8]:[])
    ctx.lineDashOffset=-center*scale
    ctx.beginPath();ctx.moveTo(x+scale*lane,0);ctx.lineTo(x+scale*lane,224);ctx.stroke()
   }
   ctx.setLineDash([])
   const xy=p=>{const q=relative(f,p);return [x+scale*q.side,183-q.ahead*scale]}
   ctx.beginPath()
   for(const point of track){
    if(point.time>f.time)break
    ctx.lineTo(...xy(point))
   }
   ctx.strokeStyle=colors[i];ctx.lineWidth=3;ctx.stroke()
   function shape(p,mine=false){
    const [u,v]=xy(p)
    ctx.save();ctx.translate(u,v);ctx.rotate(p.h-f.h)
    const a=mine?.96*scale:Math.max(3,p.width*scale),b=mine?2.2*scale:Math.max(3,p.length*scale)
    ctx.fillStyle=mine?colors[i]:'#fff2d2'
    ctx.fillRect(-a,-b,a*2,b*2)
    if(b>10){
     ctx.fillStyle='#162f39';ctx.fillRect(-a+2,-b*.56,a*2-4,b*.46)
     if(mine?p.brake:p.braking){ctx.fillStyle='#ff473d';ctx.fillRect(-a,b-3,2*a,4)}
    }
    ctx.restore()
   }
   for(const b of f.objects){
    shape(b)
    const [u,v]=xy(b)
    if(b.focus){
     ctx.beginPath();ctx.setLineDash([4,4]);ctx.moveTo(x,183);ctx.lineTo(u,v)
     ctx.strokeStyle=f.sight?'#ff9b64':'#86e9bc';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([])
     ctx.beginPath();ctx.arc(u,v,13,0,Math.PI*2);ctx.stroke()
    }
   }
   shape(f,true)
   ctx.fillStyle=colors[i];ctx.font='bold 12px system-ui'
   ctx.restore();ctx.fillText(i?runs[i].label?'WHAT IF':'RETRY':'FIRST',13,22)
   ctx.restore()
  })
 }
 let frame
 slider.oninput=()=>{cancelAnimationFrame(frame);draw()};draw()
 return ()=>{
  cancelAnimationFrame(frame)
  const start=performance.now()
  const step=now=>{
   if(!slider.isConnected||!$('practiceLoop').open)return
   slider.value=(now-start)/1000;draw()
   if(now-start<duration*1000)frame=requestAnimationFrame(step)
  }
  frame=requestAnimationFrame(step)
 }
}

import {mergeDrive,mergeCheck,tutor,drawRoute} from './road-tutor.mjs'
export function practiceLoop({current,enter,leave,assistance,speak}){
 let pair,coach,film,order=false
 const viewer=$('riderReplay'),seek=$('riderSeek'),play=$('riderPlay')
 $('riderBack').onclick=()=>viewer.close()
 viewer.onclose=()=>{film=null}
 function playing(on){film.play=on;play.textContent=on?'Pause':'Play'}
 play.onclick=()=>{if(+seek.value>=+seek.max)seek.value=0;playing(!film.play)}
 seek.oninput=()=>playing(false)
 function watch(frames){
  film={frames,last:performance.now()}
  seek.max=frames.at(-1).elapsed;seek.value=0
  $('riderAngle').value='bike';playing(true);viewer.showModal()
 }
 function replay(now){
  if(film.play)seek.value=+seek.value+Math.min(.1,(now-film.last)/1000)
  film.last=now
  if(+seek.value>=+seek.max)playing(false)
  const index=film.frames.findIndex(x=>x.elapsed>=+seek.value)
  const bFrame=film.frames[index]||film.frames.at(-1),aFrame=film.frames[index-1]
  let f=bFrame
  if(aFrame&&aFrame.bumps===bFrame.bumps){
   const fraction=(+seek.value-aFrame.elapsed)/(bFrame.elapsed-aFrame.elapsed)
   function blend(a,b){
    const p={...b}
    for(const key of ['x','z','u','d','h','v','steer','elapsed','look','lean']){
     if(Number.isFinite(a[key]+b[key]))p[key]=a[key]+fraction*(b[key]-a[key])
    }
    return p
   }
   f=blend(aFrame,bFrame)
   f.life=blend(aFrame.life,bFrame.life)
   f.actors=bFrame.actors.map((v,i)=>aFrame.actors[i]?.type===v.type?blend(aFrame.actors[i],v):v)
  }
  $('riderClock').textContent=f.elapsed.toFixed(1)+' s'
  const angle=$('riderAngle').value,b=f.actors.find(x=>x.type==='motorcycle')
  const bike=angle==='bike'&&b
  return {...f,observer:bike,actors:bike?f.actors.filter(x=>x!==b):f.actors,
   preview:!bike&&angle!=='seat'?{height:13,distance:7,side:3,pan:0,aim:1}:null,
   life:{...f.life,camera:angle==='seat'?0:2,look:angle==='seat'?f.life.look:0}}
 }
 function startPair(){
  order=!order;pair={runs:[],modes:order?['on','off']:['off','on']}
  runPair()
 }
 function runPair(){
  const mode=pair.modes[pair.runs.length]
  pair.check=mergeCheck();pair.frames=[]
  begin(mergeDrive(mode),1,false)
  panel('BLIND SPOT　 /　 '+(pair.runs.length+1)+' OF 2　 /　 WARNINGS '+mode.toUpperCase(),
   'Move one lane right when clear','Cruise is set to 34 mph. Check mirrors (C), signal ('+(uk?'Z':'X')+'), check your shoulder ('+(uk?'Q':'E')+') and steer with the arrows. Settle in the lane for one second. You have 12 seconds. '+(mode==='on'?'Warning lights enabled for this run. Sound and rumble follow your settings.':''),done,'question')
  button('Start drive',close)
 }
 function pairReport(g){
  const result=pair.check.result(g)
  pair.runs.push({...result,frames:pair.frames})
  if(pair.runs.length<2){
   panel('BLIND SPOT　 /　 HALF WAY','Repeat the same approach','The traffic and starting speed are identical. Only the warnings change.',done,'question')
   button('Second drive',runPair)
   return
  }
  panel('BLIND SPOT　 /　 RECALL','Who was alongside at the start?','Choose what you remember.',done,'question')
  for(const name of ['A van','A motorcycle','Nobody'])button(name,()=>pairReview(name==='A motorcycle'))
 }
 function pairReview(correct){
  panel('BLIND SPOT　 /　 BOTH DRIVES',correct?'You spotted the motorcycle.':'A motorcycle was alongside.',
   'Check again just before moving. This exercise counts a mirror view within 5 seconds and a shoulder check within 3. Familiarity can help on the second run.',done)
  for(const r of pair.runs){
   const row=element(body,'div');row.className='record'
   const col=element(row,'div')
   element(col,'b','Warnings '+r.mode+' · '+r.reason)
   element(col,'p',r.time?'Moved at '+r.time.toFixed(1)+' s · '+['mirror','signal','check'].map(k=>(k==='check'?'shoulder':k)+(r[k]?' ✓':' —')).join(' · '):'No lane change started')
   if(!r.complete&&!r.unsafe&&r.time)element(col,'small','Use a short steering input, then ease back to straighten up.')
   button('Watch from bike',()=>watch(r.frames),row)
  }
  element(body,'small','Checks reflect control inputs, not eye tracking. Practice only. Your coach history is unchanged.')
  button('Reverse order',startPair);button('Finish',done)
 }
 $('mergePair').onclick=startPair
 function route(){
  if(!coach?.path.length)return
  const s=coach.stats,next=coach.advice()
  const c=element(body,'canvas');c.width=640;c.height=130;c.setAttribute('aria-label','Route with recent observations and speed over time')
  drawRoute(c.getContext('2d'),coach,uk)
  element(body,'p',coach.events.slice(-4).map((p,j)=>(j+1)+' · '+Math.floor(p.t)+'s '+p.name).join('　')||'This drive · Route and speed')
  element(body,'p','Lane warnings '+s.departures+' · Strong brake inputs '+s.brakes+' · Mirror views '+s.mirrors+' · Side looks '+s.looks)
  element(body,'p','Contacts '+current().bumps+' · Close calls '+current().roam.near+' · Clear encounters '+s.clean+' · '+(s.following?'Under 1.5 s for '+Math.round(s.tight/s.following*100)+'% of tracked following time':'No following sample yet'))
  element(body,'small','Simulation estimates while moving. Y expands mirrors. View commands do not establish where you looked.')
  if(next==='merge')button('Practise lane changes',startPair)
  if(next==='space')button('Practise spacing',()=>tryTransfer('space'))
 }
 const dialog=$('practiceLoop'),body=$('loopContent'),actions=$('loopActions')
 let transfer,serial=0
 let log=[],saved=true,record,drill,first,quiz,exit,session,trialEnd
 try{log=historyOf(localStorage.getItem(profileKey))}catch{saved=false}
 function persist(){
  try{localStorage.setItem(profileKey,JSON.stringify(log));saved=true}catch{saved=false}
 }
 function learn(event){
  if(!event)return
  log=[...log,event].slice(-24)
  persist()
  current().roam.focus=priority(log)?.skill
 }
 function close(){dialog.close()}
 function panel(label,title,copy,back,layout='report'){
  body.replaceChildren();actions.replaceChildren()
  dialog.dataset.layout=layout
  dialog.setAttribute('aria-label',title)
  $('loopLabel').textContent=label;$('loopTitle').textContent=title;$('loopCopy').textContent=copy
  exit=back
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  queueMicrotask(()=>{if(dialog.open)(actions.querySelector('button')||body.querySelector('button')||$('loopTitle')).focus({preventScroll:true})})
 }
 function button(text,click,parent=actions){
  const b=element(parent,'button',text);b.onclick=click
 }
 $('loopExit').onclick=()=>exit()
 dialog.oncancel=e=>{e.preventDefault();exit()}
 function done(){
  close()
  pair=transfer=drill=quiz=first=null
  if(session?.g.roam)session.g.roam.focus=priority(log)?.skill
  const restore=session;session=null
  leave(restore)
 }
 function begin(state,weather,wipers){
  close()
  const original=enter(state,weather,wipers)
  session??=original
  drill=attempt(state)
 }
 let scene=0
 function next(){
  quiz=prediction(scene)
  scene=(scene+1)%questions.length
  first=null
  begin(quiz.g,1,false)
 }
 function ask(){
  const [,,answer,reason]=questions[quiz.index]
  panel('SPOT THE DANGER　 /　 '+(quiz.index+1)+' OF '+questions.length,'What could happen next?','',done,'question')
  const choices=element(body,'div');choices.className='answers'
  const answers=[answer,...alternatives[quiz.index]]
  const rotate=(quiz.index*2+1)%3
  for(const choice of [...answers.slice(rotate),...answers.slice(0,rotate)]){
   button(choice,()=>{
    quiz.correct=choice===answer
    quiz.reason=reason
    panel('SPOT THE DANGER',quiz.correct?'You spotted the risk.':'Watch for this instead.',reason+' Take the wheel and respond with the arrow keys.',done,'question')
    button('Continue driving',close)
   },choices)
  }
 }
 function again(){
  const state=retry(first)
  const settings=quiz?{weather:1,wipers:false}:first
  begin(state,settings.weather,settings.wipers)
  trialEnd=first.end
  panel('SECOND CHANCE　 /　 LIVE CONTROLS','Take the wheel again',mph(state.v)+' mph · '+(first.end-state.elapsed).toFixed(1)+' seconds to the original endpoint. Use the arrow keys to steer, brake or accelerate.',done,'question')
  button('Start driving',close)
 }
 function tryTransfer(skill){
  const from=current().edge
  first=quiz=null
  transfer=transferDrive(skill,from,serial++)
  begin(transfer.g,transfer.weather,false)
  panel('NEW ROAD　 /　 NO PROMPTS',transfer.road,'You are already moving at '+mph(transfer.g.v)+' mph. Use the arrow keys. Watch how the traffic responds and brake when needed.',done,'question')
  button('Take the wheel',close)
 }
 function transferReview(run,isRetry){
  const {skill,road}=transfer
  const {timing,result}=transferResult(run)
  const [,hint]=chains[skill]
  if(!isRetry)learn({skill,result})
  first??={...run,skill,weather:transfer.weather,wipers:false}
  const title={clear:'You left room',contact:'Contact recorded',close:'A close pass',miss:'Review your approach'}[result]
  panel('NEW ROAD　 /　 '+road.toUpperCase(),title,timing+' '+hint,done)
  const play=compare(body,isRetry?[first,run]:[run])
  element(body,'small','Estimated gaps in this simulation. Only the first attempt on each new road counts toward your coach history.')
  button('Different road',()=>tryTransfer(skill))
  button('Try again',again);button('Watch path',play);button('Finish',done)
 }
 function report(){
  const run=drill.finish(),isRetry=!!first
  if(transfer)return transferReview(run,isRetry)
  const runs=isRetry?[first,run]:[run]
  first??=run
  const s=summarize(run.track)
  if(quiz&&!isRetry)learn(lessonOutcome(questions[quiz.index][0],quiz.correct,s))
  const title=s.contact?'Contact recorded':s.gap<1.1?'A close pass':'No contact in this window'
  const before=summarize(first.track)
  let tip=quiz?quiz.reason:skills[first.skill]?.[1]
  if(isRetry){
   if(before.brake!=null&&s.brake!=null&&Math.abs(before.brake-s.brake)>.01)
    tip='You braked '+Math.abs(before.brake-s.brake).toFixed(2)+' seconds '+(before.brake>s.brake?'earlier.':'later.')
   else if(before.contact&&!s.contact)tip='You avoided the original contact.'+(Math.abs(run.track.at(-1).v)<.3?' You came to a stop.':'')
  }
  panel(isRetry?'SECOND CHANCE　 /　 MATCHED TIMELINE':'SPOT THE DANGER　 /　 '+(quiz.correct?'CORRECT PREDICTION':'REVIEW'),title,tip||'Compare the timing of your brake input and the space you left.',done)
  const play=compare(body,runs)
  element(body,'small','Schematic view · Estimated gaps to nearby road users and obstacles. '+(isRetry?'Both clocks start together. The shorter run holds its last frame.':'Red lights show braking.'))
  button('Try again',again);button(isRetry?'Watch both paths':'Watch path',play)
  const skill=quiz?skillFor(questions[quiz.index][0]):first.skill
  if(skill)button('Try a new road',()=>tryTransfer(skill))
  if(quiz)button('Next scene',next)
  button(quiz?'Back to menu':'Return to drive',done)
 }
 function pause(){
  panel('PRACTICE PAUSED','Ready when you are','Your original drive is saved in this session.',done,'question')
  button('Resume',close);button('Leave practice',done)
 }
 $('traceDemo').onclick=()=>{
  const run=sampleRun()
  panel('REPLAY DEMO　 /　 CROSSING','What if I braked earlier?',
   'A car slows for two pedestrians. The driver behind brakes late. Choose another approach to see what changes.',close)
  const play=compare(body,[run])
  const select=body.querySelector('select')
  select.value='brake';select.onchange()
  element(body,'small','The line to the pedestrian turns green when the view clears. This example leaves your coach record unchanged.')
  button('Watch both paths',play);button('Finish',close)
 }
 $('newRoad').onclick=()=>{
  panel('NEW ROAD　 /　 NO PROMPTS','Choose a skill','A ten-second drive with no hints. Watch the traffic ahead and decide when to react.',close,'question')
  const choices=element(body,'div');choices.className='answers'
  for(const [skill,[title]] of Object.entries(skills))button(title,()=>tryTransfer(skill),choices)
  button('Back',close)
 }
 $('predictRoad').onclick=next
 $('chanceRoad').onclick=()=>{if(record?.latest){first=record.latest;again()}}
 $('coachRoad').onclick=()=>{
  const focus=priority(log)
  panel('PERSONAL COACH　 /　 JUST DRIVE',focus?skills[focus.skill][0]:'Building your driving history',focus?skills[focus.skill][1]+' Similar encounters will appear more often where conditions allow.':'Two recent misses in the same skill can change what you encounter. Spot the Danger also contributes.',close)
  route()
  for(const [key,[name]] of Object.entries(skills)){
   const items=log.filter(x=>x.skill===key).slice(-6)
   const row=element(body,'div');row.className='record'
   element(row,'b',name);element(row,'span',items.length?items.filter(x=>x.result!=='clear').length+' to review / '+items.length:'No observations')
  }
  const strength=Object.keys(skills).find(k=>{
   const last=log.filter(x=>x.skill===k).slice(-3)
   return last.length===3&&last.every(x=>x.result==='clear')
  })
  if(strength)element(body,'p','Recent strength · '+skills[strength][0]+' — three clear encounters in a row.')
  element(body,'small','Counts contacts, close calls and missed predictions. '+(saved?'Last 24 outcomes on this device only.':'Device storage unavailable. This session only.'))
  button('Try a new road',()=>tryTransfer(focus?.skill||log.at(-1)?.skill||'space'))
  button('Back to pause',close)
  if(log.length)button('Erase coach history',()=>{if(!confirm('Erase your personal coach history in this browser?'))return;log=[];persist();delete current().roam.focus;close()})
 }
 return {
  get active(){return !!drill},get open(){return dialog.open},pause,
  replay,start(g){coach=tutor();record=recorder(g);g.roam.focus=priority(log)?.skill},
  menu(){
   $('chanceRoad').disabled=!record?.latest
   $('chanceRoad').textContent=record?.latest?'Second Chance ↗':'Retry after a close call'
  },
  hud(g){
   if(pair){
    $('destination').textContent='Warnings '+g.pair+' · '+Math.ceil(Math.max(0,12-g.elapsed-1e-7))+' s'
    $('cue').textContent='Move one lane right when clear'
   }else if(drill){
    $('destination').textContent=transfer?transfer.road:first?'Second Chance':'Spot the Danger'
    $('cue').textContent=transfer?'No prompts · Drive independently':first?'Drive the same approach again':quiz.asked?'Take the wheel · ↓ Brake':'Scan ahead · The scene will pause'
   }else if(assistance()!=='off'&&coach?.tip(g.elapsed))$('cue').textContent=coach.tip(g.elapsed)
   else if(record?.latest&&g.elapsed-record.latest.end<9)$('cue').textContent='Space → Second Chance · Retry this approach'
  },
  step(g,input,dt,weather,wipers){
   if(!drill){
    const previous=record.latest
    const result=record.tick(input,dt)
    coach.tick(g,input,result,speak)
    learn(result)
    if(previous!==record.latest)Object.assign(record.latest,{weather,wipers,skill:result?.skill})
    return false
   }
   if(quiz&&!first&&!quiz.asked)input={...input,gas:g.v<13,brake:false,reverse:false,turn:0}
   drill.tick(input,dt)
   if(pair){
    pair.check.tick(g,input,dt)
    const f=g.history.at(-1)
    if(f&&pair.frames.at(-1)!==f)pair.frames.push(f)
    if(g.elapsed>=12-1e-8&&(!drill.hitAt||g.elapsed-drill.hitAt>4.3)){pairReport(g);return true}
    return false
   }
   if(quiz&&!first&&!quiz.asked&&g.elapsed>=quiz.freeze){quiz.asked=true;drill=attempt(g);ask();return true}
   const end=transfer?10:first?trialEnd+(quiz?0:1.6):8.5
   if(g.elapsed+1e-8>=end&&(!drill.hitAt||g.elapsed-drill.hitAt>=(g.life.impact?.serious?4.3:1.7))){
    report();return true
   }
   return false
  }
 }
}
