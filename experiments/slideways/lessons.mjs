import {LEARNING_TRUCK} from './vehicle-profile.mjs?v=technique-20261130';
import {createState,clamp,wrap,recoveryComplete} from './physics.mjs?v=technique-20261130';

export const LESSONS=[
 {id:'steer',name:'Gentle steering',surface:'dry',limit:30,
  goal:'Make a gentle left turn, then straighten the car as you pass through the gold gate.',
  hint:'The car starts rolling. Use small steering changes; you do not need more throttle.',
  start:()=>createState({x:-30,y:-25,vx:3}),target:{x:-4,y:-17,type:'gate'},path:[[-30,-25],[-18,-19],[-4,-17]]},
 {id:'stop',name:'Stop in the bay',surface:'dry',limit:20,
  goal:'Coast toward the gold bay, then stop inside it with the car pointing along the lane.',
  hint:'Both pedals start off. Apply medium brake when you are close enough to stop in the bay.',
  start:()=>createState({x:-25,y:-15,vx:6}),target:{x:-4,y:-15,type:'bay'},path:[[-25,-15],[-4,-15]]},
 {id:'bend',name:'Slow before a bend',surface:'dry',limit:35,
  goal:'Slow on the straight, then turn through the gold gate at a controlled speed.',
  hint:'Brake while heading straight. Release the brake as you guide the car around the bend.',
  start:()=>createState({x:-28,y:-22,vx:6}),target:{x:8,y:-5,type:'gate'},path:[[-28,-22],[-12,-22],[8,-5]]},
 {id:'ice',name:'Leave room on ice',surface:'ice',limit:25,
  goal:'Stop in the same bay on ice. Begin braking earlier than you did on dry pavement.',
  hint:'The starting speed and bay are unchanged. Grip is lower, so leave more room.',
  start:()=>createState({x:-25,y:-15,vx:6}),target:{x:-4,y:-15,type:'bay'},path:[[-25,-15],[-4,-15]]},
 {id:'recover',name:'Catch a rear slide',surface:'snow',limit:20,
  goal:'Bring heading and travel back into line while staying within the marked lane.',
  hint:'Ease off the throttle. Make a measured steering correction, then unwind the wheel.',
  start:()=>createState({x:-18,y:-1.8,vx:8.5,vy:1.8,heading:-.22,yaw:-.19}),target:{x:12,y:0,type:'recovery'},path:[[-20,0],[40,0]]},
];
export function createLesson(id){
 const definition=LESSONS.find(l=>l.id===id);if(!definition)throw new Error('Unknown lesson');
 return {vehicle:{...LEARNING_TRUCK},definition,time:0,settled:0,status:'running',result:null,metrics:{maxSteer:0,maxSpeed:0,brakeTime:0,throttleDuringSlide:0,brakeDuringSlide:0,corrections:0,turnEntrySpeed:null}};
}
export function observeLesson(run,s,input,dt=1/120){
 if(run.status!=='running')return run.result;
 const d=run.definition,m=run.metrics,speed=Math.hypot(s.vx,s.vy),slip=speed>.3?Math.abs(wrap(Math.atan2(s.vy,s.vx)-s.heading)):0;
 run.time+=dt;m.maxSteer=Math.max(m.maxSteer,Math.abs(input.steer));m.maxSpeed=Math.max(m.maxSpeed,speed);
 if(input.brake>0)m.brakeTime+=dt;
 if(slip>.2){if(input.throttle>0)m.throttleDuringSlide+=dt;if(input.brake>0)m.brakeDuringSlide+=dt;}
 if(Math.abs(input.steer)>.08)m.corrections+=dt;
 if(d.id==='bend'&&m.turnEntrySpeed===null&&Math.abs(s.heading)>.12)m.turnEntrySpeed=speed;
 let passed=false,reason='';
 if(d.target.type==='bay'){
   if(run.time>1&&speed<.15&&m.brakeTime>.1){passed=Math.abs(s.x-d.target.x)<=4&&Math.abs(s.y-d.target.y)<3&&Math.abs(s.heading)<.25;reason=passed?'':Math.abs(s.y-d.target.y)>=3||Math.abs(s.heading)>=.25?'alignment':s.x<d.target.x-4?'short':'long';}
   else if(s.x>d.target.x+9)reason='long';
 }else if(d.id==='recover'){
   run.settled=recoveryComplete(s,run.time)?run.settled+dt:0;passed=run.settled>.8;
   if(Math.abs(s.y)>12)reason='lane';
 }else{
   const near=Math.hypot(s.x-d.target.x,s.y-d.target.y)<4;
   passed=near&&(d.id==='steer'?Math.abs(s.heading)<.25:m.turnEntrySpeed!==null&&m.turnEntrySpeed<4.5&&speed<4.5&&Math.abs(wrap(s.heading-Math.atan2(17,20)))<.4);
   if(near&&!passed&&d.id==='bend')reason=m.turnEntrySpeed===null||m.turnEntrySpeed>=4.5?'entry-speed':'gate-control';
 }
 if(!passed&&!reason&&run.time>=d.limit)reason='time';
 if(!passed&&!reason)return null;
 const good=[],next=[];
 if(m.throttleDuringSlide<.1&&d.id==='recover')good.push('You kept the accelerator off during the slide.');
 if(d.target.type==='bay'&&m.brakeTime>.1)good.push(speed<.15?'You used the brake to bring the car to a stop.':'You began braking.');
 if(d.id==='steer'&&m.maxSteer>0.08)good.push('You used steering to change the car’s direction.');
 if(d.id==='bend'&&m.turnEntrySpeed!==null&&m.turnEntrySpeed<4.5)good.push('You reduced speed before turning into the bend.');
 if(passed){
   good.push(d.id==='recover'?'You brought heading and travel back into line.':d.target.type==='bay'?'You stopped inside the marked bay.':'You reached the gate with the car under control.');
   if(d.id==='recover'&&m.maxSteer>.1&&Math.abs(input.steer)<.1)good.push('You brought the steering back toward center.');
 }else{
   next.push(reason==='short'?'You stopped before the bay. On this practice pad, coast a little closer for the next attempt.':reason==='long'?'You passed the stopping bay. Release the throttle and begin braking earlier.':reason==='alignment'?'The car stopped outside the lane or at an angle. Keep the wheel near center for this stop.':reason==='gate-control'?'Keep speed low through the gate and point the car along the bend.':reason==='entry-speed'?'You reached the bend too quickly. Slow on the straight before adding steering.':reason==='lane'?'The slide carried the car out of the lane. Try a smaller correction and unwind as the car straightens.':d.id==='recover'?'The car did not settle back into the lane. Watch the example, then try a measured correction.':'The goal was not reached this time. Watch the example to see the path and input timing.');
 }
 if(d.id==='recover'&&m.throttleDuringSlide>.15)next.push('You kept accelerating while sliding. Try the next attempt with throttle off.');
 if(d.id==='recover'&&m.brakeDuringSlide>.15)next.push('You braked while still sideways. For this exercise, first try the example’s steering correction with both pedals off.');
 run.status=passed?'passed':'retry';
 return run.result={passed,reason,summary:passed?'Goal reached.':'Let’s try that again.',good,next};
}
export function lessonExampleInput(id,t,s){
 const speed=Math.hypot(s.vx,s.vy);
 if(id==='steer'){const desired=clamp((-17-s.y)*.15,-.5,.5);return {steer:clamp(wrap(desired-s.heading)*2-s.yaw*.8,-1,1),throttle:0,brake:0};}
 if(id==='stop'||id==='ice')return {steer:-s.heading,throttle:0,brake:s.x>(id==='ice'?-18.5:-9)?.5:0};
 if(id==='bend'){const angle=s.x<-13?0:Math.atan2(-5-s.y,8-s.x);return {steer:clamp(wrap(angle-s.heading)*1.4-s.yaw*.8,-1,1),throttle:0,brake:speed>3.5?.5:0};}
 if(id==='recover'){const target=-Math.atan2(s.vy,s.vx)*.5;return {steer:clamp(wrap(target-s.heading)*2-s.yaw*.8,-1,1),throttle:0,brake:0};}
 throw new Error('Unknown lesson');
}
