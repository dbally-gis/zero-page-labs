import {controlsFor,variationLabel} from './control-guide.mjs'
import {surroundSchool} from './surround-ui.mjs'
import {fieldSchool} from './field-ui.mjs'
import {openLog} from './practice-log.mjs'
import {surprise} from './instructor.mjs'
import {axis,uk,configureSide,direction} from './driving-side.mjs'
import {front} from './front.mjs'
import {arcade} from './arcade.mjs'
import {turns,courseDrive,courseStep} from './roadcraft.mjs'
import {mock,nextTask,gradePart,teach} from './examiner.mjs'
import {countyHabitat} from './county-habitat.mjs'
import {cast} from './cartoon.mjs'
import {practiceLoop} from './practice-loop.mjs'
import {wingSound} from './blackbirds.mjs'
import {blackbirdPreview,impactPreview,intensity,newDrive,service,tune} from './anything.mjs'
import {spray} from './sight.mjs'
import {countyLight} from './community.mjs'
import {academy,freeze} from './study.mjs'
import {consequence} from './consequence.mjs'
import {locations} from './parking-trip.mjs'
import {yard,yardStep,drillsLow} from './maneuvers.mjs'
import {measurements,challenges} from './pressure.mjs'
import {planPractice,coach,skills,readProfile,resetProfile,tally,recommendation,record} from './coach.mjs'
import {recognize} from './perception.mjs'
import {countyExam,countyStep,limit} from './county-exam.mjs'
import {setups} from './dynamics.mjs'
import {lessons as catalog,lesson,step} from './instructor.mjs'
import {debrief} from './debrief.mjs'
import {album,broadcast} from './tour.mjs'
import {initialize,edition,program,headlines,seasons,greet} from './days.mjs'
import {indoorStep} from './visit.mjs'
import {forecast,accumulate} from './climate.mjs'
import {destinations as stops} from './county.mjs'
import {practice,shop,specialHUD,day,roadSound} from './activities.mjs'
import {drills,enable} from './living.mjs'
import {outside,enter,walk} from './visit.mjs'
import {message,mph,clamp} from './drive.mjs'
import {worksDay,jobs,places,plan,choose,signalAhead,edges,choices,turn,strip} from './network.mjs'
import {cabinGain,changeBody} from './impact.mjs'
import {seriousStop,put,create,simulate,saveTrip,restoreTrip,saveKey,fleet,takeJob,navigate,recover,nearby} from './town.mjs'
import {atlas,mapHit} from './map.mjs'
import {climate,conditions} from './climate.mjs'
import {world} from './world.mjs'
import {cockpit} from './cockpit.mjs'
import {driverAids} from './driver-aids.mjs'
import {graphics} from './graphics.mjs'
const $=id=>document.getElementById(id)
configureSide($('drivingSide'))
const {draw,display}=cockpit($('dash')),held=new Set()
const consequenceView=consequence($('aftermath'),$('consequence'))
let graphic=true
try{graphic=sessionStorage.getItem('open-road.graphic')!=='off'}catch{}
function showEffects(){
 $('blood').textContent='Blood effects '+(graphic?'on':'off')
 $('blood').setAttribute('aria-pressed',String(graphic))
}
showEffects()
$('blood').onclick=()=>{
 graphic=!graphic;showEffects()
 try{sessionStorage.setItem('open-road.graphic',graphic?'on':'off')}catch{}
}
let render
try{render=world($('world'),display,countyHabitat,true)}catch(error){
 $('driveHome').hidden=$('homeTools').hidden=true
 $('title').textContent='WebGL unavailable'
 $('description').textContent='Open this drive in a desktop browser with graphics acceleration enabled.'
 $('go').disabled=true
 throw error
}

