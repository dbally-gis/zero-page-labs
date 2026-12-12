import test from 'node:test'
import assert from 'node:assert/strict'
import {initialize,schedule,animalsNear,greet,edition,sleep,remember} from '../experiments/slideways-open-road/days.mjs'
import {create,simulate,put,saveTrip,restoreTrip} from '../experiments/slideways-open-road/town.mjs'
import {enable} from '../experiments/slideways-open-road/living.mjs'
import {climate,accumulate} from '../experiments/slideways-open-road/climate.mjs'
import {point,edges,places,dist,shift} from '../experiments/slideways-open-road/network.mjs'
import {outside,enter,walk,indoorStep,offers,nearbyVenue} from '../experiments/slideways-open-road/visit.mjs'
import {bite} from '../experiments/slideways-open-road/outings.mjs'
import {practice} from '../experiments/slideways-open-road/activities.mjs'
import {wildlife} from '../experiments/slideways-open-road/wild.mjs'
import {Scene} from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
function days(id='home'){
 const g=create('free',.4),p=places[id]
 enable(g);initialize(g);put(g,edges[p.road],p.s)
 return g
}
test('a deer remains alert when the approaching car leaves',()=>{
 const g=days('park')
 function observe(u,t){
  g.elapsed=t
  const states=[]
  animalsNear(g,point(edges.BC,u),(k,i,a)=>{if(k==='deer')states.push(a.state)})
  return states[0]
 }
 assert.equal(observe(465,1),'graze')
 observe(523,2)
 assert.equal(observe(465,4),'flee')
 assert.equal(observe(465,11),'graze')
})
test('field notes and identified species survive parking',()=>{
 const g=days()
 remember(g,'Old mill');remember(g,'Old mill');g.life.days.journal.frog='Heron Landing'
 const restored=restoreTrip(saveTrip(g,0,true,false)).g
 assert.equal(initialize(restored).journal.frog,'Heron Landing')
 assert.deepEqual(restored.life.days.finds,['Old mill'])
})
test('the morning commute changes a resident’s location',()=>{
 const g=days()
 g.hour=6;assert.equal(schedule(g,0).id,'home')
 g.hour=11;assert.equal(schedule(g,0).id,'books')
 g.walk=schedule(g,0).position;greet(g);greet(g);assert.match(g.note,/again/)
})
test('morning rest advances the calendar',()=>{
 const g=days()
 sleep(g)
 assert.equal(edition(g),'Sunday')
 assert.ok(Math.abs(climate('Sunrise',0,g.life).hour-6.5)<.001)
})
test('a front wets the road before it dries again',()=>{
 const g=days(),l=g.life
 assert.ok(climate('Sunrise',268,l).storm)
 accumulate(l,climate('Sunrise',268,l),18)
 assert.equal(l.days.puddles,1)
 accumulate(l,climate('Sunrise',387,l),100)
 assert.equal(l.days.puddles,0)
})
test('accumulated snow increases stopping distance',()=>{
 function stop(season){
  const g=days('press')
  g.life.season=season;g.cars=[];g.life.encounters=[];g.v=13
  accumulate(g.life,climate('Noon',30,g.life),40)
  for(let i=0;i<400&&g.v>0;i++)simulate(g,{brake:true},1/90)
  return g.odometer
 }
 assert.ok(stop(3)>1.6*stop(0))
})
test('a walker can reach Old Town Press from the café',()=>{
 const g=days('cafe')
 outside(g);g.walk=shift(places.cafe,3.3)
 for(let i=0;i<2800;i++)walk(g,{turn:0,step:1,side:0,fast:true},1/90)
 assert.equal(nearbyVenue(g),'press')
 outside(g);assert.ok(dist(g,places.cafe)<.1)
})
test('market shelves stop indoor movement',()=>{
 const g=days('market');outside(g);enter(g)
 g.room={x:0,z:2,h:Math.PI/2}
 for(let i=0;i<140;i++)indoorStep(g,0,1,.01)
 assert.ok(g.room.x>1&&g.room.x<1.36)
})
test('practice has no county schedule',()=>{
 const g=practice('duck','sedan',0)
 assert.equal(initialize(g),undefined)
 assert.ok(!g.life.days)
})
test('the player has time to react to a bite',()=>{
 assert.ok(!bite(.5,.4));assert.ok(bite(4.1,.4));assert.ok(!bite(5.7,.4))
})
for(const id of ['park','station','ruins','cafe','stars','dock','range'])test('arrival at '+id,()=>{
 const g=days(id),draw=wildlife(new Scene())
 for(const h of [7,13,22]){
  g.hour=h;draw(g,g)
 }
 outside(g);enter(g)
 assert.equal(g.inside,id)
 assert.ok(offers(g).length)
})
