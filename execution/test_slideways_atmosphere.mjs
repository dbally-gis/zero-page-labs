import test from 'node:test';import assert from 'node:assert/strict';
import {withTimeOfDay,timeOfDayOf,timeOfDayAdjustable,conditionsLabel,timeSky,lampGlow} from '../experiments/slideways/time-of-day.mjs';
import {ambienceLevels,wiperReversed} from '../experiments/slideways/ambience.mjs';
import {streetLife,walkerPose,sprinklerWetAt,isQuietStreet} from '../experiments/slideways/street-life.mjs';
import {environmentCell,environmentContact,roadWidth} from '../experiments/slideways/environments.mjs';
import {createTraffic,advanceTraffic,orientedContact} from '../experiments/slideways/traffic.mjs';
import {createState} from '../experiments/slideways/physics.mjs';
import {hasRain} from '../experiments/slideways/driving-coach.mjs';

const clear={time:0,camera:'driver',lights:'low',wipers:'off',kind:null,label:'Daytime'};

test('night time of day uses the night-driving model',()=>{
 const night=withTimeOfDay(clear,'night');
 assert.equal(night.kind,'night');assert.equal(night.weather,'night');assert.equal(timeOfDayOf(night),'night');assert.equal(night.label,'Night');
});
test('returning from night to daytime clears the night model',()=>{
 const day=withTimeOfDay(withTimeOfDay(clear,'night'),'day');
 assert.equal(day.kind,null);assert.equal(day.weather,undefined);assert.equal(timeOfDayOf(day),'day');assert.equal(day.label,'Daytime');
});
test('rain keeps raining through every time of day',()=>{
 const rain={...clear,kind:'rain',weather:'day',wipers:'fast'};
 for(const time of ['day','golden','dusk','night'])assert.ok(hasRain(withTimeOfDay(rain,time)),time);
 assert.equal(withTimeOfDay(rain,'night').weather,'night');
 assert.equal(withTimeOfDay(rain,'dusk').label,'Rain at dusk');
});
test('severe night rain stays wet when the sun comes back',()=>{
 const storm={...clear,kind:'night',weather:'night',severeRain:true};
 const day=withTimeOfDay(storm,'day');
 assert.equal(day.kind,'rain');assert.ok(hasRain(day));
});
test('golden hour and dusk have their own skies; daytime uses the weather sky',()=>{
 assert.ok(timeSky('golden',false));assert.ok(timeSky('dusk',true));assert.equal(timeSky('day',false),null);
});
test('lamps glow at night and dusk, not in daylight',()=>{
 assert.equal(lampGlow('day'),0);assert.ok(lampGlow('dusk')>.5);assert.equal(lampGlow('night'),1);
});
test('glare and fog keep their own light',()=>{
 assert.equal(timeOfDayAdjustable({kind:'glare'}),false);assert.equal(timeOfDayAdjustable({kind:'fog'}),false);assert.ok(timeOfDayAdjustable(clear));
 assert.equal(conditionsLabel({surface:'snow',timeOfDay:'dusk'}),'Packed snow · Dusk');
});
test('unknown time of day is rejected',()=>{assert.throws(()=>withTimeOfDay(clear,'noon'));});

test('rain is heard only when it is raining',()=>{
 assert.equal(ambienceLevels({run:clear}).rain,0);
 assert.ok(ambienceLevels({run:{...clear,kind:'rain'}}).rain>0);
 assert.ok(ambienceLevels({practiceRain:true}).rain>0);
});
test('wind and road noise rise with speed and stop when parked',()=>{
 const slow=ambienceLevels({speed:5,active:true}),fast=ambienceLevels({speed:25,active:true});
 assert.ok(fast.wind>slow.wind);assert.ok(fast.road>slow.road);
 assert.equal(ambienceLevels({speed:25,active:false}).wind,0);
});
test('birds sing by day, crickets by night, neither in rain',()=>{
 const day=ambienceLevels({run:clear}),night=ambienceLevels({run:withTimeOfDay(clear,'night')}),rain=ambienceLevels({run:{...clear,kind:'rain',weather:'night'}});
 assert.ok(day.birds>0);assert.equal(day.crickets,0);
 assert.equal(night.birds,0);assert.ok(night.crickets>0);
 assert.equal(rain.birds,0);assert.equal(rain.crickets,0);
});
test('wiper thunks only inside the car with wipers running',()=>{
 const rain={...clear,kind:'rain',wipers:'slow'};
 assert.equal(ambienceLevels({run:rain}).wipers,'slow');
 assert.equal(ambienceLevels({run:rain,outside:true}).wipers,'off');
 assert.equal(ambienceLevels({run:{...rain,wipers:'off'}}).wipers,'off');
});
test('a wiper reversal is detected once per sweep end',()=>{
 let previous=0,delta=0,reversals=0;
 for(let i=1;i<=600;i++){const angle=Math.sin(i/120*2.6)*.95,d=angle-previous;if(wiperReversed(delta,d))reversals++;delta=d;previous=angle;}
 // 5 s at 2.6 rad/s is about 4.1 half-periods.
 assert.equal(reversals,4);
});

test('street life lives only on quiet streets',()=>{
 for(let ix=-4;ix<=4;ix++)for(let iy=-4;iy<=4;iy++){const life=streetLife(ix,iy);if(!isQuietStreet(ix,iy)){assert.equal(life.walkers.length,0);assert.equal(life.sprinklers.length,0);}else assert.ok(life.walkers.length>=1);}
});
test('walkers stay on their sidewalk between junctions',()=>{
 for(let ix=-3;ix<=3;ix++)for(let iy=-3;iy<=3;iy++)for(const w of streetLife(ix,iy).walkers){
  const half=roadWidth('suburb',iy)/2,cellY=iy*144;
  for(let t=0;t<400;t+=3.7){const p=walkerPose(w,t);assert.ok(p.x>=w.x0-1e-9&&p.x<=w.x1+1e-9);assert.ok(Math.abs(p.y-cellY)>half+.5,`walker on road at ${t}`);}
 }
});
test('sprinkler-wet road patches are on the road edge and detectable',()=>{
 let found=0;
 for(let ix=-4;ix<=4;ix++)for(let iy=-4;iy<=4;iy++)for(const s of streetLife(ix,iy).sprinklers){found++;assert.ok(sprinklerWetAt(s.wet.x,s.wet.y));assert.ok(Math.abs(s.wet.y-iy*144)<roadWidth('suburb',iy)/2);}
 assert.ok(found>0);assert.equal(sprinklerWetAt(0,0),false);
});
test('garbage trucks block like parked cars and leave room for moving traffic',()=>{
 const cells=[];for(let ix=-6;ix<=6;ix++)for(let iy=-6;iy<=6;iy++){const c=environmentCell('suburb',ix,iy);if(c.cars.some(car=>car.truck))cells.push(c);}
 assert.ok(cells.length>5);
 const truck=cells[0].cars.find(car=>car.truck);
 assert.equal(environmentContact('suburb',createState({x:truck.x,y:truck.y}))?.kind,'parked car');
 for(const c of cells.slice(0,4)){const t=createTraffic(),p=createState({x:c.x-65,y:c.y-50});
  for(let i=0;i<4000;i++){advanceTraffic(t,'suburb',p,1/120,{brake:0});for(const a of t.actors)if(!a.done)for(const b of c.cars)assert.equal(orientedContact(a,a,b,b),false);}}
});
