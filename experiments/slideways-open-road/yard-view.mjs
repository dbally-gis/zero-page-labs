import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
export function yardView(scene,block){
 let last,root
 return y=>{
  if(root)root.visible=!!y
  if(!y||y===last)return
  if(root){scene.remove(root);root.traverse(m=>{m.material?.map?.dispose();m.material?.dispose()})}
  last=y;root=new T.Group();scene.add(root)
  const {origin:o,goal,boxes,id}=y
  root.position.set(o.x,id==='hill'?5:0,o.z)
  if(id==='hill')root.rotation.x=Math.atan(.10)
  const box=(x,z,w,l,height,color,base=0,light=false)=>block(root,x,base+height/2,z,w,height,l,color,light)
  const gold=0xffc130
  box(0,0,78,78,.25,0x535f65,-.25)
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
  const bay=new T.Group();root.add(bay)
  bay.position.set(goal.x-o.x,.02,goal.z-o.z);bay.rotation.y=-goal.h
  for(const sign of [-1,1]){
   block(bay,sign*goal.w/2,0,0,.13,.02,goal.l,gold,true)
   block(bay,0,0,sign*goal.l/2,goal.w,.02,.13,gold,true)
   block(bay,sign*.27,0,-.95,.13,.02,.86,gold,true).rotation.y=sign*.77
  }
  block(bay,0,0,0,.13,.02,2.5,gold,true)
  if(id==='market'){
   const cream=0xfff1cc,green=0x115649,red=0xcf512f
   for(const z of [0,13.75]){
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
   for(let i=-30;i<=30;i++)box(i*.66,-7.91,.66,2.2,.2,i%2?cream:red,3.64)
   for(const x of [-13,-8,-4,4,8,13]){
    box(x,-6.92,.19,.22,3.63,green)
    box(x,-4.2,.26,.26,1.14,gold)
    box(x,-4.2,.27,.27,.11,cream,.89)
   }
   for(const side of [-1,1]){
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
     ink.fillStyle='#125649';ink.fillRect(0,0,1024,144)
     ink.fillStyle='#fff0cb';ink.textAlign='center';ink.font='900 108px Georgia'
     ink.fillText(text,512,109,970)
     const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
     const face=box(x,z,w,.025,h,0xffffff,y,true)
     face.material.map=tex
     if(back)face.rotation.y=Math.PI
    }
    sign('CEDAR MARKET',0,4.63,-8.55,11.7,1.82,false)
    box(0,21,4.3,.18,3,green)
    sign('CART RETURN',0,2.16,20.88,4.1,.67,true)
   }
  }
  if(id==='garage'){
   box(0,0,38,38,.28,0x838c92,4.8)
   for(let x=-12;x<=12;x+=6)for(let z=-15;z<=15;z+=5)box(x,z,3,.35,.09,0xfff4cf,4.67,true)
  }
  for(let i=-3;i<=3;i++)for(const sign of [-1,1]){
   const x=i*10,z=sign*35
   box(x,z,9,6,6+i*.6,sign===1?0x9f7560:0x718890)
   box(x,z-sign*3,7,.1,1.6,0x34485a,2)
   box(x,z,9.4,6.5,.38,0x354956,6+i*.6)
  }
 }
}
