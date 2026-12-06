import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceDriveThrough,createDriveThrough,PICKUP} from '../experiments/slideways/drive-through.mjs';
import {createTraffic} from '../experiments/slideways/traffic.mjs';
import {configuredVehicle,step} from '../experiments/slideways/physics.mjs';
import {stepSubdivision} from '../experiments/slideways/subdivision-layout.mjs';

const fresh=()=>createDriveThrough(createTraffic(0));

test('the queue waits for a full stop and rejects contact',()=>{
 const run=fresh();
 const aligned={...run.start(),x:9,y:PICKUP.y,heading:0};
 advanceDriveThrough(run,{...aligned,vx:1},1/120);
 assert.equal(run.stage,'waiting');
 advanceDriveThrough(run,{...aligned,x:15},1/120);
 assert.match(run.result,/touched the car/);
 assert.equal(run.pickedUp,false);
});

test('driving through the bend, stopping behind the queue, and stopping at pickup completes the lesson',()=>{
 const run=fresh(),state=run.start(),truck=configuredVehicle('pickup','2H','D');
 const dt=1/120;
 let phase=0;
 for(let i=0;i<3600&&!run.result;i++){
  if(phase===0&&state.y>=117)phase=1;
  if(phase===1&&state.heading<=.29)phase=2;
  if(phase===2&&state.x>=7.2)phase=3;
  if(phase===3&&run.stage==='departing')phase=4;
  if(phase===4&&state.x>=20)phase=5;
  const hold=phase===3||phase===5;
  const correction=Math.max(-.5,Math.min(.5,(PICKUP.y-state.y)*.22-state.heading*1.3));
  const steer=phase===1?-1:phase>=4?correction:0;
  stepSubdivision(step,state,{steer,brake:hold?1:0,throttle:hold?0:.5},
    truck,'dry','allseason',dt,{flatTerrain:true,tractionControl:true});
  advanceDriveThrough(run,state,dt);
 }
 assert.match(run.result,/^Order picked up/);
 assert.equal(run.pickedUp,true);
 assert.equal(fresh().stage,'waiting');
});

test('rolling past the pickup window does not complete the lesson',()=>{
 const run=fresh();
 run.stage='departing';
 run.car.done=true;
 advanceDriveThrough(run,{...run.start(),x:PICKUP.x+4,y:PICKUP.y,heading:0,vx:1},1/120);
 assert.match(run.result,/passed the pickup window/);
});
