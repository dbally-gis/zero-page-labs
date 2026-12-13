import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {wetEye,conditionsForC,countyLeaves} from '../experiments/slideways-open-road/county-cinema.mjs'
import {trafficModel,residentRig} from '../experiments/slideways-open-road/cedar-models.mjs'
import {edges,point} from '../experiments/slideways-open-road/network.mjs'
import {newDrive,driveStep} from '../experiments/slideways-open-road/anything.mjs'
import {put} from '../experiments/slideways-open-road/town.mjs'
import {stage} from '../experiments/slideways-open-road/situations.mjs'
import {impact,closingSpeed,reportDelay} from '../experiments/slideways-open-road/impact.mjs'
import {contactScene} from '../experiments/slideways-open-road/contact-motion.mjs'
import {roadView} from '../experiments/slideways-open-road/roadcraft-view.mjs'
import {yardView} from '../experiments/slideways-open-road/yard-view.mjs'

test('mirror eye crosses the plane on flat pavement and on the ten percent grade',()=>{
 assert.ok(Math.abs(wetEye({x:0,z:0},{x:0,y:1.522,z:0}).y+1.478)<1e-8)
 const p=wetEye({x:-2400,z:200},{x:-2400,z:200,y:6.522})
 assert.ok(Math.abs((p.y+6.522)/2-5.022+.1*(p.z-200)/2)<1e-8)
 assert.ok(p.z<200)
})
test('wet reflections respect snow and the lighting does not lift night or fog',()=>{
 const wet={day:1,bank:0,rain:true,wet:true}
 assert.equal(conditionsForC(wet,'Rain',0).reflect,true)
 assert.equal(conditionsForC({...wet,snow:true},'Rain',0).reflect,false)
 assert.equal(conditionsForC(wet,'Fog',0).glow,0)
 assert.equal(conditionsForC({...wet,day:0},'Rain',0).autumnSky,0)
})
test('county leaf batches are finite on each directed edge',()=>{
 globalThis.matchMedia=()=>({matches:false})
 const s=new T.Scene(),draw=countyLeaves(s)
 for(const [edge,e] of Object.entries(edges)){
  draw({edge,u:e.len/2,...point(e,e.len/2),life:{season:1},elapsed:1})
  for(const mesh of s.children)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite),edge)
 }
})
test('brakes are independent and gestures have animated joints',()=>{
 const a=new T.Group(),b=new T.Group()
 for(const car of [a,b])trafficModel(car,0x446688,false)
 assert.notEqual(a.userData.brakes[0].material,b.userData.brakes[0].material)
 assert.deepEqual(a.userData.blinkers.map(x=>x.children.length),[2,2])
 const rig=residentRig(new T.Group(),0x225533,0xca9f88)
 rig.pose({phase:1},.4)
 assert.notEqual(rig.arms[0].rotation.x,rig.arms[1].rotation.x)
 assert.ok(rig.head.rotation.y)
})
test('parking and freeway tile changes preserve the wet material',()=>{
 const s=new T.Scene(),mat=new T.MeshStandardMaterial()
 mat.addEventListener('dispose',()=>assert.fail('shared material released'))
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})}
 const draw=roadView(s,mat)
 draw({road:{id:'freeway',high:true},z:-1400})
 assert.ok(s.children.some(tile=>tile.children.some(m=>m.material===mat)))
 draw({z:0})
 const yard=yardView(s,parent=>{const m=new T.Mesh();parent.add(m);return m},mat)
 for(const id of ['parallel','hill']){
  yard({id,origin:{x:0,z:0},goal:{x:0,z:0,h:0,w:3,l:6},boxes:[]})
  assert.equal(s.children.at(-1).children[0].material,mat)
 }
})
test('actual distracted head-on traffic counts both speeds once',()=>{
 const g={...point(edges.WA,400,2.15),v:11}
 const b=stage({id:'glance',edge:'WA',site:400,delay:0},32/11)[0]
 assert.ok(Math.abs(closingSpeed(g,b)-22)<.001)
})
test('a red light runner can strike a stopped driver',()=>{
 const g=newDrive(.35)
 put(g,edges.WA,211);g.cars=[];g.folks=[]
 g.roam.active={id:'runner',edge:g.edge,junction:true,u:g.u,site:g.u,v:11,delay:0,start:-2,r:.5,min:Infinity}
 driveStep(g,{hour:1},1/90)
 assert.equal(g.life.impact.traffic,true)
 assert.equal(reportDelay(g.life.impact,1),2.8)
})
test('only the struck duck leaves the road, then lands without windshield damage',()=>{
 const g={elapsed:0,h:0,life:{},actors:[0,1].map(x=>({type:'duck',x,z:0}))}
 impact(g,20,1,'duck',true,g.actors[1]);g.elapsed=.58
 assert.equal(contactScene(g).actors[0],g.actors[0])
 assert.ok(contactScene(g).actors[1].lift>1)
 assert.equal(g.life.fracture,undefined)
 assert.equal(g.life.crush,undefined)
 g.elapsed=g.life.impact.launch.duration
 assert.equal(contactScene(g).actors[1].lift,0)
})
