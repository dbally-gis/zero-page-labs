import {CARS,createState} from './physics.mjs?v=adult-gear-20261205';
import {orientedContact} from './traffic.mjs?v=neighborhood-crossings-20261205';

export const PICKUP = {x:22,y:122};
const truck=CARS.pickup;

export function createDriveThrough(traffic) {
 const car={id:'drive-through-queue',x:16.5,y:PICKUP.y,heading:0,length:4.4,width:1.85,seed:1,speed:0,braking:true,done:false};
 traffic.actors=[car];
 return {traffic,car,stage:'waiting',time:0,hold:0,pickedUp:false,result:null,
  start:()=>createState({x:1.55,y:108,heading:Math.PI/2})};
}

export function advanceDriveThrough(run,state,dt) {
 if(run.result)return;
 const {car}=run;
 const speed=Math.hypot(state.vx,state.vy);
 const gap=car.x-state.x-(car.length+truck.length)/2;
 run.traffic.time+=dt;
 const linedUp=Math.abs(state.y-PICKUP.y)<1.3&&Math.cos(state.heading)>.96;
 const behindQueue=Math.abs(state.y-PICKUP.y)<1.65&&Math.cos(state.heading)>.85;
 if(run.stage==='waiting'&&behindQueue&&gap>=.8&&gap<=7&&speed<.15)run.stage='rolling';
 if(run.stage==='rolling'||run.stage==='departing') {
  car.speed=run.stage==='rolling'?2.1:3.4;
  car.braking=false;
  car.x+=car.speed*dt;
  if(run.stage==='rolling'&&car.x>=PICKUP.x){
   car.x=PICKUP.x;
   car.speed=0;
   car.braking=true;
   run.stage='at-window';
  }
  if(car.x>=38)car.done=true;
 }
 if(run.stage==='at-window'){
  run.time+=dt;
  if(run.time>=2.2)run.stage='departing';
 }
 if(!car.done&&orientedContact(state,truck,car,car)){
  run.result='You touched the car ahead. Retry and leave room when the queue stops.';
 }else if(state.x< -4||state.y<103||state.y>125.6||(state.x>5&&state.y<119.4)){
  run.result='You left the drive-through lane. Retry and keep the truck between the painted edges.';
 }else if(state.x>PICKUP.x+3.5){
  run.result='You passed the pickup window without stopping. Retry and line up beside it.';
 }else if(run.stage==='departing'&&linedUp&&gap>=.8&&Math.abs(state.x-PICKUP.x)<1.55&&speed<.15){
  run.hold+=dt;
  if(run.hold>=.65){
   run.pickedUp=true;
   run.result='Order picked up. You left room in the queue and stopped beside the window.';
  }
 }else{
  run.hold=0;
 }
}

export function driveThroughFeedback(run,state) {
 if(run.result)return run.result;
 if(state.x<5)return 'Creep forward and follow the painted bend to the right.';
 if(run.stage==='waiting')return 'Stop behind the blue car with room between your bumpers.';
 if(run.stage==='rolling')return 'The queue is moving. Follow slowly and be ready to stop again.';
 if(run.stage==='at-window')return 'The car ahead is at the window. Wait behind it.';
 return 'Pull alongside the pickup window and come to a full stop.';
}
