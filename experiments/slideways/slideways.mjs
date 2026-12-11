import {advanceDriveThrough,createDriveThrough,driveThroughFeedback} from './drive-through.mjs?v=atmosphere-1';
import {advanceParkingLotExit,createParkingLotExit,parkingLotExitFeedback} from './parking-lot-exit.mjs';
import {createParallelParking,observeParking,parkingFeedback} from './parallel-parking.mjs?v=parallel-parking-20261205';
import {createUnpredictableDriver,advanceUnpredictableDriver,sampleUnpredictableReplay} from './unpredictable-driver.mjs?v=atmosphere-1';
import {continueStreetContact} from './street-contact.mjs?v=neighborhood-crossings-20261205';
import {kidsInput,mountKidsControls,kidsTireEffects,mountKidsTires,potholePuncture,KIDS_WHEEL_NAMES} from './kids-drive.mjs?v=foley-20261201';
import {DEFAULT_BIOME,PRACTICE_BIOMES} from './practice-biomes.mjs?v=biomes-20261130';
import {createWindshieldSplats,addWindshieldSplat} from './windshield-splats.mjs?v=windshield-20261130';
import {createRunEnding} from './run-ending.mjs?v=keyboard-20261204';
import {mountBrakingLab} from './braking-lab.mjs?v=shared-art-20261205';
import {mountNightHighway} from './night-highway-ui.mjs?v=nh-focus-1';
import {stepSubdivision} from './subdivision-layout.mjs?v=technique-20261130';
import {createTraffic,advanceTraffic,trafficContact} from './traffic.mjs?v=atmosphere-1';
import {drivingMetrics,visibilityLessons} from './driving-coach.mjs?v=night-driving-20261205';
import {drawWeatherGlass,wiperAngle} from './weather-view.mjs?v=optics-20261205';
import {ambienceLevels} from './ambience.mjs?v=atmosphere-1';
import {withTimeOfDay,timeOfDayOf,timeOfDayAdjustable,conditionsLabel} from './time-of-day.mjs?v=atmosphere-1';
import {sprinklerWetAt} from './street-life.mjs?v=atmosphere-1';
import {ENVIRONMENTS,createEnvironmentRun,environmentContact} from './environments.mjs?v=atmosphere-1';
import {renderEnvironmentMap,environmentDrivingNote} from './environment-view.mjs?v=atmosphere-1';
import {LEARNING_TRUCK,driveModeName,driveModeHint} from './vehicle-profile.mjs?v=technique-20261130';
import {renderFloodView} from './flood-view.mjs?v=technique-20261130';
import {createDrivingAudio,hazardImpactSound} from './audio.mjs?v=atmosphere-1';
import {createPedalKeys} from './driving-keys.mjs?v=technique-20261130';
import {mountScenarioLibrary,scenarioPresentation} from './scenario-library.mjs?v=drive-through-1';
import {createHazardDrive,advanceHazardTraffic,waterForces,observeHazardDrive,hazardCommand,hazardGripScale,createFreeHazards,advanceFreeHazards} from './hazard-driving.mjs?v=night-driving-20261205';
import {mountHazardLessons} from './hazards.mjs?v=window-2';
import {LESSONS,createLesson,observeLesson,lessonExampleInput} from './lessons.mjs?v=technique-20261130';
import {unitSystem,speedValue,speedUnit,formatSpeed,formatDistance,formatBrakeEnergy} from './units.mjs?v=technique-20261130';
import {createComparison, advanceComparison, comparisonFrame, comparisonCameraFrame, panelMetrics} from './comparison.mjs?v=technique-20261130';
import { DEMOS, demoInput, TECHNIQUE_STEPS } from './demos.mjs?v=technique-20261130';
import { CARS, ROUTE, createState, step, clamp, wrap, recoveryComplete, roadDistance, overviewFrame, pickupForRange, surfaceAt, OFFROAD, terrainAt, configuredVehicle } from './physics.mjs?v=adult-gear-20261205';
import { createScene } from './scene.mjs?v=atmosphere-1';
const $=id=>document.getElementById(id);
const sounds=createDrivingAudio($('sound-toggle'));
let freeHazards=null,freeHazardNotice=null,windshieldSplats=null;
let impact=null;const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let displayUnits='imperial';try{displayUnits=unitSystem(localStorage.getItem('slideways.units'));}catch{}
$('units').value=displayUnits;
$('units').addEventListener('change',e=>{displayUnits=unitSystem(e.target.value);try{localStorage.setItem('slideways.units',displayUnits);}catch{}if(comparison)renderComparison();else updateHUD();});
const input={brake:0,throttle:0,steer:0};
const kidsMode=new URLSearchParams(location.search).get('kids')==='1';
let kidsActions=new Set();
const kidsFlatTires=new Set();
let setKidsTireFlat;
const kidsWeatherOptions=['Sunny','Rain','Fog','Snow'];
let kidsWeatherIndex=0,kidsChase=false;
const kidsRainGlass={kind:'rain',weather:'day',wipers:'fast',leadX:Infinity,time:0};
let freeBiome=DEFAULT_BIOME,freeSurface='dry';
let state=createState({x:-15,y:-15}),mode='grip',car=LEARNING_TRUCK.car,surface='dry',tires=LEARNING_TRUCK.tires;
let running=false,paused=false,slow=false,arrows=true,elapsed=0,gate=1,offRoad=0,settled=0,completed=false;
let stationaryGear=null;
let area='lot',range='2H',gear='D',tcEnabled=true;
let guided=null,profileVisible=false,hazardDrive=null,drivingWorld=null,mapWhole=false,navTrail=[];
let lessonProgress=new Set();try{const saved=JSON.parse(localStorage.getItem('slideways.lessons')||'[]');if(Array.isArray(saved))lessonProgress=new Set(saved.filter(id=>LESSONS.some(l=>l.id===id)));}catch{}
let demo=null;
let comparisonViewMode='close';
let comparison=null,comparisonPaused=false,comparisonSlow=false,comparisonAccumulator=0,comparisonOptions=null,comparisonScenes=[],comparisonCards=[];
let scene;
try{scene=createScene($('scene'));}catch(error){$('scene-error').hidden=false;console.error(error);}
const COPY={
  grip:['PAVED LOT','Free driving','Practice steering, braking, and throttle in the paved lot.','Start driving','Try medium throttle and a gentle turn.'],
  catch:['02 / REPEATABLE RECOVERY','Catch it.<br>Then straighten out.','The rear steps out. Look along the lane and make a measured correction.','Start the slide','Same starting motion each time. Try slow motion.'],
  home:['03 / THE WINTER ROUTE','Keep your cool.<br>Bring it home.','Follow five gates. Stay on the road, then stop in the golden bay.','Take the drive','A gentle approach leaves room to stop.'],
};
function setPedal(pedal,value){input[pedal]=value;document.querySelectorAll(`[data-pedal="${pedal}"] button`).forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.value)===value)));}
function steering(value){input.steer=clamp(value,-1,1);$('steer').setAttribute('aria-valuetext',Math.abs(input.steer)<.02?'Centered':`${Math.round(Math.abs(input.steer)*135)} degrees ${input.steer>0?'left':'right'}`);$('steer').value=Math.round(input.steer*100);$('wheel').style.transform=`rotate(${-input.steer*135}deg)`;$('steer-angle').textContent=`${Math.abs(Math.round(input.steer*33))}°${input.steer>.02?' L':input.steer<-.02?' R':''}`;}
function lesson(){const c=COPY[mode];$('lesson-label').textContent=c[0];$('lesson-title').innerHTML=c[1];$('lesson-copy').textContent=c[2];$('start').innerHTML=`${c[3]} <span>↗</span>`;$('lesson-hint').textContent=c[4];document.querySelector('.lesson').classList.remove('running');}
const drivingStage=document.querySelector('.playground');
const drivingEnding=createRunEnding(drivingStage);
function setUtilityPane(id,visible){
  const trigger=id==='options'?'open-options':'open-run-pane';
  $(id+'-pane').hidden=!visible;
  $(trigger).setAttribute('aria-expanded',String(visible));
  if(visible)document.querySelector('.driver-side').scrollTop=0;
}
// In the scenario window the pane is a drawer over the road, so it waits for the Run controls button.
function showRunControls(visible){
  $('open-run-pane').hidden=!visible;
  setUtilityPane('run',visible&&!document.body.classList.contains('wide-view'));
}
function closeUtilityPanes(){
  setUtilityPane('options',false);
  setUtilityPane('run',false);
}
// Conditions a scenario hands to open-world Free Drive. Shaped like a hazard run so the
// renderer and windshield treat them the same way; leadX=Infinity means no lead car.
function scenarioConditions(){
  const h=hazardDrive,live=drivingWorld?.conditions;
  if(live)return {...live};
  const base={time:0,camera:'driver',lights:'low',wipers:'fast',visor:false,leadX:Infinity};
  if(h?.kind==='rain')return {...base,kind:'rain',weather:h.weather,wipers:h.wipers,lights:h.lights,label:h.weather==='night'?'Rain at night':'Heavy rain'};
  if(h?.kind==='night')return {...base,kind:'night',weather:'night',severeRain:h.severeRain,wipers:h.wipers??'fast',label:h.severeRain?'Night · severe rain':'Night'};
  if(h?.kind==='fog')return {...base,kind:'fog',density:h.density,lights:h.lights==='off'?'low':h.lights,label:'Fog'};
  if(h?.kind==='glare')return {...base,kind:'glare',visor:h.visor,label:'Low sun glare'};
  const lotSurface=guided?.run?.definition?.surface??surface;
  if(!h&&!drivingWorld&&['snow','ice'].includes(lotSurface))return {...base,surface:lotSurface,label:lotSurface==='ice'?'Icy roads':'Packed snow'};
  return null;
}
function conditionsGrip(c){return c?.kind==='rain'||c?.severeRain?.68:1;}
// Paved-lot free practice (Kids Drive reset keeps this).
let launchOpen=false;
function openLaunch(){launchOpen=true;$('launch').hidden=false;document.body.classList.add('launching');}
function closeLaunch(){if(!launchOpen)return false;launchOpen=false;$('launch').hidden=true;document.body.classList.remove('launching');return true;}
function launchDrive(){closeLaunch();setWideView(true);start();}
function freeLot(){scenarioLibrary.close(false);learningPath=false;$('hazard-panel').hidden=true;chooseArea('lot');start();}
function freeDrive(){
  const conditions=scenarioConditions()??{time:0,camera:'driver',lights:'low',wipers:'off',visor:false,leadX:Infinity,kind:null,label:'Daytime'},world=drivingWorld?.id==='city'?'city':'suburb';
  scenarioLibrary.close(false);
  learningPath=false;
  $('hazard-panel').hidden=true;
  startEnvironment(world,{conditions});
  setWideView(true);
}
function showDrivingEnding(title,detail,actions){
  releaseDrivingKeys();
  drivingEnding.show(title,detail,[...actions,['Review final view',()=>drivingStage.focus({preventScroll:true})]]);
}
function reset(){
  closeLaunch();stationaryGear=null;$('adult-shift-notice').textContent='';
  sounds.clearWildlife();
  drivingEnding.hide();
  closeUtilityPanes();showRunControls(false);
  freeHazards=null;freeHazardNotice=null;windshieldSplats=null;
  $('windshield-splats').replaceChildren();
  sounds.update(state,input,false);impact=null;document.querySelector('.playground').classList.remove('impact-pulse');releaseDrivingKeys();document.body.classList.remove('driving-session');$('impact-feedback').hidden=true;
  navTrail=[];
  drivingWorld=null;
  $('unpredictable-review').hidden=true;
  $('unpredictable-phone').hidden=true;
  $('unpredictable-replay').textContent='Watch this replay';
  $('hazard-camera').hidden=false;
  renderEnvironmentMap(null,state);
  hazardDrive=null;document.body.classList.remove('hazard-driving');$('hazard-driving-bar').hidden=true;$('cockpit').hidden=true;scene?.setHazard(null);
  if(guided)exitGuided(false);
  $('guided-panel').hidden=true;
  $('start-learning').setAttribute('aria-expanded','false');
  if(comparison)closeComparison();
  document.body.classList.remove('watching-demo');demo=null;$('demo-readout').hidden=true;$('technique-tutorial').hidden=true;$('take-control').hidden=true;$('watch-demo').textContent='▶ Watch run';
  $('surface').value=surface;
  $('range-control').hidden=car!=='pickup';$('lot-area').setAttribute('aria-pressed',String(area==='lot'));$('offroad-area').setAttribute('aria-pressed',String(area==='offroad'));$('mountain-area').setAttribute('aria-pressed',String(area==='mountain'));$('descent-area').setAttribute('aria-pressed',String(area==='descent'));
  $('live-weather').hidden=true;$('night-conditions').hidden=true;running=false;paused=false;elapsed=0;gate=1;offRoad=0;settled=0;completed=false;setPedal('brake',0);setPedal('throttle',0);steering(0);keys.clear();
  state=mode==='home'?createState({x:ROUTE[0][0],y:ROUTE[0][1]}):mode==='catch'?createState({x:-18,y:-1.8,vx:8.5,vy:1.8,heading:-.22,yaw:-.19}):createState({x:-15,y:-15});
  if(area==='offroad'&&mode==='grip')state=createState({x:OFFROAD.x-40,y:-25});
  if(['mountain','descent'].includes(area)&&mode==='grip')state=createState({x:area==='mountain'?245:355,y:0});
  scene?.setup(mode,surface,car,freeBiome);$('route-map').removeAttribute('hidden');$('map-route').style.display=mode==='home'?'':'none';$('map-lot').style.display=mode==='home'?'none':'';$('map-gates').style.display=mode==='home'?'':'none';$('map-start').setAttribute('cx',state.x);$('map-start').setAttribute('cy',-state.y);$('map-gates').innerHTML=ROUTE.slice(1).map(([x,y],i)=>`<circle cx="${x}" cy="${-y}" r="2" data-gate="${i+1}"/>`).join('');lesson();$('pause').textContent='Ⅱ Pause';$('pause').setAttribute('aria-pressed','false');updateHUD();
}
function restartDriving(){if(drivingWorld)startEnvironment(drivingWorld.driveThrough?'drive-through':drivingWorld.lotExit?'lot-exit':drivingWorld.parking?'parking':drivingWorld.exercise?'unpredictable':drivingWorld.id,{conditions:drivingWorld.conditions?{...drivingWorld.conditions}:null});else if(hazardDrive)startHazardDrive(hazardDrive);else if(guided)prepareGuided(guided.run.definition.id,'attempt',true);else if(demo)startDemo();else{reset();start();}}
function focusDriving(){sounds.unlock();$('reset').querySelector('span').textContent='Restart run';document.body.classList.add('driving-session');setUtilityPane('options',false);document.querySelector('.playground').focus({preventScroll:true});}
function start(){if(drivingWorld?.replay)return;if(!$('hazard-panel').hidden){startHazardDrive();return;}if(closeLaunch())setWideView(true);if(guided){startGuidedRun();return;}if(completed){reset();}focusDriving();running=true;paused=false;document.querySelector('.lesson').classList.add('running');$('start').innerHTML='↻ Try again';$('lesson-title').textContent=mode==='grip'?'Follow your curiosity.':mode==='catch'?'Small inputs. Watch the response.':'Five gates. One calm arrival.';$('lesson-copy').textContent=mode==='grip'?'Hold ↑ for gas and ↓ to brake. Steer with ← →.':mode==='catch'?'Rear moving left? Gently steer left to catch the rear slide. Unwind as it straightens.':'Follow the golden gates in order. Ease off early for the final bay.';}
function flashImpact(sound='impact'){impact={time:0,severity:Math.min(1,Math.hypot(state.vx,state.vy)/12)};sounds.play(sound);if(!reducedMotion){const p=document.querySelector('.playground');p.classList.remove('impact-pulse');void p.offsetWidth;p.classList.add('impact-pulse');}}
function potholeFeedback(){
  flashImpact('pothole');
  state.vx*=.82;
  state.vy*=.82;
  freeHazardNotice={until:elapsed+3,text:'Pothole hit · Keep driving.'};
}
function finish(title,copy){completed=true;running=false;setPedal('throttle',0);setPedal('brake',1);$('lesson-title').textContent=title;$('lesson-copy').textContent=copy;$('start').innerHTML='↻ Try again';showDrivingEnding(title,copy,[['Try again',restartDriving],['Free drive',freeDrive]]);}
function togglePause(){
  const replay=drivingWorld?.replay;
  if(replay){
    replay.paused=!replay.paused;
    $('pause').textContent=replay.paused?'▶ Resume':'Ⅱ Pause';
    $('pause').setAttribute('aria-pressed',String(replay.paused));
    return;
  }
  if(!running)return;paused=!paused;if(paused)releaseDrivingKeys();$('pause').textContent=paused?'▶ Resume':'Ⅱ Pause';$('pause').setAttribute('aria-pressed',String(paused));}
