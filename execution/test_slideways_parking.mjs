import test from 'node:test';
import assert from 'node:assert/strict';
import {createParallelParking,observeParking,parkingFeedback} from '../experiments/slideways/parallel-parking.mjs';
import {configuredVehicle,step} from '../experiments/slideways/physics.mjs';
import {stepSubdivision} from '../experiments/slideways/subdivision-layout.mjs';
import {createTraffic,trafficContact} from '../experiments/slideways/traffic.mjs';

test('parallel parking accepts a collision-free reverse maneuver using the street physics',()=>{
 const run=createParallelParking();
 const state=run.start();
 const traffic=createTraffic(1);
 traffic.actors=run.cars;
 const truck=configuredVehicle('pickup','2H','D');
 const dt=1/120;
 for(const [seconds,steer,brake] of [[2.34,-1,0],[2.34,1,0],[.65,0,1]]){
  for(let i=0;i<seconds/dt;i++){
   const previous={x:state.x};
   const input={reverse:true,throttle:brake?0:.5,brake,steer};
   stepSubdivision(step,state,input,truck,'dry','allseason',dt,{flatTerrain:true});
   const speed=Math.hypot(state.vx,state.vy);
   if(speed>2){state.vx*=2/speed;state.vy*=2/speed;}
   observeParking(run,state,previous,'R');
   assert.equal(trafficContact(traffic,state),null);
  }
 }
 assert.match(parkingFeedback(run,state,'P'),/^Good park/);
 assert.doesNotMatch(parkingFeedback(run,state,'R'),/^Good park/);
 run.contacts++;
 assert.match(parkingFeedback(run,state,'P'),/Retry/);
 assert.doesNotMatch(parkingFeedback(run,{...state,y:-4.2},'P'),/^Good park/);
 assert.doesNotMatch(parkingFeedback(run,{...state,x:-49},'P'),/^Good park/);
});
