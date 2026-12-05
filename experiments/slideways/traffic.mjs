import {createNeighborhoodEncounters,advanceNeighborhoodEncounters,neighborhoodEncounterNote} from './neighborhood-encounters.mjs?v=neighborhood-crossings-20261205';
import {environmentCells,environmentCell,environmentDefinition,signalPhase} from './environments.mjs?v=technique-20261130';
import {CARS,clamp} from './physics.mjs?v=technique-20261130';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lane=x=>.78+.90*(1-Math.exp(-Math.pow((Math.abs(x)-34.56)/9,4)));
function route(kind,c){
 const points=[];if(kind==='driveway'){
  for(let i=0;i<=12;i++)points.push({x:c.x-30.32,y:c.y-13+i*7/12});
  for(let i=1;i<=25;i++){const t=i/25;points.push({x:c.x-30.32+8.32*t*t,y:c.y-6+8.64*t-4.32*t*t});}
  for(let x=-21;x<=68;x++)points.push({x:c.x+x,y:c.y-lane(x)});
 }else if(kind==='passing'){for(let x=65;x>=-68;x--)points.push({x:c.x+x,y:c.y+lane(x)});}
 else{for(let y=-65;y<=68;y++)points.push({x:c.x+1.8,y:c.y+y});}
 let length=0;return points.map((p,i)=>{if(i)length+=distance(p,points[i-1]);return {...p,d:length};});
}
export function sampleRoute(points,d){let i=1;while(i<points.length-1&&points[i].d<d)i++;const a=points[i-1],b=points[i],t=clamp((d-a.d)/(b.d-a.d||1),0,1);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,heading:Math.atan2(b.y-a.y,b.x-a.x)};}
export function orientedContact(a,ad,b,bd){const axes=[a.heading??0,(a.heading??0)+Math.PI/2,b.heading??0,(b.heading??0)+Math.PI/2];for(const angle of axes){const ux=Math.cos(angle),uy=Math.sin(angle),radius=(s,d)=>d.length/2*Math.abs(Math.cos((s.heading??0)-angle))+d.width/2*Math.abs(Math.sin((s.heading??0)-angle));if(Math.abs((a.x-b.x)*ux+(a.y-b.y)*uy)>=radius(a,ad)+radius(b,bd))return false;}return true;}
export function createTraffic(seed){return {neighborhood:createNeighborhoodEncounters(seed),actors:[],cells:new Map(),reservations:new Map(),time:0,nextScan:0,events:[],encounters:0};}
function createActor(kind,c,index,time){const path=route(kind,c),p=sampleRoute(path,0);return {id:c.key+'/'+kind,cell:c,kind,path,p:0,...p,length:4.4,width:1.85,seed:index,speed:0,braking:true,indicator:kind==='driveway'?'right':null,delay:time+(kind==='driveway'?2:kind==='crossing'?4:0),stopTime:0,stoppedOnce:false,done:false,noticed:false};}
export function trafficContact(traffic,s,car='pickup'){
 const roadUser=traffic?.neighborhood.active;
 if(roadUser&&!roadUser.clear&&orientedContact(s,CARS[car],roadUser,roadUser)){
  return {kind:roadUser.kind==='ball'?'sports ball':'road user',object:roadUser};
 }
 const actor=traffic?.actors.find(a=>!a.done&&orientedContact(s,CARS[car],a,a));
 return actor?{kind:'moving vehicle',object:actor}:null;
}
export function advanceTraffic(traffic,id,player,dt,input={brake:0},car='pickup'){
 traffic.time+=dt;
 if(id!=='suburb')return;
 const crossingOccupied=actor=>traffic.actors.some(a=>{
  if(a.done)return false;
  const along=actor.alongX?a.x:a.y;
  const across=actor.alongX?a.y:a.x;
  return Math.abs(along-actor.position)<3.4&&Math.abs(across-actor.origin)<actor.halfRoad+1.15;
 });
 advanceNeighborhoodEncounters(traffic.neighborhood,player,traffic.time,dt,crossingOccupied);
 const roadUser=traffic.neighborhood.active;
 if(traffic.time>=traffic.nextScan){traffic.nextScan=traffic.time+.5;const near=environmentCells(id,player.x,player.y).map(c=>environmentCell(id,c.ix,c.iy)).filter(c=>c.horizontal<12&&c.vertical<12).sort((a,b)=>distance(a,player)-distance(b,player));
  for(const c of near){if(distance(c,player)>125||traffic.actors.length>=6||traffic.cells.has(c.key))continue;traffic.cells.set(c.key,{x:c.x,y:c.y});for(const [i,kind] of ['driveway','passing','crossing'].entries()){if(traffic.actors.length>=6)break;const a=createActor(kind,c,i,traffic.time);if(distance(a,player)>15)traffic.actors.push(a);}}
  traffic.actors=traffic.actors.filter(a=>!a.done&&distance(a,player)<240);for(const [key,c] of traffic.cells)if(distance(c,player)>300)traffic.cells.delete(key);
 }
 // Reserve each junction before the stopping horizon; retain ownership until the rear is clear.
 for(const [key,id] of traffic.reservations){const owner=traffic.actors.find(a=>a.id===id&&!a.done);if(!owner){traffic.reservations.delete(key);continue;}const along=owner.kind==='crossing'?owner.y-owner.cell.y:owner.x-owner.cell.x,dir=owner.kind==='passing'?-1:1;if(dir*along>10)traffic.reservations.delete(key);}
 const candidates=traffic.actors.filter(a=>!a.done&&traffic.time>=a.delay).sort((a,b)=>(a.kind==='crossing'?0:1)-(b.kind==='crossing'?0:1));
 for(const a of candidates){const along=a.kind==='crossing'?a.y-a.cell.y:a.x-a.cell.x,dir=a.kind==='passing'?-1:1,remaining=-dir*along-8.5;if(remaining>=-1&&remaining<18&&!traffic.reservations.has(a.cell.key))traffic.reservations.set(a.cell.key,a.id);}
 for(const a of traffic.actors){if(a.done)continue;const before={x:a.x,y:a.y,heading:a.heading},localX=a.x-a.cell.x,localY=a.y-a.cell.y;let desired=a.kind==='crossing'?4.5:4.0,waiting=false;
  const stopAxis=a.kind==='crossing'?'y':'x',along=stopAxis==='x'?localX:localY,forward=stopAxis==='x'?(a.kind==='passing'?-1:1):1,remaining=-forward*along-8.5,approach=remaining>-1&&remaining<23;
  const signalized=a.cell.horizontal>12||a.cell.vertical>12,red=signalized&&signalPhase(traffic.time,stopAxis)!=='green';
  const reserved=traffic.reservations.has(a.cell.key)&&traffic.reservations.get(a.cell.key)!==a.id;
  const occupied=traffic.actors.some(b=>b!==a&&!b.done&&distance(b,a.cell)<6)||distance(player,a.cell)<7;
  if(approach&&((stopAxis==='x'&&!a.stoppedOnce)||red||occupied||reserved)){
   desired=Math.min(desired,Math.sqrt(2*2.8*Math.max(0,remaining)));waiting=true;if(remaining<.25&&a.speed<.3){a.stopTime+=dt;if(a.stopTime>1&&!red&&!occupied&&!reserved)a.stoppedOnce=true;}
  }
  // Passing parked cars uses the open center gap; yield to approaching vehicles before entering it.
  const passingZone=a.kind!=='crossing'&&Math.abs(Math.abs(localX)-34.56)<17;
  const opposing=distance(a,player)<28&&Math.cos((player.heading??0)-a.heading)<-.4;
  const otherOpposing=traffic.actors.some(b=>b!==a&&!b.done&&distance(a,b)<23&&Math.cos(b.heading-a.heading)<-.4);
  if(passingZone&&(opposing||otherOpposing)&&Math.abs(Math.abs(localX)-34.56)>8){desired=0;waiting=true;}
  if(a.kind==='driveway'&&a.p<12){const approaching=player.x<a.x+5&&player.x>a.x-24&&Math.abs(player.y-a.cell.y)<4&&Math.hypot(player.vx??0,player.vy??0)>1;if(approaching){desired=0;waiting=true;}else desired=Math.min(desired,1.8);}
  for(const b of [player,...traffic.actors.filter(b=>b!==a&&!b.done)]){const dx=b.x-a.x,dy=b.y-a.y,along=dx*Math.cos(a.heading)+dy*Math.sin(a.heading),side=-dx*Math.sin(a.heading)+dy*Math.cos(a.heading);if(along>0&&along<6+a.speed*1.5&&Math.abs(side)<2.1){desired=0;waiting=true;}}
  if(roadUser&&!roadUser.clear&&roadUser.kind!=='ball'){
   const parallel=roadUser.alongX?Math.abs(Math.cos(a.heading))>.7:Math.abs(Math.sin(a.heading))>.7;
   const x=parallel&&roadUser.alongX?roadUser.position:roadUser.x;
   const y=parallel&&!roadUser.alongX?roadUser.position:roadUser.y;
   const dx=parallel&&!roadUser.alongX?0:x-a.x;
   const dy=parallel&&roadUser.alongX?0:y-a.y;
   const across=roadUser.alongX?a.y:a.x;
   const inCorridor=Math.abs(across-roadUser.origin)<roadUser.halfRoad+1;
   const alreadyAtCrossing=roadUser.waiting&&Math.abs((roadUser.alongX?a.x:a.y)-roadUser.position)<3.4;
   const ahead=dx*Math.cos(a.heading)+dy*Math.sin(a.heading);
   const lateral=-dx*Math.sin(a.heading)+dy*Math.cos(a.heading);
   if(!alreadyAtCrossing&&ahead>0&&ahead<13&&(parallel?inCorridor:Math.abs(lateral)<3.2)){
    desired=Math.min(desired,Math.sqrt(2*2.2*Math.max(0,ahead-4)));
    waiting=true;
   }
  }
  if(traffic.time<a.delay){desired=0;waiting=true;}
  const oldSpeed=a.speed;a.speed+=clamp(desired-a.speed,-3.5*dt,1.4*dt);a.braking=waiting||a.speed<oldSpeed-.001;a.p+=a.speed*dt;Object.assign(a,sampleRoute(a.path,a.p));a.done=a.p>=a.path.at(-1).d;a.steer=clamp(Math.atan(2.7*Math.atan2(Math.sin(a.heading-before.heading),Math.cos(a.heading-before.heading))/Math.max(.01,a.speed*dt)),-.58,.58);
  a.indicator=a.kind==='driveway'&&a.p<20?'right':passingZone&&Math.abs(a.y-before.y)>.00001?((a.y-before.y)*(a.kind==='passing'?-1:1)>0?'left':'right'):null;
  if(distance(a,player)<30&&!a.noticed){a.noticed=true;traffic.encounters++;traffic.events.push({time:traffic.time,text:a.kind==='driveway'?'Driveway vehicle emerging · Leave room for its turn.':a.kind==='passing'?'Oncoming driver approaching parked cars · Be ready to yield.':'Cross traffic approaching · Check the junction.'});}
  if(waiting&&a.speed<.1&&distance(a,player)<22&&input.brake>0&&Math.hypot(player.vx??0,player.vy??0)<.5&&!a.feedback){a.feedback=true;traffic.events.push({time:traffic.time,text:'You held the brake and kept space while another driver waited. Check the gap before continuing.'});}
 }
 traffic.events=traffic.events.slice(-5);
}
export function trafficNote(traffic){const crossing=neighborhoodEncounterNote(traffic?.neighborhood,traffic?.time);if(crossing)return crossing;const event=traffic?.events.at(-1);return event&&traffic.time-event.time<8?event.text:'Moving traffic · Scan driveways and intersections; leave room around parked cars.';}
