import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as N from '../experiments/slideways/night-highway.mjs';

// An attentive driver: tracks the lane, uses high beams on empty road, dips for traffic, slows when dazzled, steers round debris.
function drive(seed,minutes,{attentive=true}={}){
 const d=N.createDrive({seed,minutes});
 while(!d.ended){
  const input={throttle:0,brake:0,steer:0};
  if(attentive){
   let aim=0;const next=d.plan.debris.find(o=>!o.outcome);
   if(next&&next.seen!==null){aim=next.y-(1.3+next.half);if(next.s-d.s<45&&d.v>18)input.brake=.4;}
   input.steer=Math.max(-1,Math.min(1,N.curvatureAt(d.plan,d.s)/.006+(aim-d.y)*.5-d.psi*12));
   if(d.dazzle>.3&&d.v>16)input.brake=Math.max(input.brake,.6);// slow down when dazzled
   if(d.cruise===null&&!input.brake){if(d.v<28)input.throttle=1;else N.toggleCruise(d);}
   const traffic=d.cars.some(c=>c.s-d.s<350&&c.s-d.s>0);
   if((d.beams==='high')===traffic)N.toggleBeams(d);
  }
  N.step(d,input,1/60);
 }
 return d;
}

test('a drive is fixed by its seed',()=>{
 assert.deepEqual(N.createPlan(3,10),N.createPlan(3,10));
 assert.notDeepEqual(N.createPlan(3,10).debris.map(o=>o.s),N.createPlan(4,10).debris.map(o=>o.s));
 assert.throws(()=>N.createPlan(1,7));
});

test('debris is rare, unannounced and always inside your lane',()=>{
 for(let seed=1;seed<=40;seed++){const p=N.createPlan(seed,20),times=p.debris.map(o=>o.s/N.NOMINAL);
  assert.ok(times[0]>=75,'nothing in the first minute and a quarter');
  for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=70&&times[i]-times[i-1]<=210);
  for(const o of p.debris)assert.ok(Math.abs(o.y)<=.7);}
});

test('most oncoming drivers keep their high beams on',()=>{
 let high=0,all=0,dip=0;for(let seed=1;seed<=60;seed++)for(const c of N.createPlan(seed,20).oncoming){all++;if(c.high){high++;if(c.dipAt!==null)dip++;}}
 assert.ok(high/all>.6&&high/all<.8,`${high}/${all}`);assert.ok(dip/high<.4);
});

test('dark stretches alternate with open country and cover the whole drive',()=>{
 const p=N.createPlan(9,20);
 p.zones.forEach((z,i)=>{assert.equal(z.dark,i%2===1);if(i)assert.equal(z.start,p.zones[i-1].end);});
 assert.ok(p.zones.at(-1).end>p.total*42);
 assert.equal(N.darknessAt(p,(p.zones[1].start+p.zones[1].end)/2),1);
 assert.equal(N.darknessAt(p,(p.zones[2].start+p.zones[2].end)/2),0);
});

test('an attentive driver finishes clean',()=>{
 for(let seed=1;seed<=5;seed++){const r=N.summary(drive(seed,10));
  assert.equal(r.reason,'complete',`seed ${seed}`);assert.equal(r.hits,0);assert.equal(r.departures,0);assert.equal(r.dazzled,0);
  assert.ok(r.debris.length>=2&&r.debris.every(o=>o.outcome==='avoided'));}
});

test('nobody at the wheel leaves the road within a minute and a half',()=>{
 for(let seed=1;seed<=5;seed++){const d=drive(seed,5,{attentive:false});assert.equal(d.ended.reason,'off-road');assert.ok(d.ended.time<90,`${d.ended.time}`);}
});

test('response time runs from when the debris enters your lights to your first brake',()=>{
 const d=N.createDrive({seed:2,minutes:5});const o=d.plan.debris[0];d.s=o.s-200;d.y=o.y+3;// in the other lane, so it can be passed safely
 d.psi=0;let seen=null;
 while(o.seen===null){N.step(d,{throttle:0,brake:0,steer:0},1/120);d.y=o.y+3;d.psi=0;}
 seen=d.time;assert.ok(Math.abs(o.reach-N.BEAM_REACH.low)<1);
 while(d.time<seen+.5){N.step(d,{throttle:0,brake:0,steer:0},1/120);d.y=o.y+3;d.psi=0;}
 N.step(d,{throttle:0,brake:1,steer:0},1/120);
 assert.ok(Math.abs(o.response-.5)<.02,`${o.response}`);
});