// Some desktop browsers share one storage area across local files.
const slot=location.protocol==='file:'?saveKey+'.'+location.pathname.split('/').pop():saveKey
const snap=album(slot)
let photo=false,radio
let saved
try{saved=restoreTrip(localStorage.getItem(slot))}catch{}
let g=saved?.g||create('free'),mode='intro',weather=saved?.weather??0,sound=saved?.sound??true,wipers=saved?.wipers??false
enable(g);initialize(g)
if(!saved)put(g,edges.WA,216)
for(const p of [places.home,...stops,places.market,places.farm,places.books,places.fuel,places.lake,places.school])$('departure').add(new Option(p.name,p.id))
$('departure').onchange=()=>{$('parkingChoice').hidden=!$('departure').value;if($('departure').value)$('job').value='free';menu()}
const scenery=front(render)
import {suspension,pedals} from './ride.mjs'
import {powertrain} from './powertrain.mjs'
let motor
import {drivingRoom} from './driving-room.mjs'
const signals=driverAids($),roomSetup=drivingRoom($),ride=suspension(),keysDrive=pedals()
const studio=graphics(render,()=>{signals(null);scenery.refresh()},draw,signals)
const race=arcade(render,()=>sound?audio:null)
function frontState(){
 const show=homeMenu&&mode==='intro'
 document.body.classList.toggle('atHome',show)
 $('driveHome').hidden=$('homeTools').hidden=!show
 if(show)scenery.refresh()
 previousFrame=null
}
function home(){
 if(mode==='arcade'){race.stop();$('smash').hidden=true;document.body.classList.remove('racing')}
 tabs(false);homeMenu=true;$('manual').close();screen('intro')
}
function mayhem(){
 document.title='Mayhem — Breakers Yard | Open Road'
 homeMenu=false;mode='arcade';frontState()
 $('smash').hidden=$('pause').hidden=false
 document.body.classList.add('racing')
 audioStart();race.start()
}
$('mayhemRoad').onclick=mayhem
$('endSession').onclick=$('raceLeave').onclick=home
$('varyNow').onclick=()=>$('varyLesson').click()
$('myProgress').onclick=()=>$('profileBtn').click()
function options(demo){
 $('challenges').hidden=demo;$('demonstrations').hidden=!demo
 $('choiceTitle').textContent=demo?'Controls & demos':'Practice Scenarios'
 $('choice').showModal()
}
$('extras').onclick=()=>options(true)
$('challengesRoad').onclick=()=>options(false)
function school(session){
 $('session').value=session
 if(session==='yard')$('maneuver').value='parallel'
 tabs(false,true);startLesson()
}
for(const b of document.querySelectorAll('[data-course]'))b.onclick=()=>school(b.dataset.course)
$('otherDrills').onclick=()=>{tabs(true);startPractice()}
$('choice').addEventListener('click',e=>{
 if(e.target.closest('button')&&!e.target.closest('form'))$('choice').close()
},true)
let town=null,practiceMenu=false,playSounds
let look=0,mouse=0,replayTime=0,previous,board=false,writeFailed=false,lastSave=g.elapsed
let roadPan,passTone,passPan,audio,engine,volume,rainGain,thunder,roadNoise,roadTone,harmonic,harmGain
function save(){
 if(town||g.school||g.roam)return
 try{localStorage.setItem(slot,saveTrip(g,weather,sound,wipers));lastSave=g.elapsed;writeFailed=false}
 catch{writeFailed=true;lastSave=g.elapsed}
}
addEventListener('pagehide',save)
function audioStart(){
 if(!sound||!window.AudioContext)return
 if(audio){audio.resume();return}
 audio=new AudioContext();radio=broadcast(audio);playSounds=roadSound(audio);engine=audio.createOscillator();volume=audio.createGain()
 engine.type='triangle';volume.gain.value=0;engine.connect(volume);engine.start()
 harmonic=audio.createOscillator();harmGain=audio.createGain()
 harmonic.type='sine';harmGain.gain.value=0;harmonic.connect(harmGain);harmonic.start()
 const data=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
 const values=data.getChannelData(0)
 for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
 const noise=audio.createBufferSource(),filter=audio.createBiquadFilter()
 noise.buffer=data;noise.loop=true;filter.frequency.value=1500;rainGain=audio.createGain();rainGain.gain.value=0
 noise.connect(filter).connect(rainGain).connect(audio.destination);noise.start()
 const low=audio.createBiquadFilter();low.frequency.value=125;low.Q.value=2
 thunder=audio.createGain();thunder.gain.value=0
 roadTone=audio.createBiquadFilter();roadTone.type='bandpass';roadNoise=audio.createGain();roadNoise.gain.value=0
 passTone=audio.createGain();passPan=audio.createStereoPanner();passTone.gain.value=0
 low.connect(passTone).connect(passPan).connect(audio.destination)
 roadPan=audio.createStereoPanner()
 noise.connect(roadTone).connect(roadNoise).connect(roadPan)
 motor=powertrain(audio,engine,volume,harmGain,roadPan,noise)
 noise.connect(low).connect(thunder).connect(audio.destination)
}
function ping(){
 if(!audio||!sound)return
 for(const [i,f] of [550,825].entries()){
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.15
  o.frequency.value=f;o.connect(v).connect(audio.destination)
  v.gain.setValueAtTime(.11,t);v.gain.exponentialRampToValueAtTime(.001,t+.42);o.start(t);o.stop(t+.45)
 }
}
for(const [id,j] of Object.entries(jobs))$('job').add(new Option(j.title,id))
function vehicles(){
 for(const [id,v] of Object.entries(fleet))if(g.life.owned.includes(id)&&!$('vehicle').querySelector('option[value="'+id+'"]'))$('vehicle').add(new Option(v.name,id))
}
vehicles()
for(const [id,a] of Object.entries(drills))$('scenario').add(new Option(a[0],id))
const review=debrief(),countyHelp=$('help').innerHTML
let roadsidePreview=false,homeMenu=true,replayClip=null,schoolMenu=false,group
const narrator=coach()
$('voice').disabled=!narrator.available
for(const [id,[name]] of Object.entries(setups))$('tires').add(new Option(name,id))
function profile(){
 const data=readProfile(),rows=$('skillList')
 rows.replaceChildren()
 $('recordSummary').textContent=data.length+(data.length===1?' session':' sessions')+' · Clear observations / attempts'
 for(const skill of Object.keys(skills)){
  const [good,n]=tally(data,skill)
  const row=document.createElement('div'),meter=document.createElement('meter'),count=document.createElement('b')
  meter.max=Math.max(n,1);meter.value=good;meter.setAttribute('aria-label',skill)
  count.textContent=n?good+' / '+n:'—'
  row.append(skill,meter,count);rows.append(row)
 }
 const plan=planPractice(data)
 $('focusTitle').textContent='My practice · '+plan.skill
 $('focusReason').textContent=plan.reason+' Focus on '+catalog[plan.pool[0]][0]+' in changing traffic.'
 $('practiceNow').onclick=()=>{
  $('profile').close();$('session').value='focus';tabs(false,true);startLesson()
 }
 const id=recommendation(data)
 $('recommendation').textContent='Suggested lesson · '+catalog[id][0]
 $('nextLesson').onclick=()=>{
  $('profile').close();$('lesson').value=id;$('session').value='instruction';$('support').value='0';tabs(false,true);startLesson()
 }
 $('erase').textContent='Erase driving history'
 $('erase').onclick=()=>{if($('erase').textContent==='Confirm erase'){resetProfile();profile()}else $('erase').textContent='Confirm erase'}
}
$('academyBtn').onclick=()=>academy(()=>{tabs(false,true);startLesson()})
$('profileBtn').onclick=()=>{profile();$('profile').showModal()}
for(const [id,[name]] of Object.entries(catalog)){
 const label=sections[id]
 if(label){group=document.createElement('optgroup');group.label=label;$('lesson').append(group)}
 group.append(new Option(name,id))
}
for(const [id,v] of Object.entries(fleet))$('trainingCar').add(new Option(v.name,id))
$('trainingCar').value='sedan'
for(const [target,entries] of [['turnCase',turns],['maneuver',drillsLow],['challenge',challenges]])for(const [key,[name]] of Object.entries(entries))$(target).add(new Option(name,key))
$('maneuver').add(new Option('Parking Lot Free Drive','lot'))
locations.forEach(([name],j)=>$('lotSite').add(new Option(name,j)))
function lotOptions(){
 return {site:$('lotSite').value===''?undefined:Number($('lotSite').value),equipped:$('lotGear').value==='aids'}
}
for(const key of ['lotSite','lotGear','session','turnCase','examMinutes','maneuver','challenge','lesson','trainingCar','support','tires','voice'])$(key).onchange=menu
function matches(){
 const s=g.school
 return s&&!s.done&&(!s.lot||s.lot.equipped===lotOptions().equipped&&(lotOptions().site==null||s.lot.site===lotOptions().site))&&s.mode===$('session').value&&(!s.pressure||s.pressure===$('challenge').value)&&(!s.book||s.book.minutes===Number($('examMinutes').value))&&(s.exam||s.mode==='freeway'||s.ids[0]===$(s.road?'turnCase':s.yard?'maneuver':'lesson').value)&&g.assist===Number($('support').value)&&g.vehicle===$('trainingCar').value&&g.life.setup===$('tires').value
}
function startLesson(seed=Math.random(),baseline,book,mixed=false){
 if(!town){save();town={g,weather,wipers}}
 const session=$('session').value,final=session==='final'
 if(mixed){g=surprise(seed,$('trainingCar').value);$('lesson').value=g.school.event.id}
 else if(session==='mock')g=nextTask(book||mock(seed,$('trainingCar').value,Number($('examMinutes').value)))
 else if(session==='turns'||session==='freeway')g=courseDrive(session==='turns'?$('turnCase').value:'freeway',seed,$('trainingCar').value)
 else if(session==='yard')g=yard($('maneuver').value,seed,$('trainingCar').value,lotOptions())
 else if(session==='pressure')g=countyExam(seed,$('trainingCar').value,true,session,{kind:$('challenge').value,baseline})
 else g=['final','county','saturday','focus'].includes(session)?countyExam(seed,$('trainingCar').value,final,session,session==='focus'?(g.school?.focus&&g.school.seed===seed?g.school.focus:planPractice(readProfile())):null):lesson($('session').value,$('lesson').value,seed,Number($('support').value),$('trainingCar').value)
 g.life.setup=$('tires').value
 if(g.road&&!g.school.book){
  const skill=g.road.high?'Shoulder checks':'Intersection judgment'
  const [clear,n]=tally(readProfile().slice(-5),skill)
  if(n>clear)g.school.historyCue=g.road.high?'Remember your shoulder checks as you merge.':'Think back to your last turn. What could be hidden here?'
 }
 weather=g.school.lot?g.school.lot.weather:g.school.book?g.school.weather:g.road?1:g.school.pressure==='night'?3:g.school.county?0:({loading:3,mist:7,snow:1,dusk:4,wet:2,spray:2})[g.school.ids[0]]??1
 if(g.school.lot)g.school.weather=weather
 wipers=weather===2
 acc=0;audioStart();screen('drive')
}
$('closeReport').onclick=()=>screen('paused')
$('watch').onclick=()=>{review.start();screen('watch')}
$('backReport').onclick=()=>{screen('report');review.show(g.school,false)}
$('nextTask').onclick=()=>startLesson(g.school.book.seed,null,g.school.book)
$('printDrive').onclick=()=>window.print()
$('targetPractice').onclick=()=>{$('session').value='focus';$('support').value='0';startLesson()}
$('retryLesson').onclick=()=>startLesson(g.school.book?.seed??g.school.seed,g.school.baseline,null,g.school.surprise)
$('varyLesson').onclick=()=>{
 const s=g.school
 if(s.surprise)startLesson(Math.random(),null,null,true)
 else if(s.lot)startLesson()
 else if(s.market)startLesson((s.seed+(1+Math.floor(Math.random()*6))/7)%1)
 else if(s.pressure&&s.complete&&!s.baseline)startLesson(s.seed,measurements(s))
 else startLesson()
}
function tabs(on,school=false){
 homeMenu=false
 if(g.roam)schoolMenu=true
 if(town&&(g.roam||school!==schoolMenu||!on&&!school)){
  ;({g,weather,wipers}=town);town=null;lastSave=g.elapsed
  $('weather').textContent=conditions[weather];$('job').value=g.job;$('vehicle').value=g.vehicle
  previousFrame=null
 }
 schoolMenu=school;practiceMenu=on;board=false;showBoard();menu()
}
$('scenario').onchange=menu
for(const [n,title] of intensity.entries())$('intensity').add(new Option(title,n))
for(const [id,v] of Object.entries(fleet))$('swapCar').add(new Option(v.name,id))
$('intensity').value='2'
$('intensity').onchange=()=>tune(g,$('intensity').value)
const loop=practiceLoop({
 current:()=>g,
 assistance:()=>roomSetup.tutor,
 speak:tip=>{if(sound&&roomSetup.tutor==='auto')narrator.say(tip)},
 enter(state,sky,rain){
  const restore={g,weather,wipers,mode,homeMenu}
  g=state;weather=sky;wipers=rain;homeMenu=false;acc=0
  $('manual').close()
  $('weather').hidden=$('mapBtn').hidden=true
  audioStart();screen('drive')
  return restore
 },
 leave(before){
  ;({g,weather,wipers,homeMenu}=before)
  acc=0;screen(before.mode)
 }
})
function roll(){
 if(!town){save();town={g,weather,wipers}}
 const vehicle=g.roam?g.vehicle:'sedan'
 g=newDrive(Math.random(),Number($('intensity').value),vehicle)
 loop.start(g)
 weather=0;wipers=climate(conditions[weather],0,g.life).rain
 schoolMenu=practiceMenu=homeMenu=false
 $('manual').close();acc=0;replayClip=null
 $('weather').hidden=$('mapBtn').hidden=true
 audioStart();screen('drive')
}
function instant(clip,preview=false){
 roadsidePreview=preview&&$('impactAngle').checked
 if(!clip?.length)return
 replayClip=clip;previous=mode;replayTime=0;screen('replay')
}
$('roll').onclick=$('anotherRoad').onclick=roll
for(const kind of Object.keys(cast))$('critter').add(new Option(kind[0].toUpperCase()+kind.slice(1),kind))
$('flockDemo').onclick=()=>{audioStart();instant(blackbirdPreview())}
$('animalGag').onclick=()=>{audioStart();instant(impactPreview($('critter').value),true)}
for(const button of document.querySelectorAll('[data-crash]'))button.onclick=()=>{
 audioStart()
 instant(impactPreview(button.dataset.crash),true)
}
function parkRoad(){
 $('session').value='yard';$('maneuver').value='market'
 tabs(false,true);startLesson()
}
function lotRoad(seed){
 $('session').value='yard';$('maneuver').value='lot'
 tabs(false,true);startLesson(seed)
}
$('lotRoad').onclick=()=>lotRoad()
$('parkRoad').onclick=parkRoad
$('studyRoad').onclick=()=>school('instruction')
$('examRoad').onclick=()=>school('mock')
function explore(){tabs(false);go()}
$('exploreRoad').onclick=explore
$('lastClip').onclick=()=>instant(g.roam.clip)
$('rewind').onclick=()=>instant(g.history)
$('backWheel').onclick=()=>screen('drive')
$('finishRoad').onclick=home
$('swapCar').onchange=()=>{$('pitStop').textContent=$('swapCar').value===g.vehicle?'Repair & refuel':'Switch & repair'}
$('pitStop').onclick=()=>{if(service(g,$('swapCar').value))menu()}
function simpleMenu(){
 const r=g.roam
 for(const key of ['mapBtn','weather','setup'])$(key).hidden=true
 $('title').textContent=r?'Drive paused':'Open Road'
 $('eyebrow').textContent=r?edges[g.edge].road.name.toUpperCase()+'  /  '+climate(conditions[weather],g.elapsed,g.life).clock:'SLIDEWAYS   /   CEDAR COUNTY'
 $('description').textContent=r?fleet[g.vehicle].name+' · '+Math.round(100*(g.life.damage||0))+'% damage · '+Math.ceil(g.life.fuel)+'% fuel':'Take the wheel. The weather changes, the traffic has a mind of its own and a quiet street can surprise you.'
 $('help').innerHTML='↑ Gas · ↓ Brake · ← → Steer · Z / X Signal · Space Pause<br>Q / E Look · H Beams · W Wipers · D Defrost · K Camera · R Recenter'+(r?'<br>V Straight · B Reverse · Y Mirrors · J Watch replay · C Cruise':'')
 if(!r)return
 loop.menu()
 $('intensity').value=String(r.level);$('swapCar').value=g.vehicle
 $('pitStop').disabled=$('swapCar').disabled=Math.abs(g.v)>.25||seriousStop(g)
 $('pitStop').textContent=$('pitStop').disabled?'Stop for service':'Repair & refuel'
 $('lastClip').disabled=!r.clip.length;$('rewind').disabled=!g.history.length
 const stats=$('runStats'),moments=$('moments')
 stats.replaceChildren();moments.replaceChildren()
 for(const [label,value] of [['Miles',(g.trip/1609).toFixed(1)],['Encounters',r.seen],['Close calls',r.near],['Contacts',g.bumps]]){
  const cell=document.createElement('span'),b=document.createElement('b')
  b.textContent=value;cell.append(b,label);stats.append(cell)
 }
 for(const item of r.log.slice(0,3)){
  const row=document.createElement('div')
  row.textContent=Math.floor(item.at/60)+':'+String(Math.floor(item.at%60)).padStart(2,'0')+'  '+item.label+' · '+item.road
  moments.append(row)
 }
}
function startPractice(){
 const id=$('scenario').value
 if(!town){save();town={g,weather,wipers}}
 g=practice(id,$('vehicle').value,g.assist)
 weather=drills[id][1];wipers=climate(conditions[weather],0).rain
 $('weather').textContent=conditions[weather]
 acc=0;audioStart();screen('drive')
}
function visit(){
 if(!g.walk||g.inside)return
 if(!Object.values(places).some(p=>Math.hypot(g.walk.x-p.x,g.walk.z-p.z)<8)&&greet(g))return
 enter(g)
 if(g.inside){held.clear();save();shop(g,()=>{vehicles();$('vehicle').value=g.vehicle;save()})}
}
$('leave').onclick=()=>{outside(g);shop(g);held.clear();save()}
function help(){
 if(!['drive','paused'].includes(mode)||g.inside||loop.active||board||document.querySelector('dialog[open]'))return
 const {name,rows}=controlsFor({school:g.school,roam:g.roam,practice:g.life.practice,walk:g.walk,road:g.road})
 const pending=mode==='paused'
 if(!pending)pause()
 $('resumeHelp').hidden=pending
 $('manualTitle').textContent=name+' · Controls'
 $('controlList').replaceChildren(...rows.flatMap(([key,action])=>{
  const label=document.createElement('dt'),detail=document.createElement('dd')
  label.textContent=key;detail.textContent=action
  return [label,detail]
 }))
 $('resumeHelp').textContent=g.walk?'Resume walking':'Resume driving'
 $('manual').showModal()
}
$('showHelp').onclick=help
$('closeHelp').onclick=()=>$('manual').close()
$('resumeHelp').onclick=()=>{$('manual').close();screen('drive')}

