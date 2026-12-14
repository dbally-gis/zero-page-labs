import {cascade} from './reactions.mjs'
import {driveStep,newDrive} from './anything.mjs'
import {edges,relative} from './network.mjs'
import {put} from './town.mjs'
import {members} from './living.mjs'
import {actorGap} from './situations.mjs'
import {skillFor} from './habits.mjs'

export const questions=[
 ['wheels',1.05,'The car at the curb may pull out.','Its front wheels turn before the car starts moving.'],
 ['delivery',1.03,'Someone may emerge behind the ball.','The van hides the sidewalk. A ball can be the first sign of a child behind it.'],
 ['leash',1.04,'The dog may pull away from the walker.','The gap between the dog and walker widens before the dog enters the lane.'],
 ['door',.86,'The cyclist may move left around the door.','An opening door cuts into the rider’s path. The rider needs room to move out.'],
 ['trailing',1.43,'Another duckling may follow the group.','One duck turns back. Check the verge before assuming the crossing is clear.'],
 ['glance',1.13,'The oncoming driver may drift over the line.','The oncoming car moves toward the centerline before crossing it.']
]
export const alternatives=[
 ['The car may back along the curb.','The driver may open the door.'],
 ['The van may start backing up.','The ball may roll back to the sidewalk.'],
 ['The walker may step out first.','The dog may turn back toward the shops.'],
 ['The cyclist may stop behind the car.','The driver may pull away from the curb.'],
 ['The whole group may turn around.','The lane may clear after the first group.'],
 ['The car may pull onto its shoulder.','The driver may stop in their lane.']
]
export function prediction(index){
 const [id,cue]=questions[index],g=newDrive(.31)
 put(g,edges.WA,145)
 g.v=13;g.cars=[];g.life.season=0
 Object.assign(g.life.days,{offset:0,weatherSeed:0,auto:false})
 g.roam.active={id,site:g.u+65,edge:g.edge,u:g.u,v:g.v,delay:2,start:0,r:.35,min:Infinity,quiet:false}
 g.roam.wait=100;g.roam.seen=1
 return {g,freeze:2+cue,index}
}

function snapshot(g){
 const {history,roam,...state}=g
 const {clip,...r}=roam
 return structuredClone({...state,history:[],roam:{...r,clip:[]}})
}
function sample(g,brake){
 const objects=[]
 let gap=Infinity
 function add(b,width,length){
  if(b.away||!width||Math.abs(g.x-b.x)+Math.abs(g.z-b.z)>115)return
  const q=relative(g,b)
  if(q.ahead< -5||Math.abs(q.side)>12)return
  const type=b.type||b.activity||'car'
  const other={x:b.x,z:b.z,h:b.h??0,width,length,type}
  objects.push(other)
  gap=Math.min(gap,actorGap(g,other))
 }
 for(const b of g.actors||[])add(b,b.width,b.length)
 for(const o of g.life.encounters)if(!o.clear)for(const p of members(o))add({...p,type:o.kind},p.radius,p.radius)
 for(const b of g.cars)add(b,b.motorcycle?.34:.94,b.motorcycle?1:2.1)
 for(const b of g.folks)add(b,.27,b.activity==='bike'?.9:.31)
 for(const b of g.community||[])add(b,b.width||(['child','person','bike','dog'].includes(b.type)?.27:0),b.length||.35)
 return {cue:g.roam?.active?.sequence?.signal,time:g.elapsed,x:g.x,z:g.z,h:g.h,v:g.v,brake:!!brake,objects,gap:Math.max(0,gap),bumps:g.bumps}
}
export function summarize(track){
 const start=track[0],end=track.at(-1),brake=track.find(f=>f.brake)
 const hit=track.find(f=>f.bumps>start.bumps)
 return {contact:!!hit,brake:brake?brake.time-start.time:null,
  speed:hit?track[Math.max(0,track.indexOf(hit)-1)].v:end.v,
  gap:hit?0:Math.min(...track.map(f=>f.gap))}
}
export function retry(run){
 const g=structuredClone(run.state)
 // An encounter can have been generated after the rewind point. Preserve the
 // original place and time even if the new driver slows down before it appears.
 if(run.plan&&!g.roam.active)g.roam.locked=structuredClone(run.plan)
 if(!g.roam.active)g.roam.wait=Infinity
 return g
}
export function recorder(g){
 const ring=[],track=[]
 let next=g.elapsed,plan=null,latest=null
 function tick(input,dt){
  const r=g.roam,e=r.active,bumps=g.bumps,near=r.near
  if(g.elapsed>=next-1e-7){
   ring.push({state:snapshot(g),point:sample(g,input.brake)});next+=.1
   if(ring.length>52)ring.shift()
  }
  driveStep(g,input,dt,()=>{
   plan=structuredClone({event:r.active,props:g.life.encounters,state:r.state,recent:r.recent})
  })
  const hit=g.bumps>bumps,close=r.near>near,finished=e&&!r.active
  if(hit||close||!track.length||g.elapsed-track.at(-1).time>=.0999||!!input.brake!==track.at(-1).brake){
   track.push(sample(g,input.brake))
   while(track.length&&track[0].time<g.elapsed-5.2)track.shift()
  }
  if(hit||close){
   const {state,point}=ring.find(s=>s.state.elapsed>=g.elapsed-5-.00001)||ring[0]
   latest={state,track:[point,...track.filter(f=>f.time>state.elapsed)],end:g.elapsed,plan:e&&plan?.event.start===e.start?plan:null}
  }
  if(finished||hit){
   const species=g.life.impact?.species
   const skill=hit&&species?skillFor(species)||(['pedestrian','child'].includes(species)?'crossing':'space'):
    skillFor(e?.id)||(hit&&g.life.impact?.traffic?'space':null)
   if(skill&&(hit||close||!e?.quiet&&e?.moving&&e.min<8))return {skill,result:hit?'contact':close?'close':'clear'}
  }
 }
 return {tick,get latest(){return latest}}
}

