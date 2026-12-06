import {CARS,createState,clamp} from './physics.mjs?v=foley-20261201';
import {orientedContact} from './traffic.mjs?v=neighborhood-crossings-20261205';

const HZ=20;
export function createUnpredictableDriver(seed){
 const random=((Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0)/4294967296);
 const kind=random<.5?'drift':'brake';
 const drift=kind==='drift';
 const actor={id:'unpredictable',kind:'unpredictable',seed:1,x:drift?-1.7:1.65,y:drift?12:-21,
  heading:drift?-Math.PI/2:Math.PI/2,length:4.4,width:1.85,speed:0,braking:false,done:false};
 return {kind,actor,leadIn:1.5+2*(random*2%1),time:0,frames:[],nextFrame:0,cueAt:null,phoneAt:null,response:null,
  minGap:Infinity,minHeadway:Infinity,contact:false,done:false,started:false,priorThrottle:0,
  start:()=>createState({x:1.65,y:-49,heading:Math.PI/2})};
}

export function sampleUnpredictableReplay(run,time){
 const frames=run.frames;
 if(!frames.length)return null;
 const i=clamp(Math.floor(time*HZ),0,frames.length-1),a=frames[i],b=frames[Math.min(i+1,frames.length-1)];
 const amount=clamp((time-a.time)/(b.time-a.time||1),0,1);
 const lerp=(p,q)=>p+(q-p)*amount;
 const pose=(p,q)=>({...p,x:lerp(p.x,q.x),y:lerp(p.y,q.y),heading:p.heading+Math.atan2(Math.sin(q.heading-p.heading),Math.cos(q.heading-p.heading))*amount});
 return {...a,car:{...pose(a.car,b.car),vx:lerp(a.car.vx,b.car.vx),vy:lerp(a.car.vy,b.car.vy)},actor:pose(a.actor,b.actor)};
}

export function advanceUnpredictableDriver(run,state,input,dt){
 if(run.done){
  const a=run.actor;
  a.y+=(run.kind==='drift'?-5.5:5.4)*dt;
  a.done=Math.abs(a.y-state.y)>130;
  a.braking=false;
  const touching=!a.done&&orientedContact(state,CARS.pickup,a,a);
  const contact=touching&&!run.touching;
  run.touching=touching;
  return contact;
 }
 const speed=Math.hypot(state.vx,state.vy),a=run.actor,drift=run.kind==='drift';
 run.started||=speed>1;
 if(!run.started)return false;
 run.time+=dt;
 const ahead=a.y-state.y;
 if(run.phoneAt===null&&(run.time>=run.leadIn||(drift&&ahead<36)))run.phoneAt=run.time;
 if(run.cueAt===null&&run.phoneAt!==null&&run.time-run.phoneAt>=.7){
  run.cueAt=run.time;
  run.slowAtCue=speed<1.2;
 }
 const since=run.cueAt===null?-1:run.time-run.cueAt;
 const oldX=a.x,oldY=a.y;
 if(drift){
  const deviation=since<0?0:Math.sin(Math.PI*clamp(since/2.5,0,1))**2;
  a.x=-1.7+3.05*deviation;
  a.speed=5.5;
  a.y-=a.speed*dt;
 }else{
  a.speed=since<0?5.4:since<1.13?Math.max(.65,5.4-since*4.2):since<3.9?.65:Math.min(5.4,.65+(since-3.9)*1.2);
  a.y+=a.speed*dt;
  a.braking=since>=0&&since<3.9;
 }
 a.heading=Math.atan2(a.y-oldY,a.x-oldX);
 const hit=orientedContact(state,CARS.pickup,a,a);
 const firstHit=hit&&!run.touching;
 run.touching=hit;
 if(hit)run.contact=true;
 if(since>=0){
  if(run.response===null&&(input.brake>.05||input.throttle<run.priorThrottle-.1)){
   run.response=since;
  }
  if(drift){
   const along=Math.abs(a.y-state.y)-(CARS.pickup.length+a.length)/2;
   const across=Math.abs(a.x-state.x)-(CARS.pickup.width+a.width)/2;
   if(along<2)run.minGap=Math.min(run.minGap,hit?0:Math.hypot(Math.max(0,along),Math.max(0,across)));
  }else if(a.y>=state.y&&Math.abs(a.x-state.x)<2.3){
   const gap=Math.max(0,a.y-state.y-(CARS.pickup.length+a.length)/2);
   run.minGap=Math.min(run.minGap,gap);
   if(speed>1)run.minHeadway=Math.min(run.minHeadway,gap/speed);
  }
 }
 run.priorThrottle=input.throttle;
 if(run.time+dt*.5>=run.nextFrame){
  run.frames.push({time:run.time,car:{...state},actor:{...a},input:{...input}});
  run.nextFrame+=1/HZ;
 }
 if(since>=(drift?11:7)||(drift&&since>2&&a.y<state.y-14))run.done=true;
 return firstHit;
}
