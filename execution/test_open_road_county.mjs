import test from 'node:test'
import assert from 'node:assert/strict'
import {create,put,simulate,nearby,saveTrip,restoreTrip} from '../experiments/slideways-open-road/town.mjs'
import {edges,point,project,plan,signalAhead,dist,shift} from '../experiments/slideways-open-road/network.mjs'
import {enable,incident,members,roadUsers} from '../experiments/slideways-open-road/living.mjs'
import {stops,sections,landmark,trails} from '../experiments/slideways-open-road/county.mjs'
import {vergeLife,wildlife} from '../experiments/slideways-open-road/wild.mjs'
import {outside,enter,walk,offers} from '../experiments/slideways-open-road/visit.mjs'
import {Scene} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'

function start(edge,u,job='free'){
 const g=create(job,.4)
 enable(g);put(g,edges[edge],u);return g
}
test('county road projection follows bends in both directions',()=>{
 for(const e of Object.values(edges).filter(e=>e.road.zone)){
  for(let u=1;u<e.len;u+=9){
   const p=project(e,point(e,u,2.15),u-.3)
   assert.ok(Math.abs(p.s-u)<.016,e.id+' at '+u)
   assert.ok(Math.abs(p.d-2.15)<.01)
  }
 }
})
test('a local set of road sections covers each county stop',()=>{
 assert.equal(stops.length,6)
 for(const p of stops){
  const visible=sections().filter(c=>dist(c.pos,p)<517)
  assert.ok(visible.length<20)
  assert.ok(visible.some(c=>c.e.id===p.road&&c.start<=p.s&&c.end>p.s))
 }
})
for(const p of stops)test('walk to the story at '+p.name,()=>{
 const g=start(p.road,p.s)
 outside(g);enter(g);assert.equal(g.inside,p.id);assert.ok(offers(g).length)
 outside(g)
 for(const offset of [[4.4,0],[4.4,18],[21,18]]){
  const target=shift(p,...offset)
  g.walk.h=Math.atan2(target.x-g.walk.x,g.walk.z-target.z)
  for(let i=0;i<600&&dist(g.walk,target)>.05;i++)walk(g,{step:1,side:0,turn:0},1/90)
 }
 assert.ok(dist(g.walk,landmark(p))<.1)
 assert.ok(restoreTrip(saveTrip(g,1,true,false)).g.life.memories.includes(trails[p.id][0]))
})
test('deer lift their heads when the car approaches',()=>{
 const g=start('BC',367)
 function grazing(view){
  const herd=[]
  vergeLife(g,view,(k,i,p)=>{if(k==='deer')herd.push(p.graze)})
  return herd
 }
 assert.deepEqual(grazing(point(edges.BC,310)),[true,true])
 assert.deepEqual(grazing(g),[false,false])
})
test('county incidents update their meshes through clearance',()=>{
 const g=start('WA',224),scene=new Scene(),draw=wildlife(scene)
 for(const o of g.life.encounters.filter(o=>edges[o.edge].road.zone)){
  for(const t of [-1,1,4,9,15]){
   o.t=t;draw(g,o)
   assert.ok(members(o).every(p=>Number.isFinite(p.x)))
  }
 }
})
test('a driver slows for a reversing car',()=>{
 const g=start('WA',430),a=g.cars[20]
 Object.assign(a,point(edges.WA,513,2.15),{u:513,v:10,service:null})
 const car=incident('reverse','WA',525)
 car.t=4;g.life.encounters=[car]
 assert.ok(roadUsers(g).length)
 for(let i=0;i<70;i++)simulate(g,{},1/90)
 assert.ok(a.v<6)
})
test('nail strip punctures a tire at speed',()=>{
 const g=start('GI',710)
 g.v=14;g.life.encounters=[incident('nails','GI',711)]
 for(let i=0;i<15;i++)simulate(g,{},1/90)
 assert.ok(g.life.flat)
})
for(const wet of [false,true])for(const job of ['gazette','timber'])test(job+(wet?' wet':' dry'),()=>{
 const g=job==='gazette'?start('WA',216,job):start('BC',728,job)
 for(let i=0;i<30000&&g.leg<2;i++){
  const signal=signalAhead(g)
  const stop=signal.gap>0&&['red','amber'].includes(signal.color)?signal.gap:Infinity
  const brake=Math.min(plan(g).distance,stop,nearby(g)-4.5)<g.v*g.v/(wet?8:13)+1
  simulate(g,{gas:g.v<17&&!brake,brake,wet},1/90)
 }
 assert.equal(g.leg,2)
 assert.equal(g.bumps,0)
})
