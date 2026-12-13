import test from 'node:test'
import assert from 'node:assert/strict'
import {yard,yardStep,drillsLow} from '../experiments/slideways-open-road/maneuvers.mjs'
import {yardView} from '../experiments/slideways-open-road/yard-view.mjs'
import {lesson,step} from '../experiments/slideways-open-road/instructor.mjs'
import {create,put,saveTrip,restoreTrip} from '../experiments/slideways-open-road/town.mjs'
import {enable} from '../experiments/slideways-open-road/living.mjs'
import {initialize,sleep,headlines} from '../experiments/slideways-open-road/days.mjs'
import {behavior,neighborhood} from '../experiments/slideways-open-road/community.mjs'
import {plan,relative,course,choose,point,edges,places,worksDay,blocked} from '../experiments/slideways-open-road/network.mjs'
import {countyExam,countyStep} from '../experiments/slideways-open-road/county-exam.mjs'
import {measurements,comparison} from '../experiments/slideways-open-road/pressure.mjs'
import {debrief} from '../experiments/slideways-open-road/debrief.mjs'
import {climate,accumulate} from '../experiments/slideways-open-road/climate.mjs'
import {readFileSync} from 'node:fs'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
const dt=1/90
function drive(id,segments){
 const g=yard(id,.35,'sedan'),s=g.school
 const tick=i=>yardStep(g,i,1/90)
 for(const [length,turn,wait=78] of segments){
  const start=g.trip
  for(let j=0;j<wait;j++)tick({brake:true,turn})
  for(let j=0;j<2000&&!s.done;j++){
   const left=Math.abs(length)-(g.trip-start)
   const brake=left<=g.v*g.v/11.6+.02
   tick({turn,reverse:length<0&&!brake,gas:length>0&&!brake,brake})
   if(brake&&!g.v)break
  }
 }
 for(let j=0;j<110;j++)tick({brake:true})
 return g
}
const segments={market:[[-.22,0],[-6.78,0,540]],parallel:[[-3.5,1],[-3.5,-1]],blind:[[-8,0]],garage:[[6.7,0],[5.85,1],[3,0]],three:[[5,-1],[-2.5,1],[4.2,-1],[5,0]],hill:[[13,0]]}
for(const id in drillsLow)test('Manual parking geometry · '+id,()=>{
 const g=drive(id,segments[id])
 assert.equal(g.school.event.result,'Clear')
 assert.ok(g.school.frames.length>20)
 assert.ok(g.school.event.gap>0)
 assert.ok(Number.isFinite(g.s))
})
test('Yard rebuilds release prior geometry and hide on exit',()=>{
 const scene=new T.Scene()
 const draw=yardView(scene,(parent,x,y,z,w,h,l)=>{
  const m=new T.Mesh();m.position.set(x,y,z);m.scale.set(w,h,l);parent.add(m);return m
 })
 for(const id in drillsLow){
  draw(yard(id,.3,'van').yard)
  assert.equal(scene.children.length,1)
  scene.updateMatrixWorld()
  scene.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)))
 }
 draw(null);assert.equal(scene.children[0].visible,false)
})
test('Hill release rolls back to the curb without a brake',()=>{
 const g=yard('hill',.3,'van')
 for(let j=0;j<600;j++)yardStep(g,{},dt)
 assert.ok(g.school.rollback>2)
 assert.ok(g.school.event.hit)
})
test('Closing and opening traffic respond differently to the same signal',()=>{
 const speeds=['patient','aggressive'].map(style=>{
  const g={edge:'IJ',x:0,z:0,h:0,v:13,elapsed:2,seed:.45,life:{blink:0}}
  const a={style,x:4,z:10,h:0,edge:g.edge,serial:6,u:330,v:14}
  const normal=behavior(g,a,14,150,edges.JI,dt)
  g.life.blink=1
  return behavior(g,a,14,150,edges.JI,dt)-normal
 })
 assert.ok(speeds[0]<0&&speeds[1]>0)
 for(const seed of [.2,.8]){
  const g=lesson('practice','zipper',seed);g.life.blink=1
  step(g,{},dt);assert.ok(g.school.event.signalAt!=null)
 }
})
test('Main Street schedule survives a saved trip and avoids the closure in both directions',()=>{
 const g=create('free',.28);enable(g);initialize(g);put(g,edges.PM,383);g.pin='market'
 assert.equal(plan(g).next.id,'ML')
 sleep(g);sleep(g)
 const saved=restoreTrip(saveTrip(g,0,true,false)).g
 assert.equal(worksDay(saved),2)
 assert.match(headlines(saved).flat().join(' '),/resurfacing/)
 assert.ok(neighborhood(saved).some(b=>b.type==='barrier'))
 for(const edge in edges)for(const pin in places){
  const nav=plan({...saved,edge,pin,u:3})
  assert.ok(!nav.path.some(blocked),edge+' to '+pin)
 }
 sleep(saved)
 assert.equal(plan(saved).next.id,'ML')
})
function trip(baseline){
 const g=countyExam(.31,'sedan',true,'pressure',{kind:'late',baseline}),s=g.school
 for(let i=0;i<38000&&!s.done;i++){
  const pin=s.final&&s.route[s.visits]
  const nav=pin?plan({edge:g.edge,u:g.u,pin}):plan(g),v=g.v
  if(nav.junction<80&&g.next!==nav.next.id)choose(g,nav.turn)
  const r=relative(g,course(g,nav.next,Math.min(13,5+v*.6)))
  const turn=Math.min(1,Math.max(-1,Math.atan2(5.4*r.side,r.ahead**2+r.side**2)*(v+5)/4.85))
  const goal=pin&&nav.distance<12?0:nav.junction<30?4.5:11
  const sky=climate('Sunrise',g.elapsed,g.life);accumulate(g.life,sky,dt)
  countyStep(g,{gas:v<goal,brake:!goal||v>goal+1,turn,wet:sky.wet,storm:sky.storm,hour:sky.hour,weekend:false},dt)
 }
 assert.ok(s.done)

 assert.ok(s.complete,s.direction)
 assert.ok(s.results.length)
 return s
}
test('Matched pressure trip and maneuver reports work through the replay controls',t=>{
 const ids=new Map()
 const canvas=new Proxy({},{get:()=>()=>{}})
 function element(tag){
  return {tag,children:[],attributes:{},style:{},getContext:()=>canvas,
   append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
   setAttribute(k,v){this.attributes[k]=v},showModal(){this.open=true},querySelector(){return null}}
 }
 const html=readFileSync(new URL('../experiments/slideways-open-road/drive.html',import.meta.url),'utf8')
 for(const m of html.matchAll(/id="([^"]+)"/g))ids.set(m[1],element(m[1]))
 const get=id=>{assert.ok(ids.has(id),id);return ids.get(id)}
 const old={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame}
 t.after(()=>Object.assign(globalThis,old))
 globalThis.document={getElementById:get,createElement:element,createElementNS:(_,tag)=>element(tag)}
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}

 const review=debrief()
 const first=trip(),second=trip(measurements(first))
 assert.equal(first.time,second.time)
 assert.ok(second.message)
 const lines=[]
 comparison(second,(...args)=>lines.push(args))
 assert.ok(lines.length>=10)
 review.show(first,true);assert.match(get('varyLesson').textContent,/under pressure/)
 review.show(second,true);assert.match(get('verdict').textContent,/PRESSURE/)
 const {school}=drive('parallel',segments.parallel)
 review.show(school,true)
 assert.match(get('journey').innerHTML,/polyline/)
 review.start();assert.ok(review.frame(.1).yard)
})
