import {readFileSync} from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';
import {createHazardDrive,advanceHazardTraffic,waterForces,observeHazardDrive,hazardCommand,waterContact,STOP_LINE,roadHazardPlan,createFreeHazards,advanceFreeHazards} from '../experiments/slideways/hazard-driving.mjs';
import {step,CARS,configuredVehicle} from '../experiments/slideways/physics.mjs';
const dt=1/120;
function run(opts,control){const h=createHazardDrive(opts),s=h.start();while(!h.result&&h.time<36){advanceHazardTraffic(h,dt);const u=control(s,h);step(s,hazardCommand(h,u,s),configuredVehicle(h.vehicle==='pickup'?'pickup':'compact'),'dry','allseason',dt,{tractionControl:true});waterForces(h,s,dt);observeHazardDrive(h,s,u,dt);}return {h,s};}
test('fog stop uses actual driving state',()=>{const {h}=run({kind:'fog'},s=>({throttle:0,steer:0,brake:s.x>-10?.5:0}));assert.equal(h.result.passed,true);});
test('fog continuing reaches queue and fails',()=>{const {h}=run({kind:'fog'},()=>({throttle:.5,steer:0,brake:0}));assert.equal(h.result.passed,false);assert.match(h.result.title,/close/);});
test('fog high-beam stop identifies light error',()=>{const {h}=run({kind:'fog',lights:'high'},s=>({throttle:0,steer:0,brake:s.x>-10?.5:0}));assert.equal(h.result.passed,false);assert.match(h.result.text,/low beams/);});
test('flood dry-road stop can pass at each illustrative depth',()=>{for(const depth of [1,6,12,36]){const {h}=run({kind:'flood',depth},s=>({throttle:0,steer:0,brake:s.x>-15?.5:0}));assert.equal(h.result.passed,true);assert.equal(h.entered,false);}});
test('flood entry never passes at each depth/current combination',()=>{for(const depth of [1,6,12,36])for(const current of ['still','moving']){const {h}=run({kind:'flood',depth,current},()=>({throttle:.5,brake:0,steer:0}));assert.equal(h.result.passed,false);assert.equal(h.entered,true);}});
test('moving water gives an illustrative sideways response',()=>{const h=createHazardDrive({kind:'flood',depth:36,current:'moving'}),s={...h.start(),x:5,vx:5};waterForces(h,s,1);assert.ok(s.vy>0);assert.ok(s.vx<5);assert.equal(hazardCommand(h,{throttle:1,brake:0,steer:0},s).throttle,0);});
test('response is unchanged on dry approach',()=>{const h=createHazardDrive({kind:'flood',depth:36,current:'moving'}),s=h.start(),before={...s};waterForces(h,s,1);assert.deepEqual(s,before);});
test('finished hazard does not advance time or feedback',()=>{const {h,s}=run({kind:'fog'},x=>({throttle:0,steer:0,brake:x.x>-10?.5:0}));const before=JSON.stringify(h);advanceHazardTraffic(h,dt);observeHazardDrive(h,s,{brake:1},dt);assert.equal(JSON.stringify(h),before);});

test('pickup nose enters water before its center reaches the edge',()=>{const h=createHazardDrive({kind:'flood',vehicle:'pickup'});const s={...h.start(),x:-2.5,vx:0};assert.equal(waterContact(s,h),true);h.brakeTime=1;observeHazardDrive(h,s,{brake:1},1);assert.equal(h.entered,true);assert.equal(h.result,null);});
test('fog cannot award behind-queue feedback beyond the lead car',()=>{const h=createHazardDrive({kind:'fog'}),s={...h.start(),x:25,y:-4.5,vx:0};h.brakeTime=1;observeHazardDrive(h,s,{brake:1},1);assert.equal(h.result,null);});
test('red signal violation uses the painted stop line',()=>{const h=createHazardDrive({kind:'fog'}),s={...h.start(),x:STOP_LINE-1,y:-4.5,vx:2};observeHazardDrive(h,s,{brake:0},1/120);assert.match(h.result.title,/red signal/);});
test('tree debris and wildlife support a controlled stop with reaction feedback',()=>{for(const kind of ['tree','debris','wildlife']){const {h}=run({kind},(s,h)=>({throttle:0,steer:0,brake:h.revealed?.5:0}));assert.equal(h.result.passed,true,kind);assert.ok(h.reaction>=0);assert.match(h.result.text,/pedal response/);}});
test('swerving cannot pass reflex practice',()=>{const h=createHazardDrive({kind:'wildlife'}),s={...h.start(),y:2};observeHazardDrive(h,s,{brake:0},dt);assert.equal(h.result.passed,false);});

