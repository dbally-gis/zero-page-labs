import {detail} from './detail-level.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {wrap} from './drive.mjs'
import {suburban} from './landscape.mjs'
import {edges,point,shift,places} from './network.mjs'
import {elevation} from './living.mjs'
import {lettering,signSheet} from './habitat-signs.mjs'
import {rng} from './habitat-route.mjs'
import {canopy,leafMaterial} from './habitat-plants.mjs'

// Original kit pieces, in metres. Build each district in a local road frame.
const cream=0xffedc3,red=0xa43a21,blue=0x284b56,wood=0x8a5937,iron=0x394448
const shapes={
 box:new T.BoxGeometry(),pipe:new T.CylinderGeometry(.5,.5,1,10),
 cone:new T.ConeGeometry(.5,1,12),rock:new T.DodecahedronGeometry(.5,0),
 branch:new T.CylinderGeometry(.24,.5,1,8),ring:new T.TorusGeometry(.42,.072,6,20)
}
// Full triangular end panels avoid stair steps in the barn profile and sails.
function panel(path,depth){
 const shape=new T.Shape()
 path.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
 shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).translate(0,0,-depth/2)
}
shapes.gambrel=panel([[-5,0],[5,0],[3.33,2.97],[0,4.07],[-3.33,2.97]],.16)
shapes.sail=panel([[0,0],[3.62,0],[0,6.47]],.05)
shapes.gable=panel([[-3.86,0],[0,1.98],[3.86,0]],.18)
const up=new T.Vector3(0,1,0)
export function resources(land){
 const standard=new T.MeshLambertMaterial()
 const leaves=leafMaterial(land)
 const boards=new T.MeshStandardMaterial({map:land.materials.trunk.map,roughness:.86})
 const floor=new T.MeshLambertMaterial({map:land.verge.map,side:T.DoubleSide,vertexColors:true})
 return {standard,leaves,boards,floor,signs:signSheet(),bark:land.materials.trunk}
}
function builder(edge,group,resources){
 const byType=new Map(),dummy=new T.Object3D(),plants=canopy(),letters=lettering()
 let p,yaw,base
 function at(u,d=0){
  p=point(edge,u,d);base=elevation(p.x,p.z);yaw=-p.h
 }
 function save(type,color){
  dummy.updateMatrix()
  if(!byType.has(type))byType.set(type,[])
  byType.get(type).push([dummy.matrix.clone(),new T.Color(color)])
 }
 function part(type,x,y,z,w,h,l,col,rz=0,ry=0,rx=0){
  const q=shift(p,x,z)
  dummy.position.set(q.x,base+y,q.z)
  dummy.rotation.set(rx,yaw+ry,rz,'YXZ')
  dummy.scale.set(w,h,l)
  save(type,col)
 }
 function beam(type,x,y,z,a,b,c,w,tint){
  const q=shift(p,x,z),r=shift(p,a,c),vec=new T.Vector3(r.x-q.x,b-y,r.z-q.z)
  dummy.position.set((q.x+r.x)*.5,base+(y+b)*.5,(q.z+r.z)*.5)
  dummy.scale.set(w,vec.length(),w)
  dummy.quaternion.setFromUnitVectors(up,vec.normalize())
  save(type,tint)
 }
 function spray(id,x,y,z,w,h,tint,angle,count=2,wind=.04){
  const q=shift(p,x,z)
  for(let j=0;j<count;j++)plants.card(id,q,base+y,w,h,angle+j*Math.PI/count,tint,wind)
 }
 function sign(id,x,y,z,w,h){
  letters.add(id,shift(p,x,z),base+y,w,h,-yaw)
 }
 function finish(){
  letters.finish(group,resources.signs)
  for(const [kind,list] of byType){
   const geo=shapes[kind]||shapes.box
   const material=kind==='branch'?resources.bark:kind==='board'?resources.boards:resources.standard
   const mesh=new T.InstancedMesh(geo,material,list.length)
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   mesh.castShadow=kind!=='rock';mesh.receiveShadow=true;group.add(mesh)
  }
  const sheet=plants.mesh(resources.leaves)
  if(sheet)group.add(sheet)
 }
 return {at,part,sign,box:(...args)=>part('box',...args),beam,spray,finish}
}

