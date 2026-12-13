import {residentRig} from './cedar-models.mjs'
import {creature} from './animals.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {site} from './cedar-route.mjs'
import {edges,places} from './network.mjs'

const box=new T.BoxGeometry(),round=new T.SphereGeometry(1,14,10)
function mesh(parent,geo,mat,x,y,z,w,h,d){
 const m=new T.Mesh(geo,mat)
 m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
export function streetscape(scene){
 const sets=[new T.Group(),new T.Group()],dummy=new T.Object3D()
 scene.add(...sets)
 const batches=[[],[]]
 function part(t,x,d,y,w,h,l,color,rot=0,tilt=0){
  const p=site(x,d)
  dummy.position.set(p.x,y,p.z);dummy.rotation.set(0,rot+Math.PI/2-p.h,tilt,'YXZ')
  dummy.scale.set(w,h,l);dummy.updateMatrix()
  batches[t].push([dummy.matrix.clone(),new T.Color(color)])
 }
 const iron=0x293337,cream=0xede2cc
 for(const route of ['WP','PM']){
  const offset=route==='WP'?0:340
  for(let s=40;s<edges[route].len-28;s+=20)for(const side of [-1,1]){
   const x=offset+s
   // Storm drains with individual slots, curb reflectors and a concrete apron.
   part(0,x,side*4.62,.042,.94,.028,.34,iron)
   for(let j=-5;j<=5;j++)part(0,x+j*.08,side*4.62,.06,.032,.012,.325,0x707777)
   if(s%60===0){
    part(0,x,side*5.3,2.16,.145,.32,.145,0xe5b258)
    part(0,x,side*5.3,.36,.26,.71,.26,iron)
    part(1,x,side*5.25,4.57,.12,1.85,.1,iron)
    part(1,x,side*5.08,4.58,.07,1.65,.4,side>0?0x1e5961:0x983f27)
    for(let j=0;j<3;j++)part(1,x-.04,side*5.08,4.33+j*.17,.025,.053,.27,cream)
   }
   if(s%40!==0||Object.values(places).some(p=>side>0&&p.road===route&&Math.abs(s-p.s)<39))continue
   const hue=[0x254348,0x7c3120,0x484f33,0x3b4558][(s/40+(side+1))%4]
   // Mailbox, flag, timber edging, downpipe and fascia.
   part(0,x+2,side*7.66,.59,.12,1.15,.12,0x68432c)
   part(0,x+2,side*7.64,1.21,.34,.29,.55,hue)
   part(0,x+2,side*7.64,1.37,.39,.05,.59,iron)
   part(0,x+1.82,side*7.66,1.38,.023,.33,.036,0xe3331b)
   part(0,x+1.82,side*7.62,1.52,.023,.086,.14,0xe3331b)
   part(0,x,side*16.85,3.43,18.4,.19,.17,cream)
   for(const end of [-1,1]){
    part(0,x+end*8.37,side*17.34,1.72,.16,3.43,.16,cream)
    for(const z of [-2.8,2.8])for(const k of [-1,1])
     part(0,x+end*8.61,side*23+z+k*1.02,1.89,.12,2,.38,hue)
    part(1,x+end*8.64,side*23,3.62,.12,.17,11.73,cream)
    for(let n=0;n<6;n++)part(1,x+end*8.61,side*23,4.13+.082*n,.1,.039,.86,iron)
   }
   for(let n=0;n<9;n++){
    part(1,x+1+n*.48,side*9.08,.48,.37,.86,.092,cream)
    part(1,x+1+n*.48,side*9.08,.94,.25,.25,.09,cream,0,Math.PI/4)
   }
   for(const h of [.3,.72])part(1,x+2.92,side*9.16,h,4.3,.09,.09,0x9a8967)
   // Paired recycling bins with lids and axle wheels.
   if((s/40+side)%3)for(let j=0;j<2;j++){
    const bx=x-2.12+j*.68
    part(1,bx,side*7.94,.53,.59,.94,.58,j?0x245675:0x284636)
    part(1,bx,side*7.94,1.04,.63,.09,.66,iron)
    for(const k of [-1,1])part(1,bx+k*.26,side*8.16,.127,.09,.24,.22,iron)
   }
  }
 }
 for(const [j,list] of batches.entries()){
  const inst=new T.InstancedMesh(box,new T.MeshLambertMaterial(),list.length)
  list.forEach(([mat,col],i)=>{inst.setMatrixAt(i,mat);inst.setColorAt(i,col)})
  inst.castShadow=true;inst.receiveShadow=true;sets[j].add(inst)
 }
 return g=>sets.forEach((set,i)=>set.visible=g.treatment>i)
}

// A small, baked horizon for clearcoat highlights. It follows the study's fixed sunset.
function horizon(){
 const c=document.createElement('canvas');c.width=512;c.height=256
 const p=c.getContext('2d'),sky=p.createLinearGradient(0,0,0,256)
 for(const [v,color] of [[0,'#263c58'],[.37,'#8096ac'],[.49,'#ffdda6'],[.51,'#685a49'],[1,'#292b33']])sky.addColorStop(v,color)
 p.fillStyle=sky;p.fillRect(0,0,512,256)
 for(let i=0;i<512;i+=3){
  const h=10+7*Math.sin(i*.163)+5*Math.sin(i*8)
  p.fillStyle='#292e33';p.fillRect(i,131-h,3,h+3)
 }
 p.fillStyle='#fffce3';p.fillRect(227,106,12,15)
 const tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function outfits(){
 let env,halo
 const metal=new T.MeshStandardMaterial({color:0xafb9bf,metalness:.58,roughness:.24})
 const dark=new T.MeshStandardMaterial({color:0x172129})
 const stripe=new T.MeshStandardMaterial({color:0xffdc8d,roughness:.45})
 const red=new T.MeshBasicMaterial({color:0xe73920})
 const rubber=new T.MeshStandardMaterial({color:0x15171a})
 const ring=new T.TorusGeometry(1,.12,6,28)
 return (root,a,pose)=>{
  const detail=new T.Group(),extra=new T.Group(),swaps=[],spinners=[]
  root.add(detail);detail.add(extra)
  const car=a.type==='car'
  const shadow=footprint(root,car?3.25:1.02,car?6.1:.88)
  if(car){
   env??=horizon()
   root.traverse(o=>{
    if(o.material?.metalness!==.28)return
    const glass=o.material.color.getHex()===0x344957
    const finish=new T.MeshPhysicalMaterial({color:o.material.color,metalness:glass?.52:.37,roughness:glass?.11:.28,
     clearcoat:1,clearcoatRoughness:.095,envMap:env,envMapIntensity:glass?1.45:1})
    if(glass){finish.transparent=true;finish.opacity=.37;finish.depthWrite=false}
    swaps.push([o,o.material,finish])
   })
   for(const side of [-1,1]){
    for(const z of [-1.411,1.411]){
     const hub=new T.Group();hub.position.set(side*1.052,.383,z);extra.add(hub);spinners.push(hub)
     mesh(hub,ring,rubber,0,0,0,.27,.27,.27).rotation.y=Math.PI/2
     for(let i=0;i<5;i++)mesh(hub,box,metal,0,0,0,.025,.407,.026).rotation.x=i*Math.PI/5
     mesh(hub,round,dark,0,0,0,.032,.06,.06)
    }
    mesh(detail,box,dark,side*.963,.66,.25,.018,.61,.016)
    mesh(detail,box,metal,side*.965,.898,-.033,.045,.045,.224)
    mesh(detail,box,dark,side*.96,.91,.09,.026,.024,2.54)
    if(a.tall){
     for(const y of [.61,1.71,2.01])mesh(detail,box,metal,side*.69,y,2.224,.14,.061,.044)
     mesh(detail,box,dark,side*.096,1.36,2.226,.105,.044,.042)
     mesh(extra,box,rubber,side*.42,1.54,2.198,.42,.023,.026).rotation.z=side*.22
     mesh(detail,box,red,side*.71,.39,2.284,.22,.052,.02)
     mesh(detail,box,metal,side*.956,2.17,.79,.034,.036,2.6)
    }else{
     mesh(detail,box,metal,side*.53,.399,-2.196,.36,.035,.048)
     mesh(extra,box,dark,side*.49,.968,-1.338,.67,.028,.044).rotation.z=side*.09
    }
   }
   if(a.tall)mesh(detail,box,red,0,2.232,2.177,.54,.063,.022)
   else{
    if(!halo){
     const c=document.createElement('canvas');c.width=c.height=96
     const p=c.getContext('2d'),glow=p.createRadialGradient(48,48,0,48,48,48)
     glow.addColorStop(0,'#fffbe7');glow.addColorStop(.18,'#ffeac173');glow.addColorStop(1,'#ffca7300')
     p.fillStyle=glow;p.fillRect(0,0,96,96)
     halo=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
    }
    for(const s of [-1,1]){
     const lamp=new T.Sprite(halo);lamp.position.set(.665*s,.777,-2.32);lamp.scale.set(1.38,.72,1);extra.add(lamp)
    }
   }
  }else{
   const body=pose.head.parent
   body.add(detail)
   const bag=new T.MeshStandardMaterial({color:a.id==='coat'?0x325358:0x563e30})
   mesh(detail,round,bag,0,.213,.18,.209,.285,.115)
   mesh(detail,round,dark,0,.148,.261,.17,.149,.062)
   mesh(detail,box,stripe,0,.158,.321,.199,.022,.012)
   for(const s of [-1,1]){
    mesh(detail,round,bag,s*.155,.27,-.101,.032,.231,.042).rotation.z=-s*.17
    mesh(extra,round,dark,s*.19,.012,-.101,.017,.086,.022).rotation.z=-s*.47
   }
   mesh(detail,round,bag,0,.466,-.018,.186,.085,.171)
   mesh(extra,box,bag,.108,.342,-.174,.086,.242,.034).rotation.z=.22
  }
  return (actor,g)=>{
   shadow.visible=!!g.treatment
   shadow.position.y=Math.abs(actor.d)>5.35?.012:-.015
   detail.visible=g.treatment>0;extra.visible=g.treatment===2
   for(const [o,base,paint] of swaps)o.material=detail.visible?paint:base
   for(const hub of spinners)hub.rotation.x=-g.elapsed*(actor.v||0)/.368
  }
 }
}


// A passing rider on the opposite sidewalk, outside the manual driving envelope.
export function riderAt(t){return site(588+(76-t)*4,-6.35)}
export function sidewalk(scene){
 const cycle=new T.Group(),trim=new T.Group(),dog=new T.Group()
 scene.add(cycle,dog);cycle.add(trim)
 const rig=residentRig(cycle,0x1b8293,0xaf724d,true)
 const tyre=new T.MeshStandardMaterial({color:0x181918})
 const alloy=new T.MeshStandardMaterial({color:0xbcc5c7,metalness:.42})
 const frame=new T.MeshStandardMaterial({color:0xda6026})
 footprint(cycle,.48,1.95).position.y=.003
 const wheels=[],axle=new T.TorusGeometry(.328,.026,8,32)
 for(const z of [-.56,.56]){
  const hub=new T.Group();hub.position.set(0,.35,z);cycle.add(hub);wheels.push(hub)
  mesh(hub,axle,tyre,0,0,0,1,1,1).rotation.y=Math.PI/2
  for(let i=0;i<8;i++)mesh(hub,box,alloy,0,0,0,.008,.643,.008).rotation.x=i*Math.PI/8
 }
 function tube(y,z,Y,Z,material=frame){
  mesh(cycle,box,material,0,(y+Y)/2,(z+Z)/2,.043,Math.hypot(Y-y,Z-z),.043).rotation.x=Math.atan2(Z-z,Y-y)
 }
 tube(.35,.56,.32,0);tube(.35,.56,.8,.11);tube(.32,0,.86,.12)
 tube(.32,0,.79,-.43);tube(.79,-.43,.78,.1);tube(.35,-.56,1.02,-.46,alloy)
 mesh(cycle,box,tyre,0,.87,.12,.17,.075,.28)
 mesh(cycle,box,tyre,0,1.02,-.46,.57,.037,.039)
 mesh(trim,round,new T.MeshBasicMaterial({color:0xfff5cc}),0,.89,-.46,.058,.058,.058)
 mesh(trim,round,tyre,0,1.28,.16,.182,.246,.12)
 for(const s of [-1,1])mesh(trim,box,alloy,.097*s,.54,.27,.016,.024,.59).rotation.x=.4
 const move=creature(dog,'dog')
 const collar=new T.MeshStandardMaterial({color:0xb72d16})
 const strap=mesh(dog,box,collar,0,0,0,.024,.024,1)
 const pet=dog.getObjectByName('body')
 mesh(pet,round,collar,0,.47,-.18,.179,.159,.041)
 mesh(pet,round,alloy,0,.391,-.22,.038,.047,.012)
 const shadow=footprint(dog,.67,1.36)
 return g=>{
  const t=g.elapsed,p=riderAt(t)
  cycle.visible=Math.abs(g.x-p.x)<135
  if(cycle.visible){
   cycle.position.set(p.x,.055,p.z);cycle.rotation.y=-p.h-Math.PI
   rig.pose({phase:t*9},t)
   const body=rig.head.parent
   body.position.y=.95
   // Shoulder to grip, with a bent elbow and 31/28 cm arm segments.
   for(const arm of rig.arms){
    arm.rotation.x=.53
    arm.children[0].rotation.x=1.29
   }
   wheels.forEach(h=>h.rotation.x=-t*4/.354)
   trim.visible=g.treatment>0
  }
  const a=g.actors.find(a=>a.type==='dog'),walker=g.actors.find(a=>a.id==='walker')
  dog.visible=!!(g.treatment&&a&&walker)
  if(!dog.visible)return false
  move({...a,moving:true,lift:.044},t)
  const start=new T.Vector3(a.x+.18,.54,a.z),end=new T.Vector3(walker.x,.75,walker.z-.24)
  strap.position.lerpVectors(start,end,.5);strap.scale.z=start.distanceTo(end);strap.lookAt(end)
  shadow.position.set(a.x,.058,a.z);shadow.rotation.y=-a.h
  return true
 }
}

let shade
function footprint(root,w,l){
 if(!shade){
  const c=document.createElement('canvas');c.width=c.height=128
  const p=c.getContext('2d'),gradient=p.createRadialGradient(64,64,2,64,64,64)
  gradient.addColorStop(0,'#110e0ce0');gradient.addColorStop(.58,'#18130ebb');gradient.addColorStop(1,'#16171500')
  p.fillStyle=gradient;p.fillRect(0,0,128,128)
  shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
 }
 const shadow=mesh(root,new T.PlaneGeometry(w,l).rotateX(-Math.PI/2),shade,0,0,0,1,1,1)
 shadow.userData.ground=true
 return shadow
}
