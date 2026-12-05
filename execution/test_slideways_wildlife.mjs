import test from 'node:test';
import assert from 'node:assert/strict';
import {wildlifePlan,wildlifeMotion,wildlifePosition} from '../experiments/slideways/wildlife-plan.mjs';
import {createHazardDrive,observeHazardDrive,advanceHazardTraffic} from '../experiments/slideways/hazard-driving.mjs';
const input={throttle:0,brake:0,steer:0},dt=1/120;
test('wildlife plans reproduce a seed',()=>assert.deepEqual(wildlifePlan(42),wildlifePlan(42)));
test('encounters cover five species and both crossing directions',()=>{const plans=Array.from({length:100},(_,i)=>wildlifePlan(i));assert.deepEqual(new Set(plans.map(p=>p.species)),new Set(['squirrel','raccoon','opossum','duck','armadillo']));assert.equal(new Set(plans.map(p=>p.direction)).size,2);assert.equal(new Set(plans.map(p=>p.triggerX)).size,100);assert.ok(plans.every(p=>p.x-p.triggerX>=26&&p.x-p.triggerX<=38));});
test('animal remains off-road before its randomized reveal',()=>{const h=createHazardDrive({kind:'wildlife',seed:42});observeHazardDrive(h,{...h.start(),x:h.wildlife.triggerX-.01},input,dt);advanceHazardTraffic(h,2);assert.equal(h.revealed,false);assert.equal(h.animalY,h.wildlife.startY);});
test('crossing travels in the selected direction',()=>{for(let seed=0;seed<30;seed++){const p=wildlifePlan(seed);assert.ok((wildlifePosition(p,4)-p.startY)*p.direction>0);}});
test('an animal hit emits one cue and the next crossing remains playable',()=>{
 const h=createHazardDrive({kind:'wildlife',seed:42});h.revealed=true;h.animalY=-2;
 const s={...h.start(),x:h.wildlife.x};
 assert.deepEqual(observeHazardDrive(h,s,input,dt),{effect:'wildlife-hit',species:h.wildlife.species});
 assert.equal(h.result,null);
 assert.equal(h.wildlifeWarningUntil,3);
 assert.equal(observeHazardDrive(h,s,input,dt),null);
 s.x+=6;
 assert.equal(observeHazardDrive(h,s,input,dt),null);
 assert.equal(h.wildlifeCount,1);
 assert.equal(h.wildlifeHit,false);
 s.x=h.wildlife.triggerX;
 assert.equal(observeHazardDrive(h,s,input,dt),null);
 assert.equal(h.revealed,true);
});
test('crossings continue after lane departure and become more frequent',()=>{
 const h=createHazardDrive({kind:'wildlife',seed:42});
 let previousGap=Infinity;
 for(let i=0;i<10;i++){
  h.revealed=true;h.animalY=10;h.reaction=.5;
  const s={...h.start(),x:h.wildlife.x+6,y:6,vx:4};
  assert.equal(observeHazardDrive(h,s,input,dt),null);
  assert.equal(h.outsideLane,true);
  assert.equal(h.wildlifeCount,i+1);
  assert.equal(h.revealed,false);
  assert.match(h.wildlifeFeedback,/0.50 s/);
  const gap=h.wildlife.triggerX-s.x;
  assert.ok(gap>=8 && gap<=previousGap);
  if(i>0&&i<6)assert.ok(gap<previousGap);
  previousGap=gap;
 }
 assert.equal(observeHazardDrive(h,{...h.start(),x:h.wildlife.triggerX},input,dt),null);
 assert.equal(h.outsideLane,false);
 assert.equal(h.revealed,true);
});
test('a wildlife run does not expire while the driver waits',()=>{
 const h=createHazardDrive({kind:'wildlife'});h.time=120;
 assert.equal(observeHazardDrive(h,{...h.start(),vx:0},input,dt),null);
});

test('a single run changes species and mixes the crossing sides',()=>{
 function collect(){
  const run=createHazardDrive({kind:'wildlife',seed:42});
  const plans=[run.wildlife];
  for(let i=0;i<16;i++){
   observeHazardDrive(run,{...run.start(),x:run.wildlife.x+6,y:8},input,dt);
   assert.notEqual(run.wildlife.species,plans.at(-1).species);
   assert.equal(run.animalY,run.wildlife.startY);
   plans.push(run.wildlife);
  }
  return plans;
 }
 const plans=collect();
 assert.deepEqual(plans,collect());
 assert.equal(new Set(plans.map(plan=>plan.species)).size,5);
 assert.equal(new Set(plans.map(plan=>plan.direction)).size,2);
 assert.ok(plans.some((p,i)=>i>0&&p.direction===plans[i-1].direction));
});

test('wildlife gaits require different timing at the same crossing',()=>{
 const plans=Array.from({length:30},(_,i)=>wildlifePlan(i));
 const find=species=>plans.find(plan=>plan.species===species);
 const squirrel=find('squirrel'),raccoon=find('raccoon'),opossum=find('opossum');
 const traveled=(plan,t)=>Math.abs(wildlifePosition(plan,t)-plan.startY);
 assert.ok(traveled(squirrel,1.2)>traveled(opossum,1.2)*2);
 const edge=2/raccoon.speed;
 assert.ok(Math.abs(traveled(raccoon,edge+.05)-traveled(raccoon,edge+raccoon.pause-.05))<1e-9);
 assert.ok(traveled(raccoon,edge+raccoon.pause+.2)>2);
 const step=1/(2.4*4);
 assert.ok(traveled(opossum,2*step)-traveled(opossum,step)>traveled(opossum,step));
});


test('duck waddles while armadillo moves with a quicker stride',()=>{
 const plans=Array.from({length:40},(_,seed)=>wildlifePlan(seed));
 const duck=plans.find(p=>p.species==='duck'),armadillo=plans.find(p=>p.species==='armadillo');
 const movement=plan=>wildlifeMotion(plan,1.25);
 assert.ok(movement(duck).phase>0);
 assert.ok(movement(armadillo).phase>movement(duck).phase);
 assert.ok(Math.abs(movement(armadillo).y-armadillo.startY)>Math.abs(movement(duck).y-duck.startY));
});
