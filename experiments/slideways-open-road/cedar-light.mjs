import {atmosphere} from './cedar-air.mjs'
import {surface,autumn} from './showcase.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {castModels} from './cedar-models.mjs'
import {countyLeaves,lightCounty,wetEye} from './county-cinema.mjs'
import {site} from './cedar-route.mjs'

function dressing(scene,study){
 const group=new T.Group(),matrix=new T.Object3D()
 scene.add(group)
 let seed=4321
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pieces=[],bulbs=[],leaves=[]
 function add(list,x,d,y,w,h,l,color,angle=0){
  const p=site(x,d)
  matrix.position.set(p.x,y,p.z);matrix.rotation.set(0,angle,0);matrix.scale.set(w,h,l);matrix.updateMatrix()
  list.push([matrix.matrix.clone(),new T.Color(color)])
 }
 for(let i=0;i<7300;i++){
  const x=rand()*738,d=(rand()>.5?1:-1)*(rand()<.08?rand()*4.25:4.19+rand()**2*2.5)
  const size=.057+rand()*.161
  add(leaves,x,d,Math.abs(d)>5.4?.062:.04,size,.012,size*.57,[0xca601b,0xffb132,0x943323,0x8f5726,0x612f16][i%5],rand()*6)
 }
 for(let x=20;x<725;x+=5)for(const s of [-1,1]){
  if(Math.abs(x-340)<12)continue
  add(pieces,x,5.33*s,.062,5,.134,.166,0x918a78)
  add(pieces,x,6.42*s,.056,.024,.008,1.95,0x554f42)
  // Main Street pole spacing restarts at the junction.
  const along=x<340?x:x-340
  if(study?along>=30&&along%60===0&&x<(x<340?312:712):x%60===0){
   add(bulbs,x,5.15*s,5.83,.51,.12,.74,0xffdb94)
   add(pieces,x,5.3*s,5.96,.78,.09,1.14,0x292e31)
  }
  if((study?along>=30&&along%40===0&&x<(x<340?312:712):x%40===0)&&!(s>0&&Math.abs(x-545)<39)){
   for(let n=0;n<11;n++){
    add(pieces,x-5.25,12.23*s,.456+n*.08,4.1,.067,.11,0xeee2c9)
   }
   for(const j of [-7.1,-5.1,-3.18])add(pieces,x+j,12.23*s,.58,.135,1.1,.16,0xe9e2d3)
   for(let i=0;i<6;i++){
    const col=[0x7d452b,0x92432a,0x596545,0x293d31][Math.floor(rand()*4)]
    add(pieces,x+10+i*1.28,9.5*s,.41,1.34,.52+rand()*.64,.83,col)
   }
   for(const j of [-4.8,4.8]){
    // Side elevations face the approaching driver.
    for(const side of [-1,1]){
     const z=x+side*8.56,d=s*23+j*.58
     add(pieces,z,d,1.9,.13,1.96,1.55,0xf7e7bf)
     add(rand()<.28?bulbs:pieces,z+.08*side,d,1.9,.035,1.72,1.33,rand()<.48?0xe3b77c:0x344654)
     add(pieces,z+.117*side,d,1.9,.038,.072,1.4,0xe9dbcb)
     add(pieces,z+.12*side,d,1.9,.045,1.78,.057,0xe9dbcb)
    }
   }
  }
 }
 for(const [list,material,geo] of [[pieces,new T.MeshLambertMaterial(),new T.BoxGeometry()],[bulbs,new T.MeshBasicMaterial(),new T.BoxGeometry()],[leaves,new T.MeshLambertMaterial(),new T.OctahedronGeometry(.6)]]){
  const m=new T.InstancedMesh(geo,material,list.length)
  list.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)})
  m.receiveShadow=true;group.add(m)
 }
 const drift=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshLambertMaterial(),92)
 for(let i=0;i<92;i++)drift.setColorAt(i,new T.Color([0xfcb132,0xce451c,0x914624][i%3]))
 drift.frustumCulled=false
 group.add(drift)
 return g=>{
  group.visible=g.treatment>0
  if(!group.visible)return
  const t=g.elapsed
  for(let i=0;i<92;i++){
   const x=(i*17.3+t*1.12-g.x%65+65)%65+g.x-6,d=Math.sin(i*33)*8+Math.sin(i+t)*1.56
   const p=site(x,d)
   matrix.position.set(p.x,8-(i*2.8+t*.91)%7.95,p.z)
   matrix.rotation.set(i+t*3,i+t*4,t*1.4);matrix.scale.set(.18,.018,.11);matrix.updateMatrix()
   drift.setMatrixAt(i,matrix.matrix)
  }
  drift.instanceMatrix.needsUpdate=true
 }
}
export function cedarLight(ctx,county=false,study=null){
 const {scene,renderer,roadMat,land,cam,ambient,sun,sky,beam}=ctx
 const people=county?null:castModels(scene,study?.outfit),detail=county||study?.countyGeometry?countyLeaves(scene):dressing(scene,study)
 const reflection=new T.WebGLRenderTarget(county?1280:640,county?640:320)
 const time={value:0},rain={value:0},trees=county?autumn(land):null
 const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4()
 const roadAxis={value:new T.Vector4(0,140,0,1)},tier={value:0},reflectMap={value:null}
 const original=roadMat.onBeforeCompile
 roadMat.onBeforeCompile=shader=>{
  original(shader)
  Object.assign(shader.uniforms,{roadAxis,tier,reflectMap,projectWet:{value:projection}})
  shader.vertexShader='varying vec3 wetPos;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n vec4 wetLocal=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wetLocal=instanceMatrix*wetLocal;\n#endif\n wetPos=(modelMatrix*wetLocal).xyz;\n vMapUv=wetPos.xz/9.;')
  shader.fragmentShader='uniform vec4 roadAxis;uniform float tier;uniform sampler2D reflectMap;uniform mat4 projectWet;varying vec3 wetPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(tier>.5){
    float grit=texture2D(map,vMapUv*2.43).r;
    float lane=abs(dot(wetPos.xz-roadAxis.xy,roadAxis.zw));
    float tracks=exp(-7.*pow(abs(abs(lane-2.15)-.82),2.));
    float ripple=sin(wetPos.z*4.7+sin(wetPos.x*.87))*sin(wetPos.x*2.+wetPos.z);
    float pool=smoothstep(.25,.88,water+.25*ripple+.32*tracks);
    outgoingLight*=vec3(.75,.84,.91)*(.84+.34*grit);
    outgoingLight+=vec3(.039,.05,.061)*pool;
    if(tier>1.5){
     vec4 pr=projectWet*vec4(wetPos,1.);
     vec2 uv=.5+.5*pr.xy/pr.w;
     uv.y+=.015*ripple+.033*(grit-.14);
     vec3 reflected=texture2D(reflectMap,uv).rgb;
     reflected+=texture2D(reflectMap,uv+vec2(.002,.009)).rgb;
     reflected+=texture2D(reflectMap,uv-vec2(.002,.009)).rgb;
     float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
     if(pr.w>0.&&uv.x>0.&&uv.x<1.&&uv.y>.01&&uv.y<.99)outgoingLight=mix(outgoingLight,reflected/3.,(.1+.54*pool)*grazing*grazing);
    }
   }
   #include <opaque_fragment>`)
 }
 if(county)surface(roadMat,land.verge.map,{value:2},time,rain)
 else study?.surface(roadMat)
 const air=county?atmosphere(ctx):null
 const visible=[]
 function maskGround(o){
  if(!o.isMesh)return
  const m=o.material
  if(m===roadMat||m?.map===land.lawn.map||o.userData.ground||Array.isArray(m)&&m.includes(land.lawn))visible.push(o)
 }
 return {
  present:air?.present,
  prepare(g,weather,mode,wipers,look){
   if(county){
    const h=g.h-(g.yaw||0),x=Math.cos(h),z=Math.sin(h)
    roadAxis.value.set(g.x-x*(g.d||0),g.z-z*(g.d||0),x,z)
    time.value=g.elapsed;rain.value=Number(!!weather.rain&&!weather.snow)
    trees(g.life.season===1?2:0)
    detail(g)
    tier.value=lightCounty(ctx,g,weather,mode)?2:0
    air.prepare(g,weather,wipers,look)
    return
   }
   const c=!!study||g.treatment===2
   tier.value=study?2:g.treatment;detail(study?{...g,treatment:2}:g)
   if(study||g.treatment){
    const u=sky.material.uniforms
    u.bottomColor.value.set(c?0xffce96:0xf3dfc2)
    u.topColor.value.set(c?0x485e74:0x63768b)
    u.day.value=.54;u.sunDir.value.set(1,.19,-.37).normalize();u.shine.value=c?.77:.38
    scene.fog.color.set(c?0xe0c4a7:0xd2cabb)
    beam.intensity=c?88:142
    ambient.intensity=1.52;sun.color.set(0xffd099);sun.intensity=c?2.42:1.61
    sun.position.copy(sun.target.position).addScaledVector(u.sunDir.value,114)
    land.materials.lit.emissiveIntensity=.92
    roadMat.roughness=.46
   }
   study?.update(g)
   return people(study?.filter(g)??g,c)
  },
  reflect(g){
   reflectMap.value=null
   if(tier.value!==2)return
   // Look up from below the road. Project that image onto the wet surface.
   mirror.copy(cam)
   const p=wetEye(g.walk||g,cam.position)
   mirror.position.set(p.x,p.y,p.z);mirror.rotation.x=-cam.rotation.x
   mirror.updateMatrixWorld()
   projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   visible.length=0;scene.traverseVisible(maskGround)
   for(const m of visible)m.visible=false
   renderer.shadowMap.autoUpdate=false
   try{
    const target=study?.target(g)??reflection
    renderer.setRenderTarget(target);renderer.render(scene,mirror)
    reflectMap.value=target.texture
   }finally{
    renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true
    for(const m of visible)m.visible=true
   }
  }
 }
}
