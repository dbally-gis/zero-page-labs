import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {driverAxis,eyeSide,forwardAxis,projectSeat,mirrorLayout} from '../experiments/slideways-open-road/driver-seat.mjs'
import {verticalFov} from '../experiments/slideways-open-road/sight.mjs'
test('straight ahead projects over the wheel at each desktop aspect and zoom',()=>{
 for(const aspect of [4/3,16/9,21/9])for(const zoom of [-8,0,10]){
  const cam=new PerspectiveCamera(66,aspect,.06,650)
  const x=()=>.5+.5*new Vector3(0,0,-30).project(cam).x
  projectSeat(cam,verticalFov(aspect,zoom),forwardAxis())
  assert.ok(Math.abs(x()-driverAxis)<1e-6)
  assert.ok(Math.abs(x()-.38)<1e-6)
  assert.ok(Math.abs((1-x())-.62)<1e-6)
  projectSeat(cam,cam.fov,.5)
  assert.equal(x(),.5)
 }
})
test('lean and shoulder checks keep the lateral origin and view independent',()=>{
 assert.equal(eyeSide({}),-.41)
 assert.ok(Math.abs(eyeSide({lean:.1})+.31)<1e-6)
 assert.equal(forwardAxis(1.9),.5)
 assert.equal(forwardAxis(-1.9),.5)
})
test('mirror shifts toward passenger except during checks and reversing',()=>{
 const center=g=>mirrorLayout({life:{},...g},1440,900).center
 assert.equal(center({}),1440*.62)
 assert.equal(center({life:{check:true}}),720)
 assert.equal(center({yard:{id:'market'}}),720)
 assert.equal(center({yard:{id:'lot'},backCamera:true}),720)
 assert.equal(center({yard:{id:'parallel'},reverse:true}),720)
})
