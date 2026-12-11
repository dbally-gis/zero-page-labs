import {createState,CARS} from './physics.mjs?v=technique-20261130';
export const ENVIRONMENTS={
 suburb:{name:'77379 · Spring / Klein suburbs',short:'77379 suburbs',spacing:144,road:8.4,arterial:24,ground:0x71825c,sky:0xbcd5df,note:'Tree-lined neighborhoods and commercial roads inspired by the 77379 ZIP area. Original practice layout; not a real route.'},
 city:{name:'Downtown Houston · City streets',short:'Downtown Houston',spacing:96,road:18,arterial:18,ground:0xaaa99b,sky:0xb6cbd5,note:'Downtown-inspired blocks, parked cars and signalized intersections. Original practice layout; not a real route.'}
};
export function environmentDefinition(id){const d=ENVIRONMENTS[id];if(!d)throw new Error('Unknown driving environment');return d;}
export function roadWidth(id,index){const d=environmentDefinition(id);return id==='suburb'&&((index%3)+3)%3===1?d.arterial:d.road;}
export function environmentCells(id,x,y,radius=1){const d=environmentDefinition(id),cx=Math.round(x/d.spacing),cy=Math.round(y/d.spacing),out=[];for(let iy=cy-radius;iy<=cy+radius;iy++)for(let ix=cx-radius;ix<=cx+radius;ix++)out.push({ix,iy,key:`${ix},${iy}`});return out;}
const hash=(x,y)=>{let n=Math.imul(x+1723,374761393)^Math.imul(y+4721,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;};
export function environmentCell(id,ix,iy){const d=environmentDefinition(id),x=ix*d.spacing,y=iy*d.spacing,horizontal=roadWidth(id,iy),vertical=roadWidth(id,ix),buildings=[],cars=[];let n=0;
 for(const sx of [-1,1])for(const sy of [-1,1]){const seed=hash(ix*4+sx,iy*4+sy),shop=id==='suburb'&&(horizontal>12||vertical>12),length=id==='city'?24+seed%9:shop?30:19,width=id==='city'?24:shop?17:15,height=id==='city'?24+seed%57:shop?5:5.5+(seed%2)*2.4;
  buildings.push({x:x+sx*d.spacing*.28,y:y+sy*d.spacing*.28,length,width,height,seed,type:id==='city'?'tower':shop?'shop':'house'});
 }
 if(id==='suburb'&&horizontal<12&&vertical<12){buildings.length=0;for(const sy of [-1,1])for(const dx of [-53,-26,26,53]){const seed=hash(ix*31+dx,iy*17+sy);buildings.push({x:x+dx,y:y+sy*24,length:18,width:13,height:5.4+(seed%3)*.16,seed,type:'house'});}}
 if(horizontal<12||id==='city')for(const sy of [-1,1])for(const offset of id==='city'?[-.28,-.20,.20,.28]:[-.24,.24])cars.push({x:x+offset*d.spacing,y:y+sy*(horizontal/2-1.15),length:4.4,width:1.85,heading:sy>0?Math.PI:0,seed:hash(ix*9+n++,iy)});
 // Some quiet streets have a garbage truck stopped at the curb with its hazards on.
 if(id==='suburb'&&horizontal<12&&vertical<12&&hash(ix*13+7,iy*29+3)%4===0){const i=1+hash(ix,iy*7)%3,c=cars[i],side=Math.sign(c.y-y);cars[i]={...c,y:y+side*(horizontal/2-1.25),length:7.8,width:2.3,truck:true};}
 return {ix,iy,x,y,horizontal,vertical,buildings,cars,key:`${ix},${iy}`};
}
export function roadPosition(id,s){const d=environmentDefinition(id),ix=Math.round(s.x/d.spacing),iy=Math.round(s.y/d.spacing),dx=s.x-ix*d.spacing,dy=s.y-iy*d.spacing;return {ix,iy,dx,dy,onRoad:Math.abs(dx)<=roadWidth(id,ix)/2||Math.abs(dy)<=roadWidth(id,iy)/2};}
export function rectanglesContact(s,c,o){
 const u={x:Math.cos(s.heading),y:Math.sin(s.heading)},v={x:-u.y,y:u.x},dx=s.x-o.x,dy=s.y-o.y;
 // Separating-axis test retains the truck's actual orientation at building corners.
 for(const axis of [{x:1,y:0},{x:0,y:1},u,v]){const carRadius=c.length/2*Math.abs(axis.x*u.x+axis.y*u.y)+c.width/2*Math.abs(axis.x*v.x+axis.y*v.y),propRadius=o.length/2*Math.abs(axis.x)+o.width/2*Math.abs(axis.y);if(Math.abs(dx*axis.x+dy*axis.y)>=carRadius+propRadius)return false;}return true;
}
export function environmentContact(id,s,vehicle='pickup'){
 const c=CARS[vehicle];for(const cell of environmentCells(id,s.x,s.y))for(const kind of ['cars','buildings'])for(const o of environmentCell(id,cell.ix,cell.iy)[kind])if(rectanglesContact(s,c,o))return {kind:kind==='cars'?'parked car':'building',object:o};return null;
}
export function signalPhase(time,axis='x'){const t=((time%28)+28)%28,offset=axis==='x'?t:(t+14)%28;return offset<10?'green':offset<13?'amber':'red';}
export function createEnvironmentRun(id){environmentDefinition(id);return {id,time:0,camera:'driver',contact:null,start:()=>createState({x:-44,y:id==='suburb'?0:-2})};}
