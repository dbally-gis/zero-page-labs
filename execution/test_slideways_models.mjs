import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js';
import {createTrafficGeometries,createPickupModel,trafficParts} from '../experiments/slideways/vehicle-models.mjs';
import {CARS} from '../experiments/slideways/physics.mjs';
test('traffic silhouettes have finite geometry and distinct roof heights',()=>{
 const geos=createTrafficGeometries(T);const heights=[];
 for(const style of ['sedan','hatch','crossover']){
  for(const part of ['Body','Glass','Frame','Roof']){const g=geos[style+part];assert.ok([...g.attributes.position.array].every(Number.isFinite));g.computeBoundingBox();assert.ok(g.boundingBox.max.x<=2.21);assert.ok(g.boundingBox.min.x>=-2.21);}
  heights.push(geos[style+'Roof'].boundingBox.max.y);
 }
 assert.ok(heights[0]<heights[1]);assert.ok(heights[1]<heights[2]);
 for(const g of Object.values(geos))g.dispose();
});
test('traffic models retain declared collision length and heading',()=>{
 const a=trafficParts({length:4.4,width:1.85,seed:0,heading:0}),b=trafficParts({length:4.4,width:1.85,seed:0,heading:Math.PI});
 assert.equal(a.length,b.length);for(let i=0;i<a.length;i++){assert.equal(a[i].x,-b[i].x);assert.equal(a[i].z,-b[i].z);}
});
test('Ram has open wheel wells, a low bed floor and two steering pivots',()=>{
 const saved=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({strokeText(){},fillText(){}})})};
 const body=new T.MeshStandardMaterial({side:T.DoubleSide}),other=new T.MeshStandardMaterial({side:T.DoubleSide});
 try{
  const {group,frontWheels}=createPickupModel(T,{car:CARS.pickup,body,glass:other,metal:other,rubber:other,light:other,red:other,white:other});group.updateMatrixWorld(true);
  assert.equal(frontWheels.length,2);assert.ok(frontWheels.every(w=>w.position.x===CARS.pickup.wheelbase/2));
  const paint=[];group.traverse(o=>{if(o.isMesh&&o.material===body)paint.push(o);});
  for(const x of [-CARS.pickup.wheelbase/2,CARS.pickup.wheelbase/2]){const ray=new T.Raycaster(new T.Vector3(x,.90,3),new T.Vector3(0,0,-1));assert.equal(ray.intersectObjects(paint).length,0);}
  const bed=new T.Raycaster(new T.Vector3(-1.7,4,0),new T.Vector3(0,-1,0)).intersectObject(group,true);assert.ok(bed.length);assert.ok(bed[0].point.y<1.12);
  const geos=new Set(),mats=new Set();group.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);}});for(const g of geos)g.dispose();for(const m of mats)if(m!==body&&m!==other)m.dispose();for(const t of group.userData.ownedTextures??[])t.dispose();
 }finally{globalThis.document=saved;body.dispose();other.dispose();}
});
