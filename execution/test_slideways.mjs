import {LESSONS,createLesson,observeLesson,lessonExampleInput} from '../experiments/slideways/lessons.mjs';
import {unitSystem,formatSpeed,formatDistance,formatBrakeEnergy} from '../experiments/slideways/units.mjs';
import {createComparison,advanceComparison,comparisonFrame,comparisonCameraFrame,panelMetrics} from '../experiments/slideways/comparison.mjs';
import { DEMOS, demoInput } from '../experiments/slideways/demos.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARS, SURFACES, createState, step, grip, recoveryComplete, roadDistance, ROUTE, wrap, clamp, overviewFrame, pickupForRange, surfaceAt, OFFROAD, terrainAt, heightAt, configuredVehicle } from '../experiments/slideways/physics.mjs';
const dt=1/120;
function run(s,input,car='compact',surface='snow',tires='winter',seconds=5){for(let i=0;i<seconds/dt;i++)step(s,input,CARS[car],surface,tires,dt);return s;}
test('zero input leaves a stopped vehicle stationary',()=>{const s=createState();run(s,{throttle:0,brake:0,steer:1});assert.equal(s.distance,0);assert.equal(s.heading,0);});
test('each of the nine pedal pairs stays finite in the enumerated vehicle/surface/tire configurations',()=>{
  for(const car of Object.keys(CARS))for(const surface of Object.keys(SURFACES))for(const tires of ['winter','allseason'])for(const throttle of [0,.5,1])for(const brake of [0,.5,1]){
    const s=run(createState({vx:8}),{throttle,brake,steer:.6},car,surface,tires,8);
    for(const value of Object.values(s))assert.ok(Number.isFinite(value),`${car}/${surface}/${tires}/${throttle}/${brake}`);
    assert.ok(Math.hypot(s.vx,s.vy)<60);
  }
});
test('pedal settings cause distinct straight-line acceleration',()=>{const speeds=[0,.5,1].map(throttle=>run(createState(),{throttle,brake:0,steer:0},'compact','dry').vx);assert.ok(speeds[0]<speeds[1]&&speeds[1]<speeds[2]);});
test('full brake stops a moving car without reversing it',()=>{const s=run(createState({vx:10}),{throttle:0,brake:1,steer:0},'compact','snow','winter',12);assert.ok(Math.abs(s.vx)<.01);assert.ok(s.x>0);});
function stopDistance(surface,tires){const s=createState({vx:12});for(let i=0;i<120*60 && s.vx>.01;i++)step(s,{throttle:0,brake:1,steer:0},CARS.compact,surface,tires,dt);return s.x;}
test('ice needs more stopping distance than snow or dry pavement',()=>{const distances=['dry','snow','ice'].map(s=>stopDistance(s,'winter'));assert.ok(distances[0]<distances[1]&&distances[1]<distances[2]);});
test('winter tires reduce model stopping distance on ice',()=>{assert.ok(stopDistance('ice','winter')<stopDistance('ice','allseason'));assert.ok(grip('ice','winter')>grip('ice','allseason'));});
test('left and right inputs produce mirrored paths',()=>{const a=run(createState(),{throttle:.5,brake:0,steer:.35},'compact','dry');const b=run(createState(),{throttle:.5,brake:0,steer:-.35},'compact','dry');assert.ok(a.y>0);assert.ok(Math.abs(a.x-b.x)<1e-8);assert.ok(Math.abs(a.y+b.y)<1e-8);});
test('RWD full-throttle turning produces a sustained slide on packed snow',()=>{const s=run(createState(),{throttle:1,brake:0,steer:.55},'sedan','snow','winter',12);assert.ok(s.rearSlip>.3);assert.ok(Math.abs(s.yaw)>.5);assert.ok(Math.hypot(s.x,s.y)<45);});
test('a measured corrective controller can recover the preset rear slide',()=>{
  const s=createState({x:-18,y:-1.8,vx:8.5,vy:1.8,heading:-.22,yaw:-.19});let settled=0;
  for(let i=0;i<120*12;i++){const target=-Math.atan2(s.vy,s.vx)*.5;step(s,{throttle:0,brake:0,steer:Math.max(-1,Math.min(1,(target-s.heading)*2-s.yaw*.8))},CARS.compact,'snow','winter',dt);settled=recoveryComplete(s,i*dt)?settled+dt:0;if(settled>.8)break;}
  assert.ok(settled>.8);
});
test('doing nothing does not complete the preset recovery',()=>{const s=createState({x:-18,y:-1.8,vx:8.5,vy:1.8,heading:-.22,yaw:-.19});let completed=false;for(let i=0;i<120*12;i++){step(s,{throttle:0,brake:0,steer:0},CARS.compact,'snow','winter',dt);completed ||= recoveryComplete(s,i*dt);}assert.equal(completed,false);});
test('route center points are on the road',()=>{for(const [x,y] of ROUTE)assert.ok(roadDistance({x,y})<1e-8);assert.ok(roadDistance({x:80,y:-60})>6);});
test('the simulation is repeatable from identical initial conditions',()=>{const input={throttle:.5,brake:.5,steer:.3};assert.deepEqual(run(createState({vx:7}),input),run(createState({vx:7}),input));});

