import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {edges,roads,places,exits} from '../experiments/slideways-open-road/network.mjs'
import {sections,stream} from '../experiments/slideways-open-road/county-habitat.mjs'
import {reserved} from '../experiments/slideways-open-road/habitat-kit.mjs'

test('all county addresses use the same nearby scenery in either direction',()=>{
 assert.equal(roads.length,20)
 for(const road of roads){
  const id=road.a+road.b
  const reverse=Object.values(edges).find(e=>e.road===road&&e.rev)
  for(let u=2;u<road.len;u+=29){
   const near=items=>items.filter(p=>p.edge===id&&Math.abs(p.i*40+20-u)<70)
   const forward=near(sections(id,u))
   assert.ok(forward.length>0)
   assert.deepEqual(near(sections(reverse.id,road.len-u)),forward)
  }
 }
})
test('preload adjoining streets without duplicates at junctions',()=>{
 for(const e of Object.values(edges)){
  const parts=sections(e.id,e.len-20)
  assert.equal(new Set(parts.map(p=>p.edge+'/'+p.i)).size,parts.length)
  for(const link of exits[e.to]){
   const id=link.road.a+link.road.b
   assert.ok(parts.some(p=>p.edge===id))
  }
 }
})
test('destinations reserve space on the approach side',()=>{
 for(const place of Object.values(places))assert.ok(reserved(edges[place.road],place.s,1),place.id)
})
test('travel releases scenery buffers and keeps shared resources reusable',()=>{
 const scene=new T.Scene()
 const res=Object.fromEntries(['bark','signs','floor','leaves','boards','standard'].map(k=>[k,new T.MeshBasicMaterial()]))
 const update=stream(scene,res)
 let count=0,disposed=0
 const tracked=new Set()
 for(const e of Object.values(edges)){
  const parts=sections(e.id,e.len*.4)
  update(parts,e.rev)
  assert.equal(scene.children.length,parts.length*2)
  assert.ok(scene.children.some(c=>c.children.length),e.id)
  for(const group of scene.children)for(const obj of group.children){
   const target=obj.isInstancedMesh?obj:obj.geometry
   if(tracked.has(target))continue
   tracked.add(target)
   count++
   target.addEventListener('dispose',()=>disposed++)
  }
  const original=scene.children[0]
  update(parts,e.rev)
  assert.equal(scene.children[0],original)
 }
 update([],false)
 assert.equal(scene.children.length,0)
 assert.ok(count>100)
 assert.equal(disposed,count)
})
