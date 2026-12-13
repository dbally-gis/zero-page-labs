import {animalsNear} from './days.mjs'
import {clamp} from './drive.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {animals,members,elevation} from './living.mjs'
import {dist,shift,edges,point} from './network.mjs'

const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry(),taper=new T.CylinderGeometry(.15,.5,1,10)
const paints=new Map()
function group(parent,x=0,y=0,z=0){
 const obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj
}
function part(parent,shape,x,y,z,w,h,d,color,lit=false){
 const key=color+Number(lit)*16777216
 if(!paints.has(key))paints.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}))
 const mesh=new T.Mesh(shape,paints.get(key))
 mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=!lit;parent.add(mesh);return mesh
}
const oval=(p,...args)=>part(p,sphere,...args),box=(p,...args)=>part(p,cube,...args)
const dark=0x231e1b,cream=0xffedc9,amber=0xffb52a
export function creature(parent,k,index){
 const root=group(parent),body=group(root),limbs=[],wings=[]
 const duck=k==='duck',deer=k==='deer',dog=k==='dog',possum=k==='opossum',coon=k==='raccoon',tiny=k==='squirrel',cow=k==='cow',armadillo=k==='armadillo'
 const coat=k==='cat'?0xd8974c:armadillo?0x847465:duck?(index?0xedbb46:0x865637):deer?0xb9723f:dog?[0xc57836,0x523529,0xf1cb84,0x9b5228][index%4]:coon?0x655b51:possum?0x908887:cow?0xece2ce:0x965437
 const y=deer?1.04:cow?1:.37
 if(!duck&&!cow&&!dog&&!deer)root.scale.setScalar(tiny?.44:.68)
 if(k==='turtle'||k==='frog'){
  const frog=k==='frog'
  oval(body,0,.136,0,.19,.135,.245,frog?0x77ad3a:0x453c21)
  oval(body,0,.17,-.195,.133,.096,.122,0x748338)
  for(const s of [-1,1]){
   oval(body,s*.081,.22,-.262,.033,.036,.028,dark)
   for(const j of [-1,1])oval(body,s*.156,.069,j*.128,.084,.061,.102,0x718438)
  }
  return (p,t)=>{root.position.set(p.x,elevation(p.x,p.z)+p.lift+(p.moving&&frog?.16*Math.abs(Math.sin(t*9)):0),p.z);root.rotation.y=-p.h;root.scale.setScalar(p.scale)}
 }else if(duck){
  oval(body,0,.24,0,.142,.149,.272,coat)
  for(const side of [-1,1])wings.push(oval(body,.11*side,.26,.025,.046,.108,.204,index?0xa17c3c:0x5d5752))
  oval(body,0,.37,-.143,.093,.14,.089,cream)
  oval(body,0,.458,-.174,.11,.114,.123,index?0xffda70:0x185945)
  oval(body,0,.433,-.322,.074,.025,.109,0xffa125)
  for(const side of [-1,1]){
   oval(body,side*.09,.485,-.235,.018,.018,.018,dark)
   const leg=group(body,side*.06,.142,0);limbs.push(leg)
   box(leg,0,-.065,0,.022,.124,.025,amber);oval(leg,0,-.12,-.04,.04,.018,.076,amber)
  }
 }else{
  const length=cow?.995:deer?.74:dog?.51:.48
  const height=cow?.498:deer?.318:.223
  oval(body,0,y,0,height*.87,height,length,coat)
  oval(body,0,y-height*.52,0,height*.64,height*.54,length*.78,cream)
  if(armadillo)for(let i=-4;i<=4;i++){
   const size=Math.sqrt(1-(i/5)**2)
   oval(body,0,y+.07,i*.092,.242*size,.247*size,.079,i%2?0x473d37:0x65584c)
  }
  const neck=group(body,0,y+.05,-length*.68)
  const reach=armadillo?-.08:deer?.49:cow?.22:.16
  oval(neck,0,reach*.45,-.12,height*.58,height*.56+reach*.42,height*.55,coat).rotation.x=-.49
  const head=group(neck,0,reach,-.255)
  oval(head,0,0,0,cow?.266:.174,cow?.3:.175,cow?.28:.203,possum?cream:coat)
  oval(head,0,-.06,-.169,cow?.25:.118,cow?.148:.098,deer?.205:.153,cow?0xc58773:cream)
  oval(head,0,-.044,deer?-.352:-.308,.066,.046,.045,possum?0xec9787:dark)
  if(k==='cat')for(const s of [-1,1]){
   part(head,taper,.121*s,.166,0,.132,.23,.114,coat)
   for(let i=0;i<3;i++)box(head,s*.149,-.067+i*.028,-.26,.177,.009,.009,cream)
  }
  if(dog&&index%3===0)for(let i=0;i<4;i++)oval(body,.119,.39,-.22+i*.13,.072,.139,.11,cream)
  if(dog)oval(neck,0,.08,-.083,.184,.068,.182,0xce3928)
  for(const side of [-1,1]){
   if(coon)oval(head,side*.116,.012,-.129,.081,.079,.077,dark)
   oval(head,side*(cow?.2:.117),.046,cow?-.182:-.145,.033,.035,.043,dark)
   oval(head,side*(cow?.21:.12),.054,cow?-.214:-.181,.011,.012,.013,cream,true)
   const ear=oval(head,side*(cow?.29:.146),dog?(index%2?.055:.18):.16,.04,.064,k==='rabbit'?.267:deer?.182:.104,.062,dog||cow?dark:coat)
   ear.rotation.z=-side*(dog?(index%2?.22:.61):k==='rabbit'?.17:.88)
   if(deer&&index)for(let i=0;i<7;i++)oval(body,side*.24,y+.111+.046*Math.sin(i*4),-.25+i*.084,.026,.032,.036,cream)
   if(cow)for(let i=0;i<3;i++)oval(body,side*.333,y+.095*Math.sin(i*4),-.49+i*.43,.122,.31,.246,dark)
   for(const axle of [-1,1]){
    const leg=group(body,side*height*.5,y-.07,axle*length*.573);limbs.push(leg)
    const H=y-.07
    oval(leg,0,-H*.2,0,height*.33,H*.37,height*.4,coat)
    box(leg,0,-H*.68,.025,height*.21,H*.56,height*.235,coat)
    oval(leg,0,-H*.956,.004,.057,.057,.087,dark)
   }
  }
  const tail=group(body,0,y,length*.78)
  if(deer)oval(tail,0,.084,.099,.084,.18,.079,cream).rotation.x=.7
  else for(let i=0;i<8;i++){
   const r=armadillo?.068-i*.006:k==='rabbit'?(i<2?.104:.001):tiny?.148:possum?.035:cow?.029:dog?.064:.089
   oval(tail,0,tiny?.102*i:k==='cat'?.092*i:dog?.043*i:cow?-.09*i:-.026*i,.08+i*(tiny?.038:.069),r,r*1.15,r+.025,
    possum?0xcb9280:coon&&i%2?dark:coat)
  }
  root.userData={tail,neck}
 }
 const scale=root.scale.x
 return (p,t)=>{
  root.scale.setScalar(p.scale*scale)
  root.position.set(p.x,elevation(p.x,p.z)+.048+(p.lift||0),p.z);root.rotation.set(p.climb||0,-p.h,0,'YXZ')
  wings.forEach((w,i)=>{
   const f=p.flight||0
   w.position.x=(i?1:-1)*(.11+.16*f)
   w.scale.x=.046+.22*f
   w.rotation.z=(i?1:-1)*f*Math.sin(t*19)
  })
  if(p.hop){
   root.rotation.x+=p.hop*4*Math.PI
   const stretch=1-.42*Math.cos(p.hop*6*Math.PI)*(1-p.hop)
   root.scale.y*=stretch;root.scale.x/=Math.sqrt(stretch);root.scale.z/=Math.sqrt(stretch)
  }
  const wave=p.moving?Math.sin(p.phase):0
  body.position.y=Math.abs(wave)*(deer?.126:.022)
  body.rotation.x=p.state==='dive'?-.92:p.state==='sleep'?-.22:0
  body.rotation.z=duck?wave*.15:0
  limbs.forEach((leg,i)=>leg.rotation.x=wave*(i===0||i===3?.62:-.62))
  if(!duck){
   root.userData.tail.rotation.y=Math.sin(t*(dog?10:3))*.35
   root.userData.neck.rotation.x=p.graze?-.98+.09*Math.sin(t*4):p.moving?.07*wave:cow?-.84+.2*Math.sin(t):.12*Math.sin(3*t)
   root.userData.neck.rotation.y=p.moving?0:.48*Math.sin(2*t)
  }
 }
}
function obstacle(root,k){
 const moving=[]
 if(animals[k]){
  const models=Array.from({length:k==='duck'?5:k==='deer'?2:1},(_,i)=>creature(root,k,i))
  return (o,t)=>members(o).forEach((p,i)=>{
   const b=o.members[i].bounce
   if(b){
    const x=clamp((o.t-b.start)/1.24,0,1)
    const hop=Math.min(1,x/.72)
    p.lift=13*hop*(1-hop)+.93*Math.max(0,Math.sin((x-.72)*Math.PI/.28))
    p.hop=hop;p.flight=1;p.h=o.h+Math.sign(b.to)*1.57
   }
   models[i](p,t)
  })
 }
 const base=group(root)
 const plank=(...args)=>box(base,...args)
 if(k==='cart'||k==='cargo'||k==='crew'||k==='nails'){
  const item=group(base)
  if(k==='cart'){
   for(const s of [-1,1]){
    for(const z of [-.26,.26])oval(item,s*.42,.12,z,.093,.114,.071,dark)
    for(let j=0;j<5;j++)box(item,0,.46+j*.09,s*.29,1,.026,.035,0xc6cbd2)
    for(let j=0;j<9;j++)box(item,-.46+j*.115,.61,s*.29,.029,.47,.041,cream)
    box(item,.48,.59,s*.28,.065,.94,.066,0xaab6bc)
   }
   box(item,.48,1,0,.091,.091,.66,0xce351c)
   box(item,0,.35,0,1,.09,.61,dark)
   moving.push(o=>{item.position.x=6.6-clamp(o.t,0,8)*1.64;item.position.z=-Math.sin(o.t)*.58})
  }else if(k==='nails'){
   for(let i=0;i<12;i++)plank(1+i*.21,.082,Math.sin(i)*.21,.036,.12,.05,0xbababb)
   plank(2.15,.041,0,2.6,.055,.46,0x593723)
  }else if(k==='crew'){
   for(const side of [-1,1]){
    for(let i=-4;i<=4;i++)part(base,taper,side*4.25,.43,i*3,.54,.88,.54,0xff6512)
    plank(side*3.65,1,side*8,.53,1.27,.43,0xee7a17)
    oval(base,side*3.65,1.74,side*8,.24,.24,.24,cream)
    plank(side*3.22,1.54,side*8,.065,2.44,.065,dark)
    const stop=oval(base,side*3.22,2.5,side*8,.48,.48,.08,0xff2109,true)
    const go=oval(base,side*3.22,2.5,side*8,.48,.48,.08,0x24fa53,true)
    moving.push(o=>{stop.visible=(Math.max(0,o.t)%16<8)===(side===1);go.visible=!stop.visible})
   }
  }else{
   box(item,2.2,.61,0,1.24,1.13,1,0xa97843)
   box(item,2.2,.61,0,.17,1.16,1.06,cream)
   const truck=group(base,2.2,0,12)
   box(truck,0,.78,0,2,.79,4.6,0x41617d);box(truck,0,1.45,-1,2,.77,2,0x283338)
   for(const s of [-1,1])for(const z of [-1.42,1.42])oval(truck,s*.94,.37,z,.18,.39,.39,dark)
   moving.push(o=>{
    const t=Math.max(0,o.t)
    truck.position.z=12-t*13;truck.visible=t<7
    item.position.z=3*Math.max(0,2-t)**2;item.position.y=Math.max(0,1-t*1.7)+Math.abs(Math.sin(t*6))*Math.max(0,.55-t*.24)
    item.rotation.x=Math.min(1,t*.5)*Math.PI*2
   })
  }
 }else if(k==='tree'||k==='branch'){
  const tree=group(base,5,.1,0)
  box(tree,0,4,0,.44,8,.49,0x63402b)
  for(let i=0;i<8;i++){
   const side=i%2?1:-1
   box(tree,side*.69,3+i*.67,0,.145,2.21,.17,0x563021).rotation.z=-side*.84
   oval(tree,side*1.4,4+i*.67,.45*Math.sin(i),1.3,1.04,1.2,i%3?0x426431:0x74863a)
  }
  if(k==='branch'){tree.scale.setScalar(.58);tree.rotation.z=1.49}
  else moving.push(o=>tree.rotation.z=1.53*Math.min(1,Math.max(0,o.t/2)**2))
 }else if(k==='rail'){
  for(const z of [-1,1])plank(0,.066,z,100,.115,.17,0x614e42)
  for(let i=-12;i<=12;i++)plank(i*.8,.038,0,.26,.082,3,0x624d3e)
  for(const s of [-1,1]){
   plank(s*2.32,.065,s*8,4.4,.04,.38,cream)
   plank(s*5,.97,s*5,.24,2,.24,0x444546)
   const arm=group(base,s*5,1.48,s*5)
   for(let i=0;i<10;i++)box(arm,-s*(i+.5)*.5,0,0,.5,.17,.17,i%2?cream:0xe13421)
   const light=oval(base,s*5,2.19,s*5,.22,.22,.22,0xff3322,true)
   moving.push(o=>{arm.rotation.z=-s*1.52*clamp(Math.max(1-o.t*.6,(o.t-10)*.55),0,1);light.visible=o.t>0&&o.t<12&&Math.sin(o.t*9)>0})
  }
  const train=group(base)
  for(let i=0;i<14;i++){
   const x=-i*12
   box(train,x,2.04,0,11.62,3.4,3.1,i%2?0xad4825:0x345565)
   for(let j=-4;j<=4;j++)box(train,x+j,2,0,.082,3.21,3.21,0x5d4942)
   for(const j of [-4,4])oval(train,x+j,.43,0,.49,.49,1.48,dark)
  }
  moving.push(o=>{train.visible=o.t>1&&o.t<11;train.position.x=(o.t-2.3)*22})
 }else if(k==='ladder'){
  const a=group(base,2,.14,0);a.rotation.y=.93
  for(const s of [-1,1])box(a,.36*s,0,0,.09,.14,4.6,amber)
  for(let i=-6;i<=6;i++)box(a,0,0,.33*i,.72,.088,.084,0xb7c4c8)
 }else if(k==='tire'){
  const tire=new T.Mesh(new T.TorusGeometry(.416,.158,10,28),new T.MeshLambertMaterial({color:dark}))
  tire.rotation.x=1.57;tire.position.set(2.2,.204,0);base.add(tire)
 }else if(k==='works'){
  for(let i=0;i<9;i++){
   const x=4.1-1.2*Math.sin(i*.39),z=i*2-8
   plank(x,.09,z,.55,.12,.55,dark)
   part(base,taper,x,.54,z,.49,.81,.49,0xff6429)
   part(base,taper,x,.62,z,.39,.16,.39,cream)
  }
  plank(4.4,1.1,0,.22,2.2,8,0xf7a12a)
 }else if(['water','ice','flood','pot'].includes(k)){
  if(k==='flood'){
   for(const side of [-1,1]){
    for(const x of [-3.7,3.7])plank(x,.6,side*8.8,.16,1.2,.19,0x603f26)
    for(let n=-6;n<=6;n++)plank(n*.65,1.09,side*8.8,.65,.38,.13,n%2?0xe95329:cream)
   }
  }
  for(let i=0;i<7;i++){
   const pot=k==='pot',wide=k==='flood'
   oval(base,wide?0:2+.65*Math.sin(i*3.6),.046,(i-3)*(pot?.46:2),wide?6:pot?.51:1.75,.041,pot?.44:3.2,
    pot?0x292628:k==='ice'?0xacc1c8:i%2?0x537479:0x567e88)
  }
 }else{
  for(let i=0;i<(['parking','parked','queue'].includes(k)?2:1);i++){
   const brakeLights=[],car=group(root),paint=i?0x216779:0xbc502c
   box(car,0,.75,0,1.88,.82,4.42,paint);box(car,0,1.35,.19,1.68,.57,2.56,0x27323b)
   box(car,0,1.65,.19,1.76,.14,2.62,paint)
   for(const s of [-1,1]){
    box(car,s*.66,.85,2.23,.51,.22,.04,0x6d2121)
    brakeLights.push(box(car,s*.66,.85,2.26,.51,.22,.04,0xff3017,true))
    box(car,s*.66,.85,-2.23,.51,.24,.04,0xfff6bd,true)
    for(const z of [-1.46,1.46])oval(car,s*.896,.39,z,.16,.39,.39,dark)
   }
   moving.push(o=>{
    const p=members(o)[i];car.position.set(p.x,elevation(p.x,p.z),p.z);car.rotation.y=-p.h
    car.visible=!p.away
    for(const light of brakeLights)light.visible=k==='brake'?o.t>0:k==='fog'||k==='queue'&&o.t<6+i*2
   })
  }
  if(k==='parking')for(const z of [-4.8,4.8])plank(3.6,.072,z,2.5,.05,.16,amber)
 }
 return o=>{base.position.set(o.x,elevation(o.x,o.z),o.z);base.rotation.y=-o.h;for(const move of moving)move(o)}
}
// Small groups live along the verge. Only incident animals enter the traffic model.
const yards=[]
for(const [id,start,end] of [
 ['EW',1480,2210],['WE',45,189],['WE',3190,3420],['WP',35,312],
 ['PM',34,370],['ML',32,375],['MS',33,360],['SF',32,381],['LF',32,360],['PN',38,261]
]){
 const edge=edges[id]
 for(let s=start,i=0;s<=end;s+=57,i++){
  const nearHome=id==='EW'&&i===7
  const side=nearHome||(i+id.charCodeAt(1))%2?1:-1
  // Vary spacing while keeping the first garden visible from the driveway.
  const u=nearHome?1862:s+8*Math.sin(i*17+start)
  const nest=(i+id.charCodeAt(0))%3===1
  yards.push({edge,u,side,anchor:point(edge,u),phase:yards.length*2.42,
   squirrels:i%3===0?2:1,ducks:nearHome?5:nest?3+i%3:0})
 }
}

