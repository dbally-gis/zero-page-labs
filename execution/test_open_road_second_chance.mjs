import test from 'node:test'
import assert from 'node:assert/strict'
import {prediction,questions,alternatives,recorder,retry,summarize,attempt} from '../experiments/slideways-open-road/second-chance.mjs'
import {lessonOutcome,historyOf,priority,guidedPick,skillFor} from '../experiments/slideways-open-road/habits.mjs'
import {neighborhood} from '../experiments/slideways-open-road/community.mjs'
import {edges,relative} from '../experiments/slideways-open-road/network.mjs'
import {put} from '../experiments/slideways-open-road/town.mjs'

const dt=1/90
function approach(i){
 const {g,freeze}=prediction(i),auto=attempt(g)
 while(g.elapsed<freeze)auto.tick({hour:12,gas:g.v<13},dt)
 return g
}
function drive(g,brake=false){
 const a=attempt(g)
 for(let j=0;j<500;j++)a.tick({hour:12,brake},dt)
 return a.finish()
}
for(const [i,[id,,answer]] of questions.entries()){
 test('prediction before conflict and repeatable input · '+id,()=>{
  const g=approach(i)
  assert.equal(g.bumps,0)
  assert.ok(g.actors.length)
  assert.equal(g.roam.active.id,id)
  assert.ok(skillFor(id))
  assert.equal(new Set([answer,...alternatives[i]]).size,3)
  const run=drive(g),replay=drive(retry(run))
  assert.deepEqual(replay.track,run.track)
  assert.ok(summarize(run.track).gap<1.1)
 })
}
test('earlier brake changes contact to a stop without modifying the source',()=>{
 const run=drive(approach(0)),copy=structuredClone(run)
 const stopped=drive(retry(run),true)
 assert.ok(summarize(run.track).contact)
 assert.equal(summarize(stopped.track).contact,false)
 assert.ok(summarize(stopped.track).brake<.02)
 assert.deepEqual(run,copy)
})
for(const seed of [0,49382712]){
 test('Just Drive locks a new encounter generated inside the rewind window · '+seed,()=>{
  const {g}=prediction(0)
  Object.assign(g.roam,{active:null,state:seed,wait:.8})
  const rec=recorder(g)
  for(let j=0;j<800&&!rec.latest;j++)rec.tick({hour:12,gas:g.v<13},dt)
  const run=rec.latest
  assert.ok(run?.plan)
  assert.ok(!run.state.roam.active)
  assert.ok(run.end-run.state.elapsed>4.89&&run.end-run.state.elapsed<5.01)
  const copy=retry(run)
  assert.equal(copy.history.length,0)
  assert.equal(copy.roam.clip.length,0)
  const second=attempt(copy)
  while(copy.elapsed<run.end-1e-6)second.tick({hour:12,gas:copy.v<13},dt)
  assert.equal(copy.bumps,g.bumps)
  assert.equal(copy.x,g.x)
  assert.deepEqual(copy.roam.log,g.roam.log)
  assert.deepEqual(copy.cars,g.cars)
 })
}
test('coach ignores malformed history and bounds observations',()=>{
 assert.deepEqual(historyOf('oops'),[])
 assert.deepEqual(historyOf('[{"skill":"bogus","result":"miss"}]'),[])
 assert.equal(historyOf(JSON.stringify(Array(28).fill({skill:'space',result:'miss'}))).length,24)
})
test('focus follows repeated errors and clears with clean encounters',()=>{
 const log=[{skill:'animals',result:'close'}]
 assert.equal(priority(log),undefined)
 log.push({skill:'animals',result:'miss'})
 assert.equal(priority(log).skill,'animals')
 log.push(...Array(2).fill({skill:'animals',result:'clear'}))
 assert.equal(priority(log),undefined)
})
test('coach respects filtered choices and unrestricted draws',()=>{
 const pool=['runner','wheels','duck']
 assert.equal(guidedPick(pool,.2,'animals'),'duck')
 assert.equal(guidedPick(pool,.55,'animals'),'runner')
 assert.equal(guidedPick(pool,.42),'wheels')
 assert.equal(guidedPick(pool,.42,'debris'),'wheels')
})
test('walker follows a tug, rider looks before shifting and pedestrian pauses',()=>{
 const {g}=prediction(0);g.hour=12
 const at=t=>{g.elapsed=t;return neighborhood(g)}
 put(g,edges.WP,66)
 const dog=t=>at(t).find(b=>b.type==='dog')
 assert.ok(dog(3.85).leash>dog(1.5).leash+.4)
 put(g,edges.WA,410)
 const rider=t=>at(t).find(b=>b.type==='bike')
 assert.ok(rider(.69).glance<-.9)
 assert.ok(relative(g,rider(.69)).side>relative(g,rider(2)).side+.5)
 const person=t=>at(t).find(b=>Object.hasOwn(b,'phone'))
 assert.equal(person(.95).phone,false)
 assert.equal(person(5).phone,true)
 assert.ok(Math.abs(relative(g,person(.95)).side)<Math.abs(relative(g,person(5)).side))
})

test('a correct answer cannot hide a driving error in the coach',()=>{
 assert.deepEqual(lessonOutcome('wheels',true,{contact:true,gap:0}),{skill:'space',result:'contact'})
 assert.equal(lessonOutcome('door',true,{gap:.5}).result,'close')
 assert.equal(lessonOutcome('door',false,{gap:4}).result,'miss')
 assert.equal(lessonOutcome('door',true,{gap:4}).result,'clear')
})
test('close calls can also be replayed',()=>{
 const {g}=prediction(0)
 Object.assign(g.roam,{active:null,state:24691356,wait:.8})
 const rec=recorder(g)
 for(let j=0;j<800&&!rec.latest;j++)rec.tick({hour:12,gas:g.v<13},dt)
 assert.equal(g.roam.near,1)
 const second=retry(rec.latest),a=attempt(second)
 while(second.elapsed<rec.latest.end-1e-6)a.tick({hour:12,gas:second.v<13},dt)
 assert.equal(second.roam.near,1)
 assert.equal(second.bumps,0)
})

test('garden squirrels follow the same run with a delay and separate paths',async()=>{
 const {neighbors}=await import('../experiments/slideways-open-road/wild.mjs')
 const {g}=prediction(0)
 put(g,edges.WP,35);g.hour=12;g.folks=[]
 const pair=t=>{
  g.elapsed=t
  const list=[]
  neighbors(g,g,(kind,i,p)=>{if(kind==='squirrel')list.push(relative(g,p))})
  return list.filter(p=>Math.abs(p.side)<10&&Math.abs(p.ahead)<10)
 }
 for(const t of [0,.3,1,2,3]){
  const [leader]=pair(t),[,follower]=pair(t+.48)
  assert.ok(Math.abs(follower.ahead-leader.ahead-.56)<.02)
  assert.ok(Math.abs(follower.side-leader.side)>.48)
 }
})