test('braking plus throttle cannot propel a stopped car backward',()=>{
  for(const car of Object.keys(CARS))for(const surface of Object.keys(SURFACES))for(const tires of ['winter','allseason'])for(const throttle of [0,.5,1])for(const brake of [.5,1]){
    const s=run(createState(),{throttle,brake,steer:0},car,surface,tires,10);
    assert.ok(s.x>=0,`${car}/${surface}/${tires}/${throttle}/${brake}: x=${s.x}`);
    assert.ok(s.vx>=0);
  }
});
test('braking a moving lateral slide does not instantly erase lateral velocity',()=>{const s=createState({vx:5,vy:3});step(s,{throttle:.5,brake:1,steer:0},CARS.compact,'ice','winter',dt);assert.ok(s.vy>2.9);});

test('braking a purely sideways skid preserves momentum on ice',()=>{const s=createState({vx:0,vy:8});step(s,{throttle:0,brake:.5,steer:0},CARS.compact,'ice','winter',dt);assert.ok(s.vy>7.9);});

test('the winter route can be completed with discrete pedal pressures',()=>{
 const s=createState({x:ROUTE[0][0],y:ROUTE[0][1]});let gate=1,done=false;
 for(let i=0;i<120*90;i++){
  const dest=ROUTE[Math.min(gate,5)],d=Math.hypot(s.x-dest[0],s.y-dest[1]);if(gate<6&&d<5)gate++;
  const target=ROUTE[Math.min(gate,5)],dist=Math.hypot(s.x-target[0],s.y-target[1]),a=Math.atan2(target[1]-s.y,target[0]-s.x),v=Math.hypot(s.vx,s.vy);
  const steer=clamp(wrap(a-s.heading)*1.3-s.yaw*.5,-1,1),desired=gate>=6?0:gate===5?Math.min(4,dist*.35):4;
  step(s,{throttle:v<desired-.3?.5:0,brake:v>desired+.3?.5:0,steer},CARS.compact,'snow','winter',dt);
  if(gate===6&&dist<4&&v<.3){done=true;break;}
 }
 assert.ok(done);
});

test('overview retains origin and player beyond the original lot',()=>{for(const [x,y] of [[150,0],[-1200,400],[10000,-5000]]){const f=overviewFrame({x,y});assert.ok(x>f.x&&x<f.x+f.width);assert.ok(-y>f.y&&-y<f.y+f.height);assert.ok(0>f.x&&0<f.x+f.width);assert.ok(0>f.y&&0<f.y+f.height);}});

