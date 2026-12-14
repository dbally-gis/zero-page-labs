import {test} from 'node:test'
import assert from 'node:assert/strict'
import {laneWarning,occupied,warnings,rumble,driverAids} from '../experiments/slideways-open-road/driver-aids.mjs'
import {photograph} from '../experiments/slideways-open-road/graphics.mjs'
import {lesson,step} from '../experiments/slideways-open-road/instructor.mjs'
import {shift} from '../experiments/slideways-open-road/network.mjs'
import {motion} from '../experiments/slideways-open-road/climate.mjs'

const road=()=>photograph('IJ','Noon',0)
test('departure identifies the nearest boundary on both expressway lanes',()=>{
 const g=road()
 for(const [d,side] of [[2.15,0],[1,-1],[3.35,1],[5,-1],[6.16,0],[7.4,1]]){
  g.d=d;assert.equal(laneWarning(g),side)
 }
 g.life.blink=1;assert.equal(laneWarning(g),0)
 g.life.blink=-1;assert.equal(laneWarning(g),1)
 g.v=2;assert.equal(laneWarning(g),0)
})
test('ignore unmarked and junction areas, warn before an unintended crossing',()=>{
 const g=road();g.d=3.01;g.yaw=.1
 assert.equal(laneWarning(g),1)
 g.u=4;assert.equal(laneWarning(g),0)
 g.yard={};g.u=400;assert.equal(laneWarning(g),0)
})
test('traffic classification rejects oncoming and parked vehicles',()=>{
 const g=road()
 g.cars=[{...shift(g,-3,-2),h:g.h+Math.PI,v:12},{...shift(g,3),parked:true}]
 assert.equal(occupied(g),0)
 g.folks=[{...shift(g,-2,-1),activity:'bike'}]
 assert.equal(occupied(g),1)
 g.actors=[{...shift(g,4,-11),type:'motorcycle',v:26}]
 assert.equal(occupied(g),3)
 g.actors[0].v=12;assert.equal(occupied(g),1)
})
test('preview distinguishes drift, occupancy, then risk',()=>{
 const read=warnings(),sample=t=>read(photograph('IJ','Noon',t))
 assert.equal(sample(1.5).lane,-1)
 assert.equal(sample(4).R,true);assert.equal(sample(4).conflict,0)
 assert.equal(sample(5).conflict,1)
 assert.equal(sample(7).R,false)
})
test('debounce dropouts, limit pulses and clear state after seeking',()=>{
 const g=photograph('IJ','Rain',5),read=warnings()
 assert.ok(read(g).pulse);g.elapsed+=.06;assert.ok(!read(g).pulse)
 g.cars=[];g.elapsed+=.1;assert.ok(read(g).R)
 g.elapsed+=.22;assert.ok(!read(g).R)
 g.elapsed=1;assert.ok(!read(g).R)
})
for(const id of ['blind','shoulder'])test(id+' lesson lights the right mirror without changing simulation state',()=>{
 const g=lesson('instruction',id,.52)
 for(let i=0;i<450&&!g.school.done;i++){
  step(g,{},1/90)
  if(occupied(g)){
   const before=structuredClone(g)
   assert.ok(warnings()(g).R);assert.deepEqual(g,before);return
  }
 }
 assert.fail('No adjacent vehicle detected')
})
test('controller pulses are optional and tolerate unavailable hardware',()=>{
 let result
 rumble({vibrationActuator:{playEffect:(id,opts)=>{result={id,opts}}}},true)
 assert.equal(result.id,'dual-rumble');assert.equal(result.opts.duration,230)
 rumble(null);rumble({vibrationActuator:{playEffect(){throw Error('disconnected')}}})
})
test('no overlays during exams or parking, or when disabled',()=>{
 const els={},get=k=>els[k]??={value:'visual',classList:{toggle(){}}}
 const show=driverAids(get),g=photograph('IJ','Night',5)
 show(g);assert.equal(els.rightSpot.hidden,false)
 for(const fields of [{school:{exam:true}},{yard:{}},{reverse:true},{walk:{}}]){
  show({...g,...fields});assert.equal(els.driverAids.hidden,true)
 }
 els.aidMode.value='off';show(g);assert.equal(els.driverAids.hidden,true)
})
test('normal cockpit travel is damped without clamping lateral acceleration',()=>{
 const g=road();g.life.springs=[.04,.01,.01,-.02];g.steer=.4
 const m=motion(g)
 assert.equal(m.lat,8);assert.ok(Math.abs(m.bump)<.014)
 assert.ok(m.pitch>0&&m.pitch<.009);assert.ok(m.roll>0&&m.roll<.01)
})
