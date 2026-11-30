import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceBrakeRun,advanceSignalStop,brakeRun,learnRoadOutcome,stopMetrics} from '../experiments/slideways/braking-lab.mjs';

const base={mph:55,surface:'dry',tread:'good',abs:true,escape:false};
function stop(options={},brakeAt=0,steer=0){
  const run=brakeRun({...base,...options});
  advanceBrakeRun(run,(brakeAt-run.x)/run.speed,false);
  for(let i=0;i<10000&&!run.stopped;i++)advanceBrakeRun(run,.01,true,steer);
  assert.ok(run.stopped);
  return run;
}

test('one brake point exposes surface, tread and speed differences',()=>{
  const lengths=['dry','wet','snow','ice'].map(surface=>stopMetrics(stop({surface})).after);
  assert.deepEqual(lengths,[...lengths].sort((a,b)=>a-b));
  assert.ok(stopMetrics(stop({surface:'wet',tread:'worn'})).after>lengths[1]);
  assert.ok(stopMetrics(stop({mph:35})).after<lengths[0]);
});

test('late braking adds approach distance without changing braking distance',()=>{
  const onTime=stopMetrics(stop());
  const late=stopMetrics(stop({},9));
  assert.equal(late.before,9);
  assert.ok(Math.abs(late.after-onTime.after)<1e-8);
  assert.ok(Math.abs(late.total-late.before-late.after)<1e-8);
});

function wetEscape(abs){
  const run=brakeRun({...base,surface:'wet',mph:35,escape:true,abs});
  for(let i=0;i<500&&run.x<0;i++)advanceBrakeRun(run,.01,0);
  for(let i=0;i<500&&!run.stopped;i++)advanceBrakeRun(run,.01,1,i<145?-1:0);
  return run;
}

test('matched wet escape clears with ABS and hits the foam with locked wheels',()=>{
  const controlled=wetEscape(true);
  const locked=wetEscape(false);
  assert.equal(controlled.cleared,true);
  assert.equal(locked.contact,true);
  assert.equal(locked.y,0);
  assert.ok(Math.abs(locked.lockAt.x)<.16);
  assert.ok(controlled.x>20);
  assert.equal(controlled.offRoad,false);
  assert.ok(controlled.path.some(point=>point.y>2.55));
});

test('the ideal ghost brakes at the signal independently of a late player brake',()=>{
  const ghost=brakeRun(base);
  for(let i=0;i<1000&&!ghost.stopped;i++)advanceSignalStop(ghost,.017);
  assert.ok(ghost.stopped);
  assert.ok(Math.abs(ghost.brakeAt)<1e-8);
  assert.ok(Math.abs(stop({},9).x-ghost.x-9)<1e-8);
});

test('releasing brake coasts and applying throttle increases speed',()=>{
  const run=brakeRun(base);
  advanceBrakeRun(run,.3,true);
  const speed=run.speed;
  advanceBrakeRun(run,.2,false);
  assert.equal(run.speed,speed);
  advanceBrakeRun(run,.2,false,0,1);
  assert.ok(run.speed>speed);
});

test('full-brake distance matches the constant-deceleration solution',()=>{
  for(const [surface,coefficient] of [['dry',.86],['wet',.59],['snow',.29],['ice',.13]]){
    for(const mph of [35,55]){
      const expected=(mph*.44704)**2/(2*9.81*coefficient);
      assert.ok(Math.abs(stopMetrics(stop({surface,mph})).after-expected)<1e-8);
    }
  }
});

test('front wheels visibly turn on the first physics step even under lock',()=>{
  const run=brakeRun({...base,surface:'wet',mph:35,escape:true,abs:false});
  advanceBrakeRun(run,.01,1,-1);
  assert.ok(run.steer>0);
  assert.equal(run.heading,0);
});

test('holding left through the entire wet escape can leave the course',()=>{
  const run=brakeRun({...base,surface:'wet',mph:35,escape:true});
  for(let i=0;i<500&&run.x<0;i++)advanceBrakeRun(run,.01,0);
  for(let i=0;i<500&&!run.stopped;i++)advanceBrakeRun(run,.01,1,-1);
  assert.equal(run.offRoad,true);
  assert.equal(run.cleared,false);
});

test('transfer run detects a stopped-car contact before a player can pass it',()=>{
  const run=brakeRun({...base,lesson:'transfer'});
  run.x=32;
  learnRoadOutcome(run,0,.01);
  assert.equal(run.contact,true);
  assert.equal(run.stopped,true);
});

test('yield exercise requires a stop and clear cross traffic before proceeding',()=>{
  const create=()=>brakeRun({...base,lesson:'yield'});
  const early=create();
  early.x=14;
  learnRoadOutcome(early,0,.01);
  assert.equal(early.failedYield,true);
  const missedStop=create();
  missedStop.x=15;
  learnRoadOutcome(missedStop,0,6);
  assert.equal(missedStop.failedYield,true);
  const tooFar=create();
  tooFar.x=0;tooFar.stopped=true;
  learnRoadOutcome(tooFar,1,5);
  assert.equal(tooFar.yielded,undefined);
  const safe=create();
  safe.x=12;
  safe.stopped=true;
  learnRoadOutcome(safe,1,5);
  assert.equal(safe.yielded,true);
  assert.equal(safe.stopped,false);
  safe.x=25;
  learnRoadOutcome(safe,0,.01);
  assert.equal(safe.stopped,true);
  assert.equal(safe.failedYield,undefined);
});