export function neighbors(g,view,draw){
 if(g.life.practice||g.hour<5.5||g.hour>=20.5)return
 for(const y of yards){
  if(dist(y.anchor,view)>73)continue
  const t=g.elapsed,phase=y.phase+g.seed*5
  for(let i=0;i<y.squirrels;i++){
   const f=(t*.88+phase+i*4.1),run=Math.tanh(Math.sin(f)*3)
   const moving=Math.abs(run)<.946
   const p=point(y.edge,y.u+run*2.15+i*3.5,y.side*(5.21+.18*Math.cos(f*2)))
   p.h+=Math.cos(f)<0?Math.PI:0
   const danger=g.folks.some(a=>a.activity==='dogwalk'&&!a.away&&dist(a,p)<4)
   draw('squirrel',0,{...shift(p,danger?y.side*1.42:0),phase:f*19,moving:danger||moving,graze:!danger&&!moving,scale:1.21})
  }
  for(let i=0;i<y.ducks;i++){
   // Ducklings trace the adult's path with a short delay and a straggler.
   const f=(t-i*.82-(i===y.ducks-1?.72:0))*.205+phase
   const p=point(y.edge,y.u+8+4.3*Math.sin(f),-y.side*(5.45+.39*Math.cos(f)))
   p.h+=Math.atan2(y.side*.39*Math.sin(f),4.3*Math.cos(f))
   draw('duck',i?1:0,{...p,phase:f*39,moving:Math.abs(Math.cos(f))>.1,scale:i?.71:1.12})
  }
 }
}
export function vergeLife(g,view,draw){
 if(g.life.practice)return
 if(g.life.days)return animalsNear(g,view,draw)
 const t=g.elapsed,night=g.hour<5.6||g.hour>19.9
 function emit(id,u,d,k,i,extra={}){
  const p=point(edges[id],u,d)
  if(dist(p,view)<110)draw(k,i,{...p,scale:1,moving:false,phase:t*8+i,...extra})
 }
 for(let u=80;u<680;u+=60){
  const bin=point(edges.WA,u+4,7)
  if(dist(bin,view)>110)continue
  if(night)emit('WA',u+3,7,'raccoon',0,{graze:Math.sin(t*2)>0})
  else emit('WA',u+5+Math.sin(t*.42)*2,-7.5,'cat',0,{moving:true,h:bin.h+(Math.cos(t*.42)<0?Math.PI:0)})
  const alarm=clamp(1-dist(bin,view)/29+(g.life.horn?1:0),0,1)
  for(let i=0;i<2;i++){
   const climb=i===0?clamp((alarm-.26)*2,0,1):0
   emit('WA',u-6+i*2+2*Math.sin(t*1.8)*(1-alarm),5.57+2*alarm,'squirrel',0,{moving:alarm<.4,graze:alarm<.2,lift:climb*3,climb:climb*1.45,scale:1.35})
  }
 }
 for(let u=60;u<720;u+=90){
  if(Math.abs(u-345)<30)continue
  const alarm=clamp((25-dist(view,point(edges.AB,u,13)))/13+(g.life.horn?.65:0),0,1)
  for(let i=0;i<6;i++){
   const f=t*.24-i*.32
   emit('AB',u+6*Math.sin(f),14+Math.cos(f)*2+alarm*6,'duck',i?1:0,{flight:i?0:alarm,lift:-.16+(i?0:alarm*.37),h:edges.AB.road.heading+Math.atan2(-2*Math.sin(f),6*Math.cos(f)),moving:true,scale:i?.67:1.19})
  }
 }
 for(const u of [124,367,770,1035]){
  const p=point(edges.BC,u,-8),flight=clamp((35-dist(view,p))/19+(g.life.horn?.5:0),0,1)
  for(let i=0;i<2;i++)emit('BC',u+i*2,-8-flight*12,'deer',i,{h:p.h-1.57,moving:flight>0&&flight<1,graze:!flight,scale:i?.72:1})
 }
 for(let u=100;u<1600;u+=90)for(let i=0;i<4;i++)emit('GI',u+i*4,(-1)**i*(10+i*2),'cow',i,{graze:true,h:i*1.91})
}
function flock(scene){
 const birds=Array.from({length:12},()=>{
  const root=group(scene)
  oval(root,0,0,0,.09,.117,.21,0x262932)
  oval(root,0,.107,-.15,.071,.082,.092,0x292836)
  oval(root,0,.106,-.239,.039,.028,.063,amber)
  const wings=[-1,1].map(s=>oval(root,s*.165,.04,0,.19,.023,.106,0x38424a))
  return {root,wings}
 })
 return (g,view)=>birds.forEach(({root,wings},i)=>{
  const u=230+Math.floor(i/4)*150+i%4*1.5,p=point(edges.WA,u,-5.43)
  root.visible=!g.life.practice&&dist(p,view)<100
  if(!root.visible)return
  const amount=clamp((28-dist(p,view))/18+(g.life.horn?.42:0),0,1)
  const a=shift(p,amount*(13+i),i*amount)
  root.position.set(a.x,6.56+amount*(4+i%4),a.z)
  wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(amount?.8*Math.sin(g.elapsed*16+i):-1.32))
 })
}
export function wildlife(scene){
 const visible=[]
 const pool=[],garden={},updateBirds=flock(scene)
 return (g,cam)=>{
  const count={}
  visible.length=0
  updateBirds(g,cam)
  function draw(k,i,p){
   visible.push({kind:k,p})
   const key=k+i
   garden[key]??=[];count[key]??=0
   const slot=count[key]++
   if(!garden[key][slot]){
    const root=group(scene)
    garden[key].push({root,move:creature(root,k,i)})
   }
   const model=garden[key][slot]
   model.root.visible=true;model.move(p,g.elapsed)
  }
  neighbors(g,cam,draw);vergeLife(g,cam,draw)
  for(const key in garden)for(let i=count[key]||0;i<garden[key].length;i++)garden[key][i].root.visible=false
  for(const entry of pool)entry.root.visible=false
  for(const o of g.life.encounters){
   if(o.kind==='crosswalk'||(o.clear&&o.kind!=='rail')||dist(cam,o)>174)continue
   let entry=pool.find(a=>a.k===o.kind&&!a.root.visible)
   if(!entry){
    const root=group(scene)
    entry={root,k:o.kind,draw:obstacle(root,o.kind)};pool.push(entry)
   }
   entry.root.visible=true;entry.draw(o,g.elapsed)
   if(animals[o.kind])for(const p of members(o))visible.push({kind:o.kind,p})
  }
  return visible
 }
}

