import test from 'node:test';import assert from 'node:assert/strict';
import {createHazardDrive,advanceHazardTraffic,observeHazardDrive,hazardGripScale} from '../experiments/slideways/hazard-driving.mjs';
import {createState} from '../experiments/slideways/physics.mjs';
import {wiperAngle} from '../experiments/slideways/weather-view.mjs';
const u={throttle:0,brake:.4,steer:0};
test('rain separates base wet grip from pooled-water speed effect',()=>{const r=createHazardDrive({kind:'rain'});assert.equal(hazardGripScale(r,createState({x:-35,vx:9})),.68);assert.ok(hazardGripScale(r,createState({x:-16,y:-2,vx:9}))<.68);assert.equal(hazardGripScale(r,createState({x:-16,y:-2,vx:4})),.68);assert.equal(hazardGripScale(createHazardDrive({kind:'glare'}),createState()),1);});
test('sun glare car crosses into learner lane over time',()=>{const r=createHazardDrive({kind:'glare'});assert.equal(r.cutY,2.7);for(let i=0;i<480;i++)advanceHazardTraffic(r,1/120);assert.ok(Math.abs(r.cutY+2)<.02);});
test('refuge requires whole pickup footprint within the marked pad',()=>{for(const y of [-6.8,-9.5]){const r=createHazardDrive({kind:'rain'});for(let i=0;i<100;i++)observeHazardDrive(r,createState({x:-19,y}),u,1/120);assert.equal(r.result,null);}const r=createHazardDrive({kind:'rain'});for(let i=0;i<100;i++)observeHazardDrive(r,createState({x:-19,y:-8}),u,1/120);assert.equal(r.result?.passed,true);assert.match(r.result.title,/refuge/);});
test('rain queue stop gives observed smoothness feedback',()=>{const r=createHazardDrive({kind:'rain'});for(let i=0;i<100;i++)observeHazardDrive(r,createState({x:-8,y:-2}),u,1/120);assert.equal(r.result?.passed,true);assert.match(r.result.text,/steering steady/);});
test('glare collision follows entering car lateral position',()=>{const r=createHazardDrive({kind:'glare'});r.cutY=-2;const result=observeHazardDrive(r,createState({x:10,y:-2,vx:6}),u,1/120);assert.equal(result.effect,'impact');});
test('wipers off park while slow and fast modes sweep differently',()=>{assert.equal(wiperAngle(1,'off'),wiperAngle(2,'off'));assert.notEqual(wiperAngle(1,'slow'),wiperAngle(1,'fast'));});

import {drivingMetrics,rainGrip,controlFeedback,oncomingGlare} from '../experiments/slideways/driving-coach.mjs';
test('stopping estimate grows faster than speed with fixed grip',()=>{const r=createHazardDrive({kind:'rain'}),a=drivingMetrics(r,createState({vx:5,x:-40})),b=drivingMetrics(r,createState({vx:10,x:-40}));assert.ok(b.stopping>a.stopping*2);assert.equal(a.reactionSeconds,1.5);});
test('night lights and wipers affect illustrative sight range separately from grip',()=>{const r=createHazardDrive({kind:'rain',weather:'night',lights:'off',wipers:'off'}),s=createState({x:-40,vx:9}),a=drivingMetrics(r,s);r.lights='low';r.wipers='fast';const b=drivingMetrics(r,s);assert.ok(b.sightRange>a.sightRange);assert.equal(b.gripScale,a.gripScale);assert.equal(b.stopping,a.stopping);});
test('pooled grip reduction is continuous across former binary speed threshold',()=>{const a=rainGrip(createState({x:-16,y:-2,vx:7.99})),b=rainGrip(createState({x:-16,y:-2,vx:8.01}));assert.ok(Math.abs(a-b)<.002);});
test('early controlled weather stop receives constructive feedback',()=>{for(const kind of ['rain','glare'])for(const x of [-35,-20,-8]){const r=createHazardDrive({kind});for(let i=0;i<100;i++)observeHazardDrive(r,createState({x,y:-2}),u,1/120);assert.equal(r.result?.passed,true);assert.match(r.result.text,/travel lane/);}});
test('firm braking is not counted as unnecessary steering correction',()=>{const r=createHazardDrive({kind:'rain'});observeHazardDrive(r,createState({x:0,y:-2,vx:10}),{brake:0,throttle:0,steer:0},.01);observeHazardDrive(r,createState({x:0,y:-2,vx:10}),{brake:1,throttle:0,steer:0},.01);assert.equal(r.roughInputs,0);assert.match(controlFeedback(r),/firm braking/);assert.doesNotMatch(controlFeedback(r),/progressive/);});

test('Night Driving starts dark with dry grip and regular oncoming lights',()=>{
 const run=createHazardDrive({kind:'night'});
 assert.equal(run.weather,'night');
 assert.equal(run.lights,'low');
 assert.equal(run.severeRain,false);
 assert.equal(run.highBeams,false);
 assert.equal(hazardGripScale(run,run.start()),1);
});
test('rain and high beams combine, but only rain increases stopping distance',()=>{
 const s=createState({x:0,y:-2,vx:9});
 const run=createHazardDrive({kind:'night'});
 const clear=drivingMetrics(run,s);
 run.highBeams=true;
 const bright=drivingMetrics(run,s);
 assert.ok(bright.sightRange<clear.sightRange);
 assert.equal(bright.stopping,clear.stopping);
 run.severeRain=true;
 const both=drivingMetrics(run,s);
 assert.ok(both.sightRange<bright.sightRange);
 assert.ok(both.stopping>bright.stopping);
 run.highBeams=false;
 const rain=drivingMetrics(run,s);
 assert.ok(rain.sightRange>both.sightRange);
 assert.equal(rain.stopping,both.stopping);
 assert.equal(rain.gripScale,hazardGripScale(run,s));
});
test('high-beam glare lifts after the oncoming car passes',()=>{
 const run=createHazardDrive({kind:'night',highBeams:true});
 const s=createState({x:0,y:-2});
 const initial=oncomingGlare(run,s);
 advanceHazardTraffic(run,3);
 assert.ok(oncomingGlare(run,s)>initial);
 advanceHazardTraffic(run,3);
 assert.equal(oncomingGlare(run,s),0);
});
