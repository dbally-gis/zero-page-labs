import {touring} from './touring.mjs'
import {detail} from './detail-level.mjs'
import {finish} from './coachwork.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {RoundedBoxGeometry} from './trim.mjs'
import {crushShape} from './impact.mjs'
import {clamp} from './drive.mjs'
import {elevation,grade} from './living.mjs'
import {shift} from './network.mjs'

export function playerCar(scene){
 const car=new T.Group();scene.add(car)
 const variants=new Map()
 const paints=[0x316f75,0xb84224,0xe2b94b,0x273745]
 const paint=finish(0xffffff),rubber=new T.MeshLambertMaterial({color:0x14181a})
 const chrome=new T.MeshStandardMaterial({color:0xbec9cb,roughness:.22,metalness:.32})
 const glass=finish(0x223743,true)
 const brake=new T.MeshBasicMaterial(),head=new T.MeshBasicMaterial(),wheels=[],indicators=[]
 function add(parent,geometry,m,x,y,z){
  const a=new T.Mesh(geometry,m);parent.add(a);a.position.set(x,y,z);a.castShadow=true;return a
 }
 const panel=(x,y,z,w,h,d,m,r=.02)=>add(car,RoundedBoxGeometry(w,h,d,r),m,x,y,z)
 const bumper=panel(0,.39,0,1.84,.25,4.47,rubber,.11)
 const body=panel(0,.694,0,1.93,.67,4.54,paint,.183)
 const hood=panel(0,.947,-1.55,1.79,.18,1.25,paint,.084)
 const cabin=panel(0,1.26,.08,1.74,.63,2.18,glass,.14)
 const roof=panel(0,1.578,.12,1.64,.109,1.93,paint,.052)
 panel(0,1.273,-1.046,1.65,.794,.099,glass,.046).rotation.x=.782
 const rear=panel(0,1.25,1.266,1.62,.792,.15,glass,.07)
 panel(0,.628,2.269,.59,.183,.027,chrome,.01)
 for(let i=-2;i<=2;i++)panel(i*.082,.626,2.287,.043,.071,.019,rubber,.008)
 panel(0,.398,2.226,1.69,.053,.072,chrome)
 panel(0,.81,2.267,.16,.043,.039,chrome)
 const grille=panel(0,.645,-2.268,1.02,.29,.046,rubber)
 const lamps=[]
 const cargo=panel(0,1.57,.81,1.96,1.76,2.79,chrome,.12)
 const bed=panel(0,1.066,1.315,1.66,.087,1.63,rubber)
 for(const s of [-1,1]){
  // Rear quarter panel, lamp surrounds, split lines and lower diffuser.
  panel(s*.939,.682,.04,.057,.44,.018,rubber,.006)
  panel(s*.679,.807,2.22,.522,.21,.078,rubber,.037)
  panel(s*.561,.471,2.266,.168,.098,.061,rubber,.027)
  panel(s*.46,.324,2.238,.205,.083,.102,chrome,.036)
  panel(s*.46,.322,2.277,.173,.061,.049,rubber,.023)
  panel(s*.959,.323,.012,.086,.084,1.982,rubber,.032)
  panel(s*.86,1.231,.06,.058,.589,.106,rubber)
  panel(s*.831,1.24,-1.056,.085,.805,.092,paint).rotation.x=.78
  panel(s*.98,1.123,-.79,.29,.15,.224,paint,.068)
  panel(s*.996,1.14,-.674,.22,.099,.021,chrome,.009)
  panel(s*.712,.812,2.242,.428,.164,.067,brake,.03)
  panel(s*.716,.755,2.277,.387,.023,.018,chrome,.008)
  lamps.push({s,lens:panel(s*.691,.79,-2.222,.437,.157,.087,head,.04)})
  const bulb=panel(s*.866,.818,2.275,.096,.078,.028,new T.MeshBasicMaterial({color:0xff9914}),.013)
  indicators.push({bulb,s})
  for(const z of [-1.434,1.417]){
   panel(s*.963,.862,z*.41,.033,.042,.195,chrome,.014)
   const hub=new T.Group();hub.position.set(s*.927,.392,z);car.add(hub)
   add(hub,new T.CylinderGeometry(.379,.379,.247,28),rubber,0,0,0).rotation.z=Math.PI/2
   add(hub,new T.CylinderGeometry(.238,.238,.264,24),chrome,0,0,0).rotation.z=Math.PI/2
   for(let j=0;j<5;j++){
    const a=j*Math.PI*.4
    add(hub,new T.BoxGeometry(.024,.069,.369),rubber,s*.132,0,0).rotation.x=a
   }
   wheels.push({hub,z})
  }
 }
 // Always deform from factory coordinates, including when replay runs backwards.
 const panels=[body,bumper,hood,grille].map(mesh=>({mesh,base:mesh.geometry.attributes.position.array.slice()}))
 let previous=0
 function deform(fold){
  const amount=fold?fold.depth*fold.side:0
  if(previous===amount)return
  previous=amount
  const depth=Math.abs(amount),side=Math.sign(amount)
  for(const {mesh,base} of panels){
   const p=mesh.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const x=base[i*3],y=base[i*3+1],z=base[i*3+2]
    const front=clamp((-z-mesh.position.z-1.04)/1.23,0,1)
    const d=depth*(.63+.35*side*x)*front
    const ridge=Math.max(0,1-Math.abs(z+.16+side*x*.19)*3.5)
    const lift=mesh===hood?.19+ridge*.83:mesh===bumper?-.14:-.055
    p.setXYZ(i,x-side*d*.105,y+d*lift,z+d*(.61+.08*Math.cos(x*13)))
   }
   p.needsUpdate=true
   mesh.geometry.computeVertexNormals()
   mesh.geometry.computeBoundingSphere()
  }
  for(const {lens,s} of lamps){
   const d=depth*(.63+.24*side*s)
   lens.position.set(s*.691-side*d*.105,.79-d*.055,-2.222+d*.55)
   lens.rotation.z=-s*d*.46
   lens.material=d>.38?rubber:head
  }
 }
 return (g,visible,roll,lights)=>{
  for(const v of variants.values())v.car.visible=false
  car.visible=visible
  if(!visible)return
  car.position.set(g.x,g.arcade?(g.lift||0)+.026:elevation(g.x,g.z)+.026,g.z);car.rotation.set(g.arcade?0:grade(g),-g.h,roll,'YXZ')
  const truck=g.vehicle==='truck',wagon=['wagon','suv'].includes(g.vehicle),damage=g.life.damage||0
  cargo.visible=g.vehicle==='van'
  const fold=crushShape(g)
  deform(fold)
  const color=paints[g.life.paint]??paints[0]
  if(g.vehicle==='sedan'&&!g.arcade&&!fold&&!damage&&detail>0&&!g.yard){
   let model=variants.get(color)
   if(!model){model=touring(scene,color);variants.set(color,model)}
   car.visible=false;model.car.visible=true
   model.car.position.copy(car.position);model.car.rotation.copy(car.rotation)
   model.update(g,lights)
   return
  }
  const dent=fold?0:damage
  hood.rotation.x=-.047-dent*.51;hood.rotation.z=dent*.14;hood.position.y=.947+dent*.23;hood.scale.z=1-dent*.33
  car.scale.set(1,truck||g.vehicle==='suv'?1.2:g.vehicle==='coupe'?.87:1,truck||cargo.visible?1.16:1)
  paint.color.set(color)
  brake.color.set(g.acceleration< -1?0xff3218:0x8d1c18);head.color.set(!fold&&damage>.42?0x252321:lights?0xffffcd:0xa1aca9)
  for(const {bulb,s} of indicators)bulb.visible=(g.life.hazards||g.life.blink===s)&&Math.sin(g.elapsed*8)>0
  bed.visible=truck
  roof.scale.z=cabin.scale.z=truck?.66:wagon?1.39:1
  roof.position.z=cabin.position.z=truck?-.29:wagon?.5:.08
  rear.position.z=truck?.46:wagon?2.005:1.266
  rear.rotation.x=truck||wagon?-.14:-.79
  for(const {hub,z} of wheels)hub.rotation.set(g.s/.379,z<0?-g.steer:0,0,'YXZ')
 }
}

