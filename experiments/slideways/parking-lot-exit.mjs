import {CARS,createState} from './physics.mjs?v=adult-gear-20261205';
import {orientedContact} from './traffic.mjs?v=neighborhood-crossings-20261205';

export const EXIT = {crossing:131, lane:135, stop:129.7};
const wrapHeading = angle => Math.atan2(Math.sin(angle),Math.cos(angle));

export function createParkingLotExit(seed,traffic,drivewayX=0,leadingCar=null) {
 const pedestrian={id:'exit-pedestrian',kind:'pedestrian',x:drivewayX-5,y:EXIT.crossing,heading:0,length:.65,width:.65,speed:1.45,distance:0,clear:false};
 const spacing=40+seed%23;
 const cars=[-48,-48-spacing,39].map((x,i)=>({
  id:'exit-car-'+i,x,y:i===2?153:EXIT.lane,heading:i===2?Math.PI:0,
  speed:8+(seed>>>8)%3,length:4.4,width:1.85,seed:i,done:false
 }));
 traffic.actors=leadingCar?[...cars,leadingCar]:cars;
 traffic.neighborhood.active=pedestrian;
 return {drivewayX,cars,start:()=>createState({x:drivewayX+1.55,y:115,heading:Math.PI/2}),traffic,pedestrian,
  time:0,started:false,stopped:false,entered:false,result:null};
}

export function advanceParkingLotExit(run,state,dt) {
 const speed=Math.hypot(state.vx,state.vy);
 run.started||=state.y>115.5;
 if(run.started)run.time+=dt;
 const {pedestrian,traffic}=run;
 traffic.time=run.time;
 pedestrian.distance=run.time*pedestrian.speed;
 pedestrian.x=run.drivewayX-5+pedestrian.distance;
 pedestrian.clear=pedestrian.x>run.drivewayX+5;
 for(const car of run.cars) {
  if(!run.started)continue;
  car.x+=Math.cos(car.heading)*car.speed*dt;
  if(car.x>90)car.x-=200;
  if(car.x< -110)car.x+=200;
 }
 if(run.result)return;
 const truck=CARS.pickup;
 const nose=state.y+Math.abs(Math.sin(state.heading))*truck.length/2+
  Math.abs(Math.cos(state.heading))*truck.width/2;
 if(nose>=EXIT.stop-2&&nose<=EXIT.stop&&speed<.15)run.stopped=true;
 if(nose>=EXIT.crossing-.35&&!pedestrian.clear) {
  run.result='You entered the crossing before the pedestrian cleared. Retry and stop behind the white line.';
 }else if(run.cars.some(car=>orientedContact(state,truck,car,car))) {
  run.result='Contact with street traffic. Retry and wait for a larger gap.';
 }else if(!run.entered&&nose>=133) {
  if(!run.stopped)run.result='You rolled past the stop line. Retry and come to a full stop before the sidewalk.';
  else if(run.cars.some(car=>car.heading===0&&car.x<state.x+4&&car.x+car.speed*3.2>state.x-3)) {
   run.result='That gap was too short. An approaching car would have to slow down. Retry and wait for more space.';
  }
  run.entered=true;
 }
 if(!run.result&&state.y>142)run.result='Stay on the near side as you turn right. Retry and aim for the lane closest to the lot.';
 if(!run.result&&run.entered&&state.x>run.drivewayX+12&&Math.abs(state.y-EXIT.lane)<2.2&&Math.abs(wrapHeading(state.heading))<.3) {
  run.result='Good exit. You stopped, let the pedestrian clear, and turned right into an open gap.';
 }
}

export function parkingLotExitFeedback(run) {
 if(run.result)return run.result;
 if(!run.stopped)return 'Ease up to the white line and stop before the sidewalk.';
 if(!run.pedestrian.clear)return 'Hold behind the line until the pedestrian clears the driveway.';
 if(!run.entered)return 'Check both directions. Wait for a gap, then turn right into the near lane.';
 return 'Finish the right turn, straighten in the near lane, and drive clear of the exit.';
}