function tree(kit,h,species,rand,level,fall){
 const {part,beam,spray}=kit
 const conifer=species<2,willow=species===4
 const w=h*(conifer?.53:willow?.96:.83)
 const tone=conifer?0x8faba1:fall?[0xff8838,0xffb143,0xe67029][Math.floor(rand()*3)]:0xa9be80
 const lean=(rand()-.5)*h*.115,angle=rand()*6.28
 if(level===2){
  spray(12+species%4,0,-.12,0,w,h,tone,angle,2,.065)
  return
 }
 const trunk=species===3?0xffefd7:0xf3e7d1
 beam('branch',0,-.2,0,lean,h*.82,0,h*.052,trunk)
 for(let j=0;j<(level?4:7);j++){
  const a=j*2.4+angle,r=(conifer?.09:.225)*h
  const x=Math.cos(a)*r,z=Math.sin(a)*r
  if(!level)beam('branch',0,.42,0,x*.48,-.12,z*.48,h*.021,trunk)
  beam('branch',lean*.45,h*(conifer?.25+j*.057:.32),0,x+lean,h*(conifer?.31+j*.061:.57+j*.024),z,h*.018,trunk)
  // Fork the nearest boughs in depth, with wind-flexing leaf clusters.
  if(!level&&detail){
   const y=h*(.57+j*.024)
   for(const s of [-1,1]){
    const f=a+s*.75,reach=h*(conifer?.098:.105)
    const dx=Math.cos(f)*reach,dz=Math.sin(f)*reach
    const top=y+h*(conifer?-.046:.056)
    beam('branch',x+lean,y,z,x+lean+dx,top,z+dz,.028,trunk)
    spray(conifer?1:3,x+lean+dx,top-h*.073,z+dz,h*.22,h*.19,tone,f,detail,.11)
   }
  }
  if(!conifer){
   spray(2+(species%2),x+lean,h*(.28+j*.036),z,w*.75,h*.59,tone,a,2,.085)
   if(willow)spray(11,x*1.35,1.24,z*1.35,w*.53,h*.58,0xacc479,a,2,.13)
  }
 }
 if(conifer)spray(species,lean*.55,h*.14,0,w*1.19,h*.92,tone,angle,3,.09)
 else spray(2,lean,h*.49,0,w,h*.62,tone,angle,3,.07)
}

function garden(k,edge,u,d,i,side,level,fall){
 const rand=rng(2301+u*761+side*37+i)
 const forest=['BC','CD','DG','JE'].includes(edge.id),lake=edge.id==='AB',farm=edge.id==='GI',highway=edge.id==='IJ'
 const size=(forest?.99:farm?.91:.61)*(.87+.24*Math.sin(u*.32+side))
 const n=level===0?21:level===1?9:2
 for(let j=0;j<n;j++){
  const s=u+rand()*4,offset=d+rand()**1.4*(forest?4.3:1.85)
  k.at(s,offset*side)
  const scale=size*(.46+rand()*.78),type=lake&&side>0&&offset>9?10:
   forest&&offset>6.1&&rand()<.59?8:j%6===0?(i%2?6:7):farm||fall?5:4
  k.spray(type,0,-.11,0,scale*1.23,scale*(type===10?2.3:1),fall?0xffc392:0xeff1cc,rand()*3,level?1:2,.026)
  if(!level&&j%4===0&&(forest||farm||lake||highway)){
   const r=.1+rand()**3*(forest?.86:.2)
   k.part('rock',0,-.048,0,r*1.25,r*.72,r,rand()>.5?0x8b8270:0x696351,.24,rand()*3)
  }
 }
}

