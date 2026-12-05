import test from 'node:test';import assert from 'node:assert/strict';
import {createTraffic,advanceTraffic,trafficContact,trafficNote,orientedContact} from '../experiments/slideways/traffic.mjs';
import {createState} from '../experiments/slideways/physics.mjs';
import {environmentCell} from '../experiments/slideways/environments.mjs';
const step=(t,p,n)=>{for(let i=0;i<n;i++)advanceTraffic(t,'suburb',p,1/120,{brake:0});};
test('initial neighborhood provides three distinct moving encounters',()=>{const t=createTraffic(),p=createState({x:-44});step(t,p,1);assert.deepEqual([...new Set(t.actors.map(a=>a.kind))],['driveway','passing','crossing']);const first=t.actors.find(a=>a.kind==='driveway'),start={x:first.x,y:first.y};step(t,p,1200);assert.ok(first.y>start.y+5);assert.ok(first.x>start.x);assert.ok(t.actors.some(a=>a.kind==='passing'&&a.x<60));});
test('traffic reproduces from a reset with identical inputs',()=>{const a=createTraffic(),b=createTraffic(),p=createState({x:-44});step(a,p,600);step(b,p,600);assert.deepEqual(a,b);});
test('traffic stays bounded during distant exploration',()=>{const t=createTraffic();for(let i=0;i<60;i++)step(t,createState({x:i*300,y:i*144}),65);assert.ok(t.actors.length<=6);assert.ok(t.cells.size<=9);});
test('driveway car waits for a moving learner approaching its exit',()=>{const t=createTraffic(),p=createState({x:-44,vx:5});step(t,p,600);const a=t.actors.find(a=>a.kind==='driveway');assert.ok(a.p<.1);assert.equal(a.braking,true);assert.equal(a.indicator,'right');});
test('moving contact uses both oriented vehicle footprints',()=>{const t=createTraffic();step(t,createState({x:-44}),1);const a=t.actors[0];assert.equal(trafficContact(t,createState({x:a.x,y:a.y,heading:a.heading}))?.kind,'moving vehicle');assert.equal(trafficContact(t,createState({x:500,y:500})),null);assert.equal(orientedContact({x:0,y:0,heading:Math.PI/4},{length:4,width:2},{x:20,y:20,heading:-Math.PI/4},{length:4,width:2}),false);});
test('passing route clears parked car footprints',()=>{const t=createTraffic(),p=createState({x:-65,y:-50}),parked=environmentCell('suburb',0,0).cars;let seen=false;for(let i=0;i<6000;i++){step(t,p,1);const a=t.actors.find(a=>a.kind==='passing');if(!a||a.done)continue;seen=true;for(const b of parked)assert.equal(orientedContact(a,a,b,b),false,`at ${a.x}/${a.y}`);}assert.ok(seen);});
test('intersection approach stops before proceeding',()=>{const t=createTraffic(),p=createState({x:-65,y:-50});let stopped=false;for(let i=0;i<5000;i++){step(t,p,1);const a=t.actors.find(a=>a.kind==='passing');if(a?.stopTime>.8){stopped=true;assert.ok(a.stoppedOnce||a.speed<.3);break;}}assert.ok(stopped);});

test('junction reservations prevent driver collisions through full encounters',()=>{const t=createTraffic(),p=createState({x:-65,y:-50});for(let i=0;i<12000;i++){step(t,p,1);for(let a=0;a<t.actors.length;a++)for(let b=a+1;b<t.actors.length;b++){const x=t.actors[a],y=t.actors[b];if(!x.done&&!y.done)assert.equal(orientedContact(x,x,y,y),false,`${t.time}: ${x.kind} / ${y.kind}`);}}});

test('neighborhood road users are seeded and span the full mix',()=>{
 const observed=new Set();
 for(let seed=0;seed<45;seed++){
  const traffic=createTraffic(seed);
  const player=createState({x:-66,y:-1.6,vx:4});
  advanceTraffic(traffic,'suburb',player,2.1);
  const actor=traffic.neighborhood.active;
  assert.ok(actor);
  assert.ok(actor.x-player.x>=24);
  assert.ok(Math.abs(actor.y)>4.2);
  observed.add(actor.kind);
 }
 assert.deepEqual(observed,new Set(['child','older','wheelchair','scooter','cyclist','ball']));
});

test('neighborhood crossing feedback rewards stopping and allows the scene to continue',()=>{
 const traffic=createTraffic(1);
 const approach=createState({x:-50,y:-1.6,vx:5});
 advanceTraffic(traffic,'suburb',approach,2.1);
 const actor=traffic.neighborhood.active;
 const yielding=createState({x:actor.x-7,y:-1.6});
 for(let i=0;i<1100&&!actor.clear;i++)advanceTraffic(traffic,'suburb',yielding,1/60);
 assert.ok(actor.clear);
 assert.ok(actor.yielded);
 assert.match(trafficNote(traffic),/Good yield/);
 assert.equal(trafficContact(traffic,{x:actor.x,y:actor.y,heading:0}),null);
});

test('neighborhood road user contact uses that user’s own moving footprint',()=>{
 const traffic=createTraffic(1);
 advanceTraffic(traffic,'suburb',createState({x:-50,y:-1.6,vx:5}),2.1);
 const actor=traffic.neighborhood.active;
 assert.notEqual(actor.kind,'ball');
 assert.equal(trafficContact(traffic,actor)?.kind,'road user');
 assert.notEqual(trafficContact(traffic,{...actor,y:actor.y+20})?.kind,'road user');
});

test('the city does not schedule neighborhood road users',()=>{
 const traffic=createTraffic(1);
 advanceTraffic(traffic,'city',createState({x:-50,y:-1.6,vx:5}),10);
 assert.equal(traffic.neighborhood.active,null);
});

test('a single drive draws every road user before repeating',()=>{
 const traffic=createTraffic(25);
 const player=createState({x:-49,y:-1.6,vx:4});
 const kinds=new Set();
 for(let i=0;i<6;i++){
  advanceTraffic(traffic,'suburb',player,2.1);
  const actor=traffic.neighborhood.active;
  assert.ok(actor);
  kinds.add(actor.kind);
  if(actor.kind==='ball'){
   const oldY=actor.y;
   advanceTraffic(traffic,'suburb',player,.2);
   assert.notEqual(actor.y,oldY);
   assert.ok(actor.bounce>0);
   assert.equal(trafficContact(traffic,actor)?.kind,'sports ball');
  }
  // Move well beyond this crossing, then return to a clear approach.
  advanceTraffic(traffic,'suburb',{...player,x:300},35);
  assert.equal(traffic.neighborhood.active,null);
  traffic.time=traffic.neighborhood.nextAt;
 }
 assert.equal(kinds.size,6);
});

test('a scooter does not enter alongside a passing car',()=>{
 const traffic=createTraffic(16);
 const player=createState({x:-50,y:-1.6,vx:5});
 let scooterSeen=false;
 for(let i=0;i<4000;i++){
  advanceTraffic(traffic,'suburb',player,1/120);
  const rider=traffic.neighborhood.active;
  if(rider?.kind!=='scooter'||rider.clear)continue;
  scooterSeen=true;
  for(const a of traffic.actors){
   if(!a.done)assert.equal(orientedContact(rider,rider,a,a),false);
  }
 }
 assert.ok(scooterSeen);
});
