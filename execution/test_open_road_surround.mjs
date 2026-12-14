import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,surround,cycleState,tracks,viewport,viewFan} from '../experiments/slideways-open-road/surround.mjs'
import {coverage,vehicles,setupStation,move,stations} from '../experiments/slideways-open-road/field-school.mjs'
import {shift} from '../experiments/slideways-open-road/network.mjs'
import {matches} from '../experiments/slideways-open-road/mode-guide.mjs'

for(const vehicle of vehicles){
 test(vehicle+' · mirrors, blind spot, shoulder, windshield',()=>{
  const g=surround('cyclist',vehicle)
  g.life.aspect=16/9
  g.surround.autoPause=true
  assert.equal(cycleState(g),'mirror')
  for(let i=0;i<500;i++)advance(g,{},1/90)
  assert.equal(g.surround.frozen,true)
  assert.equal(cycleState(g),'hidden')
  const z=g.actors[0].z
  assert.ok(z-g.z<.5)
  for(const uk of [false,true]){
   const key=uk?'Q':'E'
   const angle=(uk?-1:1)*(key==='Q'?-1:1)*2.02
   g.life.look=angle
   advance(g,{},.1)
   assert.equal(g.actors[0].z,z)
   assert.equal(cycleState(g),'shoulder')
  }
  g.life.look=0;g.surround.frozen=false
  for(let i=0;i<330;i++)advance(g,{},1/90)
  assert.equal(cycleState(g),'front')
  for(let i=0;i<240;i++)advance(g,{},1/90)
  assert.equal(g.surround.frozen,false)
  advance(g,{gas:true},.05)
  assert.ok(g.v>0)
 })
 test(vehicle+' · reverse, brake and park with live camera',()=>{
  const g=surround('parking',vehicle)
  g.life.aspect=1.6
  for(let i=0;i<550&&!g.school.done;i++){
   const reverse=g.z-g.yard.origin.z<5.39
   advance(g,{reverse,brake:!reverse},1/90)
   assert.equal(g.actors.filter(b=>b.type==='car').length,4)
   for(const side of [-1,0,1])assert.ok(coverage(g,side).points.every(p=>Number.isFinite(p.x+p.z)))
  }
  assert.ok(g.surround.parked)
  assert.equal(g.surround.frozen,false)
  advance(g,{gas:true},.05)
  assert.ok(g.v>0)
  assert.ok(viewFan(g).every(p=>Number.isFinite(p.x+p.z)))
  assert.equal(g.school.frames.length,0)
 })
}
test('swept paths follow both bumper corners during a turn',()=>{
 for(const reverse of [true,false])for(const sign of [-1,1]){
  const g=surround('parking','sedan')
  g.steer=sign*.63;g.v=reverse?-1:1
  const paths=tracks(g,reverse)
  const dt=.1
  for(let j=1;j<=12;j++){
   g.v=reverse?-.8:.8
   advance(g,{gas:!reverse,reverse,turn:sign},dt)
   for(const [i,x] of [-.96,.96].entries()){
    const p=shift(g,x,(reverse?-1:1)*g.bodyLength/2)
    const q=paths[i][j]
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1e-6)
   }
  }
 }
})
test('inset fits beside mirrors on desktop',()=>{
 for(const [w,h] of [[1280,720],[1440,900],[1920,1080]]){
  const f=viewport(w,h)
  assert.ok(f.x+f.width<.88*w)
  assert.ok(f.y>130)
  assert.ok(f.x>.52*w)
 }
})
test('families can find 360 view by camera or topic',()=>{
 for(const q of ['backup camera','top down','360','birds eye','surround'])assert.equal(matches(q)[0].id,'surroundLab')
})

for(const vehicle of vehicles){
 for(const id of ['parking','cyclist',...Object.keys(stations)]){
  test(vehicle+' · '+id+' accepts immediate forward and reverse input',()=>{
   for(const reverse of [false,true]){
    const g=stations[id]?setupStation(id,vehicle):surround(id,vehicle)
    const tick=stations[id]?move:advance
    const z=g.z
    for(let i=0;i<45;i++)tick(g,{gas:!reverse,reverse,turn:.3},1/90)
    assert.ok((reverse?g.z-z:z-g.z)>.2)
    assert.ok(Math.abs(g.h)>.005)
    if(g.focusActor)assert.ok(g.actors.includes(g.yard.subject))
    for(let i=0;i<22;i++)tick(g,{brake:true},1/90)
    assert.equal(g.v,0)
   }
  })
 }
}
test('a cyclist passes in world coordinates and the car remains drivable after waiting',()=>{
 const g=surround('cyclist','sedan')
 const start=g.z
 for(let i=0;i<90;i++)advance(g,{gas:true},1/90)
 assert.ok(g.z<start-.9)
 assert.ok(Math.abs(g.yard.subject.z-start-6.3)<1e-6)
 for(let i=0;i<11000;i++)advance(g,{brake:true},1/90)
 assert.equal(g.surround.frozen,false)
 assert.equal(g.yard.subject,null)
 assert.equal(g.school.done,false)
 const stopped=g.z
 for(let i=0;i<90;i++)advance(g,{gas:true},1/90)
 assert.ok(g.z<stopped-.9)
})
test('no automatic stop at the first blind spot or the old finish line',()=>{
 const g=surround('cyclist','sedan')
 for(let i=0;i<900;i++)advance(g,{},1/90)
 assert.ok(g.yard.subject.z<g.z-8)
 assert.equal(g.surround.frozen,false)
 advance(g,{gas:true},1/90)
 assert.ok(g.v>0)
})
