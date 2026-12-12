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