function farmstead(k,side){
 const {box,part,beam}=k
 box(0,2.9,0,10,6,16,red)
 for(const s of [-1,1]){
  box(s*4.11,7.3,0,3.85,.25,16.7,iron,-s*1.07)
  box(s*1.69,9.43,0,3.91,.25,16.78,iron,-s*.32)
  part('gambrel',0,5.9,s*8,1,1,1,red)
  for(const j of [-1,1]){
   beam('box',j*5,5.85,s*8.25,j*3.33,8.9,s*8.25,.22,cream)
   beam('box',j*3.33,8.9,s*8.25,0,10,s*8.25,.22,cream)
   box(j*4.94,3,s*8.12,.2,6,.22,cream)
   beam('box',-2.15,2.48+j*2.36,s*8.31,2.15,2.48-j*2.36,s*8.31,.12,cream)
   box(j*2.22,2.48,s*8.24,.16,4.95,.19,cream)
  }
  box(0,2.52,s*8.17,4.3,4.96,.16,0x742f24)
  box(0,5.04,s*8.21,4.6,.2,.2,cream)
  box(0,7.44,s*8.19,1.72,1.61,.15,cream);box(0,7.44,s*8.32,1.46,1.36,.14,iron)
  for(let j=0;j<24;j++)box(5*s,2.88,j*.66-7.58,.1,5.81,.061,0x73281a)
 }
 box(0,10.6,1,1.74,1.7,1.74,cream);part('cone',0,12,1,3,1.46,3,iron)
 part('pipe',side*6,6.6,11,5.9,13.6,5.9,0xaca993)
 part('cone',side*6,14.5,11,6.1,2.6,6.1,red)
 for(let i=0;i<12;i++)part('pipe',side*6,i*1.1+.8,11,6,.082,6,iron)
}
function windmill(k){
 const {beam,part,box}=k
 for(const s of [-1,1])for(const j of [-1,1]){
  beam('pipe',s*1.58,0,j*1.58,s*.25,10,j*.25,.12,iron)
  for(let i=0;i<5;i++){
   const d=1.58-i*.266
   beam('pipe',d*s,i*2,d*j,(d-.266)*s,i*2+2,-(d-.266)*j,.053,iron)
  }
 }
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  box(Math.cos(a)*1.65,10+Math.sin(a)*1.65,-.61,1.74,.42,.09,0xd6c8a3,a,0,.42)
 }
 part('pipe',0,10,-.69,.55,1.51,.55,red,0,0,1.57)
}
function porch(k,side,style){
 const {box,part,beam}=k
 const ink=[blue,0x782d23,0x364936,0x794733][style]
 if(style!==1){
  const center=side*(style===2?7:5)
  part('gable',center,3.75,-8.84,1,style===3?1.38:1,1,ink)
  for(const d of [-1,1]){
   box(center+d*2,style===3?5.21:4.87,-7.28,4.91,.21,3.84,iron,-d*(style===3?.59:.47))
   box(center+d*.68,4.42,-8.98,1.09,1.13,.11,cream)
   box(center+d*.68,4.42,-9.06,.92,.96,.08,blue)
   box(center+d*.68,4.42,-9.13,.09,.96,.09,cream)
  }
 }
 box(0,.23,0,3.16,.52,6.9,0xb2a387)
 box(0,3.14,0,3.84,.21,7.6,ink,-side*-.13)
 for(let j=-3;j<=3;j+=2){
  box(-side*1.38,1.73,j,.19,2.66,.19,cream)
  box(-side*1.38,.76,j,.36,.78,.36,ink)
 }
 for(const s of [-1,1]){
  for(let j=0;j<=8;j++)box(-side*1.38,.88,s*(1+.25*j),.066,.8,.061,cream)
  box(-side*1.38,1.31,s*2,.13,.11,2.15,cream)
  part('pipe',-side*1.11,.68,s*2.2,.56,.44,.56,red)
  k.spray(6,-side*1.1,.77,s*2.2,.89,.8,0xffc5a6,.9)
 }
 for(let j=0;j<3;j++)box(-side*(1.71+.32*j),.36-.14*j,0,.36,.18,1.77,cream)
 for(const s of [-1,1]){
  beam('box',side*7,5.64,s*8.74,side*1,3.51,s*8.74,.18,cream)
  box(side*7,4.2,s*8.73,1.26,.92,.11,ink)
  for(let i=0;i<5;i++)box(side*7,3.92+i*.14,s*8.81,1.05,.046,.12,cream)
 }
}
function store(k,s,i){
 const {box,part,beam}=k,accent=[0xa44026,0x135954,0xc57f24,0x294862][i%4]
 for(const j of [-1,1]){
  box(s*1.92,3.92,j*6,.29,7.74,.31,cream)
  for(let n=0;n<6;n++)box(s*1.75,n*1.1+.46,j*6,.32,.38,.62,cream)
  box(s*.24,4.43,j*3,2.9,.19,5.67,iron)
  for(let m=-8;m<=8;m++)box(-s*1.11,5,j*3+m*.31,.047,1.12,.048,iron)
  box(-s*1.11,5.58,j*3,.09,.09,5.43,iron)
  for(const x of [2.5,4.91]){
   box(s*1.2,1.02,j*x,.51,.36,2.05,wood)
   k.spray(7,s*1.16,1.18,j*x,1.91,.67,0xffcab4,.6)
  }
 }
 for(let j=0;j<36;j++)box(s*.41,3.05,-5.97+j*.34,2.34,.15,.34,j%2?cream:accent,s*.18)
 // Painted hanging trade signs and a lamp arm facing approaching traffic.
 box(-s*.32,3.04,-5.36,2,.12,.13,iron)
 box(-s*.47,2.38,-5.36,1.52,1.15,.22,cream)
 box(-s*.47,2.38,-5.36,1.4,1.04,.24,accent)
 k.sign(i,-s*.47,2.38,-5.505,1.45,1.09)
 if(i%2){
  part('pipe',0,1.54,2,.068,3,.068,iron)
  part('cone',0,2.63,2,3.43,1,3.43,accent)
  part('pipe',0,.94,2,1.34,.11,1.34,wood)
  for(const z of [.89,3.11]){
   box(0,.54,z,.71,.12,.7,accent)
   for(const j of [-1,1])box(.28*j,.31,z,.07,.51,.07,iron)
  }
 }
}

