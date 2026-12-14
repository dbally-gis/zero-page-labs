import {detail} from './detail-level.mjs'
import {lettering} from './driving-side.mjs'
import {rearDetail} from './close-detail.mjs'
import {finish,panelGeometry,chassis,detailing,alloy,roadContact,beams} from './coachwork.mjs'
import {dress,sleeves,occupants} from './citizens.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
const ball=new T.SphereGeometry(1,16,12),cube=new T.BoxGeometry(),rim=new T.CylinderGeometry(1,1,1,20)
const materials=new Map()
function shape(parent,geo,color,x,y,z,w,h,d,style='matte'){
 const id=color+style
 if(!materials.has(id))materials.set(id,style==='lamp'?new T.MeshBasicMaterial({color}):
  style==='paint'?finish(color,color===0x344957):new T.MeshStandardMaterial({color,roughness:.74}))
 const m=new T.Mesh(geo,materials.get(id))
 m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=style!=='lamp';parent.add(m)
 return m
}
function joint(parent,x,y,z){
 const p=new T.Group();parent.add(p);p.position.set(x,y,z);return p
}
function person(root,id,clothes,tone){
 const coat=clothes??{coat:0xce6314,jogger:0x008580,walker:0xad3c29,evening:0x4368a3}[id]
 const skin=tone??(id==='walker'?0x975538:0xd9966a)
 const body=joint(root,0,.93,0),head=joint(body,0,.61,0)
 const style=(coat^(skin>>4))&3
 dress(body,head,coat,skin,style,id==='rider')
 const legs=[],arms=[]
 for(const s of [-1,1]){
  const leg=joint(body,s*.097,-.035,0),shin=joint(leg,0,-.414,0)
  const arm=joint(body,s*.216,.342,0),elbow=joint(arm,0,-.31,0)
  sleeves(arm,elbow,leg,shin,coat,skin,s,style)
  elbow.rotation.x=id==='jogger'?1.4:.31
  legs.push([leg,shin]);arms.push(arm)
 }
 const pose=(a,t)=>{
  const fall=a.fall
  if(fall)t=0
  const riding=id==='rider'&&!fall
  body.rotation.x=riding?-.21:0
  const q=(a.phase||0)*.62,walking=id!=='coat'||t>57.1&&t<64.1
  body.position.y=riding?.95:.906+(walking&&!fall?.023*Math.abs(Math.sin(q)):0)
  body.rotation.y=walking&&!fall&&!riding?.087*Math.sin(q):0
  body.rotation.z=walking&&!fall&&!riding?.026*Math.cos(q):0
  head.rotation.y=id==='coat'&&t<59?-1.08+.28*Math.sin(t*3):.15*Math.sin(t*2)
  // Counter-rotate shoulders and hips on foot plant. Preserve contact poses.
  const stride=walking&&!fall&&!riding?detail*.5:0
  body.rotation.y+=stride*.043*Math.sin(q)
  head.rotation.y-=body.rotation.y*.76
  if(stride){
   body.position.y+=stride*.014*Math.cos(q*2)
   body.rotation.x-=stride*(id==='jogger'?.112:.044)
  }
  for(let j=0;j<2;j++){
   legs[j][0].rotation.y=-body.rotation.y
   arms[j].rotation.z=(j?1:-1)*stride*(.09+.04*Math.cos(q))
   const swing=walking?Math.sin(q+j*Math.PI):0
   legs[j][0].rotation.x=.48*swing+.085
   legs[j][1].rotation.x=walking?-.12-.61*Math.max(0,Math.cos(q+j*Math.PI)):-.08
   arms[j].rotation.x=-swing*.44
   if(riding){
    legs[j][0].rotation.x=1.07+.52*swing
    legs[j][1].rotation.x=-1.28-.49*swing
   }
   if(fall){
    legs[j][0].rotation.x=.085+.35*fall.fold
    legs[j][1].rotation.x=-.12-.54*fall.fold
    arms[j].rotation.x=.23*fall.fold
   }
   legs[j][0].rotation.z=(j?1:-1)*(fall?.spread||0)*.21
   arms[j].rotation.z=(j?1:-1)*(fall?.spread||0)*.91
  }
 }
 pose.head=head;pose.arms=arms
 return pose
}
export function residentRig(group,shirt,skin,bike=false){
 const pose=person(group,bike?'rider':'local',shirt,skin)
 return {head:pose.head,arms:pose.arms,pose}
}
// Cross sections around the vehicle's longitudinal axis, in metres.
function shell(parent,color,sections,arches=false){
 return shape(parent,panelGeometry(sections,arches),color,0,0,0,1,1,1,'paint')
}
function parcelMark(root){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=120
 const c=canvas.getContext('2d')
 c.fillStyle='#15433f';c.fillRect(0,0,512,120)
 c.fillStyle='#ffac4c'
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(22+i*21,90);c.lineTo(44+i*21,30);c.lineTo(59+i*21,30);c.lineTo(37+i*21,90);c.fill()
 }
 c.font='bold 47px sans-serif';c.fillStyle='#fff7d8'
 lettering(c,'CEDAR PARCEL',116,78,375)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(1.58,.37),new T.MeshLambertMaterial({map}))
 panel.position.set(0,.924,2.218);root.add(panel)
 const side=panel.clone();side.position.set(-.964,1.52,.81);side.rotation.y=-Math.PI/2;side.scale.setScalar(1.47);root.add(side)
}
function vehicle(root,a,traffic=false){
 const kit=root.userData
 kit.lampWidth=.247;kit.brakes=[];kit.front=[];kit.lights=[];kit.head=[];kit.blinkers=[]
 const paint=a.paint,van=a.tall,black=0x151c21
 const wagon=!van&&!!a.wagon
 kit.wheels=[]
 shell(root,paint,chassis(),true).name='Sculpted body'
 const end=wagon?1.26:.64
 const windows=shell(root,0x344957,[[-1.332,.819,.899,.969],[-1.204,.842,.896,1.061],[-.574,.843,.899,1.473],
  [-.45,.851,.898,1.518],[.13,.852,.907,1.548],[end,.847,.915,1.525],[end+.103,.846,.921,1.477],
  [1.621,.829,.928,1.046],[1.703,.791,.94,1.009]])
 if(!van){
  windows.name='Cabin glass'
  windows.material.transparent=true;windows.material.opacity=.37;windows.material.depthWrite=false
  windows.castShadow=false
  kit.occupants=occupants(root)
 }
 detailing(root,paint,van,wagon)
 rearDetail(root,van,wagon)
 if(traffic){
  const high=shape(root,cube,0x752010,0,van?2.27:1.055,van?2.17:1.62,.46,.045,.051,'lamp')
  high.material=high.material.clone();kit.brakes.push(high)
 }
 if(van){
  shell(root,paint,[[-.74,.88,.88,2.21],[-.58,.952,.82,2.38],[2.15,.953,.44,2.35]])
  shape(root,cube,black,0,1.54,2.16,1.72,.76,.044)
  shape(root,cube,paint,0,1.32,2.19,.052,1.95,.03)
  shape(root,cube,black,0,.38,2.22,1.82,.15,.11)
  if(typeof document!=='undefined')parcelMark(root)
  for(const s of [-1,1]){
   shape(root,cube,black,s*.963,1.43,.04,.023,1.72,.018)
   shape(root,cube,black,s*.963,1.12,.31,.035,.054,.209)
   shape(root,cube,0xffa654,s*.732,2.25,2.16,.153,.043,.03,'lamp')
  }
 }else shell(root,paint,[[-.604,.624,1.452,1.469],[-.453,.701,1.47,1.553],[.13,.729,1.496,1.59],
   [end,.713,1.484,1.566],[end+.137,.66,1.444,1.471]])
 shape(root,cube,black,0,.584,-2.233,1.08,.28,.055)
 for(let j=0;j<4;j++)shape(root,cube,0x738281,0,.475+j*.069,-2.267,1.03,.012,.015)
 shape(root,cube,0xf8e7c2,0,.584,2.2,.45,.18,.029)
 for(const s of [-1,1]){
  if(van)shape(root,cube,paint,s*.78,1.21,.06,.07,.61,.12)
  shape(root,ball,paint,s*.981,1.079,-.73,.158,.079,.119,'paint')
  kit.head.push(shape(root,ball,0xfffbdc,s*.665,.768,-2.176,.247,.082,.097,'lamp'))
  const lamp=shape(root,cube,0xeb2316,s*.754,van?1.17:.8,van?2.2:2.17,van?.15:.252,van?.78:.123,.061,'lamp')
  if(traffic){
   lamp.material=lamp.material.clone();lamp.material.color.set(0x76211a)
   kit.brakes.push(lamp)
   const pair=joint(root,0,0,0)
   shape(pair,cube,0xffb126,s*.81,van?1.67:.95,2.22,.17,.096,.067,'lamp')
   shape(pair,cube,0xffb126,s*.83,.71,-2.16,.138,.088,.08,'lamp')
   pair.visible=false;kit.blinkers.push(pair)
  }
  shape(root,cube,black,s*.945,.279,0,.044,.074,1.938)
  for(const z of [-1.411,1.411]){
   const hub=joint(root,.91*s,.383,z)
   if(z<0)kit.front.push(hub)
   kit.wheels.push(hub);alloy(hub,s)
   for(const [x,r,w,color] of [[.9,.368,.22,0x141518],[1.018,.232,.022,0x949997],[1.035,.204,.024,0x374048]]){
    shape(hub,rim,color,(x-.91)*s,0,0,r,w,r).rotation.z=Math.PI/2
   }
  }
 }
 if(traffic){
  roadContact(root,3.16,6.06,-.009)
  kit.halos=beams(root)
  return
 }
 return kit.occupants??(()=>{})
}
export function trafficModel(root,paint,tall,wagon=false){
 vehicle(root,{paint,tall,wagon},true)
}
export function castModels(scene,outfit){
 const models=new Map()
 return (g,enabled)=>{
  for(const {root} of models.values())root.visible=false
  if(!enabled)return g
  for(const a of g.actors){
   if(a.type==='dog')continue
   if(!models.has(a.id)){
    const root=joint(scene,0,0,0)
    root.name="cedar-"+a.id
    const animate=a.type==='car'?vehicle(root,a):person(root,a.id)
    models.set(a.id,{root,animate,dress:outfit?.(root,a,animate)})
   }
   const {root,animate,dress}=models.get(a.id)
   root.visible=true;root.position.set(a.x,.045+(a.fall?.lift||0)+.2*(a.fall?.spread||0),a.z);root.rotation.set(-(a.fall?.angle||0),-a.h,0,'YXZ')
   animate(a,g.elapsed);dress?.(a,g)
  }
  return {...g,actors:g.actors.filter(a=>a.type==='dog')}
 }
}
