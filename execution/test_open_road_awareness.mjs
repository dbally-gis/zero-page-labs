import test from 'node:test'
import assert from 'node:assert/strict'
import {behavior,countyLight,neighborhood,roadRules,junctionSpace} from '../experiments/slideways-open-road/community.mjs'
import {courses,quizCheck,lineOfSight,nextStudy,routeStep} from '../experiments/slideways-open-road/academy.mjs'
import {lesson,lessons,step} from '../experiments/slideways-open-road/instructor.mjs'
import {edges,point,places} from '../experiments/slideways-open-road/network.mjs'
import {put} from '../experiments/slideways-open-road/town.mjs'
import {recognize} from '../experiments/slideways-open-road/perception.mjs'
import {compare} from '../experiments/slideways-open-road/reconstruct.mjs'
import {evidence,profileKey} from '../experiments/slideways-open-road/coach.mjs'
import {countyExam,countyStep} from '../experiments/slideways-open-road/county-exam.mjs'
import {plan,relative,course} from '../experiments/slideways-open-road/network.mjs'
import {climate,accumulate} from '../experiments/slideways-open-road/climate.mjs'

const dt=1/90
test('Course list resolves to playable encounters',()=>{
 assert.equal(courses.length,10)
 for(const [, ...ids] of courses)for(const id of ids)assert.ok(id==='final'||lessons[id],id)
 const history=[{attempts:[{id:'ball',clear:true},{id:'escape',clear:false,late:true}]}]
 const result=nextStudy(history,['ball','leash','escape'])
 assert.equal(result.complete,1)
 assert.equal(result.choice,'escape')
})
test('The same approach elicits a change from the dog when the horn sounds',()=>{
 const g=countyExam(.2)
 put(g,edges.WP,74)
 g.hour=9
 const d=()=>neighborhood(g).find(a=>a.type==='dog')?.leash
 const before=d()
 g.life.horn=.5
 assert.ok(d()<before)
})
test('Traffic personalities change the gap and response',()=>{
 const g=countyExam(.2),a=g.cars[0]
 a.style='aggressive';behavior(g,a,10,60,edges.WP,dt)
 const brief=a.follow
 a.style='timid';assert.ok(behavior(g,a,10,60,edges.WP,dt)<10)
 assert.ok(a.follow>brief)
})
test('All-way stop records a missed stop once',()=>{
 const g=countyExam(.12),e=edges.FE
 put(g,e,e.len-8.8);roadRules(g,e,9.2)
 assert.equal(g.stopFaults,1)
 roadRules(g,e,8.8)
 assert.equal(g.stopFaults,1)
 g.cars=[];put(g,e,e.len-12);roadRules(g,e,12)
 g.u=e.len-8.9;roadRules(g,e,9.1)
 assert.equal(g.stopFaults,1)
})
test('AI arrival order releases the first stopped car',()=>{
 const g=countyExam(.45),a={edge:'FE',serial:4,v:0},b={edge:'JE',serial:2,v:0}
 g.cars=[a,b]
 g.elapsed=5;junctionSpace(g,a,edges.FE,11,dt)
 g.elapsed=5.4;junctionSpace(g,b,edges.JE,11,dt)
 g.elapsed=7
 assert.equal(junctionSpace(g,a,edges.FE,11,dt),Infinity)
 assert.equal(junctionSpace(g,b,edges.JE,11,dt),0)
})
test('Protected phase holds conflicting approaches',()=>{
 for(let t=0;t<32;t++)assert.ok([edges.PM,edges.LM,edges.SM].filter(e=>countyLight(e,t)==='green').length<=1)
})
test('Recall uses the actual saved position and only fires once',()=>{
 const g=lesson('instruction','shoulder',.52),s=g.school
 let quiz
 while(!s.done&&!quiz){
  step(g,{look:1.9,mirror:true},dt)
  quiz=quizCheck(s)
 }
 assert.ok(quiz)
 assert.equal(quiz.answer,1)
 assert.equal(quizCheck(s),undefined)
 assert.equal(s.event.right,1)
 assert.equal(s.event.mirrors,1)
 assert.ok(quiz.frame.actors.includes(quiz.target))
})
test('Manual shoulder observations distinguish view selection from recall',()=>{
 const g=lesson('instruction','shoulder',.44),s=g.school
 while(!s.done)step(g,{gas:g.v<17,look:1.9},dt)
 s.event.recall=false
 assert.deepEqual(evidence(s)['Scene recall'],[0,1])
 assert.deepEqual(evidence(s)['Shoulder checks'],[1,1])
})
test('A second walker becomes visible beyond the van',()=>{
 const g=lesson('practice','missing',.42),s=g.school
 while(!s.done)step(g,{brake:s.event.cue!==null,gas:g.v<13},dt)
 const views=s.frames.map(lineOfSight)
 assert.ok(views.some(a=>a?.blocker))
 assert.ok(views.some(a=>a?.front&&!a.blocker))
 assert.ok(Number.isFinite(s.event.secondGap))
 assert.equal(quizCheck(s),undefined)
})
test('Stationary car can still be struck from behind in a trial',()=>{
 const g=lesson('practice','tailstop',.45),s=g.school
 while(!s.done)step(g,{brake:s.event.cue!==null,gas:g.v<13},dt)
 const result=compare(s.frames.filter(f=>f.time>=s.event.cue),7,0)
 assert.equal(result.secondary,true)
})
test('Driving through an errand does not count as stopping',()=>{
 const g=countyExam(.85,'sedan',true),s=g.school
 const place=places[s.route[0]]
 put(g,edges[place.road],place.s);g.v=5
 routeStep(g,2);assert.equal(s.visits,0)
 g.v=0;routeStep(g,1.3);assert.equal(s.visits,1)
})
test('Thirty-minute manual exam follows three stops without skipping time',()=>{
const g=countyExam(.31,'sedan',true),s=g.school,roads=new Set()
for(let i=0;i<162010&&!s.done;i++){
 const pin=s.route[s.visits]
 const nav=pin?plan({edge:g.edge,u:g.u,pin}):plan(g),v=g.v
 const r=relative(g,course(g,nav.next,Math.min(13,5+v*.6)))
 const turn=Math.min(1,Math.max(-1,Math.atan2(5.4*r.side,r.ahead**2+r.side**2)*(v+5)/4.85))
 const goal=pin&&nav.distance<12?0:nav.junction<30?4.5:10
 const sky=climate('Sunrise',g.elapsed,g.life);accumulate(g.life,sky,1/90)
 countyStep(g,{gas:v<goal,brake:!goal||v>goal+1,turn,wet:sky.wet,storm:sky.storm,hour:sky.hour},1/90)
 roads.add(g.edge)
 assert.equal(g.assist,0)
}

 assert.equal(s.time,1800)
 assert.equal(s.visits,3)
 assert.equal(s.complete,true)
 assert.ok(s.moving>1550)
 assert.ok(roads.size>=10)
 assert.ok(s.results.length>0)
 assert.ok(s.frames.length<5000)
 assert.equal(quizCheck(s),undefined)
 for(const frame of s.frames)assert.ok(Number.isFinite(frame.v))
})