function poles(k,edge,u,side){
 const {at,part,beam,box}=k
 const d=side*(edge.id==='IJ'?13:8.74)
 at(u,d)
 part('branch',0,4.81,0,.38,10,.38,0xffffff)
 box(0,9.07,0,3,.14,.2,wood)
 box(0,8.66,0,.14,1.62,.16,wood)
 part('pipe',side*.41,7.46,0,.6,1.21,.6,0x798784)
 for(const x of [-1.28,0,1.28]){
  part('pipe',x,9.23,0,.13,.28,.13,0x9eaba4)
  const here=point(edge,u,d),end=point(edge,u+40,d),dx=end.x-here.x,dz=end.z-here.z
  const cross=dx*Math.cos(here.h)+dz*Math.sin(here.h)
  const along=dx*Math.sin(here.h)-dz*Math.cos(here.h)
  const dy=elevation(end.x,end.z)-elevation(here.x,here.z)
  const h=f=>9.39+dy*f-4.3*f*(1-f)
  for(let j=0;j<8;j++){
   const f=j/8,o=f+.125
   beam('pipe',x+f*cross,h(f),along*f,x+o*cross,h(o),along*o,.032,0x242224)
  }
 }
}

function industry(k,side){
 const {box,part}=k
 box(0,4.9,0,21,10,30,0x8e9692)
 for(let j=-10;j<=10;j++)box(j,5,-15.04,.16,10,.15,0x5d706e)
 for(const z of [-10,-3,4,11]){
  box(-side*10.63,2.9,z,.23,6,4.6,iron)
  for(let j=0;j<8;j++)box(-side*10.79,.41+j*.65,z,.14,.59,4.22,0xcbc5af)
  box(-side*11.64,6.4,z,3.4,.23,5.24,red)
 }
 for(const d of [-4,3]){
  part('pipe',d,10,6,2,21,2,0xbc714f)
  for(let i=0;i<3;i++)part('pipe',d,19-i*2,6,2.1,.92,2.1,cream)
 }
}
function amenities(k,market){
 const {part,box,beam}=k
 if(market){
  for(const side of [-1,1]){
   box(side*.83,.82,0,.1,.11,5,0xbb4526)
   for(let j=-2;j<=2;j+=2)box(side*.83,.46,j,.1,.92,.1,iron)
  }
  for(let n=0;n<5;n++){
   const z=n*.53-1.6
   for(const side of [-1,1]){
    for(let j=0;j<6;j++)box(side*.34,.52+.072*j,z,.038,.021,.88,0xaaaeb4)
    for(let j=0;j<5;j++)box(side*.34,.72,z-.4+.2*j,.032,.4,.026,0xaaaeb4)
    beam('pipe',side*.34,.22,z,side*.34,1,z-.5,.036,iron)
    part('ring',side*.34,.2,z,.25,.25,.25,iron,0,1.57)
   }
   box(0,1,z-.52,.78,.062,.071,red)
  }
 }else{
  for(let j=0;j<5;j++){
   const z=j*1.54
   for(const s of [-1,1])beam('pipe',s*.93,0,z,0,2.96,z,.14,blue)
   if(j===4)break
   for(const s of [-1,1])box(0,1.86,z+.77+s*.24,.036,2.1,.041,iron)
   box(0,.81,z+.77,.43,.12,.57,red)
  }
  box(0,2.98,3.08,.25,.23,6.6,0xee9b21)
 }
}

