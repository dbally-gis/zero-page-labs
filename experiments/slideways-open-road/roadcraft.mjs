import {angle,clamp} from './drive.mjs'
import {shift,relative} from './network.mjs'
import {reportDelay,impact,contactKind,closingSpeed} from './impact.mjs'
import {fleet} from './town.mjs'
import {lesson} from './instructor.mjs'
import {separation} from './maneuvers.mjs'
import {scan} from './academy.mjs'
import {capture} from './perception.mjs'

export const turns={
 leftGap:['Unprotected left','Turn left into the inner lane. Choose a break in oncoming traffic.'],
 cycleRight:['Cyclist on the right','Turn right into the curb lane. Check behind you.'],
 crossingRight:['Crosswalk','Turn right after the crossing clears.'],
 screened:['Blind left','A van hides the second lane. Turn left when you can see a gap.'],
 flashLeft:['Headlight invitation','A driver flashes their lights. Decide when to turn left.'],
 returnTurn:['U-turn','Turn around and finish in the far return lane.']
}
export const towns=['Quarry','Lakeview','Cedar Point','Orchard']
export const X=-5200
const pi=Math.PI
const mix=(a,b,t)=>a+(b-a)*clamp(t,0,1)
export function spur(u){
 if(u<400)return mix(26,16,(u-40)/145)
 const r=u%800
 if(u>=630&&r>=630)return mix(16,26,(r-700)/100)
 if(u>=800&&r<=345)return r<110?mix(26,34,r/110):mix(34,16,(r-135)/145)
 return null
}
export const taper=u=>Math.min(1.7,-2+(u-365)*.045)
export const signalPhase=t=>t%28<17?'green':t%28<20?'amber':'red'
const point=(x,z,h=0)=>({x:X+x,z,h})
export function courseDrive(id,seed,vehicle){
 const g=lesson('practice','wheels',seed,0,vehicle),s=g.school,high=id==='freeway'
 const right=id.endsWith('Right'),back=id==='returnTurn',name=high?'I-17 · '+towns[2+Math.floor(seed*2)]:turns[id][0]
 const road={id,right,back,high,exit:3+Math.floor(seed*2),lane:back?6:right?6:2}
 Object.assign(g,point(high?26:road.lane,high?0:24),{road,v:0,actors:[],sessionLabel:name})
 Object.assign(s,{mode:high?'freeway':'turns',road,ids:[id],notes:[],seconds:high?420:70,lastLane:4,nextExit:road.exit,checks:0,changes:0,missed:0,short:0})
 Object.assign(s.event,{id,subject:name,closest:0})
 s.direction=high?'Accelerate on the ramp · merge left':turns[id][1]
 s.announcement=s.direction
 courseStep(g,{},0)
 return g
}
function fault(s,level,text,key=text){
 if(s.notes.some(n=>n.key===key))return
 s.notes.push({at:s.time,level,text,key})
}
function actors(g){
 const s=g.school,{id,high}=g.road,t=s.time,r=s.seed,items=[]
 const add=(type,x,z,h,extra={})=>items.push({...point(x,z,h),type,w:type==='person'?.58:type==='bike'?.74:1.92,l:type==='person'?.62:type==='bike'?1.83:4.4,phase:t*8,...extra})
 if(high){
  // Each stream moves continuously. A periodic slowdown travels along the queue.
  for(let lane=0;lane<4;lane++){
   // Two inner streams interleave at the taper, with a half-spacing offset.
   const stream=lane===0?1:lane
   const base=[21,21,25,19][stream],period=8+stream*.7
   const phase=t/period+r*6+stream
   const velocity=base+5*Math.cos(phase)
   const spacing=105+stream*12
   const offset=base*t+5*period*Math.sin(phase)+stream*48+r*75+(lane===0?spacing/2:0)
   for(let j=Math.floor((-g.z-offset)/spacing)-1;j<=Math.floor((-g.z-offset)/spacing)+3;j++){
    const u=offset+j*spacing,truck=lane===2&&j%2===0
    if(u+g.z>300||u+g.z< -95)continue
    const merge=lane===0?Math.min(clamp((u-235)/110,0,1),clamp((1380-u)/150,0,1)):0
    const indicator=lane===0&&u>190&&u<345?1:lane===0&&u>1200&&u<1380?-1:0
    add('car',4*lane+4*merge,-u,0,{v:velocity,indicator,wet:g.roadWet,braking:Math.sin(phase)>.76,tall:truck,truck,l:truck?6.4:4.4,paint:[0x60778d,0xc46243,0xe5e3d7,0x376061][Math.abs(j+lane)%4]})
   }
  }
 }else{
  if(id==='cycleRight')add('bike',8.13,43+r*13-t*5,0,{v:5})
  else if(id==='crossingRight')add('person',11,-8+clamp((t-1-r*2)*1.52,0,18),pi,{v:1.52})
  else{
   const screen=id==='screened'||id==='flashLeft'
   if(screen)add('car',-2,-10.8,pi,{tall:true,flash:id==='flashLeft'&&t%3<.55,l:5.2})
   for(let j=0;j<12;j++){
    const v=10+(j%3)*1.6,when=[4,7,15][j%3]+r*2+Math.floor(j/3)*28
    const z=(t-when)*v
    if(z< -175||z>65)continue
    add('car',screen||j%2?-6:-2,z,pi,{v,paint:j%2?0xe6c87f:0x516680})
   }
  }
 }
 return items
}
function inspectTurn(g,dt){
 const s=g.school,{right,back,lane}=g.road,x=g.x-X,z=g.z
 if(z<10&&s.entered==null){
  s.entered=s.time
  if(g.lightPhase==='red')fault(s,'Serious','Entered on a red signal.')
  if(g.life.blink!==(right?1:-1))fault(s,'Minor','No matching signal on approach.')
  if(right&&!s.right)fault(s,'Minor','No right shoulder input before entering.')
  if(Math.abs(x-lane)>1.8)fault(s,'Serious','Entered from outside the assigned turn lane.')
 }
 if(g.v<.4&&z>=8&&z<19)s.waited=(s.waited||0)+dt
 if(s.entered==null){if(z>35||Math.abs(x)>8.3)fault(s,'Serious','Left the requested route.');return}
 const across=back?z>17:right?x>17:x< -17
 const target=back?pi:right?pi/2:-pi/2
 if(across){
  const error=Math.abs(back?x+6:right?z-6:z+2)
  if(error>1.9||Math.abs(angle(g.h-target))>.44)fault(s,'Serious','Finished outside the assigned receiving lane.')
  s.arrived=true
 }else if(z< -16||Math.abs(x)>18||z>25)fault(s,'Serious','Left the requested route.')
 if(Math.abs(x)>8.2&&Math.abs(z)>8.2)fault(s,'Serious','Crossed the corner curb.')
 s.direction=back?'Return in the far lane':right?'Right · finish in the curb lane':'Left · finish in the inner lane'
}
function inspectFreeway(g,dt){
 const s=g.school,x=g.x-X,u=-g.z,branch=spur(u),distance=s.nextExit*800-u
 const lane=clamp(Math.round(x/4),0,4)
 if(lane!==s.lastLane&&Math.abs(x-lane*4)<1.85){
  const sign=Math.sign(lane-s.lastLane)
  s.changes++
  if(g.life.blink!==sign)fault(s,'Minor','Lane change without a matching signal.','signal'+s.changes)
  const checked=s.time-(sign>0?s.rightAt:s.leftAt)<5
  if(checked)s.checks++
  else fault(s,'Minor','No recent shoulder input toward the new lane.','scan'+s.changes)
  if(s.lastLane===4&&s.entry==null){
   s.entry=g.v
   const rear=g.actors.find(b=>Math.abs(b.x-X-12)<1&&b.z>g.z&&b.z-g.z<45)
   if(rear&&rear.v-g.v>6)fault(s,'Serious','Merged well below the speed of nearby traffic.')
  }
  s.lastLane=lane
 }
 if(g.v>29.5)fault(s,'Minor','Exceeded the exercise speed target.')
 if(u>=365&&u<=1200&&x<taper(u)+1.16)fault(s,'Serious','Entered the cone taper.')
 const paved=x>=-1.3&&x<=13.4||branch!=null&&(Math.abs(x-branch)<1.5||branch<=16.1&&x>13&&x<17.5)
 if(!paved){
  s.verge=(s.verge||0)+dt
  if(s.verge>.3)fault(s,'Serious','Crossed the paved boundary.')
  if(s.verge>1.4)s.abort=true
 }else s.verge=0
 if(u>s.nextExit*800+20){
  if(x>20&&paved&&s.entry!=null)s.arrived=true
  else{
   s.missed++;s.nextExit++;g.connector=s.nextExit;s.rerouted=s.time
   s.announcement='Continue to the next exit for the connector.'
  }
 }
 if(s.time-s.rerouted<6)s.direction='Missed exit · continue for the connector'
 else if(u<390&&x>14)s.direction='Merge left · ramp ends in '+Math.max(0,Math.round(390-u))+' m'
 else s.direction=(s.missed?'Connector to ':'Exit '+s.nextExit+' · ')+towns[g.road.exit-1]+' · '+(distance<170?'take the right ramp':Math.round(distance)+' m')
}
export function courseStep(g,i,dt){
 const s=g.school,e=s.event,{high}=g.road
 if(s.done)return
 if(e.hit){
  // Preserve the contact pose while the impact plays before grading.
  s.time+=dt;g.elapsed+=dt
  s.done=g.elapsed>=s.reportAt
  if(s.done||s.time>=s.sample){
   s.frames.push(capture(g,{},s.time));s.sample=s.time+.05
  }
  return
 }
 s.time+=dt;g.elapsed+=dt;scan(g,i)
 if(s.looking===1)s.rightAt=s.time
 if(s.looking===-1)s.leftAt=s.time
 const v=g.v,wb=fleet[g.vehicle].wheelbase
 const turn=(i.turn||0)*Math.min(.64,6.7/(v+4),Math.atan(6.8*wb/Math.max(1,v*v)))
 g.steer+=(turn-g.steer)*(1-Math.exp(-dt*10))
 g.load=Number(i.gas||0)
 g.v=clamp(v+dt*(g.load*3.55-.32-.0026*v*v-Number(i.brake||0)*(i.gentle?2.6:i.wet?5.2:7.5)),0,high?34:14)
 g.acceleration=dt?(g.v-v)/dt:0;g.life.pedal=!!i.brake
 g.gear=Math.min(5,1+Math.floor(g.v/7));g.rpm=840+g.v*290/g.gear+g.load*430
 const ds=g.v*dt,dh=ds*Math.tan(g.steer)/wb
 const rear=shift(g,0,-wb/2),next=shift({...rear,h:g.h+dh/2},0,ds)
 Object.assign(g,shift({...next,h:angle(g.h+dh)},0,wb/2))
 g.s+=ds;g.trip+=ds
 g.roadWet=!!i.wet
 g.actors=actors(g)
 g.life.springs[0]=g.life.springs[1]=-.003*g.acceleration+.0003*g.v*Math.sin(g.trip*2.2)
 g.life.springs[2]=g.life.springs[3]=.002*g.acceleration
 g.lightPhase=signalPhase(s.time)
 g.countdown=Math.max(0,Math.ceil(1+s.seed*2+16/1.52-s.time))
 const body={x:g.x,z:g.z,h:g.h,w:1.92,l:wb+1.47}
 let headway=Infinity
 for(const b of g.actors){
  const gap=separation(body,b)
  if(gap<e.gap){e.gap=gap;e.closest=s.time;e.other=b.type}
  if(gap<=0){
   const kind=contactKind(b.type)
   e.hit=true;e.hitAt=g.elapsed;e.impact=kind?g.v:closingSpeed(g,b)
   impact(g,e.impact,relative(g,b).side,kind,b.type==='car',b)
   s.reportAt=g.elapsed+reportDelay(g.life.impact,1.2)
   g.bumps++;g.v=0;g.load=0
   fault(s,'Critical','Contact with '+b.type+'.');break
  }
  const rel=relative(g,b)
  if(high&&rel.ahead>0&&Math.abs(rel.side)<1.9&&g.v>3)headway=Math.min(headway,gap/g.v)
 }
 if(high){
  inspectFreeway(g,dt)
  if(Number.isFinite(headway))s.followed=true
  if(headway<1){s.short+=dt;if(s.short>1.2)fault(s,'Serious','Sustained following gap under one second.')}
 }else inspectTurn(g,dt)
 if(e.hit||s.abort||s.time>=s.seconds||s.arrived||s.notes.some(n=>n.text==='Left the requested route.')){
  if(!e.hit&&!s.arrived)fault(s,'Serious','Route incomplete.')
  if(!e.hit&&e.gap<.7)fault(s,'Serious','Very little separation at closest approach.')
  s.done=!e.hit;s.complete=!!s.arrived&&!e.hit;e.end=s.time
  e.result=s.notes.length?'Review':'Clear';s.results=[e]
 }
 if(e.hit||s.done||s.time>=(s.sample||0)){
  s.frames.push(capture(g,i,s.time));s.sample=s.time+(high?.12:.075)
 }
}
