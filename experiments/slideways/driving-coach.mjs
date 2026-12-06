import {grip,clamp} from './physics.mjs?v=technique-20261130';
export function rainGrip(s){const pool=s.x>-22&&s.x<-11&&Math.abs(s.y+2)<1.8;const speed=Math.hypot(s.vx,s.vy);return .68-(pool?.36*clamp((speed-5)/8,0,1):0);}
export const visibilityLessons=['fog','rain','glare','night'];
export const hasRain=run=>run?.kind==='rain'||(run?.kind==='night'&&run.severeRain);
export function oncomingGlare(run,state){
 if(run?.kind!=='night')return 0;
 const distance=run.oncomingX-state.x;
 if(distance<=3)return 0;
 return clamp(1-distance/80,0,1)*(run.highBeams?1:.22);
}
export function drivingMetrics(run,s,{tires='allseason',surface='dry'}={}){
 const speed=Math.hypot(s.vx,s.vy),scale=hasRain(run)?rainGrip(s):1,mu=grip(surface,tires)*scale;
 const front=s.x+2.958,gap=Math.max(0,run.leadX-2.2-front),reactionSeconds=1.5;
 const stopping=speed*reactionSeconds+speed*speed/(2*9.81*mu*.8);
 const wiperFactor=run.wipers==='off'?.55:run.wipers==='slow'?.82:1;
 const nightRange=(run.lights==='off'?15:run.lights==='high'?82:59)*(run.severeRain?.63*wiperFactor:1)*(1-oncomingGlare(run,s)*(run.severeRain?.68:.60));
 const range=run.kind==='night'?nightRange:run.kind==='rain'?(run.weather==='night'?run.lights==='off'?16:run.lights==='high'?34:48:68)*(run.wipers==='off'?.55:run.wipers==='slow'?.82:1):run.kind==='fog'?(run.density==='dense'?35:95)*(run.lights==='high'?.6:run.lights==='off'?.7:1):run.kind==='glare'?30:120;
 return {speed,gap,timeGap:speed>.5?gap/speed:null,stopping,sightRange:range,overdriving:stopping>range,gripScale:scale,reactionSeconds};
}
export function controlFeedback(run){return run.roughInputs>2?'You made repeated steering corrections. Try steadier lane control.':run.emergencyBrake?'You used firm braking as the gap closed. Keep control; ABS braking is approximated here.':'You kept the steering steady.';}
