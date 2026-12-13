import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3,Vector3} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {creature} from '../experiments/slideways-open-road/wild.mjs'

const pose={x:0,z:0,h:0,scale:1,phase:1,moving:true}
for(const kind of ['squirrel','duck','dog','deer','raccoon','opossum','armadillo','cow','cat','rabbit','turtle','frog']){
 test(kind+' has finite geometry and independent poses',()=>{
  const a=new Group(),b=new Group(),move=creature(a,kind),other=creature(b,kind)
  other(pose,0)
  move({...pose,flightPose:{pitch:.54,roll:.8},lift:2},1)
  assert.equal(a.children[0].rotation.x,.54)
  assert.equal(b.children[0].rotation.x,0)
  move(pose,0)
  assert.deepEqual(new Box3().setFromObject(a,true),new Box3().setFromObject(b,true))
  let meshes=0
  a.traverse(o=>{
   if(!o.isMesh)return
   meshes++
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
   assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))
  })
  assert.ok(meshes>0&&meshes<=14)
 })
}
test('squirrel shin retains width above the paw while the knee bends',()=>{
 const root=new Group(),move=creature(root,'squirrel')
 const knee=root.getObjectByName('knee')
 move(pose,0)
 const pos=knee.children[0].geometry.attributes.position,shin=new Box3()
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>-.085)shin.expandByPoint(new Vector3().fromBufferAttribute(pos,i))
 assert.ok(shin.getSize(new Vector3()).x>.05)
 assert.ok(Math.abs(knee.rotation.x)>.4)
 move({...pose,moving:false},1)
 assert.equal(Math.abs(knee.rotation.x),0)
})
