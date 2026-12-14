import {lettering} from './driving-side.mjs'
import {restoreBody,changeBody} from './impact.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {message} from './drive.mjs'
import {dist,relative,places,shift} from './network.mjs'
import {navigate} from './town.mjs'

import {destinations as stops,landmark,trails} from './county.mjs'
const tales=['The press still runs on a foot pedal.','The herons nest beyond the pier.','We found a railway spike in a cedar trunk.','Look for the beacon above the trail.','The well predates the county.','The old highway wound through these trees.']
tales.push('Follow the path behind the lodge to the falls.','The platform is beyond the ticket office.','A millstone survived the fire.','The orchard tables are open.','Try the telescope after sunset.')
export const venues={
 ...Object.fromEntries(stops.map((p,i)=>[p.id,[p.name,p.owner,tales[i]]])),
 home:['104 Garage','Your workbench','A new coat of paint or a quick tune-up?'],
 diner:['Sunrise Diner','Lou','Coffee’s fresh. Got a minute to run something across town?'],
 market:['General Store','Sol','June’s apples came in this morning.'],
 fuel:['Mill Creek Fuel','Gus','That gravel road is hard on a car.'],
 books:['Hollow Library','Mara','The schoolchildren are waiting for their books.'],
 school:['Pine Elementary','Mr. Ellis','We’re putting together a nature trail.'],
 lake:['Willow Lake','Rae','Watch the shallows. The ducklings are out.'],
 farm:['Ridge Farm','June','There’s a shortcut past the windmill.']
}
const favors={...Object.fromEntries(stops.map((p,i)=>{const next=stops[(i+1)%stops.length];return [p.id,[next.id,'Postcard for '+next.owner]]})),diner:['farm','Breakfast for June'],market:['diner','Apples for Lou'],books:['school','Books for Mr. Ellis'],
 school:['lake','Trail maps for Rae'],lake:['fuel','Tackle for Gus'],fuel:['home','Parts for the garage'],farm:['market','Produce for Sol'],home:['books','Returns for Mara']}