function demonstrate(id){const d=DEMOS[id],s=d.start(),trace=[];let turn=0;
 for(let i=0;i<d.duration*120;i++){const before=s.heading,command=demoInput(id,i/120,s);step(s,command,configuredVehicle(d.car,d.range,d.gear),surfaceAt(s,d.surface),d.tires,dt,{tractionControl:d.tc!==false});turn+=wrap(s.heading-before);trace.push({t:i/120,command,state:{...s}});}
 return {state:s,trace,turn};
}
test('seven demonstrations use bounded live driving controls',()=>{assert.deepEqual(Object.keys(DEMOS),['donut','drift','recovery','descent','tc-on','tc-off','stop']);for(const id of Object.keys(DEMOS)){const result=demonstrate(id);for(const {command,state} of result.trace){assert.ok(command.steer>=-1&&command.steer<=1);assert.ok([0,.5,1].includes(command.brake));assert.ok([0,.5,1].includes(command.throttle));for(const value of Object.values(state))assert.ok(Number.isFinite(value));}assert.ok(new Set(result.trace.map(v=>v.command.phase)).size>=(id.startsWith('tc-')?2:3));}});
test('donut example sustains sliding through multiple circles then stops',()=>{const r=demonstrate('donut');assert.ok(r.turn>Math.PI*4);assert.ok(r.trace.filter(v=>v.state.rearSlip>.3).length>120*8);assert.ok(Math.hypot(r.state.vx,r.state.vy)<.1);});
test('drift example countersteers through an arc rather than a full circle',()=>{const r=demonstrate('drift');assert.ok(r.turn>.6&&r.turn<Math.PI);const balancedSlide = r.trace.filter(({command,state}) => {
    const slip = wrap(Math.atan2(state.vy,state.vx)-state.heading);
    return command.phase.startsWith('2 ·') && command.steer<-.1 && slip<-.3;
  });
  assert.ok(balancedSlide.length>240);});
test('recovery demonstration aligns the car before the braking phase',()=>{const r=demonstrate('recovery');const s=r.trace[120*5-1].state;assert.ok(Math.abs(s.heading)<.05);assert.ok(Math.abs(s.vy)<.1);assert.ok(Math.abs(s.yaw)<.05);assert.ok(Math.hypot(r.state.vx,r.state.vy)<.1);});
test('ice stopping example shows coast, medium brake, and full brake',()=>{const r=demonstrate('stop');assert.ok(r.trace.some(v=>v.command.throttle===0&&v.command.brake===0));assert.ok(r.trace.some(v=>v.command.brake===.5));assert.ok(r.trace.some(v=>v.command.brake===1));assert.ok(r.state.distance>30);assert.ok(Math.hypot(r.state.vx,r.state.vy)<.1);});
test('demonstration replay reproduces the same final states',()=>{for(const id of Object.keys(DEMOS))assert.deepEqual(demonstrate(id).state,demonstrate(id).state);});

test('the drift braking phase preserves alignment instead of starting another spin',()=>{const r=demonstrate('drift');for(const v of r.trace.filter(v=>v.t>=6&&Math.hypot(v.state.vx,v.state.vy)>1)){assert.ok(Math.abs(wrap(Math.atan2(v.state.vy,v.state.vx)-v.state.heading))<.1);}assert.ok(Math.abs(r.state.yaw)<.1);assert.ok(Math.hypot(r.state.vx,r.state.vy)<.1);});

test('pickup range selection changes driven axles without mutating the base car',()=>{assert.equal(pickupForRange('2H').front,0);assert.equal(pickupForRange('4H').front,.5);assert.equal(pickupForRange('4L').front,.5);assert.ok(pickupForRange('4L').power>pickupForRange('4H').power);assert.equal(CARS.pickup.front,0);assert.throws(()=>pickupForRange('bad'));});
function truckRun(range,throttle,seconds){const s=createState();for(let i=0;i<seconds*120;i++)step(s,{throttle,brake:0,steer:0},pickupForRange(range),'gravel','winter',dt);return s;}
test('4H improves traction-limited full-throttle gravel launch over 2H',()=>{assert.ok(truckRun('4H',1,1).vx>truckRun('2H',1,1).vx);});
test('4L has more launch force and a lower powered speed than 4H',()=>{assert.ok(truckRun('4L',1,1).vx>truckRun('4H',1,1).vx);assert.ok(truckRun('4L',.5,15).vx<truckRun('4H',.5,15).vx*.5);});
test('4H does not grant extra braking grip over 2H',()=>{const a=createState({vx:10}),b=createState({vx:10});for(let i=0;i<120*10;i++){step(a,{throttle:0,brake:1,steer:0},pickupForRange('2H'),'gravel','winter',dt);step(b,{throttle:0,brake:1,steer:0},pickupForRange('4H'),'gravel','winter',dt);}assert.ok(Math.abs(a.distance-b.distance)<1e-8);});
test('gravel contact matches the rendered course footprint',()=>{assert.equal(surfaceAt({x:OFFROAD.x,y:0},'dry'),'gravel');assert.equal(surfaceAt({x:120,y:60},'ice'),'gravel');assert.equal(surfaceAt({x:119,y:0},'ice'),'ice');assert.equal(surfaceAt({x:180,y:61},'dry'),'dry');});

