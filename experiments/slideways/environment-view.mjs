import {PICKUP,pickupDepartureLane} from './drive-through.mjs?v=continuous-exit-1';
import {PARKING_BAY} from './parallel-parking.mjs?v=parallel-parking-20261205';
import {trafficNote} from './traffic.mjs?v=neighborhood-crossings-20261205';
import {environmentDefinition,environmentCells,environmentCell,roadPosition,signalPhase} from './environments.mjs?v=technique-20261130';
import {subdivisionPose} from './subdivision-layout.mjs?v=technique-20261130';

const point=(x,y)=>`${x.toFixed(2)},${(-y).toFixed(2)}`;
function mapPose(id,x,y,heading=0){
 return id==='suburb'?subdivisionPose(x,y,heading):{x,y,heading};
}

export function streetMapGeometry(id,cells){
 const {spacing}=environmentDefinition(id);
 let lots='',roads='',edges='';
 for(const {ix,iy} of cells){
  const cell=environmentCell(id,ix,iy);
  const left=cell.x-spacing/2;
  const horizontal=Array.from({length:49},(_,i)=>{
   const p=mapPose(id,left+spacing*i/48,cell.y);
   return point(p.x,p.y);
  }).join(' ');
  const cross=mapPose(id,cell.x,cell.y);
  const vertical=`${point(cross.x,cross.y+spacing/2)} ${point(cross.x,cross.y-spacing/2)}`;
  for(const [points,width] of [[horizontal,cell.horizontal],[vertical,cell.vertical]]){
   edges+=`<polyline points="${points}" stroke-width="${width+2}"/>`;
   roads+=`<polyline points="${points}" stroke-width="${width}"/>`;
  }
  for(const b of cell.buildings){
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>{
    const p=mapPose(id,b.x+sx*b.length/2,b.y+sy*b.width/2);
    return point(p.x,p.y);
   }).join(' ');
   lots+=`<polygon points="${corners}"/>`;
  }
 }
 return `<g fill="#bfb29b">${lots}</g><g fill="none" stroke="#8e9c92" stroke-linecap="round">${edges}</g><g fill="none" stroke="#e9e8d9" stroke-linecap="round">${roads}</g>`;
}

let mapKey='';
export function renderEnvironmentMap(run,state){
 const panel=document.getElementById('street-map');
 panel.hidden=!run;
 if(!run)return;
 const d=environmentDefinition(run.id),span=run.parking||run.driveThrough?42:d.spacing*1.55;
 const svg=document.getElementById('street-map-svg');
 const pose=mapPose(run.id,state.x,state.y,state.heading);
 svg.setAttribute('viewBox',`${pose.x-span/2} ${-pose.y-span/2} ${span} ${span}`);
 const cells=environmentCells(run.id,state.x,state.y);
 const key=`${run.id}/${cells[0].key}`;
 if(mapKey!==key||!svg.firstElementChild){
  svg.innerHTML=`<g>${streetMapGeometry(run.id,cells)}</g><g></g>`;
  mapKey=key;
 }
 let markers='';
 if(run.driveThrough){
  const lane=[[1.55,105],[1.55,117],...Array.from({length:13},(_,i)=>{
   const a=i*Math.PI/24;
   return [1.55+5.45*(1-Math.cos(a)),117+5*Math.sin(a)];
  }),...pickupDepartureLane().map(p=>[p.x,p.y])];
  const points=lane.map(([x,y])=>{const p=mapPose(run.id,x,y);return p.x+','+-p.y;}).join(' ');
  const target=mapPose(run.id,PICKUP.x,PICKUP.y);
  markers+=`<polyline points="${points}" fill="none" stroke="#d4caaa" stroke-width="6.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${target.x}" cy="${-target.y}" r="1.75" fill="none" stroke="#957024" stroke-width=".35"/>`;
 }
 if(run.parking){
  const {left,right,curb,street}=PARKING_BAY;
  const corners=[[left,curb],[right,curb],[right,street],[left,street]].map(([x,y])=>mapPose(run.id,x,y));
  markers+=`<polygon points="${corners.map(p=>p.x+','+-p.y).join(' ')}" fill="#f9c84422" stroke="#957024" stroke-width=".23" stroke-dasharray=".5 .35"/>`;
 }
 for(const a of run.traffic?.actors??[]){
  if(a.done)continue;
  const p=mapPose(run.id,a.x,a.y,a.heading);
  markers+=`<rect x="${p.x-a.length/2}" y="${-p.y-a.width/2}" width="${a.length}" height="${a.width}" fill="#53777c" transform="rotate(${-p.heading*180/Math.PI} ${p.x} ${-p.y})"/>`;
 }
 const start=run.start();
 const origin=mapPose(run.id,start.x,start.y);
 markers+=`<circle cx="${origin.x}" cy="${-origin.y}" r="4" fill="none" stroke="#9f741e" stroke-width="1.4"/><path d="M6 0L-4 -3.5L-2 0L-4 3.5Z" fill="#f9c844" stroke="#263f42" stroke-width="1" transform="translate(${pose.x} ${-pose.y}) rotate(${-pose.heading*180/Math.PI})"/>`;
 svg.lastElementChild.innerHTML=markers;
 document.getElementById('street-map-name').textContent=d.short;
 document.getElementById('street-map-status').textContent=run.driveThrough?(run.driveThrough.pickedUp?'Follow the lane to the sidewalk':'Gold ring: pickup window'):run.parking?'Gold outline: parking gap':roadPosition(run.id,state).onRoad?'North ↑ · Gold: you · Ring: start':'Off street · Ease off and return to pavement';
}

export function environmentDrivingNote(run,state){
 if(run.contactNotice?.until>run.time)return run.contactNotice.text;
 if(!roadPosition(run.id,state).onRoad)return 'You left the street. Slow down before returning to the pavement.';
 if(run.id==='city'){
  const axis=Math.abs(Math.cos(state.heading))>.7?'x':'y';
  return `City practice · Junction signals ${signalPhase(run.time,axis).toUpperCase()} for your direction · Watch the crossings.`;
 }
 return trafficNote(run.traffic);
}