function startDemo(){
  const id=$('demo-select').value,definition=DEMOS[id];$('scenario-select').value=`demo:${id}`;describeScenario();
  area=definition.area||'lot';if(['mountain','descent'].includes(area))profileVisible=true;range=definition.range||'2H';gear=definition.gear||'D';tcEnabled=definition.tc!==false;$('drive-range').value=range;$('transmission').value=gear;
  car=definition.car;surface=definition.surface;tires=definition.tires;mode=id==='recovery'?'catch':'grip';
  $('car').value=car;$('surface').value=surface;$('tires').value=tires;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  reset();document.body.classList.add('watching-demo');state=definition.start();demo={id,done:false};running=true;paused=false;
  document.querySelector('.lesson').classList.add('running');$('lesson-label').textContent='WATCH & LEARN';
  $('start').textContent='↻ Replay demo';$('watch-demo').textContent='↻ Replay run';$('take-control').hidden=false;$('demo-readout').hidden=false;showRunControls(true);
  const steps=TECHNIQUE_STEPS[id];
  if(steps){
    $('technique-steps').replaceChildren(...steps.map(({title,tip})=>{
      const item=document.createElement('li'), heading=document.createElement('strong'), copy=document.createElement('span');
      heading.textContent=title;copy.textContent=tip;item.append(heading,copy);return item;
    }));
    $('technique-tutorial').hidden=false;
  }
  focusDriving();applyDemo();updateHUD();
}
function applyDemo(){
  const command=demoInput(demo.id,elapsed,state);input.steer=command.steer;input.brake=command.brake;input.throttle=command.throttle;
  if($('lesson-title').textContent!==command.phase)$('lesson-title').textContent=command.phase;
  $('lesson-copy').textContent=command.tip;
  if(TECHNIQUE_STEPS[demo.id]){
    const phase=Number.parseInt(command.phase,10)-1;
    if(demo.tutorialPhase!==phase){
      demo.tutorialPhase=phase;
      Array.from($('technique-steps').children).forEach((item,index)=>{
        if(index===phase)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
      });
    }
  }
}
function takeControl(){
  drivingEnding.hide();
  if(guided?.kind==='example'){prepareGuided(guided.run.definition.id,'attempt',true);return;}
  if(!demo)return;
  document.body.classList.remove('watching-demo');demo=null;showRunControls(false);completed=false;running=true;paused=false;keys.clear();keyboardSteering=false;
  $('demo-readout').hidden=true;$('technique-tutorial').hidden=true;$('take-control').hidden=true;$('watch-demo').textContent='▶ Watch run';
  $('scenario-kind').textContent="YOU'RE DRIVING";$('lesson-label').textContent='YOUR TURN';$('lesson-title').textContent='Your turn.';$('lesson-copy').textContent='← → steer. Hold ↑ to accelerate or ↓ to brake. Release pedal keys to restore your settings.';$('start').textContent='↻ Try again';
  $('pause').textContent='Ⅱ Pause';$('pause').setAttribute('aria-pressed','false');focusDriving();
}
function chooseArea(next){$('scenario-select').value=`area:${next}`;describeScenario();area=next;if(next==='lot')surface=freeSurface;if(['mountain','descent'].includes(next))profileVisible=true;mode='grip';if(['offroad','mountain','descent'].includes(next)){car='pickup';$('car').value=car;}document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));reset();}
$('map-view').addEventListener('click',()=>{mapWhole=!mapWhole;updateHUD();});document.querySelectorAll('[data-map-area]').forEach(b=>b.addEventListener('click',()=>chooseArea(b.dataset.mapArea)));
$('lot-area').addEventListener('click',()=>chooseArea('lot'));$('offroad-area').addEventListener('click',()=>chooseArea('offroad'));$('mountain-area').addEventListener('click',()=>chooseArea('mountain'));$('descent-area').addEventListener('click',()=>chooseArea('descent'));
$('transmission').addEventListener('change',e=>{gear=e.target.value;reset();});$('traction-toggle').addEventListener('click',()=>{takeControl();tcEnabled=!tcEnabled;updateHUD();});
$('drive-range').addEventListener('change',e=>{range=e.target.value;reset();});
$('watch-demo').addEventListener('click',startDemo);$('take-control').addEventListener('click',takeControl);
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{area='lot';mode=b.dataset.mode;surface=mode==='grip'?'dry':'snow';$('surface').value=surface;document.querySelectorAll('[data-mode]').forEach(v=>v.setAttribute('aria-pressed',String(v===b)));reset();}));
document.querySelectorAll('[data-pedal]').forEach(group=>group.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-label',`${group.dataset.pedal==='brake'?'Brake':'Throttle'}: ${b.textContent.trim()}`);}));
document.querySelectorAll('[data-pedal]').forEach(group=>group.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{pedalKeys.clear();takeControl();setPedal(group.dataset.pedal,Number(b.dataset.value));})));
$('steer').addEventListener('input',e=>{takeControl();steering(-Number(e.target.value)/100);});
$('steer').addEventListener('focus',()=>{keys.clear();keyboardSteering=false;});
// Native range supplies keyboard semantics; dragging the entire wheel supplies a larger touch target.
let drag=null;
$('steer').addEventListener('pointerdown',e=>{takeControl();drag={id:e.pointerId,x:e.clientX,value:input.steer};e.target.setPointerCapture(e.pointerId);e.preventDefault();});
$('steer').addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)steering(drag.value-(e.clientX-drag.x)/85);});
function release(e){if(drag?.id===e.pointerId)drag=null;}
$('steer').addEventListener('pointerup',release);$('steer').addEventListener('pointercancel',release);
$('steer').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){takeControl();e.preventDefault();e.stopPropagation();steering(input.steer+(e.key==='ArrowLeft'?.1:-.1));}if(e.key==='Home'){takeControl();e.preventDefault();steering(0);}});
$('center').addEventListener('click',()=>{takeControl();steering(0);});$('reset').addEventListener('click',restartDriving);$('start').addEventListener('click',()=>hazardDrive?startHazardDrive(hazardDrive):guided?prepareGuided(guided.run.definition.id,'attempt',true):demo?startDemo():running?reset():start());$('pause').addEventListener('click',togglePause);
$('car').addEventListener('change',e=>{car=e.target.value;reset();});$('surface').addEventListener('change',e=>{surface=e.target.value;if(mode==='grip'&&!guided&&!demo&&!hazardDrive&&!drivingWorld)freeSurface=surface;reset();});$('tires').addEventListener('change',e=>{tires=e.target.value;reset();});
$('slow').addEventListener('click',()=>{slow=!slow;$('slow').setAttribute('aria-pressed',String(slow));});
$('arrows').addEventListener('click',()=>{arrows=!arrows;$('arrows').setAttribute('aria-pressed',String(arrows));$('legend').hidden=!arrows;});
let resumeAfterGuide=false,resumeComparisonAfterGuide=false;
function showGuide(){resumeComparisonAfterGuide=!!comparison&&!comparisonPaused&&!comparison.done;if(resumeComparisonAfterGuide)pauseComparison();resumeAfterGuide=running&&!paused;if(resumeAfterGuide)togglePause();$('guide').showModal();}
$('help').addEventListener('click',showGuide);$('limits').addEventListener('click',showGuide);$('close-guide').addEventListener('click',()=>$('guide').close());$('guide').addEventListener('close',()=>{if(resumeComparisonAfterGuide&&comparison&&comparisonPaused)pauseComparison();resumeComparisonAfterGuide=false;if(resumeAfterGuide&&running&&paused)togglePause();resumeAfterGuide=false;});
// Wide view: scenarios open edge to edge; W toggles it, F asks the browser for full screen.
// Wide view is the scenario window: the drive fills a near-full-screen card over a dark backdrop.
function setWideView(on){document.body.classList.toggle('wide-view',on);if(on)setUtilityPane('run',false);$('wide-toggle').setAttribute('aria-pressed',String(on));$('wide-toggle').textContent=on?'Close':'Wide view';$('wide-toggle').setAttribute('aria-label',on?'Close the scenario window':'Open the scenario window');}
// Closing the window pauses the drive and leaves it on the page, ready to resume.
function closeScenarioWindow(){if(running&&!paused&&!drivingWorld?.replay&&!comparison)togglePause();setWideView(false);}
function toggleScenarioWindow(){if(document.body.classList.contains('wide-view'))closeScenarioWindow();else setWideView(true);}
function toggleFullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}
$('wide-toggle').addEventListener('click',()=>{toggleScenarioWindow();drivingStage.focus({preventScroll:true});});
// Directions: H or ? opens a summary of the current scenario and its keys.
let resumeAfterDirections=false,resumeComparisonAfterDirections=false;
function directionKeys(){
  if(comparison)return [['Space','Pause or resume'],['R','Replay'],['W','Wide view on / off'],['F','Full screen'],['H or ?','Directions']];
  return [['↑','Gas while held'],['↓','Brake while held'],['← → or A D','Steer'],['1 · 2 · 3','Brake off / medium / full'],['4 · 5 · 6','Throttle off / medium / full'],['Space','Pause or resume'],['R','Retry'],...(canAdultReverse()?[['B','Reverse while held']]:[]),...(demo||guided?.kind==='example'?[['Enter','Take control']]:[]),['S','Scenarios'],['W','Wide view on / off'],['F','Full screen'],['H or ?','Directions']];
}
function openDirections(){
  const dialog=$('directions');if(dialog.open)return;
  releaseDrivingKeys();
  const select=$('scenario-select'),p=scenarioPresentation(select.value,select.selectedOptions[0]?.textContent);
  $('directions-kind').textContent=$('scenario-kind').textContent||p.type;
  $('directions-title').textContent=$('scenario-name').textContent||p.title;
  $('directions-summary').textContent=p.description;
  const steps=[],seen=new Set([p.description]);
  const add=(label,el)=>{const text=el?.textContent?.trim();if(text&&![...seen].some(t=>t.includes(text))){seen.add(text);steps.push([label,text]);}};
  if(comparison){add('Now',$('compare-phase'));add('About this run',document.querySelector('.comparison-note'));}
  else{
    add('Goal',$('objective'));
    const card=document.querySelector('.lesson');if(card.offsetParent&&getComputedStyle(card).visibility!=='hidden')add('Try',$('lesson-copy'));
    if(guided){add('Lesson goal',$('guided-goal'));add('Tip',$('guided-tip'));}
    if(!$('hazard-driving-bar').hidden){add('Status',$('hazard-driving-status'));add('Note',$('hazard-model-note'));}
  }
  $('directions-steps').replaceChildren(...steps.flatMap(([label,text])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=text;return [dt,dd];}));
  $('directions-keys').replaceChildren(...directionKeys().map(([k,v])=>{const li=document.createElement('li'),kbd=document.createElement('kbd');kbd.textContent=k;li.append(kbd,' ',v);return li;}));
  resumeComparisonAfterDirections=!!comparison&&!comparisonPaused&&!comparison.done;if(resumeComparisonAfterDirections)pauseComparison();
  resumeAfterDirections=running&&!paused;if(resumeAfterDirections)togglePause();
  dialog.showModal();$('directions-done').focus({preventScroll:true});dialog.scrollTop=0;
}
$('open-directions').addEventListener('click',openDirections);
$('close-directions').addEventListener('click',()=>$('directions').close());
$('directions-done').addEventListener('click',()=>$('directions').close());
$('directions-guide').addEventListener('click',()=>{resumeAfterDirections=resumeComparisonAfterDirections=false;$('directions').close();showGuide();});
$('directions').addEventListener('close',()=>{if(resumeComparisonAfterDirections&&comparison&&comparisonPaused)pauseComparison();if(resumeAfterDirections&&running&&paused)togglePause();resumeAfterDirections=resumeComparisonAfterDirections=false;if(!$('guide').open)(comparison?$('comparison-stage'):drivingStage).focus({preventScroll:true});});
function renderLessonProgress(){
  $('lesson-progress').textContent=`${lessonProgress.size} of ${LESSONS.length} completed`;
  [...$('guided-select').options].forEach((option,i)=>option.textContent=`${i+1} · ${LESSONS[i].name}${lessonProgress.has(LESSONS[i].id)?' ✓':''}`);
}
function exitGuided(resetRun=true){guided=null;document.body.classList.remove('guided-active');$('guided-panel').hidden=true;$('start-learning').setAttribute('aria-expanded','false');scene?.setLesson();if(resetRun)reset();}
let learningPath=false;
function prepareGuided(id,kind='attempt',autoStart=false){
  $('scenario-select').value=`lesson:${id}`;describeScenario();
  const d=LESSONS.find(l=>l.id===id);profileVisible=false;arrows=true;$('arrows').setAttribute('aria-pressed','true');$('legend').hidden=false;area='lot';mode='grip';car=LEARNING_TRUCK.car;surface=d.surface;tires=LEARNING_TRUCK.tires;range=LEARNING_TRUCK.range;gear='D';tcEnabled=true;
  $('car').value=car;$('surface').value=surface;$('tires').value=tires;$('transmission').value=gear;$('drive-range').value=range;
  reset();state=d.start();guided={run:createLesson(id),kind};document.body.classList.add('guided-active');$('guided-panel').hidden=false;$('start-learning').setAttribute('aria-expanded','true');$('guided-select').value=id;
  $('guided-feedback').hidden=true;
  const pathSteering=learningPath&&id==='steer';
  $('guided-next').textContent=pathSteering?'Continue to dry stop':'Next lesson →';
  $('guided-next').disabled=!pathSteering&&(!lessonProgress.has(id)||id===LESSONS.at(-1).id);
  $('guided-setup').textContent=`${LEARNING_TRUCK.name} · ${d.surface==='dry'?'Dry pavement':d.surface==='ice'?'Ice':'Packed snow'} · All-season tire approximation · Traction control on`;
  $('guided-goal').textContent=d.goal;$('guided-tip').textContent=d.hint;
  $('lesson-label').textContent=`LESSON ${LESSONS.indexOf(d)+1} OF ${LESSONS.length}`;$('lesson-title').textContent=d.name;$('lesson-copy').textContent=d.hint;$('start').textContent='Start lesson';
  scene?.setLesson(d);$('map-start').setAttribute('cx',state.x);$('map-start').setAttribute('cy',-state.y);renderLessonProgress();updateHUD();
  if(autoStart)startGuidedRun();
  else $('lesson-copy').textContent=d.hint+' Press a driving arrow when ready.';
}
function startGuidedRun(){
  focusDriving();
  if(!guided)return;
  if(guided.run.status!=='running'){prepareGuided(guided.run.definition.id,'attempt',true);return;}
  running=true;paused=false;$('pause').textContent='Ⅱ Pause';$('pause').setAttribute('aria-pressed','false');document.querySelector('.lesson').classList.add('running');

  $('lesson-title').textContent=guided.kind==='example'?'Watch the inputs.':'Your turn.';$('start').textContent='Restart lesson';
}
function completeGuided(result){if(result.passed)sounds.play('success');
  running=false;paused=false;completed=true;const g=guided,d=g.run.definition;
  $('guided-feedback').hidden=false;$('guided-good').replaceChildren();$('guided-improve').replaceChildren();
  if(g.kind==='example'){
    $('guided-verdict').textContent='Example finished. Your turn next.';$('lesson-title').textContent='Now try it yourself.';
    $('lesson-copy').textContent='Watch how the pedals and steering changed, then start your own attempt.';
    const li=document.createElement('li');li.textContent='Press Start lesson to try the same situation yourself.';$('guided-improve').append(li);
  }else{
    $('guided-verdict').textContent=result.summary;$('lesson-title').textContent=result.summary;$('lesson-copy').textContent=result.next[0]||'You reached this practice goal. Try the next lesson when you feel ready.';
    for(const text of result.good){const li=document.createElement('li');li.textContent=text;$('guided-good').append(li);}
    for(const text of result.next){const li=document.createElement('li');li.textContent=text;$('guided-improve').append(li);}
    if(!result.next.length){const li=document.createElement('li');li.textContent='Repeat it once, or move to the next lesson.';$('guided-improve').append(li);}
    if(result.passed){lessonProgress.add(d.id);try{localStorage.setItem('slideways.lessons',JSON.stringify([...lessonProgress]));}catch{}}
  }
  $('start').textContent='Try again';$('guided-next').disabled=!(learningPath&&d.id==='steer')&&(!lessonProgress.has(d.id)||d.id===LESSONS.at(-1).id);renderLessonProgress();
  const detail=g.kind==='example'?'Try the same setup with the controls in your hands.':result.next[0]||result.good.at(-1)||'You reached the practice goal.';
  const actions=g.kind==='example'?[['Try it yourself',restartDriving]]:
    [['Try again',restartDriving]];
  if(g.kind!=='example'&&!$('guided-next').disabled)actions.push([$('guided-next').textContent,()=>$('guided-next').click()]);
  actions.push(['Free drive',freeDrive]);
  showDrivingEnding(g.kind==='example'?'Example finished':result.summary,detail,actions);
}
$('guided-open').addEventListener('click',()=>prepareGuided(LESSONS.find(l=>!lessonProgress.has(l.id))?.id||LESSONS[0].id));function closeLessonPanel(){
  $('guided-panel').hidden=true;
  $('start-learning').setAttribute('aria-expanded','false');
  $('start-learning').focus({preventScroll:true});
}
$('guided-close').addEventListener('click',closeLessonPanel);
$('guided-panel').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeLessonPanel();}});
$('guided-select').addEventListener('change',e=>prepareGuided(e.target.value));$('guided-start').addEventListener('click',()=>prepareGuided($('guided-select').value,'attempt',true));$('guided-example').addEventListener('click',()=>prepareGuided($('guided-select').value,'example',true));$('guided-retry').addEventListener('click',()=>prepareGuided($('guided-select').value,'attempt',true));$('guided-next').addEventListener('click',()=>{if(learningPath&&$('guided-select').value==='steer'){exitGuided();openBrakingLab('dry');return;}const i=LESSONS.findIndex(l=>l.id===$('guided-select').value);if(i<LESSONS.length-1)prepareGuided(LESSONS[i+1].id);});
$('profile-toggle').addEventListener('click',()=>{profileVisible=!profileVisible;updateHUD();});
function updateProfile(){
  $('road-profile').hidden=!profileVisible||!!comparison;$('profile-toggle').setAttribute('aria-pressed',String(profileVisible));
  const t=terrainAt(state),onRoad=state.x>=240&&state.x<=430&&Math.abs(state.y)<=8;
  $('profile-car').style.display=onRoad?'':'none';$('profile-car').setAttribute('transform',`translate(${state.x} ${-t.height}) rotate(${-Math.atan(t.gx)*180/Math.PI})`);
  $('profile-reading').textContent=`Elevation ${formatDistance(t.height,displayUnits)} · Grade ${(t.gx*100).toFixed(0)}%`;
  $('profile-caption').textContent=onRoad?'Your car on the mountain road. Horizontal and vertical distances use the same scale.':'Mountain-road overview. Your car is outside this road section.';
}
function closeComparison(){
  comparisonScenes.forEach(s=>s.dispose());comparisonScenes=[];comparisonCards=[];comparison=null;
  $('comparison-stage').hidden=true;document.querySelector('.navigation-card').hidden=false;document.querySelector('.motion-key').hidden=false;updateProfile();document.querySelector('.playground').hidden=false;document.querySelector('.controls').hidden=false;document.querySelector('.terrain-strip').hidden=false;document.querySelector('.watch-strip').hidden=false;
}
function pauseComparison(){comparisonPaused=!comparisonPaused;$('compare-pause').textContent=comparisonPaused?'▶ Resume':'Ⅱ Pause';}
function startComparison(options=null){
  if(guided)exitGuided(false);
  const opts=options||{kind:$('compare-kind').value,run:$('compare-run').value,car,range,gear,tires,tc:tcEnabled};
  $('scenario-select').value=`compare:${opts.kind}`;describeScenario();reset();comparisonOptions={...opts};comparison=createComparison(opts);comparisonPaused=false;comparisonAccumulator=0;
  $('road-profile').hidden=true;document.querySelector('.motion-key').hidden=true;
  $('comparison-stage').hidden=false;document.querySelector('.navigation-card').hidden=true;document.querySelector('.playground').hidden=true;document.querySelector('.controls').hidden=true;document.querySelector('.terrain-strip').hidden=true;document.querySelector('.watch-strip').hidden=true;
  $('comparison-title').textContent=`${comparison.spec.name} · ${comparison.kind==='tc'?'TC on / off':'2WD / Auto / High / Low'}`;
  $('compare-pause').textContent='Ⅱ Pause';$('compare-slow').setAttribute('aria-pressed',String(comparisonSlow));
  $('comparison-panels').style.setProperty('--panels',comparison.panels.length);
  $('comparison-panels').innerHTML=comparison.panels.map((panel,i)=>`<article class="comparison-panel"><h3>${panel.label}<small>${CARS[comparison.car].name} · ${comparison.tires==='winter'?'Winter':'All-season'} tires</small></h3><canvas aria-label="${panel.label} comparison vehicle"></canvas><div class="comparison-metrics"><span>Speed<strong data-metric="speed">0</strong></span><span>Distance<strong data-metric="distance">0</strong></span><span>Slip angle<strong data-metric="slip">0°</strong></span><span>Brake energy<strong data-metric="brakeWork">0</strong></span></div><p class="comparison-status"></p></article>`).join('');
  comparisonCards=[...$('comparison-panels').children];
  try{for(const card of comparisonCards){const s=createScene(card.querySelector('canvas'),{comparison:true});comparisonScenes.push(s);s.setup('grip',comparison.spec.surface,comparison.car);}}
  catch(error){closeComparison();$('objective').textContent='Comparison rendering unavailable. Try fewer browser tabs or reload.';console.error(error);return;}
  renderComparison();
}
function renderComparison(){
  const c=comparison,view=comparisonFrame(c),name=v=>v===0?'OFF':v===.5?'MED':'FULL';
  $('compare-clock').textContent=`${c.time.toFixed(1)} / ${c.spec.duration.toFixed(1)} s`;$('compare-progress').value=c.time/c.spec.duration;
  $('compare-inputs').textContent=`Steer ${Math.round(Math.abs(c.input.steer)*33)}° ${c.input.steer>.02?'L':c.input.steer<-.02?'R':''} · Brake ${name(c.input.brake)} · Throttle ${name(c.input.throttle)}`;
  $('compare-phase').textContent=c.done?'Run complete. Compare the results, then replay.':c.input.phase;
  c.panels.forEach((panel,i)=>{const metrics=panelMetrics(panel),card=comparisonCards[i];comparisonScenes[i].draw(panel.state,{arrows:true,comparisonView:comparisonCameraFrame(c,i,comparisonViewMode)});
    const values={speed:formatSpeed(Math.hypot(panel.state.vx,panel.state.vy),displayUnits),distance:formatDistance(metrics.distance,displayUnits),slip:`${Math.abs(metrics.slip).toFixed(0)}°`,brakeWork:formatBrakeEnergy(panel.state.brakeWork,displayUnits)};
    for(const [metric,value] of Object.entries(values))card.querySelector(`[data-metric="${metric}"]`).textContent=value;
    card.querySelector('.comparison-status').textContent=`TC: ${metrics.tc} · Gear: ${c.gear==='low'?'Low':'Drive'}${c.car==='pickup'?' · Mode: '+driveModeName(panel.range):''}`;
  });
}
function replayComparison(){
  if(!comparison)return;
  comparison=createComparison(comparisonOptions);comparisonPaused=false;comparisonAccumulator=0;$('compare-pause').textContent='Ⅱ Pause';
  comparisonScenes.forEach(s=>s.setup('grip',comparison.spec.surface,comparison.car));renderComparison();
}
$('compare-camera').addEventListener('click',()=>{comparisonViewMode=comparisonViewMode==='close'?'overview':'close';$('compare-camera').textContent=comparisonViewMode==='close'?'View: Close':'View: Overview';$('compare-camera').setAttribute('aria-pressed',String(comparisonViewMode==='close'));});
$('compare-start').addEventListener('click',()=>startComparison());$('compare-replay').addEventListener('click',replayComparison);$('compare-close').addEventListener('click',closeComparison);$('compare-pause').addEventListener('click',pauseComparison);$('compare-slow').addEventListener('click',()=>{comparisonSlow=!comparisonSlow;$('compare-slow').setAttribute('aria-pressed',String(comparisonSlow));});
$('compare-kind').addEventListener('change',()=>{$('compare-config').textContent=$('compare-kind').value==='ranges'?'Pickup comparison holds transmission in Drive; only transfer-case range changes.':'TC comparison uses your selected car, gear, range and tires.';});
window.addEventListener('blur',()=>{if(comparison&&!comparisonPaused)pauseComparison();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&comparison&&!comparisonPaused)pauseComparison();});
const keys=new Set();
const adultReverseSources=new Set();
const reverseAction=new Set(['reverse']);
const adultBackupButton=$('adult-backup');
const adultGearSelector=$('adult-gear');
const adultGearButtons=[...adultGearSelector.querySelectorAll('button')];
function canAdultShift(){
  return canAdultReverse()&&!drivingWorld?.exercise;
}
adultGearSelector.addEventListener('click',event=>{
  const choice=event.target.closest('button[data-gear]')?.dataset.gear;
  if(!choice||!canAdultShift())return;
  const previous=stationaryGear??gear;
  if(choice!==previous&&[previous,choice].some(position=>position==='P'||position==='R')&&Math.hypot(state.vx,state.vy)>.25){
    $('adult-shift-notice').textContent='Brake to a stop before shifting.';
    focusDriving();
    return;
  }
  $('adult-shift-notice').textContent='';
  adultReverseSources.clear();
  pedalKeys.clear();
  setPedal('throttle',0);
  if(choice==='D'||choice==='low'){
    stationaryGear=null;
    gear=choice;
    $('transmission').value=gear;
  }else{
    stationaryGear=choice;
  }
  focusDriving();
});
function canAdultReverse(){
  return !kidsMode&&mode==='grip'&&!guided&&!demo&&!hazardDrive&&!comparison;
}
function releaseAdultReverse(source){
  adultReverseSources.delete(source);
}
function holdAdultReverse(source){
  if(!canAdultReverse()||drivingWorld?.replay||drivingWorld?.parking||stationaryGear)return;
  if(!running)start();
  else if(paused)togglePause();
  adultReverseSources.add(source);
}
adultBackupButton.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  adultBackupButton.setPointerCapture(event.pointerId);
  holdAdultReverse(event.pointerId);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  adultBackupButton.addEventListener(type,event=>releaseAdultReverse(event.pointerId));
}
for(const type of ['keydown','keyup']){
  adultBackupButton.addEventListener(type,event=>{
    if(event.key!==' '&&event.key!=='Enter')return;
    event.preventDefault();
    if(type==='keydown')holdAdultReverse('button');
    else releaseAdultReverse('button');
  });
}
adultBackupButton.addEventListener('blur',()=>releaseAdultReverse('button'));

