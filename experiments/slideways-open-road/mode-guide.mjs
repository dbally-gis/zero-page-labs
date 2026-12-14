import {lessons} from './instructor.mjs'
import {drills as encounters} from './living.mjs'
import {drillsLow} from './maneuvers.mjs'
import {turns} from './roadcraft.mjs'
import {challenges} from './pressure.mjs'
import {uk,direction} from './driving-side.mjs'

import {topics,describe,makeSearch} from './guide-topics.mjs'
import {readProfile,recommendation} from './coach.mjs'
export const modes={
 drive:['Just Drive','Starts immediately','Drive as long as you like. Weather changes and hazards arrive without warning.','Traffic · Wildlife · Changing weather'],
 predict:['Spot the Danger','Starts a prediction quiz','Watch a short scene. When it pauses, choose what might happen next and see which clue mattered.','Watch · Predict · Review'],
 school:['Driving Lessons','Choose a lesson','Work on one situation at a time. Choose live hints or get feedback after you finish.','Deer · Distracted drivers · Snow'],
 challenges:['Practice Scenarios','Choose a scenario','Pick a skill to repeat without a full trip. Try backing out between parked cars or joining a fast freeway.','Parking lot · Blind spots · Turns'],
 exam:['Test Yourself','Choose an exam','Follow the route without coaching. Review your driving afterward or print your results.','10 min town · 20 min mixed · 30 min circuit'],
 free:['Free Roam','Starts free roam','Pick your own destination and run errands. Pause to change cars or choose the weather.','Map · Destinations · Garage'],
 mayhem:['Mayhem','Starts a 90-second arcade round','Smash crates, barrels and wrecks in a closed scrapyard. Chain hits for points. Your driving record stays separate.','Boost · Combos · High score'],
 tools:['Controls & demos','Open settings','Find the keys, adjust driving aids or watch a demonstration.','Settings · Replays · Progress']
}
const shortcut=(group,button,title,detail,tags='')=>({group,id:button,button,title,detail,tags})
const course=(group,session,title,detail,options={})=>({group,id:session+(options.minutes||''),session,title,detail,...options})
export const sections={trailing:'Anticipation',ball:'Hazard perception',dismissal:'County environments',peek:'Intersections and rail',crest:'Visibility and weather',shoulder:'Observation and compound hazards',text:'Distracted drivers',tail:'Defensive driving',tire:'Vehicle control'}
const tags={trailing:'animals ducks wildlife',undercar:'animals wildlife',leash:'animals dogs pedestrian',fawn:'animals wildlife deer',dusk:'animals wildlife deer',escape:'animals wildlife',hidden:'pedestrians',ball:'children kids',dismissal:'children kids',mist:'weather fog',wet:'weather rain',spray:'weather rain',blind:'shoulder check',shoulder:'blind spot merge'}
function lessonList(){
 let section
 return Object.entries(lessons).map(([id,[title,,detail]])=>{
  if(sections[id])section=sections[id]
  return course('school','instruction',title,detail,{id:'lesson-'+id,lesson:id,section,tags:tags[id]})
 })
}
function drills(session,section,source){
 return Object.entries(source).filter(([key])=>key!=='market').map(([key,[title,detail]])=>
  course('challenges',session,title,detail,{section,id:session+'-'+key,variant:key}))
}
export const activities=[
 shortcut('drive','roll','Just Drive',modes.drive[2],'animals rain wildlife random traffic'),
 shortcut('predict','predictRoad','What happens next?',modes.predict[2],'quiz clues'),
 course('school','focus','My practice · 5 min','Practice skills picked from your recent drives.'),
 shortcut('school','uncertainLab','Expect the Unexpected','React to a surprise scene. A clue may lead to danger or pass harmlessly.','uncertainty mixed hazards'),
 shortcut('school','instructorLab','Personal driving instructor','See your progress, print a report or start today’s five minutes.','daily history'),
 ...lessonList(),
 shortcut('challenges','surroundLab','360° View','Drive with a live overhead camera. Back into a bay or watch a passing cyclist disappear from your mirrors.','top down birds eye backup camera blind spots kids parking surround'),
 shortcut('challenges','spaceLab','Know Your Car','Estimate bumper and side clearance. Stop at a line and thread narrow gates.','space width'),
 shortcut('challenges','visibilityLab','The Invisible World','Drive, lean and adjust the mirrors. Reveal blind spots from above.','visibility shoulder check'),
 shortcut('challenges','lotRoad','Parking Lot Free Drive','Back out, watch for pedestrians and carts, then find a space.','children cars reverse'),
 shortcut('challenges','parkRoad','Quick backing drill','Reverse out of a market parking space with crossing traffic.','parking lot carts children'),
 shortcut('challenges','mergePair','Blind spot comparison','Try the same merge with warnings on and off.','shoulder mirrors'),
 course('challenges','freeway','Freeway merges','Join traffic on I-17 and find your exit.'),
 shortcut('challenges','newRoad','New road','Choose a skill for a ten-second drive without hints.'),
 shortcut('challenges','challengesRoad','Challenge settings','Choose a parking lot, change camera and alert settings, or find other drills.','mirrors'),
 ...drills('yard','Low-speed maneuvers',drillsLow),
 ...drills('turns','Turning at intersections',turns),
 ...drills('pressure','Under pressure · Drive twice',challenges),
 ...Object.entries(encounters).map(([scenario,[title,,detail]])=>({
  group:'challenges',id:'hazard-'+scenario,scenario,title,detail,section:'Hazard drills',
  tags:['deer','duck','squirrel','raccoon','opossum','armadillo','dog'].includes(scenario)?'animals wildlife':''
 })),
 ...['Town streets','Town and freeway','Full circuit'].map((title,i)=>course('exam','mock',title+' · '+(i+1)*10+' min','Take a timed mock exam and review the results.',{minutes:(i+1)*10})),
 course('exam','county','County exam · 20 min','Choose your own route. Drive manually without hints.'),
 course('exam','final','Independent drive · 30 min','Complete three errands, then drive independently.'),
 shortcut('free','exploreRoad','Free Roam',modes.free[2],'open world garage map destinations free drive'),
 course('free','saturday','Saturday morning','Complete a four-stop errand run.'),
 shortcut('mayhem','mayhemRoad','Breakers Yard · 90 sec',modes.mayhem[2],'demolition arcade destruction'),
 shortcut('tools','extras','Controls & demos','See keyboard controls, adjust alerts or preview collision effects.','crash animals sound keyboard aids'),
 shortcut('tools','openRoom','Cockpit settings','Adjust your view, steering wheel, sound and camera.'),
 shortcut('tools','aidDemo','Driver warnings','Preview lane departure and blind spot indicators.','assist mirrors'),
 shortcut('tools','traceDemo','What if I braked earlier?','Compare two approaches to a pedestrian crossing in a replay.'),
 shortcut('tools','flockDemo','Blackbird swarm','Watch the flock from the driver’s seat.','birds ravens animals wildlife'),
 shortcut('tools','compareGraphics','Compare graphics','Inspect the scenery at different quality levels.','ultra cinematic'),
 shortcut('tools','myProgress','My progress','Review your driving history and choose what to work on next.')
]
export const matches=makeSearch(activities,modes)
export function activityURL(item,after=false){
 const params=new URLSearchParams({mode:'guide',activity:item.id,side:uk?'uk':'us'})
 if(item.lesson&&after)params.set('feedback','after')
 return './drive.html?'+params
}
const actions={surroundLab:'Start 360° View',instructorLab:'View practice log',visibilityLab:'Explore sight lines',spaceLab:'Enter practice yard',uncertainLab:'Start surprise',extras:'Open controls',openRoom:'Open settings',myProgress:'See progress',challengesRoad:'Open challenge settings',newRoad:'Choose a skill',aidDemo:'Preview warnings',traceDemo:'Open replay',compareGraphics:'Compare graphics',flockDemo:'Watch demo',predictRoad:'Start quiz',mayhemRoad:'Start arcade'}
const firstSteps=['hazard-queue','surroundLab','lesson-ball','lesson-stop','predictRoad','extras']
export function mountGuide(launch){
 const home=document.getElementById('driveHome')
 const preview=document.createElement('aside')
 preview.className='routePreview'
 preview.innerHTML=`<div class="guideShortcuts"><button class="findDrive">Browse by topic <span>10 topics ›</span></button>
 <button class="searchDrive">Search all activities</button></div>
 <div class="routeInfo"><small></small><strong></strong><p></p><span></span></div>
 <button class="firstDrive"></button>`
 home.append(preview)
 const dialog=document.createElement('dialog')
 dialog.id='modeGuide'
 dialog.setAttribute('aria-labelledby','guideHeading')
 dialog.innerHTML=`<div class="guideHead"><h2 id="guideHeading">Find a drive</h2>
 <input type="search" aria-label="Search all activities" placeholder="Try parking, icy roads or lane changes…" autofocus>
 <button aria-label="Close guide">×</button></div>
 <div class="guideNav"><button>Start here</button><button>Browse by topic</button><button>Compare modes</button><button>All activities</button></div>
 <div class="guideBody"><div class="guideFilters"></div><div class="guideMain"><div role="status"></div><div class="guideResults"></div></div>
 <section class="guideDetail" aria-label="Activity preview"></section></div>`
 document.body.append(dialog)
 const el=s=>dialog.querySelector(s)
 const input=el('input'),results=el('.guideResults'),filters=el('.guideFilters'),detail=el('.guideDetail')
 const nav=el('.guideNav').children
 let page=0,group='',topic=null,current=null,history=[]
 const lookup=id=>activities.find(a=>a.id===id)
 const local=s=>launch?s:direction(s)
 function add(parent,tag,text,cls){
  const child=document.createElement(tag)
  child.textContent=text
  if(cls)child.className=cls
  parent.append(child)
  return child
 }
 function launchLink(item,label,after=false){
  const link=add(detail,launch?'button':'a',label,after?'secondaryStart':'startDrive')
  if(launch)link.onclick=()=>{
   dialog.close()
   launch(after?{...item,session:'practice'}:item)
  }
  else link.href=activityURL(item,after)
 }
 function select(item,row){
  current?.setAttribute('aria-pressed','false')
  row.setAttribute('aria-pressed','true');current=row
  const {title,original,areas,level,time}=describe(item)
  detail.replaceChildren()
  add(detail,'small',modes[item.group][0])
  add(detail,'h3',local(title))
  if(original)add(detail,'em',local(original))
  add(detail,'div',level+'  ·  '+time,'guideMeta')
  add(detail,'p',local(item.detail))
  const area=topic||areas[0]
  if(area||item.group==='exam'||item.id==='focus'||item.id==='predictRoad'||item.id==='newRoad'){
   add(detail,'small','Skills to practice')
   add(detail,'p',area?.skills||(item.group==='exam'?'Observation · Road position · Independent decisions':item.id==='focus'?'Skills from your recent drives':'Scanning · Anticipation · Reaction time'))
  }
  if(item.lesson){
   add(detail,'p','Start in motion. ↑ Gas · ↓ Brake · ← → Steer · F Mark a hazard · ? Controls','guideKeys')
   launchLink(item,'Start with coaching')
   launchLink(item,'Practice without hints',true)
  }else{
   if(item.id==='hazard-queue')add(detail,'p','Use ↑ for gas, ↓ to brake and ← → to steer. Press Space to pause.','guideKeys')
   launchLink(item,actions[item.id]||(item.group==='exam'?'Start exam':item.group==='challenges'?'Start drill':'Start drive'))
  }
  if(areas.length>1){
   add(detail,'small','Also in')
   for(const t of areas.filter(t=>t!==area))add(detail,'button',t.name+' ›','relatedTopic').onclick=()=>change(1,'',t)
  }
  detail.scrollTop=0
 }
 function display(){
  for(const [i,b] of [...nav].entries())b.setAttribute('aria-pressed',String(i===page))
  for(const b of filters.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',String(b.dataset.key===(topic?.name||group)))
  const starters=history.length?['lesson-'+recommendation(history),'focus','instructorLab','myProgress',...firstSteps]:firstSteps
  const list=page===0?[...new Set(starters)].map(lookup).filter(Boolean):matches(input.value,group,topic)
  // Lead with a coached scene for first-time drivers.
  if(group==='school'&&!history.length&&list[0]?.id==='focus')list.unshift(...list.splice(3,1))
  results.replaceChildren();detail.replaceChildren();current=null
  el('[role=status]').textContent=page===0?(history.length?'Suggested from your progress':'Your first drive'):group==='school'?Object.keys(lessons).length+' lessons · Practice & progress':(topic?.name||modes[group]?.[0]||'Results')+' · '+list.length
  if(!list.length){
   add(results,'p','No match. Try “parking”, “animals” or “weather”.')
   add(results,'button','Browse by topic').onclick=()=>change(1)
   return
  }
  for(const item of list){
   const {title,time,level}=describe(item)
   const row=add(results,'button','','guideRow')
   row.setAttribute('aria-pressed','false')
   add(row,'b',local(title))
   add(row,'span',modes[item.group][0]+' · '+(page===2?level:time))
   row.onclick=()=>select(item,row)
   row.onfocus=()=>{if(current!==row)select(item,row)}
   row.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='Enter'){e.preventDefault();el('.startDrive')?.focus()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();(e.key==='ArrowDown'?row.nextElementSibling:row.previousElementSibling)?.focus()
    }
   }
   if(!current)select(item,row)
  }
  results.scrollTop=0
 }
 function change(next,key='',area=null,search=false){
  page=next;group=key;topic=area
  if(!search)input.value=''
  if(page===1&&!topic)topic=topics[0]
  if(page===2&&!group)group='drive'
  filters.replaceChildren()
  function filter(label,n,key,fn){
   const b=add(filters,'button',label)
   b.dataset.key=key
   add(b,'span',n)
   b.onclick=()=>{fn();filters.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
  }
  if(page===1){
   for(const t of topics)filter(t.name,t.ids.length,t.name,()=>change(1,'',t))
  }else if(page===0){
   add(filters,'h3',history.length?'Welcome back':'New to Open Road?')
   add(filters,'p',history.length?'Your suggested lesson uses your recent skill scores. My practice builds a five-minute drive from your history.':'Start slowly in the diner queue. Then try a coached lesson or watch a hazard unfold.')
   add(filters,'button','I want to improve ›').onclick=()=>change(1)
   add(filters,'button','Just Drive ›').onclick=()=>change(2,'drive')
  }else{
   for(const [id,[name]] of Object.entries(modes))filter(name,matches('',id).length,id,()=>change(2,id))
   if(page===2)add(filters,'p',modes[group][2])
  }
  display()
  filters.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 for(const [i,b] of [...nav].entries())b.onclick=()=>change(i)
 input.oninput=()=>change(3,'',null,true)
 input.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='Enter'&&!e.isComposing){
   e.preventDefault()
   if(e.key==='Enter'&&current)el('.startDrive')?.focus()
   else results.querySelector('button')?.focus()
  }
 }
 dialog.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close()}
 }
 el('.guideHead button').onclick=()=>dialog.close()
 const first=preview.querySelector('.firstDrive')
 function refresh(){
  history=readProfile()
  first.textContent=history.length?'Continue practicing →':'New here? Start with the basics →'
 }
 function open(next,key){
  refresh();dialog.showModal();change(next,key)
  if(next===3)input.focus()
  else current?.focus({preventScroll:true})
 }
 preview.querySelector('.findDrive').onclick=()=>open(1)
 preview.querySelector('.searchDrive').onclick=()=>open(3)
 first.onclick=()=>open(0)
 function show(id){
  const [name,action,detail,examples]=modes[id]
  preview.querySelector('small').textContent=action
  preview.querySelector('strong').textContent=name
  preview.querySelector('p').textContent=detail
  preview.querySelector('.routeInfo span').textContent=examples
 }
 for(const row of home.querySelectorAll('[data-scene]')){
  const id=row.dataset.scene
  for(const type of ['pointerenter','focus'])row.addEventListener(type,()=>show(id))
  if(['school','challenges','exam'].includes(id)){
   row.setAttribute('aria-haspopup','dialog')
   row.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation();open(2,id)
   },true)
  }
 }
 refresh()
 new MutationObserver(()=>{if(!home.hidden)refresh()}).observe(home,{attributes:true,attributeFilter:['hidden']})
 show('drive')
 return dialog
}
