import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {elevation} from './living.mjs'

// Each joint gets one vertex-painted mesh. Clones share the geometry, never the pose.
const prototypes=new Map(), paint=new T.MeshLambertMaterial({vertexColors:true})
const ink=0x251e23, ivory=0xffedc9, white=0xfff8e5, rose=0xdc8b78, sides=[-1,1]
const V=(...p)=>new T.Vector3(...p)
function joint(parent,name,x=0,y=0,z=0){
 const g=new T.Group()
 g.name=name;g.position.set(x,y,z);parent.add(g)
 return g
}
export function sculpt(parent){
 const xyz=[],rgb=[],indices=[]
 // Sweep elliptical sections along a spine. Keep the transverse axis continuous around bends.
 function sweep(color,path,n=10){
  let across=V(1,0,0)
  const c=new T.Color(color)
  for(let i=0;i<path.length;i++){
   const [x,y,z,w,h=w]=path[i],origin=V(x,y,z)
   const dir=V(...path[Math.min(i+1,path.length-1)]).sub(V(...path[Math.max(0,i-1)])).normalize()
   // A flat cap repeats its center. Use the segment direction at its endpoints.
   if(!dir.lengthSq())dir.subVectors(V(...path.at(-1)),V(...path[0])).normalize()
   if(Math.abs(across.dot(dir))>.99)across=V(0,1,0)
   const up=dir.clone().cross(across).normalize()
   across=up.clone().cross(dir)
   const start=xyz.length/3
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,u=Math.cos(a),v=Math.sin(a)
    const p=origin.clone().addScaledVector(across,w*u).addScaledVector(up,h*v)
    const light=.92+.16*(across.y*u+up.y*v)
    xyz.push(p.x,p.y,p.z);rgb.push(c.r*light,c.g*light,c.b*light)
    if(i){
     const b=start+j,d=start+(j+1)%n
     indices.push(b-n,d-n,b,b,d-n,d)
    }
   }
  }
 }
 function oval(color,x,y,z,w,h,d,tilt=0,n=10){
  const rings=[]
  for(let i=0;i<=6;i++){
   const a=i*Math.PI/6,r=Math.sin(a),q=-Math.cos(a)*d
   rings.push([x,y-q*Math.sin(tilt),z+q*Math.cos(tilt),w*r,h*r])
  }
  sweep(color,rings,n)
 }
 function taper(color,a,b,r,q=0,n=8){
  sweep(color,[[...a,0],[...a,r],[...b,q],[...b,0]],n)
 }
 function finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const m=new T.Mesh(geo,paint);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 return {oval,sweep,taper,finish}
}