test('high beams light debris twice as far away',()=>{
 const reachFor=beams=>{const d=N.createDrive({seed:2,minutes:5});d.beams=beams;const o=d.plan.debris[0];d.s=o.s-300;while(o.seen===null){N.step(d,{throttle:0,brake:0,steer:0},1/120);d.y=0;d.psi=0;}return o.reach;};
 assert.ok(reachFor('high')>reachFor('low')*1.9);
});

test('leaving high beams on dazzles each oncoming driver once; dipping does not',()=>{
 for(const beams of ['high','low']){const d=N.createDrive({seed:5,minutes:5});d.beams=beams;
  while(d.nextCar<2||d.cars.length){N.step(d,{throttle:0,brake:0,steer:N.curvatureAt(d.plan,d.s)/.006-d.y*.5-d.psi*12},1/60);if(d.ended)break;}
  assert.equal(d.dazzled.length,beams==='high'?2:0);}
});

test('their high beams glare more than low beams, and the glare lingers after they pass',()=>{
 assert.ok(N.glareFrom({high:true},60)>3*N.glareFrom({high:false},60));
 assert.equal(N.glareFrom({high:true},-5),0);
 const d=N.createDrive({seed:5,minutes:5});d.cars=[{s:d.s+30,speed:30,high:true,dipAt:null,checked:true}];d.nextCar=d.plan.oncoming.length;
 for(let i=0;i<120;i++)N.step(d,{throttle:0,brake:0,steer:0},1/120);
 assert.ok(d.cars.every(c=>c.s<d.s));assert.ok(d.dazzle>.1,'still dazzled a second after passing');
});

test('a swerve round debris is not counted as drifting out of lane; contact is a hit',()=>{
 const d=N.createDrive({seed:2,minutes:5});const o=d.plan.debris[0];d.s=o.s-150;d.beams='high';
 for(let i=0;i<60*8&&!o.outcome;i++)N.step(d,{throttle:0,brake:0,steer:N.curvatureAt(d.plan,d.s)/.006+((o.seen===null?0:o.y-2.3)-d.y)*.5-d.psi*12},1/60);
 assert.equal(o.outcome,'avoided');assert.equal(d.departures.length,0);
 const e=N.createDrive({seed:2,minutes:5}),p=e.plan.debris[0];e.s=p.s-60;e.y=p.y;const before=e.v;
 for(let i=0;i<60*4&&!p.outcome;i++){N.step(e,{throttle:0,brake:0,steer:0},1/60);e.y=p.y;e.psi=0;}
 assert.equal(p.outcome,'hit');assert.equal(e.hits,1);assert.ok(e.v<before*.7);
});

test('the report compares the start of the drive with the end',()=>{
 const d=N.createDrive({seed:1,minutes:5});
 for(let t=0;t<300;t+=1/60){const late=t>200,steer=N.curvatureAt(d.plan,d.s)/.006-d.y*(late?.12:.6)-d.psi*(late?3:12);N.step(d,{throttle:0,brake:0,steer:Math.max(-1,Math.min(1,steer))},1/60);if(d.ended)break;}
 const r=N.summary(d);assert.ok(r.drift>0,`${r.early} → ${r.late}`);
});

test('the mode is wired into Slideways',()=>{
 const html=readFileSync(new URL('../experiments/slideways/index.html',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../experiments/slideways/night-highway-ui.mjs',import.meta.url),'utf8');
 const main=readFileSync(new URL('../experiments/slideways/slideways.mjs',import.meta.url),'utf8');
 const library=readFileSync(new URL('../experiments/slideways/scenario-library.mjs',import.meta.url),'utf8');
 assert.match(html,/<option value="hazard:highway">/);assert.match(html,/<dialog id="night-highway"/);
 assert.match(library,/'hazard:highway':\['Night highway/);assert.match(main,/id==='highway'\)\{openNightHighway\(\);\}/);
 assert.match(main,/\$\('night-highway'\)\.open/);
 const ids=new Set([...ui.matchAll(/\$\('([a-z-]+)'\)/g)].map(m=>m[1]));
 for(const id of ids)if(!['again','free'].includes(id))assert.match(html,new RegExp(`id="nh-${id}"`),`nh-${id}`);
});

test('driving keys reach the car wherever focus is inside the page',()=>{
 const ui=readFileSync(new URL('../experiments/slideways/night-highway-ui.mjs',import.meta.url),'utf8');
 // A listener on the dialog misses keys once focus falls back to <body>; listen on the document.
 assert.match(ui,/document\.addEventListener\('keydown',e=>\{\s*if\(!dialog\.open/);
 assert.match(ui,/document\.addEventListener\('keyup',e=>\{if\(!dialog\.open\)/);
 assert.doesNotMatch(ui,/dialog\.addEventListener\('key(down|up)'/);
 assert.match(ui,/addEventListener\('selectstart',e=>\{if\(running\)e\.preventDefault\(\);\}\)/);
});