export function nearbyVenue(g){
 const p=g.walk||g
 return Object.values(places).find(a=>dist(a,p)<15)?.id
}
import {sleep,remember} from './days.mjs'
import {edges,point} from './network.mjs'
const grid=new Map()
const cell=(x,z)=>Math.floor(x/24)*10000+Math.floor(z/24)
for(const edge of Object.values(edges).filter(e=>!e.rev)){
 for(let u=0;u<=edge.len;u+=6){
  const p=point(edge,u),key=cell(p.x,p.z)
  if(!grid.has(key))grid.set(key,[])
  grid.get(key).push(p)
 }
}
export function accessible(p){
 const key=cell(p.x,p.z)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  if(grid.get(key+i*10000+j)?.some(a=>dist(a,p)<9.8))return true
 }
 return false
}
export function indoorStep(g,turn,step,dt){
 const p=g.room
 if(!p)return
 p.h+=turn*dt*1.84
 const a=shift(p,0,step*dt*2.42)
 if(Math.abs(a.x)>5.45||a.z<.73||a.z>5.33)return
 if(g.inside==='market'&&Math.abs(Math.abs(a.x)-2)<.68&&a.z>1.07&&a.z<4.39)return
 if(['diner','cafe','home'].includes(g.inside)&&Math.abs(a.z-3.5)<1.24&&Math.abs(Math.abs(a.x)-3.4)<1.1)return
 Object.assign(p,a)
}
export function outside(g){
 if(g.life.practice||Math.abs(g.v)>.22){message(g,'Park in town before stepping out');return}
 if(g.inside){g.inside=null;delete g.room;return}
 if(g.walk){g.walk=null;message(g,'Back at the wheel');return}
 g.cruise=0;g.v=0;g.walk=shift(g,1.62)
 g.walk.h+=g.edge==='WE'&&nearbyVenue(g)==='diner'?-1.57:1.57
}
export function walk(g,input,dt){
 const p=g.walk
 p.h+=input.turn*dt*1.85
 const next=shift(p,input.side*dt*2.7,input.step*dt*(input.fast?7:3.5))
 const {ahead,side}=relative(g,next)
 const county=stops.find(a=>dist(a,next)<38)
 if(county){
  const offset=relative(county,next),front=county.id==='plaza'?13:7
  if(offset.side>front&&offset.side<front+10&&Math.abs(offset.ahead)<7)return
  if(county.id==='dock'&&offset.side>7&&(offset.ahead< -6||offset.ahead>22||offset.side>26))return
  if(dist(landmark(county),next)<4){
   if(g.life.days)remember(g,trails[county.id][0])
   const [title,line]=trails[county.id]
   if(!g.life.memories.includes(title)){g.life.memories.push(title);message(g,title+' · '+line);g.notice=7}
  }
 }
 if((county||accessible(next))&&(Math.abs(ahead)>2.45||Math.abs(side)>1.16)){
  p.x=next.x;p.z=next.z
 }
}
export function enter(g){
 if(!g.walk)return
 const id=nearbyVenue(g)
 if(!id){message(g,'Walk closer to a marked destination');return}
 g.inside=id;g.room={x:-.94,z:3.21,h:.245}
 const l=g.life
 l.visits[id]=(l.visits[id]||0)+1
 if(!l.memories.includes(id))l.memories.push(id)
 if(l.favor?.to===id){
  l.cash+=15;l.favor=null;g.pin=null
  message(g,'Delivered · $15 earned')
 }
}
export function offers(g){
 const l=g.life,id=g.inside,actions=[]
 function offer(text,price,fn){
  actions.push({text:text+(price?' · $'+price:''),enabled:l.cash>=price,run:()=>{
   if(!g.inside||g.inside!==id||l.cash<price)return
   l.cash-=price;fn();message(g,text+' · $'+l.cash+' left')
  }})
 }
 if(id==='home'||id==='fuel'||id==='plaza'){
  if(l.fuel<99)offer('Fill tank',Math.ceil((100-l.fuel)*.23),()=>l.fuel=100)
  if(l.wear>0)offer('Repair',Math.ceil(l.wear*.2),()=>restoreBody(l))
  if(id==='home'){
   offer('Change paint',6,()=>l.paint=(l.paint+1)%4)
   if(!l.owned.includes('wagon'))offer('Buy station wagon',65,()=>l.owned.push('wagon'))
  }
 }
 if(id==='diner'||id==='market')offer(id==='diner'?'Coffee':'Picnic basket',3,()=>l.snack=id)
 if(l.days){
  const d=l.days
  if(['home','camp','park'].includes(id))offer(id==='home'?'Sleep until dawn':'Camp overnight',0,()=>sleep(g))
  if(id==='home')for(const v of l.owned)if(v!==g.vehicle)offer('Drive '+v,0,()=>{changeBody(g,v);g.gear=1;g.rpm=850})
  if(['farm','range'].includes(id)&&!d.fed)offer('Feed the cattle',0,()=>{d.fed=true;remember(g,'Fed the herd')})
  if(['lake','dock'].includes(id)&&!d.fished)actions.push({text:'Cast a line',enabled:true,outing:'fish'})
  if(id==='stars')actions.push({text:g.hour>19||g.hour<6?'Look through telescope':'Practice with a star chart',enabled:true,outing:'sky'})
  if(id==='station')offer('Collect a timetable',0,()=>remember(g,'Cedar Junction timetable'))
  if(id==='ruins')offer('Read the old ledger',0,()=>remember(g,'Mill closed in 1936'))
  if(id==='cafe')offer('Apple pie',2,()=>{l.snack='cafe';remember(g,'Jo’s apple pie')})
 }
 if(!l.favor&&g.job==='free'){
  const [to,name]=favors[id]
  offer(name+' · earn $15',0,()=>{l.favor={to,name};navigate(g,to)})
 }
 return actions
}
export function interior(renderer){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.05,60)
 const light=new T.PointLight(0xffd498,29,14)
 light.position.set(0,3.15,1);scene.add(new T.HemisphereLight(0xffeddb,0x987656,1.9),light)
 let last,model
 const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,18,12)
 function build(id){
  if(model){
   model.traverse(m=>{if(m.material){m.material.map?.dispose();m.material.dispose()}})
   scene.remove(model)
  }
  model=new T.Group();scene.add(model)
  function box(x,y,z,w,h,d,color,geo=cube){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
   m.position.set(x,y,z);m.scale.set(w,h,d);model.add(m);return m
  }
  const shop=id==='diner'||id==='cafe',garage=id==='home'||id==='fuel'||id==='plaza'
  const regional=stops.findIndex(p=>p.id===id)
  const red=regional>=0?[0x8b3c32,0x227987,0x524233,0x395774,0x976735,0x922d21,0x34543a,0x233547,0x744438,0x935035,0x202741][regional]:shop?0xb33428:garage?0x3a5a68:0x367661,wood=0x925b39,cream=0xffe1a1
  box(0,2,-3,14,5,.3,red)
  box(0,4,1,13,.2,10,0xdec8aa)
  for(const s of [-1,1])box(s*6,2,1,.1,4,11,0x644232)
  for(let i=-6;i<6;i++)for(let j=-3;j<6;j++)box(i+.5,0,j+.5,.99,.05,.99,(i+j)%2?0x51453d:0xb69f82)
  for(const side of [-1,1]){
   for(let row=0;row<3;row++){
    box(3.6*side,1+row*.53,-2.55,4,.086,.61,wood)
    for(let n=0;n<12;n++)box(side*(1.91+.31*n),1.19+row*.53,-2.47,.23,.31+.092*Math.sin(n*51),.26,[cream,0xb24228,0x31988d,0xeba532][(n+row)%4])
   }
   box(side*2.1,3.55,-.1,.034,.8,.034,0x312923)
   box(side*2.1,3.1,-.1,.38,.14,.38,cream,orb)
  }
  box(0,.52,-.18,9,1,.85,wood)
  for(let x=-4;x<4.1;x+=.25)box(x,.51,.26,.217,1.02,.028,0xae7541)
  box(0,1.08,-.18,9.1,.13,1.09,cream)
  for(let j=-4;j<5;j++){
   if(shop){
    box(j,.39,.92,.071,.78,.071,0x554f46)
    box(j,.77,.92,.32,.106,.32,red,orb)
   }
   if(j>=0)box(j*.49,1.29,-.05,.23,.31,.23,garage?0x26353a:0xf0dda3)
  }
  if(regional>=0){
   for(let i=0;i<6;i++){
    const x=-2.55+.19*i
    if(id==='press')box(-2.5,1.16+i*.083,0,.85,.075,.56,0xfef0cb)
    else if(id==='dock')box(x,1.9,-.56,.035,1.56+i*.09,.035,wood).rotation.z=i*.08
    else if(id==='camp')box(x,1.31,0,.19,.19,.34,wood,orb)
    else if(id==='vista')box(x,1.17,-.24,.17,.05,.54,i%2?0xdab68d:0xf8db93)
    else box(x,1.35,0,.16,.41,.21,id==='range'?0x923e2c:0x254162)
   }
  }
  if(id!=='home'){
   box(-.85,1.12,-1,.62,1,.41,0xffd290)
   box(-.85,1.87,-1,.237,.293,.25,id==='market'?0x75452a:0xb97446,orb)
   box(-.85,2.11,-1,.27,.115,.26,0x34241d,orb)
   for(const i of [-1,1]){
    box(-.85+i*.089,1.91,-.766,.024,.032,.021,0x251610,orb)
    box(-.85+i*.36,1.29,-.85,.14,.39,.19,0xbf8156)
   }
   box(-.85,1.77,-.77,.134,.019,.022,0x673226)
  }else{
   for(let i=0;i<6;i++)box(-1.6+i*.32,1.76,-2.5,.095,.4+i*.06,.1,0xb8c4c2)
  }
  box(0,2,5.82,12,4,.18,red)
  box(0,1.42,5.68,1.88,2.84,.14,wood)
  box(.74,1.25,5.57,.08,.08,.09,cream)
  for(const side of [-1,1]){
   box(side*5.82,2.17,3,.07,2.1,3.3,0x96bed0)
   for(const z of [1.36,3,4.64])box(side*5.72,2.17,z,.15,2.32,.1,wood)
   if(shop){
    box(side*3.4,.63,3.5,.15,1.23,.15,wood)
    box(side*3.4,1.21,3.5,1.52,.11,1.46,cream)
    for(const z of [2.55,4.45])box(side*3.4,.37,z,1.46,.74,.44,red)
   }else if(id==='market'){
    for(let j=0;j<4;j++){
     box(side*2,.39+j*.44,2.75,.77,.061,2.84,wood)
     for(let n=0;n<9;n++)box(side*2,.59+j*.44,1.55+n*.29,.61,.32,.23,[cream,0xfa6745,0x448c76][(j+n)%3])
    }
   }else if(id==='home'){
    box(side*3.4,.42,3.5,1.8,.84,2.2,side===1?0x435b69:wood)
    box(side*3.4,1,3.5,1.72,.31,2.13,cream)
    box(side*3.4,1.3,4.16,1.4,.28,.6,0xfdf3d7)
   }
  }
  const c=document.createElement('canvas');c.width=1024;c.height=160
  const ctx=c.getContext('2d');ctx.fillStyle='#172e2e';ctx.fillRect(0,0,1024,160)
  ctx.strokeStyle=ctx.fillStyle='#ffdc86';ctx.lineWidth=5;ctx.strokeRect(9,9,1006,142)
  ctx.font='italic 900 88px Arial';ctx.textAlign='center';lettering(ctx,venues[id][0].toUpperCase(),512,114,934)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const sign=box(0,2.97,-2.61,5.64,.88,.061,0xffffff)
  sign.material.dispose();sign.material=new T.MeshBasicMaterial({map})
 }
 return g=>{
  if(last!==g.inside){last=g.inside;build(last)}
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const p=g.room||{x:-.94,z:3.21,h:.245}
  cam.position.set(p.x,1.71,p.z);cam.rotation.set(-.045,-p.h,0,'YXZ')
  renderer.render(scene,cam)
 }
}
