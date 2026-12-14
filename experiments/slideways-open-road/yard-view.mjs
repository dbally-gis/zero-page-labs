import {lettering} from './driving-side.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {locations} from './parking-trip.mjs'
export function yardView(scene,block,roadMat,depotFace){
 let last,root,roof
 return (y,overhead=false)=>{
  if(roof)roof.visible=!overhead
  if(root)root.visible=!!y
  if(!y||y===last)return
  if(root){scene.remove(root);root.traverse(m=>{if(m.material===roadMat)return;m.material?.map?.dispose();m.material?.dispose()})}
  last=y;roof=null;root=new T.Group();scene.add(root)
  const {origin:o,goal,boxes,id}=y
  root.position.set(o.x,id==='hill'?5:0,o.z)
  if(id==='hill')root.rotation.x=Math.atan(.10)
  const box=(x,z,w,l,height,color,base=0,light=false)=>block(root,x,base+height/2,z,w,height,l,color,light)
  const gold=0xffc130
  const paving=box(0,0,78,78,.25,0x535f65,-.25)
  if(roadMat){paving.material.dispose();paving.material=roadMat;paving.receiveShadow=true;paving.castShadow=false}
  for(const b of boxes){
   const x=b.x-o.x,z=b.z-o.z
   if(b.type==='post'){
    box(x,z,b.w,b.l,4.8,0xb6bfbb)
    for(let i=0;i<5;i++)box(x,z,.735,.735,.22,i%2?0x252933:gold,.4+i*.22)
   }
   if(b.type==='curb'){
    box(x,z,b.w,b.l,.15,0xd2d5c9)
    box(x,z,b.w,b.l,.015,gold,.15)
   }
  }
  if(y.station?.startsWith('surround-')){
   for(const x of [-5.25,-1.8,1.8,5.25])for(const z of [-5.8,5.8]){
    if(y.station==='surround-parking'&&z>0&&Math.abs(x)<2)continue
    box(x,z,.09,6.4,.012,0xf4f0d3,.01)
   }
   for(let i=-6;i<=6;i++)box(2*i,0,1,.11,.012,0xfff2ce,.01)
  }
  if(y.line!=null){
   box(0,y.line,4.9,.21,.018,0xfaf6dd,.012,true)
   for(const sign of [-1,1])for(let z=2;z>y.line;z-=3)box(sign*2.45,z,.1,1.7,.012,0xd9d7c3,.01)
  }
  for(const goal of y.bays||[y.goal]){
  const bay=new T.Group();root.add(bay)
  bay.position.set(goal.x-o.x,.02,goal.z-o.z);bay.rotation.y=-goal.h
  for(const sign of [-1,1]){
   block(bay,sign*goal.w/2,0,0,.13,.02,goal.l,gold,true)
   block(bay,0,0,sign*goal.l/2,goal.w,.02,.13,gold,true)
   block(bay,sign*.27,0,-.95,.13,.02,.86,gold,true).rotation.y=sign*.77
  }
  block(bay,0,0,0,.13,.02,2.5,gold,true)
  }
  const trip=id==='lot',site=y.site
  if(id==='market'||trip){
   const cream=0xfff1cc,green=[0x115649,0x254a77,0x603b6a,0x203949,0x722c27,0x185440][site]??0x115649,red=0xcf512f
   if(trip){
    for(const z of [0,16]){
     for(let i=-5;i<=4;i++)box((i+.5)*3.8,z,.09,6.5,.012,cream)
     for(let i=-4;i<=4;i++)if(i||!z)box(i*3.8,z+(z?2.9:-3.16),1.7,.2,.13,0xb6bcb5)
    }
    for(let i=-9;i<=9;i++)box(i*2,10,1,.1,.014,cream)
    for(let i=-6;i<=6;i++)box(i*.66,21,.34,3,.012,cream)
    for(let i=-5;i<=5;i++)box(26,i*6,.14,3,.02,gold)
    for(const x of [22.3,30.6])box(x,0,.13,63,.02,cream)
    box(20.8,8,.4,10,.02,cream)
    for(const x of [-7,7,16]){
     box(x,7.8,2.5,.17,.02,cream)
     for(const sign of [-1,1])box(x+.8,7.8+sign*.35,.16,1.15,.02,cream).rotation.y=-sign*.85
    }
    for(const x of [-19,19]){
     box(x,18,.18,.18,6.2,0x283d40)
     box(x,18,2,.8,.18,cream,6,true)
    }
    if(site===3){
     roof=box(0,7,42,47,.4,0x455458,5.5);roof.visible=!overhead
     for(const x of [-19,-9,9,19]){
      box(x,-3.8,.68,.68,5.5,0x8b9496)
      box(x,19.6,.68,.68,5.5,0x8b9496)
      for(const z of [0,8,17,24])box(x,z,3,.45,.1,cream,5.37,true)
     }
    }
    if(site===5)for(let j=-9;j<=9;j++)box(j*2,-4,.98,1.2,.42,0xe9f6ff)
   }else for(const z of [0,13.75]){
    for(let i=-5;i<=4;i++)box((i+.5)*3.25,z,.088,6,.012,cream)
    for(let i=-4;i<=4;i++)box(i*3.25,z+(z?2.52:-2.52),1.74,.19,.13,0xd6c9ae)
   }
   // Raised sidewalk, marked crossing, bollards and a recessed glass entrance.
   box(0,-6.45,39,6.5,.145,0xc4b7a5)
   box(0,-13,42,8,6.7,0x9e654c)
   box(0,-8.86,42,.42,2.48,green,4.2)
   box(0,-8.57,42,.18,.14,gold,4.35)
   box(0,-8.61,42,.22,.19,cream,6.57)
   for(let i=-8;i<=8;i++){
    box(i*2.4,-8.96,2.24,.15,3.55,0x304d53,.23)
    box(i*2.4,-8.85,2.22,.06,.1,0xa9c6b8,1.2)
    if(Math.abs(i)<2)box(i*2.4,-8.84,.08,.12,3.6,0xe4dbb9,.23)
    else for(let j=0;j<3;j++)box(i*2.4-.78+j*.78,-8.77,.65,.3,.32+.23*(j%2),[0xb97641,0xb34024,0xbca154][j],.42)
   }
   if(!trip||site===0||site===4||site===5){
    for(let i=-30;i<=30;i++)box(i*.66,-7.91,.66,2.2,.2,i%2?cream:red,3.64)
   }else{
    box(0,-8,41,2.2,.3,green,3.55)
    if(site===1)for(let j=-6;j<=6;j++)box(j*3,-8.56,2.6,.2,1.32,0x35526a,7)
   }
   if(site===2)for(const x of [-15,15]){
    box(x,-10,9,5,10,0x643d54)
    for(let j=0;j<3;j++)box(x,-7.45,7,.1,.42,0xeda7cc,7+j*.78,true)
   }
   if(site===4)for(const x of [-17,-10,10,17]){
    box(x,-6,2,1,.13,0xc4884e,1)
    box(x,-6,.22,.22,3.2,0x705049)
    box(x,-6,2.6,2.6,.18,red,3)
    for(const s of [-1,1])box(x,-6+s,.4,.42,.55,0x573729)
   }
   if(site===5)for(let j=-20;j<=20;j++)box(j,-6.8,.22,.22,.24,[gold,red,cream][(j+21)%3],3.38,true)
   if(site===1)for(const x of [-17,17])for(let j=0;j<4;j++)box(x+j*.5,-5,.31,.31,1.3,[red,0x5886ca,gold,green][j])
   for(const x of [-13,-8,-4,4,8,13]){
    box(x,-6.92,.19,.22,3.63,green)
    box(x,-4.2,.26,.26,1.14,gold)
    box(x,-4.2,.27,.27,.11,cream,.89)
   }
   if(!trip)for(const side of [-1,1]){
    for(let i=0;i<15;i++)box(side*16.8,-2+i*1.28,3.3,.64,.014,cream)
    for(const z of [-4,17]){
     box(side*20,z,.19,.19,8,0x283d40)
     box(side*20,z,2,.7,.19,0x283d40,8)
     box(side*20,z,1.87,.62,.05,cream,7.94,true)
    }
    for(let i=0;i<5;i++){
     box(side*2.1,18+i*.82,.1,.095,1.23,green)
     box(side*2.1,19.65,.1,3.38,.11,green,1.22)
    }
   }
   // Paint the store name and cart-return marker once per lot.
   if(typeof document!=='undefined'){
    const sign=(text,x,y,z,w,h,back)=>{
     const canvas=document.createElement('canvas')
     canvas.width=1024;canvas.height=144
     const ink=canvas.getContext('2d')
     ink.fillStyle=text==='STOP'?'#bc3525':('#'+green.toString(16).padStart(6,'0'));ink.fillRect(0,0,1024,144)
     ink.fillStyle='#fff0cb';ink.textAlign='center';ink.font='900 108px Georgia'
     lettering(ink,text,512,109,970)
     const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
     const face=box(x,z,w,.025,h,0xffffff,y,true)
     face.material.map=tex
     if(back)face.rotation.y=back===true?Math.PI:back
     return face
    }
    sign(trip?locations[site][0].toUpperCase():'CEDAR MARKET',0,site===3?4:4.63,-8.55,11.7,site===3?1.2:1.82,false)
    if(trip){
     for(const x of [-11.4,0,11.4]){
      box(x,-3.96,.09,.09,2.25,green)
      sign('PARK  ↓',x,1.63,-3.85,2.48,.55,false)
     }
     for(const z of [2,13.75]){
      box(20.9,z,.14,.14,3.3,green)
      sign('EXIT  →',20.76,2.68,z,3.38,.8,-Math.PI/2)
      sign('STOP',20.76,1.72,z,2.5,.78,-Math.PI/2)
     }
     sign('EXIT  →',-7,2.2,-4.14,3.5,.78,false)
     sign('EXIT  →',7,2.2,-4.14,3.5,.78,false)
    }else{
    box(0,21,4.3,.18,3,green)
    sign('CART RETURN',0,2.16,20.88,4.1,.67,true)
    }
   }
  }
  if(id==='garage'){
   box(0,0,38,38,.28,0x838c92,4.8)
   for(let x=-12;x<=12;x+=6)for(let z=-15;z<=15;z+=5)box(x,z,3,.35,.09,0xfff4cf,4.67,true)
  }
  for(let i=-3;i<=3;i++)for(const sign of [-1,1]){
   const x=i*10,z=sign*35
   if(trip&&sign===1&&(i===0||i>1))continue
   const height=[5.3,6.6,5.65,5.65,6.6,5.3,6][i+3]
   const front=z-sign*3.04
   box(x,z,9.95,6,height,0x839195)
   const face=box(x,front,9.94,.06,height,0xffffff)
   if(depotFace)face.material.map=depotFace(i+3,sign>0)
   face.receiveShadow=true
   box(x,z,10,6.68,.24,0x30414a,height)
   if((i+3)%3!==1){
    box(x-1.3,front-sign*.47,6.7,1.05,.12,0x374a50,height*.78)
    for(const dx of [-4.55,2.15]){
     box(x+dx,front-sign*.75,.18,.18,1.05,gold)
     box(x+dx,front-sign*.75,.19,.19,.15,0x36332e,.7)
    }
   }else{
    box(x+2,z,2.3,1.94,.75,0x697779,height+.08)
    box(x+2,z,2.39,2,.11,0xa6b4ac,height+.83)
   }
  }
 }
}
