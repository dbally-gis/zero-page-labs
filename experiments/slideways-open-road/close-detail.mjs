import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {sculpt} from './animals.mjs'

// One continuous leather pattern around a curved grip. The left and right
// hands share geometry, with a separate wrist transform on the steering rim.
let glove,accents
export function drivingGlove(hand,side,grain){
 if(!glove){
  const b=sculpt(hand),hide=0x72432e,seam=0xc5915b,dark=0x341f19
  b.sweep(hide,[[16,-52,24,0],[15,-48,25,30,19],[12,-24,28,35,22],[10,4,28,36,21],[9,28,28,31,17],[9,37,25,22,11],[9,41,22,0]],22)
  for(let i=0;i<4;i++){
   const y=31-i*16,r=9-.53*i,x=14-i
   b.sweep(hide,[[x,y,34,0],[x+3,y,33,r],[29,y,24,r],[33,y,10,r],[29,y,-6,r],[19,y,-19,r],[2+i*3,y,-23,r*.93],[-6+i*3,y,-19,0]],14)
   b.sweep(seam,[[x,y,42,.7],[25,y,38,.8],[36,y,25,.9],[40,y,11,.5]],6)
   b.oval(dark,x-5,y,47-i*.3,4.7,3.6,1.7)
  }
  b.sweep(hide,[[-4,-29,31,0],[-11,-18,35,16],[-22,-4,29,14],[-27,14,20,12],[-26,28,10,10],[-22,34,6,0]],16)
  for(const x of [-9,-1,7])for(let i=0;i<6;i++)
   b.oval(dark,x,-22+i*6,49-.016*(x-10)**2,1.1,1.1,.7,0,6)
  b.sweep(0x27383e,[[44,-182,68,0],[44,-174,65,54,45],[27,-96,43,45,32],[18,-56,28,38,27],[17,-45,25,0]],22)
  for(let j=0;j<4;j++)b.oval(j===3?dark:0x394952,19+j,-64+6*j,29,40,6,27)
  b.oval(dark,16,-39,27,38,11,24)
  b.oval(0xb89b74,22,-39,51,5,5,2)
  for(const y of [-45,-33])for(let x=-12;x<=40;x+=5){
   const z=48-.011*(x-16)**2
   b.taper(seam,[x,y,z],[x+3,y,z],.8,.8,5)
  }
  glove=b.finish();glove.name='Driving glove'
  glove.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,bumpMap:grain,bumpScale:.15})
  // Unwrap the visible surface in design units for fine grain.
  const pos=glove.geometry.attributes.position,uv=[]
  for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/600,pos.getY(i)/132)
  glove.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }else hand.add(glove.clone())
 hand.children.at(-1).scale.x=side
}

// Tailgate, rear defroster, reflectors and wipers are a single shared mesh
// per body style. Only the lamps need independent materials.
export function rearDetail(root,van,wagon){
 accents??=new Map()
 const id=van?'van':wagon?'wagon':'sedan'
 if(accents.has(id)){root.add(accents.get(id).clone());return}
 const b=sculpt(root),rubber=0x13191d,edge=0x81888c
 if(van){
  for(const s of [-1,1]){
   for(const y of [.68,1.85])b.oval(edge,.84*s,y,2.22,.052,.086,.025)
   b.taper(rubber,[s*.72,1.21,2.21],[s*.18,1.46,2.21],.015,.013)
   b.taper(edge,[s*.58,.39,2.28],[s*.83,.39,2.28],.012,.012)
  }
 }else{
  const back=wagon?1.26:.64
  for(let j=1;j<=8;j++){
   const f=j/10,y=1.455-.39*f,z=back+.12+(1.62-back-.103)*f
   b.taper(0x765047,[-.58,y,z],[.58,y,z],.003,.003,4)
  }
  b.taper(rubber,[-.74,1.019,2.025],[.74,1.019,2.025],.013,.013)
  b.taper(edge,[-.31,.742,2.216],[.31,.742,2.216],.016,.016)
  for(const s of [-1,1]){
   b.taper(0x981810,[s*.64,.42,2.206],[s*.83,.42,2.152],.026,.016)
   for(let j=0;j<5;j++)b.taper(rubber,[s*(.59+.073*j),.734,2.205],[s*(.59+.073*j),.864,2.205],.006,.006,5)
   for(const x of [.11,.45])b.oval(0x101518,s*x,.45,2.211,.017,.017,.01)
  }
 }
 const mesh=b.finish();mesh.name='Rear detailing';accents.set(id,mesh)
}
