import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {newDrive,pool,driveStep,blackbirdPreview} from '../experiments/slideways-open-road/anything.mjs'
import {blackbirds,flight,flockPlan} from '../experiments/slideways-open-road/blackbirds.mjs'
import {put} from '../experiments/slideways-open-road/town.mjs'
import {edges} from '../experiments/slideways-open-road/network.mjs'
test('daytime swarm is weighted toward open country and avoids severe visibility loss',()=>{
 const g=newDrive()
 for(const id of ['GI','BC','WP','AB','WA']){
  g.edge=id
  assert.ok(pool(g,{}).includes('blackbirds'))
  for(const key of ['storm','night','fog'])assert.ok(!pool(g,{[key]:true}).includes('blackbirds'))
 }
 g.edge='JI'
 assert.ok(!pool(g,{}).includes('blackbirds'))
})
test('flock waits for approach, then clears without damage or a false close call',()=>{
 const g=newDrive(.1)
 put(g,edges.WP,40)
 g.cars=[];g.assist=1
 g.roam.active={id:'blackbirds',edge:g.edge,site:94,start:0,r:.22,min:Infinity}
 for(let i=0;i<270;i++)driveStep(g,{},1/90)
 assert.ok(!g.flock)
 g.v=12
 for(let i=0;i<810;i++)driveStep(g,{gas:g.v<12},1/90)
 assert.ok(g.history.some(f=>f.flock))
 assert.ok(!g.flock)
 assert.equal(g.bumps,0)
 assert.equal(g.roam.near,0)
 assert.equal(g.roam.log[0].label,'Blackbird eruption')
})
test('waves launch on both sides and rise over the roadway',()=>{
 for(const side of [-1,1]){
  const plan=flockPlan(side<0?.26:.75)
  assert.ok(plan.length>=104&&plan.length<=141)
  for(const bird of plan){
   const pose=t=>flight(bird,{side,site:160},t)
   assert.ok(side*pose(0).d>5)
   assert.ok(side*pose(3.5).d<0)
   assert.ok(pose(3.5).h>4)
  }
 }
})
test('scrubbing the clip reproduces the same bird mesh and restores a clear road',()=>{
 const clip=blackbirdPreview(),scene=new Scene(),draw=blackbirds(scene)
 const mesh=scene.children[0],f=clip.find(g=>g.elapsed>=3.7)
 assert.ok(f.flock)
 draw(f)
 assert.ok(mesh.visible)
 const attr=mesh.geometry.attributes.position
 assert.ok(mesh.geometry.drawRange.count<=attr.count)
 assert.ok(attr.array.every(Number.isFinite))
 const snapshot=attr.array.slice()
 draw(clip.at(-1));assert.ok(!mesh.visible)
 draw(f);assert.deepEqual(attr.array,snapshot)
})
