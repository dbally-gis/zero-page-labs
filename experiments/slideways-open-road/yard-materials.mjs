import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {lettering} from './driving-side.mjs'

// Bake the trim, glass and contact shading once per bay instead of drawing individual slats.
export function depotFace(index,back){
 const c=document.createElement('canvas');c.width=512;c.height=320
 const ctx=c.getContext('2d')
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function fade(y,h,a,b){
  const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b)
  rect(g,0,y,512,h)
 }
 const theme=index%3
 const accent=['#954a33','#265058','#445564'][theme]
 rect(['#c1aa8b','#bcc5bd','#abb8bd'][theme],0,0,512,320)
 for(let x=0;x<512;x+=7){
  rect('#18223024',x,0,2,320);rect('#fffad531',x+2,0,1,320)
 }
 rect(accent,0,66,512,12);rect(accent,0,264,512,56)
 fade(0,48,'#10191dd9','#10191d00')
 const window=(x,y,w,h)=>{
  rect('#253238',x-4,y-5,w+8,h+10)
  const g=ctx.createLinearGradient(x,y,x,y+h)
  g.addColorStop(0,'#344653');g.addColorStop(.6,'#6e8f9d');g.addColorStop(.62,'#42535b');g.addColorStop(1,'#314244')
  rect(g,x,y,w,h);rect('#ffffff5a',x,y,w,2)
  rect('#d3dbcf',x-5,y+h+4,w+10,4)
 }
 if(theme===1){
  for(let row=0;row<2;row++)for(let i=0;i<7;i++)window(28+i*67,105+row*78,53,52)
  rect('#172d32',90,12,332,65)
  ctx.font='bold 31px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff1ca'
  lettering(ctx,back?'FLEET SERVICE':'CEDAR COUNTY',256,56,310)
 }else{
  rect('#233138',30,84,319,236);rect('#869496',43,95,292,225)
  for(let y=98;y<320;y+=13){
   rect('#b8c2be',43,y,292,2);rect('#445156',43,y+10,292,2)
  }
  for(let i=0;i<4;i++)window(58+i*68,146,56,24)
  rect(accent,380,101,88,67);ctx.fillStyle='#fff6cd';ctx.textAlign='center';ctx.font='bold 53px system-ui'
  lettering(ctx,String(index+1).padStart(2,'0'),424,154)
  rect('#273841',388,189,78,131);window(400,199,54,52);rect('#c1c3af',448,263,10,4)
  rect('#172833',112,75,134,8);rect('#f7e9be',119,81,120,4)
 }
 fade(277,43,'#141f2100','#101b20c9')
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function padTexture(){
 const c=document.createElement('canvas');c.width=c.height=1024
 const ctx=c.getContext('2d')
 let state=9853
 const r=()=>((state=state*16807%2147483647)/2147483647)
 ctx.fillStyle='#656365';ctx.fillRect(0,0,1024,1024)
 for(let j=0;j<70000;j++){
  ctx.fillStyle=r()<.5?'#231f2245':'#ece3d33b';ctx.fillRect(r()*1024,r()*1024,r()*3,r()*2)
 }
 for(let k=0;k<5;k++)for(let lane of [-1,1]){
  ctx.strokeStyle='#191d2221';ctx.lineWidth=5;ctx.beginPath()
  ctx.arc(220+k*149,410+k*63,170+lane*21,k,k+1.42);ctx.stroke()
 }
 for(let j=0;j<1024;j+=256){
  ctx.fillStyle='#25263445';ctx.fillRect(j,0,1,1024);ctx.fillRect(0,j,1024,1)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,3)
 return map
}

// Yard scenes occupy their own stretch of world. Keep the shared material
// for reflection passes, restore the county tile as soon as we leave.
export function lotSurface(material,create=padTexture){
 const asphalt=material.map
 let pad
 return yard=>{material.map=yard?(pad??=create()):asphalt}
}
