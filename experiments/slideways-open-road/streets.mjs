import {elevation} from './living.mjs'
import {creature} from './wild.mjs'
import {edges,roads,nodes,point,places,dist,lightAt,shift} from './network.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'

// Town buildings use the same local coordinates and instanced materials as the perimeter.
export function streets({box,prop,pole,sign,tree,house,begin,finish,setOrigin,roadMat,land,signals,cinematic}){
 function building(id){
  const p=places[id]
  const wall={books:0xad5843,school:0xc49a62,farm:0xaa3927,market:0x437667,fuel:0x426272}
  const ink={books:'#873f31',school:'#284960',farm:'#943322',market:'#155245',lake:'#126781',fuel:'#294962'}
  pole(6,3,-12);sign(6,3,-12.14,5.4,1.2,p.label,ink[id])
  box(10,.042,0,10,.065,20,0xcabd9e)
  if(id==='lake'){
   prop('pole',45,.09,0,69,.08,98,0x498d98)
   for(let i=0;i<19;i++)box(11+i*.78,.33,0,.74,.21,3.3,0x9b7044)
   for(let i=0;i<5;i++)for(const side of [-1,1])pole(12+3*i,1.14,side*1.44,.18)
   for(let i=0;i<16;i++)tree(77,6*i-44,13+Math.sin(i)*4,true)
   sign(11,2.2,0,6.2,1.18,'WILLOW LAKE',ink[id],-Math.PI/2)
   return
  }
  const h=id==='school'?8:5
  box(21,h/2,0,14,h,33,wall[id])
  box(21,h+.24,0,15,.48,34,0xeee4ce)
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    const z=side*(4+j*3.4)
    prop('lit',13.93,2.26,z,.21,2.23,2.94,0x223b49)
    if(h>6)prop('lit',13.93,6.05,z,.21,2.23,2.94,0x385261)
    if(id==='market')box(12.7,3.55,z,3,.34,3.35,j%2?0xe36736:0xf3efca,0,.15)
   }
   pole(11,3.8,side*2.5,.25)
  }
  box(13.93,1.52,0,.24,3,3.56,0x203541)
  box(12.2,3.6,0,4.5,.3,6.1,0xffedc9)
  sign(13.77,h-.5,0,12,1.18,p.name.toUpperCase(),ink[id],-Math.PI/2)
  if(id==='school'){
   box(8,1.52,-21,2.6,2.65,9.6,0xe6a327)
   for(let j=0;j<7;j++)box(6.67,2.1,-24.9+j*1.23,.09,1,1.1,0x1a343d)
   for(const z of [-24,-18])prop('pole',6.73,.5,z,1,.25,1,0x1c2122,0,Math.PI/2)
   sign(8,2,-25.9,2.52,.5,'SCHOOL BUS','#a36516')
  }
  if(id==='farm'){
   prop('pole',24,6.5,23,7,13,7,0xb7b6a2);prop('pine',24,14.54,23,7,3.2,7,0x743824)
   for(const side of [-1,1])box(21+side*3.7,h+2,0,8.75,.4,35,0x643f33,0,-side*.47)
  }
  if(id==='fuel'){
   box(9,4.5,0,9,.55,22,0xd55334)
   box(7,1,0,1.1,2,2.6,0x19534c)
   for(const z of [-.81,0,.81])for(const y of [.48,1.18])box(6.42,y,z,.1,.61,.73,0x8caf98)
   sign(6.38,1.79,0,2.5,.43,'RX LOCKER','#145747',-Math.PI/2)
   for(const z of [-8,-4,4,8]){
    pole(10,4.5,z);box(9.5,1,z,1.2,2,1.5,0xeec974);box(8.84,1.42,z,.14,.5,1.24,0x162735)
   }
  }
 }
 const ground=new T.Mesh(new T.PlaneGeometry(1410,1260),land.lawn.clone())
 ground.rotation.x=-Math.PI/2;ground.position.set(740,-.083,0);ground.receiveShadow=true
 const uv=ground.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*187,uv.getY(i)*165)
 begin({x:740,z:0},1500).add(ground);finish()
 for(const r of roads.filter(r=>r.base===null&&!r.zone)){
  const e=edges[r.a+r.b]
  const sites=Object.values(places).filter(p=>p.road===e.id)
  for(let start=0;start<r.len;start+=100){
   const end=Math.min(start+100,r.len),size=end-start,mid=point(e,start+size/2)
   const group=begin(mid,80)
   const plane=new T.PlaneGeometry(9.6,size+.02)
   const uvs=plane.attributes.uv
   for(let i=0;i<uvs.count;i++)uvs.setY(i,uvs.getY(i)*size/9)
   const mesh=new T.Mesh(plane,r.dirt?land.lawn:roadMat)
   mesh.rotation.set(-Math.PI/2,-mid.h,0,'YXZ');mesh.position.set(mid.x,.025,mid.z);mesh.receiveShadow=true
   group.add(mesh)
   setOrigin(mid)
   if(r.dirt)box(0,.021,0,9.65,.047,size+.05,0xac8965)
   for(let s=start;s<end;s+=5){
    if(s<9||s>r.len-9)continue
    setOrigin(point(e,s))
    for(const side of [-1,1]){
     if(!r.dirt){
      box(side*4.38,.04,0,.13,.016,5.04,0xe8e5d9)
      box(side*6.42,.011,0,2,.08,5.04,0xbfb299)
      if(cinematic){
       box(side*5.33,.061,0,.166,.134,5,0x918a78)
       box(side*6.42,.056,0,1.95,.008,.024,0x554f42)
      }
     }
     if(s%10===0&&!r.dirt&&side===1)box(0,.045,0,.14,.02,4,0xffc04b)
     if(s%20!==0||s<28||s>r.len-28)continue
     const occupied=sites.some(p=>side===1&&Math.abs(s-p.s)<(p.id==='lake'?70:39))
     if(!occupied&&!(r.dirt&&Math.abs(s-395)<100)){
      if(s%40===0&&!r.dirt&&r.b!=='N')house(side)
      else tree(side*12,2,8+Math.sin(s)*2,side<0)
      for(let j=0;j<4;j++)tree(side*(32+j*9),j*4,12+Math.sin(j+s)*4,j!==1)
     }
     if(s%60===0&&!r.dirt){
      pole(side*5.3,6,0);prop('lit',side*5.15,6,0,.75,.3,.54,0xf1c066)
     }
    }
   }
   for(const p of sites)if(p.s>=start&&p.s<end){
    setOrigin(point(e,p.s));building(p.id)
    if(['school','books','market'].includes(p.id)){
     setOrigin(point(e,p.s-46))
     for(let i=-5;i<=5;i++)box(i*.83,.061,0,.46,.022,3,0xfff5d6)
     pole(5.2,2.7,-8);sign(5.2,2.6,-8.14,2.26,.73,'CROSSING','#9d6517')
    }
   }
   finish()
  }
 }
 for(const [id,n] of Object.entries(nodes)){
  if('ABCDGIJ'.includes(id))continue
  const group=begin(n,48);setOrigin({...n,h:0})
  box(0,.024,0,12,.078,12,0x575658)
  for(const e of Object.values(edges).filter(e=>e.to===id)){
   setOrigin(point(e,e.len))
   box(2.35,.069,-10,4.5,.02,.38,0xf8f1de)
   const signal=lightAt(e,0)!=='open'
   pole(5.48,signal?6.9:3,-7,.18)
   if(signal){
    box(3.76,6.9,-7,3.62,.18,.16,0x46494a)
    box(2.2,5.92,-7,.88,2.23,.56,0x252727)
    for(let j=0;j<3;j++){
     const m=new T.Mesh(new T.SphereGeometry(.281,12,8),new T.MeshBasicMaterial())
     const p=point(e,e.len-7.32,2.2);m.position.set(p.x,6.61-j*.69,p.z)
     group.add(m);signals.push([m,e,j])
    }
   }
   sign(5.55,3,-7.16,4.1,.72,e.road.name,signal?'#1c6155':'#72572f')
  }
  finish()
 }
}
export function residents(scene,block,extras=false,makeRig=null){
 const skin=[0x895334,0xf4bb83,0xb87853,0x663d2d],colors=[0xcd5639,0x226973,0xffbe36,0x704371,0x528658]
 const people=Array.from({length:44},(_,i)=>{
  const bike=i>=10&&i<14||!extras&&i===34,a=new T.Group(),legs=[],arms=[]
  const shirt=colors[i%colors.length],tone=skin[i%4]
  const rig=makeRig?.(a,shirt,tone,bike)
  const frame=new T.Group()
  if(bike)scene.add(frame)
  let head
  if(rig){head=rig.head;arms.push(...rig.arms)}
  else{
  const torso=block(a,0,1.07,0,.44,.63,.27,shirt)
  torso.rotation.x=bike?-.24:0
  head=new T.Mesh(new T.SphereGeometry(.186,12,9),new T.MeshLambertMaterial({color:tone}))
  head.position.set(0,1.57,bike?-.1:0);a.add(head)
  block(head,0,.15,0,.35,.15,.35,bike?0xe59e18:0x392a20)
  if(bike){
   block(head,0,.105,-.23,.39,.04,.25,0xffbc24)
   block(head,0,.02,-.16,.33,.068,.08,0x1e2f35)
  }
  for(const side of [-1,1]){
   const leg=new T.Group();leg.position.set(.115*side,.82,0);a.add(leg)
   block(leg,0,-.38,0,.159,.77,.18,0x273d50);block(leg,0,-.77,-.04,.17,.12,.3,0x252425);legs.push(leg)
   const arm=new T.Group();arm.position.set(.267*side,1.36,0);a.add(arm)
   block(arm,0,-.17,0,.13,.36,.15,shirt);block(arm,0,-.46,0,.116,.29,.126,tone);arms.push(arm)
  }
  }
  if(bike){
   for(const side of [-1,1]){
    const wheel=new T.Mesh(new T.TorusGeometry(.341,.039,6,20),new T.MeshLambertMaterial({color:0x191c1e}))
    if(makeRig){
     const spokes=[]
     for(let k=0;k<12;k++){
      const angle=k*Math.PI/12
      for(const r of [-.322,.322])spokes.push(0,r*Math.sin(angle),r*Math.cos(angle))
     }
     const wire=new T.BufferGeometry()
     wire.setAttribute('position',new T.Float32BufferAttribute(spokes,3))
     const rays=new T.LineSegments(wire,new T.LineBasicMaterial({color:0xa6a8ab}))
     rays.position.set(0,.35,side*.58);rays.name='Spokes';frame.add(rays)
     block(frame,0,.39,side*.293,.039,.043,.615,0x31475b).rotation.x=side*.12
    }
    wheel.rotation.y=Math.PI/2;wheel.position.set(0,.35,side*.58);frame.add(wheel)
    block(frame,0,.59,side*.37,.09,.72,.082,0xe66525).rotation.x=-side*.68
   }
   block(frame,0,.77,0,.08,.08,1,0xe66525)
   block(frame,0,.82,-.54,.045,.56,.045,0x243238)
   block(frame,0,1.06,-.54,.56,.045,.045,0x243238)
   block(frame,0,.88,.1,.16,.06,.27,0x243238)
  }
  let pet,leash,companion
  if(!extras&&(i===0||i>=18&&i<22)){
   companion=new T.Group();a.add(companion);pet=creature(companion,'dog',i)
   // Collar to the walker's hand, both in the walker's local coordinates.
   const start=new T.Vector3(.27,.76,-.19),end=new T.Vector3(.61,.43,-1.11)
   leash=block(a,0,0,0,.025,.025,start.distanceTo(end),0xc63624)
   leash.position.lerpVectors(start,end,.5);leash.lookAt(end)
  }
  const prop=extras?block(a,.25,1.25,-.38,.15,.25,.05,0x15283c):null
  const phones=extras?[-1,1].map(s=>block(a,s*.183,1.59,0,.062,.194,.15,0x1d2d38)):[]
  const bag=extras?block(a,-.31,.59,-.16,.35,.44,.32,0xc49a5e):null
  const band=extras?block(a,0,1.11,0,.46,.095,.29,0xffef81,true):null
  if(band)band.visible=false
  scene.add(a);return {a,frame,legs,arms,pet,leash,companion,head,prop,bag,phones,band,rig}
 })
 return g=>{
  for(const model of people)model.frame.visible=model.a.visible=false
  g.folks.forEach((f,i)=>{
  const {a,frame,legs,arms,pet,leash,companion,head,prop,bag,phones,band,rig}=people[f.model??(g.life?.practice==='crosswalk'?1:i)],bike=f.activity==='bike'
  a.visible=!f.away&&dist(g.walk||g,f)<(pet?85:185)
  frame.visible=a.visible&&bike
  if(!a.visible)return
  const fall=f.fall
  for(const m of phones)m.visible=!!f.jog
  if(band)band.visible=!!f.reflective
  if(prop){prop.visible=!!f.phone;bag.visible=!!f.bag}
  if(rig)rig.pose(f,g.elapsed)
  head.rotation.y=f.glance?-f.glance*1.18:f.activity==='bike'?.85*Math.max(0,Math.sin(g.elapsed*.82)-.25):0
  head.position.z=f.phone?-.16:bike?-.1:0
  a.scale.setScalar(f.activity==='child'?.71:1)
  a.position.set(f.x,elevation(f.x,f.z)+.06+.023*Math.abs(Math.sin(f.phase)),f.z);a.rotation.y=-f.h
  a.rotation.set(0,-f.h,0,'YXZ')
  if(fall){
   a.position.y=elevation(f.x,f.z)+.06+fall.lift+.195*a.scale.y*fall.spread
   a.rotation.x=-fall.angle
   head.rotation.y=.42*fall.spread
  }
  if(bike){
   for(const child of frame.children)if(child.name==='Spokes')child.rotation.x=fall?0:-(f.phase||0)
   frame.position.set(f.x,elevation(f.x,f.z)+.055,f.z)
   frame.rotation.set(0,-f.h,0,'YXZ')
   if(fall){
    frame.translateX(-fall.separation)
    frame.rotation.z=Math.sign(fall.separation)*fall.frame
    frame.position.y+=.046*fall.spread
   }
  }
  if(pet)companion.visible=leash.visible=!f.loose&&!fall
  if(pet)pet({x:.61,z:-.82,h:f.alert?-.75:0,graze:!f.alert&&Math.sin(f.phase*.15)>.6,phase:f.phase*1.65,moving:!f.alert,scale:.81+.07*(i%3)},g.elapsed)
  arms.forEach((arm,k)=>{
   const stride=Math.sin((f.phase||0)+k*Math.PI)
   if(!rig)legs[k].rotation.x=bike?.6+.3*stride:.44*stride
   arm.rotation.z=(k?1:-1)*(fall?.spread||0)*.92
   if(!rig)legs[k].rotation.z=(k?1:-1)*(fall?.spread||0)*.23
   if(fall){
    if(!rig)legs[k].rotation.x=.35*fall.fold
    arm.rotation.x=.32*fall.fold
    return
   }
   arm.rotation.x=f.phone&&k===1?1.38:f.jog?.6-.65*stride:f.wave&&k===1?2.45+.28*Math.sin(f.phase):bike?.88:pet&&k===1?.33:-.36*stride
  })
 })
}}