test('A voluntary mark in ordinary traffic saves a clip without an incorrect grade',()=>{
 const g=countyExam(.37),s=g.school
 for(let i=0;i<250;i++)countyStep(g,{},dt)
 recognize(g)
 for(let i=0;i<1200;i++)countyStep(g,{},dt)
 assert.equal(s.freeMarks,1)
 assert.equal(s.falseAlarms,undefined)
 assert.equal(s.results[0].result,'Marked')
 assert.ok(s.frames[0].time<s.results[0].markTime)
})
test('Courtesy crossing clears a car that stopped early',()=>{
 const g=lesson('practice','courtesy',.44),s=g.school
 while(!s.done)step(g,{gas:g.v<13&&!s.event.cue,brake:!!s.event.cue},dt)
 assert.equal(s.event.result,'Clear')
})
for(const id of ['spray','door','tailstop','blind'])test('Recall evidence · '+id,()=>{
 const g=lesson('instruction',id,.47),s=g.school
 let q
 while(!q&&!s.done){
  step(g,{gas:g.v<s.event.v},dt)
  q=quizCheck(s)
 }
 assert.ok(q?.options[q.answer])
 assert.ok(Number.isFinite(q.target.x))
})
test('Offline QA and learner records have separate storage keys',()=>{
 const key=file=>profileKey({protocol:'file:',pathname:'/example/'+file})
 assert.notEqual(key('Awareness-qa.html'),key('Open-Road-Awareness.html'))
 assert.notEqual(key('Open-Road-Awareness.html'),'slideways.judgment.profile.v1')
})