export function countryside(scene){
 const field=group(scene,735,0,-310)
 const cows=[]
 for(const side of [-1,1]){
  for(let i=-6;i<=6;i++)box(field,i*7,.72,side*6.8,.22,1.44,.24,0x7e5938)
  for(const h of [.53,1.17])box(field,0,h,side*6.8,84,.125,.12,0xb59561)
 }
 for(let i=0;i<5;i++)cows.push(creature(field,'cow',i))
 const tractor=group(field)
 box(tractor,0,1.1,0,1.87,1.35,3.5,0x2c6d39)
 box(tractor,0,2.18,.68,1.69,1.52,1.58,0x344754)
 box(tractor,0,3,.68,2.04,.17,1.95,0xf4bc2a)
 for(const side of [-1,1])for(const z of [-1.15,1.09]){
  const r=z<0?.55:.95
  oval(tractor,side,r,z,.45,r,r,dark);oval(tractor,side*1.3,r,z,.19,r*.56,r*.56,amber)
 }
 const birds=Array.from({length:8},(_,i)=>{
  const bird=group(scene)
  for(const s of [-1,1])oval(bird,s*.27,0,0,.34,.031,.095,0x313432)
  return bird
 })
 const creek=group(scene)
 const p=point(edges.WE,2190-510)
 creek.position.set(p.x,elevation(p.x,p.z),p.z);creek.rotation.y=-p.h
 for(let i=0;i<22;i++)box(creek,0,-.36,Math.sin(i*64)*18,1+i%4,.02,.094,0x9ec8be)
 const mill=group(field,96,0,25)
 box(mill,0,7,0,.64,14,.63,0x655b49)
 const blades=group(mill,0,13,-.65)
 for(let j=0;j<6;j++){
  const arm=group(blades);arm.rotation.z=j*Math.PI/3
  box(arm,0,2.26,0,.44,4.51,.13,0xe8dabb)
 }
 return (g,view)=>{
  const t=g.elapsed
  field.visible=dist(field.position,view)<255
  if(field.visible){
   blades.rotation.z=t*.39
   tractor.position.set(29*Math.sin(t*.077),0,-19);tractor.rotation.y=Math.cos(t*.077)>0?-1.57:1.57
   cows.forEach((move,i)=>move({x:i*14-30,z:-10-3*Math.sin(i*2),h:i*2.55+.21*Math.sin(t*.4),scale:1,phase:0},t+i))
  }
  birds.forEach((b,i)=>{
   const d=t*.22+i*.15
   b.position.set(40+Math.cos(d)*73,15+Math.sin(i*7)*4,419+Math.sin(d)*48)
   b.visible=dist(view,b.position)<198
   b.rotation.y=d
   b.children.forEach((wing,k)=>wing.rotation.z=(k?1:-1)*.63*Math.sin(t*8+i))
  })
  creek.visible=dist(view,p)<115
  if(creek.visible)creek.children.forEach((m,i)=>m.position.x=((i*13+t*2)%66)-33)
 }
}