for(const p of Object.values(places))$('pin').add(new Option(p.name,p.id))
$('pin').value='books'
$('job').value=g.job;$('vehicle').value=g.vehicle
$('sound').textContent=sound?'Sound on':'Sound off'
$('weather').textContent=conditions[weather]
const assists=['Simulation','Everyday','Relaxed']
function showBoard(pin=null){
 $('board').hidden=!board
 if(!board)return
 const job=$('job').value
 const preview=pin?{...g,pin,next:null}:job!==g.job||g.leg===2?{...g,job,leg:0,pin:null,next:null}:g
 const {dest,distance}=plan(preview)
 atlas($('atlas'),preview)
 $('pin').value=dest?.id||'books'
 const visits=g.visits[dest?.id]
 $('legend').textContent=dest?dest.name+' · '+(Math.max(0,distance)/1609).toFixed(1)+' mi'+(visits?' · '+dest.owner+' remembers you':'')+' · Set route replaces this trip.':'Select a landmark to preview a route.'
 const list=$('history');list.replaceChildren()
 for(const trip of g.log){
  const row=document.createElement('div')
  row.textContent=jobs[trip.job].title+' · '+fleet[trip.vehicle].name+' · '+trip.miles.toFixed(1)+' mi · '+trip.remaining+'% intact'
  list.append(row)
 }
 if(!g.log.length)list.textContent='Completed errands will appear here.'
 if(g.life.memories.length){
  const row=document.createElement('div')
  row.textContent='Visited · '+g.life.memories.map(id=>places[id]?.name||id).join(' · ')
  list.append(row)
 }
}
function toggleMap(){
 if(g.inside||practiceMenu||schoolMenu)return
 if(mode==='replay')screen(previous)
 if(mode==='drive')pause()
 board=!board;showBoard()
}
$('mapBtn').onclick=$('closeMap').onclick=toggleMap
$('atlas').onclick=e=>{
 const p=mapHit($('atlas'),e)
 if(p)showBoard(p.id)
}
$('route').onclick=()=>{const pin=$('pin').value;$('job').value='free';go(false,pin)}
$('log').onclick=()=>{$('history').hidden=!$('history').hidden}
function menu(){
 $('menu').classList.toggle('simple',!!g.roam||homeMenu)
 const lotMenu=schoolMenu&&$('session').value==='yard'&&$('maneuver').value==='lot'
 const setup=$('lotSetup'),options=$('lotSite').closest('.schoolPair')
 if(lotMenu&&setup.contains(options))$('yardRow').after(options)
 if(!lotMenu&&!setup.contains(options))setup.append(options)
 frontState();$('roamPanel').hidden=!g.roam
 if(homeMenu||g.roam){simpleMenu();return}
 $('setup').hidden=false
 $('setupLabel').textContent=schoolMenu?'Lesson settings':practiceMenu?'Drill settings':'Trip settings'
 $('varyNow').hidden=!schoolMenu||!matches()||!variationLabel(g.school)
 $('scenarioRow').hidden=!practiceMenu;$('picker').hidden=$('startRow').hidden=practiceMenu
 $('mapBtn').hidden=practiceMenu||schoolMenu
 $('weather').hidden=schoolMenu
 $('setupLinks').hidden=$('schoolOptions').hidden=!schoolMenu
 $('help').innerHTML=schoolMenu?'↑ Gas · ↓ Brake · ← → Steer · F Mark hazard · Space Pause<br>Q / E Shoulder · C Mirrors · [ ] Adjust · 1 / 2 Seat · Z / X Signal<br>H Beams · W Wipers · G Horn · D Defrost · L Hazards · R Try again<br>Shift + ↓ Gentle brake · Drag to look around':countyHelp
 if(schoolMenu){
  const mode=$('session').value,saturday=mode==='saturday',focus=mode==='focus',final=mode==='final'||saturday,county=mode==='county'||final||focus,craft=['turns','freeway','mock'].includes(mode),exam=craft||mode==='assessment'||county||mode==='yard'||mode==='pressure'
  $('turnRow').hidden=mode!=='turns'
  $('lengthRow').hidden=mode!=='mock'
  $('tires').disabled=mode==='yard'||mode==='turns'||mode==='freeway'
  $('wheelRow').hidden=$('yardRow').hidden=mode!=='yard'
  $('pressureRow').hidden=mode!=='pressure'
  $('voice').disabled=!craft&&!focus&&mode!=='instruction'&&!final&&mode!=='pressure'||!narrator.available
  for(const name of ['picker','startRow','assist','replay'])$(name).hidden=true
  $('lessonRow').hidden=$('support').disabled=exam
  if(exam)$('support').value='0'
  $('eyebrow').textContent='CEDAR COUNTY  /  ROADCRAFT'
  $('title').textContent=['turns','freeway','yard','pressure'].includes(mode)?'Practice Scenarios':['mock','county','assessment','final'].includes(mode)?'Test Yourself':mode==='saturday'?'Free Roam':'Driving Lessons'
  $('description').textContent=final?'Follow directions for three errands in 30 minutes. Stop briefly at each, then drive independently. Voice gives directions only.':county?'Drive any route for 20 minutes. Watch the weather and traffic. Manual controls, no hints.':exam?'Read the traffic on I-17. Three encounters, manual controls, no hints.':mode==='instruction'?'Start in motion. Watch for changes. Some lessons pause for a question about what you saw.':'Start in motion. Drive independently and review your decisions afterward.'
  $('stats').textContent=final?'Manual · 1 mile minimum · 15 minutes moving · No countdown':county?'No countdown · 1 mile, 10 minutes moving and one recorded event minimum':exam?'Mixed drive · Keep moving between encounters':'F marks a developing hazard · Try a new variation'
  if(saturday){
   $('description').textContent='Buy groceries, collect a prescription at Mill Creek Fuel, meet a friend at Willow Lake park and get home by noon. Stop briefly at each pin.'
   $('stats').textContent='8 AM to noon · Up to 20 minutes · Directions only'
  }
  if(focus){
   const plan=matches()?g.school.focus:planPractice(readProfile())
   $('description').textContent=plan.skill+' · '+plan.reason+' Drive your own route. Encounters vary with the road.'
   $('stats').textContent='5 min · Manual · Move for 2½ min and cover 500 m'
  }
  if(mode==='yard'&&$('maneuver').value==='lot'){
   $('description').textContent='Park in gold, return to your car, then turn right at the exit.'
   $('stats').textContent='No time limit · '+($('lotGear').value==='aids'?'Camera + alerts':'Mirrors only')
   $('help').textContent='↑ Drive · ↓ Brake · B Reverse · ← → Steer · Q / E Look · C Mirrors · R Try again · Space Pause'
  }else if(mode==='yard'){
   $('description').textContent=drillsLow[$('maneuver').value][1]
   $('stats').textContent='Hold still in gold for 1 s · 2 min limit'
   $('help').innerHTML='↑ Drive · Hold B to reverse · ↓ Brake · ← → Steer<br>Q / E Look · C Mirrors · [ ] Adjust · 1 / 2 Seat · R Try again · Space Pause'
  }
  if(mode==='pressure'){
   $('description').textContent='Drive relaxed first. Repeat from the report with pressure. '+challenges[$('challenge').value][1]
   $('stats').textContent=$('challenge').value==='night'?'3 stops · Up to 18 minutes each':'Market Square · Up to 7 minutes each'
  }
  if(craft){
   $('description').textContent=mode==='mock'?'Complete each assignment, then follow the examiner into the county. Stop at the pins and finish with independent driving.':mode==='turns'?turns[$('turnCase').value][1]:'Enter I-17 from the ramp. Follow the signs to your assigned exit. If you miss it, use the next connector.'
   $('stats').textContent=mode==='mock'?'Directions only · Timed driving · Printable review':mode==='turns'?'Finish between the gold lines · 70 seconds':'Four lanes · 65 mph target · 7 minute limit'
   $('help').innerHTML='↑ Gas · ↓ Brake · ← → Steer · Z / X Signal · C Mirrors<br>Q / E Shoulder · Space Pause'+(mode==='mock'?' · Hold B to reverse in parking · R Restart entire exam':' · R Try again')
  }
  $('go').textContent=matches()?'Resume ↗':craft?mode==='mock'?'Begin exam ↗':'Start drive ↗':mode==='yard'?'Start maneuver ↗':mode==='pressure'?'Start relaxed drive ↗':focus?'Begin practice ↗':saturday?'Start Saturday ↗':exam?'Begin assessment ↗':'Start lesson ↗'
  $('resumeNote').textContent='Illustrative simulation · No fitness or licensing score'
  $('restart').hidden=!matches()
  $('restart').textContent=mode==='mock'?'Restart exam':'Try again'
  $('varyNow').textContent=variationLabel(g.school)
  return
 }
 if(practiceMenu)$('help').innerHTML='↑ Gas · ↓ Brake · ← → Steer · Hold B to reverse<br>Q / E Look · H High beams · W Wipers · Space Pause'
 $('assist').hidden=practiceMenu&&['exit','parking'].includes($('scenario').value)
 $('replay').hidden=g.history.length<3
 $('assist').textContent='Assist: '+assists[g.assist]
 if(practiceMenu){
  const id=$('scenario').value,active=g.life.practice===id
  $('title').textContent='Practice'
  $('eyebrow').textContent='SPRING HOLLOW  /  DRIVING SCHOOL'
  $('description').textContent=drills[id][2]
  $('stats').textContent=active&&g.life.result?g.life.result:conditions[drills[id][1]]+' · Town progress stays separate'
  $('go').textContent=active&&!g.life.result?'Resume ↗':'Start practice ↗'
  $('resumeNote').textContent='Brake yourself. Press R to try again or Space to pause.'
  $('restart').hidden=!active;$('restart').textContent='Try again'
  return
 }
 $('restart').textContent='Restart trip here'
 const job=$('job').value,changed=g.job!==job,done=g.leg===2&&!changed
 const current=!$('departure').value&&!changed&&!done&&(g.trip>0||g.pin||g.leg===1)
 const dest=plan(g).dest
 const last=g.log[0]
 $('title').textContent=done?g.job==='breakfast'?'Home again':'Delivered':current?'Continue trip':'Free Roam'
 $('eyebrow').textContent=done?jobs[g.job].title.toUpperCase()+'  /  COMPLETE':'COUNTY DAYS  /  TEXAS'
 $('description').textContent=done?
  '+$'+(last.pay||0)+' · '+last.remaining+'% '+(job==='breakfast'?'coffee left':'cargo intact')+' · '+g.bumps+' contacts · '+g.reds+' red lights · '+last.miles.toFixed(1)+' mi · '+Math.floor(last.seconds/60)+':'+String(last.seconds%60).padStart(2,'0'):
  current?(dest?'Next stop · '+dest.name+'. Hold still in the gold box.':'Free drive · choose your next turn or pin a destination on the map.'):jobs[job].intro
 $('stats').textContent=day(g,weather)+' · $'+g.life.cash+' · '+Math.ceil(g.life.fuel)+'% fuel · '+(g.odometer/1609).toFixed(1)+' mi · '+g.found.length+'/'+Object.keys(places).length+' places · '+g.total+' deliveries'+(g.best[job]!==undefined?' · Best '+g.best[job]+'/100':'')
 $('resumeNote').textContent=writeFailed?'Browser storage unavailable. Progress lasts for this session.':changed&&g.leg!==2&&g.trip?'Starting this trip replaces the current errand.':current?'Parked on '+edges[g.edge].road.name+' · saved locally':g.assist===2?'Relaxed follows GPS. Brake for lights and stops.':'Choose your own turns with the arrow keys.'
 $('go').textContent=$('departure').value?'Start here ↗':current?'Resume ↗':done?'Drive again ↗':'Start drive ↗'
 $('assist').textContent='Assist: '+assists[g.assist]
 $('restart').hidden=!current
}
$('job').onchange=()=>{menu();showBoard()}
$('pin').onchange=()=>showBoard($('pin').value)
for(const select of document.querySelectorAll('select'))select.addEventListener('change',()=>select.blur())
function screen(next){
 narrator.stop()
 $('blood').hidden=next==='drive'||next==='replay'
 document.title=g.school?.lot?'Slideways Open Road — Parking Lot Free Drive':g.school?.market?'Slideways Open Road — Market parking lot':'Slideways Open Road — Cedar County'
 document.body.classList.toggle('market',!!g.school?.market&&next==='drive')
 ride.reset();keysDrive.reset();signals(null)
 mode=next;frontState();held.clear();look=mouse=0
 previousFrame=null
 $('report').hidden=next!=='report';$('strip').hidden=next!=='watch'
 document.querySelector('nav').hidden=next==='report'||next==='watch'
 if(next==='report'||next==='watch'){
  for(const id of ['mission','keys','pause','toast','menu'])$(id).hidden=true
  document.activeElement?.blur()
  return
 }
 const driving=mode==='drive'||mode==='replay'
 $('menu').hidden=driving;$('mission').hidden=!driving;$('keys').hidden=!driving;$('pause').hidden=!driving
 $('toast').hidden=true;$('replay').hidden=g.history.length<3
 $('pause').textContent=next==='replay'?'Exit replay':'Pause Ⅱ'
 if(driving){board=false;showBoard();document.activeElement?.blur()}
 else{if(next!=='intro')save();menu();showBoard()}
}
function go(fresh=false,pin=null){
 if(homeMenu){roll();return}
 if(g.roam){screen('drive');return}
 $('manual').close()
 if(schoolMenu){
  if(!matches())startLesson()
  else if(fresh)$('retryLesson').click()
  else screen('drive')
  return
 }
 if(practiceMenu){
  if(fresh||g.life.practice!==$('scenario').value||g.life.result)startPractice()
  else screen('drive')
  return
 }
 if(g.walk&&(fresh||$('departure').value||pin||$('job').value!==g.job||$('vehicle').value!==g.vehicle)){g.walk=null;g.inside=null;delete g.room;shop(g)}
 const id=$('job').value
 const start=places[$('departure').value]
 if(start){
  g.life.flat=false;g.life.turnBack=false;g.life.horn=0;g.life.blink=0
  put(g,edges[start.road],Math.max(12,start.s-(start.id==='home'||$('parkHere').checked?0:74)))
  $('departure').value='';$('parkingChoice').hidden=true;fresh=true
 }
 if(fresh||g.leg===2||g.job!==id){g.life.favor=null;takeJob(g,id)}
 if(pin)navigate(g,pin)
 else if(start&&id==='free'&&start.id!=='home')navigate(g,start.id)
 if(g.vehicle!==$('vehicle').value){
  changeBody(g,$('vehicle').value);g.gear=1;g.rpm=850;g.v=0;g.cruise=0
 }
 save();audioStart();screen('drive')
}
function pause(){
 if(mode==='arcade'){race.pause();return}
 if(loop.active){if(!loop.open){held.clear();loop.pause()}return}
 if($('manual').open)return
 if(g.inside){$('leave').click();return}
 if(mode==='replay')screen(previous)
 else if(mode==='drive')screen('paused')
 else if(board)toggleMap()
 else go()
}
$('go').onclick=()=>go()
$('restart').onclick=()=>{if(!town)recover(g);go(true)}
$('restart').textContent='Restart trip here'
$('pause').onclick=()=>pause()
$('replay').onclick=()=>instant(g.history)
function toggleAssist(){
 g.assist=(g.assist+2)%3
 message(g,assists[g.assist]);menu()
}
function news(){
 if(!g.life.days||g.inside||mode==='replay')return
 const d=g.life.days,sky=climate(conditions[weather],g.elapsed,g.life)
 $('stamp').textContent=edition(g)+' · '+sky.clock+' · '+seasons[g.life.season||0]
 $('columns').replaceChildren()
 for(const [title,line] of headlines(g)){
  const story=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p')
  h.textContent=title;p.textContent=line;story.append(h,p);$('columns').append(story)
 }
 const sightings=Object.entries(d.journal).map(([k,location])=>k+' at '+location)
 $('ledger').textContent=['KCDR 91.7   /   '+program(sky.hour)+'   •   '+(sky.snow?'Snow':d.auto?forecast(g.elapsed,g.life):conditions[weather]),'Wildlife journal   /   '+(sightings.join(' · ')||'Photograph animals with P. View pictures with Y.'),'Field notes   /   '+(d.finds.join(' · ')||'Look for trail signs near county stops.'),'Neighbors   /   '+(Object.keys(d.greetings).join(' · ')||'Walk up and press E to introduce yourself.')].join('\n')
 $('fronts').textContent=d.auto?'Use fixed weather':'Enable passing storms'
 held.clear();if(!$('paper').open)$('paper').showModal()
}
$('paperBtn').onclick=news
$('fold').onclick=()=>$('paper').close()
$('fronts').onclick=()=>{g.life.days.auto=!g.life.days.auto;news();save()}
function changeWeather(){
 if(g.life.days)g.life.days.auto=false
 weather=(weather+1)%conditions.length;wipers=climate(conditions[weather],g.elapsed,g.life).rain
 $('weather').textContent=conditions[weather]
}
function mute(){
 sound=!sound;if(!sound)narrator.stop();$('sound').textContent=sound?'Sound on':'Sound off'
 if(sound&&(mode==='drive'||mode==='arcade'))audioStart()
}
$('assist').onclick=toggleAssist;$('weather').onclick=changeWeather;$('sound').onclick=mute
for(const b of document.querySelectorAll('nav button, #menu button'))b.addEventListener('click',()=>b.blur())
function repairFlat(g){
 if(!g.life.flat)return false
 if(Math.abs(g.v)>.22)message(g,'Stop before fitting the spare')
 else{g.life.flat=false;message(g,'Spare fitted')}
 return true
}
function cruise(){
 g.cruise=g.cruise||g.v<3?0:g.v;held.delete('arrowup')
 message(g,g.cruise?'Adaptive cruise · '+mph(g.v)+' mph · brake for lights':'Cruise off')
}
function indicate(label){
 label=direction(label)
 const l=g.life
 l.blink=label==='Left'?-1:label==='Right'?1:0;l.blinked=g.elapsed;l.from=g.edge
 message(g,choose(g,label))
}
addEventListener('keydown',e=>{
 if(surroundView.active||field.active||document.querySelector('#progressLab[open]')||studio.open||roomSetup.open||guide.open)return
 if(mode==='arcade'){
  if(e.key.toLowerCase()==='m'&&!e.repeat&&!e.metaKey)mute()
  else{if(sound&&audio?.state==='suspended')audio.resume();race.key(e)}
  return
 }
 if($('choice').open||loop.open)return
 if(!homeMenu&&mode==='intro'&&e.key==='Escape'&&!document.querySelector('dialog[open]')){home();return}
 if(document.querySelector('#profile[open],#sandbox[open],#academy[open],#recall[open]'))return
 if(e.metaKey||e.altKey||e.ctrlKey||['SELECT','INPUT'].includes(e.target.tagName))return
 if($('album').open||$('outing').open)return
 if($('paper').open){if(e.key.toLowerCase()==='u')$('paper').close();return}
 const k=e.key.toLowerCase()
 if($('manual').open){
  if(k==='?'||k==='/'||k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)($('resumeHelp').hidden?$('closeHelp'):$('resumeHelp')).click()}
  return
 }
 if((mode==='drive'||mode==='paused')&&(k==='?'||k==='/')&&!loop.active&&!g.inside&&!board){e.preventDefault();if(!e.repeat)help();return}
 if(mode==='report'||mode==='watch'){
  if(mode==='report'&&k==='r'&&!e.repeat){e.preventDefault();$('retryLesson').click();return}
  if(k==='escape')$(mode==='report'?'closeReport':'backReport').click()
  if(mode==='watch'&&k==='k'&&!e.repeat)$('angle').click()
  if(mode==='watch'&&k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)$('playClip').click()}
  return
 }
 if(schoolMenu){
  if(g.school?.market&&mode==='drive'&&sound&&audio?.state==='suspended')audio.resume()
  if((k==='enter'||k===' ')&&['BUTTON','SUMMARY'].includes(e.target.tagName))return
  if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()
  if(e.repeat)return
  if(k==='m')mute()
  if(k===' '||k==='escape'&&mode==='drive'||k==='enter'&&mode!=='drive'){pause();return}
  if(k==='escape'&&mode==='paused'&&matches()){screen('drive');return}
  if(mode!=='drive')return
  if(k==='u'&&g.school.county&&g.life.turnBack&&Math.abs(g.v)<.5){
   const e=edges[g.edge]
   const reverse=Object.values(edges).find(n=>n.road===e.road&&n!==e)
   put(g,reverse,Math.max(5,e.len-g.u));g.life.turnBack=false;return
  }
  if(k==='r'){$('retryLesson').click();return}
  if(k==='f')recognize(g)
  if(k==='g'){g.life.horn=.5;g.life.sound='horn';g.life.soundAt=g.elapsed}
  if(k==='1'||k==='2')g.life.seat=clamp((g.life.seat||0)+(k==='1'?-.07:.07),-.28,.35)
  if(k==='h')g.life.high=!g.life.high
  if(k==='l')g.life.hazards=!g.life.hazards
  if(k==='d')g.life.defrost=!g.life.defrost
  if(k==='['||k===']')g.life.mirror=clamp(g.life.mirror+(k==='['?-.06:.06),-.18,.42)
  if(k==='w')wipers=!wipers
  if(k==='z'||k==='x'||k==='v')indicate({z:'Left',x:'Right',v:'Straight'}[k])
  held.add(k);return
 }
 if(homeMenu){
  if(mode==='replay'){
   if(k===' '||k==='escape'){e.preventDefault();if(!e.repeat)pause()}
   return
  }
  if(e.target.tagName==='SUMMARY')return
  if((k==='enter'||k==='arrowup'||k===' ')&&e.target.tagName!=='BUTTON'){e.preventDefault();roll()}
  return
 }
 if(g.roam){
  if(k==='y'&&!loop.active&&mode==='drive'){held.add(k);return}
  if(loop.active&&['r','j','t','u','k','f'].includes(k))return
  if(sound&&audio?.state==='suspended'&&mode==='drive')audio.resume()
  if(k==='d'&&mode==='drive'&&!e.repeat){g.life.defrost=!g.life.defrost;message(g,g.life.defrost?'Defrost on':'Defrost off');return}
  if(k==='j'){if(!e.repeat&&mode==='drive')instant(g.roam.clip.length?g.roam.clip:g.history);return}
  if(['a','t','i','p','y','f','n','?','/'].includes(k)||k==='u'&&!g.life.turnBack)return
  if(k==='r'&&mode==='drive'&&!e.repeat){if(!seriousStop(g)){recover(g);loop.start(g);g.life.flat=false}return}
 }
 if(k==='u'&&!g.life.turnBack&&!e.repeat){news();return}
 if(k==='y'&&!e.repeat&&!g.inside){if(mode==='drive')pause();$('album').showModal();return}
 if((k==='enter'||k===' ')&&['BUTTON','SUMMARY'].includes(e.target.tagName))return
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(board&&k==='enter'){$('route').click();return}
 if(g.inside){if(k==='f'||k==='escape')$('leave').click();else held.add(k);return}
 if(mode==='drive'&&seriousStop(g)&&![' ','escape','m','r'].includes(k))return
 if(mode==='drive'){
  const l=g.life
  if(k==='p'){photo=true;return}
  if(k==='i'&&!l.practice){l.season=((l.season||0)+1)%4;message(g,seasons[l.season]);return}
  if(l.days&&['1','2','-','=','+'].includes(k)){
   const d=l.days
   if(k==='1'||k==='2'){d.seat=g.life.seat=clamp((g.life.seat||0)+(k==='1'?-.06:.06),-.24,.3);message(g,'Seat height · '+Math.round(d.seat*100)+' cm')}
   else{d.zoom=clamp((d.zoom||0)+(k==='-'?4:-4),-16,16);message(g,'Field of view · '+d.zoom+'° offset')}
   return
  }
  if(k==='k'&&!g.walk){l.camera=((l.camera||0)+1)%4;message(g,['Driver','Hood','Chase','Roadside'][l.camera]);return}
  if(k==='n'){l.radio=!l.radio;message(g,l.radio?'KCDR 91.7 · '+conditions[weather]+' · County radio':'Radio off');return}
  if(k==='o'){l.window=!l.window;message(g,l.window?'Window open':'Window closed');return}
  if(k==='d'){l.washed=g.elapsed;l.dirt=0;message(g,'Washing windshield');return}
  if(k==='f'){outside(g);held.clear();return}
  if(g.walk){if(k==='e')visit();else if(k==='j')toggleMap();else if(k==='t')changeWeather();else if(k==='m')mute();else if(k==='escape'||k===' ')pause();else held.add(k);return}
  if(k==='u'&&l.turnBack&&(!town||g.roam)&&Math.abs(g.v)<.25){
   const e=edges[g.edge],back=Object.values(edges).find(n=>n!==e&&n.road===e.road)
   put(g,back,e.len-g.u);l.turnBack=false;message(g,'Route updated');return
  }
  if(k==='h'){l.high=!l.high;message(g,l.high?'High beams':'Low beams')}
  if(k==='l'){l.hazards=!l.hazards;message(g,l.hazards?'Hazards on':'Hazards off')}
  if(k==='g'){l.horn=.5;l.sound='horn';l.soundAt=g.elapsed}
  if(k==='['||k===']'){l.mirror=clamp(l.mirror+(k==='['?-.06:.06),-.18,.42);message(g,'Mirror angle · '+Math.round((l.mirror+.27)*57.3)+'°')}
 }
 if(k==='j'){toggleMap();return}
 if(k===' '||k==='escape'&&(board||mode==='drive'||mode==='replay'||mode==='paused'&&g.roam)){pause();return}
 if(k==='enter'&&mode!=='drive'&&mode!=='replay'||k==='arrowup'&&mode==='intro')go()
 if(k==='t')changeWeather()
 if(k==='a'&&!$('assist').hidden)toggleAssist()
 if(k==='m')mute()
 if(k==='w')wipers=!wipers
 if(mode!=='drive')return
 if(k==='c'&&!loop.active)cruise()
 if(k==='r'&&repairFlat(g)){return}
 if(k==='r'){if(town)startPractice();else{recover(g);if(!g.life.fuel){g.life.fuel=12;message(g,'Roadside reserve · 12%')}}}
 if(k==='z'||k==='x'||k==='v')indicate({z:'Left',x:'Right',v:'Straight'}[k])
 held.add(k)
})
addEventListener('keyup',e=>{if(mode==='arcade')race.up(e);held.delete(e.key.toLowerCase())})
addEventListener('blur',()=>{if(mode==='arcade'&&!race.paused){race.pause();return}if($('outing').open||$('recall').open)return;if(mode==='drive'||mode==='replay'){if(g.inside)$('leave').click();pause()}})
addEventListener('mousemove',e=>{if(e.buttons===1)mouse=clamp(mouse+axis*e.movementX*.004,-1.1,1.1)})
addEventListener('mouseup',()=>mouse=0)
const down=k=>held.has(k)
let buttons=[]
function controller(){
 if($('manual').open||roomSetup.open||loop.open||$('recall').open||$('academy').open)return {}
 const pads=navigator.getGamepads?.()||[]
 const wheel=roomSetup.wheel()
 if(wheel.turn!=null)return wheel
 const pad=pads.find(p=>p?.mapping==='standard')
 if(!pad){buttons=[];return {}}
 const value=i=>pad.buttons[i]?.value||0
 const pressed=i=>value(i)>.55&&!buttons[i]
 if(pressed(9)&&mode!=='report'&&mode!=='watch')pause()
 if(mode==='drive'&&!seriousStop(g)){
  if(pressed(4))indicate('Left')
  if(pressed(5))indicate('Right')
  if(g.school&&pressed(0))recognize(g)
  if(!g.school&&!g.pair&&pressed(0))cruise()
  if(!g.school&&!loop.active&&pressed(3)){recover(g);if(g.roam)loop.start(g)}
 }
 buttons=pad.buttons.map(b=>b.pressed)
 const x=pad.axes[0]
 return {turn:Math.abs(x)<.12?0:x*Math.abs(x),gas:value(7),brake:value(6),reverse:!!value(1)}
}
function updateHUD(){
 if(g.school){
  const s=g.school,e=s.event,coach=s.mode==='instruction'&&e.cue!==null
  $('destination').textContent=s.book?'Exam '+(s.part+1)+' / '+s.book.tasks.length+' · '+s.assignment:s.county?edges[g.edge].road.name:coach?catalog[e.id][0]:g.sessionLabel
  $('cue').textContent=s.road||s.yard?s.direction:g.life.turnBack?'Road closed · U to turn back':s.final?(s.mode==='saturday'?(s.visits+1)+' / 4 · ':'')+(s.direction||'Follow the route'):s.county?'Route of your choice · Target '+limit(g)+' mph':s.next?'Continue when clear · ↑ Reach 34 mph':coach?catalog[e.id][3]:'Scan the road and mirrors'
  if(coach)s.hint=catalog[e.id][3]
  if(s.final||s.road||s.book||s.focus||s.coachVoice){
   if(s.coachVoice&&!s.announcement&&sound&&$('voice').value==='on')narrator.say(s.coachVoice)
   s.coachVoice=''
   if(s.announcement&&sound&&$('voice').value==='on')narrator.say(s.announcement)
   s.announcement=''
  }else narrator.update(g,coach&&sound&&$('voice').value==='on')
  $('keys').textContent=s.road?'↑ Gas　↓ Brake　Z / X Signal　C Mirrors　Q / E Shoulder　Space Pause':s.lot?'↑ Drive　↓ Brake　← → Steer　B Reverse　Q / E Look　C Mirrors　R Try again　Space Pause':s.market?'Hold B to reverse　↓ Brake　↑ Forward　Q / E Look　C Mirrors　R Try again　Space Pause':s.yard?'↑ Drive　B Reverse　↓ Brake　← → Steer　Q / E Look　C Mirrors　Space Pause':s.mode==='saturday'||s.pressure?'↑ Gas　 ↓ Brake　 ← → Steer　 Z / X Signal　 V Straight　 W Wipers　 Space Pause':'↑ Gas　 ↓ Brake　 ← → Steer　 F Mark hazard　 Q / E Shoulder　 C Mirrors　 Space Pause'
  if(s.book)$('keys').textContent=$('keys').textContent.replace('　R Try again','')+'　R Restart exam'
  if(s.lot){
   const a=g.alert,side=a?.side<0?'LEFT':a?.side>0?'RIGHT':'CENTER'
   $('destination').textContent=g.sessionLabel+' · '+(g.life.flurries?'Snow':conditions[weather])
   if(a)$('cue').textContent+=' · '+(a.cross?'Cross traffic':(a.rear?'Rear ':'Front ')+Math.round(a.distance*100)+' cm')+' '+side
  }
  const marked=s.time-(s.lastMark??-1)<.65
  $('toast').hidden=!g.life.autoBrake&&!marked&&!s.tip&&!s.message
  $('toast').textContent=g.life.autoBrake?'Brake assist':marked?'Marked':s.tip||s.message||''
  return
 }
 if(mode==='replay'){
  $('destination').textContent='Instant replay';$('cue').textContent='Space to return';$('keys').hidden=true;return
 }
 $('toast').hidden=g.notice<=0||!!g.life.result;$('toast').textContent=g.note
 if(g.roam){
  const sky=climate(conditions[weather],g.elapsed,g.life),nav=plan(g)
  $('destination').textContent=nav.e.road.name+' · '+sky.clock+' · '+sky.label
  $('cue').textContent=g.life.turnBack?'Road closed · stop, then U to turn back':g.life.condensation>.28?'D · Defrost windshield':g.life.flat?'Flat tire · stop for service':!g.life.fuel?'Out of fuel · pause for service':nav.junction<120?nav.turn+' · '+nav.next.road.name+' · '+Math.round(nav.junction*3.28)+' ft':g.trip<45?'↑ Gas · ↓ Brake · ← → Steer':'Just Drive'
  $('keys').textContent='↑ Gas　↓ Brake　← → Steer　Z / X Signal　Q / E Look　Y Mirrors　Space Pause'
  if(loop.active)$('keys').textContent='Z / X Signal　 Q / E Look　 C Mirrors　 Space Pause'
  loop.hud(g)
  $('keys').hidden=g.elapsed>16
  return
 }
 if(specialHUD(g))return
 $('keys').textContent='↑ Gas　 ↓ Brake　 ← → Steer　 Z / X Turn　 J Map　 F Get out　 K View　 ? Controls'
 const {dest,e,next,distance:d,turn:dir,junction}=plan(g),light=signalAhead(g)
 if(g.life.days)light.color=countyLight(e,g.elapsed)
 const close=Math.abs(d)<7
 const brake=g.v*g.v/(g.surface==='asphalt'?15:8)+Math.max(4,g.v*.5)
 let cue=dest?'Follow the gold route':'J · Town map'
 if(g.trip<38)cue='↑ Gas · ↓ Brake · J Map'
 if(junction<155){
  const opts=choices(e).map(n=>({Straight:'V ↑',Left:uk?'X ←':'Z ←',Right:uk?'Z →':'X →'}[turn(e,n)])).join('   ')
  cue=dir+' · '+next.road.name+' · '+Math.round(Math.max(0,junction)*3.28)+' ft  '+opts
  if(g.life.days&&e.to==='E'&&light.gap>0)cue='STOP · '+cue
  if(g.life.days&&e.to==='P'&&light.gap>0)cue='YIELD · '+cue
  if(light.gap>0&&light.color!=='open')cue=light.color.toUpperCase()+' · '+cue
 }
 if(dest&&dest.road===e.id&&g.u>dest.s+12&&g.u<dest.s+95)cue='Missed stop · R to reposition'
 else if(d<145)cue=d<= -7?'Missed stop · R to reposition':close?Math.abs(g.d-strip(e,g.u))>1.9?'Center in the gold box':g.hold?'Hold still…':'Brake to a stop':d<brake?'↓ Brake now':'Slow down · stop inside the gold box'
 if(nearby(g)<Math.min(21,brake+6)&&g.v>3)cue='Traffic ahead · leave room'
 $('destination').textContent=(dest?dest.name:e.road.name)+(g.leg===1?' · '+jobs[g.job].cargo+' '+Math.round(g.coffee)+'%':'')
 if(g.life.autoBrake)cue='Assist braking · check the road'
 if(worksDay(g)===2&&dest&&['M','L'].includes(e.to)&&junction<115)cue='Main St detour · '+cue
 if(g.life.turnBack)cue='Road closed · stop and press U to turn back'
 if(g.life.camera)$('destination').textContent+= ' · '+mph(g.v)+' mph'
 if(g.life.flat)cue='Flat tire · Stop and press R for the spare'
 if(!g.life.fuel)cue='Empty tank · R for roadside fuel'
 if(!dest&&stops.some(p=>Math.hypot(g.x-p.x,g.z-p.z)<14))cue='F · Step out and follow the trail'
 if(g.life.favor&&Math.hypot(g.x-places[g.life.favor.to].x,g.z-places[g.life.favor.to].z)<14)cue='Park here · F to get out, E to deliver'
 $('cue').textContent=cue
 $('keys').hidden=g.elapsed-g.started>10
}
addEventListener('roadtexture',()=>previousFrame=null)
let previousFrame,last=performance.now(),acc=0
// Keep a recovery path visible if a renderer failure interrupts the frame loop.
function frame(now){
 try{driveFrame(now)}
 catch(error){
  held.clear()
  audio?.suspend()
  const box=document.createElement('dialog')
  box.setAttribute('aria-label','Drive interrupted')
  const message=document.createElement('p'),retry=document.createElement('button')
  message.textContent='Drive interrupted. '+error.message
  retry.textContent='Reload Open Road'
  retry.onclick=()=>location.reload()
  box.append(message,retry);document.body.append(box);box.showModal()
  throw error
 }
}
function driveFrame(now){
 if(surroundView.active){surroundView.frame(now);last=now;requestAnimationFrame(frame);return}
 if(field.active){field.frame(now);last=now;requestAnimationFrame(frame);return}
 if($('riderReplay').open){
  const replay=loop.replay(now)
  draw(replay,conditions[weather],replay.life.look||0,false,0,graphic)
  render(replay,conditions[weather],replay.life.look||0,false)
  last=now;requestAnimationFrame(frame);return
 }
 if(studio.open){studio.frame(now);last=now;requestAnimationFrame(frame);return}
 if(mode==='drive'&&!loop.open&&!roomSetup.open){studio.measure(now-last);roomSetup.measure(now-last)}
 if(mode==='arcade'||homeMenu&&mode==='intro'){
  if(audio)for(const gain of [volume,harmGain,rainGain,roadNoise,thunder,passTone])gain.gain.setTargetAtTime(0,audio.currentTime,.04)
  if(audio)motor(g,false,0,false,false)
  if(mode==='arcade')race.draw(now)
  else scenery.draw(now)
  last=now;requestAnimationFrame(frame);return
 }
 const sky=climate(conditions[weather],g.elapsed,g.life),pad=controller()
 if(g.life.days)g.life.days.base=sky.start
 $('showHelp').hidden=mode!=='drive'&&mode!=='paused'||loop.active||!!g.inside||board
 $('paperBtn').hidden=homeMenu||!!g.roam||schoolMenu||!!g.life.practice||!!g.inside
 $('weather').textContent=sky.snow?'Snow':sky.front>.6?sky.storm?'Storm':'Showers':conditions[weather]
 const dt=Math.min(.1,(now-last)/1000);last=now
 let view=g
 roomSetup.apply(g)
 const reading=roomSetup.open||loop.open||$('paper').open||$('album').open||$('recall').open
 if(mode==='drive'&&!reading){
  if(g.roam){g.life.flurries=sky.snow;if(sound&&!audio&&held.size)audioStart()}
  if(g.inside)indoorStep(g,axis*(Number(down('arrowright'))-Number(down('arrowleft'))),Number(down('arrowup'))-Number(down('arrowdown')),dt)
  else{acc+=dt;accumulate(g.life,sky,dt)}
  const leg=g.leg
  if(!g.school?.county&&g.life.days?.auto&&sky.rain!==!!g.life.days.raining)wipers=sky.rain
  if(g.life.days)g.life.days.raining=!!sky.rain
  const glance=axis*(Number(down('e'))-Number(down('q')))
  roomSetup.track(now)
  g.life.headLift=roomSetup.lift
  look+=((mouse+roomSetup.look+glance*(g.school||g.roam?1.98:1))-look)*(1-Math.exp(-dt*10))
  g.life.lean+=((glance*.23)-(g.life.lean||0))*(1-Math.exp(-dt*13))
  g.life.aspect=innerWidth/innerHeight
  g.life.visibilityRange=sky.fog;g.life.dark=sky.night
  g.life.spray=Math.max(spray(g,sky.wet),(g.life.spray||0)-dt*(wipers?1.8:.9))
  const input={look,mirror:down(g.roam&&!loop.active?'y':'c'),turn:axis*(Number(down('arrowright'))-Number(down('arrowleft')))||axis*(pad.turn||0),gas:down('arrowup')||pad.gas,hour:sky.hour,weekend:g.school?.mode==='saturday'||['Sat','Sun'].includes(day(g,weather)),storm:sky.storm,night:sky.night,gust:sky.gust,fog:sky.bank>.4||conditions[weather]==='Fog',brake:down('arrowdown')||pad.brake,gentle:down('shift'),reverse:down('b')||pad.reverse,wet:sky.wet}
  const pressed={turn:Number(down('arrowright'))-Number(down('arrowleft')),gas:down('arrowup'),brake:down('arrowdown')}
  while(acc>=1/90&&g.leg!==2){
   if(acc<2/90||g.trafficTime+1/90>=.05)ride.before(g)
   const axes=keysDrive.step(pressed,pad,g.v,1/90)
   input.turn=axes.turn*axis;input.gas=axes.gas;input.brake=axes.brake
   if(g.walk)walk(g,{step:Number(down('arrowup'))-Number(down('arrowdown')),turn:input.turn||0,side:0,fast:down('shift')},1/90)
   if(g.roam){
    g.life.check=input.mirror;g.life.look=look
    if(loop.step(g,input,1/90,weather,wipers)){held.clear();acc=0;break}
   }
   else if(g.road)courseStep(g,input,1/90)
   else if(g.yard)yardStep(g,input,1/90)
   else if(g.school?.county)countyStep(g,input,1/90)
   else if(g.school)step(g,input,1/90)
   else simulate(g,input,1/90)
   if(seriousStop(g))held.clear()
   acc-=1/90
   if(g.school)teach(g)
   if(g.school&&!g.school.done&&freeze(g.school,held,narrator.stop)){acc=0;break}
   if(g.school?.done){acc=0;gradePart(g.school);record(g.school);screen('report');review.show(g.school,true);break}
  }
  if(g.life.blink&&(g.life.from!==g.edge||g.elapsed-g.life.blinked>12))g.life.blink=0
  if($('recall').open)look=mouse=0
  if(g.leg!==leg){ping();save();if(g.leg===2)screen('done')}
  if(g.elapsed-lastSave>5)save()
 }else if(mode==='watch')view=review.frame(dt)
 else if(mode==='replay'){
  const start=replayClip[0].elapsed
  const fx=roadsidePreview&&replayClip.at(-1).life?.impact
  const age=start+replayTime-fx?.at
  replayTime+=dt*(fx?.target&&age>=0&&age<1.55?.56:1)
  const clock=start+replayTime
  view=replayClip.find(item=>item.elapsed>=clock)
  if(view?.flock)view={...view,elapsed:clock}
  if(view&&fx?.target&&clock>=fx.at&&(!fx.launch||clock-fx.at<fx.launch.duration+.45)){
   view={...view,elapsed:clock,roadsideImpact:true,life:{...view.life,camera:3}}
  }
  if(!view){view=g;screen(previous)}
 }
 if(audio){
  const active=mode==='drive'&&sound&&!g.walk&&!reading,t=audio.currentTime
  const set=(param,val)=>param.setTargetAtTime(val,t,.07)
  if(mode==='replay')playSounds(view,sound,false,replayClip)
  else playSounds(g,active,mode==='drive'&&sound&&!!g.walk&&!g.inside&&!reading)
  wingSound(audio,view,active||mode==='replay'&&sound)
  if(active&&g.alert&&t>=(g.nextBeep||0)){
   const a=g.alert,tone=audio.createOscillator(),pan=audio.createStereoPanner(),gain=audio.createGain()
   tone.frequency.value=a.cross?1240:840;pan.pan.value=axis*a.side*.86
   gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.065,t+.008)
   gain.gain.exponentialRampToValueAtTime(.001,t+.105)
   tone.connect(gain).connect(pan).connect(audio.destination);tone.start(t);tone.stop(t+.11)
   g.nextBeep=t+(a.cross?.22:.13+a.distance*.36)
  }
  const duck=cabinGain(g)*(window.speechSynthesis?.speaking?.36:1)
  const coupling=motor(g,active,roomSetup.ambience*duck,wipers||g.elapsed-g.life.washed<2.4,sky.wet)
  radio(g,active&&duck>.75,conditions[weather])
  const frequency=fleet[view.vehicle].pitch*view.rpm/25*(1+.043*view.load)
  set(volume.gain,active?(.038+.046*view.load):0);set(engine.frequency,frequency)
  set(harmonic.frequency,frequency*2.01);set(harmGain.gain,active?.024*view.load:0)
  const since=(g.elapsed%24)-11.1
  set(thunder.gain,active&&sky.storm&&since>0?duck*.72*Math.exp(-since*1.35):0)
  const outdoors=mode==='drive'&&sound&&!reading&&g.walk&&!g.inside
  const mist=(g.walk||g),waterfall=clamp(1-Math.hypot(mist.x-places.park.x,mist.z-places.park.z)/77,0,1)
  set(rainGain.gain,active||outdoors?duck*((sky.rain?.14:0)+waterfall*(outdoors||g.life.window?.28:.046)):0)
  let distance=42,side=0
  for(const other of [...g.cars,...(g.actors||[]).filter(a=>a.type==='car')]){
   const dx=other.x-g.x,dz=other.z-g.z,r=Math.hypot(dx,dz)
   if(r<distance&&other.v>4){distance=r;side=dx*Math.cos(g.h)+dz*Math.sin(g.h)}
  }
  set(passPan.pan,axis*clamp(side/5,-1,1))
  set(passTone.gain,active?duck*(g.life.window?1:.62)*(1-distance/42)**3:0)
  const gravel=view.surface==='gravel'
  const seam=Math.sin((view.s||0)*.41)**24
  set(roadPan.pan,axis*clamp(((view.d??2.15)-2.15)*.28,-.65,.65))
  set(roadTone.frequency,(gravel?460:sky.wet?2100:940)*(1-.35*seam))
  set(roadNoise.gain,active?coupling*(g.life.window?1.85:1)*Math.abs(view.v)*(1+.38*seam)*(gravel?.019:sky.wet?.008:.004):0)
 }
 signals(mode==='drive'&&!reading&&!board&&!seriousStop(g)?g:null,sound?audio:null)
 const onRoad=mode==='drive'||mode==='replay'
 consequenceView(onRoad||mode==='watch'?view:null,graphic)
 if(onRoad&&!$('recall').open)updateHUD()
 const keyframe=[mode,weather,wipers,g.assist,innerWidth,innerHeight].join()
 if(mode==='drive'||mode==='replay'||mode==='watch'||keyframe!==previousFrame){
  if(mode==='drive'&&!reading&&!photo)view=ride.frame(g,acc)
  const gaze=mode==='watch'&&view.life.camera===0?view.life.look||0:look
  if(!view.walk)draw(view,conditions[view.clipWeather??weather],gaze,wipers||view.elapsed-view.life.washed<2.4,view.assist,graphic)
  view.capture=photo
  const subject=render(view,conditions[view.clipWeather??weather],gaze,wipers||view.elapsed-view.life.washed<2.4)
  delete view.capture
  if(photo){photo=false;snap(g,subject);save()}
  previousFrame=keyframe
 }
 requestAnimationFrame(frame)
}
import {mountGuide,activities,sections} from './mode-guide.mjs'
function launchActivity(item){
 if(item.button==='challengesRoad'){options(false);return}
 if(item.button){$(item.button).click();return}
 if(item.scenario){$('scenario').value=item.scenario;tabs(true);startPractice();return}
 $('session').value=item.session
 if(item.lesson)$('lesson').value=item.lesson
 if(item.minutes)$('examMinutes').value=String(item.minutes)
 if(item.variant)$({yard:'maneuver',turns:'turnCase',pressure:'challenge'}[item.session]).value=item.variant
 $('support').value='0'
 tabs(false,true);startLesson()
}
const surroundView=surroundSchool(draw,render,()=>{previousFrame=null;scenery.refresh()})
$('surroundLab').onclick=()=>surroundView.open()
const field=fieldSchool(draw,render,()=>{previousFrame=null;scenery.refresh()})
$('spaceLab').onclick=()=>field.open('bumper')
$('visibilityLab').onclick=()=>field.open('blind')
$('instructorLab').onclick=()=>openLog(launchActivity)
$('viewLog').onclick=()=>{$('profile').close();openLog(launchActivity)}
$('uncertainLab').onclick=()=>{
 $('session').value='practice';$('support').value='0'
 tabs(false,true);startLesson(Math.random(),null,null,true)
}
const guide=mountGuide(launchActivity)
screen('intro')
const entry=new URLSearchParams(location.search).get('mode')
if(entry==='guide'){
 const id=new URLSearchParams(location.search).get('activity')
 const item=activities.find(a=>a.id===id)
 if(item)launchActivity(item.lesson&&new URLSearchParams(location.search).get('feedback')==='after'?{...item,session:'practice'}:item)
}
if(entry==='free')explore()
if(entry==='school')school('instruction')
if(entry==='exam')school('mock')
if(entry==='challenges')options(false)
if(entry==='predict')$('predictRoad').click()
if(entry==='mayhem')mayhem()
if(entry==='drive')roll()
if(entry==='market')parkRoad()
if(entry==='lot'){
 const trip=new URLSearchParams(location.search).get('trip')
 lotRoad(/^[0-9]{4}$/.test(trip)?Number(trip)/10000:undefined)
}
requestAnimationFrame(frame)
