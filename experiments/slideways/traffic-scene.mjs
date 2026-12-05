import {createNeighborhoodRoadUser} from './neighborhood-road-user-models.mjs?v=neighborhood-crossings-20261205';
import {subdivisionPose} from './subdivision-layout.mjs?v=technique-20261130';
import {createTrafficCar} from './vehicle-models.mjs?v=technique-20261130';
export function createTrafficScene(T,scene){const root=new T.Group();scene.add(root);const cars=new Map();let roadUser=null;
 function remove(record){const geos=new Set(),mats=new Set();record.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());root.remove(record.group);}
 function build(a){const paint=new T.MeshPhysicalMaterial({color:[0x834735,0x344b60,0xb5bbb2][a.seed%3],roughness:.27,metalness:.3,clearcoat:1}),tail=new T.MeshStandardMaterial({color:0x82241e,emissive:0xff1608,emissiveIntensity:.3});const materials={paint,glass:new T.MeshPhysicalMaterial({color:0x203945,roughness:.2,side:T.DoubleSide}),trim:new T.MeshStandardMaterial({color:0x1f2c2c}),tire:new T.MeshStandardMaterial({color:0x172326}),metal:new T.MeshStandardMaterial({color:0xaab7b5,metalness:.7,roughness:.3}),head:new T.MeshBasicMaterial({color:0xf3e8bf}),tail,plate:new T.MeshStandardMaterial({color:0xc8c9bc})};
  const group=createTrafficCar(T,{length:a.length,width:a.width,seed:a.seed,heading:0},materials),signals={left:[],right:[]},amber=new T.MeshBasicMaterial({color:0xffad26});for(const [side,z] of [['left',-.76],['right',.76]])for(const x of [-2.25,2.25]){const lens=new T.Mesh(new T.BoxGeometry(.05,.09,.14),amber);lens.position.set(x,.72,z);signals[side].push(lens);group.add(lens);}const wheels=[];group.traverse(o=>{if(o.isMesh&&o.position.x>1&&o.position.y<.55&&Math.abs(o.position.z)>.5)wheels.push(o);});root.add(group);return {group,tail,signals,wheels};}
 function updateRoadUser(actor){
  if(roadUser&&roadUser.id!==actor?.id){remove(roadUser);roadUser=null;}
  if(!actor)return;
  if(!roadUser){
   roadUser={...createNeighborhoodRoadUser(T,actor.kind),id:actor.id};
   root.add(roadUser.group);
  }
  const pose=subdivisionPose(actor.x,actor.y,actor.heading);
  roadUser.group.visible=!actor.clear;
  roadUser.group.position.set(pose.x,.035,-pose.y);
  roadUser.group.rotation.y=pose.heading;
  roadUser.update(actor);
 }
 return {update(traffic){root.visible=!!traffic;updateRoadUser(traffic?.neighborhood.active);const keep=new Set(traffic?.actors.filter(a=>!a.done).map(a=>a.id)??[]);for(const [id,r] of cars)if(!keep.has(id)){remove(r);cars.delete(id);}if(!traffic)return;for(const a of traffic.actors){if(a.done)continue;if(!cars.has(a.id))cars.set(a.id,build(a));const r=cars.get(a.id);const pose=subdivisionPose(a.x,a.y,a.heading);r.group.position.set(pose.x,.04,-pose.y);r.group.rotation.y=pose.heading;r.tail.emissiveIntensity=a.braking?3:.35;for(const side of ['left','right'])r.signals[side].forEach(m=>m.visible=a.indicator===side&&Math.floor(traffic.time*2.5)%2===0);r.wheels.forEach(w=>w.rotation.y=a.steer??0);}},dispose(){if(roadUser)remove(roadUser);for(const r of cars.values())remove(r);cars.clear();scene.remove(root);}};
}