function eyes(head,x,y,z,r){
 for(const s of sides){
  head.oval(ink,s*x,y,z,r*.85,r,r*.92)
  head.oval(white,s*(x+r*.61),y+r*.38,z-r*.52,r*.25,r*.25,r*.23,0,6)
 }
}
function mallard(body,young){
 const b=sculpt(body),head=joint(body,'head',0,.304,-.15),f=sculpt(head)
 const back=young?0x805031:0x645447,down=young?0xffce56:0xc1b9a7,bill=young?0xe27c2a:0xffc327
 b.sweep(down,[[0,.28,-.28,0],[0,.25,-.22,.11,.13],[0,.235,-.08,.153,.155],[0,.23,.09,.15,.13],[0,.26,.25,.087,.068],[0,.315,.37,0]],14)
 b.oval(back,0,.315,.092,.125,.071,.202,-.09)
 b.oval(young?down:0x893c24,0,.269,-.155,.133,.149,.124)
 b.taper(young?back:ink,[0,.31,.235],[0,.365,.393],.064)
 b.finish()
 const hood=young?down:0x095346
 f.sweep(hood,[[0,-.04,0,0],[0,.021,0,.091],[0,.139,-.045,.079],[0,.18,-.045,0]])
 if(!young)f.taper(white,[0,.064,-.015],[0,.088,-.024],.087,.084)
 f.oval(hood,0,.175,-.053,.116,.122,.132)
 f.oval(young?back:0x087363,0,.228,-.047,.104,.076,.113)
 f.sweep(bill,[[0,.166,-.12,0],[0,.157,-.15,.057,.035],[0,.132,-.255,.065,.018],[0,.128,-.287,0]])
 for(const s of sides){
  if(young)f.oval(back,s*.098,.175,-.021,.021,.022,.093,-.08)
  f.oval(back,s*.024,.168,-.199,.008,.005,.013)
  const wing=sculpt(joint(body,'wing'+s,s*.118,.292,-.06))
  wing.oval(young?back:0x82776a,0,0,.12,.049,.094,.191,-.06)
  for(let i=0;i<5;i++){
   wing.oval(young?0xa96930:i===2?0x28599e:i===3?white:back,s*.033,-.051+i*.023,.133+i*.013,.021,.019,.127+i*.005,-.11)
  }
  if(!young)for(let k=0;k<8;k++){
   const a=k*.012
   wing.taper(k%2?0xa49178:0x514337,[s*.046,.035-a,.055],[s*.033,.016-a,.213-a*.4],.007,.002,5)
  }
  wing.finish()
  const leg=sculpt(joint(body,'leg'+s,s*.059,.146,0))
  leg.taper(0xe87318,[0,0,0],[0,-.119,.025],.017,.014)
  leg.sweep(0xff891c,[[0,-.119,.055,0],[0,-.123,.022,.022,.021],[0,-.127,-.089,.056,.014],[0,-.129,-.102,0]])
  leg.finish()
 }
 eyes(f,.094,.189,-.122,.021);f.finish()
}

function pond(body,frog){
 const b=sculpt(body),f=sculpt(joint(body,'head',0,.134,-.16))
 const skin=frog?0x86b438:0x627438
 b.oval(frog?skin:0x544126,0,.132,0,.194,.133,.246)
 b.oval(0xe8be68,0,.088,0,.197,.058,.242)
 if(!frog)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
  b.oval((i+j)%2?0x86602f:0x9e7839,i*.103,.26-.036*(i*i+j*j),j*.125,.069,.021,.083,0,6)
 f.oval(skin,0,.028,-.047,.128,.083,.13)
 f.oval(ivory,0,-.013,-.085,.117,.051,.104)
 for(const s of sides){
  f.oval(skin,s*.077,.092,-.095,.052,.05,.06)
  f.oval(0xf5b627,s*.088,.101,-.12,.043,.04,.041)
  for(const a of sides){
   b.oval(skin,s*.154,.074,a*.127,.065,.056,.104)
   b.oval(skin,s*.191,.035,a*.148,.052,.029,.086)
  }
 }
 eyes(f,.099,.105,-.149,.026);f.finish();b.finish()
}

