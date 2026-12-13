import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {elevation} from './living.mjs'
import {cast} from './cartoon.mjs'
import {creature} from './wild.mjs'

function placard(group,word,color,w=1.3,h=1.3,y=2.25){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256
 const c=canvas.getContext('2d')
 c.fillStyle=color;c.strokeStyle='#fff';c.lineWidth=9;c.beginPath()
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;c.lineTo(128+121*Math.cos(a),128+121*Math.sin(a))}
 c.closePath();c.fill();c.stroke()
 c.fillStyle='#fff';c.font='900 '+(word.length>1?62:153)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(word,128,132,202)
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,side:T.DoubleSide}))
 mesh.position.y=y;group.add(mesh);return mesh
}

export function animalHop(g,b){
 const fx=g.life?.impact,a=fx?.animal
 if(!a||fx.species!==b.type||g[a.group]?.[a.index]!==b)return 0
 const age=g.elapsed-fx.at
 if(age<0||age>=1.16||Math.hypot(b.x-a.x,b.z-a.z)>1+age*10)return 0
 return age/1.16
}
export function trainingView(scene,block,car,residents){
 const pools=new Map(),people=residents(scene,block,true)
 function make(b){
  const root=new T.Group(),type=b.type
  scene.add(root)
  const box=(...args)=>block(root,...args)
  const shape=(geo,color,x,y,z)=>{
   const m=new T.Mesh(geo,new T.MeshLambertMaterial({color}));root.add(m);m.position.set(x,y,z);return m
  }
  let animate=()=>{}
  if(type==='car'){
   const a=car(null,b.rescue?22:b.bus?13:b.tall?7:0,b.paint)
   const reverseLamps=[-1,1].map(side=>box(side*.47,.86,2.25,.22,.18,.04,0xfffff1,true))
   root.add(a)
   if(b.paint&&a.userData.body){
    a.userData.body.material.color.set(b.paint)
    a.userData.roof.material.color.set(b.paint)
   }
   const driver=shape(new T.SphereGeometry(.155,12,8),0x985e43,-.41,1.38,-1.2)
   const passenger=shape(new T.SphereGeometry(.145,10,7),0xcca080,.41,1.36,-1.19)
   const hair=shape(new T.SphereGeometry(.157,10,7),0x382b24,-.41,1.46,-1.18)
   const nose=shape(new T.SphereGeometry(.042,6,5),0xb16e51,0,0,0)
   driver.add(nose);nose.position.set(0,-.018,-.145)
   const reflection=box(0,.002,3.84,1.7,.014,3.4,0xff3218,true)
   reflection.material.transparent=true;reflection.material.opacity=.23
   const phone=box(-.43,1.17,-1.32,.14,.22,.035,0x98ebff,true)
   const hand=box(-1.04,1.5,-1.15,.1,.55,.13,0xd59668)
   const hatch=box(0,2.02,2.46,1.85,.09,1.08,0x334451)
   const door=new T.Group();door.position.set(-.98,0,-1.21);root.add(door)
   block(door,0,.92,.61,.1,1.12,1.22,0xe5cf86)
   const truck=box(0,1.01,1.05,2,.35,2.42,0x824737)
   const stop=box(0,1.59,1.6,1.22,.15,.12,0xff1c11,true)
   const indicator=box(-.95,1.05,2.23,.28,.14,.08,0xffb70e,true)
   animate=(p,t)=>{
    hand.visible=!!p.wave;hand.rotation.z=.65*Math.sin(t*6)
    hatch.visible=!!p.loading
    driver.visible=!p.parked&&(p.dip!=null||!!p.w)
    driver.rotation.y=p.indicator?-.55*p.indicator:Math.sin(t*1.5)*.3
    hair.visible=!p.parked&&!!p.w;passenger.visible=!p.parked&&!!p.w&&p.paint===0xe6c87f
    reflection.visible=!!p.braking&&!!p.wet
    a.userData.head?.forEach(m=>m.scale.x=(a.userData.lampWidth||.42)*(p.flash?2:1))
    a.userData.blinkers?.forEach((m,i)=>m.visible=p.indicator===i*2-1&&Math.sin(t*10)>0)
    driver.position.y=1.38-.19*(p.dip||0)
    driver.position.z=-1.2-.08*(p.dip||0)
    phone.visible=p.dip>.15
    a.userData.lights?.forEach((m,i)=>m.visible=Math.floor(t*8)%2===i)
    door.visible=!!p.door;door.rotation.y=-(p.door||0)*1.33;truck.visible=!!p.truck
    stop.visible=!!p.braking;stop.position.y=p.beacon?2.16:1.54
    indicator.visible=!!p.indicator&&Math.sin(t*10)>0
    reverseLamps.forEach(lamp=>lamp.visible=!!p.reverse)
    a.userData.brakes.forEach(m=>m.material.color.set(p.braking?0xff1900:0x791619))
    a.userData.front.forEach(m=>m.rotation.y=-(p.steer||0))
   }
  }else if(type==='motorcycle'){
   for(const side of [-1,1])shape(new T.TorusGeometry(.3,.095,7,16),0x1e2124,0,.38,side*.79).rotation.y=1.57
   box(0,.67,0,.54,.44,1.61,0xca4421)
   box(0,1.21,0,.49,.76,.42,0x253844).rotation.x=-.23
   shape(new T.SphereGeometry(.235,10,8),0xffdd65,0,1.72,-.16)
   box(0,.87,-.9,.27,.22,.11,0xffffde,true)
   const brake=box(0,.81,.92,.33,.16,.11,0xcc2411,true)
   animate=p=>brake.material.color.set(p.braking?0xff3622:0x962913)
  }else if(type==='limit'){
   box(0,1.21,0,.12,2.42,.12,0x686860)
   placard(root,String(b.speed),'#273843',1.78,1.78,2.52)
  }else if(type==='yield'){
   box(0,1.17,0,.09,2.34,.09,0x676963)
   placard(root,'YIELD','#ae2918',1.4,1.4)
  }else if(type==='yard'){
   const side=Math.sign(b.variant===1?-1:1)
   for(let i=-4;i<=4;i++)if(i!==0)box(0,.44,i*.69,.12,.85,.48,[0xb78256,0xf4edd4,0x406e5b][b.variant])
   box(0,.63,0,.08,.08,6.5,0x88593b)
   box(side*.24,1,2,.13,2,.13,0x463a30)
   const lamp=box(side*.24,2,2,.35,.47,.35,0xffc86a,true)
   animate=p=>lamp.material.color.set(p.night?0xffdb86:0xb19b76)
  }else if(type==='cat'||Object.hasOwn(cast,type)){
   const move=creature(root,type,b.small?1:0)
   const leash=box(0,.62,0,.035,.035,1,0xd32e12)
   animate=(p,t)=>{
    move({x:0,z:0,h:0,scale:p.small?.65:1,moving:true,phase:p.phase,hop:p.hop,flight:p.hop?1:0},t)
    leash.visible=!!p.leash;leash.scale.z=p.leash||0;leash.position.z=leash.scale.z*.5;leash.position.x=.5
    leash.rotation.y=-Math.atan2(1,Math.max(.01,p.leash||0));leash.scale.z=Math.hypot(1,p.leash||0)
   }
  }else if(type==='ball'){
   shape(new T.SphereGeometry(.22,15,10),0xff2815,0,0,0)
   shape(new T.TorusGeometry(.217,.016,5,22),0xfffcd9,0,0,0)
   animate=(_,t)=>root.rotation.z=t*6
  }else if(type==='box'){
   box(0,0,0,1.42,1.21,1.28,0xb57937)
   for(const z of [-.66,.66])box(0,0,z,.16,1.19,.02,0xf4d090)
   animate=p=>root.rotation.x=p.tilt
  }else if(type==='lot'||type==='spur'){
   if(type==='spur'){
    box(0,.09,0,25,.05,9.5,0x535458)
    box(-1,.124,0,21,.01,.13,0xffbb29)
    box(5,.124,-2.18,.4,.01,4.21,0xffffff)
   }else{
    box(0,.09,0,25,.05,25,0x535458)
    for(let i=-3;i<=3;i++)box(1,.124,i*4,5,.01,.1,0xfff5db)
   }
  }else if(type==='barrier'){
   for(const x of [-.76,.76])box(x,.57,0,.15,1.14,.43,0x343842)
   for(let i=0;i<6;i++)box(-.83+i/3,.86,0,.334,.45,.18,i%2?0xff7324:0xfff5dc)
   box(0,1.19,0,.28,.18,.15,0xffb724)
  }else if(type==='patch'){
   box(0,.065,0,8.4,.02,168,0x383a3c)
   for(let j=-9;j<=9;j++)box(0,.081,j*9,.14,.01,4,0xffce48)
  }else if(type==='cone'){
   shape(new T.ConeGeometry(.31,1,12),0xff6514,0,.53,0);box(0,.07,0,.67,.12,.67,0x353637);box(0,.51,0,.33,.14,.33,0xffffff)
  }else if(type==='water'){
   const m=box(0,.1,0,2.28,.034,19,0x92afbd)
   m.material.transparent=true;m.material.opacity=.71
   animate=p=>m.visible=p.wet
  }else if(type==='keys'){
   shape(new T.TorusGeometry(.085,.022,6,10),0xffdd62,0,.04,0).rotation.x=Math.PI/2
   box(.12,.04,0,.19,.045,.08,0xeaeaea)
  }else if(type==='cart'){
   box(0,.49,0,.75,.045,1,0x879697)
   box(0,1,.54,.87,.078,.068,0xd84b25)
   for(const s of [-1,1]){
    box(.35*s,.88,0,.055,.08,1.04,0xe45025)
    box(.32*s,.21,0,.05,.06,.96,0x8b999d)
    box(.33*s,.59,.46,.05,.82,.05,0x899497)
    for(let j=-3;j<=3;j++)box(.354*s,.68,j*.15,.022,.38,.021,0xced5d6)
    for(const z of [-1,1]){
     box(.31*s,.32,z*.4,.038,.36,.037,0x8c9b9d)
     shape(new T.CylinderGeometry(.095,.095,.057,10),0x18272a,.31*s,.1,z*.4).rotation.z=1.57
    }
    box(0,.87,s*.49,.75,.055,.05,0xd44822)
    for(let j=-2;j<=2;j++)box(j*.14,.69,s*.49,.023,.38,.023,0xc4d2d4)
   }
  }else if(type==='tractor'){
   box(0,1.1,0,2,1.4,4,0x367f43);box(0,2.1,.96,1.86,1.45,1.83,0x283e47);box(0,2.9,.96,2,.16,2,0xffc344)
   for(const i of [-1,1])for(const j of [-1,1])shape(new T.CylinderGeometry(.84,.84,.55,16),0x171d1d,i*1.15,.84,j*1.29).rotation.z=1.57
  }else if(type==='train'){
   box(0,1.92,0,10.6,3.44,3.2,0x9c4523);box(0,2.51,0,10.66,.27,3.24,0xffc345)
   for(let i=-4;i<5;i++)box(i,1.9,1.61,.14,3.31,.08,0x68301b)
  }else if(type==='island'){
   shape(new T.CylinderGeometry(1,1,.25,24),0xffebbb,0,.18,0)
   placard(root,'↗','#22589c',1.2,1.2,1.05)
  }else if(type==='gate'){
   for(const z of [-.72,.72])box(-4.74,.092,-4+z,50,.064,.11,0x565556)
   box(0,1,0,.36,2,.5,0xffbb25)
   const arm=new T.Group();root.add(arm);arm.position.y=1.2
   for(let i=0;i<10;i++)block(arm,-.5-i,0,0,1,.21,.2,i%2?0xf23523:0xffffff)
   const light=box(0,2,0,.55,.51,.55,0xff2312,true)
   animate=(p,t)=>{arm.rotation.z=(p.down-1)*1.49;light.visible=p.red&&Math.sin(t*12)>0}
  }else if(type==='arrow'){
   const arrow=placard(root,'←','#119548',.94,.94,5.37)
   animate=p=>arrow.visible=p.green
  }else if(type==='lamp'){
   box(0,1.5,0,.18,3,.18,0x5d5654)
   const light=box(0,3,0,.72,.72,.72,0xff2119,true)
   animate=p=>light.material.color.set(p.red?0xff2119:0x0be76a)
  }else if(type==='stop'||type==='guard'||type==='worker'){
   box(0,1.16,0,.092,2.32,.092,0x676963)
   const stop=placard(root,'STOP','#be2118')
   animate=p=>{stop.visible=type==='stop'||!!p.raised;root.rotation.y=0-p.h+(p.turn||0)*(type==='guard'?1:0)}
  }
  return {root,animate}
 }
 return g=>{
  for(const pool of pools.values())for(const entry of pool)entry.root.visible=false
  const folks=[]
  const visible=[...(g.actors||[]),...(g.community||[])]
  for(const c of g.cars||[])if(c.motorcycle&&Math.hypot(g.x-c.x,g.z-c.z)<280)visible.push({...c,type:'motorcycle'})
  let resident=0,rider=10
  for(const b of visible){
   if(b.type==='panel')continue // geometry is attached to the van
   if(['person','guard','child','worker','bike'].includes(b.type)){
    if(b.type==='bike'?rider<14:resident<24)folks.push({...b,reflective:b.reflective&&(!g.life?.dark||Math.hypot(b.x-g.x,b.z-g.z)<(g.life.high?162:80)),activity:b.type,model:b.type==='bike'?rider++:resident++ + 14})
    if(!['worker','guard'].includes(b.type))continue
   }
   const key=b.type+(b.small?'_young':'')+(b.paint||b.speed||'')+(b.rescue?'rescue':'')+(b.variant??'')+(b.bus?'bus':b.tall?'van':'')
   if(!pools.has(key))pools.set(key,[])
   const pool=pools.get(key)
   let entry=pool.find(x=>!x.root.visible)
   if(!entry){entry=make(b);pool.push(entry)}
   const {root,animate}=entry
   const fx=g.life?.impact
   const hop=animalHop(g,b),heading=fx?.animal?.h??g.h
   const side=hop?(fx.side<0?-1:1)*Math.sin(Math.PI*hop)**2*3.6:0
   root.visible=true
   root.position.set(b.x+Math.cos(heading)*side,elevation(b.x,b.z)+(b.lift||0)+.04+13*hop*(1-hop),b.z+Math.sin(heading)*side)
   root.rotation.set(0,-b.h,0,'YXZ');animate(hop?{...b,hop,leash:0}:b,g.elapsed)
  }
  people({walk:g.walk,x:g.x,z:g.z,folks,elapsed:g.elapsed})
 }
}
