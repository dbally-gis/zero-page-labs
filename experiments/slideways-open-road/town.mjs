import {verge,deliveries,caution} from './county-routines.mjs'
import {followLeader} from './reactions.mjs'
import {planLane,intentions} from './intentions.mjs'
import {behavior,countyLight,roadRules,junctionSpace,neighborhood} from './community.mjs'
import {traction} from './dynamics.mjs'
import {neighbors,schedule} from './days.mjs'
import {advance,roadUsers} from './living.mjs'
import {at,angle,clamp,message,start} from './drive.mjs'
import {worksDay,blocked,shift,edges,choices,center,course,dist,relative,point,project,plan,places,strip,bend,signalAhead,destination,jobs} from './network.mjs'

export const fleet={
 suv:{name:'Family SUV',wheelbase:3.03,drive:4.07,grip:7.3,drag:.0053,gears:[1,1.56,2.4,3.4,4.27],pitch:.91},
 van:{name:'Loaded delivery van',wheelbase:3.62,drive:3.24,grip:6.35,drag:.0056,gears:[1,1.59,2.54,3.42,4.31],pitch:.69},
 wagon:{name:'Station wagon',wheelbase:2.95,drive:4.15,grip:7.9,drag:.0047,gears:[1,1.58,2.47,3.36,4.2],pitch:.88},
 sedan:{name:'Sedan',wheelbase:2.7,drive:4.5,grip:8.1,drag:.0045,gears:[1,1.66,2.45,3.36,4.3],pitch:1},
 truck:{name:'Pickup',wheelbase:3.3,drive:3.8,grip:7.1,drag:.0052,gears:[1,1.73,2.8,3.7],pitch:.73},
 coupe:{name:'Coupe',wheelbase:2.48,drive:6.5,grip:9.3,drag:.004,gears:[1,1.52,2.17,2.9,3.7,4.6],pitch:1.27}
}
const drivers=['EW','ew','WE','we','WP','PM','ML','LF','SF','FE','PN','NH','HL','MS','FS','MP','SM','EF','LH','PW','WA','IJ','AW','BA','AB','BC','CB','CD','DC','DG','GD','GI','IG','IJ','JI','IJ','JI','JE','EJ']
export const services=drivers.map((edge,i)=>i===20?'refuse':i===21?'freight':i===22?'rescue':edge==='MS'?'bus':edge==='LF'?'delivery':null)
function spawnCar(edge,i){
 const e=edges[edge],u=e.len*(.19+.6*((i*47)%17)/17)
 const service=services[i]
 const start=i===20?310:i===21?830:i===22?265:i===35?760:i<20&&service?20:u
 return {edge,service,u:start,...center(e,start),v:6,limit:10+i%6,serial:i,round:0,braking:false}
}
export function create(job='breakfast',seed=Math.random()){
 const g={...start(seed),job,edge:'EW',u:places.home.s,...center(edges.EW,places.home.s),
  vehicle:'sedan',assist:2,pin:null,next:null,odometer:0,trip:0,started:0,rpm:850,gear:1,load:0,acceleration:0,
  folks:[],cars:drivers.map(spawnCar),trafficTime:0,found:['home'],log:[],surface:'asphalt',pitch:0,
  best:{},total:0,hour:6.38,visits:{}}
 populate(g)
 return g
}
export function put(g,e,u){
 Object.assign(g,center(e,u),{edge:e.id,u,v:0,d:strip(e,u),yaw:0,steer:0,cruise:0,next:null,hold:0,acceleration:0})
}
export function recover(g){
 const dest=destination(g),e=edges[g.edge]
 const passed=dest&&dest.road===e.id&&g.u>=dest.s-8&&g.u<dest.s+95
 put(g,e,passed?dest.s-32:clamp(g.u,14,e.len-16))
 message(g,'Recentered on '+e.road.name)
}
export function takeJob(g,job){
 if(!Object.hasOwn(jobs,job))return
 Object.assign(g,{job,pin:null,leg:0,hold:0,next:null,coffee:100,bumps:0,reds:0,trip:0,started:g.elapsed,history:[],notice:0,cruise:0})
}
export function navigate(g,pin){
 if(!Object.hasOwn(places,pin))return
 takeJob(g,'free');g.pin=pin
}
import {cast} from './cartoon.mjs'
import {impact,contactKind} from './impact.mjs'
export function collision(g,text,side=0,species='',speed=Math.abs(g.v),target=null){
 const serious=['pedestrian','child','cyclist'].includes(species)
 if(g.cooldown>0&&(!serious||g.life?.impact?.serious))return
 if(text!=='Floodwater')impact(g,speed,side,species,text==='Vehicle contact',target)
 if(Object.hasOwn(cast,species)){
  g.cooldown=2;g.bumps++
  if(g.life?.practice)g.life.result='Review · Give the crossing more time'
  return
 }
 if((g.school?.county||g.roam)&&['Vehicle contact','Road edge','Obstacle contact'].includes(text)){
  g.life.damage=Math.min(.85,(g.life.damage||0)+.022*speed)
 }
 if(g.life)g.life.wear=Math.min(100,g.life.wear+Math.round(2+Math.abs(g.v)))
 g.cooldown=2;g.bumps++;g.v*=.12;g.cruise=0
 if(serious&&g.life){
  g.v=0;g.load=0;g.cooldown=5
  if(g.life.practice)g.life.result='Review · Wait for the pedestrian to clear'
 }
 if(g.leg===1)g.coffee=Math.max(0,g.coffee-14)
 message(g,text)
}
// Sidewalk patrols, measured along each street. Reverse at the end of a block.
const walks=[['MS',38,132,1],['EW',2070,2190,-1],['WP',46,133,1],['PM',248,355,-1]]
export function populate(g){
 const t=g.elapsed
 g.folks=[]
 if(g.life?.practice==='crosswalk'){
  const o=g.life.encounters[0]
  const d=6.1-1.58*Math.max(0,o.t)
  g.folks.push({...shift(o,d),h:o.h-Math.PI/2,phase:o.t>0?t*7:0,activity:'cross',away:d< -7})
  return
 }
 if(g.life?.practice)return
 for(const [id,p] of Object.entries(places)){
  const e=edges[p.road]
  if(id==='diner'||e.road.zone)continue
  const i=g.folks.length
  const offset=id==='home'?16+Math.sin(t*.19)*6:9+Math.sin(t*.22+i)*6
  const facing=Math.cos(id==='home'?t*.19:t*.22+i)<0?Math.PI:0
  g.folks.push({...point(e,p.s+offset,id==='home'?7.32:6.4),h:point(e,p.s).h+facing,activity:id==='home'?'dogwalk':'walk',away:g.hour<6||g.hour>20,phase:t*5+i,index:i})
 }
 for(const [i,id] of ['school','books','market'].entries()){
  const p=places[id],e=edges[p.road],phase=(t+12*i+g.seed*7)%40
  const d=clamp(phase%20*1.55-7,-7,7)*(phase<20?1:-1)
  g.folks.push({...point(e,p.s-46,d),h:point(e,0).h+(phase<20?1:-1)*Math.PI/2,activity:'cross',away:g.hour<6||g.hour>20,phase:phase%20<9?t*7:0,index:7+i})
 }
 for(const [i,id] of ['PM','LF','PN','EW'].entries()){
  const road=edges[id],span=road.len-56,u=(t*4.2+i*73)%(span*2)
  const e=u<span?road:Object.values(edges).find(other=>other!==road&&other.road===road.road)
  const s=28+u%span
  g.folks.push({...point(e,s,3.95),activity:'bike',away:g.hour<5.7||g.hour>20,phase:t*6,index:i+10})
 }
 if(g.life){
  // The breakfast crowd moves to the market around noon.
  const morning=g.hour<11,p=morning?places.diner:places.market
  for(let i=0;i<4;i++){
   const step=Math.sin(t*.16+i)*5
   g.folks.push({...point(edges[p.road],p.s+step+i*2-4,morning?5.97:8.2),activity:'walk',
    away:g.hour<6||g.hour>18,phase:t*4+i,index:14+i})
  }
  walks.forEach(([id,lo,hi,side],i)=>{
   const edge=edges[id],span=hi-lo
   const pace=g.life.days?t+(i===2?2.95*Math.sin(t/3):.5*Math.sin(t+i)):t
   const u=(pace*(1.1+.08*i)+i*17)%(span*2)
   const p=point(edge,lo+Math.min(u,2*span-u),side*(id==='EW'?7.32:6.44))
   const alert=g.life.encounters.some(o=>o.kind==='squirrel'&&!o.clear&&dist(o,p)<7)
   if(alert&&dist(p,g)<30&&g.elapsed>(g.life.barked||0)+4){
    g.life.barked=g.elapsed;g.life.sound='dog';g.life.soundAt=g.elapsed
   }
   g.folks.push({...p,alert,h:p.h+(u>span?Math.PI:0),activity:'dogwalk',phase:t*5.4+i,
    away:g.hour<5.5||g.hour>=21,index:18+i})
  })
  for(let i=0;i<13;i++){
   const side=i%2?1:-1,cycle=(t*(i===12?4:1.2)+i*44+119)%1180
   const p=point(edges.WA,55+Math.min(cycle,1180-cycle),i===12?3.98:side*6.25)
   g.folks.push({...p,h:p.h+(cycle>590?Math.PI:0),activity:i===12?'bike':'walk',phase:t*5+i,away:g.hour<5||g.hour>21})
  }
  const bus=g.cars.find(c=>c.service==='bus')
  for(let i=0;i<3;i++){
   const f=clamp(((bus?.wait||0)-i)*.42,0,1)
   g.folks.push({...point(edges.MS,places.school.s-21+i*.6,6.9-f*3.4),h:Math.PI/2,activity:'child',phase:t*6+i,away:!bus?.wait||f===1})
  }
  if(g.life.days)neighbors.forEach((_,i)=>{
   const a=schedule(g,i)
   g.folks.push({...a.position,activity:'local',phase:t*5+i,away:a.away,wave:dist(a.position,g.walk||g)<9})
  })
 }
}
const circuits={bus:['MS','SF','FL','LM'],delivery:['LF','FS','SM','ML']}
function advanceTraffic(g,dt){
 populate(g)
 const closed=worksDay(g)===2
 const live=g.life?.days
 if(live){
  g.community=neighborhood(g,dt)
  verge(g)
  if(!g.school)deliveries(g,g.community)
 }
 const obstacles=g.life?roadUsers(g):[]
 for(const a of g.cars){
  const e=edges[a.edge],gap=e.len-a.u,light=live?countyLight(e,g.elapsed):signalAhead({...a,elapsed:g.elapsed}).color
  const options=choices(e).filter(n=>(!closed||!blocked(n.id))&&!!n.road.zone===!!e.road.zone)
  if(!options.length)options.push(edges[e.to+e.from])
  const circuit=circuits[a.service]
  const route=circuit&&!closed&&circuit.includes(a.edge)?circuit:null
  if(route&&route[a.round%route.length]!==a.edge)a.round+=((circuit.indexOf(a.edge)-a.round)%route.length+route.length)%route.length
  const next=route?edges[route[(a.round+1)%route.length]]:options[(a.round+a.serial)%options.length]
  let speed=Math.abs(bend(e,next))>.7&&gap<26?5:a.limit
  if(e.road.zone){
   const passing=e.road.zone==='express'&&gap>185&&a.u>185
   const heavy=['refuse','freight'].includes(a.service)
   if(gap>36)speed=a.service==='rescue'?21:a.service==='refuse'?7:passing?heavy?16:23+a.serial%5:e.road.dirt?9:13
   if(passing&&!heavy&&g.cars.some(b=>b!==a&&b.edge===a.edge&&b.u>a.u&&b.u-a.u<65&&b.v<speed-1))a.passUntil=a.u+135
   const occupied=g.cars.concat(g).some(b=>b!==a&&b.edge===a.edge&&Math.abs(b.u-a.u)<11&&(b.lateral??b.d??2.15)>4)
   const pass=live&&!g.school?planLane(g,a,passing,dt):passing&&a.passUntil>a.u&&(a.lateral>4||!occupied)
   a.lateral=(a.lateral||2.15)+clamp((pass?6.17:2.15)-(a.lateral||2.15),-dt*2,dt*2)
   a.indicator=a.serial%4===1?0:pass&&a.lateral<6?1:!pass&&a.lateral>2.3?-1:gap<32?Math.sign(bend(e,next)):0
   if(a.service==='refuse'&&a.edge==='WA'&&a.u>320&&a.u<640&&Math.floor(a.u/60)!==a.collected){
    a.pause=(a.pause||0)+dt;speed=0
    if(a.pause>4){a.pause=0;a.collected=Math.floor(a.u/60)}
   }
   if(!a.service&&a.serial%3===0&&gap<18&&gap>9&&Math.sin(g.elapsed*1.1+a.serial)>.37)speed=0
  }
  if(g.life?.days){
   const rush=g.hour>=7&&g.hour<9||g.hour>=16&&g.hour<18
   if(!a.service){
    speed*=.85+.075*(a.serial%5)
    if(rush)speed*=.82
    // Unannounced episodes in ordinary town traffic. Preserve the driver's route.
    const phase=(g.elapsed+47*a.serial+g.seed*81)%73
    const active=gap>80&&a.u>50&&phase<5&&a.serial%3===1
    const wave=active?Math.sin(phase*Math.PI/5)**2:0
    a.drift=wave*(a.serial%2?-1.65:1.28)
    if(active)speed*=1-.51*wave
    const rescue=g.cars[22]
    const yieldNow=rescue&&rescue.edge===a.edge&&a.u>rescue.u&&a.u-rescue.u<55&&gap>35
    a.pull=(a.pull||0)+clamp((yieldNow?1.94:0)-(a.pull||0),-dt*1.3,dt*1.8)
    if(yieldNow)speed=Math.min(speed,2)
   }
   if(a.service==='refuse'&&g.life.days.depth>.2)speed=9
  }
  if(live)speed=behavior(g,a,speed,gap,next,dt)
  if(live&&!g.school)speed=intentions(g,a,e,next,gap,speed,dt)
  let space=live?junctionSpace(g,a,e,gap,dt):Infinity
  const stop=a.service==='bus'?places.school:places.market
  const shift=a.service==='bus'?!g.life?.weekend&&(g.hour<9||g.hour>=14&&g.hour<17):g.hour<18
  if(route&&a.edge===stop.road&&a.served!==a.round&&shift&&g.hour>=6){
   const left=stop.s-23-a.u
   if(left<1&&a.v<.6){
    a.wait=(a.wait||0)+dt
    if(a.wait>5){a.served=a.round;a.wait=0}
   }
   if(left> -3)space=left
  }
  // Leave the junction clear when the player has already entered from a different road.
  const approach=edges[g.edge]
  if(approach.to===e.to&&approach!==e&&approach.len-g.u<10&&gap>7&&
     (next.id===plan(g).next.id||Math.cos(g.h-a.h)>-.6))space=Math.min(space,gap-8)
  if(gap>9.6&&(light==='red'||light==='amber'&&gap>16&&a.style!=='commuter'))space=Math.min(space,gap-11)
  let leader,distance=Infinity
  for(const b of [g,...g.cars,...g.folks,...obstacles,...(g.actors||[]),...(g.community||[])]){
   if(b.type&&!b.width||b.away||a===b||Math.abs(a.x-b.x)>40||Math.abs(a.z-b.z)>40)continue
   const {ahead,side}=relative(a,b)
   if(a.service==='rescue'&&b.pull>1.7)continue
   if(ahead>0&&Math.abs(side)<(b.activity?1.46:a.filtering&&b.edge===a.edge?1.57:2.04)){
    const crossing=Math.cos(a.h-b.h)<.48
    if(!crossing&&ahead<distance&&Number.isFinite(b.v)&&!b.activity&&b.edge===a.edge){leader=b;distance=ahead}
    if(!crossing||b.activity||b===g||ahead<9)space=Math.min(space,ahead-(b.activity?4:live?5+Math.min(15,a.v*a.follow*.49):6))
   }
  }
  if(live&&!g.school){
   speed=caution(g,a,leader,distance,speed)
   if(a.parcel){speed=0;a.indicator=1;a.bias=1.8;a.curb=1.8}
   if(leader)speed=Math.min(speed,followLeader(a,leader,distance,dt))
   else a.notice=0
  }
  if(space<35)speed=Math.min(speed,Math.sqrt(6*Math.max(0,space)),Math.max(0,space)*.92)
  a.braking=speed<a.v-.3||a.v<.2
  a.v+=clamp(speed-a.v,-7*dt,2*dt);a.u+=a.v*dt
  if(a.u>=e.len){a.passUntil=0;a.u-=e.len;a.edge=next.id;a.round++}
  if(live)a.motorcycle=a.serial===34||a.serial===9
  const edge=edges[a.edge],p=point(edge,a.u,(a.lateral||2.15)+(a.pull||0)+(a.drift||0)+(a.bias||0))
  if(gap<8&&a.edge===e.id){
   const end=point(next,0,2.15),k=1-gap/8
   p.x+=(end.x-p.x)*k*k;p.z+=(end.z-p.z)*k*k
   p.h+=angle(end.h-p.h)*k
  }
  if(live&&e.to==='P'&&gap<8&&gap>0){
   const hub=point(e,e.len),radius=dist(hub,p)
   if(radius<2.56&&radius>.001){
    p.x=hub.x+(p.x-hub.x)*2.56/radius
    p.z=hub.z+(p.z-hub.z)*2.56/radius
   }
  }
  Object.assign(a,p)
 }
}
export function nearby(g){
 let closest=Infinity
 for(const a of [...g.cars,...g.folks]){
  const {ahead,side}=relative(g,a)
  if(!a.away&&ahead>0&&Math.abs(side)<(a.activity?1.65:1.98))closest=Math.min(closest,ahead)
 }
 return closest
}
function transition(g,e,next){
 const old=project(e,g,g.u)
 g.u=old.s;g.d=old.d
 if(e.len-g.u<13){
  const candidates=choices(e).map(n=>({n,...project(n,g,0),error:Math.abs(angle(g.h-point(n,0).h))}))
  const selected=candidates.filter(o=>o.s>=0&&Math.abs(o.d)<6&&o.error<.95)
   .sort((a,b)=>a.error-b.error)[0]
  if(selected&&(selected.s>2.8||selected.n===next&&selected.error<.72)){
   if(g.next&&selected.n!==next)message(g,'Route updated')
   g.edge=selected.n.id;g.u=selected.s;g.d=selected.d;g.next=null
  }
 }
 const road=edges[g.edge],gap=Math.min(g.u,road.len-g.u)
 g.yaw=angle(g.h-point(road,g.u).h)
 const offset=Math.abs(g.d-strip(road,g.u))
 const ramp=road.id==='IJ'&&g.d>0?4*clamp(Math.min(g.u-1190,1530-g.u)/100,0,1):0
 if(gap< -9||gap>11&&Math.abs(g.d)>(road.road.zone==='express'?8.3+ramp:5.45)&&offset>3.15||
  road.id==='WE'&&Math.abs(g.u-places.diner.s)<14&&g.d>6&&g.d<13.65){
  collision(g,'Road edge');recover(g)
 }
}
function motor(g,input,dt,nav){
 const {e,next,junction}=nav,v=g.v,abs=Math.abs(v),car=fleet[g.vehicle]
 const manual=input.turn||0
 const look=clamp(4+abs*.62,5,16)
 const to=relative(g,course(g,next,look))
 const guide=Math.atan2(2*car.wheelbase*to.side,Math.max(4,to.side**2+to.ahead**2))
 const steerStrength=g.assist===1?.52:g.assist===2?1:0
 const target=manual?manual*clamp(4.85/(abs+5),.085,.61):v>=0?guide*steerStrength:0
 if(g.school)g.life.guide=manual?0:guide*steerStrength
 g.steer+=(clamp(target+(g.life?.pull||0),-.62,.62)-g.steer)*(1-Math.exp(-dt*10))
 const dirt=e.road.dirt||Math.abs(g.d)>(e.road.zone==='express'?12.44:4.76)&&Math.abs(g.d-strip(e,g.u))>2.4
 g.surface=dirt?'gravel':input.wet?'wet':'asphalt'
 const l=g.life
 // Match the deck rendered on the Hill Country road in both directions.
 const frozenDeck=g.roam&&e.road.zone==='hills'&&Math.abs((e.rev?e.len-g.u:g.u)-560)<55&&l.season>=2&&(input.wet||l.days.depth>.1)
 const patch=frozenDeck?'ice':l?.patch
 if(frozenDeck)g.surface='ice'
 const snow=l?.days?.depth||l?.pack||0
 let grip=car.grip*(1-(l?.damage||0)*.36)*(1-snow*.48)*(patch==='ice'?.17:patch==='water'&&abs>9?.24:dirt?.54:input.wet?.62:1)*(1-(l?.wear||0)*.0015)
 const request=v*v*Math.tan(g.steer)/car.wheelbase
 let lat=clamp(request,-grip,grip),yaw=0
 const gas=Number(input.gas||0),brake=Number(input.brake||l?.autoBrake||0)
 if(g.school||g.roam){
  const result=traction(g,input,dt,grip,request,brake*(input.gentle?.38:1))
  lat=result.lat;grip=result.grip;yaw=result.yaw
  if(g.roam)yaw+=(input.gust||0)*Math.sin(g.elapsed*.7)*Math.min(abs/20,1)*.012
  l.condensation=clamp((l.condensation||0)+dt*(l.defrost?-.27:input.wet?.032:-.04),0,.58)
 }
 if(brake||input.reverse||gas)g.cruise=0
 const gears=car.gears
 if(abs/gears[g.gear-1]>9.7&&g.gear<gears.length)g.gear++
 else if(g.gear>1&&abs/gears[g.gear-2]<7.6)g.gear--
 const ratio=gears[g.gear-1]
 const rpm=clamp(810+abs/ratio*472+gas*560,810,6800)
 g.rpm+=(rpm-g.rpm)*Math.min(1,dt*9)
 const drag=.29+.017*abs+v*v*car.drag+(dirt?g.school?.county?.12+.54*clamp(abs/9,0,1):.66:0)
 const power=car.drive*(.81+.26*Math.sin(Math.PI*g.rpm/6800))/Math.sqrt(ratio)
 let thrust=brake?0:input.reverse?-2.75:gas*power
 if(g.cruise)thrust=drag+clamp((g.cruise-v)*3,-2,power)
 let decel=brake*(input.gentle?Math.min(3,grip):grip)
 if(g.cruise){
  let target=g.cruise
  for(const a of g.cars){
   if(Math.abs((a.lateral||2.15)-g.d)>2.25||a.edge!==g.edge||a.u<=g.u||a.u-g.u>70)continue
   const gap=a.u-g.u-6
   target=Math.min(target,Math.max(0,a.v+.54*(gap-1.25*abs)),Math.sqrt(Math.max(0,a.v*a.v+grip*gap)))
  }
  if(target<.1||v>target){
   thrust=0;decel=Math.max(decel,Math.min(grip,Math.max(0,2*(v-target))))
  }
 }
 // Assisted turns slow on approach. The player still handles signals and destinations.
 if(!g.school&&g.assist===2&&!manual&&v>0){
  const turn=Math.abs(bend(e,next))>.65
  const toWindow=e.id==='WE'?places.diner.s-g.u:Infinity
  const corner=Math.min(turn?junction:Infinity,toWindow> -90?toWindow-75:Infinity)
  const limit=corner===Infinity?(g.u<13?4.8:31):Math.sqrt(15+Math.max(0,corner-12)*grip*1.35)
  if(v>limit||g.u<12&&v>4.8){thrust=0;decel=Math.max(decel,grip*.79)}
 }
 g.load=Math.max(0,thrust/power)
 if(l){
  if(g.school||g.roam){
   l.abs=!!(brake&&!input.gentle&&abs>3&&grip<6)
   if(l.abs)decel*=.95+.05*Math.sin(g.elapsed*72)
   // Engine damage limits available torque. Do not also penalize tire-limited launches.
   thrust*=1-(l.damage||0)*(.22+.4*clamp(abs/9,0,1))
   l.tc=thrust>grip*.86
   if(l.tc)thrust=grip*.86
   if(l.powerLoss)thrust=0
  }
  if(l.flat&&!g.school){g.cruise=0;if(abs>6){thrust=0;decel=Math.max(decel,2.6)}}
  if(l.flat&&g.school)thrust-=abs>.2?.94:0
  if(!l.fuel){thrust=0;g.cruise=0}
  if(abs>.1)thrust-=9.81*l.grade
  l.slip+=((Math.abs(lat)>.96*grip&&grip<4?lat*.067:0)-l.slip)*dt*4
  for(let i=0;i<4;i++){
   const axle=i<2?1:-1,side=i%2?1:-1
   const road=Math.sin((g.s+axle*car.wheelbase*.5)*2.14+side)*abs*(dirt?.0017:.00017)
   const load=road-axle*g.acceleration*.004-side*lat*.004+(i===1?l.shock*.17:0)
   l.springs[i]+=(load-l.springs[i])*dt*13
  }
 }
 const speed=v+thrust*dt
 g.v=clamp(Math.sign(speed)*Math.max(0,Math.abs(speed)-(drag+decel)*dt),-5,31)
 g.acceleration+=((g.v-v)/dt-g.acceleration)*Math.min(1,dt*7)
 g.h=angle(g.h+((abs>.05?lat/v:0)+yaw)*dt)
 g.x+=Math.sin(g.h+(l?.slip||0))*v*dt;g.z-=Math.cos(g.h+(l?.slip||0))*v*dt
 g.trip+=abs*dt;g.odometer+=abs*dt;g.s+=v*dt
 if(g.leg===1){
  const threshold=g.job==='breakfast'?4.6:6
  g.coffee=Math.max(0,g.coffee-dt*Math.max(0,Math.hypot(lat,g.acceleration)-threshold)*1.7)
 }
}
function arrive(g,p){
 g.hold=0;g.cruise=0;g.v=0
 g.visits[p.id]=(g.visits[p.id]||0)+1
 if(g.pin){g.pin=null;message(g,g.visits[p.id]>1?'Welcome back · '+p.name:'Arrived · '+p.name);return}
 g.leg++
 if(g.leg===1){message(g,(g.visits[p.id]>1?p.owner+' · Welcome back! ':'')+jobs[g.job].cargo+' collected · '+destination(g).name);return}
 const result={job:g.job,seconds:Math.round(g.elapsed-g.started),miles:g.trip/1609,remaining:Math.round(g.coffee),contacts:g.bumps,reds:g.reds,vehicle:g.vehicle}
 if(g.life){
  result.pay=Math.max(5,Math.round(result.remaining*.22)-g.bumps*2)
  g.life.cash+=result.pay
 }
 g.log.unshift(result);g.log.length=Math.min(g.log.length,10);g.total++
 const grade=Math.max(0,result.remaining-10*g.bumps-5*g.reds)
 g.best[g.job]=Math.max(g.best[g.job]||0,grade)
}
export function seriousStop(g){
 const fx=g.life?.impact
 return !!fx?.serious&&g.elapsed-fx.at<4.2
}
export function simulate(g,input,dt){
 if(g.leg===2)return
 if(seriousStop(g)){
  g.elapsed+=dt;g.cooldown-=dt;g.v=0;g.cruise=0
  g.life.shock=Math.max(0,g.life.shock-3*dt)
  recordFrame(g)
  return
 }
 if(g.life)g.life.pedal=!!input.brake
 if(g.life?.days&&!g.school){
  const d=g.life.days
  if(!blocked(g.edge))delete d.enteredStage
  else d.enteredStage??=worksDay(g)
 }
 const nav=plan(g),signal=signalAhead(g)
 if(g.life?.days)signal.color=countyLight(nav.e,g.elapsed)
 if(g.life)g.life.weekend=!!input.weekend
 g.hour=input.hour??(6.38+g.elapsed/150)%24
 g.elapsed+=dt;g.cooldown-=dt;g.notice-=dt
 g.trafficTime+=dt
 if((!g.school||g.school.county)&&g.trafficTime>=1/20){advanceTraffic(g,g.trafficTime);g.trafficTime=0}
 if(g.life&&!g.walk)advance(g,input,dt,collision)
 if(g.school&&g.assist===2&&!g.school.exam&&!input.brake){
  for(const b of g.cars){
   const q=relative(g,b)
   if(q.ahead>0&&q.ahead<g.v*g.v/(input.wet?8:13)+8&&Math.abs(q.side)<2.05&&g.v>b.v*Math.cos(g.h-b.h)+1)g.life.autoBrake=true
  }
 }
 if(g.walk){
  g.v=0
  return
 }
 if(seriousStop(g)){recordFrame(g);return}
 motor(g,input,dt,nav)
 if(blocked(g.edge)&&worksDay(g)===2&&g.u<100){
  g.life.turnBack=g.u>15
  if(g.u>57.3){put(g,nav.e,57.3);g.life.turnBack=true}
 }
 transition(g,nav.e,nav.next)
 if(g.life?.days)roadRules(g,nav.e,nav.junction)
 if(!g.controlLight&&signal.color==='red'&&signal.gap>0&&signalAhead(g).gap<=0){g.reds++;message(g,'Red light crossed')}
 if(g.school&&!g.school.county)return
 for(const a of [...g.cars,...g.folks]){
  if(a.away||Math.abs(g.x-a.x)>5||Math.abs(g.z-a.z)>5)continue
  const {ahead,side}=relative(g,a)
  if(a.activity){
   if(Math.abs(g.v)<.35)continue
   if(Math.abs(side)<1.24&&Math.abs(ahead)<2.22){
    const kind=a.activity==='bike'?'cyclist':a.activity==='child'?'child':'pedestrian'
    collision(g,'Road user contact',side,kind,Math.abs(g.v),a)
   }else if(a.activity==='dogwalk'){
    const dog=relative(g,shift(a,.61,.82))
    if(Math.abs(dog.side)<1.21&&Math.abs(dog.ahead)<2.58)collision(g,'Dog contact',dog.side,'dog',Math.abs(g.v),a)
   }
  }else if(Math.abs(side)<(a.motorcycle?1.32:1.85)&&Math.abs(ahead)<4.1)collision(g,'Vehicle contact',side,a.motorcycle?'cyclist':'',Math.hypot(g.v-a.v*Math.cos(g.h-a.h),a.v*Math.sin(g.h-a.h)),a)
 }
 if(g.community)for(const a of g.community){
  if(Math.abs(a.x-g.x)>5||Math.abs(a.z-g.z)>5)continue
  const r=relative(g,a)
  if(a.type==='island'&&Math.abs(r.side)<1.78&&Math.abs(r.ahead)<2.68){
   collision(g,'Road edge',r.side)
  }else if(contactKind(a.type)){
   const kind=contactKind(a.type)
   const length=kind==='cyclist'?.91:.31
   if(Math.abs(r.side)<.96+(a.width??.29)&&Math.abs(r.ahead)<2.2+(a.length??length)&&Math.abs(g.v)>.35)
    collision(g,'Road user contact',r.side,kind,Math.abs(g.v),a)
  }else if(a.width&&Math.abs(r.side)<.96+a.width&&Math.abs(r.ahead)<2.2+a.length){
   collision(g,['car','panel'].includes(a.type)?'Vehicle contact':'Obstacle contact',r.side)
  }
 }
 if(!g.life)for(const e of g.events){
  const p=at(e.s)
  if(e.time<0&&dist(p,g)<48&&relative(g,p).ahead>0)e.time=0
  if(e.time>=0&&e.time<5){
   e.time+=dt
   if(dist(g,at(e.s,e.side*(7-e.time*3.6)))<2.35&&!e.touched){e.touched=true;collision(g,'Wildlife contact')}
  }
 }
 for(const p of Object.values(places))if(!g.found.includes(p.id)&&dist(g,p)<25){
  g.found.push(p.id);message(g,'Discovered · '+p.name)
 }
 const p=nav.dest
 if(p&&g.edge===p.road&&Math.abs(g.u-p.s)<7&&Math.abs(g.d-strip(nav.e,g.u))<1.9&&Math.abs(g.v)<.22){
  g.hold+=dt
  if(g.hold>=1.2)arrive(g,p)
 }else g.hold=0
 recordFrame(g)
}
export function recordFrame(g){
 if(g.school)return
 if(!g.history.length||g.elapsed-g.history.at(-1).elapsed>=.098||g.life?.impact?.at===g.elapsed){
  const {history,log,best,roam,...frame}=g
  history.push({...frame,curbMemory:undefined,life:g.life&&{...g.life,springs:[...g.life.springs],days:g.life.days&&{...g.life.days},encounters:g.life.encounters.map(o=>({...o,members:o.members.map(m=>({...m}))}))},cars:g.cars.map(a=>({...a})),events:g.events.map(a=>({...a}))})
  if(history.length>100)history.shift()
 }
}

