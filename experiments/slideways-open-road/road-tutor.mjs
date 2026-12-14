import {newDrive} from './anything.mjs'
import {edges,relative} from './network.mjs'
import {put} from './town.mjs'
import {laneWarning} from './driver-aids.mjs'

export function mergeDrive(mode){
 const g=newDrive(.23)
 put(g,edges.IJ,410)
 Object.assign(g,{cars:[],folks:[],pair:mode,v:15,cruise:15})
 g.life.season=0
 Object.assign(g.life.days,{auto:false,offset:0,weatherSeed:0})
 g.roam.wait=100
 g.roam.active={id:'shoulder',edge:g.edge,u:g.u,v:15,site:g.u+280,delay:3,start:0,r:.22,min:Infinity}
 return g
}
export function mergeCheck(){
 let mirror=-100,look=-100,cross,settle=0,unsafe=false
 function tick(g,i,dt){
  const t=g.elapsed
  if(!cross){
   if(i.mirror)mirror=t
   if(i.look>1.31)look=t
  }
  const rider=g.actors.find(b=>b.type==='motorcycle')
  if(g.d>3.22&&rider&&Math.abs(rider.u-g.u)<6)unsafe=true
  if(!cross&&g.d>3.22)cross={time:t,check:t-look<3,mirror:t-mirror<5,signal:g.life.blink===1&&!g.life.hazards}
  settle=Math.abs(g.d-6.12)<.9&&Math.abs(g.yaw)<.1&&g.v>3?settle+dt:0
 }
 function result(g){
  const reason=g.bumps?'Contact recorded':unsafe?'Moved alongside the rider':!cross?'Held starting lane':settle<1?'Did not settle in lane':!cross?.mirror?'Mirror command missing':!cross.check?'Shoulder check missing':!cross.signal?'Signal missing':'Clear, checked merge'
  return {...cross,reason,mode:g.pair,unsafe,complete:settle>=1}
 }
 return {tick,result}
}
export function tutor(){
 const path=[],events=[]
 let next=0,lastCue=-15,late=0,previous=0,mirror=false,looking=false,hard=false,lane=0,short=false,start=null
 const stats={moves:0,following:0,tight:0,brakes:0,departures:0,looks:0,mirrors:0,clean:0,contacts:0,near:0}
 let caption='',until=0
 function tick(g,i,outcome,speak){
  const t=g.elapsed
  if(i.mirror&&!mirror)stats.mirrors++
  mirror=i.mirror
  if(Math.abs(i.look)>.55&&!looking)stats.looks++
  looking=Math.abs(i.look)>.55
  if(t<next&&!outcome&&previous===g.bumps)return
  next=t+.1
  const p={x:g.x,z:g.z,t,v:g.v,road:edges[g.edge]?.road.name}
  if(!path.length||Math.hypot(p.x-path.at(-1).x,p.z-path.at(-1).z)>4||t-path.at(-1).t>=1)path.push(p)
  if(path.length>1800)path.splice(0,600,...path.slice(0,600).filter((_,j)=>j%2===0))
  function note(name,tip,positive=false){
   events.push({...p,name});if(events.length>16)events.shift()
   if(!tip||t-lastCue<15+Math.min(35,stats.clean*6)||g.life.impact&&t-g.life.impact.at<6)return
   if(positive&&stats.clean>3)return
   lastCue=t;caption=tip;until=t+5;speak?.(tip)
  }
  if(previous<g.bumps){note('Contact');stats.contacts++}
  previous=g.bumps
  if(outcome?.result==='clear'){stats.clean++;note('Clear encounter','Good. You left room for that hazard.',true)}
  if(outcome?.result==='close'){stats.near++;note('Close call','Look farther ahead for an earlier clue.')}
  if(g.v<4){short=hard=false;late=lane=0;start=null;return}
  stats.moves++
  let gap=Infinity
  for(const a of [...g.cars,...(g.actors||[])]){
   if(a.type&&!['car','motorcycle','truck'].includes(a.type)||Math.cos(a.h-g.h)<.85)continue
   const r=relative(g,a)
   if(r.ahead>3&&Math.abs(r.side)<1.65)gap=Math.min(gap,(r.ahead-4)/g.v)
  }
  if(gap<6)stats.following++
  if(gap<1.5){stats.tight++;late++}else late=0
  if(late>=10&&!short)note('Short gap','Ease back. Watch the gap to the vehicle ahead.')
  short=late>=10
  const warning=laneWarning(g,lane)
  if(warning&&!lane){stats.departures++;note('Lane warning','Check your lane position.')}
  lane=warning
  if(i.brake>.85&&!hard){stats.brakes++;start=t}
  if(i.brake>.85&&start!=null&&t-start>.32){note('Firm braking');start=null}
  hard=i.brake>.85
 }
 function advice(){
  if(stats.tight>9&&stats.tight>stats.following*.18)return 'space'
  if(stats.departures>=2)return 'merge'
  return stats.brakes>=3?'space':null
 }
 return {tick,path,events,stats,advice,tip:t=>t<until?caption:''}
}
export function drawRoute(c,report,uk){
 const all=[...report.path,...report.events]
 if(!all.length)return
 const x=all.map(p=>p.x),z=all.map(p=>p.z)
 const dx=Math.max(...x)-Math.min(...x),dz=Math.max(...z)-Math.min(...z)
 const k=Math.min(250/Math.max(1,dx),84/Math.max(1,dz))
 const ox=Math.min(...x)+dx/2,oz=Math.min(...z)+dz/2
 const X=p=>154+(p.x-ox)*k*(uk?-1:1),Y=p=>63+(p.z-oz)*k
 c.fillStyle='#101e26';c.fillRect(0,0,640,130)
 const first=report.path[0],last=report.path.at(-1)
 if(!last)return
 c.lineWidth=1;c.strokeStyle='#29414b'
 for(let x=10;x<300;x+=25){c.beginPath();c.moveTo(x,0);c.lineTo(x,130);c.stroke()}
 for(let y=10;y<130;y+=25){c.beginPath();c.moveTo(0,y);c.lineTo(295,y);c.stroke()}
 c.font='bold 13px sans-serif';c.fillStyle='#cad7d7';c.textAlign='left'
 c.fillText(last.road||'Route',10,17,135)
 c.fillText('Speed by time',318,20)
 const peak=Math.max(...report.path.map(p=>Math.abs(p.v)))
 c.fillText('Peak '+Math.round(peak*2.237)+' mph',519,20)
 const tx=t=>318+300*(t-first.t)/Math.max(.1,last.t-first.t)
 c.beginPath();c.moveTo(318,100)
 for(const p of report.path)c.lineTo(tx(p.t),100-66*Math.abs(p.v)/Math.max(1,peak))
 c.strokeStyle='#ffce79';c.lineWidth=2;c.stroke()
 c.lineTo(tx(last.t),100);c.closePath();c.fillStyle='#ffce7928';c.fill()
 c.fillStyle='#cad7d7';c.fillText('Start',318,119);c.fillText(Math.floor(last.t)+' s',570,119)
 for(const [p,label] of [[first,'Start'],[last,'Now']]){
  c.fillStyle='#d6ede8';c.beginPath();c.arc(X(p),Y(p),5,0,7);c.fill()
  c.fillText(label,X(p)+(X(p)>230?-46:11),Y(p)+(Y(p)<50?25:-16))
 }
 c.strokeStyle='#8ddcd4';c.lineWidth=4;c.beginPath()
 for(const p of report.path)c.lineTo(X(p),Y(p))
 c.stroke()
 c.textAlign='center';c.font='bold 15px sans-serif'
 for(const [j,p] of report.events.slice(-4).entries()){
  c.fillStyle=p.name==='Clear encounter'?'#8ed89e':'#ffcc82'
  c.beginPath();c.arc(X(p),Y(p),11,0,7);c.fill()
  c.fillStyle='#11242d';c.fillText(j+1,X(p),Y(p)+5)
 }
}
