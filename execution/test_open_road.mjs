import test from 'node:test'
import assert from 'node:assert/strict'
import {at,cafe,home,crossings,lane,goal,start,step,length,resetLane,lights,traffic,wrap} from '../experiments/slideways-open-road/drive.mjs'

function tick(g,seconds,input={}){
 for(let i=0;i<Math.round(seconds*90);i++)step(g,input,1/90)
}
function parked(s=cafe){
 return {...start(.5),s,d:lane(s)}
}
for(const wet of [false,true])test('Breakfast circuit from rest '+(wet?'in rain':'in dry weather'),()=>{
 const g=start(.32)
 for(let i=0;i<46000&&g.leg!==2;i++){
  const gap=goal(g)-g.s
  const brake=gap<=g.v*g.v/(wet?8.8:14)+1
  step(g,{gas:g.v<16&&!brake,brake,wet,assist:true},1/90)
  assert.ok(Number.isFinite(g.d))
 }
 assert.equal(g.leg,2)
 assert.ok(Math.abs(g.s-home-length)<8)
 assert.equal(g.history.length,100)
 const end=g.elapsed
 tick(g,3,{gas:true})
 assert.equal(g.elapsed,end)
})
test('Parking needs a sustained stop inside the pickup lane',()=>{
 const g=parked()
 tick(g,.85);assert.equal(g.leg,0)
 g.d+=2;tick(g,2);assert.equal(g.leg,0)
 g.d=lane(cafe);tick(g,1.3);assert.equal(g.leg,1)
 assert.equal(goal(g),length+home)
})
test('Driving through the window zone does not collect breakfast',()=>{
 const g=parked(cafe-7);g.v=11;tick(g,2)
 assert.equal(g.leg,0)
})
test('Passing the diner can be recovered without skipping pickup',()=>{
 const g=parked(cafe+15);resetLane(g)
 assert.ok(g.s<cafe-8)
 assert.equal(g.leg,0)
 assert.equal(g.d,lane(g.s))
})
test('Rain increases stopping distance',()=>{
 const stop=wet=>{const g=start();g.v=20;tick(g,6,{brake:true,wet});return g.s}
 assert.ok(stop(true)>stop(false)+10)
})
test('Cruise releases under braking',()=>{
 const g=start();g.cruise=g.v=12;tick(g,2)
 assert.equal(g.v,12)
 tick(g,.2,{brake:true});assert.equal(g.cruise,0)
 assert.ok(g.v<11)
})
test('Gentle braking keeps more coffee in the cup',()=>{
 const coffee=gentle=>{const g=parked(cafe+150);g.leg=1;g.v=12;tick(g,4,{brake:true,gentle});return g.coffee}
 assert.ok(coffee(true)>coffee(false))
})
test('The seam is continuous approaching home',()=>{
 const a=at(length-.01,2),b=at(.01,2)
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.08)
})
test('Red light crossing counts once',()=>{
 const g=parked(crossings[0]-10);g.elapsed=18;g.v=10;tick(g,.6)
 assert.equal(g.reds,1)
})
test('Opposing traffic clears both junctions during cross flow',()=>{
 for(let t=0;t<442;t+=.1)for(let j=0;j<2;j++){
  if(lights(t,j)!=='red')continue
  for(let i=0;i<17;i++)assert.ok(Math.abs(wrap(traffic(t,i).s-crossings[j]+length/2)-length/2)>5)
 }
})
test('Manual steering overrides the lane guide',()=>{
 const g=start();g.v=10;tick(g,.5,{turn:-1,assist:true})
 assert.ok(g.d<1.8)
})
test('Replay snapshots preserve past animal positions',()=>{
 const g=start();g.s=g.events[0].s-38;tick(g,1)
 assert.ok(g.history[0].events[0].time<.1)
 assert.ok(g.events[0].time>.95)
})

import {conditions,climate,motion} from '../experiments/slideways-open-road/climate.mjs'
import {sweep,swept} from '../experiments/slideways-open-road/windshield.mjs'
import {RoundedBoxGeometry} from '../experiments/slideways-open-road/trim.mjs'

test('Eight weather presets keep rain separate from residual road moisture',()=>{
 assert.equal(conditions.length,8)
 assert.deepEqual(conditions.filter(m=>climate(m,0).rain),['Rain','Storm'])
 assert.deepEqual(conditions.filter(m=>climate(m,0).wet),['Rain','Storm','After rain'])
})
test('A morning trip advances sunlight with the driving clock',()=>{
 const before=climate('Sunrise',0),after=climate('Sunrise',300)
 assert.equal(after.clock,'08:22')
 assert.ok(after.elevation>before.elevation)
 assert.equal(climate('Night',300).clock,'00:00')
})
test('Fog switches headlights on in daylight',()=>{
 const fog=climate('Fog',0)
 assert.ok(fog.beam)
 assert.ok(fog.fog<climate('Noon',0).fog)
})
test('The storm flash decays',()=>{
 assert.ok(climate('Storm',10).flash>climate('Storm',11).flash)
 assert.equal(climate('Rain',10).flash,0)
})
test('Blade arcs clear the glass but preserve unswept edges',()=>{
 assert.ok(swept(220,400,1000,600,1,sweep(0),sweep(.6)))
 assert.ok(swept(620,400,1000,600,1,sweep(.6),sweep(1.2)))
 assert.equal(swept(950,120,1000,600,1,sweep(0),sweep(.6)),false)
})
test('Cockpit pitch follows acceleration and survives replay',()=>{
 const g=start()
 tick(g,1,{gas:true})
 assert.ok(motion(g).pitch>0)
 tick(g,.33,{brake:true})
 assert.ok(motion(g.history.at(-1)).pitch<0)
})
test('Cabin tilt stays bounded in a hard turn',()=>{
 const g={...start(),v:26,steer:.5}
 assert.equal(motion(g).lat,8)
 assert.ok(Math.abs(motion(g).roll)<.04)
})
test('Rounded panel normals are finite',()=>{
 const geo=RoundedBoxGeometry(270,202,39,16)
 assert.ok(geo.attributes.normal.array.every(Number.isFinite))
})
