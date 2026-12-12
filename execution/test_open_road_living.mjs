import test from 'node:test'
import assert from 'node:assert/strict'
import {create,simulate,saveTrip,restoreTrip,put,nearby} from '../experiments/slideways-open-road/town.mjs'
import {practice} from '../experiments/slideways-open-road/activities.mjs'
import {drills,enable,members,roadUsers,grade} from '../experiments/slideways-open-road/living.mjs'
import {edges,places,point,plan,signalAhead} from '../experiments/slideways-open-road/network.mjs'
import {outside,enter,offers,walk} from '../experiments/slideways-open-road/visit.mjs'
function tick(g,seconds,input={}){
 for(let n=0;n<seconds*90;n++)simulate(g,input,1/90)
}
function run(id,range){
 const g=practice(id,'sedan',2),o=g.life.encounters[0]
 if(range!==undefined)put(g,edges[g.edge],o.u-range)
 return [g,o]
}
for(const id of Object.keys(drills))test('Practice starts safely · '+id,()=>{
 const [g,o]=run(id)
 tick(g,.9)
 assert.equal(g.bumps,0)
 assert.ok(members(o).every(p=>[p.x,p.h,p.z].every(Number.isFinite)))
 assert.equal(restoreTrip(saveTrip(g,0,true,false)),null)
})
test('The last duckling keeps traffic stopped after the front ducks leave',()=>{
 const [g,o]=run('duck',12)
 tick(g,10)
 assert.ok(Math.abs(o.members[0].off)>5)
 assert.ok(roadUsers(g).length>0)
 assert.equal(g.life.result,undefined)
 tick(g,12)
 assert.match(g.life.result,/Clear/)
 assert.equal(roadUsers(g).length,0)
})
test('Animal contact keeps the first-person drive running',()=>{
 const [g,o]=run('deer',2)
 o.side=1;o.t=1.1;o.members[0].progress=.8;g.v=10
 tick(g,1,{gas:true})
 assert.equal(g.bumps,1)
 const before=g.u
 tick(g,1,{gas:true})
 assert.ok(g.u>before)
 assert.match(g.life.result,/Review/)
})
test('A stopped driver waits for the train to clear',()=>{
 const [g]=run('rail',15)
 tick(g,6)
 assert.ok(roadUsers(g).length>0)
 tick(g,7)
 assert.match(g.life.result,/Gate open/)
})
for(const kind of ['tree','ladder','tire','branch','flood','fog','brake','glare']){
 test('Stops short of '+kind,()=>{
  const [g]=run(kind,29)
  tick(g,3)
  assert.match(g.life.result,/Clear/)
  assert.equal(g.bumps,0)
 })
}
test('Driving through flood water receives review feedback',()=>{
 const [g]=run('flood',13)
 g.v=13;tick(g,1)
 assert.match(g.life.result,/Review/)
})
test('Ice changes stopping distance',()=>{
 const [a]=run('ice',7),[b]=run('parked',7)
 for(const g of [a,b]){g.v=9;tick(g,.8,{brake:true})}
 assert.ok(a.v>b.v+3)
})
test('Garage purchase survives reload without reopening inside the garage',()=>{
 const g=create('free');enable(g);outside(g)
 walk(g,{step:1,turn:0,side:0},.32);enter(g)
 assert.equal(g.inside,'home')
 offers(g).find(o=>o.text.startsWith('Fill')).run()
 const saved=restoreTrip(saveTrip(g,2,true,true)).g
 assert.equal(saved.life.cash,41)
 assert.equal(saved.life.fuel,100)
 assert.equal(saved.walk,undefined)
 assert.equal(saved.inside,undefined)
})
test('Local favors pay once when you visit the recipient',()=>{
 const g=create('free');enable(g);outside(g);enter(g)
 offers(g).find(o=>o.text.includes('earn')).run()
 outside(g);outside(g);put(g,edges.PM,places.books.s);outside(g);enter(g)
 assert.equal(g.life.cash,60)
 outside(g);enter(g)
 assert.equal(g.life.cash,60)
})
test('Pine Ridge contains climbs and descents',()=>{
 const slopes=Array.from({length:200},(_,i)=>grade(point(edges.WE,10*i)))
 assert.ok(Math.max(...slopes)>.05&&Math.min(...slopes)<-.05)
})
for(const wet of [false,true])for(const job of ['breakfast','library','farm','lake']){
 test('Living town · '+job+(wet?' wet':' dry'),()=>{
  const g=create(job,.4);enable(g)
  for(let i=0;i<58000&&g.leg<2;i++){
   const signal=signalAhead(g)
   const stop=signal.gap>0&&['red','amber'].includes(signal.color)?signal.gap:Infinity
   const brake=Math.min(plan(g).distance,stop,nearby(g)-4.5)<g.v*g.v/(wet?8:13)+1
   simulate(g,{gas:g.v<17&&!brake,brake,wet},1/90)
  }
  assert.equal(g.leg,2)
  assert.ok(g.life.cash>45&&g.life.fuel<86)
  assert.equal(g.life.encounters.some(o=>o.hit&&['deer','duck','squirrel'].includes(o.kind)),false)
 })
}

