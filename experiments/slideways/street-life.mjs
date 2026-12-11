// Ambient neighborhood life on minor suburban streets: lawn sprinklers that wet the
// road edge, and joggers and dog walkers on the sidewalks. Positions are in the same
// road-grid space as parked cars and collisions; the scene adds the street curve.
import {environmentDefinition,environmentCells,roadWidth} from './environments.mjs?v=atmosphere-1';

const hash=(...n)=>{let h=2166136261;for(const v of n){h=Math.imul(h^(v|0),16777619);h^=h>>>15;}return h>>>0;};
const HOUSE_X=[-53,-26,26,53];
const WALKERS=['jogger','dogwalker','pedestrian'];
const WALKER_SPEED={jogger:2.7,dogwalker:1.05,pedestrian:1.25};

export function isQuietStreet(ix,iy){return roadWidth('suburb',ix)<12&&roadWidth('suburb',iy)<12;}

export function streetLife(ix,iy){
 if(!isQuietStreet(ix,iy))return {sprinklers:[],walkers:[]};
 const d=environmentDefinition('suburb'),S=d.spacing,x=ix*S,y=iy*S,wh=roadWidth('suburb',iy),wv=roadWidth('suburb',ix);
 const sprinklers=[];
 for(const side of [-1,1])for(const dx of HOUSE_X){
  if(hash(ix,iy,dx,side,7)%5)continue;
  const sx=x+dx-Math.sign(dx)*6;
  sprinklers.push({x:sx,y:y+side*12,side,phase:hash(ix,iy,dx,side)%628/100,
   wet:{x:sx,y:y+side*(wh/2-.8),length:7,width:1.6}});
 }
 const walkers=[];
 const count=1+hash(ix,iy,3)%2;
 for(let i=0;i<count;i++){
  const kind=WALKERS[hash(ix,iy,i,11)%WALKERS.length],side=hash(ix,iy,i,5)%2?1:-1;
  // Each walker paces the block between two junctions, so no one walks into the road.
  walkers.push({id:`${ix},${iy}/${i}`,kind,side,y:y+side*(wh/2+1.7+(i?.55:-.35)),x0:x+wv/2+3,x1:x+S-wv/2-3,speed:WALKER_SPEED[kind],phase:hash(ix,iy,i)%1000/1000});
 }
 return {sprinklers,walkers};
}

export function walkerPose(w,time){
 const span=w.x1-w.x0,travel=(w.phase*2*span+time*w.speed)%(2*span),out=travel<span;
 return {x:out?w.x0+travel:w.x1-(travel-span),y:w.y,heading:out?0:Math.PI,distance:time*w.speed};
}

// True when (x, y) in road-grid space is on a sprinkler-wet patch of road.
export function sprinklerWetAt(x,y){
 for(const cell of environmentCells('suburb',x,y,0)){
  for(const s of streetLife(cell.ix,cell.iy).sprinklers){
   const p=s.wet;if(Math.abs(x-p.x)<p.length/2&&Math.abs(y-p.y)<p.width/2+.6)return true;
  }
 }
 return false;
}
