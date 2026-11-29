import {feedbackFor} from '../experiments/ring-run/feedback.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {COURSES,GATES,courseGates,targetY,judge,newRun,advance,gallopBob,multiplier,courseDone,nextCourse,accuracy} from '../experiments/ring-run/rules.mjs';
test('five courses contain six reachable, distinct choices',()=>{
 assert.equal(COURSES,5);assert.equal(GATES,6);
 for(let c=0;c<COURSES;c++){
  const gates=courseGates(c);assert.equal(gates.length,6);
  for(const g of gates){assert.ok(g.safe.radius>g.risk.radius);assert.ok(g.risk.base>g.safe.base);assert.ok(Math.abs(g.safe.y-g.risk.y)>g.safe.radius+g.risk.radius);for(const k of ['safe','risk'])assert.ok(g[k].y-g[k].radius-g.sway>0&&g[k].y+g[k].radius+g.sway<260);}
 }
});
test('alignment at crossing, not an early overlap, awards a hit',()=>{
 const r=newRun(),g=courseGates(0)[0];advance(r,g.at-.1,0,g.safe.y);assert.equal(r.score,0);
 advance(r,.2,0,130);assert.equal(r.score,0);assert.equal(r.events[0].kind,'miss');
});
test('small ring gives more points and each pair scores once',()=>{
 const g=courseGates(0)[0],r=newRun();advance(r,g.at,0,targetY(g,'risk',g.at)-gallopBob(g.at));assert.equal(r.score,30);advance(r,.1);assert.equal(r.score,30);assert.equal(r.hits,1);
});
test('rim is outside the aperture; centre is a catch',()=>{
 const g=courseGates(0)[0];assert.equal(judge(g,g.safe.y,0).kind,'safe');assert.equal(judge(g,g.safe.y+g.safe.radius,0).kind,'miss');
});
test('a miss resets an earned multiplier',()=>{
 const r=newRun();for(const g of courseGates(0).slice(0,4))advance(r,g.at-r.time,0,g.safe.y-gallopBob(g.at));assert.equal(r.streak,4);assert.equal(multiplier(r.streak),2);const g=courseGates(0)[4];advance(r,g.at-r.time,0,0);assert.equal(r.streak,0);assert.equal(multiplier(r.streak),1);assert.equal(r.bestStreak,4);
});
test('keyboard crossing interpolation is independent of frame subdivision',()=>{
 const a=newRun(),b=newRun();a.time=b.time=2.95;a.aim=b.aim=100;advance(a,.1,1);for(let i=0;i<10;i++)advance(b,.01,1);assert.deepEqual(a.events,b.events);assert.ok(Math.abs(a.aim-b.aim)<1e-8);
});
test('complete tournament judges exactly thirty pairs and terminates',()=>{
 const r=newRun();for(let c=0;c<COURSES;c++){for(const g of courseGates(c))advance(r,g.at-r.time,0,targetY(g,'safe',g.at)-gallopBob(g.at,c*.6));advance(r,1.01);assert.equal(courseDone(r),true);assert.equal(nextCourse(r),c<COURSES-1);}assert.equal(r.events.length,30);assert.equal(r.hits,30);assert.equal(accuracy(r),100);assert.equal(r.bestStreak,30);assert.equal(r.score,800);
});
test('premature course transitions and invalid input are rejected',()=>{const r=newRun();assert.equal(nextCourse(r),false);assert.throws(()=>advance(r,-1),RangeError);assert.throws(()=>advance(r,NaN),RangeError);assert.throws(()=>courseGates(5),RangeError);});

test('an untouched tournament earns no points, including late courses',()=>{
 const r=newRun();for(let c=0;c<COURSES;c++){advance(r,courseGates(c).at(-1).at+1.01);nextCourse(r);}assert.equal(r.events.length,30);assert.equal(r.hits,0);assert.equal(r.score,0);
});
test('adjacent gates require changing bands even across the entire gallop envelope',()=>{
 for(let c=0;c<COURSES;c++)for(const g of courseGates(c)){
  for(const k of ['safe','risk']){
   const reach=g[k].radius+g.sway+27;
   assert.ok(g[k].y+reach<130||g[k].y-reach>130);
  }
 }
 for(let c=0;c<COURSES;c++){const gates=courseGates(c);for(let i=1;i<gates.length;i++)assert.notEqual(gates[i].safe.y<130,gates[i-1].safe.y<130);}
});
test('deliberately steering for the little ring can score every gate',()=>{
 const r=newRun();for(let c=0;c<COURSES;c++){for(const g of courseGates(c))advance(r,g.at-r.time,0,targetY(g,'risk',g.at)-gallopBob(g.at,c*.6));advance(r,1.01);nextCourse(r);}assert.equal(r.hits,30);assert.equal(r.risky,30);assert.equal(r.score,2400);
});

test('every ring centre allows full gallop compensation within steering limits',()=>{
 for(let c=0;c<COURSES;c++)for(const g of courseGates(c))for(const k of ['safe','risk']){
  assert.ok(g[k].y-g.sway-27>=0);assert.ok(g[k].y+g.sway+27<=260);
 }
});

test('catch feedback reports the actual multiplied award',()=>{
 const f=feedbackFor({kind:'risk',points:90},8);assert.equal(f.hit,true);assert.equal(f.points,'+90');assert.match(f.message,/Little ring! \+90/);assert.match(f.message,/8 in a row/);
});
test('miss feedback cannot look like a positive award',()=>{
 const f=feedbackFor({kind:'miss',points:0},0);assert.equal(f.hit,false);assert.equal(f.tone,'miss');assert.equal(f.points,'MISS');assert.match(f.message,/No points/);assert.ok(!f.message.includes('+'));
});