// A short drill keeps its own complete trace. It never replaces the ongoing drive.
export function attempt(g){
 const state=snapshot(g),track=[sample(g,false)]
 let hitAt
 return {state,track,get hitAt(){return hitAt},
  tick(input,dt){
   driveStep(g,input,dt)
   if(g.bumps>state.bumps)hitAt??=g.elapsed
   if(g.elapsed-track.at(-1).time>=.055||!!input.brake!==track.at(-1).brake||hitAt===g.elapsed)
    track.push(sample(g,input.brake))
  },
  finish(){
   if(track.at(-1).time!==g.elapsed)track.push(sample(g,g.life.pedal))
   return {state,track,end:g.elapsed}
  }}
}

// Unprompted follow-through. Keep the same skill, change the road, traffic
// and light. No prediction freeze or steering assistance in this trial.
const destinations={animals:['BC','HL'],crossing:['AB','SF'],space:['WA','PN'],debris:['HL','AB']}
export function transferDrive(skill,from,serial=0){
 const routes=destinations[skill]||destinations.space
 const edge=routes.find(id=>edges[id].road!==edges[from]?.road&&id===routes[serial%2])||
  routes.find(id=>edges[id].road!==edges[from]?.road)
 const g=newDrive(.345+serial%5*.1)
 put(g,edges[edge],90+serial%3*18)
 g.cars=[];g.v=12+serial%3;g.life.season=serial%3
 Object.assign(g.life.days,{offset:0,weatherSeed:0,auto:false})
 g.roam.active={id:'chain-'+skill,site:g.u+69+serial%3*3,edge,u:g.u,v:g.v,delay:0,start:0,r:.46,min:Infinity,quiet:false}
 g.actors=cascade(g,g.roam.active,0)
 g.roam.wait=Infinity;g.roam.seen=1
 return {g,skill,road:edges[edge].road.name,weather:[4,6,1][serial%3]}
}

export function transferResult(run){
 const {contact,brake,gap}=summarize(run.track)
 const cue=run.track.find(f=>f.cue!=null)?.cue
 const response=brake==null||cue==null?null:brake-cue
 const ready=cue!=null&&run.track.some(f=>f.time>=cue&&(f.brake||f.v<1))
 const result=contact?'contact':gap<1.1?'close':!ready?'miss':'clear'
 const timing=response==null?'No timed brake input.':response<0?'Braking began before the first cue.':
  'Brake input began '+response.toFixed(2)+' s after the first cue.'
 return {result,timing,gap}
}
