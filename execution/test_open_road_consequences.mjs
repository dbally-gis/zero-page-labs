import test from 'node:test'
import assert from 'node:assert/strict'
import {create,simulate,put,seriousStop} from '../experiments/slideways-open-road/town.mjs'
import {setupPractice,enable} from '../experiments/slideways-open-road/living.mjs'
import {feedback} from '../experiments/slideways-open-road/consequence.mjs'
import {shift} from '../experiments/slideways-open-road/network.mjs'

const dt=1/90
for(const id of ['crosswalk','dog']){
 if(id==='crosswalk')test(id+' stops the car and records the impact without comic effects',()=>{
  const g=create('free',.25)
  setupPractice(g,id,put)
  for(let i=0;i<1200&&!g.life.impact;i++)simulate(g,{gas:true},dt)
  const fx=g.life.impact
  assert.ok(fx.serious)
  assert.equal(g.life.sound,'critical')
  assert.equal(g.life.encounters[0].members[0].bounce,undefined)
  assert.match(feedback(fx)[0],/Pedestrian/)
  assert.match(feedback(fx)[1],/44 mph.*No brake input/)
  assert.match(g.life.result,/Review/)
  const at=g.trip
  for(let i=0;i<360;i++)simulate(g,{gas:true},dt)
  assert.equal(g.trip,at)
  assert.equal(g.bumps,1)
  assert.ok(seriousStop(g))
  for(let i=0;i<60;i++)simulate(g,{brake:true},dt)
  assert.equal(seriousStop(g),false)
  assert.ok(g.history.some(frame=>frame.life.impact?.serious))
 })
 test(id+' allows a stopped driver to wait for clearance',()=>{
  const g=create('free',.25)
  setupPractice(g,id,put)
  for(let i=0;i<2000;i++){
   const gas=g.trip<105
   simulate(g,{gas,brake:!gas},dt)
  }
  assert.equal(g.bumps,0)
  assert.match(g.life.result,/Clear/)
 })
}
function encounter(activity,side,ahead,speed=8){
 const g=create('free',.1)
 enable(g)
 g.cars=[];g.life.encounters=[];g.v=speed;g.trafficTime=0
 g.folks=[{...shift(g,side,ahead),activity}]
 simulate(g,{brake:true},dt)
 return g
}
test('The dog walking beside a person can be contacted independently',()=>{
 const g=encounter('dogwalk',-1.65,.1)
 assert.equal(g.life.impact.species,'dog')
 assert.equal(g.life.sound,'animal')
 assert.equal(seriousStop(g),false)
 assert.match(feedback(g.life.impact)[1],/Brake applied/)
 assert.equal(encounter('walk',-1.65,.1).bumps,0)
})
test('A walker passing a stopped car does not trigger a strike',()=>{
 assert.equal(encounter('walk',0,1,0).bumps,0)
})
test('Pedestrians have finite contact speeds even without vehicle velocity data',()=>{
 const fx=encounter('cross',.2,1).life.impact
 assert.ok(Number.isFinite(fx.speed)&&fx.speed>7)
 assert.equal(fx.species,'pedestrian')
})

import {consequence,glassStains} from '../experiments/slideways-open-road/consequence.mjs'
test('The blood toggle leaves the stop message intact and the overlay expires',()=>{
 const context={createRadialGradient:()=>({addColorStop(){}})}
 let marks=0
 context.ellipse=()=>marks++
 const c=new Proxy(context,{get:(o,k)=>o[k]??(()=>{})})
 const canvas={getContext:()=>c},labels={strong:{},p:{},b:{}}
 const caption={querySelector:k=>labels[k]}
 const render=consequence(canvas,caption,{innerWidth:1366,innerHeight:768,matchMedia:()=>({matches:false})})
 const g=encounter('cross',.2,1)
 g.elapsed+=1
 render(g);glassStains(c,g,1366,768,false,false)
 assert.equal(marks,0)
 assert.equal(caption.hidden,false)
 assert.equal(labels.strong.textContent,'Pedestrian struck')
 render(g);glassStains(c,g,1366,768,false,true)
 assert.ok(marks>0)
 assert.match(labels.b.textContent,/Brake applied/)
 g.elapsed+=4
 render(g);glassStains(c,g,1366,768,false,true)
 assert.ok(canvas.hidden&&caption.hidden)
})
