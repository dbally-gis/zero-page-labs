import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {trip,place,reference} from '../experiments/slideways-open-road/cedar-route.mjs'
import {castModels} from '../experiments/slideways-open-road/cedar-models.mjs'
import {sightline,response,driver} from '../experiments/slideways-open-road/sightline.mjs'

test('the parcel van hides the walker until the crossing, including on rewind',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1.8,.06,650)
 const draw=castModels(scene),sample=sightline(scene,cam),g=trip()
 function frame(t){
  place(g,t,reference(t));draw(g,true)
  cam.position.set(g.x,1.45,g.z);cam.rotation.set(-.048,-g.h,0,'YXZ')
  cam.updateMatrixWorld();scene.updateMatrixWorld()
  return sample()
 }
 assert.ok(frame(54))
 assert.equal(frame(56),null)
 assert.equal(frame(57.4),null)
 const cue=frame(59)
 assert.ok(cue.x>.45&&cue.x<.64&&cue.y>.35&&cue.y<.6)
 assert.equal(frame(57.4),null)
 assert.deepEqual(frame(59),cue)
 scene.getObjectByName('cedar-van').position.z+=14
 scene.updateMatrixWorld()
 assert.ok(sample())
 frame(57.4)
 scene.getObjectByName('cedar-van').position.z+=14
 scene.updateMatrixWorld()
 assert.ok(sample())
})
test('signal timing distinguishes early, late and missing responses',()=>{
 assert.match(response(58.5,58),/0.50 s before/)
 assert.match(response(58.5,59.2),/0.70 s after/)
 assert.match(response(58.5,null),/No signal/)
 assert.match(response(null,59),/No clear/)
})
test('braking and lateral load move the eye within bounds and seeking resets it',()=>{
 const step=driver(),g={elapsed:5,s:10,v:8,steer:0}
 step(g,1)
 const p=step({...g,elapsed:5.1,v:7,steer:.28},0)
 assert.ok(p.nod>0&&p.nod<.031&&p.lean>0&&p.lean<.09&&p.adapt>0)
 assert.deepEqual(step(g,0),driver()(g,0))
})

import {optics,spraySource} from '../experiments/slideways-open-road/cedar-air.mjs'
import {climate,conditions} from '../experiments/slideways-open-road/climate.mjs'
test('county glass respects precipitation, camera, beam direction and wiper state',()=>{
 const g=trip()
 for(const mode of conditions){
  const sky=climate(mode,0,g.life)
  const o=optics(g,sky,false)
  assert.equal(o.glass,['Rain','Storm'].includes(mode))
  assert.equal(o.blade,-1)
  assert.ok(o.mist>=0&&Number.isFinite(o.daylight))
  assert.equal(optics(g,sky,true,1).beams,0)
 }
 const rain=climate('Rain',0,g.life)
 assert.ok(optics(g,rain,true).blade>0)
 assert.ok(optics(g,rain,true).beams>0)
 assert.equal(optics(g,{...rain,snow:true}).glass,false)
 for(const other of [{walk:{}},{preview:{}},{life:{camera:2}}]){
  const v=optics({...g,...other},rain)
  assert.equal(v.glass,false)
  assert.equal(v.driverView,false)
 }
})
test('spray follows the nearest moving vehicle on either axis',()=>{
 const g=trip()
 const car={x:g.x,z:g.z+8,v:8,h:Math.PI}
 g.cars=[car]
 g.actors=[{...car,type:'person',z:g.z},{...car,type:'car',z:g.z+15}]
 assert.equal(spraySource(g),car)
 car.v=0
 assert.equal(spraySource(g),g.actors[1])
 g.actors[1].z+=55
 assert.equal(spraySource(g),null)
})