const homes=['WP','PM','ML','HL','MS','LF','SF','FE']
const addresses=Object.values(places)
export function reserved(edge,u,side){
 if(edge.id==='DG'&&Math.abs(u-560)<62)return true
 if(edge.id==='CD'&&Math.abs(u-382)<21)return true
 if(edge.road.base!==null){
  const s=wrap(edge.road.base+u)
  if(Math.abs(s-2190)<32||side>0&&[680,3400,4100].some(v=>Math.abs(s-v)<36))return true
 }
 if(side<0)return false
 return addresses.some(p=>p.road===edge.id&&Math.abs(p.s-u)<({lake:75,plaza:185,diner:123,farm:108}[p.id]??42))
}
export function tile(road,i,level,fall,res){
 const edge=edges[road.edge],start=i*40,group=new T.Group(),k=builder(edge,group,res)
 const forest=['BC','CD','JE','DG'].includes(road.edge),town=road.edge==='WA',farm=['GI','NH'].includes(road.edge),lake=road.edge==='AB',fast=road.edge==='IJ'
 const street=!forest&&!town&&!farm&&!lake&&!fast
 const hazard=road.site
 if(!town&&!street&&level<2)verge(group,edge,i,res,level,fall)
 for(const side of [-1,1]){
  for(let j=0;j<10;j++){
   const u=start+j*4
   if(u<14||u>edge.len-13)continue
   const near=side===1&&Math.abs(u-hazard)<9
   const entry=road.county?(reserved(edge,u,side)||homes.includes(edge.id)&&u%40>=32):side>0&&(road.edge==='MS'&&Math.abs(u-206)<38||road.edge==='LF'&&Math.abs(u-183)<38)
   const rand=rng(u*317+1327+side)
   const loop=edge.road.base!==null
   const urban=loop&&suburban(wrap(edge.road.base+u))
   const setback=loop?(urban?8.6:5.7):7.6
   if(!town&&!entry&&!near)garden(k,edge,u,fast?9:street?setback:lake&&side===1?8.4:4.88,j,side,level,fall)
   if(j%2===0&&!town&&!entry&&!near){
    const d=forest?6.95+rand()*4:street?(loop?10.4:8.65):lake?9.1:farm?21:16
    const species=forest?(rand()<.65?0:3):lake?4:street?2:1
    if(forest||street&&!urban&&j===4||lake&&j===6||farm&&j===8&&i%2||fast&&j===6){
     k.at(u,d*side)
     tree(k,forest?12+rand()*12:6.7+rand()*4,species,rand,level,fall)
    }
    if(!street&&(!lake||side<0)&&!(road.county&&road.edge==='DG'&&side>0)){
     k.at(u,side*(37+rand()*25))
     k.spray(12+Math.floor(rand()*4),0,-.3,0,12+rand()*11,14+rand()*14,0xb4c4b0,edge.road.heading+.6,2)
    }
   }
  }
 }
 k.finish()
 return group
}