// Shoulder height, trunk half-length, rib depth, neck rise, head scale, coat.
const builds={
 deer:[1.04,.72,.307,.47,1,0xb36b3a],cow:[1,.98,.48,.16,1.46,0xf4ead4],
 dog:[.41,.479,.213,.154,1,0xbe6631],cat:[.37,.438,.181,.133,.88,0xd48032],
 squirrel:[.312,.416,.212,.132,.95,0xb95220],rabbit:[.291,.383,.223,.112,.97,0x997052],
 raccoon:[.35,.484,.247,.057,1,0x736a60],opossum:[.33,.482,.219,.031,.93,0x928c87],
 armadillo:[.282,.48,.222,-.022,.78,0x8b7261]
}
function mammal(body,k,index){
 const deer=k==='deer',cow=k==='cow',dog=k==='dog',cat=k==='cat',red=k==='squirrel'
 const bunny=k==='rabbit',mask=k==='raccoon',pink=k==='opossum',shell=k==='armadillo'
 const [y,l,r,rise,size,base]=builds[k]
 const coat=dog?[0xc16a30,0x49322b,0xdb9f56,0x94452a][index%4]:base
 const shade=new T.Color(coat).multiplyScalar(.56).getHex(),bib=pink?0xcac3b8:ivory
 const b=sculpt(body),neck=joint(body,'neck',0,y,-.68*l),n=sculpt(neck)
 const reach=deer?.38:cow?.345:.22
 const head=joint(neck,'head',0,rise,-reach),f=sculpt(head)
 head.scale.setScalar(size)
 b.sweep(coat,[[0,y,-l,0],[0,y,-.84*l,r*.61,r*.8],[0,y,-.55*l,r*.82,r],[0,y,.07*l,r*.81,r*.91],[0,y+.03,.55*l,r*.88,r],[0,y+.03,.88*l,r*.62,r*.77],[0,y,l,0]],14)
 b.oval(bib,0,y-r*.49,-.085*l,r*.69,r*.51,l*.78,.025)
 b.oval(coat,0,y,-.65*l,r*.79,r*.97,l*.39)
 n.sweep(coat,[[0,-r*.5,.09,0],[0,0,0,r*.76],[0,rise*.61,-reach*.56,size*.147],[0,rise,-reach,size*.124],[0,rise+.045,-reach,0]])
 n.oval(bib,0,rise*.46-.054,-reach*.64,size*.118,size*.105,Math.hypot(rise,reach)*.55,Math.atan2(rise,reach))
 if(dog){
  n.taper(0xb71922,[0,.06,-.066],[0,.111,-.143],.184,.173)
  n.oval(0xffbd39,0,-.078,-.211,.043,.047,.018)
 }
 // Short guard hairs break up the outline without adding draw calls or random poses.
 if(red||dog||deer||bunny||mask)for(let j=0;j<96;j++){
  const u=Math.sin(j*13.171)*.69,t=j*2.39996
  const k=Math.sqrt(1-u*u),x=r*.795*Math.sin(t)*k,h=r*.94*Math.cos(t)*k
  const z=l*u,dy=y+h+.027*Math.max(0,u),color=j%3?coat:shade
  b.taper(color,[x*.89,dy-.09*h,z],[x*1.09,dy+.08*h,z+l*.16],r*.067,.0004,4)
 }
 if(shell)for(let i=-4;i<=4;i++){
  const a=Math.sqrt(1-(i/5)**2)
  b.oval(i%2?0x635047:0x927864,0,y+.048,i*.095,.246*a,.252*a,.083)
 }
 const snout=deer?.381:cow?.291:dog?.302:pink||shell?.364:mask?.271:.201
 const face=pink?ivory:coat
 f.oval(face,0,.021,0,.164,.168,.181)
 f.oval(cow?rose:ivory,0,-.063,-snout*.53,cow?.158:.124,.086,snout*.54)
 if(!cow)f.taper(face,[0,.03,-.062],[0,-.042,-snout+.015],.116,cat||bunny?.045:.056)
 f.oval(pink||bunny||cat?rose:cow?0xefaa91:ink,0,-.04,-snout,cow?.144:dog?.063:.044,cow?.077:.034,.034)
 for(const s of sides){
  if(cow)f.oval(ink,.083*s,-.04,-snout-.024,.019,.025,.013)
  if(mask){
   f.oval(white,.114*s,.065,-.112,.064,.072,.077)
   f.oval(ink,.119*s,.016,-.123,.068,.068,.082)
  }
  if(red||bunny||cat||dog)f.oval(ivory,s*.092,-.052,-.108,.067,.067,.075)
  if(dog||deer)f.oval(ivory,s*.118,.085,-.112,.03,.015,.046,-.32)
  const ear=sculpt(joint(head,'ear'+s,.101*s,.123,.034))
  const droop=dog&&index%2===0
  const ex=s*(cow?.174:deer?.125:droop?.093:.059),ey=bunny?.391:deer?.24:cow?.071:droop?-.236:red?.129:.157
  const ez=bunny?.106:droop?-.068:.042
  const outer=dog||pink?ink:shade
  ear.sweep(outer,[[0,0,0,0],[ex*.31,ey*.24,0,.069,.057],[ex*.8,ey*.75,ez*.6,cat?.031:.064,.039],[ex,ey,ez,0]],8)
  if(!droop)ear.taper(pink?rose:deer?ivory:0xde9374,[ex*.41,ey*.27,-.044],[ex*.94,ey*.88,ez-.032],.04,.008,6)
  ear.finish()
  if(cat||red||bunny||pink)for(let i=-1;i<=1;i++)f.taper(white,[s*.089,-.048,-.161],[s*.248,-.039+i*.035,-.193],.004)
  if(deer&&index)for(let i=0;i<12;i++){
   const z=i*.065-.36
   b.oval(ivory,s*(.236-.019*(i%2)),y+.096+.055*(i%2),z,.023,.024,.029,0,6)
  }
  if(cow||dog&&index%3===0)for(let i=0;i<3;i++)
   b.oval(cow?ink:shade,s*r*.722,y+.08*Math.sin(i*4),l*(i-1)*.51,r*.174,r*(.49+.14*i),l*.225)
  if(cat)for(let j=-1;j<=1;j++)b.taper(shade,[s*.121,y+.109,j*.139],[s*.151,y-.017,j*.139+.054],.036,.011)
  for(const a of sides){
   const hip=joint(body,'hip'+s+','+a,s*r*.53,y,a*l*.584),upper=sculpt(hip)
   const bend=a*(deer?.107:y*.19),foot=joint(hip,'knee',0,-y*.49,-bend),lower=sculpt(foot)
   const thick=r*(a>0?.47:.35),radius=cow?.069:deer?.038:.032
   upper.oval(coat,0,-y*.133,-bend*.32,thick,y*.29+r*.17,thick*1.21,-Math.atan2(bend,y*.49))
   upper.taper(coat,[0,-.05,0],[0,-y*.49,-bend],thick*.86,radius*1.31)
   lower.taper(coat,[0,.017,0],[0,-y*.229,bend*1.28],radius*1.38,radius)
   lower.taper(deer?shade:coat,[0,-y*.21,bend*1.24],[0,-y*.47,bend],radius,radius*.82)
   lower.oval(deer||cow||mask||pink?ink:ivory,0,-y*.51+radius*.74,bend-.024,radius*1.39,radius*.99,bunny&&a>0?.139:radius*1.97)
   upper.finish();lower.finish()
  }
 }
 eyes(f,mask?.147:.129,.045,mask?-.161:-.106,red||bunny?.039:.032)
 f.finish();b.finish();n.finish()
 const tail=sculpt(joint(body,'tail',0,y+.069,l*.829))
 if(red){
  tail.sweep(coat,[[0,0,0,0],[0,.054,.131,.092],[0,.274,.261,.141,.159],[0,.542,.24,.16,.194],[0,.716,.088,.151,.178],[0,.727,-.116,.109,.126],[0,.65,-.21,.063,.069],[0,.575,-.242,0]],12)
  tail.sweep(0xf6923d,[[0,.161,.343,0],[0,.443,.397,.078],[0,.729,.274,.105],[0,.861,.012,.075],[0,.797,-.131,.032],[0,.751,-.165,0]])
 }else if(bunny)tail.oval(white,0,.038,.081,.106,.117,.115)
 else if(deer)tail.taper(ivory,[0,.006,.023],[0,.187,.203],.097,.015)
 else if(cow){
  tail.taper(coat,[0,0,0],[0,-.708,.192],.046,.024)
  tail.oval(ink,0,-.739,.19,.052,.136,.061)
 }else{
  const path=i=>[0,cat?.71*Math.sin(i*.236):dog?.32*Math.sin(i*.27):-.197*Math.sin(i*.25),cat?.051+i*.028:i*(dog?.063:.077)]
  for(let i=0;i<9;i++){
   const width=mask?.115:cat?.053:dog?.076:pink?.034:.079
   const radius=j=>width*(1-(shell||pink?.088:.005)*j)
   tail.taper(mask&&i%2||cat&&i%3===2?ink:pink?rose:dog&&i>6?ivory:coat,path(i),path(i+1),radius(i),i===8?.004:radius(i+1))
  }
 }
 tail.finish()
}

