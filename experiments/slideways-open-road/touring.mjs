import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {trafficModel} from './cedar-models.mjs'
import {finish} from './coachwork.mjs'
import {sculpt} from './animals.mjs'
import {clamp} from './drive.mjs'

// Axial profiles, outside face toward positive X. A single shared wheel
// assembly keeps the rotor behind the machined lip when the tires turn.
function turned(profile,material){
 const geometry=new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),56)
 geometry.rotateZ(-Math.PI/2)
 material.side=T.DoubleSide
 return new T.Mesh(geometry,material)
}
function wheel(){
 const root=new T.Group()
 const rubber=new T.MeshStandardMaterial({color:0x27292a,roughness:.82})
 const tire=turned([[-.116,.229],[-.126,.28],[-.116,.341],[-.095,.371],
  ...[-.06,0,.06].flatMap(x=>[[x-.007,.377],[x-.005,.366],[x+.005,.366],[x+.007,.377]]),
  [.093,.375],[.11,.36],[.12,.339],[.125,.315],[.129,.312],[.126,.308],
  [.127,.275],[.124,.269],[.119,.229]],rubber)
 tire.name='Grooved radial';root.add(tire)
 root.add(turned([[.105,.009],[.105,.202],[.062,.209],[.129,.211],[.136,.221],[.134,.235],[.112,.239],[-.11,.231]],finish(0xaeb8bf)))
 const b=sculpt(root)
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5,at=(x,r,u)=>[x,r*Math.cos(u),r*Math.sin(u)]
  b.taper(0x30343b,at(.109,.051,a),at(.11,.204,a+.15),.033,.045,6)
  b.taper(0xd5d7d3,at(.14,.038,a),at(.126,.211,a+.09),.017,.022,6)
  if(j%2===0){
   b.taper(0x9da8ac,at(.14,.074,a),at(.128,.21,a-.12),.013,.014,6)
   b.oval(0x222a30,...at(.152,.046,a),.012,.011,.011)
  }
 }
 b.oval(0x87939b,.145,0,0,.012,.061,.061)
 b.oval(0x263135,.158,0,0,.005,.031,.031)
 for(let i=0;i<56;i++){
  const a=i*Math.PI/28
  b.taper(0x191c1d,[.126,.326*Math.cos(a),.326*Math.sin(a)],[.117,.354*Math.cos(a+.026),.354*Math.sin(a+.026)],.003,.004,4)
 }
 b.finish()
 return root
}
export function touring(parent,paint){
 const car=new T.Group()
 car.name='Cedar Touring';parent.add(car)
 trafficModel(car,paint,false)
 const kit=car.userData
 const glass=finish(0x7194a3,true)
 glass.transparent=true;glass.opacity=.28;glass.depthWrite=false
 glass.side=T.DoubleSide;glass.forceSinglePass=true
 const panes=car.getObjectByName('Cabin glass')
 panes.material=glass;panes.name='Tinted safety glass'
 const wheelSet=wheel()
 for(const hub of kit.wheels){
  hub.clear()
  const w=wheelSet.clone();w.scale.x=Math.sign(hub.position.x);hub.add(w)
 }
 const trim=sculpt(car)
 trim.oval(0x22282b,0,1.015,-.935,.745,.06,.195)
 trim.oval(0x343539,0,1.02,.994,.714,.088,.286)
 trim.oval(0x141b21,0,.985,.05,.834,.059,1.19)
 const tail=new T.MeshBasicMaterial({color:0xa01215})
 const lamp=new T.MeshBasicMaterial({color:0xffae22})
 for(const s of [-1,1]){
  trim.oval(0x393634,s*.393,1.15,.439,.231,.252,.114)
  trim.oval(0x4c4741,s*.393,1.337,.501,.14,.087,.087)
  trim.taper(0x131b22,[s*.839,1.006,.086],[s*.737,1.481,.104],.044,.043)
  // Curved lens bezel, two light pipes and a clear reversing section.
  trim.oval(0x221e21,s*.687,.809,2.181,.239,.106,.068)
  trim.oval(0xd6d6ce,s*.544,.798,2.243,.049,.024,.014)
  for(const y of [.781,.846]){
   const bar=new T.Mesh(new T.BoxGeometry(.308,.022,.024),tail)
   bar.position.set(s*.73,y,2.247);bar.rotation.y=s*.114;car.add(bar)
  }
  trim.oval(0x202327,s*.908,.798,2.107,.032,.074,.113)
  trim.taper(0x2a3136,[s*.857,1.002,-1.154],[s*.862,1.026,1.417],.012,.012)
  trim.taper(0x40484b,[s*.828,1.048,-.759],[s*1.037,1.083,-.741],.033,.028)
  trim.taper(0x171d21,[s*.941,.853,-.851],[s*.949,.333,-.813],.006,.006)
  trim.taper(0x171d21,[s*.953,.856,.991],[s*.95,.338,.901],.006,.006)
  const signal=kit.blinkers[s<0?0:1]
  // Replace the generic block lamps with flush repeaters.
  signal.clear()
  const rear=new T.Mesh(new T.BoxGeometry(.245,.035,.038),lamp)
  rear.position.set(s*.718,.902,2.225);rear.rotation.y=s*.15;signal.add(rear)
  const strip=new T.Mesh(new T.BoxGeometry(.107,.021,.11),lamp)
  strip.position.set(s*1.092,1.082,-.714);signal.add(strip)
  const front=new T.Mesh(new T.BoxGeometry(.085,.048,.042),lamp)
  front.position.set(s*.793,.772,-2.225);signal.add(front)
 }
 trim.finish()
 for(const h of kit.head)h.material=h.material.clone()
 return {car,update(g,lights){
  const l=g.life
  kit.occupants({indicator:l.blink,glance:clamp(l.look||0,-1.5,1.5)},g.elapsed)
  for(const hub of kit.wheels)hub.rotation.set((g.s||0)/.377,hub.position.z<0?-g.steer:0,0,'YXZ')
  for(const [i,p] of kit.blinkers.entries())p.visible=!!(l.hazards||l.blink===i*2-1)&&Math.floor(g.elapsed*2.5)%2===0
  for(const h of kit.head)h.material.color.set(lights?0xfff5dc:0x909ca1)
  for(const h of kit.halos)h.visible=!!lights
  tail.color.set(g.acceleration< -1||l.pedal>.2?0xff6554:lights?0xf82b22:0xc22023)
  for(const b of kit.brakes)b.material.color.set(g.acceleration< -1||l.pedal>.2?0xff301b:0x851b19)
 }}
}