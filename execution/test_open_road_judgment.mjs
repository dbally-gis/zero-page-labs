import test from 'node:test'
import assert from 'node:assert/strict'
import {lesson,step,lessons} from '../experiments/slideways-open-road/instructor.mjs'
import {stage,situations,perception} from '../experiments/slideways-open-road/situations.mjs'
import {compare} from '../experiments/slideways-open-road/reconstruct.mjs'
import {recognize} from '../experiments/slideways-open-road/perception.mjs'
import {evidence,recommendation,tally,skills} from '../experiments/slideways-open-road/coach.mjs'
import {trainingView} from '../experiments/slideways-open-road/training-view.mjs'
import {residents} from '../experiments/slideways-open-road/streets.mjs'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {countyExam,countyStep} from '../experiments/slideways-open-road/county-exam.mjs'
import {plan,course,relative} from '../experiments/slideways-open-road/network.mjs'
import {climate,accumulate} from '../experiments/slideways-open-road/climate.mjs'

function drive(id,setup='fresh',wet=false){
 const g=lesson('practice',id,.41),s=g.school,e=s.event
 g.life.setup=setup
 for(let i=0;i<2200&&!s.done;i++)step(g,{gas:!e.cue&&g.v<e.v,brake:!!e.cue,wet},1/90)
 assert.ok(s.done)
 assert.ok(e.cue>3)
 return s
}
for(const id in situations)test('Judgment · '+id,()=>{
 const s=drive(id)
 assert.ok(s.frames.some(f=>f.actors.length))
 for(const f of s.frames)for(const a of f.actors)assert.ok([a.x,a.z,a.h].every(Number.isFinite))
})
test('Scene props can be rendered and reused across lessons',t=>{
 const context=new Proxy({},{get:()=>()=>{}})
 const old=globalThis.document
 t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
 globalThis.document={createElement:()=>({getContext:()=>context})}
 const scene=new T.Group()
 function block(parent,x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
  m.position.set(x,y,z);parent.add(m);return m
 }
 const car=()=>Object.assign(new T.Group(),{userData:{brakes:[],front:[]}})
 const draw=trainingView(scene,block,car,residents)
 for(const id in situations){
  const g=lesson('practice',id,.41),e=g.school.event
  for(const offset of [-1,1,3,7]){
   g.actors=stage(e,e.delay+offset);draw(g)
  }
 }
 scene.updateMatrixWorld()
 scene.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)))
})
test('Early mark, valid mark and quiet sidewalk',()=>{
 const g=lesson('instruction','ball',.93),s=g.school,e=s.event
 recognize(g)
 assert.equal(s.falseAlarms,1)
 while(!e.cue)step(g,{},1/90)
 for(let i=0;i<45;i++)step(g,{brake:true},1/90)
 recognize(g)
 assert.ok(Math.abs(e.mark-.5)<.001)
 assert.equal(stage(e,e.delay+3)[1].d,7)
 assert.ok(stage({...e,quiet:false},e.delay+3)[1].d<3)
 assert.equal(perception.length,8)
})
test('Roundabout clears the exit',()=>{
 const e=lesson('practice','circle',.44).school.event
 assert.ok(stage(e,e.delay+9)[1].u-stage(e,e.delay+9)[0].u>10)
})
test('Wet braking depends on tire condition',()=>{
 const distance=setup=>drive('wet',setup,true).event.distance
 assert.ok(distance('worn')>distance('fresh'))
})
test('Alternative timing changes the outcome without altering replay',()=>{
 const s=drive('weave'),frames=s.frames.filter(f=>f.time>=s.event.cue)
 const saved=JSON.stringify(frames)
 assert.equal(compare(frames,30,.2).hit,false)
 assert.equal(compare(frames,30,3).hit,true)
 assert.equal(JSON.stringify(frames),saved)
})
test('Practice suggestions use unassisted results',()=>{
 for(const id of Object.values(skills))assert.ok(lessons[id])
 const s=drive('hidden');s.event.result='Review'
 assert.equal(recommendation([evidence(s)]),'hidden')
 s.event.assist=2
 assert.deepEqual(tally([evidence(s)],'Pedestrian awareness'),[0,0])
})
test('County exam runs a full manual twenty minutes on the network',()=>{
const g=countyExam(.375),s=g.school,roads=new Set()
for(let i=0;i<108010&&!s.done;i++){
 const nav=plan(g),v=g.v
 const r=relative(g,course(g,nav.next,Math.min(13,5+v*.6)))
 const turn=Math.min(1,Math.max(-1,Math.atan2(5.4*r.side,r.ahead**2+r.side**2)*(v+5)/4.85))
 const goal=nav.junction<30?4.5:10
 const sky=climate('Sunrise',g.elapsed,g.life);accumulate(g.life,sky,1/90)
 countyStep(g,{gas:v<goal,brake:v>goal+1,turn,wet:sky.wet,storm:sky.storm,hour:sky.hour},1/90)
 roads.add(g.edge);assert.equal(g.assist,0)
 if(!Number.isFinite(g.v))throw Error('velocity')
}

 assert.equal(s.time,1200)
 assert.equal(s.complete,true)
 assert.ok(roads.size>=4)
 assert.ok(s.results.some(e=>e.cue!==null))
 assert.ok(s.frames.length<5000)
 for(const e of s.results){
  const frames=s.frames.filter(f=>f.time>=(e.cue??e.start)&&f.time<=e.end)
  assert.ok(frames.length)
  assert.ok(Number.isFinite(compare(frames,20,.5).distance))
 }
})
test('Waiting at the start cannot earn exam credit',()=>{
 const g=countyExam(.4)
 g.school.time=1199.999
 g.assist=2
 countyStep(g,{brake:true},1/90)
 assert.equal(g.assist,0)
 assert.equal(g.school.complete,false)
 assert.deepEqual(evidence(g.school),{})
})
