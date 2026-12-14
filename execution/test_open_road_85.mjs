import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pedals,wheelInput,suspension,cabins,handPose} from '../experiments/slideways-open-road/ride.mjs'
import {displacement} from '../experiments/slideways-open-road/driving-room.mjs'
import {voices} from '../experiments/slideways-open-road/powertrain.mjs'
import {planLane,intentions} from '../experiments/slideways-open-road/intentions.mjs'
import {mergeDrive,mergeCheck,tutor,drawRoute} from '../experiments/slideways-open-road/road-tutor.mjs'
import {attempt} from '../experiments/slideways-open-road/second-chance.mjs'
import {occupied} from '../experiments/slideways-open-road/driver-aids.mjs'
import {edges,point} from '../experiments/slideways-open-road/network.mjs'
import {fleet} from '../experiments/slideways-open-road/town.mjs'
const dt=1/90
test('progressive keys limit highway turn-in, release pedals and leave analog inputs intact',()=>{
 const slow=pedals(),fast=pedals(),keys={turn:1,gas:true}
 assert.ok(slow.step(keys,{},1,dt).turn>fast.step(keys,{},25,dt).turn)
 assert.equal(fast.step({...keys,brake:true},{},25,dt).gas,0)
 assert.deepEqual(fast.step({},{turn:.4,gas:.5},25,dt),{turn:.4,gas:.5,brake:0})
})
test('wheel calibration accepts swapped axes, inverted polarity and deadband',()=>{
 assert.deepEqual(wheelInput([.015,-1,1],'21',-1),{turn:0,gas:1,brake:0})
 assert.deepEqual(wheelInput([0,1]),{})
})
test('synthetic camera patch follows translation and rejects featureless movement',()=>{
 const a=Uint8Array.from({length:3072},(_,i)=>i*i%251),b=a.slice()
 b.set(a.slice(0,-132),132)
 assert.deepEqual(displacement(a,b),{dx:4,dy:2})
 assert.deepEqual(displacement(a,new Uint8Array(3072)),{dx:0,dy:0})
})
test('interpolation is display only, yields to collisions and skips teleports',()=>{
 const g=mergeDrive('on'),r=suspension(),x=g.x
 r.before(g);g.x++;g.elapsed+=dt
 assert.equal(r.frame(g,dt/2).x,x+.5)
 assert.equal(g.x,x+1)
 g.bumps++;assert.equal(r.frame(g,0),g)
 r.before(g);g.x+=30;assert.equal(r.frame(g,0),g)
})
test('traffic uses its own clock away from the player',()=>{
 const g=mergeDrive('on'),r=suspension()
 g.cars=[{...point(edges.IJ,440,2),serial:0,edge:'IJ',u:440}]
 g.trafficTime=.045;r.before(g);g.cars[0].u+=1;g.elapsed+=dt
 assert.ok(r.frame(g,dt/2).cars[0].u<441)
})
test('each selectable car has a unique harmonic spectrum and trim',()=>{
 for(const bank of [voices,cabins])assert.equal(new Set(Object.keys(fleet).map(k=>bank[k][0].toString())).size,6)
 assert.ok(handPose(.18,1).z>0)
})
test('fast closing driver causes a planned pass to be abandoned',()=>{
 const g=mergeDrive('on'),a={edge:g.edge,u:450,lateral:2.15,passUntil:600,v:18}
 for(let n=0;n<12;n++)planLane(g,a,true,.055)
 assert.equal(a.decision,1)
 g.d=6.16;g.v=39
 assert.equal(planLane(g,a,true,.055),false)
 assert.equal(a.passUntil,0)
})
test('passenger waits for a full stop before walking',()=>{
 const g=mergeDrive('on'),a={edge:'WA',u:100,serial:3,v:10,round:1}
 g.community=[]
 const advance=()=>intentions(g,a,edges.WA,edges.AB,100,15,.05)
 assert.equal(advance(),0);assert.equal(g.community.length,0)
 a.v=0;for(let i=0;i<21;i++)advance()
 assert.equal(g.community[0].type,'person')
})
test('slow motorcycle moves toward the divider behind queued cars',()=>{
 const g=mergeDrive('on'),a={edge:'IJ',u:420,v:3,motorcycle:true}
 g.cars=[{edge:'IJ',u:432,v:1}]
 intentions(g,a,edges.IJ,edges.JI,500,22,.05)
 assert.ok(a.bias>0)
})
function trial(mode,when,check=true){
 const g=mergeDrive(mode),run=attempt(g),observer=mergeCheck()
 for(let i=0;i<1080;i++){
  const t=i*dt,turn=t<when?0:Math.max(-1,Math.min(1,(6.1-g.d)*.12-g.yaw*2.3))
  const input={hour:12,turn,look:check&&t>when-.6&&t<when?1.9:0,mirror:check&&t<when&&t>when-1}
  if(t>when-.5)g.life.blink=1
  run.tick(input,dt);observer.tick(g,input,dt)
  if(i===10)assert.equal(occupied(g),2)
 }
 return {...observer.result(g),d:g.d,u:g.u}
}
test('the same checked merge succeeds on both warning settings with identical trajectories',()=>{
 const a=trial('on',6),b=trial('off',6)
 assert.equal(a.reason,'Clear, checked merge')
 assert.deepEqual({...a,mode:'off'},b)
})
test('moving while the motorcycle is alongside fails even with checks',()=>{
 assert.equal(trial('on',1).reason,'Contact recorded')
})
test('a completed merge without observation inputs is distinguished',()=>{
 assert.equal(trial('off',6,false).reason,'Mirror command missing')
})
test('coach debounces held checks and recognizes sustained short gaps',()=>{
 const g=mergeDrive('on'),report=tutor(),spoken=[]
 g.cars=[{...point(edges.IJ,420,2.15),v:15}]
 for(let i=0;i<180;i++){g.elapsed+=dt;report.tick(g,{mirror:true,look:1},null,s=>spoken.push(s))}
 assert.equal(report.stats.looks,1);assert.equal(report.stats.mirrors,1)
 assert.equal(report.advice(),'space');assert.equal(spoken.length,1)
})