test('A safe stop does not remove the flood closure',()=>{
 const [g,o]=run('flood',25)
 tick(g,4)
 assert.equal(o.clear,false)
 assert.ok(g.life.turnBack)
 tick(g,5,{gas:true})
 assert.ok(g.u<o.u-9)
})
test('An undipped beam gets review feedback',()=>{
 const [g]=run('beam',50)
 tick(g,9)
 assert.match(g.life.result,/Review/)
})
test('A bay alongside a parked vehicle is a legal reverse start',()=>{
 const [g]=run('parking')
 tick(g,1,{reverse:true})
 assert.equal(g.bumps,0)
 assert.ok(g.v<0)
})

import {Scene} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {wildlife} from '../experiments/slideways-open-road/wild.mjs'
test('Practice meshes update at approach, crossing and clearance',()=>{
 const scene=new Scene(),draw=wildlife(scene)
 for(const id of Object.keys(drills)){
  const [g,o]=run(id)
  for(const t of [-1,0,2,8,13]){
   o.t=t;g.elapsed=t+1
   draw(g,o)
   scene.updateMatrixWorld()
   scene.traverseVisible(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite),id))
  }
 }
})

import {neighbors} from '../experiments/slideways-open-road/wild.mjs'
import {populate} from '../experiments/slideways-open-road/town.mjs'
test('The starting block has daytime squirrels and a duck family',()=>{
 const g=create('free',.42);enable(g)
 const seen=[]
 neighbors(g,g,(kind,i,p)=>seen.push({kind,i,p}))
 assert.ok(seen.filter(a=>a.kind==='squirrel').length>=2)
 assert.ok(seen.filter(a=>a.kind==='duck'&&a.i).length>=3)
 g.hour=23
 neighbors(g,g,()=>assert.fail('Daytime group at night'))
})
test('Five leashed dogs walk with their owners on four residential streets',()=>{
 const g=create('free',.42);enable(g);populate(g)
 const walkers=()=>g.folks.filter(f=>f.activity==='dogwalk'&&!f.away)
 const start=walkers()
 assert.equal(start.length,5)
 g.elapsed=3;populate(g)
 assert.ok(walkers().every((a,i)=>Math.hypot(a.x-start[i].x,a.z-start[i].z)>1))
})
test('The neighborhood stays out of practice',()=>{
 const [g]=run('duck')
 populate(g);neighbors(g,g,()=>assert.fail('Extra critters in practice'))
 assert.equal(g.folks.length,0)
 assert.equal(g.life.encounters.length,1)
})
test('Existing town saves gain the extra crossings exactly once',()=>{
 const g=create('free',.6);enable(g)
 const expected=g.life.encounters.length
 g.life.encounters.splice(-4)
 const saved=restoreTrip(saveTrip(g,0,false,false)).g
 enable(saved);enable(saved)
 assert.equal(saved.life.encounters.length,expected)
})