export function atmosphere(scene){
 const data=new Float32Array(320*3),geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(data,3))
 const mat=new T.PointsMaterial({transparent:true,depthWrite:false,size:.065})
 const motes=new T.Points(geo,mat);motes.frustumCulled=false;scene.add(motes)
 return (g,night,rain)=>{
  const t=g.elapsed,p=g.walk||g
  const snow=g.life.season===3&&(g.life.days?.weatherSeed==null||g.life.flurries)
  motes.visible=snow||night||rain||g.life.season===1
  if(!motes.visible)return
  const count=rain||snow?320:night?86:68
  geo.setDrawRange(0,count)
  mat.size=snow?.103:.065
  mat.color.set(snow?0xffffff:rain?0xd5e8ed:night?0xffef88:0xdb8129)
  mat.opacity=rain?.49:night?.9:.73
  const passing=rain?[...g.cars,...(g.actors||[])].filter(c=>Math.abs(c.x-p.x)<36&&Math.abs(c.z-p.z)<36&&c.v>5):[]
  for(let i=0;i<count;i++){
   const a=t*.72+i*2.38
   let x,y,z
   if(rain&&i<144){
    const phase=(t*1.9+i*.619)%1
    const car=passing[Math.floor(i/24)%Math.max(1,passing.length)]
    const q=shift(car||g,(i%2?1:-1)*(.86+phase*.6),-1.55-phase*3)
    x=q.x;z=q.z;y=clamp(Math.abs((car||g).v)/15,0,1)*Math.sin(phase*3.14)*.82-.04
   }else{
    x=p.x+((i*37.9-p.x+12000)%48)-24+Math.sin(a)
    z=p.z+((i*19.7-p.z+12000)%48)-24+Math.cos(a*.81)
    y=snow?11*((i*.36+1-(t*.19)%1)%1):rain?10*((i*.418+t*1.31)%1):night?1.32+Math.sin(a):9*((i*.394+1-(t*.18)%1)%1)
   }
   data.set([x,elevation(x,z)+y,z],i*3)
  }
  geo.attributes.position.needsUpdate=true
 }
}
