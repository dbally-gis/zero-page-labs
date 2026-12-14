import {axis} from './driving-side.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {edges,point} from './network.mjs'
import {elevation} from './living.mjs'
import {rng} from './habitat-route.mjs'

export function flockPlan(seed){
 const r=rng(7883+Math.floor(seed*1e7))
 return Array.from({length:104+Math.floor(38*r())},(_,i)=>{
  const wave=i%4
  return {delay:wave*.29+r()*.28,offset:wave*3.8+r()*10-3,
   speed:5+r()*6,rise:1.52+3.9*r()**2,phase:r()*6.28,pace:21+7*r(),
   size:.66+r()*.59,spread:r()*2,turn:r()-.42}
 })
}
export function flight(b,f,age){
 const t=Math.max(0,age-b.delay),lift=1-Math.exp(-3*t)
 const beat=b.phase+b.pace*t
 const u=f.site+b.offset+t*(1.8+b.turn*5)+t*t*1.08
 const d=f.side*(5.45+b.spread-b.speed*(t-.19*lift)+1.65*lift*Math.sin(t*2+b.phase))
 const h=.17+lift*(.65+.14*Math.sin(beat)+.34*Math.sin(b.phase+t*4))+t*b.rise+.39*t*t
 return {u,d,h,flap:lift*(.15+.98*Math.sin(beat)),bank:.43*Math.sin(b.phase+t*3),
  yaw:f.side*(-1.46+.23*t+b.turn*.6),size:b.size*(.14+.86*lift)}
}

// One dynamic triangle batch for the entire flock. Each wing bends at the
// wrist and ends in separate primary feathers, with a forked fan behind.
export function blackbirds(scene){
 const geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(150*40*9),3)
 xyz.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',xyz)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x111323,side:T.DoubleSide}))
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 let seed,plan
 return g=>{
  const f=g.flock
  mesh.visible=!!f&&g.edge===f.edge&&g.elapsed>=f.start&&g.elapsed-f.start<5.2
  if(!mesh.visible)return
  if(seed!==f.seed){seed=f.seed;plan=flockPlan(seed)}
  let cursor=0
  for(const b of plan){
   const {u,d,h,flap,bank,yaw,size}=flight(b,f,g.elapsed-f.start)
   const p=point(edges[f.edge],u,d),ground=elevation(p.x,p.z)
   const c=Math.cos(p.h+yaw),s=Math.sin(p.h+yaw),co=Math.cos(bank),si=Math.sin(bank)
   function vertex(x,y,z){
    const side=x*co-y*si
    xyz.setXYZ(cursor++,p.x+size*(side*c+z*s),ground+h+size*(x*si+y*co),p.z+size*(side*s-z*c))
   }
   function tri(a,b,c){vertex(...a);vertex(...b);vertex(...c)}
   const head=[0,.055,.19],back=[0,.074,-.07],belly=[0,-.068,0],tail=[0,-.01,-.24]
   for(const sign of [-1,1]){
    const hip=[sign*.069,0,0],tip=[sign*.086,-.026,-.34]
    tri(hip,head,back);tri(hip,head,belly);tri(hip,belly,tail);tri(hip,tail,back)
    tri(back,tip,tail);tri(back,tip,[0,-.02,-.31])
    tri(head,[sign*.04,.016,.139],[0,.015,.278])
    const x=sign*.232*Math.cos(flap),y=.23*Math.sin(flap),outer=flap-.39
    const wrist=[x,y,.094],elbow=[x*.88,y,-.137]
    tri(head,wrist,elbow);tri(head,elbow,tail)
    for(let j=0;j<5;j++){
     const l=.256-j*.023
     const feather=[x+sign*l*Math.cos(outer),y+l*Math.sin(outer),.052-j*.063]
     tri(wrist,elbow,feather)
     tri(wrist,feather,[feather[0]*.94,feather[1],feather[2]-.042])
    }
   }
  }
  geo.setDrawRange(0,cursor);xyz.needsUpdate=true
 }
}

// Gate and pan a short, pulsing rush of wings in the same clock as replay.
let voice
export function wingSound(ctx,g,enabled){
 const f=g.flock,age=f?g.elapsed-f.start:-1
 const playing=enabled&&age>=0&&age<3.6
 if(!playing&&!voice)return
 if(!voice&&playing){
  const buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buf.getChannelData(0),r=rng(71)
  for(let i=0;i<data.length;i++)data[i]=r()*2-1
  const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  noise.buffer=buf;noise.loop=true;filter.type='bandpass';filter.Q.value=.84
  gain.gain.value=0;noise.connect(filter).connect(gain).connect(pan).connect(ctx.destination)
  noise.start();voice={noise,filter,gain,pan}
 }
 const now=ctx.currentTime
 if(!playing){
  voice.gain.gain.setTargetAtTime(0,now,.012);voice.noise.stop(now+.08);voice=null;return
 }
 const pulse=.63+.22*Math.sin(age*25)+.15*Math.sin(age*38)
 voice.filter.frequency.setTargetAtTime(460+820*pulse,now,.018)
 voice.pan.pan.setTargetAtTime(axis*f.side*Math.tanh(1.65-age*1.4),now,.05)
 voice.gain.gain.setTargetAtTime(.28*pulse*Math.exp(-1.55*(age-1.37)**2),now,.018)
}
