import {lineOfSight} from './academy.mjs'
import {simulate} from './town.mjs'
import {relative,edges,point} from './network.mjs'
import {actorGap} from './situations.mjs'
import {members,animals} from './living.mjs'
import {mph} from './drive.mjs'

function bodies(f){
 const list=[...f.cars.map(b=>({...b,width:b.motorcycle?.38:.96,length:b.motorcycle?1.07:2.2})),...(f.actors||[]).filter(b=>b.width)]
 for(const a of f.community||[]){
  if(a.width)list.push(a)
  else if(a.type==='island')list.push({...a,width:.84,length:.84})
  else if(['person','child','dog'].includes(a.type))list.push({...a,width:.27,length:.31})
 }
 for(const p of f.folks)if(!p.away)list.push({...p,width:.27,length:.31})
 for(const o of f.life.encounters)if(animals[o.kind]&&o.t>=0&&!o.clear){
  for(const p of members(o))list.push({...p,width:p.radius,length:p.radius})
 }
 return list
}
// Hold recorded traffic fixed in time. Only the player's car is simulated again.
export function compare(frames,speed,delay){
 const f=frames[0]
 const g={...structuredClone(f),school:{exam:true},assist:0,cruise:0,v:speed/2.237,history:[],log:[]}
 g.life.practice='school';g.life.encounters=[]
 const path=[],start=f.trip
 let time=f.time,secondary=false,hit=false,stopped=false,offRoad=false
 for(const frame of frames){
  const obstacles=bodies(frame)
  while(time<frame.time-1e-6&&!hit&&!stopped&&!offRoad){
   const dt=Math.min(1/90,frame.time-time)
   g.cars=frame.cars;g.life.split=frame.life.split||0
   const bumps=g.bumps
   simulate(g,{brake:time-f.time>=delay,turn:frame.turn,wet:frame.surface==='wet'},dt)
   time+=dt
   offRoad=g.bumps>bumps||g.notice>0&&g.note?.startsWith('Recentered')&&g.notice>f.notice
   const contact=obstacles.find(b=>actorGap(g,b)<=0)
   hit=!offRoad&&!!contact
   secondary=!!contact?.secondary
   stopped=g.v<.25
  }
  if(stopped&&!hit&&!offRoad){
   const incoming=obstacles.find(b=>b.v>0&&actorGap(g,b)<=0)
   if(incoming){hit=true;secondary=!!incoming.secondary}
  }
  path.push({x:g.x,z:g.z,h:g.h,hit,stopped,time:frame.time,v:g.v})
 }
 return {path,secondary,hit,stopped,offRoad,distance:g.trip-start,speed:mph(g.v)}
}
const $=id=>document.getElementById(id)
export function reconstruction(s,e){
 const start=e.cue??e.start
 const frames=s.frames.filter(f=>f.time>=start-1e-6&&f.time<=e.end)
 if(!frames.length)return
 const origin=frames[0],canvas=$('planView'),c=canvas.getContext('2d')
 const speed=$('testSpeed'),delay=$('testDelay'),seek=$('testSeek'),play=$('runTest')
 speed.value=mph(origin.v);delay.value=e.brake!=null?Math.max(0,e.brake-start):1.2
 seek.max=frames.length-1
 let comparison,index=0,running=false,raf,split=true,rate=.5
 const clear=frames.find(f=>{const a=lineOfSight(f);return a?.front&&!a.blocker})
 $('splitView').setAttribute('aria-pressed','true')
 $('rate').textContent='½ speed'
 const road=edges[origin.edge]
 function draw(){
  const f=frames[index],alt=comparison.path[index]
  const span=Math.max(60,frames.at(-1).trip-origin.trip+25,comparison.distance+25)
  const scale=Math.min(split?8:14,820/span)
  c.fillStyle='#173937';c.fillRect(0,0,900,340)
  const sight=lineOfSight(f)
  $('visibility').textContent=sight?'Target · '+sight.target.type+'   /   '+(sight.blocker?'Blocked by vehicle':sight.front?'Forward line clear':'Outside forward view')+'   /   '+(clear?'First clear sample '+(clear.time-start).toFixed(2)+' s':'No clear forward sample')+' · Plan view estimate':'Traffic follows the recording. A red marker is another road user.'
  for(const panel of split?[1,2]:[0]){
  c.save()
  const top=panel===2?171:0,height=split?168:340
  c.beginPath();c.rect(0,top,900,height);c.clip()
  const xy=p=>{const r=relative(origin,p);return [72+r.ahead*scale,top+height/2+r.side*scale]}
  function line(points,width,color){
   c.beginPath()
   for(const p of points)c.lineTo(...xy(p))
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const route=Array.from({length:100},(_,i)=>point(road,origin.u-10+i*span/90))
  line(route,(road.road.zone==='express'?17:9.6)*scale,'#38474d')
  c.setLineDash([11,9]);line(route,2,'#f4d58a');c.setLineDash([])
  if(panel!==2)line(frames.slice(0,index+1),4,'#ffc652')
  if(panel!==1)line(comparison.path.slice(0,index+1),3,'#47dfcd')
  function mark(p,color,w=1.92,l=4.4){
   c.save();c.translate(...xy(p));c.rotate(p.h-origin.h)
   c.fillStyle=color;c.strokeStyle='#0b1f22';c.lineWidth=1.5
   c.beginPath();c.roundRect(-l*scale/2,-w*scale/2,l*scale,w*scale,3);c.fill();c.stroke()
   c.restore()
  }
  for(const b of bodies(f))mark(b,'#ff867b',2*b.width,2*b.length)
  if(sight&&panel!==2){
   c.setLineDash([6,4]);line([f,sight.target],2,sight.blocker?'#ff9980':'#d0fbde');c.setLineDash([])
   if(sight.blocker)mark(sight.blocker,'#ff4545')
  }
  if(panel!==2)mark(f,'#ffc652')
  if(panel!==1)mark(alt,'#47dfcd')
  if(panel){
   c.fillStyle=panel===1?'#ffc652':'#47dfcd';c.font='bold 17px system-ui'
   c.fillText(panel===1?'RECORDED':'TRIAL',16,top+23)
  }
  c.restore()
  }
  if(split){c.fillStyle='#081c20';c.fillRect(0,168,900,3)}
  seek.value=index
  $('testTime').textContent=(f.time-start).toFixed(2)+' s  ·  Recorded '+mph(f.v)+' mph  /  Trial '+mph(alt.v)+' mph'
 }
 function stop(){running=false;cancelAnimationFrame(raf);play.textContent='Play comparison'}
 function run(){
  stop();running=true;play.textContent='Pause'
  if(index===frames.length-1)index=0
  const t0=performance.now(),base=frames[index].time
  function loop(t){
   while(index<frames.length-1&&frames[index+1].time<=base+rate*(t-t0)/1000)index++
   draw()
   if(index===frames.length-1)stop()
   else raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
 }
 function update(){
  stop()
  comparison=compare(frames,+speed.value,+delay.value)
  $('speedValue').textContent=speed.value+' mph';$('delayValue').textContent=delay.value+' s'
  $('trialResult').textContent=(comparison.offRoad?'Trial reached road edge':comparison.hit?(comparison.secondary?'Secondary contact':'Contact')+' · own speed '+comparison.speed+' mph':comparison.stopped?'Stopped without contact':'Still moving at clip end')+' · '+Math.round(comparison.distance*3.28084)+' ft traveled'
  index=frames.length-1;draw()
 }
 speed.oninput=delay.oninput=update
 seek.oninput=()=>{stop();index=+seek.value;draw()}
 $('splitView').onclick=()=>{split=!split;$('splitView').setAttribute('aria-pressed',String(split));draw()}
 $('rate').onclick=()=>{const resume=running;stop();rate=rate===.5?1:.5;$('rate').textContent=rate===1?'1× speed':'½ speed';if(resume)run()}
 $('prevFrame').onclick=()=>{stop();index=Math.max(0,index-1);draw()}
 $('nextFrame').onclick=()=>{stop();index=Math.min(frames.length-1,index+1);draw()}
 play.onclick=()=>running?stop():run()
 $('sandbox').onclose=stop
 $('sandbox').showModal();update();run()
}
