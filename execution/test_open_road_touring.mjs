import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {playerCar} from '../experiments/slideways-open-road/exterior.mjs'
import {touring} from '../experiments/slideways-open-road/touring.mjs'
import {photograph} from '../experiments/slideways-open-road/graphics.mjs'
import {setDetail} from '../experiments/slideways-open-road/detail-level.mjs'
const drive=()=>photograph('BC','Noon',0)
test('rider camera sees a transparent cabin with four steered or rolling wheels',()=>{
 const {car,update}=touring(new Scene(),0x316f75),g=drive()
 const window=car.getObjectByName('Tinted safety glass')
 assert.ok(window.material.transparent&&!window.material.depthWrite)
 g.steer=.2;g.s=3;update(g,false)
 assert.equal(car.userData.wheels.length,4)
 for(const hub of car.userData.wheels){
  assert.ok(hub.getObjectByName('Grooved radial'))
  assert.equal(hub.rotation.y,hub.position.z<0?-.2:0)
  assert.ok(hub.rotation.x>7)
 }
})
test('brake and signal phases rewind without leaking between cars',()=>{
 const scene=new Scene(),a=touring(scene,0x316f75),b=touring(scene,0x316f75),g=drive()
 const kit=a.car.userData
 g.life.blink=1;g.acceleration=-3;a.update(g,true);b.update({...g,acceleration:0},false)
 assert.deepEqual(kit.blinkers.map(v=>v.visible),[false,true])
 assert.notEqual(kit.brakes[0].material.color.getHex(),b.car.userData.brakes[0].material.color.getHex())
 assert.notEqual(kit.head[0].material.color.getHex(),b.car.userData.head[0].material.color.getHex())
 g.elapsed=.55;a.update(g,true);assert.ok(kit.blinkers.every(v=>!v.visible))
 g.elapsed=0;a.update(g,true);assert.ok(kit.blinkers[1].visible)
})
test('one exterior at a time across damage, service, quality and cockpit changes',()=>{
 const scene=new Scene(),draw=playerCar(scene),g=drive()
 const visible=()=>scene.children.filter(c=>c.visible).map(c=>c.name)
 draw(g,false,0,false);assert.deepEqual(visible(),[])
 draw(g,true,0,false);assert.deepEqual(visible(),['Cedar Touring'])
 g.life.damage=.3;draw(g,true,0,false);assert.deepEqual(visible(),[''])
 g.life.damage=0;draw(g,true,0,false);assert.deepEqual(visible(),['Cedar Touring'])
 setDetail(0);draw(g,true,0,false);assert.deepEqual(visible(),['']);setDetail(2)
 draw(g,false,0,false);assert.deepEqual(visible(),[])
 assert.equal(scene.children.length,2)
})