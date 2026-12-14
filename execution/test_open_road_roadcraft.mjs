import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mock,nextTask,gradePart,examSummary,teach,skillRows} from '../experiments/slideways-open-road/examiner.mjs'
import {yardStep} from '../experiments/slideways-open-road/maneuvers.mjs'
import {roadView} from '../experiments/slideways-open-road/roadcraft-view.mjs'
import {evidence,record} from '../experiments/slideways-open-road/coach.mjs'
import {countyStep} from '../experiments/slideways-open-road/county-exam.mjs'
import {debrief} from '../experiments/slideways-open-road/debrief.mjs'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {courseDrive,courseStep,turns,spur,X} from '../experiments/slideways-open-road/roadcraft.mjs'
function turnDrive(g,begin=2.4,speed=3.4,wait=0){
 const s=g.school,{back,right}=g.road
 const sign=right?1:-1
 g.life.blink=sign
 while(!s.done){
  const target=back?Math.PI:Math.PI/2
  const turn=g.z<begin||Math.abs(g.h)>.05?Math.abs(g.h)<target-.09?sign*(back?.66:1):0:0
  courseStep(g,{turn,gas:s.time>=wait&&g.v<speed,look:right?1.7:-1.7},1/90)
 }
 return [s.complete,s.notes.map(n=>n.text),g.x-X,g.z,g.h,s.time]
}
function freewayDrive(g,miss=0){
 const s=g.school,dest=(g.road.exit+miss)*800
 while(!s.done){
  const u=-g.z,x=g.x-X,v=g.v,look=13+v*.38
  const y=u+look
  const wanted=y<200?spur(y):y<300?16-(y-200)*.04:y<dest-155?12:y<dest-100?12+(y-dest+155)*4/55:spur(y)??16
  const error=Math.atan2(wanted-x,look)-g.h
  const turn=Math.max(-1,Math.min(1,2*2.7*Math.sin(error)/look/Math.min(.64,6.7/(v+4),Math.atan(6.8*2.7/Math.max(1,v*v)))))
  const lead=g.actors.find(b=>b.x-X===12&&g.z>b.z&&g.z-b.z<45)
  const goal=u>dest-220?14:lead?Math.max(5,lead.v+(g.z-lead.z-32)*.3):20
  g.life.blink=u<300?-1:1
  courseStep(g,{turn,gas:v<goal,brake:v>goal+1,look:u<300?-1.6:1.6},1/90)
 }
 return [s.complete,s.notes.map(n=>n.text),g.x-X,-g.z,s.time,s.missed]
}
for(const id in turns)test('Steer the assigned turn · '+id,()=>{
 const g=courseDrive(id,.32,'sedan')
 const result=turnDrive(g,id==='returnTurn'?3:id.endsWith('Right')?9:1.7,3.4,id==='cycleRight'?5:1)
 assert.ok(result[0],JSON.stringify(result))
 assert.deepEqual(result[1],[])
 assert.ok(Number.isFinite(g.school.event.gap))
 assert.deepEqual(evidence(g.school)['Intersection judgment'],[1,1])
})
test('Starting earlier can put the cyclist in the turn',()=>{
 const g=courseDrive('cycleRight',.32,'sedan')
 turnDrive(g,9,3.4,2)
 assert.ok(g.school.event.hit)
 assert.equal(g.school.notes[0].level,'Critical')
})
for(const [seed,miss] of [[.32,0],[.65,0],[.32,1]])test('Freeway route '+seed+' missed '+miss,()=>{
 const g=courseDrive('freeway',seed,'sedan')
 const [ok,notes]=freewayDrive(g,miss)
 assert.ok(ok,JSON.stringify(notes))
 assert.deepEqual(notes,[])
 assert.equal(g.school.missed,miss)
 assert.ok(g.school.entry>10)
 assert.equal(g.school.changes,2)
 assert.equal(g.school.checks,2)
 assert.ok(g.school.frames.length<2200)
})
test('Coordinates after staying off the ramp cannot pass the route',()=>{
 const g=courseDrive('freeway',.32,'sedan')
 while(!g.school.done)courseStep(g,{gas:true},1/90)
 assert.ok(!g.school.complete)
 assert.ok(g.school.notes.some(n=>n.level==='Serious'))
})
test('Coaching respects cooldown, evidence and exam silence',()=>{
 const g=courseDrive('cycleRight',.32,'sedan'),s=g.school
 s.time=5;s.announcement='';teach(g);assert.match(s.tip,/right/)
 s.time=12;teach(g);assert.equal(s.tip,'')
 assert.deepEqual(skillRows({observed:{Observation:[1,2]}},[{Observation:[1,4]}]),[['Observation','25%','1 / 2']])
 const testCar=nextTask(mock(.1,'sedan',10))
 testCar.school.time=6;teach(testCar);assert.ok(!testCar.school.tip)
})
test('Road tiles stay bounded as the driver travels',t=>{
 const old=globalThis.document;t.after(()=>globalThis.document=old)
 const ctx=new Proxy({},{get:()=>()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const view=new T.Scene(),draw=roadView(view)
 const g=courseDrive('freeway',.2,'sedan')
 for(let i=0;i<27;i++){
  g.z=-200*i;draw(g)
  assert.equal(view.children.length,4)
  view.traverse(m=>{if(m.instanceMatrix)assert.ok(m.instanceMatrix.array.every(Number.isFinite))})
 }
 draw(courseDrive('crossingRight',.4,'sedan'));assert.equal(view.children.length,1)
 draw({z:0});assert.equal(view.children.length,0)
})
test('Exam durations reserve remaining time for independent driving',()=>{
 for(const duration of [10,20,30]){
  const book=mock(.2,'sedan',duration)
  while(book.tasks[book.parts.length]!=='county'){
   const {school:s}=nextTask(book)
   s.time=53;s.results=[{result:'Clear'}];s.complete=true;gradePart(s)
  }
  const g=nextTask(book)
  assert.equal(g.school.seconds+book.spent,duration*60)
  assert.equal(g.school.route.length,duration/10)
 }
})
test('Exam report navigates backward to a recorded parking fault',t=>{
 const ids=new Map()
 const canvas=new Proxy({},{get:()=>()=>{}})
 function element(tag){
  return {tag,children:[],attributes:{},style:{},getContext:()=>canvas,
   click(){this.onclick()},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
   setAttribute(k,v){this.attributes[k]=v},showModal(){this.open=true},querySelector(){return null}}
 }
 const html=readFileSync(new URL('../experiments/slideways-open-road/drive.html',import.meta.url),'utf8')
 assert.match(html,/<button id="retryLesson"[^>]*>Try again<\/button>\s*<button id="watch">Watch replay<\/button>/)
 for(const m of html.matchAll(/id="([^"]+)"/g))ids.set(m[1],element(m[1]))
 const get=id=>{assert.ok(ids.has(id),id);return ids.get(id)}
 const old={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame}
 t.after(()=>Object.assign(globalThis,old))
 globalThis.document={getElementById:get,createElement:element,createElementNS:(_,tag)=>element(tag)}
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}


 const review=debrief(),book=mock(.05,'sedan',10)
 const first=nextTask(book)
 while(!first.school.done)yardStep(first,{turn:1,gas:true},1/90)
 gradePart(first.school)
 const g=nextTask(book)
 while(!g.school.done)courseStep(g,{gas:true},1/90)
 gradePart(g.school)
 const county=nextTask(book)
 while(!county.school.done)countyStep(county,{brake:true},1/90)
 gradePart(county.school)
 assert.equal(examSummary(book).result,'Incomplete')
 assert.ok(Math.abs(book.spent-600)<.001)
 get('watch').onclick=()=>review.start()
 review.show(county.school,true)
 assert.equal(get('retryLesson').textContent,'Restart exam')
 assert.ok(get('nextTask').hidden)
 assert.ok(!get('printDrive').hidden)
 get('findings').children.find(b=>b.tag==='button').click()
 assert.ok(review.frame(.05).yard)
 review.show(county.school,false)
 assert.ok(get('verdict').textContent.includes('MOCK EXAM'))
 review.show(g.school,true)
 assert.ok(get('journey').innerHTML.includes('polyline'))
})

test('An otherwise clear turn made on red is flagged in review',()=>{
 const g=courseDrive('cycleRight',.32,'sedan')
 turnDrive(g,9,3.4,17)
 assert.ok(g.school.complete)
 assert.ok(g.school.notes.some(n=>n.text.includes('red signal')))
 assert.ok(g.school.frames.some(f=>f.lightPhase==='red'))
})
test('Crosswalk countdown reaches zero and the road signal cycles',()=>{
 const g=courseDrive('crossingRight',.32,'sedan')
 const phases=new Set()
 for(let j=0;j<2600;j++){courseStep(g,{},1/90);phases.add(g.lightPhase)}
 assert.equal(g.countdown,0)
 assert.deepEqual([...phases],['green','amber','red'])
 assert.equal(g.lightPhase,'green')
})

import {plan,choose,course,relative} from '../experiments/slideways-open-road/network.mjs'
import {climate,accumulate,conditions} from '../experiments/slideways-open-road/climate.mjs'
test('Ten minute circuit reaches the independent portion with real controls',()=>{
 const book=mock(.14,'sedan',10),dt=1/90
 {
  const g=nextTask(book),s=g.school,segments=[[-3.5,1],[-3.5,-1]]
 const tick=i=>yardStep(g,i,1/90)
 for(const [length,turn] of segments){
  const start=g.trip
  for(let j=0;j<78;j++)tick({brake:true,turn})
  for(let j=0;j<2000&&!s.done;j++){
   const left=Math.abs(length)-(g.trip-start)
   const brake=left<=g.v*g.v/11.6+.02
   tick({turn,reverse:length<0&&!brake,gas:length>0&&!brake,brake})
   if(brake&&!g.v)break
  }
 }
 for(let j=0;j<110;j++)tick({brake:true})

  gradePart(s)
  assert.ok(s.complete)
 }
 const intersection=nextTask(book)
 turnDrive(intersection,9,3.4,1)
 gradePart(intersection.school)
 assert.ok(intersection.school.complete)
 const g=nextTask(book),s=g.school
 for(let i=0;i<54005&&!s.done;i++){
  const pin=s.final&&s.route[s.visits]
  const nav=pin?plan({edge:g.edge,u:g.u,pin}):plan(g),v=g.v
  if(nav.junction<80&&g.next!==nav.next.id)choose(g,nav.turn)
  const r=relative(g,course(g,nav.next,Math.min(13,5+v*.6)))
  const turn=Math.min(1,Math.max(-1,Math.atan2(5.4*r.side,r.ahead**2+r.side**2)*(v+5)/4.85))
  const goal=pin&&nav.distance<12?0:nav.junction<30?4.5:11
  const sky=climate(conditions[s.weather],g.elapsed,g.life);accumulate(g.life,sky,dt)
  countyStep(g,{gas:v<goal,brake:!goal||v>goal+1,turn,wet:sky.wet,storm:sky.storm,hour:sky.hour,weekend:false},dt)
 }

 gradePart(s)
 assert.ok(s.done)
 assert.ok(s.independent,s.direction)
 assert.ok(s.complete,JSON.stringify([s.moving,s.seconds,g.edge]))
 assert.equal(examSummary(book).finished,true)
 assert.ok(Math.abs(book.spent-600)<.01)
})
