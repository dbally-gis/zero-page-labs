import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {roads,edges,point,places,dist,shift} from './network.mjs'
import {elevation} from './living.mjs'

export const destinations=Object.values(places).filter(p=>edges[p.road].road.zone)
export const stops=destinations.filter(p=>['press','dock','camp','vista','range','plaza'].includes(p.id))
export const trails={
 park:['Hidden waterfall','A spring feeds this cascade, even in August.'],
 station:['Platform two','The last passenger train left with just one ticket sold.'],
 ruins:['Millstone','The village moved uphill after the water rose.'],
 cafe:['Orchard garden','Jo planted the trees from her grandmother’s apple seeds.'],
 stars:['North Star','The old ranger found her way home by starlight.'],
 press:['Printer’s alley','The first edition dried here on a clothesline.'],
 dock:['Honeymoon pier','Finn’s grandparents crossed the lake by rowboat to get married.'],
 camp:['Sawyer’s cache','The last crew left its tools here after the flood.'],
 vista:['Beacon hill','Ida once guided lost hikers home with a lantern.'],
 range:['Wishing well','Cal still finds old railway tokens in the bucket.'],
 plaza:['Route 17','The original highway ran under this picnic grove.']
}
export function landmark(p){return shift(p,21,18)}
export function sections(){
 const chunks=[]
 for(const r of roads.filter(r=>r.zone)){
  const e=edges[r.a+r.b],n=Math.ceil(r.len/100)
  for(let i=0;i<n;i++)chunks.push({e,start:e.len*i/n,end:e.len*(i+1)/n,pos:point(e,e.len*(i+.5)/n)})
 }
 return chunks
}
export function county({box,prop,pole,sign,tree,begin,finish,setOrigin,roadMat,land,scene,groups,stripe,yellow}){
 const chunks=sections(),gravel=new T.MeshLambertMaterial({map:roadMat.map,color:0xe7b675})
 const water=new T.MeshStandardMaterial({color:0x367887,roughness:.22})
 const wood=0x7b5031,cream=0xffdfad,steel=0x747e7d,turn=Math.PI/2
 function build(c){
  const {e,start,end,pos}=c,{zone,dirt}=e.road
  const town=zone==='town',lake=zone==='lake',forest=zone==='forest',fast=zone==='express',hill=zone==='hills'
  const width=u=>fast?4.8+3.65*Math.max(0,Math.min(1,(Math.min(u,e.len-u)-45)/110)):4.8
  const group=c.group=begin(pos,98)
  function strip(offsets,height,mat,uvScale=9){
   const v=[],uv=[],index=[],n=Math.ceil((end-start)/3),m=offsets.length
   for(let i=0;i<=n;i++){
    const u=start+(end-start)*i/n
    offsets.forEach((fn,j)=>{
     const d=fn(width(u)),p=point(e,u,d)
     v.push(p.x,height+elevation(p.x,p.z),p.z);uv.push(d/uvScale,u/uvScale)
     const a=i*m+j
     if(i<n&&j<m-1)index.push(a,a+1,a+m,a+m,a+1,a+m+1)
    })
   }
   const g=new T.BufferGeometry()
   for(const [key,data,size] of [['position',v,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
   g.setIndex(index);g.computeVertexNormals()
   const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;group.add(mesh)
  }
  strip([-98,-49,-24,-12,-6,0,6,12,24,49,98].map(x=>()=>x),-.09,land.lawn,6)
  strip([w=>-w,()=>0,w=>w],.012,dirt?gravel:roadMat)
  if(!dirt)for(const s of [-1,1]){
   strip([w=>s*(w-.41)-.076,w=>s*(w-.41)+.076],.037,stripe)
   strip([()=>s*.14-.065,()=>s*.14+.065],.041,yellow)
  }
  if(lake)strip([()=>10,()=>76],-.021,water)
  function building(s,z,name,brick=false){
   const x=s*(fast?20:14),h=brick?7.4+1.9*Math.sin((z+start)*2.37+s):4.3,paint=[0x9b4936,0x9f6747,0xc19068,0x834237][Math.abs(Math.floor(z+start))%4]
   prop(land.materials?.brick?(brick?'brick':'siding'):'box',x,h/2,z,9,h,13,brick?paint:wood)
   box(x,h,z,9.7,.38,13.6,brick?cream:0x334749)
   if(brick){
    for(const height of [.38,3.38,h-.48])box(x-s*4.53,height,z,.18,.145,13.12,cream)
    for(const side of [-1,1]){
     box(x-s*4.57,h*.5,z+side*6.13,.31,h,.34,paint)
     for(let j=0;j<7;j++)box(x-s*4.72,h-.27,z+side*(.46+j*.91),.41,.33,.23,cream)
    }
   }
   if(!brick)for(const a of [-1,1])box(x+a*2.43,h+1,z,5.65,.29,13.7,0x39544f,0,-a*.39)
   for(let i=-2;i<=2;i++){
    const d=z+i*2.45
    for(let j=0;j<(brick?2:1);j++){
     box(x-s*4.52,1.65+j*4,d,.15,2.4,1.89,cream)
     prop('lit',x-s*4.63,1.65+j*4,d,.12,2.13,1.62,0x86aab2)
     box(x-s*4.72,1.65+j*4,d,.08,2.24,.08,wood)
    }
    box(x-s*5.36,3.15,d,2,.16,2.44,i%2?cream:0xa83024,0,s*.17)
   }
   box(x-s*4.8,1.32,z,.16,2.64,1.72,0x244542)
   sign(x-s*4.92,3.94,z,9,1.13,name,brick?'#73352c':'#18584c',-s*turn)
  }
  for(let u=Math.ceil(start/10)*10;u<end;u+=10){
   if(Math.min(u,e.len-u)<20)continue
   setOrigin(point(e,u))
   const stop=destinations.find(a=>a.road===e.id&&Math.abs(a.s-u)<36)
   const seed=j=>.5+.5*Math.sin(u*13.72+j*41.7)
   for(const s of [-1,1]){
    const d=s*(width(u)+.63)
    if(fast&&width(u)>8)box(s*4.19,.049,0,.14,.014,3.8,0xf2ede1)
    if(fast&&width(u)>8&&u%20===0)box(0,.34,0,.35,.69,20,0xa8a398)
    if(!dirt&&u%70===0){
     for(let j=0;j<5;j++)box(s*(1.3+j*.18),.035,.13*j,.027,.011,.31,0x423e37,-.82+.31*Math.sin(j))
    }
    if(town&&s===-1&&u>40&&u<680)box(-5.43,6.44,0,.038,.038,10.1,0x302d28)
    if(town){
     box(s*4.87,.073,0,.16,.14,10,0x84796b)
     if(u%40===0)for(let j=-3;j<=3;j++)box(s*4.64,.048,j*.108,.25,.019,.067,0x242723)
    }
    if(town)box(s*7,.02,0,4.15,.16,10.1,0xb9ad98)
    if(u%40===0&&!(fast&&s===1&&u>=1190&&u<=1530)){
     pole(d,town||fast?7:1,0)
     if(town){
      box(d,4.54,.42,.09,1.82,.74,s>0?0x276667:0x843324)
      for(let n=0;n<3;n++)box(d-s*.049,4.31+.18*n,.41,.02,.063,.46,cream)
     }
     if(town||fast){
      box(d-s*.7,7,0,1.55,.09,.12,steel)
      prop('lit',d-s*1.45,6.91,0,.66,.13,.4,cream)
     }else box(d,.94,0,.2,.19,.2,cream)
    }
    if(forest&&!(stop&&s===1)){
     if(u%30===0){
      prop('trunk',s*12,.39,-3,.94,6,.94,0xffffff,.27,1.51)
      for(let j=0;j<6;j++)prop('leaf',s*(9+j),.55,-3,.64,.47,.73,0x64723c)
     }
     prop('leaf',s*(28+seed(3)*13),.57,0,10,6+seed(8)*7,13,0x736d61)
     for(let j=0;j<4;j++)prop('leaf',s*(13+seed(j)*29),.71,seed(9+j)*10,3.5,2.8,4,j%2?0x596535:0x46633c,j)
     prop('leaf',s*(58+seed(11)*12),1,0,33,17,32,0x385b3a)
    }
    if((stop||fast&&u>=1190&&u<=1530)&&s===1)continue
    if(town&&u%20===0){
     building(s,0,['HOLLOW CAFÉ','RECORDS','BAKERY','HARDWARE','TAILOR','GROCER'][(u/20+s+6)%6],true)
     box(s*7,.54,4,.81,1.07,.79,0x344a42)
     box(s*7,1.12,4,.89,.1,.87,0x253833)
     if(u%60===20)tree(s*7.6,-4,7.8,false)
     else if(u%60===40){
      box(s*7.8,.48,-4,.57,.11,2.38,wood)
      for(const z of [-5,-3])box(s*7.8,.25,z,.13,.49,.12,steel)
     }else for(let i=-2;i<=2;i++)prop('leaf',s*7,.68,4+i*.13,.57,.54,.63,i%2?0xd96644:0x79a354)
    }else if(lake&&s>0){
     if(u%90===0){
      box(16,.18,0,14,.2,2,wood)
      box(21,.28,2.4,3,.6,1.42,0xb0482d);box(21,.58,2.4,2.64,.08,1.14,wood)
     }
     if(u%30===0){
      tree(9,0,9,false)
      for(let j=0;j<10;j++)prop('leaf',9+Math.sin(j*2.4)*3,3.8,Math.cos(j*2.4)*3,1.2,5.4,1.4,0x708643)
     }
    }else if(dirt){
     for(const h of [.56,1.12])box(s*7,h,0,.12,.1,10.3,wood)
     for(const z of [-4,1])box(s*7,.65,z,.15,1.55,.15,wood)
     if(u%80===0)prop('pole',s*19,1.32,0,3,2.65,3,0xc69c50)
    }else if(!town){
     const bridge=hill&&Math.abs(u-560)<55
     if(hill||fast&&!(s===1&&u>=1190&&u<=1530))box(d,.74,0,.19,.29,10.4,steel)
     if(bridge){
      box(s*4.75,.44,0,.51,1,10.3,0x827c71)
      if(u===560)box(0,-.045,0,121,.041,106,0x327989)
     }else if(lake&&u%90===0)building(s,0,'Lake Cabins')
     else if(!hill||s<0)for(let j=0;j<(forest?6:2);j++)tree(s*(Math.abs(d)+3+j*6+seed(j)*4),seed(j+1)*8,(forest?16:8)+seed(j+3)*10,forest||seed(j)<.4)
    }
    if(!town)for(let j=0;j<6;j++){
     const x=d+s*(.4+seed(j)*2),z=j*1.58-4
     prop('grass',x,.19,z,.68,.78,.65,0x86a248,j)
     if(j%2)prop('leaf',x,.39,z,.19,.17,.2,j===3?0xf8da49:0xc69bdd)
    }
   }
   if(lake&&u%20===0){
    for(let i=0;i<8;i++){
     prop('pole',10.3+seed(i),.32,i*.31,.033,.71,.034,0x85933b)
     prop('leaf',10.3+seed(i),.73,i*.31,.09,.27,.09,0x68412f)
    }
   }
   if(fast&&u>=1190&&u<=1530){
    const ramp=Math.max(0,Math.min(1,(u-1190)/100,(1530-u)/100))
    if(ramp>0){
     box(8.35+ramp*2,.007,0,ramp*4,.042,10.05,0x565652)
     box(8.25+ramp*4,.041,0,.12,.025,10.2,cream,Math.abs(u-1360)<65?0:u<1360?.04:-.04)
    }
   }
   if(fast&&[310,1160,1850].includes(u)){
    pole(9,8,0,.3);box(5,7.65,0,8,.21,.2,steel)
    sign(4.6,7,0,8,1.72,u===1160?'SERVICES    ↗':'I–17    CEDAR   ↓')
   }
  }
  for(const p of destinations)if(p.road===e.id&&p.s>=start&&p.s<end){
   setOrigin(point(e,p.s))
   if(lake)box(19,.036,8,20,.17,30,wood)
   building(1,0,p.name,town)
   sign(fast?11:7,2.38,-10,4.2,.93,p.label)
   pole(fast?11:7,2.37,-10)
   box(6.5,.083,10,2,.088,18,0xc5ae87)
   box(15,.083,18,19,.087,2,0xc5ae87)
   sign(23,1.76,19,4,.8,trails[p.id][0],'#543c27',-turn)
   for(const z of [17.4,20.6])pole(23,1.8,z)
   box(24,.45,18,.65,.14,3,wood)
   for(const z of [17,19])box(24,.23,z,.19,.47,.24,wood)
   if(p.id==='park'){
    for(let i=-5;i<=5;i++){
     prop('leaf',35,2.8,18+i*2,11,11+Math.cos(i*2)*4,5,0x5b6157,i)
     if(Math.abs(i)<3)box(29,3.42,18+i*1.1,.68,7.6,1.22,0x86c7ce)
    }
    box(28,.12,18,7,.17,12,0x38828d)
    for(let j=-5;j<=5;j++)box(25,.33,18+j,.9,.13,.93,wood)
   }
   if(p.id==='stars'){
    prop('pole',25,3,-5,9,6,9,0xe3dcc9)
    prop('leaf',25,6,-5,9.4,7,9.4,0xb6cacf)
    prop('pole',23,8.3,-5,1.2,7,1.2,0x30383d,0,.78)
   }
   if(p.id==='ruins'){
    for(let j=0;j<7;j++)box(27,1,10+j*2,1,2.3+Math.sin(j)*2,1.99,0x987057)
    box(30,5,9,2,10,2,0x804530)
    prop('pole',23,.44,16,2.7,.83,2.7,0x82786c)
   }
   if(p.id==='station'){
    box(17,.36,22,24,.72,5,0x9b907b)
    for(const x of [8,26])pole(x,4,22)
    box(17,4,22,24,.3,5,0x293b3b)
   }
   if(p.id==='cafe'){
    for(const z of [11,19])for(const x of [12,18]){
     pole(x,2.4,z);prop('pine',x,2.52,z,3.4,1,3.4,0xcc5036)
     prop('pole',x,.94,z,1.8,.15,1.8,cream)
     for(const j of [-1,1])box(x+j,.35,z,.59,.7,.59,wood)
    }
   }
   if(p.id==='camp')for(let i=0;i<9;i++)prop('pole',19+i%3,.46+Math.floor(i/3),-4,.94,8,.94,wood,turn,turn)
   if(dirt){
    prop('pole',25,6,0,6,12,6,0xb9b6a8);prop('pine',25,13,0,6.5,2.3,6.5,steel)
    prop('pole',24,.6,15,2,1.2,2,steel)
   }
   if(p.id==='vista')for(const s of [-1,1]){
    pole(25+s*2,12,0,.4);box(25,12,0,7,.5,7,wood);prop('lit',25,14,0,5,3.5,5,cream);box(25,16,0,6,.33,6,steel)
   }
   if(fast)for(const z of [-23,-17]){
    box(15,1,z,1.4,2,1,0xcb4334);pole(16,5,z);box(15,5,z,9,.45,6.1,cream)
   }
  }
  finish()
 }
 return view=>{
  for(const c of chunks){
   const distance=dist(c.pos,view)
   if(!c.group&&distance<517)build(c)
   else if(c.group&&distance>665){
    const group=c.group
    scene.remove(group);groups.splice(groups.findIndex(a=>a[1]===group),1)
    for(const m of group.children)if(m.isInstancedMesh)m.dispose();else m.geometry.dispose()
    c.group=null
   }
  }
 }
}
