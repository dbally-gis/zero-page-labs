import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {finish,roadContact,beams} from './coachwork.mjs'
import {panels,fox} from './coach-assets.mjs'
import {detail} from './detail-level.mjs'
import {point,edges,dist} from './network.mjs'
import {elevation} from './living.mjs'

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
// Packed panel positions in 0.2 mm units, signed unit normals and local indices.
export function coachGeometry(){
 return panels.map(([axle,id,p,n,i])=>{
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(p)),x=>x/5000),3))
  geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(n)),3,true))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(i)),1))
  const hub=axle<0?0:axle<2?1.486:-1.315
  if(axle>=0)geometry.translate(0,-.384,-hub)
  return {geometry,id,axle,hub}
 })
}
function coupe(scene,geometry){
 const root=new T.Group(),body=new T.Group(),axles=[]
 root.add(body);scene.add(root)
 body.scale.set(.795,1.06,.97);body.rotation.y=Math.PI;body.position.z=.22
 const materials={paint:finish(0xb7331b),accent:finish(0x333b43),window:finish(0x192830,true),
  chrome:finish(0xb8bdc1),steel:finish(0x60646a),plate:finish(0xf1e7cb),
  rubber:new T.MeshStandardMaterial({color:0x19191c,roughness:.86}),
  rear:new T.MeshBasicMaterial(),front:new T.MeshBasicMaterial(),signal:new T.MeshBasicMaterial({color:0x8a3210})}
 for(const {geometry:g,id,axle,hub} of geometry){
  const m=new T.Mesh(g,materials[id]);m.castShadow=m.receiveShadow=true
  if(axle>=0){
   if(!axles[axle]){
    const a=axles[axle]=new T.Group();a.position.set(0,.384,hub);body.add(a)
   }
   axles[axle].add(m)
  }else body.add(m)
 }
 // Side repeaters remain readable from both approaches.
 roadContact(root,3.25,6.1,-.009)
 const halos=beams(root)
 const panel=(x,y,z,w,h,d,material)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),material)
  m.position.set(x,y,z);root.add(m);return m
 }
 const trim=materials.rubber
 panel(0,.72,2.091,1.38,.145,.04,trim)
 panel(0,.737,2.12,1.32,.018,.012,materials.rear)
 panel(0,.349,2.115,.4,.16,.026,trim)
 panel(0,.35,2.134,.365,.121,.016,materials.plate)
 for(let j=0;j<7;j++)panel((j-3)*.043,.35,2.144,.012+.004*(j%3),.065,.006,trim)
 const blink=[]
 for(const side of [-1,1])for(const end of [-1,1]){
  if(end>0){
   panel(side*.51,.745,2.122,.32,.056,.015,materials.rear)
   panel(side*.61,.286,2.006,.145,.024,.05,materials.chrome)
  }
  const lamp=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xff950b}))
  lamp.scale.set(.085,.037,.05);lamp.position.set(side*.632,end>0?.697:.69,end>0?2.123:-1.91)
  root.add(lamp);blink.push([side,lamp])
 }
 return {root,place(c,a,lit,t){
  root.visible=true;root.position.copy(a.position);root.quaternion.copy(a.quaternion)
  materials.paint.color.set([0x982b19,0x246685,0xe1dfce,0x566865][(c.serial>>2)%4])
  materials.rear.color.set(c.braking?0xff2111:lit?0xd1190d:0x7a100a)
  materials.front.color.set(lit?0xfffce7:0xaab5ba)
  for(const halo of halos)halo.visible=lit
  for(const wheel of axles)wheel.rotation.x=c.u/.384
  for(const [side,m] of blink)m.visible=c.indicator===side&&Math.sin(t*8)>0
 }}
}
// Decode only the embedded Fox GLB's single skinned triangle mesh and linear TRS tracks.
export function foxRig(texture){
 const buf=bytes(fox),end=20+new DataView(buf).getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,end-20)))
 const start=end+8
 function array(i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
  const Size=a.componentType===5123?Uint16Array:Float32Array
  return new Size(buf,start+(v.byteOffset||0)+(a.byteOffset||0),a.count*({MAT4:16,VEC4:4,VEC3:3,VEC2:2,SCALAR:1}[a.type]))
 }
 const root=new T.Group(),geo=new T.BufferGeometry(),skin=doc.skins[0]
 for(const [id,key,n] of [[0,'position',3],[1,'uv',2],[2,'skinIndex',4],[3,'skinWeight',4]])geo.setAttribute(key,new T.BufferAttribute(array(id),n))
 geo.computeVertexNormals()
 const v=doc.bufferViews[doc.images[0].bufferView]
 const map=texture?.(new Uint8Array(buf,start+v.byteOffset,v.byteLength))
 const mesh=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({map:map||null,flatShading:true,side:T.DoubleSide}))
 mesh.castShadow=true;mesh.frustumCulled=false
 const nodes=doc.nodes.map((n,i)=>{
  const b=new T.Bone();b.name='joint'+i
  if(n.translation)b.position.fromArray(n.translation)
  if(n.rotation)b.quaternion.fromArray(n.rotation)
  if(n.scale)b.scale.fromArray(n.scale)
  return b
 })
 doc.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[i].add(nodes[j])))
 root.add(nodes[0],mesh);root.updateMatrixWorld(true)
 const bind=array(skin.inverseBindMatrices)
 mesh.bind(new T.Skeleton(skin.joints.map(i=>nodes[i]),skin.joints.map((_,i)=>new T.Matrix4().fromArray(bind,16*i))))
 const mixer=new T.AnimationMixer(root)
 const actions=doc.animations.map(clip=>mixer.clipAction(new T.AnimationClip(clip.name,-1,clip.channels.map(c=>{
  const track=clip.samplers[c.sampler],path=c.target.path
  const Type=path==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
  return new Type('joint'+c.target.node+'.'+({rotation:'quaternion',translation:'position',scale:'scale'}[path]),array(track.input),array(track.output))
 }))))
 let previous
 root.scale.setScalar(.009)
 return {root,pose(i,time){
  if(previous!==i){mixer.stopAllAction();actions[i].play();previous=i}
  mixer.setTime(time)
 }}
}
export function closeModels(scene){
 let geometry,animal,used
 const pool=[]
 function begin(g){
  used=0
  for(const car of pool)car.root.visible=false
  if(animal)animal.root.visible=false
  const mark=g.vergeFox
  if(!mark||mark.edge!==g.edge||Math.abs(mark.u-g.u)>65)return
  if(!detail)return
  if(!animal){
   animal=foxRig(data=>{
    const url=URL.createObjectURL(new Blob([data],{type:'image/png'}))
    const free=()=>URL.revokeObjectURL(url)
    const tex=new T.TextureLoader().load(url,free,undefined,free)
    tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;return tex
   })
   scene.add(animal.root)
  }
  const p=point(edges[g.edge],mark.u,mark.side)
  animal.root.visible=true;animal.root.position.set(p.x,elevation(p.x,p.z)+.04,p.z)
  animal.root.rotation.y=Math.PI-p.h-mark.turn
  animal.pose(mark.gait,g.elapsed)
 }
 function replace(g,c,a,p,lit){
  if(!detail||used>=detail||c.service||c.van||c.motorcycle||c.style==='distracted'||c.serial%3===1||c.style==='aggressive'||c.flash||
   c.serial%4!==0||g.school||g.road||g.yard||dist(p,c)>(detail===2?64:35))return
  const car=pool[used]??=coupe(scene,geometry??=coachGeometry())
  used++;car.place(c,a,lit&&c.lit!==false,g.elapsed);a.visible=false
 }
 return {begin,replace}
}
