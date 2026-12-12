import test from 'node:test'
import assert from 'node:assert/strict'
import {lesson,catalog,step,clearance,stopping} from '../experiments/slideways-open-road/instructor.mjs'
import {metrics,describe} from '../experiments/slideways-open-road/debrief.mjs'
import {simulate,create} from '../experiments/slideways-open-road/town.mjs'
import {initialize} from '../experiments/slideways-open-road/days.mjs'
import {enable} from '../experiments/slideways-open-road/living.mjs'
import {signalAhead} from '../experiments/slideways-open-road/network.mjs'

const dt=1/90
function run(g,controls){
 const s=g.school
 for(let i=0;i<10000&&!s.done;i++)step(g,controls(g,s.event,s),dt)
 assert.ok(s.done)
 return s.results[0]
}
const careful=(g,e,s)=>({gas:s.next||!e.cue&&g.v<e.v,brake:!s.next&&!!e.cue,gentle:e.id==='tail',wet:e.id==='wet'})
for(const id in catalog)test('School encounter · '+id,()=>{
 const g=lesson('practice',id,.4),e=run(g,careful)
 assert.ok(e.cue>2&&e.cue<4)
 assert.equal(e.action,'Brake')
 assert.ok(Math.abs(e.response-dt)<1e-6)
 assert.ok(g.school.frames.some(f=>f.time===e.cue))
 assert.ok(g.school.frames.some(f=>f.time===e.cue+e.response&&f.brake))
 assert.equal(e.auto,false)
 assert.equal(e.result,['engine','rescue'].includes(id)?'Review':'Clear')
 assert.doesNotMatch(JSON.stringify(metrics(e)),/NaN|Infinity/)
 if(id==='red')assert.equal(signalAhead(g.school.frames.find(f=>f.time===e.cue)).color,'green')
 if(id==='wet')assert.ok(e.abs&&e.distance>0&&e.available>0)
 if(id==='engine')assert.ok(g.life.powerLoss)
 if(id==='tire')assert.ok(g.life.flat)
 if(id==='rescue')assert.ok(g.school.frames.some(f=>f.cars[0].lit))
})
test('A collision reduces speed and leaves the car pulling to one side',()=>{
 const g=lesson('practice','text',.4)
 const e=run(g,()=>({gas:true}))
 assert.equal(e.contacts,1)
 assert.ok(e.impact>20&&e.damage>0&&g.life.pull&&g.v<e.entry)
 assert.equal(e.result,'Review')
 assert.match(describe(e),/Contact/)
 assert.ok(g.school.frames.at(-1).life.damage)
})
test('Brake assistance cannot claim a manual reaction',()=>{
 const g=lesson('instruction','wet',.4,2)
 const e=run(g,()=>({gas:true,wet:true}))
 assert.ok(e.auto)
 assert.equal(e.response,null)
 assert.notEqual(e.result,'Clear')
 assert.match(metrics(e)[4][1],/Braked/)
})
test('An idle driver does not earn a clean pass',()=>{
 assert.equal(run(lesson('practice','blind',.3),()=>({})).result,'Incomplete')
})
test('Assessment has distinct reproducible encounters with manual control',()=>{
 const g=lesson('assessment','text',0,2)
 assert.deepEqual(g.school.ids,lesson('assessment','gps',0).school.ids)
 assert.notDeepEqual(g.school.ids,lesson('assessment','text',.43).school.ids)
 assert.equal(new Set(g.school.ids).size,3)
 run(g,(g,e,s)=>{
  g.assist=2;g.cruise=18
  return {gas:g.v<17&&(s.next||!e.cue),brake:!s.next&&!!e.cue}
 })
 assert.equal(g.school.results.length,3)
 for(const e of g.school.results){
  assert.equal(e.assist,0)
  assert.equal(e.auto,false)
  assert.equal(e.result,'Clear')
 }
 assert.equal(g.cruise,0)
})
test('Oriented vehicle clearance distinguishes crossing traffic from contact',()=>{
 const a={x:0,z:0,h:0},b={x:3.3,z:0,h:Math.PI/2}
 assert.ok(clearance(a,b)>0)
 assert.ok(clearance(a,{...b,x:3})<0)
 assert.ok(stopping(20,5)>stopping(20,8))
})
test('Ordinary traffic has unsignaled lateral deviations outside school',()=>{
 const g=create('free',.24);enable(g);initialize(g)
 for(let i=0;i<90*80;i++){
  simulate(g,{},dt)
  if(g.cars.some(c=>Math.abs(c.drift)>.8))return
 }
 assert.fail('No traffic drift')
})
test('A short wet following interval prompts review even without contact',()=>{
 const e=run(lesson('practice','wet',.91),(g,e,s)=>{
  const t=e.cue?s.time-e.cue:-1
  return {gas:t<.1,brake:t>=.4,wet:true}
 })
 assert.equal(e.contacts,0)
 assert.equal(e.near,false)
 assert.ok(e.headway<1)
 assert.equal(e.result,'Review')
 assert.match(describe(e),/Following time/)
})
