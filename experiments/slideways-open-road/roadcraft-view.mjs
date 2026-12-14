import {lettering} from './driving-side.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {X,towns,spur,taper} from './roadcraft.mjs'

const paint=0xf2f1df,tar=0x454b50,gold=0xffbc35,rail=0xb1bbc0
export function roadView(scene,roadMat){
 const tiles=new Map(),unit=new T.BoxGeometry(),flat=new T.PlaneGeometry()
 function build(road,index,connector){
  const group=new T.Group(),batch=new Map(),dummy=new T.Object3D()
  group.position.x=X;scene.add(group)
  function box(x,y,z,w,h,l,color,yaw=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.rotation.y=yaw;dummy.updateMatrix()
   if(!batch.has(color))batch.set(color,[])
   batch.get(color).push(dummy.matrix.clone())
  }
  function sign(x,y,z,w,h,caption,sub,color='#09634f'){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192
   const c=canvas.getContext('2d')
   function draw(a,b){
    c.fillStyle=color;c.fillRect(0,0,512,192);c.lineWidth=6;c.strokeStyle=c.fillStyle='#fffce6';c.strokeRect(6,6,500,180)
    c.textAlign='center';c.font='bold 65px Arial';lettering(c,a,256,84,465)
    c.font='bold 46px Arial';lettering(c,b,256,153,460)
   }
   draw(caption,sub)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const m=new T.Mesh(flat,new T.MeshBasicMaterial({map}))
   m.position.set(x,y,z);m.scale.set(w,h,1);group.add(m)
   return (a,b)=>{draw(a,b);map.needsUpdate=true}
  }
  const high=road.high,mid=high?-index*200-100:0
  box(0,-.48,mid,1250,.7,high?200:950,0x839b5e)
  if(high){
   const start=index*200
   box(6,-.065,mid,17,.13,200,tar)
   box(-2.45,.52,mid,.38,1,200,rail)
   box(-1.77,.015,mid,.15,.02,200,gold)
   box(14,.015,mid,.15,.02,200,paint)
   for(let u=start;u<start+200;u+=5){
    const a=spur(u),b=spur(u+4.999)
    if(a!=null&&b!=null){
     const k=Math.atan2(b-a,5),len=Math.hypot(5,b-a)
     box((a+b)/2,-.06,-u-2.5,4.6,.13,len+.43,tar,-k)
     box((a+b)/2+2,.022,-u-2.5,.14,.02,len+.13,paint,-k)
     if(a>16.4)box((a+b)/2-2,.022,-u-2.5,.14,.02,len+.13,paint,-k)
    }
    if(u%10===0){
     for(const x of [2,6,10])box(x,.016,-u,.14,.025,3.8,paint)
     if(u>=365&&u<=1200){
      const x=taper(u)
      box(x,.41,-u,.42,.82,.42,0xff6320);box(x,.56,-u,.44,.14,.44,paint)
     }
    }
    if(u%25===0){
     box(43,2,-u,1,4,24.9,0x9f9886);box(42.4,2,-u,.3,4.3,.46,rail)
     box(-6,4,-u,.22,8,.22,rail);box(-4,8,-u,4,.24,.26,rail)
     box(-2,7.9,-u,1.2,.15,.65,paint)
     const h=8+6*Math.sin(u*.04)
     box(-26,h/2,-u,13,h,22,0x536b61)
     box(-26,h,-u,13.6,.65,22.4,0x394e4f)
    }
   }
   if(start===200){
    box(-3,3,-312.2,.3,6,.3,rail);box(0,6,-312.2,6,.26,.24,rail)
    sign(2,5,-312,7,2.5,'Left lane ends','MERGE  →','#a85112')
   }
   if(start>=0&&start%800===600){
    const n=(start+200)/800,z=-start-59
    for(const x of [-3,20])box(x,3.9,z,.38,7.8,.38,rail)
    box(8.5,7.4,z,23,.48,.4,rail)
    sign(4,6.9,z+.36,8,3,'I-17 NORTH','↑   THROUGH   ↑')
    sign(14,6.9,z+.36,8,3,n===connector?'Connector':towns[(n-1)%4],'EXIT '+n+'   ↗')
   }
  }else{
   box(0,-.07,0,16.6,.14,235,tar);box(0,-.071,0,235,.14,16.6,tar)
   for(const side of [-1,1]){
    for(const axis of [0,1]){
     const mark=(x,z,w,l,c)=>axis?box(z,.02,x,l,.02,w,c):box(x,.02,z,w,.02,l,c)
     mark(.12,side*60,.14,100,gold);mark(-.12,side*60,.14,100,gold)
     for(let j=13;j<110;j+=7)mark(side*4,j*side,.13,3.1,paint)
     for(let j=-7;j<=7;j++)mark(j,side*10,.56,2.42,paint)
    }
    for(const sign of [-1,1]){
     box(side*30,.035,sign*30,43,.14,43,0xc8c5b5)
     box(side*30,4,sign*26,32,8,22,sign===1?0x985c46:0xc39561)
     box(side*30,7.8,sign*26,33,.6,23,0x344751)
     for(let j=0;j<7;j++){
      box(side*(16+j*4.4),2.2,sign*14.95,3.6,3.1,.16,0x294956)
      box(side*(16+j*4.4),4,sign*14.41,4.3,.4,1.46,j%2?0xe99952:0xffebbf)
     }
    }
   }
   const x=road.lane
   box(x,.025,16,.19,.03,3,paint)
   const side=road.right?1:-1
   box(x+side*.63,.025,14.5,1.38,.03,.2,paint)
   for(const k of [-1,1])box(x+side,.025,14.5+k*.22,.74,.03,.16,paint,k*side*.66)
   box(8.65,3.5,-12,.22,7,.22,rail);box(4,7,-12,9.4,.23,.23,rail)
   sign(4,6.3,-11.8,6.5,2,'Market Street',road.back?'U-TURN':road.right?'TURN RIGHT  →':'←  TURN LEFT')
   for(const a of [1,7]){
    box(a,5,-12,.6,1.2,.45,0x24252a)
    for(const [j,color] of [0xff3333,0xffba26,0x24ff74].entries()){
     const light=new T.Mesh(unit,new T.MeshBasicMaterial({color}))
     light.scale.set(.33,.31,.09);light.position.set(a,5.35-j*.34,-11.74)
     group.add(light)
     ;(group.userData.lamps??=[]).push({light,color,phase:['red','amber','green'][j]})
    }
   }
   if(road.id==='crossingRight'){
    const update=sign(10,2.7,-9,2.4,1.4,'WALK','12','#242833')
    group.userData.tick=n=>update(n?'WALK':'STOP',String(n))
   }
   const tx=road.back?-6:road.right?19:-19,tz=road.back?20:road.right?6:-2
   for(const side of [-1,1])box(tx+(road.back?1.7*side:0),.03,tz+(road.back?0:1.7*side),road.back?.18:9,.03,road.back?9:.18,gold)
  }
  for(const [color,matrices] of batch){
   const m=new T.InstancedMesh(unit,color===tar&&roadMat?roadMat:new T.MeshLambertMaterial({color}),matrices.length)
   if(color===0x839b5e)m.userData.ground=true
   if(color===tar)m.receiveShadow=true
   matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));group.add(m)
  }
  return group
 }
 return g=>{
  const index=Math.floor(-g.z/200),needed=new Map()
  if(g.road)for(const j of g.road.high?[index-1,index,index+1,index+2]:[0])
   needed.set([g.road.id,j,g.connector||0].join('/'),j)
  for(const [key,group] of tiles)if(!needed.has(key)){
   scene.remove(group);tiles.delete(key)
   for(const m of group.children){if(m.material!==roadMat){m.material.map?.dispose();m.material.dispose()}m.dispose?.()}
  }
  for(const [key,j] of needed){
   if(!tiles.has(key))tiles.set(key,build(g.road,j,g.connector))
   const {userData:d}=tiles.get(key)
   if(d.lamps)for(const lamp of d.lamps)lamp.light.material.color.set(lamp.phase===g.lightPhase?lamp.color:0x171b1b)
   if(d.tick&&d.last!==g.countdown){d.last=g.countdown;d.tick(d.last)}
  }
 }
}
