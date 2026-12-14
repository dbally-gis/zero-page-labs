import {cascade,chainKey,chains} from './reactions.mjs'
import {guidedPick} from './habits.mjs'
import {cast} from './cartoon.mjs'
import {create,put,simulate,collision,recordFrame,seriousStop,fleet} from './town.mjs'
import {enable,incident,members,animals} from './living.mjs'
import {initialize} from './days.mjs'
import {stage,situations,actorGap} from './situations.mjs'
import {edges,point,relative,dist,blocked,worksDay} from './network.mjs'
import {clamp,message} from './drive.mjs'
import {contactKind,closingSpeed,restoreBody} from './impact.mjs'
import {countyLight} from './community.mjs'
import {climate} from './climate.mjs'

export const intensity=['Sunday Drive','Everyday','Anything Can Happen','Mayhem']
// Seconds moving between encounters and chance of a second road user.
const rates=[[90,115,.07],[40,53,.2],[16,26,.45],[5,11,.77]]
const starts=['WA','PM','ML','WP','EW','AB','BC','GI','IJ','WE','DG','LF']
const titles={blackbirds:'Blackbird eruption',duck:'Duck parade',squirrel:'Squirrel dash',deer:'Doe and fawn',dog:'Loose dog',raccoon:'Raccoon',opossum:'Opossum',armadillo:'Armadillo',tree:'Downed tree',ladder:'Lost ladder',tire:'Tire tread',pot:'Pothole',branch:'Fallen branch',beam:'High beams',cart:'Loose cart',reverse:'Reversing car',water:'Standing water',ice:'Ice patch',nails:'Road debris',cargo:'Lost load',brake:'Sudden stop',cow:'Loose cattle',ambulance:'Emergency vehicle',runner:'Red-light runner',breakdown:'Stranded driver'}
const roadProps=new Set(['duck','squirrel','deer','dog','raccoon','opossum','armadillo','tree','branch','ladder','tire','pot','beam','cart','reverse','water','ice','nails','cargo','brake'])
function random(r){
 r.state=(Math.imul(r.state,1664525)+1013904223)>>>0
 return r.state/4294967296
}
function schedule(r,first=false){
 const [min,spread]=rates[r.level]
 r.wait=first?Math.min(min,7+random(r)*5):min+random(r)*spread
}
export function tune(g,level){
 const r=g.roam
 if(!r||!rates[level])return
 r.level=Number(level)
 if(!r.active)schedule(r)
}
export function newDrive(seed=Math.random(),level=2,vehicle='sedan'){
 const g=create('free',seed)
 enable(g);initialize(g)
 const r=g.roam={state:Math.floor(seed*4294967296),level,seen:0,near:0,log:[],recent:[],clip:[]}
 const edge=edges[starts[Math.floor(random(r)*starts.length)]]
 put(g,edge,Math.min(edge.len*.19,45+random(r)*135))
 g.assist=0;g.vehicle=vehicle;g.actors=[]
 g.life.encounters=[]
 g.life.days.offset=random(r)*24
 g.life.days.weatherSeed=random(r)
 g.life.season=Math.floor(random(r)*4)
 g.hour=climate('Sunrise',0,g.life).hour
 // Stagger traffic while preserving scheduled service routes and safe departure space.
 for(const c of g.cars){
  if(!c.service){
   c.u=25+random(r)*(edges[c.edge].len-50)
   for(let j=0;j<8&&g.cars.some(b=>b!==c&&b.edge===c.edge&&Math.abs(b.u-c.u)<19);j++)c.u=25+random(r)*(edges[c.edge].len-50)
   Object.assign(c,point(edges[c.edge],c.u,2.15))
  }
  if(dist(c,g)<35){c.u=clamp(c.u+(c.u>edges[c.edge].len/2?-80:80),5,edges[c.edge].len-5);Object.assign(c,point(edges[c.edge],c.u,2.15))}
 }
 schedule(r,true)
 return g
}
export function pool(g,input){
 const z=edges[g.edge].road.zone,night=input.night,high=z==='express'
 const country=['forest','park','ranch','hills'].includes(z)||['WE','we','NH','HN'].includes(g.edge)
 const ids=high?['ripple','freight','tire','cargo','breakdown','nails','ladder']:
  country?['deer','squirrel','tractor','branch','glance','pot','tree','breakdown','armadillo','weave']:
  ['squirrel','duck','dog','cart','reverse','leash','wheels','hidden','ball','glance','door','tailstop','delivery','undercar','trailing']
 if(!high&&!night&&!input.storm&&!input.fog){
  ids.push('blackbirds')
  if(country||z==='lake')ids.push('blackbirds')
 }
 if(z==='lake')ids.push('duck','trailing','squirrel')
 if(z==='ranch')ids.push('cow','cow')
 if(high&&g.edge==='IJ'&&g.u>1150&&g.u<1360)ids.push('merge')
 if(!high&&night)ids.push('beam','raccoon','opossum','loading')
 if(input.wet)ids.push('water','brake')
 if(g.life.season>=2&&(input.wet||g.life.days.depth>.1))ids.push('ice')
 if(input.storm&&!high)ids.push('tree','branch')
 if(input.fog)ids.push('brake')
 if(!high&&!country)ids.push('squirrel','duck')
 // Begin with a single familiar encounter before introducing chains.
 if(g.roam?.recent.length&&g.roam.level>=2&&g.v>8&&g.v<17&&!input.fog&&!input.storm){
  ids.push('chain-space','chain-debris')
  if(!high)ids.push('chain-crossing','chain-animals')
 }
 return ids
}
function compose(g,i){
 const r=g.roam,road=edges[g.edge],left=road.len-g.u
 const picks=pool(g,i).filter(id=>!r.recent.includes(id))
 let id=guidedPick(picks,random(r),r.focus)
 const compound=random(r)<rates[r.level][2],v=Math.max(6,g.v)
 const quiet=!compound&&random(r)<.32
 const range=chainKey(id)?Math.max(69,v*5.4):Math.max(48,Math.min(144,v*4.2+12))
 const site=g.u+range
 const event={id,edge:g.edge,u:g.u,site,v,r:random(r),delay:Math.max(.25,range/v-3.5),start:g.elapsed,quiet,compound,min:Infinity}
 const arrival=left/v
 if(g.v>3&&arrival>3&&arrival<6&&left>28&&['M','L','F'].includes(road.to)&&!blocked(g.edge)){
  id=countyLight(road,g.elapsed+arrival)==='green'&&random(r)<.65?'runner':'ambulance'
  if(r.recent.includes(id))return
  Object.assign(event,{id,junction:true,site:road.len,delay:arrival-2})
 }else{
  if(left<range+32||g.u<20||blocked(g.edge)&&worksDay(g)===2)return
  if(['merge','ripple','freight'].includes(id)&&left<340)return
  if(g.cars.some(c=>c.edge===g.edge&&c.u>g.u&&c.u<site+10))return
  if(['glance','weave'].includes(id)&&left<range+110)return
  if(chainKey(id)){
   event.quiet=false;event.compound=true
   if(left<range+90||g.cars.some(c=>c.edge===g.edge&&Math.abs(c.u-site)<45))return
  }else if(roadProps.has(id)){
   const o=incident(id,g.edge,site,event.r)
   o.generated=true
   if(id==='duck')o.members.at(-1).delay+=compound?1.4:0
   g.life.encounters=[o]
  }else{
   if(!compound&&['delivery','door','trailing'].includes(id))event.quiet=true
   if(id==='glance'||id==='weave')event.site-=18
  }
 }
 r.active=event;r.seen++
 r.recent=[id,...r.recent].slice(0,4)
}
function staged(e,t){
 const road=edges[e.edge],a=Math.max(0,t-e.delay)
 const obj=(type,u,d,w,l,props)=>({...point(road,u,d),type,u,d,width:w,length:l,...props})
 if(e.id==='blackbirds')return []
 if(e.cartoon)return [obj(e.cartoon,e.site,8.2-3.15*a,.43,.56,{h:point(road,e.site).h-Math.PI/2,phase:15*t})]
 if(e.id==='rider')return [obj('bike',e.site,9.4-3.1*a,.39,.96,{h:point(road,e.site).h-Math.PI/2,v:3.1,phase:t*9})]
 if(e.id==='cow')return [obj('cow',e.site,7-1.8*a,.55,1.16,{h:point(road,e.site).h-Math.PI/2,phase:t*4})]
 if(e.junction){
  const d=24-11*(t-e.delay)
  return [obj('car',e.site,d,1,2.35,{h:point(road,e.site).h-Math.PI/2,rescue:e.id==='ambulance',v:11})]
 }
 if(e.id==='breakdown'){
  const group=[obj('car',e.site,4.25,.98,2.2,{braking:true,tall:true,indicator:-1})]
  if(e.compound)group.push(obj('person',e.site-4,5.4-2.4*clamp((a-1)/1.5,0,1),.28,.34,{phase:t*7,reflective:true}))
  return group
 }
 return stage(e,t).filter(b=>b.u>=0&&b.u<road.len&&Math.abs(b.d)<20)
}
function remember(g,label){
 const r=g.roam
 r.log.unshift({label,road:edges[g.edge].road.name,at:g.elapsed})
 r.log.length=Math.min(6,r.log.length)
 const hold=seriousStop(g)?4.4:2.9
 r.clip=g.history.slice(-Math.floor((10-hold)*10));r.until=g.elapsed+hold
}
function finish(g,e,contact=false){
 const r=g.roam
 const near=!contact&&e.min>=0&&e.min<1.1&&e.moving
 if(near)r.near++
 const title=chains[chainKey(e.id)]?.[0]||titles[e.id]||situations[e.id]?.[0]||e.id
 remember(g,(contact?'Contact · ':near?'Close call · ':'')+title)
 r.active=null;schedule(r)
 if(contact)r.wait=Math.max(15,r.wait)
 // Keep a collision visible in the mirror until its animation finishes.
 r.retire=g.elapsed+(contact?2.6:0)
}
export function driveStep(g,i,dt,onCompose){
 const r=g.roam,prior=g.bumps
 if(r.locked){
  if(g.elapsed+1e-6>=r.locked.event.start){
   const lock=r.locked
   r.active=lock.event;r.state=lock.state;r.recent=lock.recent;r.seen++
   g.life.encounters=lock.props
   delete r.locked
  }
 }else if(g.v>2){
  if(!r.active&&(r.wait-=dt)<=0){
   if(g.life.impact&&g.elapsed-g.life.impact.at<15)r.wait=3
   else{compose(g,i);if(!r.active)r.wait=1.5;else onCompose?.()}
  }
 }
 const e=r.active
 if(!e&&g.elapsed>=r.retire){g.actors=[];g.life.encounters=[];delete r.retire}
 // Record a fixed launch point and time in the replay, independent of render rate.
 if(g.flock&&(g.edge!==g.flock.edge||g.elapsed-g.flock.start>5.2))delete g.flock
 if(e?.id==='blackbirds'&&!e.launched&&g.edge===e.edge&&e.site-g.u<=Math.max(14,g.v*1.55+4)){
  e.launched=true
  g.flock={edge:e.edge,site:e.site,start:g.elapsed,seed:e.r,side:e.r<.5?-1:1}
 }
 if(e&&!roadProps.has(e.id))g.actors=chainKey(e.id)?cascade(g,e,dt):staged(e,g.elapsed-e.start)
 if(e&&e.id==='ambulance'&&g.elapsed-e.start<dt){g.life.sound='horn';g.life.soundAt=g.elapsed}
 simulate(g,i,dt)
 let hit=!!g.life.encounters[0]?.hit
 if(e&&(g.edge===e.edge||e.junction)&&!seriousStop(g)){
  const list=roadProps.has(e.id)?members(g.life.encounters[0]):g.actors
  for(const b of list){
   if(!b.width&&!animals[e.id])continue
   const gap=b.width?actorGap(g,b):actorGap(g,{...b,width:b.radius,length:b.radius})
   if(gap<e.min){e.min=gap;e.moving=g.v>2}
   if(b.width&&gap<=0&&prior===g.bumps){
    const species=contactKind(b.type)
    const traffic=['car','tractor','panel'].includes(b.type)
    const speed=traffic?closingSpeed(g,b):Math.abs(g.v)
    if(!(speed>.35))continue
    hit=true
    collision(g,species?'Road user contact':traffic?'Vehicle contact':'Obstacle contact',relative(g,b).side,species,speed,b)
    if(g.bumps>prior){
     // Staged contacts resolve after the town simulation records its frame.
     if(g.history.at(-1)?.elapsed===g.elapsed)g.history.pop()
     recordFrame(g)
    }
   }
  }
 }
 if(g.bumps>prior){
  if(e&&hit)finish(g,e,true)
  else{
   remember(g,g.life.impact?.species||'Contact')
   if(e){r.active=null;r.retire=g.elapsed+2.6;schedule(r)}
   r.wait=Math.max(15,r.wait)
  }
 }else if(e&&((e.junction?g.elapsed-e.start>e.delay+4.5:g.edge!==e.edge||g.u>e.site+22)||g.life.encounters[0]?.clear||g.elapsed-e.start>Math.max(22,e.delay+14)))finish(g,e)
 if(g.history.length&&r.until>=g.elapsed&&g.history.at(-1)!==r.clip.at(-1))r.clip.push(g.history.at(-1))
}
export function service(g,vehicle){
 if(Math.abs(g.v)>.25||seriousStop(g)||!fleet[vehicle])return false
 g.vehicle=vehicle;g.gear=1;g.rpm=850;g.cruise=0;g.life.flat=false;g.life.fuel=100
 restoreBody(g.life);message(g,'Ready to roll · '+fleet[vehicle].name)
 return true
}

