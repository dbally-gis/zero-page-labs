import {roadPosition,roadWidth,environmentDefinition} from './environments.mjs?v=technique-20261130';

const roadUsers={
 child:{label:'child',speed:1.45,length:.38,width:.40,wait:.35},
 older:{label:'older pedestrian',speed:.78,length:.45,width:.50,wait:.65},
 wheelchair:{label:'wheelchair user',speed:1.05,length:1.02,width:.71,wait:.45},
 scooter:{label:'e-scooter rider',speed:2.9,length:1.2,width:.61,wait:.35},
 cyclist:{label:'cyclist',speed:3.5,length:1.70,width:.65,wait:.45},
 ball:{label:'sports ball',speed:2.6,length:.24,width:.24,wait:0}
};

export function createNeighborhoodEncounters(seed=1){
 return {seed:seed>>>0,pool:[],active:null,nextAt:2,serial:0};
}

function nextRandom(state){
 state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;
 return state.seed/4294967296;
}

function encounterSite(player,random){
 const heading=player.heading??0;
 const alongX=Math.abs(Math.cos(heading))>=Math.abs(Math.sin(heading));
 const forward=Math.sign(alongX?Math.cos(heading):Math.sin(heading));
 const {ix,iy,dx,dy,onRoad}=roadPosition('suburb',player);
 const spacing=environmentDefinition('suburb').spacing;
 const width=roadWidth('suburb',alongX?iy:ix);
 if(!onRoad||width>12||Math.abs(alongX?dy:dx)>width*.5)return null;
 const origin=alongX?iy*spacing:ix*spacing;
 const position=alongX?player.x:player.y;
 const speed=Math.hypot(player.vx??0,player.vy??0);
 const sightDistance=Math.max(24,speed*1.5+speed*speed/7+8);
 const candidate=position+forward*(sightDistance+random()*9);
 const block=Math.round(candidate/spacing);
 const crossWidth=roadWidth('suburb',block);
 const offset=Math.abs(candidate-block*spacing);
 // Use a gap between parked cars and the junction, or a clear stretch beyond the cars.
 if(offset<crossWidth*.5+3||(alongX&&Math.abs(offset-spacing*.24)<5))return null;
 return {alongX,origin,position:candidate,halfRoad:width*.5};
}

export function advanceNeighborhoodEncounters(state,player,time,dt,occupied=()=>false,findSite=encounterSite){
 const speed=Math.hypot(player.vx??0,player.vy??0);
 let actor=state.active;
 if(!actor){
  if(time<state.nextAt||speed<1.5)return;
  const site=findSite(player,()=>nextRandom(state));
  if(!site){state.nextAt=time+.4;return;}
  if(!state.pool.length)state.pool=Object.keys(roadUsers);
  const [kind]=state.pool.splice(Math.floor(nextRandom(state)*state.pool.length),1);
  const side=nextRandom(state)<.5?1:-1;
  const {alongX,position,origin,halfRoad}=site;
  const heading=alongX?-side*Math.PI/2:side>0?Math.PI:0;
  actor={id:`neighborhood-${++state.serial}`,kind,side,heading,...roadUsers[kind],...site,
   start:time,bounce:0,roll:0,distance:0,waiting:false,clear:false,yielded:false};
  actor.x=alongX?position:origin+side*(halfRoad+1.25);
  actor.y=alongX?origin+side*(halfRoad+1.25):position;
  state.active=actor;
  return;
 }
 const playerDistance=Math.hypot(player.x-actor.x,player.y-actor.y);
 if(playerDistance>135||time>actor.start+33){
  state.active=null;
  state.nextAt=time+2+nextRandom(state)*4;
  return;
 }
 if(actor.clear){
  if(time>=state.nextAt)state.active=null;
  return;
 }
 const age=time-actor.start;
 const shoulder=actor.halfRoad+1.25;
 const beforeCurb=actor.distance<.85;
 const person=actor.kind!=='ball';
 actor.waiting=person&&!beforeCurb&&actor.distance<1.05&&
   (age<.85/actor.speed+actor.wait||occupied(actor));
 const rollSpeed=actor.kind==='ball'?actor.speed*Math.max(.55,1-age*.07):actor.speed;
 if(!actor.waiting){
  const nextDistance=actor.distance+rollSpeed*dt;
  actor.distance=person&&beforeCurb?Math.min(.85,nextDistance):nextDistance;
 }
 const lateral=actor.origin+actor.side*(shoulder-actor.distance);
 actor.x=actor.alongX?actor.position:lateral;
 actor.y=actor.alongX?lateral:actor.position;
 if(actor.kind==='ball'){
  actor.bounce=Math.abs(Math.sin(age*7))*.26*Math.exp(-age*.45);
  actor.roll=actor.distance/.12;
 }
 const roadUserOnRoad=actor.distance>1.05&&actor.distance<shoulder+actor.halfRoad+.5;
 const ahead=(actor.x-player.x)*Math.cos(player.heading??0)+(actor.y-player.y)*Math.sin(player.heading??0);
 if(roadUserOnRoad&&speed<.65&&ahead>0&&playerDistance<42)actor.yielded=true;
 if(actor.distance>=2*shoulder){
  actor.clear=true;
  actor.clearAt=time;
  state.nextAt=time+3+nextRandom(state)*5;
 }
}

export function neighborhoodEncounterNote(state,time){
 const actor=state?.active;
 if(!actor)return null;
 if(actor.clear){
  if(time-actor.clearAt>4)return null;
  return actor.yielded?'Good yield. You waited for the road to clear.':'Crossing clear. Check both sides before continuing.';
 }
 if(actor.kind==='ball')return 'Ball rolling into the street · Slow down and check for someone following it.';
 return `Crossing ahead: ${actor.label} · Ease off and give them room.`;
}
