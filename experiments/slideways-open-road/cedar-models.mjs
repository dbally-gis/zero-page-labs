import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
const ball=new T.SphereGeometry(1,16,12),cube=new T.BoxGeometry(),rim=new T.CylinderGeometry(1,1,1,20)
const materials=new Map()
function shape(parent,geo,color,x,y,z,w,h,d,style='matte'){
 const id=color+style
 if(!materials.has(id))materials.set(id,style==='lamp'?new T.MeshBasicMaterial({color}):
  new T.MeshStandardMaterial({color,roughness:style==='paint'?.26:.74,metalness:style==='paint'?.28:0}))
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
 shape(body,ball,coat,0,.18,0,.247,.378,.165)
 shape(body,new T.CylinderGeometry(.202,.255,.46,14),coat,0,.144,0,1,1,.73)
 shape(body,cube,0x452823,0,.15,-.17,.014,.47,.014)
 shape(body,ball,0x2d3236,0,.448,0,.194,.086,.172)
 shape(head,ball,skin,0,0,-.02,.122,.166,.132)
 shape(head,ball,skin,0,-.02,-.15,.026,.034,.029)
 shape(head,ball,0x382727,0,.063,.02,.138,.132,.14)
 shape(head,ball,id==='rider'?0xf59b24:0x263643,0,.117,0,.15,.102,.159)
 shape(head,ball,0x263643,0,.076,-.1,.155,.022,.154)
 const legs=[],arms=[]
 for(const s of [-1,1]){
  shape(head,ball,0x30252a,s*.047,.008,-.141,.011,.009,.008)
  const leg=joint(body,s*.112,-.035,0),shin=joint(leg,0,-.414,0)
  shape(leg,ball,0x26333b,0,-.202,0,.106,.278,.104)
  shape(shin,ball,0x1f2a37,0,-.17,0,.079,.238,.086)
  shape(shin,ball,0x231e20,0,-.384,-.046,.084,.078,.157)
  shape(shin,ball,0xb7ae98,0,-.424,-.046,.085,.033,.158)
  const arm=joint(body,s*.242,.375,0),elbow=joint(arm,0,-.31,0)
  shape(arm,ball,coat,0,-.126,0,.084,.224,.09)
  shape(elbow,ball,coat,0,-.1,0,.074,.196,.069)
  shape(elbow,ball,skin,0,-.282,0,.053,.088,.05)
  elbow.rotation.x=id==='jogger'?1.4:.31
  legs.push([leg,shin]);arms.push(arm)
 }
 const pose=(a,t)=>{
  const fall=a.fall
  if(fall)t=0
  const riding=id==='rider'&&!fall
  body.rotation.x=riding?-.21:0
  const q=(a.phase||0)*.62,walking=id!=='coat'||t>57.1&&t<64.1
  body.position.y=.95+(walking?.033*Math.sin(q*2):0)
  head.rotation.y=id==='coat'&&t<59?-1.08+.28*Math.sin(t*3):.15*Math.sin(t*2)
  for(let j=0;j<2;j++){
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
function shell(parent,color,sections){
 const positions=[],indices=[]
 for(const [z,w,b,h] of sections){
  const i=positions.length/3
  for(const [x,y] of [[-1,0],[1,0],[1,.53],[.95,.87],[.76,1],[-.76,1],[-.95,.87],[-1,.53]])positions.push(w*x,b+(h-b)*y,z)
  if(i)for(let j=0;j<8;j++){
   const a=i+j,b=i+(j+1)%8
   indices.push(a-8,b-8,a,a,b-8,b)
  }
 }
 for(let j=1,n=positions.length/3-8;j<7;j++)indices.push(0,j+1,j,n,n+j,n+j+1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals()
 shape(parent,geo,color,0,0,0,1,1,1,'paint')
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
 c.fillText('CEDAR PARCEL',116,78,375)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(1.58,.37),new T.MeshLambertMaterial({map}))
 panel.position.set(0,.924,2.218);root.add(panel)
 const side=panel.clone();side.position.set(-.964,1.52,.81);side.rotation.y=-Math.PI/2;side.scale.setScalar(1.47);root.add(side)
}
function vehicle(root,a,traffic=false){
 const kit=root.userData
 kit.lampWidth=.247;kit.brakes=[];kit.front=[];kit.lights=[];kit.head=[];kit.blinkers=[]
 const paint=a.paint,van=a.tall,black=0x151c21
 shell(root,paint,[[-2.24,.78,.32,.77],[-2.04,.945,.25,.93],[-1,.96,.27,1.02],[1.66,.956,.27,1.04],[2.18,.879,.34,.95]])
 shell(root,0x344957,[[-1.32,.855,.84,1.01],[-.56,.775,.94,1.51],[.78,.77,.94,1.55],[1.61,.86,.89,1.04]])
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
 }else shape(root,ball,paint,0,1.505,.106,.8,.074,.88,'paint')
 shape(root,cube,black,0,.584,-2.233,1.08,.28,.055)
 for(let j=0;j<4;j++)shape(root,cube,0x738281,0,.475+j*.069,-2.267,1.03,.012,.015)
 shape(root,cube,0xf8e7c2,0,.584,2.2,.45,.18,.029)
 for(const s of [-1,1]){
  shape(root,cube,paint,s*.78,1.21,.06,.07,.61,.12)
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
  shape(root,cube,black,s*.967,.324,0,.044,.086,2.14)
  for(const z of [-1.411,1.411]){
   const hub=joint(root,.91*s,.383,z)
   if(z<0)kit.front.push(hub)
   for(const [x,r,w,color] of [[.9,.368,.22,0x141518],[1.018,.232,.022,0x949997],[1.035,.145,.024,0x374048]]){
    shape(hub,rim,color,(x-.91)*s,0,0,r,w,r).rotation.z=Math.PI/2
   }
  }
 }
 if(traffic)return
 const face=shape(root,ball,0xb27150,-.37,1.29,-1.065,.122,.154,.12)
 const phone=shape(root,cube,0x80deff,-.23,1.112,-1.21,.077,.145,.023,'lamp')
 return b=>{face.visible=b.dip!=null;face.position.y=1.32-.15*(b.dip||0);phone.visible=b.dip>.15}
}
export function trafficModel(root,paint,tall){
 vehicle(root,{paint,tall},true)
}
export function castModels(scene){
 const models=new Map()
 return (g,enabled)=>{
  for(const {root} of models.values())root.visible=false
  if(!enabled)return g
  for(const a of g.actors){
   if(a.type==='dog')continue
   if(!models.has(a.id)){
    const root=joint(scene,0,0,0)
    models.set(a.id,{root,animate:a.type==='car'?vehicle(root,a):person(root,a.id)})
   }
   const {root,animate}=models.get(a.id)
   root.visible=true;root.position.set(a.x,.045+(a.fall?.lift||0)+.2*(a.fall?.spread||0),a.z);root.rotation.set(-(a.fall?.angle||0),-a.h,0,'YXZ')
   animate(a,g.elapsed)
  }
  return {...g,actors:g.actors.filter(a=>a.type==='dog')}
 }
}
