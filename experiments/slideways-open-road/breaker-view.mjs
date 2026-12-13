import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {playerCar} from './exterior.mjs'

export function breakers(renderer){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.1,430)
 scene.background=new T.Color(0xffc283);scene.fog=new T.FogExp2(0xffbd83,.008)
 const sun=new T.DirectionalLight(0xffe1ad,3)
 sun.position.set(-38,62,-33);scene.add(sun,new T.HemisphereLight(0xfff4ec,0x977164,1.77))
 const cube=new T.BoxGeometry(),materials=new Map()
 function box(root,x,y,z,w,h,l,c,geo=cube){
  if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}))
  const m=new T.Mesh(geo,materials.get(c));root.add(m);m.scale.set(w,h,l);m.position.set(x,y,z);return m
 }
 const colors=[0x95372b,0x3c5557,0xe09533,0x263744,0xbb6037]
 box(scene,0,-.21,0,390,.4,390,0x685a50)
 const disk=new T.CircleGeometry(1,32)
 const shade=(x,z,r)=>{const m=box(scene,x,.025,z,r,r,1,0x3a3433,disk);m.rotation.x=-Math.PI/2;return m}
 const shadow=shade(0,0,2.45);shadow.scale.x=1.29
 const barrel=new T.CylinderGeometry(.75,.75,1,16)
 for(let i=0;i<38;i++){
  const a=i*.55
  const m=box(scene,Math.sin(a)*142,-2,Math.cos(a)*142,42,24+i%9*8,42,0x965f47,new T.ConeGeometry(1,1,6))
  m.rotation.z=Math.sin(a)*.28
 }
 for(let side=0;side<4;side++){
  const wall=new T.Group();wall.rotation.y=side*Math.PI/2;scene.add(wall)
  for(let i=0;i<32;i++){
   const x=-62+i*4
   box(wall,x,.76,-65,4,1.52,1.3,i%2?0x191e24:0xffb629)
   if(i%2===0){
    const h=3.4*(1+(i*7+side)%3)
    box(wall,x+2,h/2,-73,7.9,h,6,colors[(i+side)%5])
    for(let j=0;j<6;j++)box(wall,x-1.2+j*1.28,h/2,-69.91,.24,h,.19,0x483b35)
   }
  }
  for(const x of [-42,35]){
   box(wall,x,12,-81,2,24,2,0xb35220)
   box(wall,x+4,23,-81,31,1,1,0x753520)
   box(wall,x+12,17,-81,.13,12,.13,0x352d28)
   box(wall,x+12,11,-81,1.5,1,1,0xff9216)
   box(wall,x+1,21,-81,4,3,3,0x27353c)
  }
  for(let i=0;i<12;i++)box(wall,-53+i*9,.005,-54,6,.01,.29,0xf8c378)
 }
 for(let i=0;i<58;i++){
  const ring=box(scene,Math.cos(i*12)*49,.012,Math.sin(i*31)*50,3+i%11,3+i%11,1,0x544840,new T.RingGeometry(.976,1,44,1,0,2+i%5))
  ring.rotation.set(-Math.PI/2,0,i)
 }
 const car=playerCar(scene)
 const objects=[],chips=Array.from({length:112},(_,i)=>box(scene,0,0,0,.12+i%3*.07,.11,.43,i%3===0?0xffce55:colors[i%5]))
 function target(o,i){
  const root=new T.Group();scene.add(root)
  const base=shade(o.x,o.z,o.r*1.16)
  if(o.kind==='wreck'){
   const wreck=playerCar(root)
   wreck({arcade:true,x:0,z:0,h:0,s:0,v:0,steer:0,life:{paint:o.axis?1:i%2?0:2,damage:.44},vehicle:'sedan'},true,0,false)
   box(root,0,1.63,0,.25,.12,1.55,0xffedaa).rotation.y=.9
   box(root,0,1.63,0,.25,.12,1.55,0xffedaa).rotation.y=-.9
  }else if(o.kind==='barrel'){
   box(root,0,.85,0,1,1.7,1,0xe65317,barrel)
   for(const y of [.36,1.26])box(root,0,y,0,1.02,.24,1.02,0xffedbd,barrel)
  }else{
   box(root,0,.83,0,1.66,1.66,1.66,0xae6527)
   for(const s of [-1,1]){
    box(root,0,.85,s*.84,.22,2.09,.085,0xf0b966).rotation.z=.78
    box(root,s*.84,.85,0,.085,2.09,.22,0xf0b966).rotation.x=.78
    for(const t of [-1,1])box(root,s*.79,.83,t*.79,.15,1.7,.15,0xffc373)
   }
  }
  return {root,base}
 }
 const jets=[-1,1].map(()=>box(scene,0,0,0,.19,.19,1,0xffb548,new T.ConeGeometry(1,1,8)))
 for(const jet of jets){jet.material=new T.MeshBasicMaterial({color:0xffc965});jet.rotation.order='YXZ'}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 return g=>{
  const t=g.elapsed,dx=Math.sin(g.h),dz=-Math.cos(g.h)
  car(g,true,-g.steer*g.v*.004,true)
  jets.forEach((jet,i)=>{
   jet.visible=!!g.boosting
   if(!jet.visible)return
   const side=i?.64:-.64,length=1.1+.28*Math.sin(t*38+i)
   jet.scale.set(.185,length,.185);jet.rotation.set(Math.PI/2,-g.h,0)
   jet.position.set(g.x-dx*(2.18+length/2)-dz*side,.32,g.z-dz*(2.18+length/2)+dx*side)
  })
  shadow.position.set(g.x,.03,g.z);shadow.rotation.order='YXZ';shadow.rotation.y=-g.h
  g.targets.forEach((o,i)=>{
   const {root,base}=objects[i]??=target(o,i)
   const a=o.hit?t-o.hit:0
   base.position.set(o.x,.025,o.z);base.visible=!o.hit;root.visible=a<1.18
   root.position.set(o.x+(o.vx||0)*a,Math.max(0,8.8*a-7.4*a*a),o.z+(o.vz||0)*a)
   root.rotation.set(a*5,o.h+a*4,a*3)
   root.scale.setScalar(Math.min(1,Math.max(0,(1.18-a)*4)))
  })
  let n=0
  for(const e of g.events){
   const a=t-e.time
   if(a>1)continue
   for(let j=0;j<16&&n<chips.length;j++){
    const m=chips[n++],d=a*(3+j%7*1.5)
    m.visible=true;m.position.set(e.x+Math.sin(j*8)*d,Math.max(.1,.66+(5+j%8)*a-13*a*a),e.z+Math.cos(j*8)*d)
    m.rotation.set(a*j,5*a,j);m.scale.y=.16*(1-a)
   }
  }
  while(n<chips.length)chips[n++].visible=false
  const shake=reduce.matches?0:Math.max(0,.24-(t-(g.events.at(-1)?.time??-1)))
  cam.aspect=innerWidth/innerHeight;cam.fov=g.preview?42:58+(g.boosting&&!reduce.matches?8:0);cam.updateProjectionMatrix()
  const side=g.preview?4+Math.sin(t*.43):g.steer*1.3,back=g.preview?7:9
  cam.position.set(g.x-dx*back-dz*side,(g.preview?2.4:4.4)+shake*Math.sin(t*93),g.z-dz*back+dx*side)
  // Keep the chase camera inside the walls, including when reversing.
  cam.position.x=T.MathUtils.clamp(cam.position.x,-63.8,63.8)
  cam.position.z=T.MathUtils.clamp(cam.position.z,-63.8,63.8)
  cam.lookAt(g.x+dx*(g.preview?1:8),g.preview?1.22:.3,g.z+dz*(g.preview?1:8))
  if(g.preview)cam.rotateY(.21)
  renderer.render(scene,cam)
 }
}
