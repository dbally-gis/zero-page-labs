import {angle,clamp} from './drive.mjs'
import {relative,shift} from './network.mjs'
import {market,marketTraffic} from './market-lot.mjs'

export const locations=[
 ['Cedar Market',1,'Groceries'],['Oak Hill School',0,'Pickup'],['Westgate Mall',2,'Shopping'],
 ['Lower Garage',1,'Elevator'],['Juniper Grill',3,'Dinner'],['Holiday Market',4,'Shopping']
]
const tips=[
 ['Cart and child','Watch for a child following the cart.'],
 ['Second crossing','The shopper turns back for dropped keys.'],
 ['Dog walker','Leave room for the dog to pull ahead.'],
 ['Opening door','Watch the door beside the empty space.'],
 ['Waiting driver','A wave does not clear the other lane.'],
 ['Space seeker','The driver ahead can stop to take a space.'],
 ['Two reversing cars','Wait for the opposite car to finish.'],
 ['Impatient driver','Keep checking the aisle even if someone honks.']
]
export const bays=[-11.4,0,11.4]
const half=Math.PI/2
export function prepareTrip(g,options){
 const s=g.school,y=g.yard,o=y.origin,seed=s.seed
 const site=options.site??Math.min(locations.length-1,Math.floor(seed*locations.length)),[name,weather]=locations[site]
 const scene=Math.floor((seed*37%1)*8)
 const m=s.market=market(scene===6?.5:(seed*13%1))
 const trip=s.lot={site,name,scene,phase:'enter',equipped:options.equipped!==false,checks:new Set(),notes:[],best:Infinity}
 trip.weather=[0,2].includes(site)?[weather,1,2,4][Math.floor(seed*23%1*4)]:weather
 trip.reverseTip=m.tip
 trip.entryTip=tips[scene][1]
 m.name=tips[scene][0];m.tip=trip.entryTip
 y.site=site
 y.bays=bays.map(x=>({...shift(o,x),w:3.8,l:7}))
 y.goal=y.bays[1]
 const add=(type,x,z,w,l,h=0)=>y.boxes.push({...shift(o,x,-z),type,w,l,h})
 for(let j=-4;j<=4;j++){
  if(j%3)add(j===-1||j===4?'van':'car',j*3.8,0,2,4.6)
  if(j)add(j===2?'van':'car',j*3.8,16,2,4.6,Math.PI)
 }
 for(const args of [[0,-3.6,40,.24],[-20,12,.24,31],[-11,19,18,.24],[11,19,18,.24],[22,-6,.24,17],[22,22,.24,16],[31,0,.24,64]])add('curb',...args)
 Object.assign(g,shift(o,0,-27),{cars:[],sessionLabel:name})
 g.life.season=site===5?3:0
 g.life.flurries=site===5
}
function changeRows(g){
 const s=g.school,t=s.lot,y=g.yard
 // Keep the arrival layout intact for the recorded frames.
 const opposite=b=>b.h===Math.PI&&Math.abs(b.x-y.origin.x-t.bay)<.1
 const boxes=y.boxes.filter(b=>s.market.kind!=='opposite'||!opposite(b)).map(b=>{
  if(b.type==='car'&&Math.abs(b.z-y.origin.z)<1)return {...b,type:'van',z:b.z+.56}
  return b
 })
 if(t.bay!==0)boxes.push({...shift(y.origin),w:2,l:4.6,type:'car'})
 g.yard=s.yard={...y,boxes,parked:null,goal:y.bays.find(b=>b.x===t.bay+y.origin.x)}
 s.market.tip=t.reverseTip
 t.phase='reverse';t.returned=s.time
}
export function lotTraffic(g,input){
 const s=g.school,t=s.lot,o=g.yard.origin,m=s.market
 const x=g.x-o.x,z=g.z-o.z,time=s.time,list=[]
 const put=(type,id,x,z,h,extra={})=>{
  const car=type==='car',child=type==='child',cart=type==='cart'
  list.push({...shift(o,x,-z),type,id,h,w:car?1.94:cart?.78:child?.46:.58,l:car?4.4:cart?1.17:.62,moving:true,phase:time*6,...extra})
 }
 // Sidewalk routines, a loading family and a van returning along the far aisle.
 const loop=(time+12*s.seed)%24
 const unload=clamp((loop-4)/3,0,1)-clamp((loop-16)/3,0,1)
 put('person','parent',-15.3+unload*1.8,3.45+unload,half,{bag:true,phase:unload*10})
 put('child','pickup',-14,3.25+unload*1.65,Math.PI,{phase:unload*10})
 put('person','load',14.9,3.25+unload*.85,0,{bag:unload<.8,phase:unload*5})
 put('cart','basket',16,3.9,0,{moving:false})
 put(t.site===1?'child':'person','walk',-18+loop*1.5,-5.3,half,{phone:t.site!==1})
 put('person','return',18-loop*1.5,-6.2,-half,{bag:true})
 put('car','delivery',-18,16-loop*.79,0,{tall:true,paint:t.site===1?0xffbc24:0xe5e1d1})
 const dt=time-(t.previous??time)
 t.previous=time
 // Pause the actor's route clock while yielding, so it resumes from the same position.
 const yielding=old=>{
  const {side,ahead}=relative(old,g)
  return Math.abs(g.v)<.08&&Math.abs(side)<1.9&&ahead>0&&ahead<g.bodyLength/2+old.l/2+.8
 }
 if(t.phase==='enter'){
  if(z<24)t.entry??=time
  const waiting=g.actors.some(b=>['wave','pass','owner','phone','keys','seeker'].includes(b.id)&&yielding(b))
  if(waiting&&t.entry)t.delay=(t.delay||0)+dt
  const a=time-(t.entry??time)-(t.delay||0),dir=s.seed*17%1<.5?1:-1
  const cross=(type,id,d,speed,lane,extra)=>{
   if(Math.abs(d)<18)put(type,id,dir*d,lane,dir*Math.sign(speed)*half,{v:Math.abs(speed),...extra})
  }
  switch(t.scene){
   case 0:cross('cart','rolling',2.4*(a-3),2.4,10);cross('child','running',2.2*(a-4.6),2.2,9);break
   case 1:{
    const d=1.55*(a-2.7)
    if(d>0&&d<4)put('keys','keyring',0,9,0,{decor:true})
    cross('person','keys',d<2?d:4-d,d<2?1:-1,9,{bag:true})
    break
   }
   case 2:cross('dog','dog',1.6*(a-2.9),1,9,{leash:1.7});cross('person','owner',1.6*(a-2.9)-1.7,1,9+dir);break
   case 3:{
    const car=g.yard.parked.find(b=>Math.abs(b.x-o.x-3.8)<.1&&b.h===0)
    const door=clamp((a-5)*2,0,1)*clamp(10-a,0,1)
    if(door){
     t.door={...car,door}
     put('panel','door',2.8-.59*door,-.85,0,{w:1.15*door,l:1.1})
     put('person','exit',2.35,.35,0,{phase:0})
    }else t.door=null
    break
   }
   case 4:{
    const release=clamp((a-7)*2,0,22)
    if(release<22)put('car','wave',-5+release,10,half,{wave:a<7,braking:release===0})
    if(Math.abs(a-4)<4.2)put('car','pass',16-a*4,6,-half,{v:4})
    break
   }
   case 5:{
    // A driver approaching from the right pauses before taking the west bay.
    // If the player has already committed to that bay the driver holds back.
    const yieldToPlayer=waiting||x< -6&&z<10
    if(!yieldToPlayer&&t.entry)t.travel=Math.min(18,(t.travel||0)+dt)
    const clock=t.travel||0
    const arc=clamp((clock-8)*.33,0,half)
    const west=17-3.65*Math.min(clock,6)-6.5*Math.sin(arc)
    put('car','seeker',west,6.5*Math.cos(arc),arc-half,{
     paint:0xc18c36,braking:yieldToPlayer||clock>=6&&clock<8,indicator:clock<13?1:0,moving:arc<half})
    if(arc===half&&g.yard.bays.length===3){
     s.yard=g.yard={...g.yard,bays:g.yard.bays.slice(1)}
    }
    break
   }
   default:cross('person','phone',1.42*(a-3),1,8+(a-3)*.33,{phone:true})
  }
 }
 // Late arrivals also encounter activity, even after the initial crossing.
 if(t.phase==='enter'&&t.entry&&time-t.entry>18){
  const lap=(time-t.entry-18)%22
  if(lap<18)put('person','late',-17+1.9*lap,10.8-lap*.21,half-.11,{bag:true})
 }
 if(t.phase!=='enter'&&t.travel>=8+half/.33){
  put('car','seeker',-11.4,0,0,{paint:0xc18c36,parked:true,moving:false})
 }
 if(t.returned!=null){
  if(m.start!=null&&g.actors.some(b=>b.id?.startsWith('back-')&&b.moving&&['person','car'].includes(b.type)&&yielding(b)))m.delay=(m.delay||0)+dt
  const age=time-(m.start??time)
  const moving=marketTraffic(g,input)
  for(const [j,b] of moving.entries()){
   if(!j&&t.bay!==0&&m.kind!=='opposite')continue
   list.push({...b,x:b.x+t.bay,z:b.z+(j?1:2.25),id:j?'back-'+b.type:'opposite'})
  }
  if(t.scene===7&&age>1.7&&z<4&&!t.honk){
   t.honk=true;g.life.sound='horn';g.life.soundAt=g.elapsed
  }
 }
 // Continuous two-way traffic on the road beyond the stop line.
 for(const sign of [-1,1]){
  const d=((time*6+43*s.seed+(sign<0?31:0))%84)-42
  put('car','road'+sign,26-sign*1.75,d*sign,sign>0?Math.PI:0,{v:6,paint:sign>0?0xb44b32:0x31617a})
 }
 return list
}
export function lotSensors(g,body,obstacles,separate){
 const s=g.school,t=s.lot,back=t.phase==='reverse'||g.v<-.03||g.reverse
 g.backCamera=t.equipped&&back
 g.alert=null
 let best=1.45
 for(const b of obstacles){
  if(b.decor||!b.moving&&!t.equipped)continue
  const {side,ahead}=relative(body,b)
  if(!b.moving&&(Math.abs(side)>1.6||Math.abs(ahead)<body.l/2))continue
  const distance=separate(body,b)
  if(b.type==='child'&&b.id!=='pickup'&&b.id!=='walk'&&Math.abs(side)<5&&Math.abs(ahead)<12){
   if(!t.child||Math.abs(side)<t.child.side)t.child={time:s.time,id:b.id,side:Math.abs(side)}
  }
  if(b.moving&&Math.abs(g.v)>.05&&distance<t.best){
   t.best=distance;t.focus=b.id;s.event.closest=s.time
   t.lastBrake=g.braking?0:s.time-(t.brake??-Infinity)
  }
  if(!t.equipped)continue
  const cross=back&&b.moving&&ahead<0&&ahead>-9&&Math.abs(side)<6&&Math.abs(Math.sin(b.h-body.h))>.65
  if(!cross&&(distance>=best||Math.abs(side)>1.6||Math.abs(ahead)<body.l/2))continue
  if(g.alert?.cross&&!cross)continue
  best=distance
  g.alert={cross,side:Math.abs(side)<.42?0:Math.sign(side),distance:Math.max(0,distance),rear:ahead<0}
 }
}
export function progressTrip(g,i,dt){
 const s=g.school,t=s.lot,e=s.event,y=g.yard,o=y.origin,x=g.x-o.x,z=g.z-o.z
 const stopped=Math.abs(g.v)<.07
 if(i.brake)t.brake=s.time
 if(t.phase==='exit'&&s.looking)t.checks.add(s.looking<0?'exit left':'exit right')
 const hold=inside=>{s.hold=stopped&&inside?s.hold+dt:0;return s.hold>=1}
 const note=msg=>t.notes.push({time:s.time,msg})
 if(t.phase==='enter'){
  const bay=y.bays.find(b=>Math.abs(b.x-g.x)+.96+Math.abs(Math.sin(g.h))*g.bodyLength/2<1.9)
  const aligned=bay&&Math.abs(angle(g.h))<.22&&Math.abs(z)+g.bodyLength/2+.96*Math.abs(Math.sin(g.h))<3.5
  s.direction=aligned?'Hold still to park':z<4?'Center in gold · '+Math.abs(z).toFixed(1)+' m':'Park nose first in any gold bay'
  if(hold(aligned)){
   t.bay=bay.x-o.x;t.phase='visit';t.until=s.time+3;s.hold=0
   t.door=null;note('Parked')
  }
 }else if(t.phase==='visit'){
  s.direction=locations[t.site][2]+' · 20 minutes later…'
  if(s.time>=t.until)changeRows(g)
 }else if(t.phase==='reverse'){
  if(s.looking)t.checks.add(s.looking<0?'left':'right')
  if(i.mirror)t.checks.add('mirrors')
  if(g.v<-.04&&!t.moved){
   t.moved=true
   const missed=['left','right','mirrors'].filter(k=>!t.checks.has(k))
   note(missed.length?'Before reversing, no view input for '+missed.join(', '):'Both sides and mirrors checked')
  }
  s.direction=z<6?'Check again · B to reverse straight':z<10?'Back to the dashed line · '+(10-z).toFixed(1)+' m':'Brake · then steer right'
  if((z>9||z>5&&Math.abs(g.h)>.45)&&(stopped||g.v>0)){t.phase='aisle';note('Cleared the bay')}
 }else if(t.phase==='aisle'){
  s.direction=g.h<1.25?'↑ + → Turn right toward EXIT':'Follow EXIT · Stop at the white line'
  if(x>=15){t.phase='exit';s.hold=0}
 }else if(t.phase==='exit'){
  s.direction='Stop before the line · Check left and right'
  if(x>=16&&x+Math.sin(g.h)*g.bodyLength/2<=21&&stopped)t.stop=true
  if(t.stop)s.direction='Yield · Turn right onto the road'
  if(x>20.6){
   note(t.stop?'Stopped at the exit':'Missed the exit stop')
   if(!t.checks.has('exit left')||!t.checks.has('exit right'))note('No two-sided view input at the exit')
   t.phase='merge'
  }
 }else{
  s.direction='Right turn · Stay in the near lane'
  if(z>16&&x>22&&x<26.1&&Math.abs(angle(g.h-Math.PI))<.36&&g.v>0){
   e.reason=t.stop?'Trip complete':'Trip complete · Missed stop'
   e.result=t.stop?'Clear':'Review'
  }
 }
 g.lotPhase=t.phase
 if(Math.abs(x)>32||z>31||z< -7){e.reason='Left the lot route';e.result='Review'}
 if(e.result){e.end=s.time;s.results=[e];s.done=true}
}