test('braking before reveal is anticipation, not zero-time reflex',()=>{const h=createHazardDrive({kind:'tree'}),s={...h.start(),x:-29};observeHazardDrive(h,s,{throttle:0,brake:.5},dt);h.time=2;s.x=-28;observeHazardDrive(h,s,{throttle:0,brake:.5},dt);h.time=2.5;observeHazardDrive(h,s,{throttle:0,brake:.5},dt);assert.equal(h.reaction,null);assert.equal(h.anticipatory,true);});
test('throttle applied after reveal then released records the release',()=>{const h=createHazardDrive({kind:'wildlife'}),s={...h.start(),x:h.wildlife.triggerX};h.time=2;observeHazardDrive(h,s,{throttle:0,brake:0},dt);h.time=2.3;observeHazardDrive(h,s,{throttle:.5,brake:0},dt);h.time=2.8;observeHazardDrive(h,s,{throttle:0,brake:0},dt);assert.ok(Math.abs(h.reaction-.8)<1e-8);});

test('driving stylesheet remains CSS rather than an overwritten script',()=>{const css=readFileSync(new URL('../experiments/slideways/slideways.css',import.meta.url),'utf8');assert.ok(css.startsWith('@import url('));assert.ok(!css.includes("import {createHazardDrive"));assert.ok(css.includes('.navigation-card.overview'));});

test('road hazards vary by seed and repeat reliably on retry',()=>{
  const seeds=Array.from({length:32},(_,i)=>i);
  assert.deepEqual(new Set(seeds.map(seed=>roadHazardPlan(seed).type)),new Set(['construction','pothole','cargo']));
  for(const seed of seeds)assert.deepEqual(createHazardDrive({kind:'road',seed}).road,roadHazardPlan(seed));
});

test('road hazard stopping rewards clearance and reports distinct contact',()=>{
  const {h}=run({kind:'road'},s=>({throttle:0,steer:0,brake:s.x>-9?.5:0}));
  assert.equal(h.result.passed,true);
  for(const type of ['construction','pothole','cargo']){
    const seed=Array.from({length:32},(_,i)=>i).find(i=>roadHazardPlan(i).type===type);
    const {h}=run({kind:'road',seed},()=>({throttle:.3,steer:0,brake:0}));
    assert.equal(h.result.passed,false);
    assert.equal(h.result.effect,type==='pothole'?'pothole':'impact');
  }
});

test('Free Drive places varied objects ahead of the current heading',()=>{
  const kinds=new Set();
  for(const roll of [.1,.45,.8]){
    const encounters=createFreeHazards(()=>roll),state={x:10,y:20,heading:Math.PI/2,distance:81,vx:0,vy:10};
    assert.equal(advanceFreeHazards(encounters,state,CARS.pickup),null);
    assert.ok(encounters.object.y-state.y>65);
    assert.ok(Math.abs(encounters.object.x-state.x)<=1);
    kinds.add(encounters.object.type);
  }
  assert.equal(kinds.size,3);
});

test('Free Drive counts an object once and keeps spawning later encounters',()=>{
  const encounters=createFreeHazards(()=>.3),state={x:0,y:0,heading:0,distance:60,vx:5,vy:0};
  advanceFreeHazards(encounters,state,CARS.pickup);
  const first=encounters.object;
  Object.assign(state,{x:first.x,y:first.y});
  assert.equal(advanceFreeHazards(encounters,state,CARS.pickup),first);
  assert.equal(advanceFreeHazards(encounters,state,CARS.pickup),null);
  state.distance=encounters.nextDistance;
  advanceFreeHazards(encounters,state,CARS.pickup);
  assert.notEqual(encounters.object,first);
});

test('windshield marks are distance paced, vary by type, and never appear while stopped',async()=>{
  const {createWindshieldSplats}=await import('../experiments/slideways/windshield-splats.mjs');
  for(const [roll,kind] of [[.1,'bird'],[.8,'bug']]){
    const splats=createWindshieldSplats(()=>roll);
    assert.equal(splats.advance(0,10),null);
    assert.equal(splats.advance(112,0),null);
    assert.equal(splats.advance(112,10).kind,kind);
    assert.equal(splats.advance(113,10),null);
  }
});
