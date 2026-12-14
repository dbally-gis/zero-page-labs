import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {roads,setup,position,advance,contact,blocks,travel} from '../experiments/slideways-open-road/habitat-route.mjs'
import {district,tile} from '../experiments/slideways-open-road/habitat-kit.mjs'
import {edges} from '../experiments/slideways-open-road/network.mjs'

const res=Object.fromEntries(['bark','signs','floor','leaves','boards','standard'].map(k=>[k,new T.MeshBasicMaterial()]))
function vertices(group){
 let total=0
 group.traverse(m=>{
  if(!m.geometry)return
  const {attributes:{position},index}=m.geometry
  assert.ok(position.array.every(Number.isFinite))
  if(index)assert.ok(index.array.every(n=>n<position.count))
  if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))
  total+=position.count*(m.count??1)
 })
 return total
}
for(const road of roads){
 test(road.title+' keeps the same pose and actors after seeking across looks',()=>{
  const g=setup()
  function snap(tier){
   g.treatment=tier
   position(g,road,10.05)
   return [g.x,g.z,g.h,g.v,g.actors]
  }
  const a=snap(0)
  for(let i=0;i<=200;i++){
   position(g,road,i/10)
   assert.ok(!contact(g),road.title+' guided contact '+i)
   assert.ok(g.u<=edges[road.edge].len)
  }
  assert.deepEqual(snap(2),a)
  assert.deepEqual(snap(1),a)
 })
 test(road.title+' streams a bounded set of finite meshes',()=>{
  const len=edges[road.edge].len
  let buildings=0
  for(let t=0;t<=20;t++){
   const u=road.start+travel(t).distance,parts=blocks(u,len)
   assert.ok(parts.length<=9)
   assert.ok(parts.some(b=>b.i===Math.floor(u/40)&&b.level===0))
   if(t%5)continue
   for(const {i,level} of parts){
    assert.ok(i>=0&&i*40<len)
    vertices(tile(road,i,level,t===5,res))
    buildings+=vertices(district(road,i,level,res))
   }
  }
  assert.ok(buildings>0)
 })
 if(road.id!=='spray')test(road.title+' cruise reaches the hazard and early braking avoids contact',()=>{
  function drive(brake){
   const g=setup()
   let m={...travel(0),d:2.15,steer:0}
   for(let i=1;i<=1800;i++){
    m=advance(m,new Set(brake&&i>=720?['ArrowDown']:[]),1/90)
    if(contact(position(g,road,i/90,m)))return true
   }
   return false
  }
  assert.equal(drive(false),true)
  assert.equal(drive(true),false)
 })
}
test('distant forest simplifies the foreground plant geometry',()=>{
 const count=level=>vertices(tile(roads[0],5,level,false,res))
 assert.ok(count(0)>count(1))
 assert.ok(count(1)>count(2))
})
