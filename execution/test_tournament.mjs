import test from 'node:test';
import assert from 'node:assert/strict';
import {EVENTS,KEY,newTournament,validate,total,eventURL,record,read,write,contribution,rawLabel} from '../tournament/state.mjs';
const id='test-run-1234';
test('new tournament opens Westminster with unique run identity',()=>{const run=newTournament(id);assert.deepEqual(run.scores,[]);assert.equal(eventURL(run),`/experiments/westminster-tilt/?tournament=${id}`);});
test('three real game results advance in order and add exactly',()=>{let run=newTournament(id);for(const [i,score]of [4,620,90].entries()){const r=record(run,id,EVENTS[i].id,score);assert.ok(r.accepted);run=r.run;}assert.equal(total(run),201);assert.equal(eventURL(run),'/tournament/#tournament-mode');assert.deepEqual(run.scores.map(e=>e.score),[4,620,90]);});
test('zero scores still count as completed games',()=>{let run=newTournament(id);for(const event of EVENTS)run=record(run,id,event.id,0).run;assert.equal(run.scores.length,3);assert.equal(total(run),0);});
test('negative jousting penalties floor at zero before combining',()=>{let run=record(newTournament(id),id,EVENTS[0].id,-8).run;run=record(run,id,EVENTS[1].id,100).run;assert.equal(total(run),50);});
test('out of order events cannot change ledger',()=>{const run=newTournament(id);assert.deepEqual(record(run,id,'quintain',150),{run,accepted:false});assert.equal(run.scores.length,0);});
test('duplicate completion cannot add or replace points',()=>{const run=record(newTournament(id),id,'westminster-tilt',3).run;assert.deepEqual(record(run,id,'westminster-tilt',9),{run,accepted:false});});
test('stale run tokens cannot write scores',()=>{const run=newTournament(id);assert.equal(record(run,'another-run-123','westminster-tilt',4).accepted,false);});
test('invalid score payloads are rejected',()=>{for(const score of [NaN,Infinity,1.5,8,9,10,-9,'4'])assert.throws(()=>record(newTournament(id),id,'westminster-tilt',score));});
test('corrupt/version-mismatched/out-of-order saved data cannot resume',()=>{for(const value of [null,{}, {...newTournament(id),version:1},{...newTournament(id),scores:[{id:'quintain',score:30}]}])assert.equal(validate(value),null);});
test('storage roundtrip preserves completed scores and next event',()=>{const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};let run=newTournament(id);write(storage,record(run,id,'westminster-tilt',5).run);const restored=read(storage);assert.equal(total(restored),83);assert.match(eventURL(restored),/ring-run/);data.set(KEY,'broken');assert.equal(read(storage),null);});
test('storage errors propagate so UI can show failure instead of losing scores silently',()=>{const storage={getItem(){throw new Error('blocked');},setItem(){throw new Error('quota');}};assert.throws(()=>read(storage),/blocked/);assert.throws(()=>write(storage,newTournament(id)),/quota/);});
test('new run clears previous ledger without mutating the old result',()=>{const old=record(newTournament(id),id,'westminster-tilt',6).run;const fresh=newTournament('fresh-run-1234');assert.equal(total(fresh),0);assert.equal(total(old),100);assert.equal(fresh.scores.length,0);});

test('perfect play in each game contributes100 for300total',()=>{let run=newTournament(id);for(const [i,score]of [6,2400,150].entries())run=record(run,id,EVENTS[i].id,score).run;assert.deepEqual(run.scores.map(contribution),[100,100,100]);assert.equal(total(run),300);});
test('half-credit benchmark in each game contributes50 for150total',()=>{let run=newTournament(id);for(const [i,score]of [3,100,75].entries())run=record(run,id,EVENTS[i].id,score).run;assert.deepEqual(run.scores.map(contribution),[50,50,50]);assert.equal(total(run),150);});
test('unhorsing gives full credit for an early ending bout',()=>{for(const score of [-2,0,3,5,7]){const run=record(newTournament(id),id,'westminster-tilt',score,{unhorsed:true}).run;assert.equal(total(run),100);assert.equal(validate(JSON.parse(JSON.stringify(run))).scores[0].unhorsed,true);}});
test('unhorsing flags cannot be attached to the other games',()=>{const run=record(newTournament(id),id,'westminster-tilt',3).run;assert.throws(()=>record(run,id,'ring-run',2400,{unhorsed:true}));assert.equal(validate({...run,scores:[...run.scores,{id:'ring-run',score:10,unhorsed:true}]}),null);});
test('no game can exceed its hundred-point share; negative scores never award points',()=>{for(const e of EVENTS){for(let score=e.min;score<=e.max;score++){const points=contribution({id:e.id,score});assert.ok(points>=0&&points<=100);assert.equal(Number.isInteger(points),true);}}assert.equal(contribution({id:'westminster-tilt',score:-8}),0);});
test('displayed rounded contributions sum exactly to total',()=>{let run=newTournament(id);for(const [i,score]of [1,40,40].entries())run=record(run,id,EVENTS[i].id,score).run;assert.deepEqual(run.scores.map(contribution),[17,20,27]);assert.equal(total(run),64);});
test('new scoring does not reinterpret or overwrite old raw-score sessions',()=>{const old=JSON.stringify({version:1,id,scores:[{id:'westminster-tilt',score:3}]});const data=new Map([['zpl-tournament-v1',old]]);const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};assert.equal(read(storage),null);write(storage,newTournament(id));assert.equal(data.get('zpl-tournament-v1'),old);assert.notEqual(KEY,'zpl-tournament-v1');});

