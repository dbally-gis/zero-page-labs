import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,setupStation,move,measure,outcome,visibleFrom,rayLimit} from '../experiments/slideways-open-road/field-school.mjs'
import {surprise,step} from '../experiments/slideways-open-road/instructor.mjs'
import {anticipated,readiness} from '../experiments/slideways-open-road/anticipation.mjs'
import {stage} from '../experiments/slideways-open-road/situations.mjs'
import {practiceLog} from '../experiments/slideways-open-road/practice-log.mjs'
import {record,readProfile} from '../experiments/slideways-open-road/coach.mjs'
import {matches} from '../experiments/slideways-open-road/mode-guide.mjs'

for(const vehicle of vehicles){
 test(vehicle+' · physical gaps and bumper reference',()=>{
  for(const [id,d] of [['bumper',2.5],['flank',.82]]){
   const g=setupStation(id,vehicle,.5)
   assert.ok(Math.abs(measure(g)-d)<1e-7)
   assert.match(outcome(g,d),/· 0 cm off/)
  }
  const g=setupStation('line',vehicle)
  g.z-=10-g.bodyLength/2+.3
  assert.match(outcome(g),/30 cm past/)
 })
 test(vehicle+' · narrow gates fit, offset run contacts a post',()=>{
  for(const offset of [0,-.46]){
   const g=setupStation('gates',vehicle)
   g.x+=offset
   for(let i=0;i<740;i++)move(g,{gas:i<650,brake:i>=650},1/90)
   assert.match(outcome(g),offset?/Contact with post/:/Cleared/)
  }
 })
 test(vehicle+' · head position, shoulder check and mirror adjustments',()=>{
  const van=setupStation('blind',vehicle)
  assert.equal(visibleFrom(van).why,'Vehicle')
  van.life.lean=-.5
  assert.equal(visibleFrom(van).direct,true)
  const g=setupStation('rider',vehicle)
  assert.equal(visibleFrom(g).direct,false)
  assert.ok(visibleFrom(g).mirrors.every(m=>!m.inside))
  g.life.look=2.02
  assert.ok(visibleFrom(g).direct)
  g.life.mirror=.38
  assert.ok(visibleFrom(g).mirrors[2].inside)
  assert.ok(visibleFrom(setupStation('behind',vehicle)).mirrors[1].inside)
 })
}
test('occlusion clips the mirror fan at the first obstacle',()=>{
 const b={x:0,z:6,w:2,l:4}
 assert.equal(rayLimit({x:0,z:0},0,[{...b,z:9},b]),4)
 assert.equal(rayLimit({x:2,z:0},0,[b]),17)
})
test('each surprise has identical opening cues and distinct continuations',()=>{
 for(let j=0;j<4;j++){
  const [a,b,c]=[0,4,8].map(bit=>surprise((j+bit+.375)/16,'sedan').school.event)
  assert.deepEqual(stage(a,a.delay+.5),stage(b,b.delay+.5))
  assert.notDeepEqual(stage(a,a.delay+3),stage(b,b.delay+3))
  if(j!==3)assert.equal(stage(c,0).length,stage(a,0).length+1)
 }
})
test('surprise drills run to feedback without spoilers',()=>{
 for(let j=0;j<16;j++){
  const g=surprise((j+.55)/16,'suv')
  assert.equal(g.sessionLabel,'EXPECT THE UNEXPECTED')
  for(let i=0;i<2700&&!g.school.done;i++)step(g,{},1/60)
  assert.ok(g.school.done,g.school.event.id)
  assert.equal(g.school.results.length,1)
 }
})
test('daily plan, due dates, separate independent trends and legacy evidence',()=>{
 const day=86400000,now=1700000000000
 const history=[null,'coached','independent','independent'].map((support,i)=>({
  date:now-3*day,support,'Lane control':[+(i===3),1],attempts:[{id:'weave'}]
 }))
 const log=practiceLog(history,now)
 assert.deepEqual(log.rows[0],['Lane control','0 / 1','1 / 2','0 / 1 → 1 / 1','Due now'])
 assert.equal(log.plan.skill,'Lane control')
 assert.notEqual(log.plan.pool[0],'weave')
 assert.equal(practiceLog([{date:now,daily:true}],now).today,true)
 assert.equal(practiceLog([],now).today,false)
 assert.notEqual(practiceLog(history.slice(-1),now).rows[0].at(-1),'Due now')
})
test('progress persists support type once per drive',()=>{
 let data
 globalThis.localStorage={getItem:()=>data,setItem:(k,v)=>{data=v}}
 try{
  for(const mode of ['instruction','practice']){
   const s={mode,results:[{id:'ball',result:'Clear'}]}
   record(s);record(s)
  }
  assert.deepEqual(readProfile().map(h=>h.support),['coached','independent'])
 }finally{delete globalThis.localStorage}
})
test('guide surfaces the four activities',()=>{
 for(const [q,id] of [['clearance','spaceLab'],['invisible','visibilityLab'],['unexpected','uncertainLab'],['personal','instructorLab']])assert.ok(matches(q).some(a=>a.id===id),id)
})

test('second deer feedback uses the actual delay of the replay',()=>{
 const e={id:'fawn',cue:4,brake:6.2,entry:10,end:8,followDelay:2.4}
 assert.equal(anticipated(e),true)
 assert.match(readiness(e),/2.40 s/)
 e.followDelay=1.7
 assert.equal(anticipated(e),false)
})

import {lotSurface} from '../experiments/slideways-open-road/yard-materials.mjs'
test('yard reuses its pavement and restores the county texture on exit',()=>{
 const asphalt={},material={map:asphalt},surface=lotSurface(material,()=>({}))
 surface({});const pad=material.map
 assert.notEqual(pad,asphalt)
 surface(null);assert.equal(material.map,asphalt)
 surface({});assert.equal(material.map,pad)
})
