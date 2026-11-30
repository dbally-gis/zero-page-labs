import { clamp, wrap, createState } from './physics.mjs?v=technique-20261130';

export const DEMOS = {
  donut: { name:'A powered donut · RWD comparison', tc:false,car:'sedan',surface:'snow',tires:'winter',duration:18,
    start:()=>createState({x:-15,y:-15}) },
  drift: { name:'A sweeping drift · RWD comparison',tc:false,car:'sedan',surface:'snow',tires:'winter',duration:10,
    start:()=>createState({x:-15,y:-15,vx:7}) },
  recovery: { name:'Catch a rear slide',car:'pickup',surface:'snow',tires:'allseason',duration:10,
    start:()=>createState({x:-18,y:-1.8,vx:8.5,vy:1.8,heading:-.22,yaw:-.19}) },
  descent: {name:'Low-gear mountain descent',area:'descent',car:'pickup',range:'4L',surface:'dry',tires:'allseason',duration:35,start:()=>createState({x:355,y:0,vx:1})},
  'tc-on':{name:'Slippery launch: TC on',tc:true,car:'pickup',surface:'ice',tires:'allseason',duration:8,start:()=>createState({x:-15,y:-15})},
  'tc-off':{name:'Slippery launch: TC off',tc:false,car:'pickup',surface:'ice',tires:'allseason',duration:8,start:()=>createState({x:-15,y:-15})},
  stop: { name:'A stop on ice',car:'pickup',surface:'ice',tires:'allseason',duration:15,
    start:()=>createState({x:-15,y:-15,vx:8}) },
};
export const TECHNIQUE_STEPS = {
  donut: [
    {at:0,title:'Build a little speed',tip:'Start with straight wheels, medium throttle and brake off.'},
    {at:1.5,title:'Start the rotation',tip:'Turn left and add throttle. Watch the rear swing outward.'},
    {at:4,title:'Keep the circle going',tip:'Watch the steering adjust gradually as power keeps the rear sliding.'},
    {at:14,title:'End the circle',tip:'Release the throttle, bring the wheels toward center and brake to finish the demonstration.'},
  ],
  drift: [
    {at:0,title:'Enter a gentle arc',tip:'The sedan starts rolling. Turn gently left and add throttle to start the slide.'},
    {at:1.2,title:'Balance the slide',tip:'Ease to medium throttle. Watch the wheels briefly point right as the rear swings outward.'},
    {at:4,title:'Unwind and straighten',tip:'Release the throttle and adjust the wheel until the heading and travel arrows come together.'},
    {at:6,title:'Brake once aligned',tip:'With the slide settled, use medium brake to slow down.'},
  ],
};

export function techniqueStep(id,time){
  return TECHNIQUE_STEPS[id]?.findLastIndex(phase=>time>=phase.at)??-1;
}
const output=(steer,throttle,brake,phase,tip)=>({steer:clamp(steer,-1,1),throttle,brake,phase,tip});
export function demoInput(id,t,s){
  if(id==='descent'){
    if(t<3)return output(0,0,0,'1 · Select low range','Loose gravel, 4L selected. Keep throttle off; engine braking restrains speed.');
    if(t<28&&s.x<420)return output(-s.heading*2-s.yaw,0,Math.hypot(s.vx,s.vy)>3.4?.5:0,'2 · Control the descent','Low gearing restrains speed. Add medium brake if speed rises; TC does not add braking grip.');
    return output(-s.heading*2-s.yaw,0,.5,'3 · Come to a stop','Use medium brake for the final stop. Compare brake work against a high-gear attempt.');
  }
  if(id==='tc-on'||id==='tc-off'){
    if(t<4)return output(.18,1,0,'1 · Same slippery launch','Full throttle and the same steering. Watch TC power limiting versus excessive drive demand with TC off.');
    return output(wrap(Math.atan2(s.vy,s.vx)-s.heading)*2-s.yaw,0,.5,'2 · Ease off and slow','Release throttle and slow. Traction control is not stability control or extra braking grip.');
  }
  const travel=Math.atan2(s.vy,s.vx),speed=Math.hypot(s.vx,s.vy);
  const index=techniqueStep(id,t);
  if(index>=0){
    const {title,tip}=TECHNIQUE_STEPS[id][index];
    const cue=(steer,throttle,brake)=>output(steer,throttle,brake,`${index+1} · ${title}`,tip);
    if(id==='donut'){
      if(index===0)return cue(0,.5,0);
      if(index===1)return cue(.55,1,0);
      if(index===2)return cue(.55+.06*Math.sin((t-4)*1.2),1,0);
      return cue(0,0,.5);
    }
    const slip=speed>.3?wrap(travel-s.heading):0;
    if(index===0)return cue(.15,1,0);
    if(index===1)return cue(.12+(slip+.29)*1.8-s.yaw*.85,.5,0);
    const straighten=slip*2-s.yaw;
    if(index===2)return cue(straighten,0,0);
    return Math.abs(slip)>.13?output(straighten,0,0,'3 · Unwind and straighten',TECHNIQUE_STEPS.drift[2].tip):cue(straighten,0,.5);
  }
  if(id==='recovery'){
    const target=-travel*.5,correction=wrap(target-s.heading)*2-s.yaw*.8;
    if(t<2)return output(correction,0,0,'1 · Catch the rear','The preset starts in a rear slide. Ease off both pedals and make a measured correction.');
    if(t<5)return output(correction,0,0,'2 · Unwind the wheel','Bring steering back toward center as heading and travel line up.');
    return output(correction,0,.5,'3 · Slow once aligned','With the car aligned, apply medium brake and watch speed fall.');
  }
  if(id==='stop'){
    if(t<2)return output(0,.5,0,'1 · Feel the ice','Medium throttle with straight wheels. Grip is limited even with winter tires.');
    if(t<4)return output(0,0,0,'2 · Release the throttle','Coast first. The car keeps moving even with both pedals off.');
    if(t<6)return output(0,0,.5,'3 · Begin braking','Apply medium pressure. Compare speed with distance traveled.');
    return output(0,0,1,'4 · Hold the brake','Full brake in this non-locking model. Stopping still takes room.');
  }
  throw new Error(`Unknown demonstration: ${id}`);
}
