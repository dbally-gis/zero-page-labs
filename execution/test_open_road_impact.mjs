import {edges} from '../experiments/slideways-open-road/network.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {crunch,impact,recoil} from '../experiments/slideways-open-road/impact.mjs'
import {lesson,step} from '../experiments/slideways-open-road/instructor.mjs'
import {create,put,simulate} from '../experiments/slideways-open-road/town.mjs'
import {setupPractice,animals} from '../experiments/slideways-open-road/living.mjs'
import {roadSound} from '../experiments/slideways-open-road/activities.mjs'

test('The impact plays before the report and remains in the clip',()=>{
 const g=lesson('instruction','text',.4)
 for(let i=0;i<1000&&!g.life.impact;i++)step(g,{gas:true},1/90)
 assert.equal(g.school.done,false)
 assert.equal(g.life.sound,'bump')
 for(let i=0;i<150;i++)step(g,{},1/90)
 assert.ok(g.school.done)
 const frames=g.school.frames.filter(f=>f.life.impact)
 assert.ok(frames.length>25)
 assert.ok(frames.some(f=>Math.abs(recoil(f))>.4))
 assert.equal(recoil(frames.at(-1)),0)
 assert.equal(g.bumps,1)
})
test('Low-speed taps are softer than high-speed crashes with peak headroom',()=>{
 const loud=crunch(48000,1),soft=crunch(48000,.1)
 const peak=a=>a.reduce((x,v)=>Math.max(x,Math.abs(v)),0)
 assert.ok(peak(loud)<.58&&peak(loud)>peak(soft)*2)
})
for(const id of Object.keys(animals).filter(k=>k!=='dog'))test('Cartoon contact preserves control · '+id,()=>{
 const g=create('free',.2);setupPractice(g,id,put)
 const o=g.life.encounters[0]
 put(g,edges[o.edge],o.u-1)
 g.v=12;o.t=.6;o.called=true
 o.members[0].progress=(6.2-2.15)/animals[id][0]
 o.members[0].delay=1
 simulate(g,{},1/90)
 assert.equal(g.life.impact.species,id)
 assert.equal(g.life.sound,'animal')
 assert.equal(g.life.encounters[0].members.filter(m=>m.bounce).length,1)
 assert.match(g.life.result,/Review/)
 const start=g.trip
 for(let i=0;i<128;i++)simulate(g,{gas:true},1/90)
 assert.equal(recoil(g),0)
 assert.ok(g.trip>start)
 assert.equal(g.bumps,1)
 assert.ok(Math.abs(o.members[0].off)>9)
})
test('Retry at identical time plays one fresh crunch',async t=>{
 const count=[]
 t.mock.method(globalThis,'fetch',async()=>{throw Error('No audio files')})
 globalThis.document={getElementById:()=>null}
 t.after(()=>{delete globalThis.document})
 const node=()=>({pan:{},playbackRate:{},connect(){return this},start(){count.push(this)},stop(){}})
 const audio={sampleRate:44100,createBuffer:()=>({copyToChannel(){}}),createBufferSource:node,createStereoPanner:node}
 const play=roadSound(audio)
 for(let i=0;i<2;i++){
  const g=lesson('instruction','text',.4)
  impact(g,18,1);play(g,true);play(g,true)
 }
 assert.equal(count.length,2)
})

import {consequence,glassStains} from '../experiments/slideways-open-road/consequence.mjs'
import {contactKind,windscreenImpact,closingSpeed} from '../experiments/slideways-open-road/impact.mjs'
import {courseDrive,courseStep} from '../experiments/slideways-open-road/roadcraft.mjs'
import {newDrive,driveStep} from '../experiments/slideways-open-road/anything.mjs'

