import test from 'node:test';
import assert from 'node:assert/strict';
import {PASSES,STRIKE_TIME,DUCK_AIM,newGame,targetY,strikeResult,advance,nextPass,returnAt,passDone,gallopBob,presentation,duckNow} from '../experiments/quintain/rules.mjs';
const aligned=(g)=>targetY(g.pass,STRIKE_TIME)-gallopBob(STRIKE_TIME,g.pass*.6);
test('bullseye, edge and miss have separate awards',()=>{
 const y=targetY(0,3);assert.equal(strikeResult(0,y).points,20);assert.equal(strikeResult(0,y+15).points,10);assert.equal(strikeResult(0,y+21).points,0);
});
test('harder hit brings the counterweight around sooner',()=>{assert.ok(strikeResult(0,76).delay<strikeResult(0,90).delay);});
test('the strike is judged once, at crossing',()=>{const g=newGame();advance(g,2.9,0,aligned(g));assert.equal(g.score,0);advance(g,.11,0,aligned(g));assert.equal(g.score,20);advance(g,.1);assert.equal(g.score,20);assert.equal(g.events.length,1);});
test('misses cannot generate return or dodge points',()=>{const g=newGame();advance(g,3.1);assert.equal(g.strike.kind,'miss');advance(g,2,0,260);assert.equal(returnAt(g),null);assert.equal(g.score,0);assert.equal(g.events.length,1);assert.equal(g.dodges,0);});
test('duck is judged at the counterweight deadline',()=>{const g=newGame();advance(g,3,0,aligned(g));advance(g,.5,0,260);advance(g,.61,0,130);assert.equal(g.score,10);assert.equal(g.events.at(-1).kind,'caught');});
test('timely duck earns ten; repeated frames do not repeat it',()=>{const g=newGame();advance(g,3,0,aligned(g));advance(g,1.11,0,DUCK_AIM);assert.equal(g.score,30);advance(g,1,0,260);assert.equal(g.score,30);assert.equal(g.dodges,1);});
test('a perfect five-pass tournament is150points',()=>{const g=newGame();for(let p=0;p<PASSES;p++){advance(g,3,0,aligned(g));advance(g,returnAt(g)-g.time+.01,0,230);advance(g,.7);assert.ok(passDone(g));assert.equal(nextPass(g),p<PASSES-1);}assert.equal(g.score,150);assert.equal(g.hits,5);assert.equal(g.dodges,5);});
test('an untouched tournament scoreszero',()=>{const g=newGame();for(let p=0;p<PASSES;p++){advance(g,5);nextPass(g);}assert.equal(g.score,0);assert.equal(g.hits,0);assert.equal(g.dodges,0);});
test('keyboard strike and return are invariant to frame partitioning',()=>{const a=newGame(),b=newGame();a.time=b.time=2.95;a.aim=b.aim=54;advance(a,.1,0);for(let i=0;i<10;i++)advance(b,.01);assert.deepEqual(a.events,b.events);});
test('return is physically reachable from every bullseye with arrow steering',()=>{for(let p=0;p<PASSES;p++){const g=newGame();g.pass=p;const aim=aligned(g);advance(g,3,0,aim);assert.ok((DUCK_AIM-aim)/220<g.strike.delay-.15);advance(g,g.strike.delay+.01,1);assert.equal(g.events.at(-1).kind,'duck');}});
test('invalid inputs and premature next pass are rejected',()=>{const g=newGame();assert.equal(nextPass(g),false);assert.throws(()=>advance(g,-1),RangeError);assert.throws(()=>targetY(5,0),RangeError);});
test('feedback distinguishes an earned escape from a counterweight hit',()=>{assert.match(presentation({kind:'duck'}).label,/\+10/);assert.equal(presentation({kind:'caught'}).tone,'miss');assert.match(presentation({kind:'miss'}).label,/No points/);});

test('Down ducks on the next frame even near the return deadline',()=>{for(let pass=0;pass<PASSES;pass++){const g=newGame();g.pass=pass;advance(g,3,0,aligned(g));advance(g,g.strike.delay-.08);advance(g,.016,1);assert.ok(g.aim>=DUCK_AIM);advance(g,.08);assert.equal(g.events.at(-1).kind,'duck');}});
test('Down keeps normal aiming speed before impact',()=>{const g=newGame();advance(g,.1,1);assert.equal(g.aim,152);});
test('pressing Down without striking does not award a dodge',()=>{const g=newGame();advance(g,3);advance(g,1,1);assert.equal(g.score,0);assert.equal(g.dodges,0);});

test('a Down tap between frames ducks immediately without holding',()=>{const g=newGame();assert.equal(duckNow(g),false);advance(g,3,0,aligned(g));assert.equal(duckNow(g),true);assert.equal(g.aim,260);advance(g,1.11);assert.equal(g.score,30);});
