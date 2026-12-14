import {test} from 'node:test'
import assert from 'node:assert/strict'
import {adaptive,setDetail,detail} from '../experiments/slideways-open-road/detail-level.mjs'
import {coachGeometry,foxRig} from '../experiments/slideways-open-road/county-models.mjs'
import {photograph} from '../experiments/slideways-open-road/graphics.mjs'
import {verge,caution,deliveries} from '../experiments/slideways-open-road/county-routines.mjs'
import {sampleRun,transferDrive,attempt,findings,whatIf,summarize} from '../experiments/slideways-open-road/second-chance.mjs'
import {edges,point} from '../experiments/slideways-open-road/network.mjs'

test('welded coupe panels have valid indices and four independent axles',()=>{
 const parts=coachGeometry()
 assert.deepEqual([...new Set(parts.map(m=>m.axle))],[-1,0,1,2,3])
 for(const {geometry:g} of parts){
  const p=g.attributes.position
  assert.equal(p.count,g.attributes.normal.count)
  assert.ok(g.index.array.every(i=>i<p.count))
  assert.ok(p.array.every(Number.isFinite))
 }
})
test('embedded GLB fox has animated bones and an embedded PNG',()=>{
 const rig=foxRig(png=>{assert.deepEqual([...png.slice(1,4)],[80,78,71])})
 const frame=(n,t)=>{
  rig.pose(n,t);rig.root.updateMatrixWorld(true)
  return rig.root.children[1].skeleton.bones.flatMap(b=>b.matrixWorld.elements)
 }
 for(const i of [0,1,2]){
  const first=frame(i,.1)
  assert.ok(first.every(Number.isFinite))
  assert.notDeepEqual(first,frame(i,.32))
  assert.deepEqual(first,frame(i,.1))
 }
})
test('auto adjusts only after sustained slow or fast frames',()=>{
 setDetail(2);const tick=adaptive()
 for(let i=0;i<50;i++)tick(50)
 assert.equal(detail,2)
 for(let i=0;i<50;i++)tick(50)
 assert.equal(detail,1)
 for(let i=0;i<800;i++)tick(16)
 assert.equal(detail,2)
})
test('three locations and three skies match at identical playheads',()=>{
 for(const edge of ['WA','BC','AB'])for(const sky of ['Noon','Rain','Night']){
  const a=photograph(edge,sky,3.5),b=photograph(edge,sky,3.5)
  assert.deepEqual(a.cars,b.cars)
  assert.equal(a.x,b.x);assert.equal(a.h,b.h)
  assert.equal(a.life.days.auto,false)
 }
})
test('startled fox stays off the pavement and remembers fleeing on return',()=>{
 const g=photograph('BC','Noon',1)
 g.u=191;verge(g);g.elapsed+=1;verge(g)
 assert.equal(g.vergeFox.gait,2)
 assert.ok(g.vergeFox.side>8)
 g.elapsed+=2;verge(g);assert.ok(!g.vergeFox)
 const copy=structuredClone(g);verge(copy);assert.ok(!copy.vergeFox)
})
test('one courier trip per actual delivery stop',()=>{
 const a={...point(edges.LF,100),edge:'LF',service:'delivery',v:0,u:100,curb:1.7}
 const g={...a,cars:[a],hour:12,elapsed:2}
 const cast=[];deliveries(g,cast)
 assert.ok(cast[0].bag)
 g.elapsed+=4;deliveries(g,cast)
 assert.equal(cast.at(-1).bag,false)
 g.elapsed+=3;deliveries(g,cast);deliveries(g,cast)
 assert.equal(a.delivered,1);assert.equal(cast.length,2)
})
test('a braking leader changes following behavior beyond the junction',()=>{
 const a={follow:1.1,v:12},g={elapsed:5}
 assert.ok(caution(g,a,{braking:true,serial:8},14,12)<12)
 assert.equal(a.cause,8)
 g.elapsed=10;assert.ok(caution(g,a,null,90,12)<12)
 g.elapsed=30;assert.equal(caution(g,a,null,90,12),12)
})
test('the teaching example produces different outcomes with identical steering',()=>{
 const r=sampleRun()
 assert.equal(summarize(r.track).contact,true)
 for(const kind of ['speed','brake']){
  const branch=whatIf(r,kind)
  assert.equal(summarize(branch.track).contact,false)
  assert.deepEqual(branch.inputs.map(f=>f.input.turn),r.inputs.map(f=>f.input.turn))
 }
})
function drive(skill){
 const trial=attempt(transferDrive(skill,'ML').g)
 for(let i=0;i<900;i++)trial.tick({look:i===7?.56:0,mirror:i===5,brake:i>=305,gas:i<305,turn:0,hour:12},1/90)
 return trial.finish()
}
for(const skill of ['space','animals','debris','crossing'])test(skill+' timeline is seekable and branches leave the original intact',()=>{
 const r=drive(skill),initial=structuredClone(r)
 const {events}=findings(r)
 assert.ok(events.find(e=>e.name==='First cue'))
 assert.ok(events.find(e=>e.name==='Mirror key'))
 assert.ok(events.find(e=>e.name==='Look input'))
 assert.ok(events.every(e=>e.time>=0&&e.time<=r.end))
 const branch=whatIf(r,'brake'),slow=whatIf(r,'speed')
 assert.equal(branch.end,r.end)
 assert.ok(Math.abs(slow.track[0].v-r.track[0].v+2.2352)<1e-6)
 assert.deepEqual(r,initial)
 if(skill==='crossing')assert.ok(summarize(branch.track).speed<summarize(r.track).speed)
 if(skill==='animals')assert.match(findings(r).tip,/trailing duck/)
})
