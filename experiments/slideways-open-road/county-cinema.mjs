import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {edges,point} from './network.mjs'
import {elevation} from './living.mjs'
import {clamp} from './drive.mjs'

// Reflect the eye through the local tangent plane, including slopes across the road.
export function wetEye(p,eye){
 const {x,z}=p
 const dx=(elevation(x+1,z)-elevation(x-1,z))*.5
 const dz=(elevation(x,z+1)-elevation(x,z-1))*.5
 const gap=eye.y-elevation(x,z)-.022-dx*(eye.x-x)-dz*(eye.z-z)
 const d=2*gap/(1+dx*dx+dz*dz)
 return {x:eye.x+d*dx,y:eye.y-d,z:eye.z+d*dz}
}
export function conditionsForC({rain,wet,snow,day,bank,storm},mode,view){
 const light=mode==='Fog'||storm||snow?0:day*(1-bank)
 return {reflect:wet&&!snow&&view<4,glow:light*(rain?.78:.48),autumnSky:rain?light:0}
}

// Stable roadside clusters, regenerated only when entering a different 50 m block.
export function countyLeaves(scene){
 const count=2400,geo=new T.OctahedronGeometry(.5),mat=new T.MeshLambertMaterial()
 const ground=new T.InstancedMesh(geo,mat,count),air=new T.InstancedMesh(geo,mat,76)
 const m=new T.Object3D(),colors=[0xb75016,0xec9932,0xa63a16,0xe0ae50,0x763524].map(v=>new T.Color(v))
 for(const mesh of [ground,air]){
  mesh.frustumCulled=false;scene.add(mesh)
  for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,colors[i%5])
 }
 let last
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 return g=>{
  const e=edges[g.edge],local=!!(g.yard||g.road)
  const autumn=g.life.season===1
  ground.visible=autumn&&!!e&&!local
  air.visible=autumn&&!reduced.matches&&g.yard?.site!==3
  if(!autumn)return
  const block=Math.floor(g.u/50),key=g.edge+':'+block
  if(ground.visible&&last!==key){
   last=key;let i=0
   for(let j=block-2;j<=block+3;j++){
    let seed=Math.imul(j+29,174177)+937
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let k=0;k<count/6;k++){
     const u=j*50+random()*50
     if(u<11||u>e.len-11)continue
     const margin=e.road.zone==='express'?8.18:4.19
     const d=(random()>.5?1:-1)*(random()<.095?random()*margin:margin+random()**2*1.7)
     const p=point(e,u,d),scale=.06+random()*.18
     m.position.set(p.x,elevation(p.x,p.z)+(Math.abs(d)>5.38&&e.road.base===null&&!e.road.zone&&!e.road.dirt ? .062:.039),p.z)
     m.rotation.set(0,random()*6.28,0);m.scale.set(scale,.014,scale*.58);m.updateMatrix()
     ground.setMatrixAt(i++,m.matrix)
    }
   }
   ground.count=i;ground.instanceMatrix.needsUpdate=true
  }
  if(!air.visible)return
  const t=g.elapsed,p=g.walk||g
  for(let i=0;i<air.count;i++){
   const x=p.x+((i*19.37+t*1.24-p.x)%62+62)%62-31
   const z=p.z+((i*7.17-p.z+Math.sin(t+i))%62+62)%62-31
   m.position.set(x,elevation(x,z)+7.84-(i*3.61+t*.96)%7.8,z)
   m.rotation.set(i+t*3,i+t*4,t*1.4);m.scale.set(.19,.015,.13);m.updateMatrix()
   air.setMatrixAt(i,m.matrix)
  }
  air.instanceMatrix.needsUpdate=true
 }
}
export function lightCounty(ctx,g,skyWeather,mode){
 const {sun,ambient,sky,scene,land,beam,roadMat}=ctx
 const conditions=conditionsForC(skyWeather,mode,g.life.camera||0)
 const {glow,autumnSky}=conditions
 const u=sky.material.uniforms
 if(autumnSky>0){
  u.bottomColor.value.lerp(gold,autumnSky)
  u.topColor.value.lerp(slate,autumnSky)
  u.day.value+=autumnSky*(.54-u.day.value)
  u.shine.value+=autumnSky*1.12
  u.sunDir.value.y+=autumnSky*(.165-u.sunDir.value.y)
  u.sunDir.value.normalize()
  scene.fog.color.lerp(haze,autumnSky*.82)
  sun.position.copy(sun.target.position).addScaledVector(u.sunDir.value,114)
  sun.intensity+=autumnSky*(3.1-sun.intensity)
  ambient.intensity+=autumnSky*(1.29-ambient.intensity)
  if(!g.life.high)beam.intensity*=1-.864*autumnSky
 }
 sun.color.lerp(warm,glow)
 if(skyWeather.wet)roadMat.roughness=.46
 land.materials.lit.emissiveIntensity=Math.max(land.materials.lit.emissiveIntensity,clamp(.92*autumnSky,0,1))
 return conditions.reflect
}
const gold=new T.Color(0xffbe82),slate=new T.Color(0x334e68),warm=new T.Color(0xffcf98),haze=new T.Color(0xdcb995)
