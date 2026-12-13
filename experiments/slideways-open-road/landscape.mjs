import {elevation} from './living.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {at,length,cafe} from './drive.mjs'

export const suburban=s=>s<730||s>length-410||Math.abs(s-cafe)<600

// Intersecting crowns and grass clumps share cutout textures across the route.
function cluster(kind,r){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d')
 if(kind==='grass'){
  for(let i=0;i<86;i++){
   const x=r()*226+15,y=35+r()*170
   c.fillStyle='hsl(65,18%,'+(42+r()*48)+'%)'
   c.beginPath();c.moveTo(x,256);c.lineTo(x+r()*76-38,y);c.lineTo(x+6,256);c.fill()
  }
 }else{
  const fir=kind==='fir'
  for(let i=0;i<130;i++){
   const a=r()*6.28,d=Math.sqrt(r()),x=128+Math.cos(a)*d*92,y=128+Math.sin(a)*d*91
   const width=fir?(y/250)*1.08:1
   const center=128+(x-128)*width
   const lightness=92-y*.21+r()*12
   c.fillStyle='hsl(85,10%,'+lightness+'%)'
   c.beginPath();c.ellipse(center,y,19*width,19,0,0,6.29);c.fill()
   for(let k=0;k<47;k++){
    c.beginPath();c.ellipse(center+(r()-.5)*57*width,y+(r()-.5)*50,fir?2:4,7,r()*3,0,6.29);c.fill()
   }
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const geo=new T.BufferGeometry(),vertices=[],uv=[],indices=[]
 for(let j=0;j<3;j++){
  const x=Math.cos(j*Math.PI/3)*.5,z=Math.sin(j*Math.PI/3)*.5,i=j*4
  vertices.push(-x,-.5,-z,x,-.5,z,x,.5,z,-x,.5,-z)
  uv.push(0,0,1,0,1,1,0,1);indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 // A clump shares one soft sky-facing normal across all three leaf cards.
 const normals=[]
 for(let i=0;i<vertices.length;i+=3)normals.push(0,1,0)
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 return [geo,new T.MeshLambertMaterial({side:T.DoubleSide,map,alphaTest:.33})]
}
export function landscape(r){
 const time={value:0},gust={value:1}
 const materials={},shapes={},depth={}
 for(const name of ['fir','canopy','grass']){
  const [geometry,material]=cluster(name,r)
  shapes[name]=geometry;materials[name]=material
  depth[name]=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:material.map,alphaTest:.33,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{seconds:time,gust})
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal *= faceDirection;`)
   shader.vertexShader='uniform float seconds,gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=dot(instanceMatrix[3].xz,vec2(.21,.33));
    transformed.x+=gust*uv.y*uv.y*(.024*sin(phase+seconds*1.8)+.012*sin(2.4*phase+seconds*3.1));`)
  }
 }
 const load=name=>{
  const map=new T.TextureLoader().load(document.getElementById(name)?.src||'./'+name+'.webp',()=>window.dispatchEvent(new Event('roadtexture')))
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  return map
 }
 const grass=load('grass'),bark=load('bark'),dirt=load('ground')
 bark.repeat.set(2,5)
 const verge=new T.MeshLambertMaterial({map:dirt,color:0xcbb89c,side:T.DoubleSide})
 const lawn=new T.MeshLambertMaterial({map:grass,color:0xafd886,side:T.DoubleSide})
 materials.trunk=new T.MeshLambertMaterial({map:bark})
 shapes.trunk=new T.CylinderGeometry(.29,.57,1,9)
 materials.lit=new T.MeshLambertMaterial({emissive:0xffb655,emissiveIntensity:0})
 shapes.lit=new T.BoxGeometry()
 function bank(group,start,end,side){
  const pos=[],uv=[],idx=[]
  for(let s=start;s<=end;s++){
   const i=pos.length/3
   const rural=suburban(s)?0:1
   const wave=1.8+.9*Math.sin(s*.046)+.66*Math.cos(s*.094+side)
   const dist=[4.74,5.32,6.45,8.8,16,26,45,75]
   for(const [j,d] of dist.entries()){
    const a=at(s,side*d)
    const y=[-.028,-.05,-.48,0,.55*wave,wave,2*wave,.32*wave][j]
    const edge=Math.max(0,Math.min(1,(28-Math.abs(s-2190))/7))
    pos.push(a.x,elevation(a.x,a.z)+(j<2?y:-.058+y*rural)*(1-edge)-edge*.78,a.z);uv.push(d/5,s/5)
    if(s<end&&j<7){
     const k=i+j
     if(side===1)idx.push(k,k+1,k+8,k+8,k+1,k+9)
     else idx.push(k,k+8,k+1,k+8,k+9,k+1)
    }
   }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const edges=[],rest=[]
  for(let j=0;j<idx.length;j+=42){edges.push(...idx.slice(j,j+6));rest.push(...idx.slice(j+6,j+42))}
  geom.setIndex(edges.concat(rest));geom.addGroup(0,edges.length,0);geom.addGroup(edges.length,rest.length,1)
  geom.computeVertexNormals()
  const mesh=new T.Mesh(geom,[verge,lawn]);mesh.receiveShadow=true;group.add(mesh)
 }
 return {materials,shapes,depth,bank,time,gust,lawn,verge}
}

export function ornament({s,side,r,prop,box,pole,sign,group}){
 const town=suburban(s)
 if(side===-1&&s%40===0&&s<length-40){
  pole(-6.32,10,0,.23);box(-6.32,9.5,0,2.5,.15,.2,0x644636)
  for(const d of [-7.33,-5.31]){
   box(d,9.73,0,.13,.3,.13,0x37484a)
   const pts=[]
   for(let j=0;j<=16;j++){
    const p=at(s+j*2.5,d)
    pts.push(new T.Vector3(p.x,elevation(p.x,p.z)+9.83-1.34*Math.sin(j*Math.PI/16),p.z))
   }
   group.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),wire))
  }
 }
 if(town&&(s+(side===1?0:30))%60===0){
  const x=side*5.84
  box(x,.46,2,.66,1,.72,0x25453f);box(x,1,2,.73,.1,.81,0x122926)
  for(const j of [-1,1])box(x,.15,2+j*.37,.18,.26,.08,0x252a27)
  if(s%120===0){
   prop('pole',side*5.7,.36,5,.28,.8,.28,0xde4325)
   box(side*5.7,.5,5,.26,.23,.58,0xc03514)
   prop('leaf',side*5.7,.81,5,.4,.29,.4,0xfebe39)
  }
 }
 for(let n=0;n<(town?6:20);n++){
  const x=side*(5.15+r()*(town?1.3:3.5)),z=r()*10-5,h=(town?.18:.48)*(.4+r())
  const y=town?-.05:-.04-.43*Math.max(0,1-Math.abs(Math.abs(x)-6.45)/1.45)
  prop('grass',x,y+h*.45,z,.52+r(),h,.71,r()>.5?0x95b24a:0x728538,r()*6)
  if(n%3===0){
   const col=s%50<30?0x586bee:0xff7436
   for(let j=0;j<3;j++)prop('leaf',x+j*.088,y+h*.84+r()*.1,z+j*.11,.09,.17,.09,col)
  }
 }
 if(!town&&s%10===0){
  const x=side*9
  for(const z of [-5,0])box(x,.74,z,.16,1.66,.16,0x694b33)
  for(const y of [.53,1.12])box(x,y,0,.12,.15,10.15,0x85613f)
 }
 if(side!==1)return
 if([260,3240,5380].includes(s)){
  for(const i of [-1,1])for(const j of [-1,1])pole(30+i*4,26,j*4,.55)
  prop('pole',30,26,0,14,9,14,0xd7dfcf)
  prop('pine',30,32,0,15,3.5,15,0x518289)
  prop('pole',30,22,0,14.2,.72,14.2,0x386a71)
  sign(30,26,-7.12,10,2.3,'SPRING HOLLOW','#356568')
 }
 if(s===680){
  box(22,3.3,0,14,6.6,22,0xf3e8cd)
  for(const a of [-1,1])box(22+a*3.8,8,0,8.6,.48,23,0x4d5c5f,0,-a*.39)
  box(16,6,-9,4,12,4,0xece0c5)
  prop('pine',16,15,-9,5.5,6.4,5.5,0x3e5758)
  for(let i=-1;i<4;i++)box(14.9,3,i*3,.32,3.7,1.47,0x506e75)
  sign(10,2,-10,6,1.25,'HOLLOW CHAPEL','#394d55');pole(10,2,-10)
 }
 if(s===3400||s===4100){
  box(18,-.012,0,26,.052,34,0x9b978f)
  box(27,2.4,0,9,4.8,17,0xb49270)
  box(22.4,2.28,0,.24,2.9,15,0x384a50)
  box(13,4.9,0,17,.55,19,0x11625b);box(13,4.51,0,17,.32,19,0xffcf63)
  for(const z of [-6,0,6]){
   pole(12,4.54,z,.45);box(11,1,z,.91,2,1.51,0xca4627);box(10.5,1.4,z,.16,.5,1,0x142b32)
  }
  sign(12,5,-9.55,9,1.6,'LONE PINE FUEL')
 }
}
const wire=new T.LineBasicMaterial({color:0x302b29})
