import {sculpt} from './animals.mjs'

let accents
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
