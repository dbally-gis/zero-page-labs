import {CARS,createState} from './physics.mjs?v=adult-gear-20261205';
import {createParkingLotExit,advanceParkingLotExit,parkingLotExitFeedback} from './parking-lot-exit.mjs?v=continuous-exit-1';
import {orientedContact} from './traffic.mjs?v=neighborhood-crossings-20261205';

export const PICKUP = {x:22,y:122};
export const DRIVE_THROUGH_EXIT={bendX:31,x:36,y:127};
export const RESTAURANT={x:22,y:128.7,length:14,width:7,heading:0};

const truck=CARS.pickup;
export function pickupDepartureLane(){
 const {bendX,x,y}=DRIVE_THROUGH_EXIT;
 return [
  ...Array.from({length:22},(_,i)=>{
   const angle=i*Math.PI/42;
   return {x:bendX+(x-bendX)*Math.sin(angle),y:PICKUP.y+(y-PICKUP.y)*(1-Math.cos(angle)),heading:angle};
  }),
  ...Array.from({length:11},(_,i)=>({x,y:y+i*.5,heading:Math.PI/2}))
 ];
}

export function createDriveThrough(traffic,seed=0) {
 const car={id:'drive-through-queue',x:16.5,y:PICKUP.y,heading:0,length:4.4,width:1.85,seed:1,speed:0,braking:true,done:false};
 traffic.actors=[car];
 return {seed,traffic,car,stage:'waiting',time:0,hold:0,pickedUp:false,result:null,
  start:()=>createState({x:1.55,y:108,heading:Math.PI/2})};
}

export function advanceDriveThrough(run,state,dt) {
 if(run.result)return;
 const {car}=run;
 if(run.exit){
  if(car.x<42)car.x=Math.min(42,car.x+3.4*dt);
  car.braking=car.x>=42;
  if(orientedContact(state,truck,RESTAURANT,RESTAURANT)||orientedContact(state,truck,car,car)){
   run.result='Contact in the pickup lane. Retry and follow the painted bend to the exit.';
   return;
  }
  if(!run.exit.entered&&(state.y<118.5||state.x>DRIVE_THROUGH_EXIT.x+4.5||
     (state.y>129&&Math.abs(state.x-DRIVE_THROUGH_EXIT.x)>3.5))){
   run.result='You left the pickup exit lane. Retry and follow it to the marked crossing.';
   return;
  }
  advanceParkingLotExit(run.exit,state,dt);
  run.result=run.exit.result;
  return;
 }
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
   run.exit=createParkingLotExit(run.seed,run.traffic,DRIVE_THROUGH_EXIT.x,car);
  }
 }else{
  run.hold=0;
 }
}

export function driveThroughFeedback(run,state) {
 if(run.result)return run.result;
 if(run.exit){
  if(state.y<125)return 'Order picked up. Keep driving and follow the lane left to the sidewalk.';
  return parkingLotExitFeedback(run.exit);
 }
 if(state.x<5)return 'Creep forward and follow the painted bend to the right.';
 if(run.stage==='waiting')return 'Stop behind the blue car with room between your bumpers.';
 if(run.stage==='rolling')return 'The queue is moving. Follow slowly and be ready to stop again.';
 if(run.stage==='at-window')return 'The car ahead is at the window. Wait behind it.';
 return 'Pull alongside the pickup window and come to a full stop.';
}
