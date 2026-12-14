import {lessons} from './instructor.mjs'
import {drills as encounters} from './living.mjs'
import {drillsLow} from './maneuvers.mjs'
import {turns} from './roadcraft.mjs'
import {challenges} from './pressure.mjs'
import {uk,direction} from './driving-side.mjs'

const count=Object.keys(lessons).length
export const modes={
 drive:['Just Drive','Starts immediately','Drive as long as you like. Weather changes and hazards arrive without warning.','Traffic · Wildlife · Changing weather'],
 predict:['Predict the Hazard','Starts a prediction quiz','Watch a short scene. When it pauses, choose what might happen next and see which clue mattered.','Watch · Predict · Review'],
 school:['Driver School','Starts the selected lesson','Get live coaching as you drive. Browse the lessons to practice one specific situation.','Deer · Distracted drivers · Snow'],
 challenges:['Driving Challenges','Opens a menu','Pick a skill to repeat. Try backing out between parked cars or joining a fast freeway.','Parking lot · Blind spots · Turns'],
 exam:['Driving Exam','Starts a timed exam','Follow the route without coaching. Review your driving afterward or print your results.','10 min town · 20 min mixed · 30 min circuit'],
 free:['Explore Cedar County','Starts free roam','Pick your own destination and run errands. Pause to change cars or choose the weather.','Map · Destinations · Garage'],
 mayhem:['Mayhem','Starts a 90-second arcade round','Smash crates, barrels and wrecks in a closed scrapyard. Chain hits for points. Your driving record stays separate.','Boost · Combos · High score'],
 tools:['Controls & demos','Opens a menu','Find the keys, adjust driving aids or watch a demonstration.','Settings · Replays · Progress']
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
 ...lessonList(),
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
 shortcut('free','exploreRoad','Explore Cedar County',modes.free[2],'open world garage map destinations free drive'),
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
export function matches(query,group=''){
 const words=query.toLowerCase().trim().split(/\s+/).map(w=>w.replace(/([^s])s$/,'$1'))
 return activities.filter(item=>{
  if(group&&item.group!==group)return false
  const text=[modes[item.group][0],direction(item.title),direction(item.detail),item.section,item.tags].join(' ').toLowerCase()
  return words.every(word=>text.includes(word))
 })
}

export function mountGuide(launch){
 const home=document.getElementById('driveHome')
 const preview=document.createElement('aside')
 preview.className='routePreview'
 preview.innerHTML=`<button class="findDrive"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Search all activities</button>
 <div><small></small><strong></strong><p></p><span></span><button class="browseMode"></button></div>`
 home.append(preview)
 const dialog=document.createElement('dialog')
 dialog.id='modeGuide'
 dialog.setAttribute('aria-labelledby','guideHeading')
 dialog.innerHTML=`<div class="guideHead"><h2 id="guideHeading">Find a drive</h2><button aria-label="Close guide">×</button></div>
 <input type="search" aria-label="Search all activities" placeholder="Search for parking, deer, blind spots…" autofocus>
 <div class="guideBody"><div class="guideFilters"></div><div class="guideMain"><div role="status"></div><div class="guideResults"></div></div></div>`
 document.body.append(dialog)
 const input=dialog.querySelector('input'),results=dialog.querySelector('.guideResults')
 const filters=dialog.querySelector('.guideFilters')
 let active='',selected='drive'
 function add(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text;parent.append(el);return el
 }
 function render(){
  const compare=active==='overview'
  for(const el of filters.children)el.setAttribute('aria-pressed',String(el.dataset.group===active))
  const list=compare?Object.keys(modes).map(group=>{
   const [title,section,detail]=modes[group]
   return {group,title,section,detail}
  }):matches(input.value,active)
  dialog.querySelector('[role=status]').textContent=compare?'Select a mode to see what’s inside':list.length+(list.length===1?' activity':' activities')+(active?' in '+modes[active][0]:'')
  results.replaceChildren()
  if(!list.length){
   add(results,'p','No matches. Try “parking”, “weather” or “deer”.')
   add(results,'button','Show everything').onclick=()=>choose('')
  }
  let last
  for(const item of list){
   const section=compare?item.section:modes[item.group][0]+(item.section?' / '+item.section:'')
   if(last!==section)add(results,'h3',section)
   last=section
   const row=add(results,compare||launch?'button':'a','')
   if(compare)row.onclick=()=>choose(item.group)
   else if(launch)row.onclick=()=>{dialog.close();launch(item)}
   else row.href='./drive.html?mode=guide&activity='+encodeURIComponent(item.id)+'&side='+(uk?'uk':'us')
   add(row,'b',launch?item.title:direction(item.title))
   add(row,'span',launch?item.detail:direction(item.detail))
  }
  results.scrollTop=0
 }
 function choose(group){
  active=group;input.value='';render();input.focus()
 }
 add(filters,'button','Compare modes').dataset.group='overview'
 filters.firstChild.onclick=()=>choose('overview')
 for(const group of ['',...Object.keys(modes)]){
  const filter=add(filters,'button',group?modes[group][0]:'All activities')
  filter.dataset.group=group
  add(filter,'span',matches('',group).length)
  filter.onclick=()=>choose(group)
 }
 input.oninput=()=>{active='';render()}
 dialog.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close()}
 }
 input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();results.querySelector('a,button')?.click()}
 }
 dialog.querySelector('.guideHead button').onclick=()=>dialog.close()
 function open(group){dialog.showModal();choose(group)}
 preview.querySelector('.findDrive').onclick=()=>open('')
 const browse=preview.querySelector('.browseMode')
 browse.onclick=()=>open(matches('',selected).length>1?selected:'overview')
 function show(id){
  selected=id
  const [name,action,detail,examples]=modes[id]
  preview.querySelector('small').textContent=action
  preview.querySelector('strong').textContent=name
  preview.querySelector('p').textContent=detail
  preview.querySelector('span').textContent=examples
  browse.textContent=id==='school'?'Choose from '+count+' lessons →':matches('',id).length>1?'Browse '+name+' →':'Compare modes →'
 }
 for(const row of home.querySelectorAll('[data-scene]')){
  const select=()=>show(row.dataset.scene)
  row.addEventListener('pointerenter',select)
  row.addEventListener('focus',select)
 }
 show('drive')
 return dialog
}