const pedalKeys=createPedalKeys(()=>({brake:input.brake,throttle:input.throttle}),p=>{setPedal('brake',p.brake);setPedal('throttle',p.throttle);});
function releaseDrivingKeys(){adultReverseSources.clear();keys.clear();pedalKeys.clear();keyboardSteering=false;}
$('scene').addEventListener('pointerdown',()=>document.querySelector('.playground').focus({preventScroll:true}));
window.addEventListener('keydown',e=>{
  if(kidsMode||e.target.closest?.('.driver-side')||drivingEnding.visible||$('brake-lab').open||$('night-highway').open||$('guide').open||$('directions').open||!$('scenario-library').hidden||e.metaKey||e.ctrlKey||e.altKey||((['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))&&!(e.target.id==='steer'&&['ArrowUp','ArrowDown'].includes(e.key))))return;
  if(['BUTTON','A','SUMMARY'].includes(e.target.tagName)&&[' ','enter'].includes(e.key.toLowerCase()))return;
  const key=e.key.toLowerCase();
  if((key==='h'||key==='?')&&!e.repeat){e.preventDefault();openDirections();return;}
  if(key==='w'&&!e.repeat){e.preventDefault();toggleScenarioWindow();return;}
  if(key==='escape'&&!e.defaultPrevented&&document.body.classList.contains('wide-view')){e.preventDefault();closeScenarioWindow();return;}
  if(key==='f'&&!e.repeat){e.preventDefault();toggleFullscreen();return;}
  if(comparison){if(key===' '){e.preventDefault();if(!e.repeat)pauseComparison();}else if(key==='r'&&!e.repeat)replayComparison();return;}
  if(key==='enter'&&launchOpen&&!e.repeat){e.preventDefault();launchDrive();return;}
  if(key==='s'&&!comparison&&(e.target===drivingStage||e.target===document.body)){
    e.preventDefault();
    if(!e.repeat)scenarioLibrary.open(drivingStage);
    return;
  }
  if(key==='enter'&&e.target===drivingStage){
    e.preventDefault();
    if(!e.repeat){
      if(demo||guided?.kind==='example')takeControl();
      else if(completed)restartDriving();
      else if(!running)start();
      else if(paused)togglePause();
    }
    return;
  }
  if(key==='b'&&canAdultReverse()){e.preventDefault();holdAdultReverse('b');return;}
  const driveKey=['arrowleft','arrowright','arrowup','arrowdown','a','d'].includes(key);
  if(driveKey&&e.target.closest?.('.scenario-menu,.masthead,dialog'))return;
  if(driveKey||key===' ')e.preventDefault();
  if(e.repeat&&[' ','r'].includes(key))return;
  if(['arrowleft','arrowright','arrowup','arrowdown','a','d','1','2','3','4','5','6'].includes(key))takeControl();
  if(driveKey&&!running&&!completed)start();
  else if(driveKey&&paused)togglePause();
  if(['arrowup','arrowdown'].includes(key)){if(running&&!paused)pedalKeys.down(key);return;}
  if(key==='r'){restartDriving();}else if(key===' ')togglePause();
  else if('123'.includes(key)&&key.length===1)setPedal('brake',[0,.5,1][Number(key)-1]);
  else if('456'.includes(key)&&key.length===1)setPedal('throttle',[0,.5,1][Number(key)-4]);
  if(['arrowleft','arrowright','a','d'].includes(key))keys.add(key);
});
window.addEventListener('keyup',e=>{const key=e.key.toLowerCase();keys.delete(key);if(key==='b')releaseAdultReverse('b');pedalKeys.up(key);});
window.addEventListener('blur',()=>{releaseDrivingKeys();if(running&&!paused)togglePause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)togglePause();});
let keyboardSteering=false;
function unpredictableFeedback(run){
 const response=run.slowAtCue?'You were already moving slowly when the car changed course.':run.response===null?'No lift or brake was recorded after the car changed course.':run.response<.1?'You were already easing off or braking when the car changed course.':`You eased off or braked ${run.response.toFixed(1)} s after the car changed course.`;
 const gap=Number.isFinite(run.minGap)?`${run.kind==='drift'?'Closest clearance':'Smallest following gap'}: ${formatDistance(run.minGap,displayUnits)}.`:'You stayed out of the close approach.';
 const headway=Number.isFinite(run.minHeadway)?` Shortest time gap while moving: ${run.minHeadway.toFixed(1)} s.`:'';
 const advice=run.contact?' Contact occurred. Slow sooner and give yourself more room.':!run.slowAtCue&&(run.response===null||run.response>1.25)?' Try lifting sooner so you have more time to slow down.':' Keep scanning and leave room for the next change.';
 return `${response} ${gap}${headway}${advice}`;
}
$('unpredictable-replay').addEventListener('click',()=>{
 const world=drivingWorld,run=world?.exercise;
 if(!run?.done)return;
 if(world.replay){
   const replay=world.replay;
   state=replay.liveState;
   world.traffic.actors=[run.actor];
   world.replay=null;
   $('unpredictable-replay').textContent='Watch this replay';
   $('unpredictable-phone').hidden=true;
   for(const [key,value] of Object.entries(replay.liveInput))if(key==='steer')steering(value);else setPedal(key,value);
   if(replay.resume)focusDriving();
   $('pause').textContent=paused?'▶ Resume':'Ⅱ Pause';
   $('pause').setAttribute('aria-pressed',String(paused));
   running=replay.resume;
 }else{
   releaseDrivingKeys();
   world.replay={time:0,liveState:state,liveInput:{...input},resume:running};
   running=false;
   $('pause').textContent='Ⅱ Pause';
   $('pause').setAttribute('aria-pressed','false');
   $('unpredictable-replay').textContent='Return to driving';
 }
});
function updateUnpredictableReplay(dt){
 const world=drivingWorld,replay=world?.replay;
 if(!replay)return;
 const run=world.exercise,duration=run.frames.at(-1).time;
 if(!replay.paused&&!document.hidden&&!$('guide').open&&!$('directions').open&&$('scenario-library').hidden&&$('options-pane').hidden&&$('brake-lab').open===false){
   replay.time=Math.min(replay.time+dt,duration);
 }
 const frame=sampleUnpredictableReplay(run,replay.time);
 state=frame.car;
 world.traffic.actors=[frame.actor];
 steering(frame.input.steer);
 setPedal('throttle',frame.input.throttle);
 setPedal('brake',frame.input.brake);
 $('unpredictable-phone').hidden=!(replay.time>=run.phoneAt&&replay.time<run.phoneAt+2.2);
}
function updateHUD(){
  renderFloodView(hazardDrive,state,displayUnits);renderEnvironmentMap(drivingWorld,state);
  document.querySelector('.car-outline').setAttribute('d',car==='pickup'?'M29 20Q50 15 71 20L72 99H28Z':'M32 20 Q50 12 68 20 L72 94 Q50 104 28 94 Z');document.querySelector('.car-glass').setAttribute('d',car==='pickup'?'M34 31H66V54H34Z M34 65H66V92H34Z':'M35 33 L65 33 L67 48 L33 48 Z M33 73 L67 73 L65 89 L35 89 Z');
  const speed=Math.hypot(state.vx,state.vy);$('speed').textContent=Math.round(speedValue(speed,displayUnits));$('speed-unit').textContent=speedUnit(displayUnits).toUpperCase();
  const side=wrap(Math.atan2(state.vy,state.vx)-state.heading);
  $('grip-state').textContent=paused?'PAUSED':impact&&impact.time<1.3&&!drivingWorld?.replay?'IMPACT SPEED':completed?'EXERCISE COMPLETE':speed<.2?'AT REST':Math.abs(side)>.16?'SLIDING':state.frontSlip>.16?'FRONT GRIP LIMITED':'ROLLING';
  let objective=mode==='grip'?'A whole lot to explore. Try circles, drifts, or donuts.':mode==='catch'?'Recover within the lane. Aim to travel straight.':`Gate ${Math.min(gate,5)} / 5 · Follow the golden markers.`;
  if(mode==='home'&&gate===ROUTE.length)objective='All gates passed. Stop inside the golden bay.';
  if(mode==='home'&&offRoad>.4)objective='Outside the road — ease back toward the marked route.';
  if(completed)objective='Run complete. Reset to compare another attempt.';
  if(demo){objective=demo.done?'Demonstration complete. Replay, or take control.':'Watch the live steering and pedal changes. Take control whenever you like.';
    $('demo-clock').textContent=`${Math.min(elapsed,DEMOS[demo.id].duration).toFixed(1)} / ${DEMOS[demo.id].duration.toFixed(1)} s`;$('demo-progress').value=elapsed/DEMOS[demo.id].duration;
    const name=v=>v===0?'OFF':v===.5?'MED':'FULL';$('demo-inputs').textContent=`Steer ${Math.round(Math.abs(state.steer)*180/Math.PI)}° ${state.steer>.012?'L':state.steer<-.012?'R':''} · Brake ${name(input.brake)} · Throttle ${name(input.throttle)}`;
  }
  const localSurface=hazardDrive?.kind==='wildlife'?surface:surfaceAt(state,surface);
  if(!demo&&mode==='grip'&&localSurface==='gravel')objective='Gravel course · wide arcs, tight gates, no boundaries.';
  $('range-hint').textContent=car==='pickup'?driveModeHint(range)+(range==='4A'?` Front drive now: ${Math.round((state.frontDrive??0)*100)}% (model).`:''):'Explore freely, or head over to the loose-surface course.';
  const terrain=drivingWorld||hazardDrive?.kind==='wildlife'?{height:0,gx:0,gy:0}:terrainAt(state);if(!demo&&terrain.height>0)objective='Mountain practice · choose a low gear before descending. Compare brake work.';
  $('traction-toggle').textContent=tcEnabled?'Traction control ON':'Traction control OFF';$('traction-toggle').setAttribute('aria-pressed',String(tcEnabled));
  $('drive-state').textContent=car==='pickup'?driveModeName(range)+(range==='4A'&&state.frontDrive>.02?' · FRONT DRIVE ACTIVE':''):CARS[car].drive;
  $('traction-state').textContent=tcEnabled?(state.tcActive?'TC LIMITING POWER':'TC READY'):(state.wheelspin>.1?'TC OFF · WHEELSPIN':'TC OFF');
  const grade=100*(terrain.gx*Math.cos(state.heading)+terrain.gy*Math.sin(state.heading));$('grade-state').textContent=`Grade ${grade.toFixed(0)}% · Elevation ${formatDistance(terrain.height,displayUnits)} · Brake energy ${formatBrakeEnergy(state.brakeWork,displayUnits)}`;
  if(guided){const target=guided.run.definition.target,angle=wrap(Math.atan2(target.y-state.y,target.x-state.x)-state.heading)*180/Math.PI;const direction=Math.abs(angle)>120?'behind you':Math.abs(angle)<12?'ahead':angle>0?'to your left':'to your right';$('guided-distance').textContent=`${target.type==='bay'?'Stopping bay':target.type==='recovery'?'Lane center':'Gold gate'}: ${formatDistance(Math.hypot(target.x-state.x,target.y-state.y),displayUnits)} · ${direction}`;}
  if(guided)objective=guided.run.status==='running'?guided.run.definition.goal:(guided.kind==='example'?'Example shown. Start your own attempt.':'Review your feedback, then retry or continue.');
  $('driving-coach').hidden=!hazardDrive||!visibilityLessons.includes(hazardDrive.kind);if(hazardDrive&&visibilityLessons.includes(hazardDrive.kind)){const m=drivingMetrics(hazardDrive,state,{tires,surface});$('coach-gap').textContent=m.timeGap===null?'At rest':m.timeGap.toFixed(1)+' s gap';$('coach-stop').textContent=formatDistance(m.stopping,displayUnits)+' to stop';$('coach-sight').textContent=formatDistance(m.sightRange,displayUnits)+' sight estimate';$('coach-note').textContent=m.overdriving?'Slow down · stopping estimate exceeds sight range':m.timeGap!==null&&m.timeGap<3?'Give the car ahead more room':'Keep space · scan ahead';$('driving-coach').dataset.warning=m.overdriving?'true':'false';}
  if(hazardDrive){const h=hazardDrive;objective=h.result?h.result.title:h.kind==='night'?'Night Driving · Keep a steady lane and leave room to stop.':['rain','glare'].includes(h.kind)?`${h.kind==='rain'?'RAIN · '+(hazardGripScale(h,state)<.5?'POOLED WATER · GRIP LOSS':'WET GRIP · SPRAY REDUCES VISIBILITY'):'LOW SUN · WATCH ENTERING TRAFFIC'} · Leave room; stop behind the queue or in the marked refuge.`:h.kind==='neighborhood'?`Neighborhood · Keep below ${formatSpeed(5,displayUnits)} · Clear the parked cars and reach the gold marker.`:h.kind==='road'?'Scan the road ahead. Slow early and stop with space.':h.kind==='wildlife'?(h.outsideLane?'Ease off and return to your lane.':h.wildlifeFeedback??'Watch the road. Crossings get closer together.'):['tree','debris'].includes(h.kind)?h.revealed?`${h.kind==='wildlife'?'WILDLIFE':h.kind==='tree'?'FALLING TREE':'DEBRIS'} AHEAD · Release throttle / brake · Hold your lane.`:'Look along the road. Be ready for a hazard.':h.kind==='fog'?`Red signal ahead · Car ahead ${formatDistance(Math.max(0,h.leadX-state.x-4),displayUnits)} · Use low beams and stop behind it.`:h.entered?'WATER CONTACT · Watch resistance, tire hold and sideways movement in the water panel.':`Floodwater ${formatDistance(Math.max(0,-state.x-2),displayUnits)} ahead · Stop on dry road.`;if(!h.result)$('hazard-driving-status').textContent=objective;$('cockpit-warning').textContent=h.kind==='night'?'NIGHT · '+(h.severeRain?'SEVERE RAIN':'DRY ROAD'):h.kind==='rain'?`RAIN · WIPERS ${h.wipers.toUpperCase()}`:h.kind==='glare'?'LOW SUN · ENTERING CAR':h.kind==='fog'?h.lights==='high'?'HIGH BEAM · FOG GLARE':h.lights==='off'?'LIGHTS OFF':'LOW BEAM':h.kind==='flood'?h.entered?'WATER CONTACT · RESET':'FLOODED ROAD AHEAD':h.kind==='neighborhood'?'PARKED CARS · LEAVE CLEARANCE':h.kind==='wildlife'?(h.outsideLane?'RETURN TO YOUR LANE':h.revealed?'WILDLIFE AHEAD':`CROSSINGS · ${h.wildlifeCount}`):h.revealed?'HAZARD AHEAD':'SCAN THE ROAD';}
  if(hazardDrive?.kind==='wildlife'&&!hazardDrive.result){
    const crossings=$('hazard-driving-status');
    crossings.dataset.cleared=String(hazardDrive.wildlifeCount);
    crossings.dataset.nextGap=hazardDrive.wildlifeGap??'';
    crossings.dataset.lastCrossing=hazardDrive.lastCrossing?JSON.stringify(hazardDrive.lastCrossing):'';
    if(hazardDrive.time<hazardDrive.wildlifeWarningUntil){
      $('cockpit-warning').textContent='ANIMAL HIT · SLOW DOWN';
      crossings.textContent='Animal hit. Slow down for the next crossing.';
    }else if(hazardDrive.outsideLane){
      crossings.textContent=`Ease off and return to your lane. Crossings: ${hazardDrive.wildlifeCount}.`;
    }else if(hazardDrive.revealed&&hazardDrive.wildlife.duckLine){
      $('cockpit-warning').textContent=hazardDrive.duckLineClear?'LAST DUCK CLEAR · CHECK ROAD':'DUCKS CROSSING · WATCH FOR THE LAST ONE';
    }
  }
  if(hazardDrive?.continuingAfterImpact){
    const recent=hazardDrive.time<hazardDrive.impactNoticeUntil;
    $('hazard-driving-status').textContent=recent?hazardDrive.impactText:'Keep driving · Slow down and scan the road.';
    $('cockpit-warning').textContent=recent?'CONTACT · SLOW DOWN':'DRIVE ON · SCAN THE ROAD';
    objective=$('hazard-driving-status').textContent;
  }
  if(drivingWorld){
    const exercise=drivingWorld.exercise;
    if(exercise){
      const replay=drivingWorld.replay;
      $('hazard-driving-status').textContent=replay?'Replay · Watch the car and your response.':exercise.done?'Review the attempt or keep driving.':'Watch the traffic ahead. Ease off and leave room if anything changes.';
      $('cockpit-warning').textContent=replay?'REPLAY':exercise.contact&&!exercise.done?'CONTACT · SLOW DOWN':exercise.done?'REVIEW READY':'WATCH THE CAR';
      $('unpredictable-review').hidden=!exercise.done;
      if(exercise.done)$('unpredictable-score').textContent=unpredictableFeedback(exercise);
      $('objective').textContent=$('hazard-driving-status').textContent;
      return;
    }
    if(drivingWorld.lotExit||drivingWorld.driveThrough){
      const note=drivingWorld.driveThrough?driveThroughFeedback(drivingWorld.driveThrough,state):parkingLotExitFeedback(drivingWorld.lotExit);
      $('hazard-driving-status').textContent=note;
      $('objective').textContent=note;
      $('cockpit-warning').textContent=drivingWorld.driveThrough?'DRIVE-THROUGH':'PARKING LOT EXIT';
      return;
    }
    if(drivingWorld.parking){
      const note=drivingWorld.contactNotice?.until>drivingWorld.time&&stationaryGear!=='P'?drivingWorld.contactNotice.text:parkingFeedback(drivingWorld.parking,state,stationaryGear);
      $('hazard-driving-status').textContent=note;
      $('objective').textContent=note;
      $('cockpit-warning').textContent='PARALLEL PARKING';
      return;
    }
    const note=environmentDrivingNote(drivingWorld,state);
    const actor=drivingWorld.traffic?.neighborhood.active;
    $('hazard-driving-status').textContent=note;
    $('cockpit-warning').textContent=drivingWorld.contactNotice?.until>drivingWorld.time?'CONTACT · SLOW DOWN':actor&&!actor.clear?(actor.kind==='ball'?'BALL AHEAD · SCAN BOTH SIDES':'CROSSING AHEAD · YIELD'):drivingWorld.conditions?`FREE DRIVE · ${drivingWorld.conditions.label.toUpperCase()}`:'STREET PRACTICE';
    $('objective').textContent=note;
    return;
  }
  updateProfile();
  $('objective').textContent=objective;
  const frame=mapWhole?overviewFrame(state):{x:state.x-45,y:-state.y-30,width:90,height:60,marker:1.2};
  $('map-view').textContent=mapWhole?'Show nearby':'Show whole area';$('map-view').setAttribute('aria-pressed',String(mapWhole));$('map-title').textContent=mapWhole?'WHOLE PRACTICE AREA':'NEARBY · NORTH UP';
  if(!navTrail.length||Math.hypot(state.x-navTrail.at(-1)[0],state.y-navTrail.at(-1)[1])>.8){navTrail.push([state.x,state.y]);if(navTrail.length>150)navTrail.shift();}$('map-trail').setAttribute('d',navTrail.map(([x,y],i)=>`${i?'L':'M'}${x} ${-y}`).join(' '));
  $('map-player-arrow').setAttribute('transform',`translate(${state.x} ${-state.y}) rotate(${-state.heading*180/Math.PI}) scale(${mapWhole?frame.marker/2:.7})`);$('map-labels').style.display=mapWhole?'':'none';
  const place=state.x>=240&&state.x<=430&&Math.abs(state.y)<60?'Mountain road':state.x>=120&&state.x<=240&&Math.abs(state.y)<=60?'Gravel course':Math.abs(state.x)<=90&&Math.abs(state.y)<=75?'Paved lot':'Open practice ground';$('map-location').textContent=`You’re at: ${place}`;
  const sx=Number($('map-start').getAttribute('cx')),sy=-Number($('map-start').getAttribute('cy')),bearing=Math.atan2(sy-state.y,sx-state.x);const compass=['East','Northeast','North','Northwest','West','Southwest','South','Southeast'][(Math.round(bearing/(Math.PI/4))+8)%8];$('map-start-distance').textContent=`Start: ${formatDistance(Math.hypot(sx-state.x,sy-state.y),displayUnits)}${Math.hypot(sx-state.x,sy-state.y)>2?' · '+compass:''}`;
  document.querySelectorAll('[data-map-area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapArea===area)));
$('route-map').setAttribute('viewBox',`${frame.x} ${frame.y} ${frame.width} ${frame.height}`);$('map-car').setAttribute('r',frame.marker);$('map-start').setAttribute('r',frame.marker*1.2);$('map-labels').style.fontSize=`${8/Math.max(.0001,Math.min($('route-map').clientWidth/frame.width,$('route-map').clientHeight/frame.height))}px`;
  $('map-car').setAttribute('cx',state.x);$('map-car').setAttribute('cy',-state.y);
  document.querySelectorAll('[data-gate]').forEach(el=>el.style.fill=Number(el.dataset.gate)<gate?'#5f9489':Number(el.dataset.gate)===gate?'#efa920':'#d9e4dd');
}
let last=performance.now(),accumulator=0,hud=0;
function tick(now){
  const realDt=Math.min((now-last)/1000,.06);last=now;
  if(comparison){if(!comparisonPaused&&!comparison.done){comparisonAccumulator+=realDt*(comparisonSlow?.3:1);while(comparisonAccumulator>=1/120&&!comparison.done){advanceComparison(comparison);comparisonAccumulator-=1/120;}}else comparisonAccumulator=0;renderComparison();requestAnimationFrame(tick);return;}
  const left=keys.has('arrowleft')||keys.has('a'),right=keys.has('arrowright')||keys.has('d');
  if(left||right){keyboardSteering=true;steering(input.steer+((left?1:0)-(right?1:0))*realDt*1.8);}
  else if(keyboardSteering){steering(input.steer*Math.exp(-realDt*5));if(Math.abs(input.steer)<.005){steering(0);keyboardSteering=false;}}
  const adultReverseAvailable=canAdultReverse();
  const shiftAvailable=canAdultShift();
  const selectedGear=shiftAvailable?(stationaryGear??gear):null;
  if(adultGearSelector.hidden===shiftAvailable)adultGearSelector.hidden=!shiftAvailable;
  for(const button of adultGearButtons){
    const pressed=String(button.dataset.gear===selectedGear);
    if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
  }
  const shortcutAvailable=adultReverseAvailable&&!stationaryGear&&!drivingWorld?.parking;
  const adultReverse=shortcutAvailable&&!paused&&adultReverseSources.size>0;
  if(adultBackupButton.hidden===shortcutAvailable)adultBackupButton.hidden=!shortcutAvailable;
  adultBackupButton.toggleAttribute('data-held',adultReverse);
  if(running&&!paused){accumulator+=realDt*(slow?.3:1);while(accumulator>=1/120){
    const tireEffects=kidsMode?kidsTireEffects(kidsFlatTires,Math.hypot(state.vx,state.vy)):null;
    if(kidsMode){
      const command=kidsInput(kidsActions,state);
      command.steer=clamp(command.steer+tireEffects.pull,-1,1);
      Object.assign(input,command);
    }
    if(guided?.kind==='example'){const u=lessonExampleInput(guided.run.definition.id,guided.run.time,state);input.steer=u.steer;input.brake=u.brake;input.throttle=u.throttle;}
    if(demo&&!demo.done)applyDemo();
    if(hazardDrive)advanceHazardTraffic(hazardDrive,1/120);
    const streetPosition=drivingWorld?{x:state.x,y:state.y,heading:state.heading}:null;
    const integrate=drivingWorld?.id==='suburb'?stepSubdivision.bind(null,step):step;
    const driveInput=adultReverse?(input.brake>0?{...input,throttle:0}:{...kidsInput(reverseAction,state),steer:input.steer}):
      selectedGear==='R'?{...input,reverse:true,throttle:input.brake>0?0:input.throttle}:
      selectedGear==='N'||selectedGear==='P'?{...input,throttle:0}:
      hazardDrive?hazardCommand(hazardDrive,input,state):input;
    const flatRoad=!!drivingWorld||hazardDrive?.kind==='wildlife';
    integrate(state,driveInput,configuredVehicle(car,range,gear),flatRoad?(drivingWorld?.conditions?.surface??'dry'):surfaceAt(state,surface),tires,1/120,{tractionControl:tcEnabled,flatTerrain:flatRoad,gripScale:tireEffects?tireEffects.gripScale*(kidsWeatherIndex===1?.66:1):hazardDrive?hazardGripScale(hazardDrive,state):conditionsGrip(drivingWorld?.conditions)*(drivingWorld?.conditions&&drivingWorld.id==='suburb'&&sprinklerWetAt(state.x,state.y)?.8:1),rollingDrag:tireEffects?.rollingDrag,neutral:selectedGear==='N',parked:selectedGear==='P'});elapsed+=1/120;accumulator-=1/120;
    if((adultReverse||selectedGear==='R')&&driveInput.reverse&&driveInput.throttle>0&&state.vx*Math.cos(state.heading)+state.vy*Math.sin(state.heading)<0){
      const speed=Math.hypot(state.vx,state.vy);
      const reverseLimit=2; // m/s
      if(speed>reverseLimit){
        state.vx*=reverseLimit/speed;
        state.vy*=reverseLimit/speed;
      }
    }
    if(drivingWorld){
      drivingWorld.time+=1/120;
      if(drivingWorld.exercise){
        const run=drivingWorld.exercise;
        if(advanceUnpredictableDriver(run,state,input,1/120)){
          flashImpact('car-hit');
          state.vx*=.72;
          state.vy*=.72;
        }
        const fixed=environmentContact(drivingWorld.id,state,car);
        if(continueStreetContact(drivingWorld,state,streetPosition,fixed))flashImpact(fixed.kind==='building'?'impact':'car-hit');
        continue;
      }
      if(drivingWorld.lotExit||drivingWorld.driveThrough){
        const run=drivingWorld.driveThrough??drivingWorld.lotExit;
        if(drivingWorld.driveThrough)advanceDriveThrough(run,state,1/120);
        else advanceParkingLotExit(run,state,1/120);
        if(run.result){
          state.vx=0;state.vy=0;
          running=false;
          completed=true;
          setPedal('throttle',0);
          showRunControls(true);
          updateHUD();
          break;
        }
        if(continueStreetContact(drivingWorld,state,streetPosition,environmentContact(drivingWorld.id,state,car)))flashImpact('impact');
        continue;
      }
      if(drivingWorld.parking){
        const parking=drivingWorld.parking;
        const actorContact=trafficContact(drivingWorld.traffic,state,car);
        const contact=actorContact?{...actorContact,kind:'parked car'}:environmentContact(drivingWorld.id,state,car);
        if(continueStreetContact(drivingWorld,state,streetPosition,contact)){
          parking.contacts++;
          flashImpact(contact.kind==='building'?'impact':'car-hit');
        }
        observeParking(parking,state,streetPosition,selectedGear);
        continue;
      }
      if(drivingWorld.traffic)advanceTraffic(drivingWorld.traffic,drivingWorld.id,state,1/120,input,car);
      const contact=trafficContact(drivingWorld.traffic,state,car)??environmentContact(drivingWorld.id,state,car);
      if(continueStreetContact(drivingWorld,state,streetPosition,contact)){
        if(contact.kind==='sports ball'){
          const ball=contact.object;
          ball.clear=true;
          ball.clearAt=drivingWorld.traffic.time;
          drivingWorld.traffic.neighborhood.nextAt=ball.clearAt+5;
          flashImpact('debris-hit');
        }else if(contact.kind!=='road user'){
          flashImpact(contact.kind==='building'?'impact':'car-hit');
        }
      }
      continue;
    }
    if(hazardDrive){
      const h=hazardDrive;
      const wasWet=h.entered;
      waterForces(h,state,1/120);
      if(!wasWet&&h.entered)sounds.play('splash');
      if(h.continuingAfterImpact)continue;
      const result=observeHazardDrive(h,state,input,1/120);
      if(!result)continue;
      if(result.effect==='wildlife-hit'){flashImpact(hazardImpactSound('wildlife',result.species));continue;}
      if(result.effect==='pothole'||result.effect==='impact'){
        if(result.effect==='pothole')potholeFeedback();
        else{flashImpact(hazardImpactSound(h.kind));state.vx*=.75;state.vy*=.75;}
        h.continuingAfterImpact=true;
        h.impactNoticeUntil=h.time+4;
        h.impactText=result.text;
        h.result=null;
        continue;
      }
      if(result.passed)sounds.play('success');
      running=false;
      completed=true;
      $('hazard-driving-status').textContent=result.title+' · '+result.text;
      setPedal('throttle',0);
      showDrivingEnding(result.title,result.text,[['Try again',restartDriving],['Free drive',freeDrive]]);
      break;
    }
    if(guided){const result=observeLesson(guided.run,state,input);if(result){completeGuided(result);break;}continue;}
    if(demo){if(elapsed>=DEMOS[demo.id].duration){demo.done=true;running=false;$('lesson-title').textContent='Now try it yourself.';$('lesson-copy').textContent='Replay to compare the inputs, or take control of this car.';showDrivingEnding('Demo complete','Try it yourself or replay the inputs.',[['Take control',takeControl],['Replay demo',startDemo]]);break;}continue;}
    if(mode==='grip'&&area==='lot'){
      freeHazards??=createFreeHazards(Math.random,{kids:kidsMode});
      if(!kidsMode){
      windshieldSplats??=createWindshieldSplats();
      const splat=windshieldSplats.advance(state.distance,Math.hypot(state.vx,state.vy));
      if(splat)addWindshieldSplat($('windshield-splats'),splat);
      }
      const contact=advanceFreeHazards(freeHazards,state,CARS[car]);
      if(contact){
        if(contact.type==='pothole')potholeFeedback();
        else{
          state.vx*=.6;
          state.vy*=.6;
          sounds.play('debris-hit');
          freeHazardNotice={until:elapsed+4,text:'Debris hit · Slow earlier and leave room.'};
        }
      }
      if(kidsMode){
        const wheel=potholePuncture(freeHazards.object,state,CARS[car],kidsFlatTires,freeHazards.random);
        if(wheel){
          setKidsTireFlat(wheel,true);
          const text=KIDS_WHEEL_NAMES[wheel]+' flat · 0 PSI';
          freeHazardNotice={until:elapsed+4,text};
          $('kids-flat-status').textContent=text;
        }
      }
    }
    if(mode==='catch'){
      settled=recoveryComplete(state,elapsed)?settled+1/120:0;
      if(settled>.8){finish('Caught. And composed.','You brought the car back into line. Try the same start on a different surface.');break;}
      if(elapsed>22||Math.abs(state.y)>12){finish('Another try?','Compare a smaller steering input, or use slow motion to watch the car respond.');break;}
    }
    if(mode==='home'){
      offRoad=roadDistance(state)>6?offRoad+1/120:Math.max(0,offRoad-1/120);
      if(gate<ROUTE.length&&Math.hypot(state.x-ROUTE[gate][0],state.y-ROUTE[gate][1])<5)gate++;
      if(gate===ROUTE.length&&Math.hypot(state.x-51,state.y-19)<4&&Math.hypot(state.vx,state.vy)<.3){finish('Home. In one piece.','You followed the route and stopped in the bay. Try again with a different car or tire choice.');break;}
    }
  }}else accumulator=0;
  if((!running||paused)&&!demo&&guided?.kind!=='example')state.steer+=clamp(input.steer*.58-state.steer,-2.8*realDt,2.8*realDt);
  if(demo||guided?.kind==='example'){steering(input.steer);setPedal('brake',input.brake);setPedal('throttle',input.throttle);}
  updateUnpredictableReplay(realDt);
  if(impact)impact.time+=realDt;
  const soundRun=hazardDrive??drivingWorld?.conditions??null,soundView=hazardDrive??drivingWorld;
  sounds.update(state,input,running&&!paused,{levels:ambienceLevels({speed:Math.hypot(state.vx,state.vy),active:running&&!paused,run:soundRun,world:drivingWorld?.id??null,practiceRain:kidsMode&&kidsWeatherOptions[kidsWeatherIndex]==='Rain',outside:soundView?.camera==='outside'||kidsChase}),wiperAngle:soundRun?.wipers?wiperAngle(soundRun.time??0,soundRun.wipers):NaN});
  const driveContext=hazardDrive??drivingWorld;
  const keyHint=$('drive-key-hint');
  const hint=launchOpen?'':drivingWorld?.replay?'Replay · Return to driving in Run controls':drivingEnding.visible?'':completed?'Enter or R to retry':!$('hazard-panel').hidden?'Enter to start the lesson':demo||guided?.kind==='example'?'Enter to take control · Space to pause':
    paused?'Space or a driving arrow to resume':!running?'Press an arrow when ready':'↑ Gas · ↓ Brake · ← → Steer · R Retry';
  const displayHint=hint&&$('hazard-panel').hidden?hint+' · S Scenarios · H Directions':hint;
  if(keyHint.textContent!==displayHint)keyHint.textContent=displayHint;
  const driverView=driveContext?driveContext.camera!=='outside':mode==='grip'&&!guided&&!demo&&!kidsChase;
  const blur=$('speed-blur'),blurLevel=driverView&&!reducedMotion&&running&&!paused?Math.max(0,Math.min(1,(Math.hypot(state.vx,state.vy)-9)/18)):0,blurText=blurLevel.toFixed(2);
  if(blur.dataset.level!==blurText){blur.dataset.level=blurText;blur.style.opacity=blurText;}
  $('cockpit').hidden=!driverView&&!kidsChase;
  const showBackup=driverView&&(kidsMode?kidsActions.has('reverse'):adultReverse||selectedGear==='R');
  const backupPanel=$('kids-backup-camera');
  if(backupPanel.hidden===showBackup)backupPanel.hidden=!showBackup;
  const showSplatters=driverView&&!driveContext&&area==='lot';
  $('windshield-splats').hidden=!showSplatters;
  $('wash-windshield').hidden=!showSplatters||!$('windshield-splats').childElementCount;
  if(driverView||kidsChase){
    if(freeHazardNotice&&elapsed<freeHazardNotice.until)$('cockpit-warning').textContent=freeHazardNotice.text;
    else if(!driveContext)$('cockpit-warning').textContent=kidsMode?'':'FREE DRIVE';
  }
  if(drivingWorld?.conditions){drivingWorld.conditions.time=drivingWorld.time;drivingWorld.conditions.camera=drivingWorld.camera;}
  const weatherFrame=scene?.draw(state,{driverView,backupFrame:showBackup?$('kids-backup-frame'):null,chaseView:kidsChase,practiceWeather:kidsWeatherOptions[kidsWeatherIndex],practiceTime:kidsRainGlass.time,freeHazard:(driverView||kidsChase)&&!driveContext?freeHazards?.object??null:null,impact:reducedMotion||drivingWorld?.replay?null:impact,arrows:driveContext||driverView?false:arrows,gate:gate-1,hazard:hazardDrive,environment:drivingWorld,braking:input.brake>0});kidsRainGlass.time+=realDt;drawWeatherGlass($('weather-glass'),hazardDrive??drivingWorld?.conditions??(kidsWeatherIndex===1&&!kidsChase?kidsRainGlass:null),state,weatherFrame);hud+=realDt;if(hud>.1){updateHUD();hud=0;}
  const angle=-state.steer*180/Math.PI;
  $('inset-front-left').setAttribute('transform',`rotate(${angle} 24 41.5)`);
  $('inset-front-right').setAttribute('transform',`rotate(${angle} 76 41.5)`);
  $('inset-hand').textContent=`${Math.round(Math.abs(input.steer)*135)}°${input.steer>.02?' L':input.steer<-.02?' R':''}`;
  $('inset-road').textContent=`${Math.round(Math.abs(angle))}°${angle<-.5?' L':angle>.5?' R':''}`;
  const motionAngle=wrap(Math.atan2(state.vy,state.vx)-state.heading);
  $('inset-motion').setAttribute('x2',50-Math.sin(motionAngle)*39);
  $('inset-motion').setAttribute('y2',62-Math.cos(motionAngle)*39);
  $('inset-motion').style.visibility=Math.hypot(state.vx,state.vy)>.4?'visible':'hidden';
  requestAnimationFrame(tick);
}
$('surface').value=surface;reset();if(!kidsMode)openLaunch();requestAnimationFrame(tick);

mountHazardLessons({onOpen:()=>{if(running&&!paused)togglePause();if(comparison&&!comparisonPaused)$('compare-pause').click();},getUnits:()=>displayUnits});

function startHazardDrive(options=null){
 const weatherOpts=options??{weather:$('weather-time').value,wipers:$('rain-wipers').value,visor:$('sun-visor').value==='on'};
 const opts=options?{kind:options.kind,depth:options.depth??6,current:options.current,lights:options.lights,density:options.density,vehicle:options.vehicle,seed:options.seed}:{kind:$('hazard-kind').value,depth:Number($('flood-depth').value),current:$('flood-current').value,lights:$('fog-lights').value,density:$('fog-density').value,vehicle:$('flood-vehicle').value};
 Object.assign(opts,{weather:weatherOpts.weather,wipers:weatherOpts.wipers??'fast',visor:weatherOpts.visor,severeRain:weatherOpts.severeRain,highBeams:weatherOpts.highBeams});
 $('scenario-select').value=`hazard:${opts.kind}`;describeScenario();
 area='lot';mode='grip';surface='dry';car=opts.kind==='flood'&&opts.vehicle==='car'?'compact':LEARNING_TRUCK.car;tires=LEARNING_TRUCK.tires;gear='D';range='2H';tcEnabled=true;profileVisible=false;
 $('car').value=car;$('tires').value=tires;$('transmission').value=gear;$('drive-range').value=range;
 reset();if(opts.kind==='wildlife'||opts.kind==='road'&&opts.seed===undefined)opts.seed=crypto.getRandomValues(new Uint32Array(1))[0];opts.vehicle=car==='pickup'?'pickup':'car';hazardDrive=createHazardDrive(opts);hazardDrive.camera='driver';state=hazardDrive.start();scene?.setHazard(hazardDrive);running=true;paused=false;
 $('hazard-panel').hidden=true;$('hazard-driving-bar').hidden=false;document.body.classList.add('hazard-driving');$('cockpit').hidden=false;
 $('hazard-driving-title').textContent=opts.kind==='night'?'Night Driving':opts.kind==='rain'?'Heavy rain · Wipers, spray and wet grip':opts.kind==='glare'?'Sun glare · Watch for entering traffic':opts.kind==='neighborhood'?'Neighborhood · Parked cars on both sides':opts.kind==='tree'?'Falling tree · Brake and keep control':opts.kind==='debris'?'Tree debris · Spot it and stop':opts.kind==='road'?'Road hazards · Slow down and keep space':opts.kind==='wildlife'?'Wildlife · Reflex challenge':opts.kind==='fog'?'Fog · See it early. Stop with room.':`Floodwater · ${opts.depth} in / ${(opts.depth*2.54).toFixed(1)} cm · Stop before it.`;
 $('hazard-model-note').textContent=opts.kind==='neighborhood'?'Practice street · Keep clearance on both sides.':opts.kind==='flood'?'Teaching model · Water response is illustrative, not a safe crossing limit.':opts.kind==='wildlife'?'Crossings get closer together. Keep control of the car.':'Teaching model · Visibility and obstacle timing are simplified.';
 $('driving-lights').value=opts.lights;$('driving-lights').parentElement.hidden=!visibilityLessons.includes(opts.kind);$('hazard-camera').textContent='View: Driver’s seat';
 $('night-conditions').hidden=opts.kind!=='night';
 $('night-rain').setAttribute('aria-pressed',String(hazardDrive.severeRain));
 $('night-beams').setAttribute('aria-pressed',String(hazardDrive.highBeams));
 $('live-weather').hidden=!['rain','glare','night'].includes(opts.kind);$('live-wipers').parentElement.hidden=!['rain','night'].includes(opts.kind);$('live-lights').parentElement.hidden=opts.kind==='night';$('live-visor').parentElement.hidden=opts.kind!=='glare';$('live-time').parentElement.hidden=true;$('live-wipers').value=opts.wipers??'fast';$('live-lights').value=opts.lights??'low';$('live-visor').value=opts.visor?'on':'off';
 if(!$('live-weather').hidden&&!$('live-lights').parentElement.hidden)$('driving-lights').parentElement.hidden=true;
 focusDriving();showRunControls(true);updateHUD();
}
for(const [id,key] of [['live-wipers','wipers'],['live-lights','lights'],['live-visor','visor']])$(id).addEventListener('change',e=>{const run=hazardDrive??drivingWorld?.conditions;if(run)run[key]=key==='visor'?e.target.value==='on':e.target.value;});
for(const [id,key] of [['night-rain','severeRain'],['night-beams','highBeams']]){
 $(id).addEventListener('click',event=>{
  if(hazardDrive?.kind!=='night')return;
  hazardDrive[key]=!hazardDrive[key];
  $(id).setAttribute('aria-pressed',String(hazardDrive[key]));
  if(event.detail)focusDriving();
  updateHUD();
 });
}
// Behind the start card, show the lesson's own road (built and held still) instead of the empty lot.
function previewHazard(){
 if($('hazard-panel').hidden)return;
 startHazardDrive();running=false;paused=false;
 $('hazard-panel').hidden=false;$('hazard-driving-bar').hidden=true;$('open-run-pane').hidden=true;setUtilityPane('run',false);
 $('hazard-drive').focus({preventScroll:true});updateHUD();
}
$('hazard-open').addEventListener('click',previewHazard);
// Enter anywhere on the start card drives, even straight after changing a setting.
$('hazard-panel').addEventListener('keydown',e=>{if(e.key==='Enter'&&!['BUTTON','SUMMARY','A'].includes(e.target.tagName)){e.preventDefault();e.stopPropagation();startHazardDrive();}});
for(const id of ['hazard-kind','weather-time','rain-wipers','sun-visor','fog-density','fog-lights','flood-depth','flood-vehicle','flood-current'])$(id).addEventListener('change',()=>{if(!$('hazard-panel').hidden)previewHazard();$(id).focus({preventScroll:true});});
$('hazard-drive').addEventListener('click',()=>startHazardDrive());$('hazard-retry').addEventListener('click',()=>{if(drivingWorld)startEnvironment(drivingWorld.driveThrough?'drive-through':drivingWorld.lotExit?'lot-exit':drivingWorld.parking?'parking':drivingWorld.exercise?'unpredictable':drivingWorld.id);else if(hazardDrive)startHazardDrive(hazardDrive);});$('hazard-exit').addEventListener('click',freeDrive);
$('driving-lights').addEventListener('change',e=>{if(hazardDrive){hazardDrive.lights=e.target.value;updateHUD();}});
$('hazard-camera').addEventListener('click',()=>{const run=hazardDrive??drivingWorld;if(!run)return;run.camera=run.camera==='driver'?'outside':'driver';$('hazard-camera').textContent=run.camera==='driver'?'View: Driver’s seat':'View: Follow car';$('cockpit').hidden=run.camera!=='driver';});

function describeScenario(){
 const presentation=scenarioPresentation($('scenario-select').value,$('scenario-select').selectedOptions[0]?.textContent);$('scenario-name').textContent=presentation.title;$('scenario-kind').textContent=presentation.type;$('scenario-open').textContent=presentation.action;
 const [kind,id]=$('scenario-select').value.split(':');
 $('scenario-description').textContent=kind==='brake'?presentation.description:kind==='demo'?'Watch live steering, brake and throttle changes. Use Slow motion or Take control to try it yourself.':kind==='hazard'?'Drive with the pedals and wheel. Choose the visibility or water settings, then start the approach.':kind==='lesson'?'Practice one skill with a repeatable example and feedback on your own attempt.':kind==='compare'?'Watch synchronized inputs with different settings. Choose the run in the comparison controls.':id==='lot'?'Explore the paved lot with your own pedal and steering settings.':'Explore this area with your own pedal and steering settings.';
}

function startEnvironment(id,{conditions=null}={}){
 const unpredictable=id==='unpredictable',parking=id==='parking',lotExit=id==='lot-exit',driveThrough=id==='drive-through';
 if(unpredictable||parking||lotExit||driveThrough)id='suburb';
 const definition=ENVIRONMENTS[id];if(!definition)throw new Error('Unknown environment');
 car=LEARNING_TRUCK.car;range=LEARNING_TRUCK.range;gear=LEARNING_TRUCK.gear;tires=LEARNING_TRUCK.tires;tcEnabled=true;surface='dry';area='lot';mode='grip';profileVisible=false;
 $('car').value=car;$('drive-range').value=range;$('transmission').value=gear;$('tires').value=tires;
 reset();
 drivingWorld=createEnvironmentRun(id);
 const seed=crypto.getRandomValues(new Uint32Array(1))[0];
 if(id==='suburb')drivingWorld.traffic=createTraffic(seed);
 if(unpredictable){
   const run=createUnpredictableDriver(seed);
   drivingWorld.exercise=run;
   drivingWorld.start=run.start;
   drivingWorld.traffic.actors=[run.actor];
 }
 if(driveThrough){
   drivingWorld.driveThrough=createDriveThrough(drivingWorld.traffic,seed);
   drivingWorld.start=drivingWorld.driveThrough.start;
 }
 if(lotExit){
   drivingWorld.lotExit=createParkingLotExit(seed,drivingWorld.traffic);
   drivingWorld.start=drivingWorld.lotExit.start;
 }
 if(parking){
   const run=createParallelParking();
   drivingWorld.parking=run;
   drivingWorld.start=run.start;
   drivingWorld.traffic.actors=run.cars;
 }
 if(conditions)drivingWorld.conditions=conditions;
 state=drivingWorld.start();
 $('scenario-select').value=driveThrough?'lesson:drive-through':lotExit?'lesson:lot-exit':parking?'lesson:parking':unpredictable?'lesson:unpredictable':`world:${id}`;
 describeScenario();
 running=true;paused=false;document.body.classList.add('hazard-driving');$('cockpit').hidden=false;$('hazard-panel').hidden=true;$('hazard-driving-bar').hidden=false;
 $('hazard-camera').hidden=unpredictable;
 $('hazard-driving-title').textContent=driveThrough?'Drive-Through':lotExit?'Parking Lot Exit':parking?'Parallel Parking':unpredictable?'Unpredictable Driver':definition.name;$('hazard-model-note').textContent=driveThrough?'Use light throttle around the bend. Stop behind the queue, then at the pickup window. Then follow the lane to the street.':lotExit?'Stop before the sidewalk, yield, then turn right when the near lane has room.':parking?'Practice at low speed. Use the windshield and backup camera to check clearance, then select Park for feedback.':unpredictable?'Use the windshield to spot the change. Review your timing and space after the encounter.':definition.note+(id==='suburb'?' Moving traffic, people crossing, riders, and balls rolling into the road. Scan sidewalks and driveways.':' Parked traffic only; moving traffic is not simulated.');
 $('driving-lights').parentElement.hidden=true;$('hazard-camera').textContent='View: Driver’s seat';focusDriving();showRunControls(true);$('reset').querySelector('span').textContent='Return to start';
 if(conditions){
   describeFreeDrive();
 }
 updateHUD();
}

// Free Drive labels and live controls follow the current conditions and time of day.
function describeFreeDrive(){
 const c=drivingWorld?.conditions;if(!c)return;
 c.label=conditionsLabel(c);
 const definition=ENVIRONMENTS[drivingWorld.id];
 $('scenario-kind').textContent='FREE DRIVE';$('scenario-name').textContent=`${definition.short} · ${c.label}`;
 $('hazard-driving-title').textContent=`Free drive · ${c.label}`;
 $('hazard-model-note').textContent=`Open-world practice · ${c.label}. No goals or scoring. ${c.kind==='rain'||c.severeRain?'Wet roads reduce grip. ':c.surface?'Reduced grip on '+(c.surface==='ice'?'ice':'snow')+'. ':''}Sprinkler-wet road edges are slightly slippery. Change the time of day in Run controls.`;
 $('live-weather').hidden=false;
 $('live-time').parentElement.hidden=!timeOfDayAdjustable(c);$('live-time').value=timeOfDayOf(c);
 $('live-wipers').parentElement.hidden=!(c.kind==='rain'||c.severeRain);$('live-lights').parentElement.hidden=c.kind==='glare';$('live-visor').parentElement.hidden=c.kind!=='glare';
 $('live-wipers').value=c.wipers??'off';$('live-lights').value=c.lights??'low';$('live-visor').value=c.visor?'on':'off';
}
$('live-time').addEventListener('change',e=>{if(!drivingWorld?.conditions)return;drivingWorld.conditions=withTimeOfDay(drivingWorld.conditions,e.target.value);describeFreeDrive();updateHUD();});

const openBrakingLab=mountBrakingLab({onFreeDrive:freeDrive});
const openNightHighway=mountNightHighway({onFreeDrive:freeDrive});
function openScenario(){
 learningPath=false;
 const [kind,id]=$('scenario-select').value.split(':');
 // Stop the old activity before dispatching; no intermediate free-practice screen.
 reset();$('hazard-panel').hidden=true;
 if(kind==='demo'){$('demo-select').value=id;startDemo();}
 else if(kind==='brake'){openBrakingLab();}
 else if(kind==='hazard'&&id==='highway'){openNightHighway();}
 else if(kind==='hazard'&&id==='night'){startHazardDrive({kind:id,lights:'low'});}
 else if(kind==='hazard'){$('hazard-kind').value=id;$('hazard-kind').dispatchEvent(new Event('change'));$('hazard-open').click();}
 else if(kind==='world'){startEnvironment(id);}
 else if(kind==='lesson'&&['unpredictable','parking','lot-exit','drive-through'].includes(id)){startEnvironment(id);}
 else if(kind==='lesson'){prepareGuided(id);document.querySelector('.driver-side').scrollTop=0;}
 else if(kind==='compare'){$('compare-kind').value=id;startComparison();}
 else if(kind==='area'){chooseArea(id);}
 else if(kind==='mode'){area='lot';mode=id;surface='snow';reset();}
 describeScenario();
 if(kind!=='brake')setWideView(true);
}
$('scenario-select').addEventListener('change',describeScenario);$('scenario-open').addEventListener('click',()=>{scenarioLibrary.close(false);openScenario();});
const scenarioLibrary=mountScenarioLibrary({onClose:()=>$('start-learning').setAttribute('aria-expanded',String(!$('guided-panel').hidden)),select:$('scenario-select'),onChoose:openScenario,onOpen:()=>{closeUtilityPanes();releaseDrivingKeys();$('start-learning').setAttribute('aria-expanded','false');if(running&&!paused)togglePause();if(comparison&&!comparisonPaused)pauseComparison();}});describeScenario();

$('open-free-drive').addEventListener('click',()=>{freeDrive();});
$('start-learning').addEventListener('click',()=>{
  const wasOpen=!$('guided-panel').hidden&&$('scenario-library').hidden;
  closeUtilityPanes();
  scenarioLibrary.close(false);
  if(wasOpen){closeLessonPanel();return;}
  $('hazard-panel').hidden=true;
  learningPath=true;
  if(!guided){
    const lesson=LESSONS[0];
    $('guided-select').value=lesson.id;
    $('guided-goal').textContent=lesson.goal;
    $('guided-tip').textContent=lesson.hint;
    $('guided-feedback').hidden=true;
    $('guided-next').textContent='Continue to dry stop';
    $('guided-next').disabled=false;
    renderLessonProgress();
  }
  $('guided-panel').hidden=false;
  $('start-learning').setAttribute('aria-expanded','true');
  document.querySelector('.driver-side').scrollTop=0;
  $('guided-select').focus({preventScroll:true});
});

$('wash-windshield').addEventListener('click',()=>{
  $('windshield-splats').replaceChildren();
  drivingStage.focus({preventScroll:true});
});

function closeAuxiliaryPicker(){
  scenarioLibrary.close(false);
  $('guided-panel').hidden=true;
  $('hazard-panel').hidden=true;
  $('start-learning').setAttribute('aria-expanded','false');
}
$('open-options').addEventListener('click',()=>{
  const open=$('options-pane').hidden;
  closeAuxiliaryPicker();
  closeUtilityPanes();
  setUtilityPane('options',open);
  if(open){
    releaseDrivingKeys();
    if(running&&!paused)togglePause();
    if(comparison&&!comparison.done&&!comparisonPaused)pauseComparison();
    $('driving-options').open=true;
    $('close-options').focus({preventScroll:true});
  }
});
$('open-run-pane').addEventListener('click',()=>{
  const open=$('run-pane').hidden;
  closeAuxiliaryPicker();
  closeUtilityPanes();
  setUtilityPane('run',open);
  if(open)$('close-run-pane').focus({preventScroll:true});
});
for(const id of ['options','run']){
  const close=()=>{
    setUtilityPane(id,false);
    $(id==='options'?'open-options':'open-run-pane').focus({preventScroll:true});
  };
  $('close-'+id+(id==='run'?'-pane':'')).addEventListener('click',close);
  $(id+'-pane').addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close();}
  });
}

$('practice-biome').addEventListener('change',event=>{
  if(!Object.hasOwn(PRACTICE_BIOMES,event.target.value))return;
  freeBiome=event.target.value;
  scene?.setBiome(freeBiome);
});

$('launch-drive').addEventListener('click',launchDrive);
$('launch-streets').addEventListener('click',()=>{closeLaunch();freeDrive();});
$('launch-lessons').addEventListener('click',()=>{closeLaunch();$('start-learning').click();});
$('launch-scenarios').addEventListener('click',()=>{closeLaunch();$('scenario-browse').click();});
document.querySelector('.scenario-menu').addEventListener('click',e=>{if(e.target.closest('button,a'))closeLaunch();});

if(kidsMode){
  document.body.classList.add('kids-mode');
  document.querySelector('.wordmark h1').textContent='SLIDEWAYS';
  document.querySelector('.kids-heading').hidden=false;
  $('kids-controls').hidden=false;
  $('kids-weather').addEventListener('click',()=>{
    kidsWeatherIndex=(kidsWeatherIndex+1)%kidsWeatherOptions.length;
    const weather=kidsWeatherOptions[kidsWeatherIndex];
    $('kids-weather').querySelector('strong').textContent=weather;
    surface=freeSurface=weather==='Snow'?'snow':'dry';
    scene?.setSurface(surface);
  });
  $('kids-camera').addEventListener('click',()=>{
    kidsChase=!kidsChase;
    document.body.classList.toggle('kids-chase',kidsChase);
    $('kids-camera').querySelector('strong').textContent=kidsChase?'Behind truck':'Driver';
  });
  $('kids-dash-psi').hidden=false;
  setKidsTireFlat=mountKidsTires($('kids-tires'),$('kids-dash-psi'),kidsFlatTires,()=>sounds.play('flat'));
  mountKidsControls($('kids-controls'),{
    onInput(actions){
      kidsActions=actions;
      if(!actions.size)return;
      if(!running)start();
      else if(paused)togglePause();
    },
    onReset:freeLot,
  });
}
