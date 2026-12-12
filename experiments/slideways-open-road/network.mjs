import {at,angle,clamp,wrap,length,crossings,cafe,home,lane} from './drive.mjs'
const [west,east]=crossings
export const nodes={
 A:{x:-720,z:140},B:{x:-1450,z:140},C:{x:-1450,z:-1070},D:{x:-1450,z:-1810},G:{x:880,z:-1810},I:{x:2560,z:-1810},J:{x:2560,z:530},
 W:at(west),E:at(east),P:{x:340,z:140},M:{x:740,z:140},L:{x:1150,z:140},
 N:{x:340,z:-310},H:{x:1150,z:-310},S:{x:740,z:530},F:{x:1150,z:530}
}
export const roads=[],edges={},exits={}
export const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export const shift=(p,d=0,r=0)=>({x:p.x+Math.cos(p.h)*d+Math.sin(p.h)*r,z:p.z+Math.sin(p.h)*d-Math.cos(p.h)*r,h:p.h})
export function relative(p,q){
 const x=q.x-p.x,z=q.z-p.z
 return {side:x*Math.cos(p.h)+z*Math.sin(p.h),ahead:x*Math.sin(p.h)-z*Math.cos(p.h)}
}
function connect(a,b,name,base=null,size=null,dirt=false){
 const start=nodes[a],end=nodes[b],len=size??dist(start,end)
 const heading=Math.atan2(end.x-start.x,start.z-end.z)
 const road={a,b,len,name,dirt,base,heading}
 roads.push(road)
 for(const rev of [false,true]){
  const from=rev?b:a,to=rev?a:b,id=rev&&base!==null?(from+to).toLowerCase():from+to
  const e={from,to,id,rev,road,len}
  edges[id]=e
  ;(exits[from]??=[]).push(e)
 }
}
connect('W','E','Pine Ridge',west,east-west)
connect('E','W','Cedar Loop',east,length-east+west)
connect('W','P','Spring Hollow Dr')
connect('P','M','Main Street')
connect('M','L','Main Street')
connect('P','N','Lake Road')
connect('N','H','Old Mill Trail',null,null,true)
connect('H','L','Ranch Road')
connect('M','S','School Lane')
connect('L','F','Market Street')
connect('S','F','Mill Creek Rd')
connect('F','E','Mill Creek Rd')
function county(id,name,zone,curve=0,cycles=1){
 connect(id[0],id[1],name,null,null,zone==='ranch')
 const road=roads.at(-1)
 Object.assign(road,{zone,curve,freq:2*Math.PI*cycles/road.len})
}
county('WA','Foundry Street','town')
county('AB','Lake District','lake')
county('BC','Pinewood Forest','forest',41,2)
county('CD','Logging Spur','forest',-26)
county('DG','Hill Country','hills',-54,3)
county('GI','Prairie Ranch','ranch',32,2)
county('IJ','Interstate 17','express')
county('JE','Cedar Parkway','park',-23)
export function point(edge,s,d=0){
 const {road,rev,len}=edge,u=rev?len-s:s
 let p=road.base===null?shift({...nodes[road.a],h:road.heading},0,u):at(road.base+u)
 if(road.curve){
  p=shift(p,road.curve*(1-Math.cos(u*road.freq)))
  p.h+=Math.atan(road.curve*road.freq*Math.sin(u*road.freq))
 }
 return shift({...p,h:rev?angle(p.h+Math.PI):p.h},d)
}
export const strip=(edge,s)=>edge.id==='WE'?lane(west+s):2.15
export const center=(e,s)=>point(e,s,strip(e,s))
export function project(e,p,guess){
 let s
 if(e.road.base===null&&!e.road.curve)s=relative(point(e,0),p).ahead
 else{
  s=guess??relative(point(e,0),p).ahead
  for(let i=0;i<3;i++)s+=relative(point(e,s),p).ahead
 }
 const {side}=relative(point(e,s),p)
 return {s,d:side}
}
function place(id,name,road,s,label,owner){
 const edge=edges[road]
 return {id,name,road,s,label,owner,...center(edge,s)}
}
export const places={
 home:place('home','Home · 104','EW',length-east+home,'HOME','Garage'),
 diner:place('diner','Sunrise Diner','WE',cafe-west,'DINER','Lou'),
 books:place('books','Hollow Library','PM',205,'LIBRARY','Mara'),
 school:place('school','Pine Elementary','MS',206,'SCHOOL','Mr. Ellis'),
 farm:place('farm','Ridge Farm','NH',395,'FARM','June'),
 market:place('market','Market Square','LF',183,'MARKET','Sol'),
 lake:place('lake','Willow Lake','PN',235,'LAKE','Rae'),
 fuel:place('fuel','Mill Creek Fuel','FE',148,'FUEL','Gus'),
 press:place('press','Old Town Press','WA',365,'PRESS','Nell'),
 dock:place('dock','Heron Landing','AB',345,'DOCK','Finn'),
 camp:place('camp','Pinewood Camp','BC',843,'CAMP','Kit'),
 vista:place('vista','Summit Lookout','DG',1170,'SUMMIT','Ida'),
 range:place('range','Prairie Ranch','GI',890,'RANCH','Cal'),
 plaza:place('plaza','I-17 Service Plaza','IJ',1370,'PLAZA','Sal'),
 park:place('park','Juniper Falls National Park','BC',542,'FALLS','Ada'),
 station:place('station','Cedar Junction','CD',262,'RAIL','Hank'),
 ruins:place('ruins','Lost Mill','DG',285,'MILL','Mae'),
 cafe:place('cafe','Orchard Café','WA',145,'CAFÉ','Jo'),
 stars:place('stars','Beacon Observatory','DG',1645,'STARS','Uma')
}
export const jobs={
 breakfast:{title:'Breakfast run',stops:['diner','home'],intro:'Collect coffee at Sunrise Diner. Bring it home without spilling.',cargo:'Coffee'},
 library:{title:'Book delivery',stops:['books','school'],intro:'Mara has a box of library books for Mr. Ellis at Pine Elementary.',cargo:'Books'},
 farm:{title:'Market morning',stops:['farm','market'],intro:'Pick up June’s produce on Old Mill Trail and take it to Sol at Market Square.',cargo:'Produce'},
 lake:{title:'Gone fishing',stops:['fuel','lake'],intro:'Collect bait from Gus at Mill Creek Fuel and drop it off with Rae at Willow Lake.',cargo:'Bait'},
 gazette:{title:'The county paper',stops:['press','dock'],intro:'Pick up the Sunday edition in Old Town for the anglers at Heron Landing.',cargo:'Papers'},
 timber:{title:'Fire tower run',stops:['camp','vista'],intro:'Bring the old logging maps from Pinewood to the summit.',cargo:'Maps'},
 free:{title:'Free drive',stops:[],intro:'Explore the town. Choose a road at each junction or set a destination on the map.'}
}
export function destination(g){
 return places[g.pin||jobs[g.job].stops[g.leg]]
}
// Distinguish both directions of the two parallel perimeter arcs.
export const choices=e=>exits[e.to].filter(o=>o.road!==e.road)
const cache=new Map()
// The county clock is persisted with the trip. Keep the site open in exams.
export function worksDay(g){
 const d=g.life?.days
 if(!d||g.school||g.life.practice)return -1
 if(blocked(g.edge)&&d.enteredStage!=null)return d.enteredStage
 return Math.min(4,Math.floor((d.offset+g.elapsed/150+(d.base??6.38))/24))
}
export const blocked=id=>id==='ML'||id==='LM'
function shortest(e,target,closed){
 const key=e.id+'-'+target+'-'+closed
 if(cache.has(key))return cache.get(key)
 const queue=[{last:e,cost:0,path:[]}],visited=new Set()
 while(queue.length){
  queue.sort((a,b)=>a.cost-b.cost)
  const {last,cost,path}=queue.shift()
  if(visited.has(last.id))continue
  visited.add(last.id)
  for(const n of choices(last)){
   if(closed&&blocked(n.id)&&n.id!==target)continue
   const steps=[...path,n.id]
   if(n.id===target){
    cache.set(key,steps);return steps
   }
   queue.push({last:n,cost:cost+n.len,path:steps})
  }
 }
 throw new Error('Unreachable '+key)
}
export const bend=(a,b)=>angle(point(b,0).h-point(a,a.len).h)
export function turn(a,b){
 const diff=bend(a,b)
 return Math.abs(diff)<.66?'Straight':diff<0?'Left':'Right'
}
export function plan(g){
 const e=edges[g.edge],dest=destination(g)
 const direct=dest&&dest.road===e.id&&g.u<dest.s+12
 const closed=worksDay(g)===2,open=choices(e).filter(n=>!closed||!blocked(n.id))
 const requested=open.find(n=>n.id===g.next)
 const auto=dest&&!direct?shortest(e,dest.road,closed):[]
 const fallback=open.slice().sort((a,b)=>Math.abs(bend(e,a))-Math.abs(bend(e,b)))[0]
 const next=requested||edges[auto[0]]||fallback
 const path=!dest||direct?[]:requested?[next.id,...(next.id===dest.road?[]:shortest(next,dest.road,closed))]:auto
 const distance=!dest?Infinity:direct?dest.s-g.u:e.len-g.u+path.slice(0,-1).reduce((d,id)=>d+edges[id].len,0)+dest.s
 return {dest,e,next,path,distance,turn:turn(e,next),junction:e.len-g.u}
}
export function choose(g,label){
 const e=edges[g.edge],next=choices(e).find(n=>turn(e,n)===label)
 if(!label||next?.id===g.next){g.next=null;return 'GPS guidance'}
 if(next&&blocked(next.id)&&worksDay(g)===2)return 'Main Street closed · follow the detour'
 if(!next)return 'No '+label.toLowerCase()+' road here'
 g.next=next.id
 return label+' · '+next.road.name
}
export function lightAt(edge,t){
 const index=['W','E','P','M','L','F'].indexOf(edge.to)
 if(index<0)return 'open'
 const vertical=Math.abs(Math.cos(point(edge,edge.len).h))>.7
 const phase=(t+index*5+(vertical?0:14))%28
 return phase<10?'green':phase<12?'amber':'red'
}
export function course(g,next,look){
 const e=edges[g.edge],gap=e.len-g.u
 // The right lanes meet before the centre of a right turn, beyond a left turn.
 const inset=2.15*Math.tan(bend(e,next)/2)
 if(gap>look+inset)return center(e,g.u+look)
 return center(next,look-gap+2*inset)
}
export function trace(g){
 const {dest,e,path}=plan(g)
 if(!dest)return []
 const line=[g]
 const ids=[e.id,...path]
 ids.forEach((id,i)=>{
  const edge=edges[id],end=i===ids.length-1?dest.s:edge.len
  for(let s=i===0?g.u:0;s<end;s+=18)line.push(point(edge,s))
  line.push(point(edge,end))
 })
 return line
}
export function signalAhead(g){
 const e=edges[g.edge]
 return {color:lightAt(e,g.elapsed),gap:e.len-g.u-10}
}