export function district(road,i,level,res){
 const edge=edges[road.edge],u=i*40,group=new T.Group(),k=builder(edge,group,res)
 if(u>=20&&u<edge.len-(road.county?31:14)){
  const {at,box,part,beam}=k
  if((homes.includes(edge.id)||['GI','IJ','NH'].includes(edge.id))&&(!road.county||u+40<edge.len-31))poles(k,edge,u,-1)
  for(const s of [-1,1]){
   if(homes.includes(edge.id)&&u<edge.len-28&&(!road.county||!reserved(edge,u,s))){
    if(s>0&&(edge.id==='MS'&&Math.abs(u-206)<39||edge.id==='LF'&&Math.abs(u-183)<39))continue
    at(u,s*15.9);porch(k,s,road.county?Math.floor(rng(875*i+421*s+edge.id.charCodeAt(1)*719)()*4):(i+(s+1))%4)
    if(road.county&&(i+(s+1)/2)%3===0)continue
    at(u+8,s*9)
    for(let j=0;j<17;j++){
     box(0,.61,j*.34,.11,1.23,.29,cream)
     part('cone',0,1.32,j*.34,.32,.22,.32,cream)
    }
    for(const h of [.38,.91])box(0,h,2.72,.14,.13,5.8,wood)
   }
   if(edge.id==='WA')for(const offset of [0,20]){
    const n=u+offset
    if(n>edge.len-20||road.county&&reserved(edge,n,s)||s>0&&(Math.abs(n-145)<36||Math.abs(n-365)<36))continue
    at(n,s*7.98);store(k,s,(n/20+s+6)%6)
   }
  }
  if(road.county&&['IJ','DG'].includes(edge.id)){
   // Match the existing rail as the interstate tapers into a junction.
   for(let j=0;j<10;j++){
    const n=u+4*j
    if(n>edge.len-20)break
    const w=edge.id==='DG'?4.8:4.8+3.65*Math.max(0,Math.min(1,(Math.min(n,edge.len-n)-45)/110))
    for(const side of [-1,1]){
     if(reserved(edge,n,side))continue
     at(n,side*(w+.63))
     box(0,.36,0,.14,.91,.16,iron)
     box(-side*.102,.74,0,.025,.106,.22,j%2?cream:0xe39b32)
    }
   }
  }
  if(road.county&&edge.id==='NH'&&i%4===2&&!reserved(edge,u,1)){
   at(u,23);farmstead(k,1)
  }
  if(road.county&&['DG','JE'].includes(edge.id)&&!reserved(edge,u,1)){
   const rand=rng(i*883)
   for(let j=0;j<9;j++){
    const size=1+rand()*3
    at(u+j*2.6,-(10+rand()*4))
    part('rock',0,.14,0,size*1.8,size*(edge.id==='DG'?1.4:.63),size,rand()<.5?0x766e5a:0x958e7e,rand(),rand())
   }
  }
  if(['BC','CD'].includes(edge.id)&&i%2===0&&(!road.county||!reserved(edge,u+6,1))){
   at(u+11,-7.4)
   // Stacked logs with contrasting cut faces and individual rings.
   for(let row=0;row<4;row++)for(let j=0;j<5-row;j++){
    const x=-(j+row*.5)*.55,y=.21+row*.464
    part('branch',x,y,0,.61,5.7,.61,0xffffff,0,0,1.57)
    for(const end of [-1,1]){
     part('pipe',x,y,2.86*end,.398,.028,.398,0xd69b53,0,0,1.57)
     part('ring',x,y,2.878*end,.31,.31,.28,0x886338)
    }
   }
   at(u+6,7.87)
   part('board',0,1.52,0,2.56,1.65,.17,0xffffff);box(0,1.52,-.13,2.24,1.41,.12,0x244839)
   for(const s of [-1,1])part('branch',s*1.15,1.25,0,.2,2.7,.2,0xffffff)
   k.sign(i%4===0?7:6,0,1.52,-.21,2.31,1.43)
   box(0,2.53,0,3.02,.16,1.08,0x47453c,0,0,.18)
  }
  if(edge.id==='GI'&&(!road.county||!reserved(edge,u+10,1))){
   if(i%3===1){at(u+18,19);farmstead(k,1)}
   if(i%3===0){at(u+10,11);windmill(k)}
   if(i%2===0){at(u,-21);farmstead(k,-1)}
   if(i%4===0){
    at(u+12,-10)
    for(const x of [-1,1])box(x,1.28,0,.12,2.7,.12,wood)
    k.sign(10,0,2,-.11,2.64,1.38)
   }
   at(u+7,12)
   for(let j=0;j<4;j++)part('pipe',j*2,.84,2,1.87,2.4,1.87,0xcda257,0,0,1.57)
  }
  if(edge.id==='IJ'&&(!road.county||u>=160&&u<edge.len-190&&!reserved(edge,u+18,1))){
   if(i%2===0){at(u+17,33);industry(k,1)}
   if(i%4===3){
    at(u+18)
    for(const side of [-1,1]){
     part('pipe',9.71*side,4.09,0,.44,8.3,.44,iron)
     box(0,7.48+side*.5,0,19.9,.19,.23,iron)
    }
    for(let j=-9;j<=9;j++)beam('pipe',j,7+Number(j%2===0),0,j+1,7+Number(j%2!==0),0,.094,iron)
    for(let j=0;j<2;j++){
     const x=2.1+4.24*j
     box(x,7.05,-.23,4.16,2.36,.22,iron)
     k.sign(9-j,x,7.05,-.38,4.04,2.24)
    }
   }
   for(let j=0;j<10;j++){
    at(u+4*j)
    box(0,.76,0,.31,.11,4.06,cream)
    box(0,.51,0,.36,.14,.16,0xe5ad34)
    if(!road.county)for(const s of [-1,1]){
     box(9.14*s,.41,0,.16,.89,.14,iron)
     box(8.96*s,.77,0,.08,.09,4.03,0xced5cc)
    }
   }
  }
  if(edge.id==='AB'&&i%2===0&&(!road.county||!reserved(edge,u+12,1)&&Math.abs((u+12)%90-45)<35)){
   at(u+12,13)
   for(let j=0;j<33;j++)box(j*.32, .29,0,.31,.14,2.42,wood)
   for(const s of [-1,1])for(const x of [1,5,9])part('branch',x,.52,s,.31,1.42,.31,0xffffff)
   part('pipe',9,4,1,.13,8,.13,cream)
   beam('box',9,7.8,1,13,1,1,.055,cream)
   part('sail',9.12,.91,1,1,1,1,cream);box(11,.89,1,4,.24,.16,red)
   box(11,.3,1,6,.61,1.57,blue)
  }
  if(edge.id==='MS'&&i===4){at(190,-9.9);amenities(k,false)}
  if(edge.id==='LF'&&i===3){at(142,9.4);amenities(k,true)}
 }
 k.finish()
 return group
}

