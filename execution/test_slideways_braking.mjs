import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceBrakeRun,advanceSignalStop,brakeRun,stopMetrics} from '../experiments/slideways/braking-lab.mjs';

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

test('lockup removes steering in escape exercise',()=>{
  const controlled=stop({escape:true},0,-1);
  const locked=stop({escape:true,abs:false},0,-1);
  assert.ok(controlled.escapeSamples>0 && !controlled.missedEscape);
  assert.ok(locked.escapeSamples>0 && locked.missedEscape);
  assert.equal(locked.y,0);
  assert.ok(stop({escape:true},0,1).y<0);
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

test('dry ABS steering reaches the escape lane within half a second of braking',()=>{
  const run=brakeRun({...base,escape:true});
  advanceBrakeRun(run,-run.x/run.speed,false);
  for(let i=0;i<50;i++)advanceBrakeRun(run,.01,true,-1);
  assert.ok(run.y>=2.6);
});
