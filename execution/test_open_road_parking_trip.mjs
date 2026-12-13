import test from 'node:test'
import assert from 'node:assert/strict'
import {locations} from '../experiments/slideways-open-road/parking-trip.mjs'
import {yardView} from '../experiments/slideways-open-road/yard-view.mjs'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {yard,yardStep} from '../experiments/slideways-open-road/maneuvers.mjs'
function drive(seed,equipped=true){
 const g=yard('lot',seed,'sedan',{equipped}),s=g.school,t=s.lot
 let a=0,last='',wait=0,merge=false
 for(let n=0;n<7000&&!s.done;n++){
  let {v,x,z,h}=g; x-=g.yard.origin.x;z-=g.yard.origin.z
  const stop=v*v/11.6
  if(last!==t.phase){last=t.phase;a=s.time}
  let i={}
  switch(t.phase){
   case 'enter':
    if(z<23.9&&!wait)wait=s.time+10
    i=wait>s.time||z-stop<.12?{brake:true}:{gas:true};break
   case 'reverse':{
    const age=s.time-a
    i=age<1?{look:age<.45?-1.8:1.8,mirror:true}:age>1.4&&age<9||z+stop>10?{brake:true}:{reverse:true}
    break}
   case 'aisle':
   case 'exit':
    if(x+stop>=18.55&&!merge){
     i.brake=true
     if(t.stop&&g.actors.find(b=>b.id==='road1').z-g.yard.origin.z>10)merge=true
    }else i.gas=true
    i.turn=merge?Number(x>20.55&&h<2.94):Number(h<1.39)
    break
   case 'merge':i={gas:true,turn:Number(h>0&&h<2.94)};break
  }
  yardStep(g,i,1/90)
 }
 return g
}
const step=(g,input={},n=1)=>{for(let j=0;j<n;j++)yardStep(g,input,1/90)}
for(let j=0;j<8;j++){
 const seed=(j+.5)/8
 test('Parking trip · full manual route through '+yard('lot',seed,'sedan').school.market.name,()=>{
  const g=drive(seed),s=g.school,t=s.lot
  assert.equal(s.event.reason,'Trip complete')
  assert.equal(s.event.result,'Clear')
  assert.ok(t.stop)
  assert.deepEqual([...new Set(s.frames.map(f=>f.lotPhase))],['enter','visit','reverse','aisle','exit','merge'])
  assert.notEqual(s.frames[0].yard,s.frames.at(-1).yard)
  assert.ok(s.frames.some(f=>f.backCamera))
  assert.equal(s.frames.at(-1).backCamera,false)
  assert.ok(t.notes.some(n=>n.msg.includes('Both sides')))
  assert.ok(s.frames.some(f=>f.actors.some(b=>b.id===t.focus)))
 })
}
test('Parking trip · mirrors only omits electronic aids',()=>{
 const g=drive(.0625,false)
 assert.equal(g.school.event.result,'Clear')
 assert.ok(!g.school.frames.some(f=>f.backCamera||f.alert))
 assert.equal(g.school.lot.child.id,'back-child')
})
test('Parking trip · crossing warning preserves side and recorded position',()=>{
 const g=drive(.0625),frames=g.school.frames
 const f=frames.find(p=>p.alert?.cross)
 assert.ok(f)
 const actor=f.actors.find(b=>b.id==='back-child')
 assert.equal(f.alert.side,Math.sign(actor.x-f.x))
 assert.ok(!frames.at(-1).actors.includes(actor))
})
test('Parking trip · retry reproduces a collision with the passing car',()=>{
 const run=()=>{const g=yard('lot',.3125,'sedan');step(g,{gas:true},1000);return g.school}
 const a=run(),b=run()
 assert.equal(a.lot.contact,'pass')
 assert.equal(a.event.hitAt,b.event.hitAt)
 assert.equal(a.event.result,'Review')
})
test('Parking trip · no countdown while observing',()=>{
 const g=yard('lot',.25,'sedan')
 step(g,{},11000)
 assert.equal(g.school.done,false)
 assert.equal(g.school.lot.entry,undefined)
})
test('Parking trip · a competitor occupies one bay without rewriting earlier frames',()=>{
 const g=yard('lot',.9375,'sedan')
 step(g,{gas:true},190);step(g,{brake:true},1500)
 assert.equal(g.yard.bays.length,2)
 assert.equal(g.school.frames[0].yard.bays.length,3)
})
test('Parking trip · crossing the stop line without stopping earns review',()=>{
 const g=yard('lot',.13,'sedan')
 g.school.lot.phase='exit'
 Object.assign(g,{x:g.yard.origin.x+20.8,z:g.yard.origin.z+8,h:Math.PI/2,v:1})
 step(g)
 assert.equal(g.school.lot.phase,'merge')
 Object.assign(g,{x:g.yard.origin.x+24,z:g.yard.origin.z+17,h:Math.PI})
 step(g)
 assert.equal(g.school.event.result,'Review')
 assert.match(g.school.event.reason,/Missed stop/)
})
test('Parking trip · each of the three parking bays accepts the sedan',()=>{
 for(const x of [-11.4,0,11.4]){
  const g=yard('lot',.2,'sedan')
  g.x+=x;g.z=g.yard.origin.z
  step(g,{brake:true},400)
  assert.equal(g.school.lot.phase,'reverse')
  assert.ok(Math.abs(g.school.lot.bay-x)<.01)
 }
})
test('Parking trip · six sites render with stable geometry',()=>{
 const scene=new T.Scene()
 const draw=yardView(scene,(parent,x,y,z,w,h,l)=>{
  const m=new T.Mesh();m.position.set(x,y,z);m.scale.set(w,h,l);parent.add(m);return m
 })
 for(const [site,[name]] of locations.entries()){
  const g=yard('lot',.4,'sedan',{site})
  assert.equal(g.sessionLabel,name)
  draw(g.yard);draw(g.yard,true)
  scene.updateMatrixWorld()
  scene.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)))
 }
})
test('Parking trip · night restaurant and winter market keep their conditions',()=>{
 const dinner=yard('lot',.8125,'sedan')
 assert.equal(dinner.school.lot.weather,3)
 const winter=yard('lot',.92,'sedan')
 assert.equal(winter.life.season,3)
 assert.equal(winter.life.flurries,true)
})
test('Parking trip · a stopped car blocks the pedestrian until the car moves',()=>{
 const g=yard('lot',.1875,'sedan')
 g.z=g.yard.origin.z+8
 step(g,{},220)
 const walker=()=>g.actors.find(b=>b.id==='phone')
 const before=walker().x
 step(g,{},90)
 assert.equal(walker().x,before)
 g.z=g.yard.origin.z+23
 step(g,{},9)
 assert.ok(Math.abs(walker().x-before)>.1&&Math.abs(walker().x-before)<.2)
})
test('Parking trip · no shoulder selections do not earn a scan',()=>{
 const g=yard('lot',.3,'sedan')
 g.z=g.yard.origin.z
 step(g,{brake:true},400);step(g,{reverse:true},10)
 assert.match(g.school.lot.notes.at(-1).msg,/no view input for left, right, mirrors/)
})