test('mountain has continuous height with uphill and downhill gravity',()=>{assert.equal(heightAt(240,0),0);assert.ok(Math.abs(heightAt(320,0)-14.4)<1e-8);assert.ok(Math.abs(heightAt(350,0)-14.4)<1e-8);assert.equal(heightAt(430,0),0);const up=createState({x:270}),down=createState({x:380});step(up,{throttle:0,brake:0,steer:0},CARS.compact,'gravel','winter',dt);step(down,{throttle:0,brake:0,steer:0},CARS.compact,'gravel','winter',dt);assert.ok(up.vx<0);assert.ok(down.vx>0);});
test('low gear reduces unbraked downhill speed relative to Drive',()=>{const a=createState({x:355,vx:1}),b=createState({x:355,vx:1});for(let i=0;i<120*6;i++){step(a,{throttle:0,brake:0,steer:0},configuredVehicle('pickup','2H','D'),'gravel','winter',dt);step(b,{throttle:0,brake:0,steer:0},configuredVehicle('pickup','2H','low'),'gravel','winter',dt);}assert.ok(b.vx<a.vx*.7);});
test('TC limits excessive power in the four car types and three pickup ranges',()=>{const configs=[...['compact','sedan','crossover'].map(k=>configuredVehicle(k)),...['2H','4H','4L'].map(r=>configuredVehicle('pickup',r))];for(const c of configs){const on=createState(),off=createState();step(on,{throttle:1,brake:0,steer:.2},c,'ice','winter',dt,{tractionControl:true});step(off,{throttle:1,brake:0,steer:.2},c,'ice','winter',dt,{tractionControl:false});assert.equal(on.tcActive,1);assert.equal(on.wheelspin,0);assert.ok(off.wheelspin>0);}});
test('TC does not change coasting or braking without throttle',()=>{for(const brake of [0,.5,1]){const a=createState({vx:8}),b=createState({vx:8});for(let i=0;i<120;i++){step(a,{throttle:0,brake,steer:.2},CARS.sedan,'ice','winter',dt,{tractionControl:true});step(b,{throttle:0,brake,steer:.2},CARS.sedan,'ice','winter',dt,{tractionControl:false});}assert.deepEqual(a,b);}});
test('mountain descent example uses engine braking and ends stopped',()=>{const r=demonstrate('descent');assert.ok(r.trace.some(v=>v.command.brake===0&&v.t>5));assert.ok(r.trace.some(v=>v.command.brake===.5));assert.ok(Math.hypot(r.state.vx,r.state.vy)<.1);assert.ok(r.state.brakeWork>0);});

test('full brake holds the pickup at rest on the climb with either throttle setting',()=>{for(const range of ['2H','4H','4L'])for(const throttle of [0,.5,1]){const s=createState({x:270});for(let i=0;i<120;i++)step(s,{throttle,brake:1,steer:0},configuredVehicle('pickup',range),'gravel','winter',dt,{tractionControl:true});assert.ok(Math.abs(s.x-270)<.01,`${range}/${throttle}`);}});

test('low engine braking shares tire grip with full service braking',()=>{const a=createState({x:355,vx:10}),b=createState({x:355,vx:10});for(let i=0;i<120*10;i++){step(a,{throttle:0,brake:1,steer:0},configuredVehicle('pickup','4H','D'),'gravel','winter',dt);step(b,{throttle:0,brake:1,steer:0},configuredVehicle('pickup','4H','low'),'gravel','winter',dt);}assert.ok(Math.abs(a.distance-b.distance)<.3);});

