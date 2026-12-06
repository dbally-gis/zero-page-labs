import {configuredVehicle,step} from '../experiments/slideways/physics.mjs';
import {stepSubdivision} from '../experiments/slideways/subdivision-layout.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceUnpredictableDriver,createUnpredictableDriver,sampleUnpredictableReplay} from '../experiments/slideways/unpredictable-driver.mjs';
import {scenarioPresentation,QUICK_START} from '../experiments/slideways/scenario-library.mjs';

const dt=1/120;
const seeds=Array.from({length:50},(_,i)=>(Math.imul(i+1,2654435761)>>>0));
function exercise(kind){return seeds.map(createUnpredictableDriver).find(r=>r.kind===kind);}

test('the lesson appears in quick start and includes both seeded maneuvers',()=>{
 assert.ok(QUICK_START.includes('lesson:unpredictable'));
 assert.equal(scenarioPresentation('lesson:unpredictable').title,'Unpredictable Driver');
 assert.ok(exercise('drift'));
 assert.ok(exercise('brake'));
});

test('the other car crosses the centerline and then returns',()=>{
 const run=exercise('drift'),state=run.start();
 state.vy=2;
 let furthest=-Infinity;
 for(let i=0;i<1900&&!run.done;i++){
  advanceUnpredictableDriver(run,state,{steer:0,throttle:.5,brake:0},dt);
  furthest=Math.max(furthest,run.actor.x);
 }
 assert.ok(furthest>1);
 assert.ok(run.actor.x<0);
 assert.ok(run.done);
 assert.ok(run.phoneAt<run.cueAt);
});

test('late braking records lift timing, headway, and the player’s replay',()=>{
 const run=exercise('brake'),state=run.start();
 const input={steer:0,throttle:.5,brake:0};
 state.vy=5.4;
 let slowed=false;
 for(let i=0;i<1900&&!run.done;i++){
  if(run.cueAt!==null&&run.time-run.cueAt>=.4){
   input.throttle=0;
   input.brake=.5;
   slowed=true;
  }
  if(slowed)state.vy=Math.max(0,state.vy-3*dt);
  state.y+=state.vy*dt;
  advanceUnpredictableDriver(run,state,input,dt);
 }
 assert.ok(run.done);
 assert.ok(run.response>=.4&&run.response<.43);
 assert.ok(Number.isFinite(run.minGap)&&run.minGap>0);
 assert.ok(Number.isFinite(run.minHeadway));
 assert.ok(run.frames.some(frame=>frame.actor.braking));
 const replay=sampleUnpredictableReplay(run,run.cueAt+.8);
 assert.equal(replay.input.brake,.5);
 assert.equal(replay.actor.braking,true);
 assert.notEqual(replay.car.y,run.frames[0].car.y);
});

test('contact reports once while adjacent and leaves the exercise in play',()=>{
 const run=exercise('brake'),state=run.start();
 state.vy=4;
 state.y=run.actor.y;
 const input={steer:0,throttle:.5,brake:0};
 assert.equal(advanceUnpredictableDriver(run,state,input,dt),true);
 assert.equal(advanceUnpredictableDriver(run,state,input,dt),false);
 assert.equal(run.contact,true);
 assert.equal(run.done,false);
});


test('braking early prevents contact on representative full-physics approaches',()=>{
 const pickup=configuredVehicle('pickup');
 for(const seed of [2654435761,(Math.imul(3,2654435761)>>>0)]){
  const outcomes=[];
  for(const respond of [false,true]){
   const run=createUnpredictableDriver(seed),state=run.start();
   for(let i=0;i<2400&&!run.done;i++){
    const brake=respond&&run.cueAt!==null&&run.time>run.cueAt+.6;
    const input={steer:0,throttle:brake?0:.5,brake:brake?.5:0};
    stepSubdivision(step,state,input,pickup,'dry','allseason',dt,{flatTerrain:true});
    advanceUnpredictableDriver(run,state,input,dt);
   }
   assert.ok(run.done);
   outcomes.push(run.contact);
  }
  assert.deepEqual(outcomes,[true,false],createUnpredictableDriver(seed).kind);
 }
});
