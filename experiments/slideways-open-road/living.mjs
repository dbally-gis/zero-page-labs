import {launch,airborne} from './contact-motion.mjs'
import {clamp,message,angle} from './drive.mjs'
import {edges,point,places,relative,dist,shift,strip} from './network.mjs'

// Rural grade is shared by the terrain mesh, suspension, mirrors and drivetrain.
export function elevation(x,z){
 if(x< -4000)return 0
 if(Math.abs(x+2400)<60&&Math.abs(z-200)<65)return 5+(200-z)*.10
 const n=clamp((-z-330)/245,0,1)
 const south=clamp((z-570)/200,0,1)
 const high=clamp((-z-1170)/540,0,1)
 return high*high*(3-2*high)*(23+11*Math.cos((x+280)/136))+n*n*(3-2*n)*(12+5*Math.cos(x/78)+3*Math.sin(x/44))+
  south*south*(3-2*south)*(5+3*Math.sin(x/70))
}
export function grade(p){
 const a=shift(p,0,3),b=shift(p,0,-3)
 return (elevation(a.x,a.z)-elevation(b.x,b.z))/6
}
export const animals={
 armadillo:[2.63,.38,'Armadillo'],deer:[4.9,.9,'Doe and fawn'],duck:[1.48,.32,'Ducks'],dog:[4.1,.51,'Loose dog'],
 squirrel:[5.8,.24,'Squirrel'],raccoon:[2.5,.4,'Raccoon'],opossum:[1.83,.41,'Opossum']
}
export const drills={
 deer:['Deer at dawn',0,'Scan the tree line. A second deer may follow.'],
 duck:['Ducks at Willow Lake',1,'Stop short. Wait for the last duckling.'],
 squirrel:['Squirrel dash',0,'Stay in your lane. Watch the shoulder.'],
 raccoon:['Raccoon at night',3,'Watch for reflected eyes. H changes beams.'],
 opossum:['Opossum in rain',2,'Watch the verge. W toggles wipers.'],
 armadillo:['Armadillo crossing',4,'Watch for a low silhouette moving through the grass.'],
 crosswalk:['Pedestrian crossing',1,'Watch the right sidewalk. Stop before the pedestrian enters your lane.'],
 dog:['Loose dog',1,'Slow down. The dog may double back.'],
 tree:['Falling tree',5,'Stop before the trunk. Wait for clearance.'],
 branch:['Storm debris',6,'Spot the branch and stop short.'],
 ladder:['Lost ladder',1,'Stop clear of the ladder.'],
 tire:['Night highway',3,'H changes beams. Watch for tire tread.'],
 pot:['Broken pavement',1,'Ease below 12 mph before the potholes.'],
 works:['Road crew',1,'Pass the cones below 12 mph.'],
 rail:['Freight crossing',4,'Stop behind the line until the gate lifts.'],
 flood:['Flooded road',5,'Stop before the water. Do not enter.'],
 ice:['Black ice',7,'Brake gently before the icy curve.'],
 water:['Standing water',2,'Slow down before the puddles. Feel the loss of grip.'],
 brake:['Sudden braking',1,'Leave a gap. Stop behind the lead car.'],
 fog:['Fog stop',7,'Find the vehicle in the mist. Stop behind it.'],
 glare:['Low sun',0,'A car pulls out ahead. Brake early.'],
 beam:['Oncoming high beams',3,'Dip your lights with H. Track the edge line.'],
 parked:['Parked-car gap',1,'Keep clear of the parked cars.'],
 parking:['Reverse parking',1,'Back into the gold bay using B and the mirrors.'],
 exit:['Driveway exit',1,'Look both ways with Q and E. Yield before merging.'],
 queue:['Diner queue',0,'Follow the line. Stop at the pickup window.']
}
const stopped=['tree','branch','ladder','tire','flood','brake','glare','fog']
const gradual=['ice','water','pot','works']
export function incident(kind,edge,u,seed=0){
 const e=edges[edge],p=point(e,u),side=seed>.5?-1:1
 const count=kind==='duck'?5:kind==='deer'?2:1
 return {...p,kind,edge,u,side,seed,t:-1,hold:0,clear:false,hit:false,reported:false,
  members:Array.from({length:count},(_,i)=>({delay:i*(kind==='duck'?.64:1.24)+(i===4?1.9:0),
   off:side*(6.2+i*.36),along:(seed-.5)*2,scale:i?(kind==='duck'?.59:.72):1,phase:0}))}
}
export function enable(g){
 if(g.life?.practice)return
 const rand=i=>Math.abs(Math.sin(g.seed*334+i*47.31)*15371)%1
 const pick=(list,i)=>list[Math.floor(rand(i)*list.length)]
 // Merge by location so existing offline saves get the new crossings just once.
 const countySites=[['WA',278,'cart'],['WA',535,'reverse'],['AB',245,'duck'],['BC',380,'deer'],['BC',765,'squirrel'],['CD',315,'rail'],['DG',830,'crew'],['GI',711,'nails'],['IJ',1170,'cargo'],['JE',651,'brake']]
 const neighborhood=[['EW',2130,'duck'],['PM',297,'squirrel'],['ML',106,'duck'],['WP',65,'squirrel']]
 function addCrossings(){
  countySites.forEach(([id,u,k],i)=>{
   if(!g.life.encounters.some(o=>o.edge===id&&o.kind===k))g.life.encounters.push(incident(k,id,u+rand(109+i)*12,rand(128+i)))
  })
  neighborhood.forEach(([id,u,k],i)=>{
   if(!g.life.encounters.some(o=>o.edge===id&&o.kind===k&&Math.abs(o.u-u)<33))
    g.life.encounters.push(incident(k,id,u+rand(70+i)*18,rand(83+i)))
  })
 }
 if(g.life)return addCrossings()
 const sites=[
 ['EW',95,pick(['works','pot','parked'],0)],['EW',745,'rail'],['EW',1340,'dog'],
 ['EW',1970,pick(['dog','squirrel','duck'],1)],['WP',160,'parked'],
 ['WE',270,'deer'],['WE',865,pick(['ladder','branch','tire','pot'],2)],
 ['WE',1390,'rail'],['WE',2290,pick(['raccoon','opossum','armadillo','deer'],3)],
 ['WE',2640,'brake'],['PN',126,'duck'],['NH',140,'pot'],['NH',630,'tree'],
 ['HL',200,'works'],['SF',175,'squirrel'],['FE',242,'water'],['ML',215,'glare'],['MS',300,'dog']]
 g.life={cash:45,fuel:86,wear:0,paint:0,owned:['sedan','truck','coupe'],memories:[],high:false,blink:0,
  mirror:0,springs:[0,0,0,0],slip:0,visits:{},encounters:sites.map(([id,u,k],i)=>incident(k,id,u+rand(i+6)*32,rand(i+28)))}
 addCrossings()
}
export function setupPractice(g,id,put){
 enable(g)
 const edge=id==='duck'?'PN':id==='queue'?'WE':id==='ice'?'WE':id==='deer'||id==='rail'?'WE':'EW'
 const at=id==='queue'?places.diner.s:id==='duck'?164:id==='ice'?529:id==='deer'?283:id==='rail'?382:2085
 const e=edges[edge]
 put(g,e,at-(id==='parking'?-8:id==='queue'?120:id==='exit'?24:136))
 if(id==='parking'||id==='exit'){
  g.assist=0
  const d=id==='parking'?1.5:4.42
  Object.assign(g,point(e,g.u,d),{d})
 }
 g.life.practice=id;g.life.encounters=[incident(id,edge,at,g.seed)]
 g.life.high=id==='beam'
 g.cars=[]
 g.folks=[];g.events=[]
}
export function members(o){
 const {kind,t}=o
 if(animals[kind])return o.members.map((m,index)=>({index,...shift(o,m.off,m.along),h:o.h+(m.back?1:-1)*o.side*Math.PI/2,
  moving:m.moving,scale:m.scale,phase:m.phase,radius:animals[kind][1]*m.scale}))
 if(kind==='cart')return [{...shift(o,6.6-clamp(t,0,8)*1.64,Math.sin(t)*.58),radius:.58}]
 if(kind==='reverse')return [{...shift(o,7.15-4.98*clamp(Math.min(t/3,(8-t)/2),0,1)),h:o.h+1.57,radius:2.26}]
 if(kind==='crew')return [{...shift(o,t%16<8?2.15:-2.15),radius:1.65}]
 if(kind==='cargo')return [{...shift(o,2.2,-3*Math.max(0,2-Math.max(t,0))**2),radius:.81}]
 if(kind==='exit')return [{...shift(o,2.15,-65+Math.max(0,o.t)*11),radius:1}]
 if(kind==='parked'||kind==='parking')return [-1,1].map(i=>({...shift(o,kind==='parking'?3.82:4.26*i,8*i),radius:1}))
 if(kind==='queue')return [0,1].map(i=>({...point(edges[o.edge],o.u-14-i*10+Math.max(0,t-6-i*2)*3,strip(edges[o.edge],o.u-14-i*10+Math.max(0,t-6-i*2)*3)),radius:1,away:t>=11+i*2}))
 if(kind==='beam')return [{...shift(o,-2.15,40-Math.max(0,t)*15),h:o.h+Math.PI,radius:1}]
 if(kind==='brake'||kind==='glare'||kind==='fog'){
  const z=kind==='brake'?-2*Math.max(0,3-Math.max(0,t))**2:0
  return [{...shift(o,kind==='glare'?2.15+4*clamp(1-t/2,0,1):2.15,z),radius:1}]
 }
 return [{...shift(o,kind==='tree'||kind==='rail'||kind==='flood'?0:2.15),radius:['rail','flood','tree'].includes(kind)?5:1}]
}
export const blocked=o=>!o.clear&&o.t>=0&&(o.kind!=='rail'||o.t<12)&&!['exit','beam','ice','water','pot','works','nails'].includes(o.kind)
function animalStep(o,dt){
 const speed=animals[o.kind][0]
 for(const m of o.members){
  if(m.bounce){
   const b=m.bounce,flight=airborne(b.path,o.t-b.start)
   m.off=b.from+flight.side*Math.cos(b.angle)+flight.forward*Math.sin(b.angle)
   m.along=b.along+flight.forward*Math.cos(b.angle)-flight.side*Math.sin(b.angle)
   m.moving=false
   continue
  }
  const t=o.t-m.delay
  const pause=o.kind==='deer'?.43:o.kind==='opossum'?1.5:o.kind==='dog'?.68:.18
  const start=6.2+o.members.indexOf(m)*.36
  const freeze=o.kind==='squirrel'||o.kind==='dog'
  m.progress=(m.progress||0)+(t>pause?dt*(o.pace||1):0)
  const progress=m.progress
  m.back=freeze&&progress>1.1&&o.seed>.36
  const distance=m.back?2*1.1*speed-speed*progress:speed*progress
  m.off=o.side*clamp(start-distance,-10,10)
  m.moving=progress>0&&Math.abs(m.off)<10
  if(m.moving)m.phase+=dt*(o.kind==='deer'?13:18)
  m.along=(o.seed-.5)*2+Math.sin(progress*1.6)*.4+Math.min(progress,5)*.24
 }
 if(o.members.every(m=>m.bounce?o.t-m.bounce.start>=m.bounce.path.duration+.48:Math.abs(m.off)>8.8&&o.t>m.delay+pauseFor(o)))o.clear=true
}
const pauseFor=o=>o.kind==='opossum'?1.5:.7
export function roadUsers(g){
 const list=[]
 for(const o of g.life.encounters){
  if(!blocked(o))continue
  if(animals[o.kind]||o.kind==='rail'){
   for(const side of [-2.15,2.15])list.push({...shift(o,side),activity:'hazard'})
  }
  for(const p of members(o))list.push({...p,activity:'hazard'})
 }
 return list
}
function result(g,o,success,why){
 if(o.reported)return
 o.reported=true
 if(g.roam)return
 const line=(success?'Clear · ':'Review · ')+why
 message(g,line)
 if(g.life.practice)g.life.result=line
}
export function advance(g,input,dt,contact){
 const l=g.life
 l.dirt=Math.min(130,(l.dirt||0)+dt*Math.abs(g.v)*(g.surface==='gravel'?.18:input.wet?.009:0))
 l.crossing=false;l.grade=grade(g)
 if(!l.practice){
  for(const [edge,u,name] of [['WE',1680,'Cedar Creek'],['NH',491,'Old windmill'],['WE',1110,'Pine Ridge overlook']]){
   if(g.edge===edge&&Math.abs(g.u-u)<12&&!l.memories.includes(name)){
    l.memories.push(name);message(g,'Found · '+name)
   }
  }
 }
 l.patch='';l.autoBrake=false;l.glare=Math.max(0,(l.glare||0)-dt)
 l.fuel=Math.max(0,l.fuel-dt*(.001+Math.abs(g.v)*(.0012+g.load*.0018)))
 l.shock=Math.max(0,(l.shock||0)-dt*3)
 l.horn=Math.max(0,(l.horn||0)-dt)
 for(const o of l.encounters){
  if(!l.practice&&!o.generated&&o.t<0){
   if(o.edge==='FE')o.kind=input.storm?'flood':input.wet?'water':'pot'
   if(o.edge==='ML')o.kind=input.night?'beam':'glare'
   if(o.edge==='WE'&&o.u>2600)o.kind=input.fog?'fog':input.night?'beam':'brake'
  }
  const k=o.kind
  if(k==='crosswalk'){
   const gap=-relative(o,g).ahead
   if(o.t<0&&gap<52)o.t=0
   if(o.t>=0)o.t+=dt
   if(!o.reported&&!l.result){
    if(gap<0&&o.t<6.4)result(g,o,false,'Wait until the crossing is clear')
    else if(o.t>=6.4)result(g,o,true,'Pedestrian clear')
   }
   continue
  }
  if(o.clear&&l.practice)continue
  if(o.clear&&!l.practice){
   if(dist(g,o)>260){Object.assign(o,incident(k,o.edge,o.u,(o.seed+.38197)%1),{called:false})}
   continue
  }
  if(Math.abs(o.x-g.x)>220||Math.abs(o.z-g.z)>220)continue
  const {ahead,side}=relative(o,g),gap=-ahead
  const range=animals[k]?(k==='duck'?45:k==='squirrel'?42:k==='dog'&&l.practice&&o.side===1?30:54)+o.seed*12:k==='exit'?140:k==='rail'?95:k==='beam'?82:k==='glare'?44:k==='queue'?43:75
  if(o.t<0&&Math.abs(gap)<range&&Math.abs(side)<(k==='queue'?17:13))o.t=0
  if(o.t<0)continue
  if(k==='flood'&&Math.abs(gap)>50)l.turnBack=false
  if(k==='exit'&&o.t<4.6&&side<3.6)o.hit=true
  o.t+=dt
  if(animals[k]){
   // React to a fast approach, then keep the group together until the last animal is clear.
   if(o.t<=dt)o.pace=clamp(.82+Math.abs(g.v)/62,.82,1.27)
   if(l.horn&&k!=='duck')o.pace=Math.min(1.48,o.pace+dt)
   if(!o.clear)animalStep(o,dt)
   if(!o.called&&o.t>.4){
    o.called=true;l.sound=k;l.soundAt=g.elapsed;l.pan=o.side*.65
   }
   if(g.assist===2&&!l.practice&&!o.clear&&relative(g,o).ahead>0&&Math.abs(gap)<g.v*g.v/(input.wet?7.5:11)+9)l.autoBrake=true
  }
  if(k==='nails'){
   if(Math.abs(gap)<1.2&&Math.abs(side-2.15)<1.36){
    if(Math.abs(g.v)>8){l.flat=true;l.shock=1;message(g,'Flat tire · Stop and press R to fit the spare');g.notice=8}
    o.clear=true
   }
   continue
  }
  if((k==='cart'||k==='reverse')&&o.t>8||k==='cargo'&&o.t>13||k==='crew'&&relative(g,o).ahead< -12)o.clear=true
  if(k==='crew'&&Math.abs(gap)<32&&o.t%16<8&&relative(g,o).ahead>0)message(g,'Road crew · Wait for green')
  if(k==='rail'&&o.t<1)l.crossing=true
  if(k==='rail'&&o.t>12){o.clear=true;result(g,o,!o.hit,'Gate open')}
  if(k==='beam'){
   if(l.high&&relative(g,members(o)[0]).ahead<85&&relative(g,members(o)[0]).ahead>0)o.hit=true
   if(o.t>12||relative(g,members(o)[0]).ahead< -4){
    o.clear=true;result(g,o,!o.hit,o.hit?'High beams stayed on':'Lights dipped')
   }
  }
  const distance=Math.abs(gap)
  const approaching=relative(g,o).ahead>0
  if(gradual.includes(k)){
   if(distance<8){
    l.patch=k
    if(g.v>(k==='ice'||k==='water'?9:5.5))o.hit=true
    if(k==='pot'&&distance<1.1&&Math.abs(side-2)<1.6)l.shock=Math.min(1,Math.abs(g.v)/11)
   }
   if(!approaching&&distance>10){o.clear=true;result(g,o,!o.hit,o.hit?'Slow before the surface changes':'Controlled speed')}
   continue
  }
  if(k==='exit'){
   const pass=relative(g,members(o)[0])
   if(Math.abs(pass.ahead)<4.25&&Math.abs(pass.side)<1.82&&!o.reported){
    contact(g,'Vehicle contact');o.hit=true;result(g,o,false,'Wait for the passing car')
   }
   if(ahead>8&&Math.abs(side-2)<1)result(g,o,!o.hit,o.hit?'Wait for the passing car':'Merged after yielding')
   continue
  }
  if(k==='queue'&&Math.abs(g.u-o.u)<6&&Math.abs(g.d-15.15)<2&&Math.abs(g.v)<.2&&o.t>10){
   o.hold+=dt;if(o.hold>1)result(g,o,!o.hit,'Pickup window')
  }
  if(k==='parking'&&distance<2.5&&side>3.05&&side<4.5&&Math.abs(g.v)<.15&&Math.abs(angle(g.h-o.h))<.21){
   o.hold+=dt;if(o.hold>1)result(g,o,!o.hit,'Parked in the bay')
  }
  if(stopped.includes(k)&&!o.clear){
   if(approaching&&distance<32&&Math.abs(g.v)<.25&&o.t>1)o.hold+=dt
   else o.hold=0
   if(o.hold>1.45){
    if(k==='flood'){
     l.turnBack=true
     result(g,o,!o.hit,'Stopped before the floodwater')
    }else{
     o.clear=true
     result(g,o,!o.hit,'Stopped '+Math.round(distance*3.28)+' ft from center')
    }
   }
  }
  if(!o.clear)for(const p of members(o)){
   if(p.away)continue
   const r=relative(g,p)
   if(k==='beam'&&r.ahead>0&&r.ahead<110){l.glare=clamp(1.15-r.ahead/130,.2,1);l.source=r.side/Math.max(5,r.ahead)}
   if(!blocked(o)||Math.abs(r.side)>p.radius+.89)continue
   if(g.assist===2&&!l.practice&&r.ahead>0&&r.ahead<g.v*g.v/(input.wet?8:12)+(k==='rail'||k==='flood'?15:7))l.autoBrake=true
   if(k==='flood'&&Math.abs(r.ahead)<10&&approaching){
    if(!o.hit){
     o.hit=true;contact(g,'Floodwater')
     if(l.practice)l.result='Review · Stop before the flooded section'
    }
    g.v=Math.min(0,g.v);g.cruise=0;l.turnBack=true
    continue
   }
   if(!o.hit&&Math.abs(r.ahead)<(k==='rail'?6:p.radius>=1&&['queue','parked','parking','brake','glare','fog'].includes(k)?4.25:2.3)){
    o.hit=true
    if(k==='dog'&&Math.abs(g.v)<.35){o.hit=false;continue}
    if(animals[k]){
     const m=o.members[p.index]
     m.bounce={start:o.t,from:m.off,along:m.along,angle:g.h-o.h+(g.v<0?Math.PI:0),path:launch(g.v,r.side,k)}
    }
    const vehicle=['reverse','queue','brake','glare','fog','parked','parking'].includes(k)
    contact(g,animals[k]?'Wildlife contact':vehicle?'Vehicle contact':'Obstacle contact',r.side,animals[k]?k:'')
    result(g,o,false,animals[k]?'Give the crossing more time':'Leave more stopping distance')
    if(!animals[k]&&k!=='rail')o.clear=true
   }
  }
  if(o.clear&&animals[k])result(g,o,!o.hit,'Last animal off the road')
  if(!approaching&&distance>4&&animals[k]&&!o.clear&&o.members.some(m=>!m.back&&m.off*o.side> -4.5)){
   result(g,o,false,'Wait for the whole group')
  }
  if(!approaching&&distance>16&&!animals[k]&&!['queue','parking','beam','flood'].includes(k)){
   if(k!=='beam')result(g,o,!o.hit&&(!stopped.includes(k)||o.clear),stopped.includes(k)?'Stop before the obstruction':'Passed the hazard')
   o.clear=true
  }
 }
}