test('TC on/off remains finite across fleet, gear, tire, surface and pedal settings',()=>{for(const key of Object.keys(CARS))for(const range of key==='pickup'?['2H','4H','4L']:['2H'])for(const gear of ['D','low'])for(const surface of Object.keys(SURFACES))for(const tires of ['winter','allseason'])for(const throttle of [0,.5,1])for(const brake of [0,.5,1])for(const tc of [false,true]){const s=createState({vx:3});for(let i=0;i<30;i++)step(s,{throttle,brake,steer:.4},configuredVehicle(key,range,gear),surface,tires,dt,{tractionControl:tc});for(const value of Object.values(s))assert.ok(Number.isFinite(value));}});

test('comparison starts clone the same physical state across panels',()=>{for(const kind of ['tc','ranges'])for(const run of ['ice','gravel','descent']){const c=createComparison({kind,run});assert.equal(c.panels.length,kind==='tc'?2:4);for(const p of c.panels){assert.deepEqual(p.state,c.spec.start());assert.notEqual(p.state,c.panels.find(v=>v!==p).state);}}});
test('range comparison holds pickup transmission gear constant',()=>{const c=createComparison({kind:'ranges',gear:'low'});assert.equal(c.car,'pickup');assert.equal(c.gear,'D');assert.deepEqual(c.panels.map(p=>p.range),['2H','4A','4H','4L']);});
test('every panel receives one shared time-indexed input at the same dt',()=>{const c=createComparison({kind:'ranges',run:'gravel'});for(let i=0;i<120;i++){const expected=c.panels.map(p=>{const s={...p.state};step(s,c.spec.command(c.time),p.vehicle,surfaceAt(s,c.spec.surface),c.tires,dt,{tractionControl:p.tc});return s;});advanceComparison(c);c.panels.forEach((p,j)=>assert.deepEqual(p.state,expected[j]));}assert.equal(c.time,1);});
function compareRun(options){const c=createComparison(options);while(!c.done)advanceComparison(c);return c;}
test('comparison replay produces the same final outcomes',()=>{for(const kind of ['tc','ranges'])for(const run of ['ice','gravel','descent']){const a=compareRun({kind,run}),b=compareRun({kind,run});assert.deepEqual(a.panels.map(p=>p.state),b.panels.map(p=>p.state));assert.equal(a.time,a.spec.duration);}});
test('TC descent comparison is identical when throttle stays off',()=>{const c=compareRun({kind:'tc',run:'descent'});assert.deepEqual(c.panels[0].state,c.panels[1].state);});
test('comparison results stop advancing at the shared end time',()=>{const c=compareRun({kind:'ranges',run:'ice'}),before=JSON.stringify(c.panels);advanceComparison(c);assert.equal(JSON.stringify(c.panels),before);assert.equal(c.time,c.spec.duration);});
test('shared comparison framing includes starting and final vehicle locations',()=>{const c=compareRun({kind:'ranges',run:'gravel'}),v=comparisonFrame(c);for(const s of [c.spec.start(),...c.panels.map(p=>p.state)]){assert.ok(Math.abs(s.x-v.x)<v.span/2);assert.ok(Math.abs(s.y-v.y)<v.span/2);}for(const p of c.panels)for(const value of Object.values(panelMetrics(p)))if(typeof value==='number')assert.ok(Number.isFinite(value));});

test('close comparison cameras share a fixed scale and follow each car',()=>{const c=compareRun({kind:'ranges',run:'gravel'});const views=c.panels.map((p,i)=>comparisonCameraFrame(c,i));assert.ok(views.every(v=>v.span===14));views.forEach((v,i)=>{assert.equal(v.x,c.panels[i].state.x);assert.equal(v.y,c.panels[i].state.y);});assert.deepEqual(comparisonCameraFrame(c,0,'overview'),comparisonCameraFrame(c,2,'overview'));});

