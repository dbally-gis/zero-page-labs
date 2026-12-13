import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reference,trip,castAt,manualStep,place,duration} from '../experiments/slideways-open-road/cedar-route.mjs'
import {castModels} from '../experiments/slideways-open-road/cedar-models.mjs'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'

test('Cedar comparison page has one visible page heading',()=>{
 const html=readFileSync(new URL('../experiments/slideways-open-road/cedar.html',import.meta.url),'utf8')
 assert.equal(html.match(/<h1\b/gi)?.length,1)
 assert.match(html,/<h1>Cedar County<\/h1>/)
})
test('Cedar route matches across tiers and backward seeks',()=>{
 const g=trip()
 for(const time of [0,5,21.5,59.25,90,54,56,60,5]){
  const state=reference(time)
  const frames=[0,1,2].map(tier=>{
   g.treatment=tier
   const {x,z,h,v,actors}=place(g,time,state)
   return {x,z,h,v,actors}
  })
  assert.deepEqual(frames[0],frames[1]);assert.deepEqual(frames[1],frames[2])
 }
})
test('90-second guided run holds short of the library crossing without contacts',()=>{
 assert.equal(duration,90)
 let last=25
 for(let i=0;i<=duration*30;i++){
  const t=i/30,s=reference(t)
  assert.ok(s.x>=last-1e-6);last=s.x
  assert.equal(manualStep(s,t,{turn:0},0).contact,undefined)
  if(t>=59&&t<=63)assert.equal(s.v,0)
 }
 assert.equal(last,689)
})
function replay(brake){
 let s=reference(54)
 for(let i=0;i<20*90;i++){
  const t=54+i/90
  s=manualStep(s,t,{turn:0,brake:brake&&t>56&&t<63},1/90)
  if(s.contact)break
 }
 return s
}
test('the same approach rewards waiting for the crossing',()=>{
 assert.equal(replay(false).contact,'Pedestrian')
 const clear=replay(true)
 assert.equal(clear.contact,undefined)
 assert.ok(clear.x>510)
})
test('oncoming driver dips toward a phone before drifting over the centerline',()=>{
 const phone=t=>castAt(t)[0]
 assert.ok(phone(19.5).dip>.9&&phone(19.5).d< -1)
 assert.ok(phone(22).d>-.96)
 assert.equal(phone(24).dip,0)
})
test('cinematic cast is pooled and hidden when returning to the original renderer',()=>{
 const scene=new T.Scene(),render=castModels(scene),g=trip()
 for(let j=0;j<2;j++)for(let t=0;t<=90;t++){
  place(g,t,reference(t))
  assert.ok(render(g,true).actors.every(a=>a.type==='dog'))
 }
 assert.equal(scene.children.length,7)
 assert.equal(render(g,false),g)
 assert.ok(scene.children.every(m=>!m.visible))
})

import {pavement} from '../experiments/slideways-open-road/cedar-study.mjs'
import {streetscape,riderAt} from '../experiments/slideways-open-road/cedar-detail.mjs'
test('pavement is repeatable with independently varying relief and sparse repairs',()=>{
 const a=pavement(128)
 assert.deepEqual(a,pavement(128))
 for(const channel of [0,1,2])assert.ok(new Set(a.filter((_,i)=>i%4===channel)).size>180)
 const repaired=a.filter((v,i)=>i%4===3&&v).length
 assert.ok(repaired>50&&repaired<128*128*.05)
})
test('detail batches switch back to Cinema without accumulating geometry',()=>{
 const scene=new T.Scene(),render=streetscape(scene)
 for(const treatment of [0,2,1,2,0]){
  render({treatment})
  assert.deepEqual(scene.children.map(o=>o.visible),[treatment>0,treatment===2])
  assert.equal(scene.children.length,2)
  for(const group of scene.children){
   const mesh=group.children[0]
   assert.ok(mesh.count>100)
   assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  }
 }
})
test('cyclist passes outside the drivable area after the crossing',()=>{
 assert.equal(riderAt(76).x-reference(76).x,11)
 for(let t=0;t<=90;t+=.25)assert.ok(riderAt(t).z<134)
})
