import test from 'node:test'
import assert from 'node:assert/strict'
import {airborne,launch,contactScene} from '../experiments/slideways-open-road/contact-motion.mjs'
import {impactPreview} from '../experiments/slideways-open-road/anything.mjs'
import {impact} from '../experiments/slideways-open-road/impact.mjs'
import {residents} from '../experiments/slideways-open-road/streets.mjs'
import {residentRig} from '../experiments/slideways-open-road/cedar-models.mjs'
import {Group,Box3,Vector3,Mesh,BoxGeometry} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'

for(const id of ['tailstop','rider'])test(id+' stays prone after the source actor retires, including after seeking',()=>{
 const clip=impactPreview(id),start=clip.find(g=>g.life.impact),end=clip.at(-1)
 const at=t=>contactScene({...start,elapsed:start.life.impact.at+t}).actors[0]
 assert.equal(at(0).fall.angle,0)
 assert.ok(at(.42).fall.angle>0&&at(.42).fall.angle<Math.PI/2)
 const rest=at(2)
 assert.equal(rest.fall.angle,Math.PI/2)
 assert.deepEqual(rest,contactScene(end).actors[0])
 assert.equal(start.actors[0].fall,undefined)
 const scene=new Group(),block=(parent,x,y,z,w,h,d)=>{
  const m=new Mesh(new BoxGeometry(w,h,d));m.position.set(x,y,z);parent.add(m);return m
 }
 const show=residents(scene,block,true,residentRig)
 function render(actor,t){
  show({...start,elapsed:t,folks:[{...actor,activity:actor.type,model:id==='tailstop'?14:10}]})
  return scene.children.filter(o=>o.visible).map(o=>new Box3().setFromObject(o,true))
 }
 const boxes=render(rest,2)
 assert.equal(boxes.length,id==='rider'?2:1)
 for(const box of boxes)assert.ok(box.getSize(new Vector3()).y<.68)
 if(id==='rider')assert.ok(boxes[0].getCenter(new Vector3()).distanceTo(boxes[1].getCenter(new Vector3()))>1)
 assert.ok(render(start.actors[0],0).some(box=>box.getSize(new Vector3()).y>1.4))
 assert.deepEqual(render(rest,5),boxes)
})

test('a fast central contact clears the hood while a glancing strike moves outward',()=>{
 const path=launch(16,0,'squirrel'),glance=launch(16,-1,'squirrel')
 const crest=airborne(path,path.duration/2)
 assert.ok(crest.lift>2)
 assert.ok(crest.lift>airborne(launch(4,0,'squirrel'),.3).lift)
 assert.ok(airborne(glance,.4).side< -1)
 assert.ok(airborne(path,.4).forward+2.3<16*.4+2)
 assert.equal(airborne(path,path.duration).lift,0)
 assert.equal(airborne(path,path.duration+.1).lift,0)
})
test('a struck dog leaves the leash without launching the walker',()=>{
 const walker={x:2,z:3,h:0,activity:'dogwalk'}
 const g={life:{},elapsed:4,h:0,folks:[walker]}
 impact(g,12,-1,'dog',false,walker)
 g.elapsed+=.32
 const frame=contactScene(g)
 assert.ok(frame.folks[0].loose)
 assert.equal(frame.folks[0].fall,undefined)
 assert.ok(frame.actors[0].lift>1)
 assert.equal(walker.loose,undefined)
})