test('short straight route retains time, speed and stopping context',()=>{
 const g=mergeDrive('on'),report=tutor(),labels=[]
 for(let i=0;i<50;i++){g.elapsed+=.11;g.z+=1;g.v=i<30?15:0;report.tick(g,{look:0})}
 const canvas=new Proxy({fillText:t=>labels.push(t)},{get:(o,k)=>o[k]||(()=>{})})
 drawRoute(canvas,report,true)
 assert.ok(labels.includes('Peak 34 mph'))
 assert.ok(labels.includes('Now'))
 assert.equal(report.path.at(-1).v,0)
})

test('a stopped driver invites a waiting driver briefly without removing conflicting traffic',()=>{
 const g=mergeDrive('on'),a={edge:'WE',u:edges.WE.len-12,v:0,style:'patient',round:1,serial:1}
 Object.assign(g,{edge:'FE',u:edges.FE.len-15,cars:[{edge:'JE',v:10,u:edges.JE.len-7}]})
 const advance=()=>intentions(g,a,edges.WE,edges.EW,12,10,.05)
 assert.equal(advance(),0)
 assert.ok(a.invite)
 assert.equal(g.cars[0].v,10)
 g.elapsed+=3
 assert.equal(advance(),10)
 assert.equal(a.invite,false)
})
test('a queue across the junction makes an impatient driver stop in the box',()=>{
 const g=mergeDrive('on'),a={edge:'WE',serial:2,u:edges.WE.len-7,style:'aggressive',v:4}
 g.cars=[{edge:'EF',u:6,v:0}]
 assert.equal(intentions(g,a,edges.WE,edges.EF,7,10,.05),0)
 assert.ok(a.blocking)
 g.cars[0].v=3
 assert.equal(intentions(g,a,edges.WE,edges.EF,7,10,.05),10)
})
test('a rescue approach reaches multiple cars upstream',()=>{
 const g=mergeDrive('on')
 g.cars=[{edge:'WA',service:'rescue',u:50,v:18}]
 for(const u of [76,113]){
  const a={edge:'WA',serial:4,u,v:11}
  assert.ok(intentions(g,a,edges.WA,edges.AB,90,11,.05)<11)
  assert.equal(a.indicator,1)
 }
})