// Reproduce encounters with the normal physics, recorder and reaction code.
// No player state, random county traffic or saved progress participates.
export function blackbirdPreview(){
 const g=newDrive(.2)
 put(g,edges.GI,609)
 g.v=15;g.assist=1;g.cars=[];g.life.season=0
 Object.assign(g.life.days,{offset:0,weatherSeed:0,auto:false})
 g.roam.active={id:'blackbirds',edge:g.edge,site:g.u+65,start:0,r:.71,min:Infinity,delay:0}
 for(let i=0;i<765;i++)driveStep(g,{gas:g.v<15,hour:17},1/90)
 for(const f of g.history)f.clipWeather=4
 return g.history
}
export function impactPreview(id){
 const cartoon=Object.hasOwn(cast,id)?id:null
 const [v,distance,delay]=cartoon?[14,48,1.29]:{wheels:[21,68,.1],tailstop:[15,53,.6],rider:[17,59,.9],returner:[14,55,2.8]}[id]
 const g=newDrive(.2)
 put(g,edges.WA,145)
 g.v=v;g.cars=[];g.assist=1;g.life.season=0
 g.life.days.offset=0;g.life.days.weatherSeed=0
 g.roam.active={id:cartoon?'animalPreview':id,cartoon,edge:g.edge,u:g.u,site:g.u+distance,v,delay,start:0,r:.5,min:Infinity}
 for(let i=0;i<765;i++)driveStep(g,{gas:g.v<v&&!g.bumps,brake:!cartoon&&g.bumps>0,hour:12},1/90)
 for(const f of g.history){f.clipWeather=1;f.contactSample=true}
 return g.history
}
