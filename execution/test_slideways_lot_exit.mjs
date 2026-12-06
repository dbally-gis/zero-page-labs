import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceParkingLotExit,createParkingLotExit} from '../experiments/slideways/parking-lot-exit.mjs';
import {createTraffic} from '../experiments/slideways/traffic.mjs';
import {configuredVehicle,step} from '../experiments/slideways/physics.mjs';
import {stepSubdivision} from '../experiments/slideways/subdivision-layout.mjs';

const attempt = seed => createParkingLotExit(seed,createTraffic(seed));

test('entering the crossing before the pedestrian clears fails the attempt',()=>{
 const run=attempt(0);
 advanceParkingLotExit(run,{...run.start(),y:128},1/120);
 assert.match(run.result,/before the pedestrian cleared/);
});

test('a short gap is rejected after a full stop',()=>{
 const run=attempt(0);
 run.time=8;
 advanceParkingLotExit(run,{...run.start(),y:126},1/120);
 assert.equal(run.stopped,true);
 run.traffic.actors[0].x=-12;
 advanceParkingLotExit(run,{...run.start(),y:131},1/120);
 assert.match(run.result,/gap was too short/);
});

test('a legal stop and right turn through a clear gap can complete the lesson',()=>{
 const run=attempt(0);
 const state=run.start();
 const truck=configuredVehicle('pickup','2H','D');
 const dt=1/120;
 let phase=0;
 for(let i=0;i<3600&&!run.result;i++){
  if(phase===0&&state.y>=124.5)phase=1;
  if(phase===1&&i*dt>=10.5)phase=2;
  if(phase===2&&state.y>=128.45)phase=3;
  if(phase===3&&state.heading<=.28)phase=4;
  stepSubdivision(step,state,{steer:phase===3?-1:0,brake:phase===1?1:0,throttle:phase===1?0:.5},
    truck,'dry','allseason',dt,{flatTerrain:true,tractionControl:true});
  advanceParkingLotExit(run,state,dt);
 }
 assert.match(run.result,/^Good exit/);
});

test('retry starts fresh with traffic spacing from the new seed',()=>{
 const first=attempt(0), retry=attempt(1);
 assert.deepEqual(retry.start(),first.start());
 assert.notEqual(retry.traffic.actors[1].x,first.traffic.actors[1].x);
 assert.equal(retry.result,null);
});
