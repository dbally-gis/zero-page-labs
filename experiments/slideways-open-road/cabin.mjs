import {driverAxis} from './driver-seat.mjs'
import {cabins,handPose} from './ride.mjs'
import {drivingGlove} from './close-detail.mjs'
import {lettering} from './driving-side.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {RoundedBoxGeometry} from './trim.mjs'
import {clamp} from './drive.mjs'
import {motion} from './climate.mjs'

// View-space dimensions in dashboard design units. The illuminated instruments
// are painted separately so their markings never alias with the steering rim.
export function cabin(renderer,display){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-670,670,735,0,.1,1400)
 cam.position.z=750
 const hands=[]
 const root=new T.Group(),wheel=new T.Group()
 scene.add(root);root.add(wheel)
 const ambient=new T.HemisphereLight(0xf1f8ff,0x979591,1.6),key=new T.DirectionalLight(0xffdfa7,2.1)
 scene.add(ambient,key)
 const tex=new T.CanvasTexture(display);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 const panel=new T.Mesh(new T.PlaneGeometry(1340,220),new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.01}))
 panel.position.set(0,110,25);root.add(panel)
 const material=(color,roughness=.66,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const leather=material(0x202426),trim=material(0x989994,.33,.38),rubber=material(0x0e1115),thread=material(0xc2a983)
 const noise=new Uint8Array(256*256)
 for(let i=0;i<noise.length;i++)noise[i]=Math.random()*255
 const grain=new T.DataTexture(noise,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(9,2);grain.needsUpdate=true
 leather.bumpMap=grain;leather.bumpScale=.34
 function add(parent,geometry,mat,x,y,z){
  const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 const block=(parent,x,y,z,w,h,d,m,r=5)=>add(parent,RoundedBoxGeometry(w,h,d,r),m,x,y,z)
 block(root,0,61,-67,4500,235,138,leather,31)
 block(root,0,118,7,4450,12,10,trim,3)
 block(root,0,73,-15,493,253,74,rubber,34)
 block(root,501,91,4,270,202,39,rubber,16)
 // Passenger side glovebox seam, recessed pull and matching outer air vent.
 block(root,907,43,3,460,97,7,rubber,12)
 block(root,907,42,6,454,92,6,leather,10)
 block(root,903,74,11,103,12,6,trim,3)
 const rings=new T.Group();root.add(rings)
 for(const x of [-117,117]){
  add(rings,new T.TorusGeometry(76,3,10,76),trim,x,101,28)
 }
 wheel.position.set(0,-41,132)
 add(wheel,new T.TorusGeometry(277,18,18,116),leather,0,0,0)
 add(wheel,new T.TorusGeometry(277,18.6,16,5,.042),material(0xffaf23),0,0,0).rotation.z=1.55
 const stitches=new T.InstancedMesh(new T.BoxGeometry(5,1.55,1.6),thread,160)
 const dummy=new T.Object3D()
 for(let i=0;i<160;i++){
  const a=i*Math.PI/80
  dummy.position.set(265*Math.cos(a),265*Math.sin(a),13.6);dummy.rotation.z=a+Math.PI/2
  dummy.updateMatrix();stitches.setMatrixAt(i,dummy.matrix)
 }
 wheel.add(stitches)
 block(wheel,0,0,10,176,159,42,leather,19)
 for(const side of [-1,1]){
  block(wheel,side*167,16,-8,211,43,16,trim,7).rotation.z=side*.14
  const hand=new T.Group();hand.position.set(side*266,78,0);hand.rotation.z=-side*.28;wheel.add(hand);hands.push({hand,side})
  drivingGlove(hand,side,grain)
 }
 const lever=new T.Group();root.add(lever)
 lever.position.set(313,46,87)
 block(lever,0,0,0,11,89,15,trim,4)
 block(lever,0,46,0,32,41,24,leather,9)
 block(lever,0,51,13,22,4,3,trim,1)
 const vent=new T.Group();root.add(vent);vent.position.set(-468,139,25)
 block(vent,0,0,0,204,54,16,trim,7)
 block(vent,0,0,7,196,47,7,rubber,5)
 for(let i=-2;i<=2;i++)block(vent,0,i*8,12,185,3,6,leather,1)
 block(vent,24,0,18,31,8,9,trim,2)
 for(const x of [-62,63]){
  add(vent,new T.TorusGeometry(18,3,6,34),trim,x,-64,6)
  add(vent,new T.CylinderGeometry(16,16,12,28),rubber,x,-64,9).rotation.x=Math.PI/2
  block(vent,x+4,-55,17,3,7,2,thread,1)
 }
 const passengerVent=vent.clone()
 passengerVent.position.set(795,142,25);root.add(passengerVent)
 const breakfast=new T.Group();root.add(breakfast)
 breakfast.position.set(-455,26,61)
 const paper=material(0xc49157)
 block(breakfast,-103,-24,-22,112,206,84,paper,3).rotation.z=.08
 block(breakfast,-110,72,-15,116,28,90,material(0xa87640),4).rotation.z=.08
 const cup=new T.Group();breakfast.add(cup)
 add(cup,new T.CylinderGeometry(46,33,139,40),material(0xffe7bc),0,0,0)
 add(cup,new T.CylinderGeometry(47,40,67,40),material(0xb74724),0,14,0)
 const liquid=add(cup,new T.CylinderGeometry(43,43,4,40),material(0x552613,.14),0,65,0)
 add(cup,new T.TorusGeometry(46,3,10,44),material(0xffefd9),0,70,0).rotation.x=Math.PI/2
 const label=document.createElement('canvas');label.width=256;label.height=128
 const ctx=label.getContext('2d'),labelMap=new T.CanvasTexture(label)
 labelMap.colorSpace=T.SRGBColorSpace
 const badge=add(cup,new T.PlaneGeometry(84,46),new T.MeshBasicMaterial({map:labelMap,transparent:true}),0,13,50)
 let last=-1
 return (g,weather,look)=>{
  const k=Math.min(innerWidth/1340,innerHeight/735)
  cam.left=-innerWidth/(2*k);cam.right=-cam.left;cam.top=innerHeight/k;cam.updateProjectionMatrix()
  const {lat,pitch,bump}=motion(g)
  const [,accent,hide,metal,rise,weight]=cabins[g.vehicle]||cabins.sedan
  root.position.set((driverAxis-.5-look*.61)*innerWidth/k,rise-bump*152-pitch*90,0)
  leather.color.set(hide);trim.color.set(metal);thread.color.set(accent)
  rings.visible=!['van','coupe'].includes(g.vehicle)
  vent.scale.x=weight
  vent.position.y=139-rise*.5
  for(const {hand,side} of hands){
   const {x,y,z,roll}=handPose(g.steer,side)
   hand.position.set(x,y,z);hand.rotation.z=roll
  }
  lever.rotation.z=g.v<0?.29:g.v===0?0:-.12-g.gear*.047
  wheel.scale.setScalar(g.vehicle==='coupe'?.91:g.vehicle==='truck'?1.045:1)
  wheel.rotation.z=g.road?-1.19*Math.tanh(g.steer*4.8):clamp(-g.steer*5.2,-.95,.95)
  key.position.set(Math.cos(weather.solar)*3,1.5,2)
  key.intensity=weather.night?.34:weather.rain?.84:2.25
  ambient.intensity=weather.night?.67:1.72
  if(g.treatment>0||g.treatment==null){
   leather.bumpScale=.58;leather.roughness=.51
   trim.metalness=.67;trim.roughness=.21
   key.color.set(weather.night?0xa1bbd0:0xffcc91);key.intensity=weather.night?.34:weather.rain?1.36:2.25
  }else if(g.treatment===0){
   leather.bumpScale=.34;leather.roughness=.66
   trim.metalness=.38;trim.roughness=.33;key.color.set(0xffdfa7)
  }
  breakfast.visible=g.leg===1
  cup.visible=g.job==='breakfast'
  const level=Math.round(g.coffee)
  if(level!==last){
   ctx.clearRect(0,0,256,128);ctx.fillStyle='#fff4d6';ctx.textAlign='center'
   ctx.font='bold 38px Arial';lettering(ctx,'SUNRISE',128,43)
   ctx.font='bold 65px Arial';lettering(ctx,level+'%',128,110)
   labelMap.needsUpdate=true;last=level
  }
  cup.rotation.z=lat*.018;cup.rotation.x=.23-pitch*2
  liquid.position.y=65-(100-level)*.92;liquid.rotation.z=lat*.057
  badge.visible=!!g.leg;tex.needsUpdate=true
  renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true
 }
}