export const saveKey='slideways.open-road.hollow.v1'
export function saveTrip(g,weather,sound,wipers){
 const {history,folks,walk,inside,room,notice,note,...state}=g
 return JSON.stringify({state,weather,sound,wipers})
}
export function restoreTrip(raw){
 try{
  const {state:s,weather,sound,wipers}=JSON.parse(raw)
  if(!Object.hasOwn(edges,s.edge)||!Object.hasOwn(fleet,s.vehicle)||!Object.hasOwn(jobs,s.job)||
   ![0,1,2].includes(s.leg)||![0,1,2].includes(s.assist)||![s.x,s.z,s.u,s.h,s.elapsed,s.odometer].every(Number.isFinite)||
   !Array.isArray(s.cars)||!s.cars.every(a=>Object.hasOwn(edges,a.edge))||
   !Array.isArray(s.log)||s.leg===2&&!s.log.length||![20,drivers.length].includes(s.cars.length)||!s.log.every(t=>Object.hasOwn(jobs,t.job)&&Object.hasOwn(fleet,t.vehicle)&&Number.isFinite(t.miles))||!Array.isArray(s.found)||!Array.isArray(s.events)||s.events.length!==2||
   !Number.isInteger(weather)||weather<0||weather>7||s.pin&&!Object.hasOwn(places,s.pin))return null
  if(s.life&&(!Array.isArray(s.life.encounters)||!Array.isArray(s.life.springs)||s.life.practice||!Array.isArray(s.life.memories)))return null
  const g={...create(s.job,s.seed),...s,v:0,cruise:0,gear:1,rpm:850,acceleration:0,load:0,steer:0,hold:0,history:[]}
  if(g.cars.length===20)g.cars.push(...drivers.map(spawnCar).slice(20))
  populate(g)
  return {g,weather,sound:!!sound,wipers:!!wipers}
 }catch{return null}
}
