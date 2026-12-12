import test from 'node:test'
import assert from 'node:assert/strict'
import {create,simulate,put,saveTrip,restoreTrip,nearby,navigate} from '../experiments/slideways-open-road/town.mjs'
import {plan,edges,places,choose,signalAhead,center,jobs} from '../experiments/slideways-open-road/network.mjs'
const tick=(g,input={},n=1)=>{for(let i=0;i<n;i++)simulate(g,input,1/90)}

test('every directed approach has a route to each of the eight curbs',()=>{
 const g=create('free')
 for(const e of Object.values(edges))for(const pin of Object.keys(places)){
  put(g,e,e.len-1);navigate(g,pin)
  const {distance,path}=plan(g)
  assert.ok(Number.isFinite(distance)&&distance>0)
  assert.equal(path.at(-1),places[pin].road)
 }
})
test('the driver can bypass Main Street without cancelling the book delivery',()=>{
 const g=create('library')
 const before=plan(g)
 choose(g,'Straight')
 assert.ok(plan(g).distance>before.distance)
 put(g,edges.EW,edges.EW.len-15)
 choose(g,'Straight')
 tick(g,{gas:true},300)
 assert.equal(g.edge,'WE')
 assert.equal(g.next,null)
 assert.equal(plan(g).dest.id,'books')
 assert.ok(plan(g).path.length)
})
test('parking preserves the trip, visitors, weather and traffic with the engine at idle',()=>{
 const g=create('library')
 g.vehicle='truck';g.visits.books=3
 tick(g,{gas:true},300)
 const data=saveTrip(g,5,false,true)
 const saved=restoreTrip(data)
 assert.deepEqual([saved.weather,saved.sound,saved.wipers],[5,false,true])
 for(const k of ['edge','u','vehicle','job','elapsed','odometer','visits','cars'])assert.deepEqual(saved.g[k],g[k])
 assert.equal(saved.g.v,0)
 assert.equal(saved.g.history.length,0)
 assert.equal(restoreTrip(data.replace('"truck"','"bogus"')),null)
 assert.equal(restoreTrip('{'),null)
})
test('a following driver brakes for the player',()=>{
 const g=create()
 put(g,edges.PM,100)
 const a=g.cars.find(a=>a.edge==='PM')
 Object.assign(a,center(edges.PM,75),{u:75,v:9})
 tick(g,{},540)
 assert.ok(a.v<.3&&a.u<96&&a.u>90)
 assert.equal(g.bumps,0)
})
test('the coupe outaccelerates the pickup and shifts',()=>{
 const speeds=['coupe','truck'].map(vehicle=>{
  const g=create();g.vehicle=vehicle;tick(g,{gas:true},450)
  assert.ok(g.gear>1&&g.rpm>1500)
  return g.v
 })
 assert.ok(speeds[0]>speeds[1])
})
test('wet pavement increases stopping distance',()=>{
 const distances=[false,true].map(wet=>{
  const g=create();g.v=16;tick(g,{wet,brake:true},360)
  assert.equal(g.v,0)
  return g.trip
 })
 assert.ok(distances[1]>distances[0]*1.3)
})
for(const wet of [false,true])for(const job of ['breakfast','library','farm','lake']){
 test(job+' stops at both curbs on '+(wet?'wet':'dry')+' roads',()=>{
  const g=create(job,.4)
  for(let i=0;i<54000&&g.leg<2;i++){
   const signal=signalAhead(g)
   const stop=signal.gap>0&&['red','amber'].includes(signal.color)?signal.gap:Infinity
   const brake=Math.min(plan(g).distance,stop,nearby(g)-4.5)<g.v*g.v/(wet?8:13)+1
   tick(g,{gas:g.v<17&&!brake,brake,wet})
   assert.notEqual(g.note.slice(0,10),'Recentered')
  }
  assert.equal(g.leg,2)
  assert.equal(g.log[0].job,job)
  assert.equal(g.total,1)
  for(const id of jobs[job].stops)assert.equal(g.visits[id],1)
  if(job==='library'||job==='farm'&&!wet)assert.equal(g.bumps,0)
  assert.equal(restoreTrip(saveTrip(g,0,true,false)).g.best[job],g.best[job])
 })
}

test('adaptive cruise settles behind a slower car',()=>{
 const g=create('free',.4)
 put(g,edges.PM,40);g.v=g.cruise=13
 const car=g.cars.find(a=>a.edge==='PM')
 Object.assign(car,center(edges.PM,75),{u:75,v:6,limit:6})
 tick(g,{},900)
 assert.ok(g.v<7&&car.u-g.u>9)
 assert.equal(g.bumps,0)
 assert.equal(g.cruise,13)
 tick(g,{brake:true})
 assert.equal(g.cruise,0)
})
test('the morning school bus pauses on its route before pulling away',()=>{
 const g=create('free',.4)
 const bus=g.cars.find(a=>a.service==='bus')
 tick(g,{hour:8},1800)
 assert.ok(bus.wait>0&&bus.v<.1)
 tick(g,{hour:8},540)
 assert.ok(bus.v>2)
})
test('a return visit to a pin is remembered independently of deliveries',()=>{
 const g=create()
 for(let n=1;n<=2;n++){
  navigate(g,'books')
  put(g,edges.PM,places.books.s)
  tick(g,{},110)
  assert.equal(g.pin,null)
  assert.equal(g.visits.books,n)
 }
 assert.match(g.note,/Welcome back/)
 assert.equal(g.total,0)
})
