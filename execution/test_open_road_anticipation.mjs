import test from 'node:test'
import assert from 'node:assert/strict'
import {lesson,step} from '../experiments/slideways-open-road/instructor.mjs'
import {clues,stage} from '../experiments/slideways-open-road/situations.mjs'
import {sight,spray} from '../experiments/slideways-open-road/sight.mjs'
import {compare} from '../experiments/slideways-open-road/reconstruct.mjs'
import {planPractice,anticipated,tripScores,closePass,closingLead,watchLead} from '../experiments/slideways-open-road/anticipation.mjs'
import {countyExam,countyStep} from '../experiments/slideways-open-road/county-exam.mjs'
import {evidence} from '../experiments/slideways-open-road/coach.mjs'
import {plan,relative,course,choose,point,edges} from '../experiments/slideways-open-road/network.mjs'
import {debrief} from '../experiments/slideways-open-road/debrief.mjs'
import {readFileSync} from 'node:fs'
import {climate,accumulate} from '../experiments/slideways-open-road/climate.mjs'
const dt=1/90
function run(id,seed){
 const g=lesson('practice',id,seed),s=g.school,e=s.event
 while(!s.done)step(g,{gas:g.v<13&&!e.cue,brake:!!e.cue},dt)
 const frames=s.frames.filter(f=>f.time>=e.cue)
 return {e,s,frames,trial:compare(frames,frames[0].v*2.237,0,true)}
}
for(const id of clues)test('Matching early movement and divergent outcomes · '+id,()=>{
 const active=run(id,.2),quiet=run(id,.86)
 const paths=(e,t)=>stage(e,e.delay+t).map(b=>[b.type,Math.round((b.u-e.u-e.v*e.delay)*100),b.d,b.turn])
 assert.deepEqual(paths(active.e,.5),paths(quiet.e,.5))
 assert.notDeepEqual(paths(active.e,3.4),paths(quiet.e,3.4))
 assert.equal(anticipated(quiet.e),undefined)
 assert.equal(anticipated(active.e),true)
 assert.equal(active.e.result,'Clear')
 assert.equal(active.trial.hit,true)
 assert.equal(quiet.trial.hit,false)
})
test('A recorded van hides a child until the child steps out',()=>{
 const {frames,s}=run('delivery',.2)
 const views=frames.map(f=>sight(f))
 assert.equal(views[0].reason,'Vehicle')
 assert.ok(views.some(v=>v.visible))
 assert.deepEqual(evidence(s).Anticipation,[1,1])
})
test('Eye height, pillars, spray, lights and glass angle affect the visibility estimate',()=>{
 const g={x:0,z:0,h:0,life:{},actors:[{type:'person',x:0,z:-75},{type:'car',x:0,z:-12,h:0}],cars:[]}
 assert.equal(sight(g).reason,'Vehicle')
 g.vehicle='suv'
 assert.equal(sight(g).visible,true)
 g.actors.pop();g.life.dark=true
 assert.equal(sight(g).visible,false)
 g.actors[0].reflective=true
 assert.equal(sight(g).visible,true)
 // The off-axis lens moved the passenger pillar farther right.
 g.life.dark=false
 g.actors[0].x=74
 assert.equal(sight(g).visible,true)
 g.actors[0].x=97
 assert.equal(sight(g).reason,'Windshield pillar')
 g.life.look=-1.7
 assert.equal(sight(g).reason,'Outside view')
 g.cars.push({x:3,z:-8,h:0,service:'freight',v:15})
 g.v=14
 assert.equal(spray(g,false),0)
 assert.ok(spray(g,true)>.72)
})
test('Repeated misses select a focus, old success comes due, no scores invented',()=>{
 const date=20*86400000
 const history=[{date,Anticipation:[0,3],Observation:[2,2],attempts:[{id:'delivery'}]}]
 const p=planPractice(history,date)
 assert.equal(p.skill,'Anticipation')
 assert.notEqual(p.pool[0],'delivery')
 assert.equal(planPractice([{date:1,Observation:[3,3]}],date).skill,'Observation')
 assert.deepEqual(tripScores({results:[]}),{})
 assert.equal(anticipated({id:'ball',cue:1,entry:10,brake:3,end:5}),false)
 assert.equal(anticipated({id:'ball',cue:1,entry:10,brake:1,end:5,assist:2}),undefined)
})
test('Passing a nearby car can save an unmarked Saturday clip',()=>{
 const g=countyExam(.2,'sedan',false,'saturday')
 g.cars=[{x:g.x+2.5*Math.cos(g.h),z:g.z+2.5*Math.sin(g.h),h:g.h}];g.v=6
 assert.equal(closePass(g).subject,'traffic')
 g.v=0
 assert.equal(closePass(g),undefined)
})
for(const mode of ['focus','saturday'])test('Manual simulation · '+mode,()=>{
 const g=countyExam(.31,'sedan',false,mode,planPractice([])),s=g.school
 if(mode==='saturday'){
  assert.equal(s.program.length,0)
  assert.equal(climate('Sunrise',0,g.life).clock,'08:00')
  assert.equal(climate('Sunrise',1200,g.life).clock,'12:00')
 }
 for(let i=0;i<108010&&!s.done;i++){
  const pin=s.final&&s.route[s.visits]
  const nav=pin?plan({edge:g.edge,u:g.u,pin}):plan(g),v=g.v
  if(nav.junction<80&&g.next!==nav.next.id)choose(g,nav.turn)
  const r=relative(g,course(g,nav.next,Math.min(13,5+v*.6)))
  const turn=Math.min(1,Math.max(-1,Math.atan2(5.4*r.side,r.ahead**2+r.side**2)*(v+5)/4.85))
  const goal=pin&&nav.distance<12?0:nav.junction<30?4.5:11
  const sky=climate('Sunrise',g.elapsed,g.life);accumulate(g.life,sky,dt)
  countyStep(g,{gas:v<goal,brake:!goal||v>goal+1,turn,wet:sky.wet,storm:sky.storm,hour:sky.hour,weekend:true},dt)
 }
 assert.ok(s.done)
 if(s.final)assert.equal(s.visits,4,JSON.stringify([s.direction,s.visits,g.edge,g.trip,g.u,s.time]))
 else {assert.equal(s.seconds,300);assert.ok(s.results.some(e=>clues.includes(e.id)))}
 assert.equal(s.complete,true)
 assert.ok(s.track.length>50&&s.track.length<1400)
 assert.ok(s.frames.length<5000)
 assert.ok(s.results.every(e=>s.frames.some(f=>f.time>=e.start&&f.time<=e.end)))
 for(const [ok,n] of Object.values(tripScores(s)))assert.ok(ok>=0&&ok<=n&&n>0)
})

