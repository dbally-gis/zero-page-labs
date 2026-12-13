import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {places,point,edges,dist,shift} from './network.mjs'
import {elevation} from './living.mjs'
import {neighbors,schedule} from './days.mjs'

// Reuse fixed pools for details that live near the viewer, even on foot.
export function district(scene,block,car){
 const parked=neighbors.map((_,i)=>car(null,4+i))
 for(const auto of parked){
  auto.userData.occupants?.({parked:true},0)
  for(const halo of auto.userData.halos||[])halo.visible=false
 }
 const stall=new T.Group();scene.add(stall)
 const market=shift(places.market,7,0)
 stall.position.set(market.x,0,market.z);stall.rotation.y=-market.h
 for(let j=-1;j<=1;j++){
  const z=j*5.5
  for(const side of [-1,1])block(stall,0,1.27,z+side*1.9,.11,2.54,.11,0x633925)
  for(let i=-4;i<=4;i++)block(stall,0,2.56,z+i*.49,3,.16,.5,i%2?0xffe2ad:j?0x227856:0xac3424)
  block(stall,0,.66,z,1.4,1.32,4.1,0x9b693e)
  for(let i=-7;i<=7;i++)block(stall,-.35,1.48,z+i*.23,.4,.24,.19,i%2?0xf5ab25:0xc3371b)
 }
 const trackMat=new T.MeshLambertMaterial({color:0x52606a})
 const tracks=new T.InstancedMesh(new T.PlaneGeometry(.241,.82),trackMat,240)
 tracks.frustumCulled=false;tracks.count=0;scene.add(tracks)
 const dummy=new T.Object3D()
 let last=null,cursor=0
 const ripples=new T.InstancedMesh(new T.RingGeometry(.93,1,28),new T.MeshBasicMaterial({color:0xc2e4de,opacity:.46,transparent:true}),48)
 ripples.frustumCulled=false;scene.add(ripples)
 const insects=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshLambertMaterial(),48)
 insects.frustumCulled=false;scene.add(insects)
 const shade=new T.Color()
 for(let i=0;i<48;i++)insects.setColorAt(i,shade.set(i%4<2?0xe98919:0x489dbc))
 const litter=new T.Group();scene.add(litter)
 for(let j=0;j<6;j++){
  const bit=block(litter,Math.sin(j)*.61,.14,Math.cos(j*4)*.82,.18,.095,.11,[0xc78a46,0xece8ca,0x667950][j%3])
  bit.rotation.y=j
 }
 const falls=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xc2f4ff,transparent:true,opacity:.59}),90)
 falls.frustumCulled=false;scene.add(falls)
 const blade=block(scene,0,0,0,2.53,.88,.24,0xf09223)
 return (g,p,animals)=>{
  const d=g.life.days,t=g.elapsed
  litter.visible=false
  if(d){
   const raider=animals.find(a=>a.kind==='raccoon'&&a.p.state==='raid')
   if(raider&&!d.bin)d.bin={x:raider.p.x,z:raider.p.z}
   if(g.hour>8&&g.hour<18)delete d.bin
   if(d.bin&&dist(p,d.bin)<78){
    litter.visible=true;litter.position.set(d.bin.x,0,d.bin.z)
   }
  }
  falls.visible=!!d&&dist(places.park,p)<95
  if(falls.visible){
   for(let i=0;i<90;i++){
    const f=(i*.138+t*.76)%1
    const a=shift(places.park,26.2-f*f*1.45,18+2.56*Math.cos(i*4.3))
    dummy.position.set(a.x,elevation(a.x,a.z)+.25+6.88*(1-f*f),a.z)
    dummy.rotation.set(0,0,0);dummy.scale.set(.059,.12+.25*f,.06);dummy.updateMatrix()
    falls.setMatrixAt(i,dummy.matrix)
   }
   falls.instanceMatrix.needsUpdate=true
  }
  blade.visible=!!d&&d.depth>.18&&!!g.cars[20]&&dist(p,g.cars[20])<150
  if(blade.visible){
   const q=shift(g.cars[20],0,2.47)
   blade.position.set(q.x,elevation(q.x,q.z)+.55,q.z);blade.rotation.y=-q.h-.22
  }
  stall.visible=!!d&&dist(market,p)<125&&g.life.weekend&&g.hour>=8&&g.hour<14
  parked.forEach((m,i)=>{
   if(!d){m.visible=false;return}
   const a=schedule(g,i).park
   m.visible=dist(p,a)<140
   if(!m.visible)return
   m.position.set(a.x,elevation(a.x,a.z),a.z);m.rotation.y=-a.h
   for(const b of m.userData.blinkers)b.visible=false
  })
  tracks.visible=d?.depth>.08
  if(!tracks.visible){tracks.count=cursor=0;last=null}
  else if(!last||dist(last,g)>.56){
   for(const side of [-1,1]){
    const a=shift(g,.85*side,-1.4)
    dummy.position.set(a.x,elevation(a.x,a.z)+.047,a.z);dummy.rotation.set(-1.571,-g.h,0,'YXZ')
    dummy.scale.set(1,1,1);dummy.updateMatrix()
    tracks.setMatrixAt(cursor,dummy.matrix);cursor=(cursor+1)%240
    tracks.count=Math.min(240,tracks.count+1)
   }
   tracks.instanceMatrix.needsUpdate=true;last={x:g.x,z:g.z}
  }
  ripples.count=0
  for(const {p:a,kind} of animals){
   if(kind!=='duck'||a.state===undefined||ripples.count>=48)continue
   const size=.26+.78*((t*.54+ripples.count*.24)%1)
   dummy.position.set(a.x,elevation(a.x,a.z)+.012,a.z);dummy.rotation.set(-1.571,0,0);dummy.scale.set(size,size*.72,1)
   dummy.updateMatrix();ripples.setMatrixAt(ripples.count++,dummy.matrix)
  }
  ripples.instanceMatrix.needsUpdate=true
  insects.visible=!!d&&g.hour>6&&g.hour<19&&!g.life.rain&&g.life.season!==3
  if(insects.visible){
   const e=edges[g.edge]
   for(let i=0;i<24;i++){
    const a=point(e,Math.floor(g.u/5)*5+i*2.32-15,(i%2?1:-1)*(6.57+Math.sin(t+i)))
    for(const side of [-1,1]){
     dummy.position.set(a.x+side*.046,elevation(a.x,a.z)+1.17+.32*Math.sin(t*3+i),a.z+.62*Math.cos(i+t))
     dummy.rotation.set(0,i,side*Math.sin(t*22)*1.3);dummy.scale.set(.062,.011,.043);dummy.updateMatrix()
     insects.setMatrixAt(i*2+(side===1?1:0),dummy.matrix)
    }
   }
   insects.instanceMatrix.needsUpdate=true
  }
 }
}
