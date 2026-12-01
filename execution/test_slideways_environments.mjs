import test from 'node:test';import assert from 'node:assert/strict';
import {ENVIRONMENTS,environmentDefinition,environmentCell,environmentCells,roadWidth,roadPosition,environmentContact,createEnvironmentRun,signalPhase,rectanglesContact} from '../experiments/slideways/environments.mjs';
import {configuredVehicle,createState,step,terrainAt,CARS} from '../experiments/slideways/physics.mjs';
import {filterScenarios,scenarioPresentation} from '../experiments/slideways/scenario-library.mjs';
test('new environments are discoverable by local and city search terms',()=>{const opts=['world:suburb','world:city'].map(value=>({value,text:value}));assert.equal(filterScenarios(opts,'all','77379')[0].value,'world:suburb');assert.equal(filterScenarios(opts,'all','Houston')[0].value,'world:city');assert.equal(scenarioPresentation('world:city').action,'Start driving');});
test('starts are paved and clear of truck collisions',()=>{for(const id of Object.keys(ENVIRONMENTS)){const s=createEnvironmentRun(id).start();assert.equal(roadPosition(id,s).onRoad,true);assert.equal(environmentContact(id,s),null);}});
test('environment parcels reproduce independent of exploration order',()=>{const a=environmentCell('city',-2,13);environmentCell('city',-100,14);assert.deepEqual(environmentCell('city',-2,13),a);});
test('suburb includes residential and commercial road types',()=>{assert.ok(roadWidth('suburb',1)>roadWidth('suburb',0)*2);assert.ok(environmentCell('suburb',0,0).buildings.every(b=>b.type==='house'));assert.ok(environmentCell('suburb',1,0).buildings.every(b=>b.type==='shop'));});
test('city has closer, taller building parcels than suburbs',()=>{const a=environmentCell('suburb',0,0),b=environmentCell('city',0,0);assert.ok(ENVIRONMENTS.city.spacing<ENVIRONMENTS.suburb.spacing);assert.ok(b.buildings.every(v=>v.height>20));assert.ok(a.buildings.every(v=>v.height<10));assert.ok(b.cars.length>a.cars.length);});
test('paved roads connect across streamed cell seams',()=>{for(const id of Object.keys(ENVIRONMENTS)){const S=ENVIRONMENTS[id].spacing;for(const side of [-1,1])for(const sign of [-1,1]){assert.ok(roadPosition(id,{x:sign*S*1.5+side*.01,y:0}).onRoad);assert.ok(roadPosition(id,{x:0,y:sign*S*1.5+side*.01}).onRoad);}}});
test('exploration streams bounded local geometry at distant locations',()=>{for(const id of Object.keys(ENVIRONMENTS)){for(const [x,y] of [[0,0],[10000,-10000],[-10000,10000]]){const cells=environmentCells(id,x,y);assert.equal(cells.length,9);assert.equal(new Set(cells.map(c=>c.key)).size,9);assert.ok(cells.some(c=>c.ix===Math.round(x/ENVIRONMENTS[id].spacing)&&c.iy===Math.round(y/ENVIRONMENTS[id].spacing)));}}});
test('parked-car collision agrees with generated parcel location',()=>{for(const id of Object.keys(ENVIRONMENTS)){const c=environmentCell(id,0,0).cars[0],s=createState({x:c.x,y:c.y});assert.equal(environmentContact(id,s).kind,'parked car');}});
test('building contact uses generated building footprint',()=>{for(const id of Object.keys(ENVIRONMENTS)){const b=environmentCell(id,0,0).buildings[0];assert.equal(environmentContact(id,createState({x:b.x,y:b.y})).kind,'building');assert.equal(roadPosition(id,{x:b.x,y:b.y}).onRoad,false);}});
test('opposing signal axes never both show green',()=>{for(let t=0;t<84;t+=.25)assert.ok(!(signalPhase(t,'x')==='green'&&signalPhase(t,'y')==='green'));assert.equal(signalPhase(0,'x'),'green');assert.equal(signalPhase(11,'x'),'amber');assert.equal(signalPhase(13.5,'x'),'red');assert.equal(signalPhase(14,'y'),'green');});
test('street physics remain flat through training mountain coordinates',()=>{const a=createState({x:280,y:0}),b={...a},c=configuredVehicle('pickup'),u={throttle:0,brake:0,steer:0};assert.ok(terrainAt(a).gx>0);step(a,u,c,'dry','allseason',1/120,{flatTerrain:true});step(b,u,c,'dry','allseason',1/120);assert.equal(a.vx,0);assert.ok(b.vx<0);});
test('return-to-start state is independent of prior exploration',()=>{const run=createEnvironmentRun('city'),a=run.start();a.x=4000;a.y=-3400;assert.deepEqual(run.start(),createState({x:-44,y:-2}));});
test('unknown place fails explicitly',()=>assert.throws(()=>environmentDefinition('missing')));

test('rotated truck does not collide with an empty bounding-box corner',()=>{const s=createState({x:-9.60121932186322,y:-12.10121932186322,heading:Math.PI/4});assert.equal(environmentContact('city',s),null);const b=environmentCell('city',0,0).buildings.find(b=>b.x<0&&b.y<0);assert.equal(rectanglesContact(s,CARS.pickup,b),false);});
test('oriented rectangle contact still detects a rotated truck overlapping a prop',()=>{const prop={x:0,y:0,length:3,width:3};assert.equal(rectanglesContact(createState({x:2,y:0,heading:Math.PI/4}),CARS.pickup,prop),true);assert.equal(rectanglesContact(createState({x:9,y:0,heading:Math.PI/4}),CARS.pickup,prop),false);});

test('sunny Free Drive palettes preserve the winter lesson appearance',async()=>{
  const {PRACTICE_BIOMES,DEFAULT_BIOME,practiceBiome}=await import('../experiments/slideways/practice-biomes.mjs');
  assert.equal(DEFAULT_BIOME,'grassland');
  assert.equal(practiceBiome(undefined,'dry'),PRACTICE_BIOMES.grassland);
  assert.equal(new Set(Object.values(PRACTICE_BIOMES).map(b=>b.banks)).size,4);
  for(const biome of Object.keys(PRACTICE_BIOMES)){
    assert.equal(practiceBiome(biome,'snow'),practiceBiome(biome,'ice'));
    assert.notEqual(practiceBiome(biome,'snow'),practiceBiome(biome,'dry'));
  }
});