// Tapered blades and an irregular shoulder on the high-detail strip.
// Sample the road curve itself so the gravel never cuts across a bend.
function verge(group,edge,i,res,level,fall){
 const vertices=[],uv=[],idx=[],colors=[]
 const add=(p,y,u,v,tint)=>{
  vertices.push(p.x,y,p.z);uv.push(u,v);colors.push(...tint)
 }
 for(const side of [-1,1]){
  const rand=rng(i*3728+side*43)
  let previous=null
  const width=edge.id==='IJ'?8.45:4.8
  for(let j=0;j<=80;j++){
   const u=i*40+j*.5
   if(u<16||u>edge.len-16||reserved(edge,u,side)){previous=null;continue}
   const n=vertices.length/3
   const extent=.35+.14*Math.sin(u*2.31)+.26*Math.sin(u*.58)**2
   for(const [off,y,shade] of [[-.024,-.006,1.17],[extent,-.018,.88],[extent+1.03,-.108,.44]]){
    const p=point(edge,u,(width+off)*side)
    add(p,elevation(p.x,p.z)+y,off*.42,u*.42,[shade,shade,shade])
   }
   if(previous!==null)for(let z=0;z<2;z++)idx.push(previous+z,previous+z+1,n+z,n+z,previous+z+1,n+z+1)
   previous=n
   if(level!==0)continue
   for(let m=0;m<17;m++){
    const s=u+rand()*.5,d=side*(width+extent+rand()*1.35)
    const root=point(edge,s,d),ground=elevation(root.x,root.z)-.07
    const h=.105+rand()*.32,lean=rand()*.17-.064
    const a=vertices.length/3
    for(const w of [-.014,.014])add(shift(root,w,w*.74),ground,.31,.44,[.49,.74,.23])
    add(shift(root,lean,.037),ground+h,.32,.45,fall?[3.4,2.11,.7]:[1.9,3.1,.76])
    idx.push(a,a+1,a+2)
   }
  }
 }
 if(!idx.length)return
 const geo=new T.BufferGeometry()
 for(const [key,data,n] of [['position',vertices,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n))
 geo.setIndex(idx);geo.computeVertexNormals()
 const m=new T.Mesh(geo,res.floor);m.receiveShadow=true;m.userData.sheet=m.userData.ground=true
 group.add(m)
}