test('native spear point labels use singular for one and negative one',()=>{assert.equal(rawLabel({id:'westminster-tilt',score:1}),'1 spear point');assert.equal(rawLabel({id:'westminster-tilt',score:-1}),'-1 spear point');assert.equal(rawLabel({id:'westminster-tilt',score:3}),'3 spear points');});
test('hundred-point targets are reachable through the native game models',async()=>{
 const tilt=await import('../experiments/westminster-tilt/rules.mjs');const rings=await import('../experiments/ring-run/rules.mjs');const quintain=await import('../experiments/quintain/rules.mjs');
 const rider=tilt.newRider();for(let i=0;i<3;i++)tilt.record(rider,tilt.strike(66,()=>.99));
 const run=rings.newRun();for(let c=0;c<5;c++){for(const gate of rings.courseGates(c)){const aim=rings.targetY(gate,'risk',gate.at)-rings.gallopBob(gate.at,c*.6);rings.advance(run,gate.at-run.time,0,aim);}rings.advance(run,1);rings.nextCourse(run);}
 const dummy=quintain.newGame();for(let p=0;p<5;p++){quintain.advance(dummy,3,0,quintain.targetY(p,3)-quintain.gallopBob(3,p*.6));quintain.advance(dummy,quintain.returnAt(dummy)-dummy.time+.01,0,260);quintain.advance(dummy,.7);quintain.nextPass(dummy);}
 assert.deepEqual([rider.score,run.score,dummy.score],[6,2400,150]);
 assert.deepEqual([rider.score,run.score,dummy.score].map((score,i)=>contribution({id:EVENTS[i].id,score})),[100,100,100]);
});

test('Ring Run curve rewards observed modest runs and preserves strong-run headroom',()=>{for(const [score,expected]of [[0,0],[10,5],[40,20],[80,40],[100,50],[200,55],[400,64],[800,82],[1200,100],[2400,100]])assert.equal(contribution({id:'ring-run',score}),expected,`raw ${score}`);});
test('Ring Run contribution is monotonic across its complete native range',()=>{let last=0;for(let score=0;score<=2400;score++){const next=contribution({id:'ring-run',score});assert.ok(next>=last);assert.ok(next<=100);last=next;}});
test('saved native scores survive tuning and use the practical conversion',()=>{let run=newTournament(id);for(const [i,score]of [0,40,30].entries())run=record(run,id,EVENTS[i].id,score).run;const raw=JSON.stringify(run);const storage={getItem:()=>raw};const restored=read(storage);assert.deepEqual(restored.scores.map(e=>e.score),[0,40,30]);assert.deepEqual(restored.scores.map(contribution),[0,20,20]);assert.equal(total(restored),40);});

// the hub's copy states each game's rules; these numbers must match the games themselves
import {readFileSync} from 'node:fs';
import {COURSES as TILT_COURSES} from '../experiments/westminster-tilt/rules.mjs';
import {COURSES as RING_COURSES,GATES,courseGates} from '../experiments/ring-run/rules.mjs';
import {PASSES} from '../experiments/quintain/rules.mjs';
test('the hub states the games’ own courses and points',()=>{
 const hub=readFileSync(new URL('../tournament/index.html',import.meta.url),'utf8').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 const words=['zero','one','two','three','four','five','six'];
 assert.match(hub,new RegExp(`The joust · ${words[TILT_COURSES][0].toUpperCase()+words[TILT_COURSES].slice(1)} courses`,'i'));
 assert.match(hub,new RegExp(`The rings · ${words[RING_COURSES]} courses`,'i'));
 assert.match(hub,new RegExp(`The quintain · ${words[PASSES]} passes`,'i'));
 assert.equal(RING_COURSES*GATES,30);assert.match(hub,/Thirty pairs of rings/);
 const gate=courseGates(0)[0];assert.match(hub,new RegExp(`for ${gate.safe.base} points, brave the little one for ${gate.risk.base}`));
 // the quintain: 20 for a bullseye, then +10 for the duck or −10 if caught
 assert.match(hub,/Aim for 20\. Duck for 10 more, or lose 10/);
 const quintain=readFileSync(new URL('../experiments/quintain/rules.mjs',import.meta.url),'utf8');
 assert.match(quintain,/kind:'bullseye',points:20/);assert.match(quintain,/points:duck\?10:-10/);
});