function renderHit(g,graphic=true){
 const drops=[],words=[],labels={strong:{},b:{},p:{}}
 const c=new Proxy({createRadialGradient:()=>({addColorStop(){}}),
  ellipse:(...args)=>drops.push(args),fillText:word=>words.push(word)},
  {get:(o,k)=>o[k]??(()=>{})})
 const canvas={getContext:()=>c},caption={querySelector:k=>labels[k]}
 const render=consequence(canvas,caption,{innerWidth:1280,innerHeight:720,matchMedia:()=>({matches:false})})
 render(g);glassStains(c,g,1280,720,false,graphic);windscreenImpact(c,g,1280,720,false)
 return {drops,words,caption:!caption.hidden}
}
test('traffic spatter follows closing speed and reproduces on replay without the pedestrian caption',()=>{
 const g=newDrive(.2);g.v=11
 const b={v:10,h:g.h,turn:Math.PI}
 impact(g,closingSpeed(g,b),1,'',true);g.elapsed+=.3
 const first=renderHit(g)
 assert.ok(first.drops.length>100);assert.equal(first.caption,false)
 assert.deepEqual(renderHit(structuredClone(g)),first)
 assert.equal(renderHit(g,false).drops.length,0)
 b.turn=0;impact(g,closingSpeed(g,b),1,'',true);g.elapsed+=.3
 assert.equal(renderHit(g).drops.length,0)
 impact(g,22);g.elapsed+=.3
 assert.equal(renderHit(g).drops.length,0)
})
test('wildlife gets a comic burst without blood, including cattle',()=>{
 for(const type of ['duck','squirrel','cow','opossum','armadillo','deer','raccoon']){
  const g=newDrive(.1)
  impact(g,16,1,contactKind(type));g.elapsed+=.4
  const fx=renderHit(g)
  assert.equal(g.life.sound,'animal');assert.equal(fx.words.length,1)
  assert.equal(fx.drops.length,0);assert.equal(fx.caption,false)
 }
})
test('serious contacts retain the debrief with blood disabled',()=>{
 for(const type of ['person','guard','worker','child','bike','dog']){
  const g=newDrive(.2)
  impact(g,14,0,contactKind(type));g.elapsed+=1
  assert.deepEqual(renderHit(g,false),{drops:[],words:[],caption:true})
  assert.equal(renderHit(g).drops.length>0,type!=='child')
 }
})
test('a crossing contact in Just Drive records the full serious stop',()=>{
 const g=newDrive(.13)
 put(g,edges.WA,155);g.v=9
 g.roam.active={id:'tailstop',edge:g.edge,u:120,site:g.u,start:-2.65,delay:0,v:9,min:Infinity}
 driveStep(g,{},1/90)
 assert.equal(g.life.impact.species,'pedestrian')
 for(let i=0;i<401;i++)driveStep(g,{},1/90)
 const last=g.roam.clip.at(-1)
 assert.ok(last.elapsed-last.life.impact.at>=4.2)
 assert.ok(g.roam.clip.some(f=>renderHit(f).caption))
})
test('turning course holds the pedestrian impact before opening results',()=>{
 const g=courseDrive('crossingRight',.2,'sedan')
 const p=g.actors.find(a=>a.type==='person')
 g.x=p.x;g.z=p.z;g.v=7
 courseStep(g,{},1/90)
 assert.equal(g.school.done,false);assert.ok(g.life.impact.serious)
 for(let n=0;n<390;n++)courseStep(g,{},1/90)
 assert.ok(g.school.done);assert.ok(g.school.frames.some(f=>renderHit(f).caption))
})
test('instant replay plays one crunch across distinct frame objects',t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error('No audio files')})
 globalThis.document={getElementById:()=>null}
 t.after(()=>{delete globalThis.document})
 let hits=0
 const node=()=>({pan:{},playbackRate:{},connect(){return this},start(){hits++},stop(){}})
 const play=roadSound({sampleRate:8000,createBuffer:()=>({copyToChannel(){}}),createBufferSource:node,createStereoPanner:node})
 const g=newDrive(.2)
 impact(g,18,1,'',true)
 const clip=[g,{...g,elapsed:g.elapsed+.1}]
 for(const frame of clip)play(frame,true,false,clip)
 assert.equal(hits,1)
})

import {crushShape,cabinGain,changeBody} from '../experiments/slideways-open-road/impact.mjs'
import {playerCar} from '../experiments/slideways-open-road/exterior.mjs'
import {impactPreview,service} from '../experiments/slideways-open-road/anything.mjs'
import {Scene} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'

test('previews use three real contacts and preserve the pre-impact frame',()=>{
 for(const [id,sound] of [['wheels','bump'],['tailstop','critical'],['returner','animal']]){
  const frames=impactPreview(id),end=frames.at(-1)
  assert.ok(!frames[0].life.fracture&&!frames[0].life.impact)
  assert.equal(end.bumps,1);assert.equal(end.life.sound,sound)
  assert.equal(!!end.life.fracture,sound!=='animal')
  assert.equal(!!crushShape(end),id==='wheels')
  assert.ok(end.elapsed-end.life.impact.at>4.2)
 }
})
test('3D hood folds asymmetrically and recovers on rewind or service',()=>{
 const scene=new Scene(),draw=playerCar(scene),g=newDrive(.2)
 const hood=scene.children[0].children[2],positions=()=>hood.geometry.attributes.position.array.slice()
 draw(g,true,0,true);const before=positions()
 impact(g,22,-1,'',true);g.elapsed+=5
 const recorded=structuredClone(g)
 draw(g,true,0,true);const folded=positions()
 assert.ok(folded.every(Number.isFinite))
 const lift=[0,0]
 for(let i=0;i<before.length;i+=3){
  const side=Number(before[i]>0)
  lift[side]=Math.max(lift[side],folded[i+1]-before[i+1])
 }
 assert.ok(lift[0]>lift[1]&&lift[0]>.24)
 assert.ok(service(g,'sedan'))
 draw(g,true,0,true);assert.deepEqual(positions(),before)
 assert.equal(g.life.fracture,undefined)
 draw(recorded,true,0,true);assert.deepEqual(positions(),folded)
})
test('a smaller tap cannot remove broken glass and county cars keep their own damage',()=>{
 const g=newDrive(.1)
 impact(g,18,1,'',true);g.elapsed+=6;impact(g,2,-1,'',true)
 assert.equal(g.life.fracture.speed,18)
 changeBody(g,'truck');assert.ok(!g.life.fracture)
 changeBody(g,'sedan');assert.equal(g.life.fracture.speed,18)
})
test('hard impacts scatter glass after the first second and duck the cabin smoothly',()=>{
 const g=newDrive(.2)
 impact(g,23,0,'',true);assert.ok(cabinGain(g)<.12)
 g.elapsed+=1.3;assert.ok(cabinGain(g)>.2&&cabinGain(g)<.95)
 g.elapsed+=1;assert.equal(cabinGain(g),1)
 const data=crunch(48000,1)
 assert.ok(data.slice(72000).some(n=>Math.abs(n)>.015))
 assert.ok(data.slice(-4800).every(n=>Math.abs(n)<.001))
 assert.ok(crunch(48000,1,true).every(n=>Math.abs(n)<.33))
})
