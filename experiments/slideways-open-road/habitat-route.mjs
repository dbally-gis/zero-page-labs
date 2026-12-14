import {edges,point} from './network.mjs'
import {stage,situations} from './situations.mjs'
import {trip} from './cedar-route.mjs'

export const roads=[
 ['BC',162,'fawn','Forest','After rain'],
 ['WP',45,'returner','Houses','Sunrise'],
 ['WA',162,'delivery','Old Town','Rain'],
 ['GI',601,'tractor','Prairie','Golden hour'],
 ['AB',139,'trailing','Lake','Noon'],
 ['IJ',398,'spray','Interstate','After rain'],
 ['MS',58,'dismissal','School','Noon'],
 ['LF',35,'loading','Market','Rain']
].map(([edge,start,id,title,sky])=>({edge,start,id,title,sky,site:start+102,tip:situations[id][3]}))

export const length=20
export function rng(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function travel(t){
 // Hold before the hazard, then move off on the same time curve for each look.
 const down=Math.min(3,Math.max(0,t-8)),up=Math.min(3,Math.max(0,t-16))
 return {distance:9*Math.min(8,t)+9*down-1.5*down*down+1.5*up*up+9*Math.max(0,t-19),v:9-3*down+3*up}
}
export function setup(){
 const g=trip()
 delete g.life.days
 return g
}
export function position(g,road,t,manual){
 const e=edges[road.edge],{distance,v}=manual??travel(t),u=road.start+distance
 const d=manual?.d??2.15,p=point(e,u,d)
 // Allow the second crossing to reach the travel lane at cruise speed.
 const delay=({delivery:7.7,loading:8.2,trailing:7.8})[road.id]??9
 const actors=stage({...road,u:road.start,v:9,delay,r:.44},t)
 // Keep far-off pedestrians from walking indefinitely beyond the pavement.
 Object.assign(g,p,{edge:e.id,u,s:u,d,v,elapsed:t,trip:distance,actors:actors.filter(a=>Math.abs(a.d)<11),
  rpm:820+v*150,gear:v>6?2:1,steer:manual?.steer||0,yaw:0,surface:e.road.dirt?'gravel':'asphalt'})
 g.life.pedal=manual?manual.brake:t>=8&&t<16
 return g
}
export function advance(state,keys,dt){
 const steer=state.steer+((Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*.22-state.steer)*(1-Math.exp(-dt*8))
 const brake=keys.has('ArrowDown')
 const v=Math.max(0,Math.min(11,state.v+dt*(brake?-5:keys.has('ArrowUp')?2:state.v<9?1.15:-.2)))
 return {distance:state.distance+dt*v,v,d:Math.max(-3.7,Math.min(3.7,state.d+dt*steer*v)),steer,brake}
}
export function contact(g){
 return g.actors.find(a=>a.width>0&&Math.abs(a.u-g.u)<2.25+a.length&&Math.abs(a.d-g.d)<.95+a.width)
}
export function blocks(u,len){
 const list=[]
 for(let i=Math.max(0,Math.floor((u-65)/40));i<=Math.min(Math.floor((len-1)/40),Math.floor((u+255)/40));i++){
  const range=Math.abs(i*40+20-u)
  list.push({i,level:range<86?0:range<154?1:2})
 }
 return list
}