test('The same right shoulder view opens as the driver creeps past the stop line',()=>{
 const g=lesson('practice','peek',.3),e=g.school.event
 g.life.look=1.98
 g.actors=stage(e,e.delay+4.6)
 Object.assign(g,point(edges.PM,edges.PM.len-11,2.15))
 assert.equal(sight(g).reason,'Vehicle')
 Object.assign(g,point(edges.PM,edges.PM.len-6,2.15))
 assert.ok(sight(g).visible)
})

test('Natural closing gap separates early braking from an unresolved observation',()=>{
 const car={x:0,z:-21.9,h:0,u:21.9,edge:'WA',serial:1,v:6}
 const g={x:0,z:0,h:0,edge:'WA',u:0,v:11,cars:[car]}
 const e={...closingLead(g),closing:true}
 assert.equal(e.serial,1)
 watchLead(g,e,{})
 assert.equal(anticipated(e),undefined)
 watchLead(g,e,{brake:true})
 assert.equal(anticipated(e),true)
 car.z=-12
 const late={...e,assessed:false}
 watchLead(g,late,{brake:true})
 assert.equal(anticipated(late),false)
 assert.deepEqual(tripScores({results:[e,late]}).Anticipation,[1,2])
})
// Exercise the report's element bindings without a browser or a graphics driver.
test('Trip markers, visibility seek and held speed use the selected recording',t=>{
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
 const {s,e}=run('delivery',.2)
 const review=debrief()
 review.show(s,true)
 get('compare').onclick()
 assert.ok(get('sandbox').open)
 get('firstVisible').onclick()
 assert.ok(get('testSeek').value>0)
 assert.match(get('visibility').textContent,/In view/)
 get('holdSpeed').onclick()
 assert.match(get('trialResult').textContent,/Simulated contact/)
 assert.ok(get('testSpeed').disabled)
 get('holdSpeed').onclick()
 assert.equal(get('testDelay').disabled,false)
 s.track=s.frames.map(f=>({x:f.x,z:f.z,t:f.time}))
 s.exam=true;s.results.push({...e,id:'leash'})
 review.show(s,true)
 const markers=get('journey').children[1].children.filter(el=>el.tag==='g')
 assert.equal(markers.length,2)
 markers[1].onclick()
 assert.equal(get('summary').textContent,'Taut leash')
 assert.equal(get('journey').children[1].children.at(-1).attributes['aria-pressed'],true)
})

test('A stopped car only appears beyond the Prairie Ranch crest',()=>{
 const g=lesson('practice','crest',.31),s=g.school
 while(!s.done){
  const r=relative(g,course(g,plan(g).next,10))
  const turn=Math.atan2(5.4*r.side,r.ahead**2+r.side**2)*(g.v+5)/4.85
  step(g,{turn,gas:g.v<13&&g.u<=528,brake:g.u>528},dt)
 }
 const views=s.frames.map(f=>sight(f))
 assert.equal(views[0].reason,'Hill crest')
 assert.ok(views.some(v=>v.visible&&v.distance<75))
})