export function creature(parent,k,index=0){
 const duck=k==='duck',pondLife=k==='frog'||k==='turtle',red=k==='squirrel',deer=k==='deer',dog=k==='dog'
 const key=k+((duck||deer)?Number(index>0):dog?index%12:0)
 if(!prototypes.has(key)){
  const model=new T.Group(),body=joint(model,'body')
  model.name=k
  if(duck)mallard(body,index>0)
  else if(pondLife)pond(body,k==='frog')
  else mammal(body,k,index)
  prototypes.set(key,model)
 }
 const root=prototypes.get(key).clone()
 parent.add(root)
 const find=name=>root.getObjectByName(name)
 const body=find('body'),head=find('head'),tail=find('tail'),neck=find('neck')
 const wings=sides.map(s=>find('wing'+s)),ears=sides.map(s=>find('ear'+s))
 const legs=[]
 if(!pondLife)for(const s of sides)for(const a of duck?[0]:sides){
  const hip=find(a?'hip'+s+','+a:'leg'+s)
  legs.push({s,a,hip,knee:hip.getObjectByName('knee')})
 }
 const size=duck||pondLife||dog||deer||k==='cow'?1:red?.44:.68
 const bound=red||deer||k==='rabbit'
 return (p,t)=>{
  const phase=p.phase??t*10,wave=p.moving?Math.sin(phase):0,flight=p.flight||0
  const idle=t*2.4+index*1.71+p.x*.026
  const graze=p.graze??(k==='cow'&&!p.moving)
  root.scale.setScalar((p.scale??1)*size)
  root.position.set(p.x,elevation(p.x,p.z)+.012+(p.lift||0),p.z)
  root.rotation.set(p.climb||0,-p.h,0,'YXZ')
  if(p.flightPose){
   const {roll,pitch}=p.flightPose
   // Pivot about the torso instead of swinging the feet around a point on the road.
   const center=(builds[k]?.[0]??.24)*root.scale.y
   root.rotation.set(pitch,-p.h,roll,'YXZ')
   root.position.add(V(0,-center,0).applyQuaternion(root.quaternion))
   root.position.y+=center*(1-.44*Math.sin(roll)**2)
  }
  body.position.y=pondLife?(k==='frog'&&p.moving?.16*Math.abs(Math.sin(t*9)):0)
    :bound?(1+wave)*(p.moving?(deer?.087:.045):0):Math.abs(wave)*.023
  body.rotation.x=p.state==='dive'?-.92:p.state==='sleep'?-.22:bound?.077*wave:0
  body.rotation.z=duck?wave*.122:0
  head.rotation.y=p.state==='sleep'?2.42:p.moving?.036*wave:.54*Math.sin(idle*.71)
  head.rotation.x=duck?.116*wave+.052*Math.sin(idle):graze?-.34:.065*Math.sin(idle)
  if(pondLife)return
  if(duck)wings.forEach((w,i)=>{
   const s=sides[i]
   w.rotation.y=s*flight*1.46
   w.rotation.z=s*flight*Math.sin(t*19)
   w.scale.z=1+flight*.66
  })
  else{
   neck.rotation.x=graze?(deer?-1.69:k==='cow'?-1.33:-.79)+.066*Math.sin(idle*2):.073*wave+.041*Math.sin(idle)
   tail.rotation.y=(dog?.61:.21)*Math.sin(t*(dog?11:3)+index)
   tail.rotation.x=red?(p.moving?.67+.29*wave:.12*Math.sin(idle)):deer&&!p.moving?1.42:.12*wave
   ears.forEach((ear,i)=>ear.rotation.x=(dog?.36:.12)*wave+.32*Math.pow(Math.max(0,Math.cos(idle*2.9+i)),12))
  }
  for(const {s,a,hip,knee} of legs){
   const stride=phase+(bound?(a>0?Math.PI:0)+s*.29:(s*(a||1)>0?Math.PI:0))
   const swing=p.moving?(bound?Math.cos(stride):Math.sin(stride)):0
   const fold=p.moving?Math.max(0,bound?wave:Math.cos(stride)):0
   hip.rotation.x=(duck?.56:bound?.77:.54)*swing-a*.31*fold-flight*.91
   if(knee)knee.rotation.x=a*.94*fold
  }
 }
}
