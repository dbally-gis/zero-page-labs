import {driveModeName} from './vehicle-profile.mjs?v=technique-20261130';
import {createState, configuredVehicle, step, surfaceAt, terrainAt, wrap} from './physics.mjs?v=technique-20261130';

export const COMPARISON_RUNS={
  ice:{name:'Ice launch',surface:'ice',duration:12,start:()=>createState({x:-15,y:-15}),
    command:t=>t<4?{steer:.18,throttle:1,brake:0,phase:'Accelerate into a gentle turn'}:t<6?{steer:0,throttle:0,brake:0,phase:'Release throttle and center steering'}:{steer:0,throttle:0,brake:.5,phase:'Apply medium brake'}},
  gravel:{name:'Gravel launch and turn',surface:'dry',duration:14,start:()=>createState({x:140,y:-25}),
    command:t=>t<4?{steer:0,throttle:1,brake:0,phase:'Full-throttle gravel launch'}:t<7?{steer:.25,throttle:.5,brake:0,phase:'Medium throttle and left steering'}:t<9?{steer:0,throttle:0,brake:0,phase:'Coast with straight wheels'}:{steer:0,throttle:0,brake:.5,phase:'Apply medium brake'}},
  descent:{name:'Mountain descent',surface:'dry',duration:18,start:()=>createState({x:355,y:0,vx:1}),
    command:t=>t<10?{steer:0,throttle:0,brake:0,phase:'Coast downhill: compare engine braking'}:{steer:0,throttle:0,brake:.5,phase:'Same medium brake pressure in every panel'}},
};
export function createComparison({kind='tc',run='ice',car='pickup',range='2H',gear='D',tires='allseason',tc=true}={}){
  if(!['tc','ranges'].includes(kind)||!COMPARISON_RUNS[run])throw new Error('Unknown comparison');
  const spec=COMPARISON_RUNS[run],key=kind==='ranges'?'pickup':car;
  const settings=kind==='ranges'?['2H','4A','4H','4L'].map(r=>({label:driveModeName(r),range:r,tc})): [{label:'TC ON',range,tc:true},{label:'TC OFF',range,tc:false}];
  return {kind,run,car:key,tires,gear:kind==='ranges'?'D':gear,spec,steps:0,time:0,done:false,input:spec.command(0),
    panels:settings.map(v=>({...v,state:spec.start(),vehicle:configuredVehicle(key,v.range,kind==='ranges'?'D':gear)}))};
}
export function advanceComparison(c,dt=1/120){
  if(c.done)return;
  // One immutable command per time slice; never ask each outcome for a correction.
  const input=c.spec.command(c.time);c.input=input;
  for(const panel of c.panels)step(panel.state,input,panel.vehicle,surfaceAt(panel.state,c.spec.surface),c.tires,dt,{tractionControl:panel.tc});
  c.steps++;c.time=Math.min(c.steps*dt,c.spec.duration);c.done=c.time>=c.spec.duration;
}
export function comparisonFrame(c){
  const states=[c.spec.start(),...c.panels.map(p=>p.state)];
  const xs=states.map(s=>s.x),ys=states.map(s=>s.y);
  return {x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,
    altitude:Math.max(...states.map(s=>terrainAt(s).height)),span:Math.max(30,Math.max(...xs)-Math.min(...xs)+16,Math.max(...ys)-Math.min(...ys)+16)};
}
export function panelMetrics(panel){
  const s=panel.state,speed=Math.hypot(s.vx,s.vy);
  return {speed:speed*3.6,distance:s.distance,slip:speed>.3?wrap(Math.atan2(s.vy,s.vx)-s.heading)*180/Math.PI:0,
    tc:panel.tc?(s.tcActive?'Limiting power':'Ready'):(s.wheelspin>.1?'Off · wheelspin':'Off'),brakeWork:s.brakeWork/1000};
}

export function comparisonCameraFrame(c,index,view='close'){
  if(view==='overview')return comparisonFrame(c);
  const s=c.panels[index].state;
  return {x:s.x,y:s.y,altitude:terrainAt(s).height,span:14};
}
