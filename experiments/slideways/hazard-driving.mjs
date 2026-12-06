import {rainGrip,drivingMetrics,controlFeedback,visibilityLessons,hasRain} from './driving-coach.mjs?v=night-driving-20261205';
import {floodEffects} from './flood-effects.mjs?v=technique-20261130';
import {wildlifePlan,wildlifeMotion,DUCK_LINE_OFFSETS} from './wildlife-plan.mjs?v=duck-line-20261205';
import {createState,CARS} from './physics.mjs?v=technique-20261130';
export const WATER_START=0,WATER_END=60,SIGNAL_X=38,STOP_LINE=36,OBSTACLE_X=12;
export const PARKED_CARS=Array.from({length:6},(_,i)=>[-1,1].map(side=>({x:-25+i*15,y:side*(i%2===(side===1?1:0)?2.1:2.8),length:4.2,width:1.8}))).flat();
const ROAD_OBJECTS=[
 {type:'construction',label:'construction debris',halfX:1.1,halfY:.85},
 {type:'pothole',label:'pothole',halfX:.85,halfY:.7},
 {type:'cargo',label:'loose road debris',halfX:.85,halfY:.8},
];
export function roadHazardPlan(seed){
 const mix=Math.imul((seed>>>0)^0x85ebca6b,0x9e3779b1)>>>0;
 return {...ROAD_OBJECTS[mix%ROAD_OBJECTS.length],x:7+(mix>>>8)%17,y:-2+((mix>>>16)%5-2)*.20};
}
export function createFreeHazards(random=Math.random,{kids=false}={}){
 return {random,kids,nextDistance:kids?0:35+random()*45,object:null};
}
export function advanceFreeHazards(run,state,car){
 const {random}=run;
 let object=run.object;
 if(object&&Math.hypot(object.x-state.x,object.y-state.y)>object.approach+25){
  run.object=null;object=null;
 }
 if(state.distance>=run.nextDistance){
  const approach=run.kids?17:45+Math.hypot(state.vx,state.vy)*2.4+random()*18;
  const offset=run.kids?(random()<.5?.82:-.82):random()*2-1;
  object={...ROAD_OBJECTS[run.kids?1:Math.floor(random()*ROAD_OBJECTS.length)],approach,
   x:state.x+approach*Math.cos(state.heading)-offset*Math.sin(state.heading),
   y:state.y+approach*Math.sin(state.heading)+offset*Math.cos(state.heading),touched:false};
  run.object=object;
  run.nextDistance=state.distance+approach+40+random()*85;
 }
 if(!object||object.touched)return null;
 const dx=object.x-state.x,dy=object.y-state.y,c=Math.cos(state.heading),s=Math.sin(state.heading);
 const forward=dx*c+dy*s,lateral=-dx*s+dy*c;
 if(Math.abs(forward)>car.length/2+Math.abs(c)*object.halfX+Math.abs(s)*object.halfY||
    Math.abs(lateral)>car.width/2+Math.abs(s)*object.halfX+Math.abs(c)*object.halfY)return null;
 object.touched=true;
 return object;
}
export function createHazardDrive({kind='fog',depth=6,current='still',lights='low',density='dense',vehicle='pickup',seed=1,weather='day',wipers='fast',visor=false,severeRain=false,highBeams=false}={}){
 if(!['night','rain','glare','fog','flood','tree','debris','wildlife','road','neighborhood'].includes(kind)||![1,6,12,36].includes(Number(depth)))throw new Error('Invalid hazard scenario');
 const wildlife=wildlifePlan(seed);
 return {weather:kind==='night'?'night':weather,wipers,visor,severeRain,highBeams,oncomingX:52,roughInputs:0,lastInput:null,minGap:Infinity,hydroTime:0,cutY:2.7,wildlife,wildlifeCount:0,wildlifeHit:false,duckHitMembers:[],duckWaited:false,duckLineClear:false,duckMovedEarly:false,wildlifeWarningUntil:0,wildlifeFeedback:null,outsideLane:false,road:kind==='road'?roadHazardPlan(seed):null,seed,kind,depth:Number(depth),current,lights,density,vehicle,maxSpeed:0,time:0,leadX:12,leadSpeed:3,entered:false,wetTime:0,brakeTime:0,stopped:0,result:null,revealed:false,revealTime:null,reaction:null,previousThrottle:0,previousBrake:0,anticipatory:false,animalY:wildlife.startY,animalBob:0,animalPhase:0,start:()=>createState({x:-45,y:kind==='neighborhood'?0:-2,vx:kind==='neighborhood'?2.5:visibilityLessons.includes(kind)?7:6})};
}
export function advanceHazardTraffic(run,dt){
 if(run.result)return;
 run.time+=dt;
 if(run.kind==='night')run.oncomingX-=9*dt;
 if(run.kind==='wildlife'&&run.revealed){
  const pose=wildlifeMotion(run.wildlife,run.time-run.revealTime);
  run.animalY=pose.y;
  run.animalBob=pose.bob;run.animalPhase=pose.phase;
 }
 if(visibilityLessons.includes(run.kind)){if(run.kind==='glare')run.cutY=2.7-4.7*Math.min(1,Math.max(0,(run.time-1)/3));run.leadSpeed=Math.max(0,3-run.time*.65);run.leadX+=run.leadSpeed*dt;}
}
export function footprint(run,s){const c=CARS[run.vehicle==='pickup'?'pickup':'compact'],co=Math.abs(Math.cos(s.heading)),si=Math.abs(Math.sin(s.heading));return {halfX:co*c.length/2+si*c.width/2,halfY:si*c.length/2+co*c.width/2};}
export function waterContact(s,run={vehicle:'car'}){const f=footprint(run,s);return s.x+f.halfX>=WATER_START&&s.x-f.halfX<=WATER_END&&Math.abs(s.y)<9+f.halfY;}
export function waterForces(run,s,dt){
 if(run.kind!=='flood'||!waterContact(s,run))return;
 // Deliberately illustrative response coefficients, not vehicle-specific fording thresholds.
 const {meters:depth,drag,push}=floodEffects(run.depth);
 s.vx*=Math.exp(-drag*dt);s.vy*=Math.exp(-drag*dt);
 if(run.current==='moving')s.vy+=push*dt;
 if(run.depth>=12)s.yaw+=depth*.12*dt;
}
export function observeHazardDrive(run,s,input,dt){
 if(run.result)return run.result;
 if(input.brake>0)run.brakeTime+=dt;
 const speed=Math.hypot(s.vx,s.vy),f=footprint(run,s),front=s.x+f.halfX;
 run.maxSpeed=Math.max(run.maxSpeed,speed);
 const done=(passed,title,text,effect=null)=>run.result={passed,title,text,effect};
 if(run.kind==='neighborhood'){
  if(Math.abs(s.y)+f.halfY>4)return done(false,'Keep to the street','You left the paved street. Retry with smaller steering inputs.');
  const contact=PARKED_CARS.find(c=>Math.abs(s.x-c.x)<f.halfX+c.length/2&&Math.abs(s.y-c.y)<f.halfY+c.width/2);
  if(contact)return done(false,'Parked car collision','You clipped a parked car. Brake earlier and keep clearance on both sides.','impact');
  if(speed>5)return done(false,'Slow down for the gaps','This practice street has a low-speed goal. Ease off or brake before the next narrow gap.');
  if(s.x>64)return done(true,'Neighborhood cleared','You passed between the parked cars without contact and stayed within the practice speed goal.');
  if(run.time>85)return done(false,'Try the neighborhood again','Use gentle throttle and small steering corrections to reach the gold finish marker.');
  return null;
 }
 if(visibilityLessons.includes(run.kind)){
  if(run.kind!=='fog'){
   const prev=run.lastInput;if(prev&&Math.abs(input.steer)>.2&&Math.abs(prev.steer)>.2&&Math.sign(input.steer)!==Math.sign(prev.steer))run.roughInputs++;run.lastInput={...input};const metrics=drivingMetrics(run,s);if(metrics.overdriving)run.overdrivingTime=(run.overdrivingTime??0)+dt;if(input.brake>.7&&metrics.gap/Math.max(.1,speed-run.leadSpeed)<3)run.emergencyBrake=true;
   const gap=run.leadX-2.2-front;run.minGap=Math.min(run.minGap,gap);
   if(hasRain(run)&&hazardGripScale(run,s)<.5)run.hydroTime+=dt;
   const refuge=s.x-f.halfX>-31&&s.x+f.halfX<-7&&s.y-f.halfY>-10&&s.y+f.halfY<-6;
   if(refuge){run.stopped=speed<.15&&run.brakeTime>.1?run.stopped+dt:0;if(run.stopped>.6)return done(true,'Stopped in the refuge',`You slowed and stopped clear of the travel lane in the marked practice refuge. ${controlFeedback(run)} In real driving, choose a safe legal place away from moving traffic when you cannot see well enough.`);return null;}
  }
  if(Math.abs(s.y+2)>(run.kind==='fog'?3.3:7.5))return done(false,'Outside the lane','Keep the road markings in view. Retry with less steering and an earlier reduction in speed.');
  if(Math.abs(s.y-(run.kind==='glare'?run.cutY:-2))<f.halfY+.95&&front>=run.leadX-2.2&&s.x-f.halfX<=run.leadX+2.2)return done(false,'Too close to the car ahead','Your car reached the lead car. Leave more room and brake earlier when visibility is reduced.','impact');
  if(front>=STOP_LINE)return done(false,'Passed the red signal','You crossed the stop line while the signal was red. Reduce speed earlier and stop before the line.');
  run.stopped=speed<.15&&run.brakeTime>.1&&(run.kind==='fog'?s.x>-12:true)&&front<run.leadX-3&&Math.abs(s.y+2)<1?run.stopped+dt:0;
  if(run.stopped>.6&&run.kind!=='fog')return done(run.lights==='low',run.lights==='low'?s.x<-12?'Controlled early stop':'Stopped with space':'Stopped — check your lights',`You stopped with room behind the car in this approach exercise. In live traffic, avoid an unnecessary stop in a travel lane; use a safe exit or refuge when visibility is inadequate. ${controlFeedback(run)} ${run.overdrivingTime>1?'Your estimated stopping distance exceeded the illustrative sight range earlier. Slow sooner.':'Your estimated stopping distance stayed within the illustrative sight range.'} ${run.kind==='night'?'Compare when you need to ease off with rain and oncoming high beams. Keep your eyes on the right edge of your lane through glare.':run.kind==='rain'?run.wipers==='off'?'Switch the wipers on before moving again.':'Wipers improve the windshield view, but spray still hides traffic.':'The entering car was difficult to see against the low sun. A visor helps above its edge; it cannot remove every glare source.'} ${run.lights!=='low'?'Use low beams near other traffic.':''}`);
  if(run.stopped>.6)return done(run.lights==='low',run.lights==='low'?'Stopped with room to spare':'Stopped — check your lights',run.lights==='low'?'You stopped behind the car ahead, before the red signal, with low beams on. Try again with different visibility and compare when you start braking.':'You stopped before the queue, but use low beams in fog. High beams add glare; lights off make your car harder for others to see.');
 }else if(run.kind==='flood'){
  if(waterContact(s,run)){if(!run.entered){run.entrySpeed=speed;run.entryY=s.y;}run.entered=true;run.wetTime+=dt;}
  if(run.entered&&(run.wetTime>5||Math.abs(s.y)>7))return done(false,'Floodwater entered — reset',`You entered the flooded section. ${run.current==='moving'?'The model added sideways current force and reduced tire hold. ':'The model added water resistance and reduced tire hold. '}These effects illustrate risk, not a prediction at this depth. Hidden damage, current and vehicle differences can make any crossing dangerous. Stop before the water and find another route.`);
  if(!run.entered&&Math.abs(s.y)>6)return done(false,'Stay on the approach','Do not bypass a flooded-road warning on the shoulder. Retry and stop before the water.');
  run.stopped=!run.entered&&speed<.15&&run.brakeTime>.1&&s.x>-25?run.stopped+dt:0;
  if(run.stopped>.6)return done(true,'Stopped before floodwater','You stopped on the dry approach. Choose another route. The selected depth is for illustration and never establishes a safe crossing.');
  if(front>WATER_END)return done(false,'Floodwater is not a crossing challenge','Reaching the far side does not make the decision safe. Stop before floodwater and take another route.');
 }
 if(run.kind==='road'){
  const object=run.road;
  const gap=object.x-object.halfX-front;
  if(Math.abs(s.y+2)>2.1)return done(false,'Lane control lost','The truck moved out of its lane. Retry and slow down while holding your lane.');
  if(gap<=0&&s.x-f.halfX<=object.x+object.halfX&&Math.abs(s.y-object.y)<f.halfY+object.halfY){
   return done(false,object.type==='pothole'?'Pothole reached':'Debris contacted',`You reached the ${object.label}. Look farther ahead and begin slowing sooner.`,object.type==='pothole'?'pothole':'impact');
  }
  if(s.x>object.x+6)return done(false,'Hazard passed','For this practice run, stop with room before the hazard while holding your lane.');
  run.stopped=speed<.15&&run.brakeTime>.1&&gap>0?run.stopped+dt:0;
  if(run.stopped>.6)return done(true,'Stopped with room',`You stopped before the ${object.label} and stayed in your lane.`);
 }
 if(['tree','debris','wildlife'].includes(run.kind)){
  const revealing=!run.revealed&&s.x>=(run.kind==='wildlife'?run.wildlife.triggerX:-28);
  if(revealing){
   run.revealed=true;run.revealTime=run.time;run.anticipatory=input.brake>0;
   if(run.kind==='wildlife')run.lastCrossing={number:run.wildlifeCount+1,species:run.wildlife.species,direction:run.wildlife.direction};
  }
  if(run.revealed&&!revealing&&run.reaction===null&&(input.brake>run.previousBrake||(run.previousThrottle>0&&input.throttle===0)))run.reaction=Math.max(0,run.time-run.revealTime);
  run.previousThrottle=input.throttle;run.previousBrake=input.brake;
  run.outsideLane=Math.abs(s.y+2)>2.2;
  if(run.outsideLane&&run.kind!=='wildlife')return done(false,'Lane control lost','The car left its lane. Try braking while keeping the wheel steady; do not turn a small-animal encounter into a collision with other traffic.');
  const obstacleX=run.kind==='wildlife'?run.wildlife.x:OBSTACLE_X;
  const duckLine=run.kind==='wildlife'&&run.wildlife.duckLine;
  const animalYs=duckLine?[run.animalY,...DUCK_LINE_OFFSETS.map(offset=>run.animalY-run.wildlife.direction*offset)]:[run.animalY];
  const contactMember=animalYs.findIndex((y,i)=>Math.abs(y-s.y)<f.halfY+.25&&!run.duckHitMembers.includes(i));
  const animalInLane=run.kind!=='wildlife'||contactMember>=0;
  const obstacleHalf=run.kind==='wildlife'?.45:1.5;
  if(run.revealed&&(!run.wildlifeHit||duckLine)&&animalInLane&&front>=obstacleX-obstacleHalf&&s.x-f.halfX<=obstacleX+obstacleHalf){
   if(run.kind!=='wildlife')return done(false,'Obstacle contact','You reached the obstacle. Retry and release the throttle or brake earlier while keeping control.','impact');
   run.wildlifeHit=true;
   if(duckLine)run.duckHitMembers.push(contactMember);
   run.wildlifeWarningUntil=run.time+3;
   return {effect:'wildlife-hit',species:run.wildlife.species};
  }
  if(run.kind==='wildlife'){
   run.stopped=run.revealed&&!run.outsideLane&&speed<.15&&run.brakeTime>.1&&front<obstacleX-1?run.stopped+dt:0;
   const wholeLineClear=duckLine&&animalYs.every((y,i)=>run.duckHitMembers.includes(i)||y*run.wildlife.direction>=6.5);
   if(run.revealed&&duckLine){
    run.duckLineClear=wholeLineClear;
    if(run.stopped>.6)run.duckWaited=true;
    if(!wholeLineClear&&s.vx>.65&&(front>=obstacleX-1||(run.duckWaited&&front>=obstacleX-8)))run.duckMovedEarly=true;
    if(wholeLineClear){
     run.wildlifeFeedback=run.duckMovedEarly?'Wait until the last duck is off the road before driving on.':'The last duck is off the road. Continue when it’s clear.';
    }else if(run.duckMovedEarly){
     run.wildlifeFeedback='You moved before the last duck cleared. Wait for the straggler.';
    }else{
     run.wildlifeFeedback='Ducks crossing. Wait until the last duck is off the road.';
    }
   }else if(run.stopped>.6){
    run.wildlifeFeedback='Stopped with room. Continue when the animal clears.';
   }
   if(s.x>obstacleX+5&&(!duckLine||wholeLineClear)){
    run.wildlifeCount++;
    const response=run.reaction!==null?`Pedal response: ${run.reaction.toFixed(2)} s.`:run.anticipatory?'You were already braking.':'Try easing off sooner.';
    run.wildlifeFeedback=run.wildlifeHit?'Animal hit. Slow down for the next crossing.':duckLine&&run.duckMovedEarly?'Wait until the last duck is off the road before driving on.':duckLine&&run.duckWaited?'Good wait. You let the whole line cross.':`Crossing cleared. ${response}`;
    run.wildlifeHit=false;
    run.duckHitMembers=[];
    run.duckWaited=false;
    run.duckLineClear=false;
    run.duckMovedEarly=false;
    const gap=Math.max(8,32-(run.wildlifeCount-1)*5);
    run.wildlifeGap=gap;
    const next=wildlifePlan(run.seed+Math.imul(run.wildlifeCount,0x9e3779b9),run.wildlife.species);
    const lead=next.x-next.triggerX;
    const triggerX=s.x+gap;
    run.wildlife={...next,triggerX,x:triggerX+lead};
    run.revealed=false;
    run.revealTime=null;
    run.reaction=null;
    run.stopped=0;
    run.brakeTime=0;
    run.anticipatory=false;
    run.animalY=run.wildlife.startY;
    run.animalBob=0;
    run.animalPhase=0;
   }
   return null;
  }
  run.stopped=run.revealed&&speed<.15&&run.brakeTime>.1&&front<obstacleX-1?run.stopped+dt:0;
  if(run.stopped>.6)return done(true,'Stopped before the hazard',`You brought the car to a stop in your lane.${run.anticipatory?' You were already braking when the hazard appeared.':''}${run.reaction!==null?' First pedal response: '+run.reaction.toFixed(2)+(run.kind==='debris'?' s after the practice cue.':' s after the hazard appeared.'):''} This controlled exercise rewards space and control, not a fastest-response leaderboard.`);
 }

 if(run.time>35)return done(false,'Try an earlier approach','The practice goal is to stop in the approach area. Retry, ease off and apply the brake before the hazard.');
 return null;
}
export function hazardCommand(run,input,s){
 // Power loss is a teaching effect in the deep-water examples, not an intake-height model.
 return run.kind==='flood'&&waterContact(s,run)&&floodEffects(run.depth).powerLoss?{...input,throttle:0}:input;
}

export function hazardGripScale(run,s){if(hasRain(run))return rainGrip(s);return run?.kind==='flood'&&waterContact(s,run)?floodEffects(run.depth).gripScale:1;}
