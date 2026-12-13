import test from 'node:test'
import assert from 'node:assert/strict'
import {yard,yardStep} from '../experiments/slideways-open-road/maneuvers.mjs'
import {fleet} from '../experiments/slideways-open-road/town.mjs'
import {feedback} from '../experiments/slideways-open-road/consequence.mjs'
import {readFileSync} from 'node:fs'

const tick=(g,input)=>yardStep(g,input,1/90)
const scenarios=['shopper','cart','family','opposite','through','ball','double']
function run(seed,wait,vehicle='sedan'){
 const g=yard('market',seed,vehicle)
 for(let n=0;n<1500&&!g.school.done;n++){
  const pause=wait&&n>=48&&n<810
  const stop=g.z-g.yard.origin.z+g.v*g.v/11.6>=6.98
  tick(g,{reverse:!pause&&!stop,brake:pause||stop,mirror:n<60,look:n<25?-1.8:n<48?1.8:0})
 }
 assert.ok(g.school.done)
 return g
}
for(const [j,name] of scenarios.entries()){
 test('market · '+name+' gives time to stop from both directions',()=>{
  for(const f of [.01,.49,.51,.99]){
   const seed=(j+f)/7,g=run(seed,true),s=g.school
   assert.equal(s.market.kind,name)
   assert.equal(s.event.result,'Clear')
   assert.ok(s.left&&s.right&&s.mirrors)
   assert.ok(s.market.waited)
   assert.equal(g.bumps,0)
   assert.ok(s.frames.every(f=>f.actors.every(b=>Number.isFinite(b.x+b.z+b.h))))
   const bad=run(seed,false)
   assert.equal(bad.school.event.result,'Review')
   assert.equal(bad.bumps,1)
   assert.ok(bad.school.event.hitAt>1.4)
   assert.ok(bad.school.frames.some(f=>f.life.impact))
   if(bad.life.impact.serious){
    assert.ok(bad.school.event.end-bad.school.event.hitAt>=4.2)
    assert.equal(feedback(bad.life.impact)[2],s.market.tip)
   }
  }
 })
}
test('market · parked driver can check before moving',()=>{
 const g=yard('market',.48,'sedan')
 for(let n=0;n<1000;n++)tick(g,{mirror:true,brake:true})
 assert.equal(g.school.market.start,undefined)
 assert.equal(g.z,g.yard.origin.z)
 assert.ok(g.actors.every(a=>!a.reverse))
 tick(g,{reverse:true});tick(g,{reverse:true})
 for(let n=0;n<60;n++)tick(g,{brake:true})
 assert.ok(g.actors.some(a=>a.reverse))
})
test('market · a ball leads the child and retry preserves the encounter',()=>{
 const a=run(5.4/7,false),b=run(5.4/7,false)
 assert.equal(a.life.impact.species,'child')
 const time=type=>a.school.frames.find(f=>f.actors.some(p=>p.type===type&&Math.abs(p.x-f.x)<1.3)).time
 assert.ok(time('ball')<time('child'))
 assert.deepEqual(a.school.market,b.school.market)
 assert.equal(a.school.event.hitAt,b.school.event.hitAt)
})
test('market · each available vehicle fits between both vans',()=>{
 for(const vehicle of Object.keys(fleet))assert.equal(run(.49,true,vehicle).school.event.result,'Clear')
})
test('market · the school and direct startup paths use the same exercise',()=>{
 const read=f=>readFileSync(new URL('../experiments/slideways-open-road/'+f,import.meta.url),'utf8')
 assert.ok(read('index.html').includes('drive.html?mode=market'))
 assert.ok(read('drive.html').includes('id="parkRoad"'))
 assert.ok(read('main.mjs').includes("if(entry==='market')parkRoad()"))
})
