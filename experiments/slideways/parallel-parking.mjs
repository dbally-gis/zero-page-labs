import {CARS,createState} from './physics.mjs?v=adult-gear-20261205';
import {subdivisionPose} from './subdivision-layout.mjs?v=technique-20261130';

const curb=-4.2;
const parkedY=-3.05;
const frontX=-49;
const rearX=-64;
const carLength=4.4;
export const PARKING_BAY={left:rearX+carLength/2,right:frontX-carLength/2,curb,street:-1.85};

export function createParallelParking(){
 const cars=[frontX,rearX].map((x,i)=>({
  id:'parking-car-'+i,x,y:parkedY,heading:0,length:carLength,width:1.85,seed:i
 }));
 return {cars,reversed:0,contacts:0,start:()=>createState({x:frontX-1.5,y:-.2})};
}

export function observeParking(run,state,previous,gear){
 if(gear==='R')run.reversed+=Math.max(0,previous.x-state.x);
}

export function parkingFeedback(run,state,gear){
 if(gear!=='P'){
  if(run.reversed<.25)return 'Shift into R to open the backup camera. Check both sides, then ease backward and steer toward the curb.';
  if(state.x>=PARKING_BAY.right-CARS.pickup.length/2||state.y> -1.65)
   return 'Back toward the gap. Watch the front corner as it clears the car beside you.';
  return 'Straighten alongside the curb. Stop with room at both ends, then shift into P to check your park.';
 }
 if(run.reversed<.25)return 'Shift into R and back into the gap before choosing Park.';
 const truck=CARS.pickup;
 const pose=subdivisionPose(state.x,state.y,state.heading);
 const corners=[];
 for(const end of [-1,1])for(const side of [-1,1]){
  const x=end*truck.length/2,y=side*truck.width/2;
  const wx=state.x+x*Math.cos(pose.heading)-y*Math.sin(pose.heading);
  const wy=pose.y+x*Math.sin(pose.heading)+y*Math.cos(pose.heading);
  corners.push({x:wx,y:wy-subdivisionPose(wx,0,0).y});
 }
 if(corners.some(p=>p.x<PARKING_BAY.left+.25||p.x>PARKING_BAY.right-.25))
  return 'Leave more room between your bumpers and the parked cars. Pull forward or reverse to adjust.';
 if(Math.abs(state.heading)>.16)return 'Straighten the truck so it lines up with the curb.';
 if(corners.some(p=>p.y<curb+.05))return 'You’re over the curb. Pull out slightly and straighten.';
 if(corners.some(p=>p.y>PARKING_BAY.street))return 'Move a little closer to the curb so the truck clears the travel lane.';
 return run.contacts?'Parked in the gap. Retry and aim to do it without touching either car.':'Good park. The truck is straight, close to the curb, and clear of both cars.';
}