test('unit display defaults to imperial for missing or invalid preferences',()=>{assert.equal(unitSystem(null),'imperial');assert.equal(unitSystem('bad'),'imperial');assert.equal(unitSystem('metric'),'metric');});
test('speed display converts SI speed to mph or km/h',()=>{assert.equal(formatSpeed(10,'imperial'),'22 mph');assert.equal(formatSpeed(10,'metric'),'36 km/h');assert.equal(formatSpeed(0,'imperial'),'0 mph');});
test('distance display converts meters to feet',()=>{assert.equal(formatDistance(10,'imperial'),'32.8 ft');assert.equal(formatDistance(10,'metric'),'10.0 m');});
test('brake energy uses imperial or metric energy units',()=>{assert.equal(formatBrakeEnergy(1000,'metric'),'1 kJ');assert.equal(formatBrakeEnergy(1000,'imperial'),'737.6 ft·lb');assert.equal(formatBrakeEnergy(0,'imperial'),'0 ft·lb');});

function runLesson(id,controller=lessonExampleInput){const r=createLesson(id),s=r.definition.start();while(r.status==='running'){const u=controller(id,r.time,s);step(s,u,configuredVehicle(r.vehicle.car,r.vehicle.range,r.vehicle.gear),r.definition.surface,r.vehicle.tires,dt,{tractionControl:r.vehicle.tc});observeLesson(r,s,u,dt);}return {run:r,state:s};}
test('five ordered lessons progress from steering to recovery',()=>{assert.deepEqual(LESSONS.map(l=>l.id),['steer','stop','bend','ice','recover']);});
test('each physics-driven lesson example reaches its observable goal',()=>{for(const d of LESSONS){const {run}=runLesson(d.id);assert.equal(run.status,'passed',d.id);assert.ok(run.result.good.length>0);assert.equal(run.result.reason,'');}});
test('doing nothing cannot complete the steering or recovery lessons',()=>{for(const id of ['steer','recover']){const {run}=runLesson(id,()=>({steer:0,throttle:0,brake:0}));assert.equal(run.status,'retry');assert.ok(run.result.next.length>0);}});
test('immediate braking gets specific stopped-short feedback',()=>{const {run}=runLesson('stop',()=>({steer:0,throttle:0,brake:1}));assert.equal(run.status,'retry');assert.equal(run.result.reason,'short');assert.ok(run.result.next.some(v=>v.includes('before the bay')));});
test('overshoot feedback does not claim a moving car has stopped',()=>{const {run,state}=runLesson('stop',()=>({steer:0,throttle:1,brake:0}));assert.equal(run.result.reason,'long');assert.ok(Math.hypot(state.vx,state.vy)>.15);assert.ok(!run.result.good.some(v=>v.includes('stop')));});
test('recovery feedback identifies continuing throttle during the slide',()=>{const {run}=runLesson('recover',()=>({steer:0,throttle:1,brake:0}));assert.ok(run.result.next.some(v=>v.includes('accelerating while sliding')));assert.ok(!run.result.good.some(v=>v.includes('accelerator off')));});
test('lesson observations stop mutating after a result',()=>{const {run,state}=runLesson('stop'),snapshot=JSON.stringify(run);observeLesson(run,state,{steer:1,brake:1,throttle:1});assert.equal(JSON.stringify(run),snapshot);});
test('lesson retry state is reproducible',()=>{for(const d of LESSONS){const a=runLesson(d.id),b=runLesson(d.id);assert.deepEqual(a,b);assert.notEqual(d.start(),d.start());}});

test('bend gate rejects a fast or misaligned arrival after a slow turn entry',()=>{for(const values of [{vx:25,heading:.7},{vx:3,heading:1.4}]){const r=createLesson('bend');r.metrics.turnEntrySpeed=3;const result=observeLesson(r,createState({x:8,y:-5,...values}),{steer:0,brake:0,throttle:0});assert.equal(result.passed,false);assert.equal(result.reason,'gate-control');}});
test('stopped short but sideways receives alignment feedback without a safety claim',()=>{const r=createLesson('stop');r.time=2;r.metrics.brakeTime=1;const result=observeLesson(r,createState({x:-20,y:-30,heading:1}),{steer:0,brake:1,throttle:0});assert.equal(result.reason,'alignment');assert.ok(!JSON.stringify(result).includes('safely'));});
