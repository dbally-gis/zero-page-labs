import {clamp} from './drive.mjs'
import {wheelInput} from './ride.mjs'
import {axis} from './driving-side.mjs'

// Track a high-contrast patch around the bridge of the nose. No recognition,
// upload, image persistence or inference about attention.
export function displacement(reference,pixels){
 let best=Infinity,dx=0,dy=0
 for(let y=-5;y<=5;y++)for(let x=-10;x<=10;x++){
  let sum=0
  for(let j=16;j<32;j+=2)for(let i=22;i<42;i+=2){
   const a=j*64+i,b=a+x+y*64
   sum+=Math.abs((reference[a+1]-reference[a-1])-(pixels[b+1]-pixels[b-1]))
  }
  const score=sum/80+.16*(Math.abs(x)+Math.abs(y))
  if(score<best){best=score;dx=x;dy=y}
 }
 return best<24?{dx,dy}:{dx:0,dy:0}
}
export function drivingRoom($){
 const dialog=$('drivingRoom'),video=$('trackingView'),info=$('trackingNote')
 const fields=['comfort','seatBack','seatRise','lens','wheel','order','polarity','gainWheel','tutor','ambience']
 const key='open-road.room.1'
 const val=id=>+$(id).value
 let old={},stream,reference,sequence=0,offset=0,up=0,previous=0,source
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=48
 const c=canvas.getContext('2d',{willReadFrequently:true})
 try{old=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 function save(){
  source=null
  const values={}
  for(const id of fields)values[id]=$(id).type==='checkbox'?$(id).checked:$(id).value
  try{localStorage.setItem(key,JSON.stringify(values))}catch{}
  for(const id of ['seatRise','seatBack','lens','gainWheel','ambience']){
   $(id+'Value').textContent=$(id).value+({lens:'°',seatRise:' cm',seatBack:' cm'}[id]||'%')
  }
 }
 for(const id of fields){
  const f=$(id),v=old?.[id]
  if(typeof v==='boolean'&&f.type==='checkbox')f.checked=v
  else if(typeof v==='string'&&(f.type==='range'||Array.from(f.options||[]).some(o=>o.value===v)))f.value=v
  f.oninput=save
 }
 save()
 const wheel=()=>{
  if(!$('wheel').checked)return {}
  const p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping===''&&p.axes.length>=3)
  return p?wheelInput(p.axes,$('order').value,val('polarity'),val('gainWheel')/100):{}
 }
 function poll(){
  if(!dialog.open)return
  const p=wheel()
  $('wheelStatus').textContent=!$('wheel').checked?'Keyboard and standard controller available':p.turn==null?'No wheel detected · keyboard available':
   'Steer '+Math.round(p.turn*100)+'% · Gas '+Math.round(p.gas*100)+'% · Brake '+Math.round(p.brake*100)+'%'
  requestAnimationFrame(poll)
 }
 const times=[]
 function measure(ms){
  if(ms>0&&ms<1000){times.push(ms);if(times.length>300)times.shift()}
 }
 function show(){
  const sorted=times.slice().sort((a,b)=>a-b)
  const fps=Math.round(1000*times.length/times.reduce((a,b)=>a+b,0))
  $('rideStats').textContent=times.length<20?'Drive to sample frame pacing.':
   'Last '+times.length+' frames · '+fps+' fps · 95th percentile '+Math.round(sorted[Math.ceil(times.length*.95)-1])+' ms'
  dialog.showModal();poll()
 }
 $('openRoom').onclick=$('pauseRoom').onclick=show
 $('resetRoom').onclick=()=>{for(const id of fields){
  const f=$(id)
  if(f.type==='checkbox')f.checked=false
  else if(f.options)f.selectedIndex=0
  else f.value=f.defaultValue
 }save();stop()}
 function stop(){
  sequence++;stream?.getTracks().forEach(t=>t.stop());stream=reference=null
  video.srcObject=null;video.hidden=true;offset=up=0;c.clearRect(0,0,64,48)
  $('centerHead').disabled=true;$('stopHead').hidden=true;$('headOff').hidden=true
  info.textContent='Camera off. Optional local tracking uses no recording or upload.'
 }
 function frame(){
  c.drawImage(video,0,0,64,48)
  const rgba=c.getImageData(0,0,64,48).data
  return Uint8Array.from({length:3072},(_,i)=>rgba[4*i+1])
 }
 $('startHead').onclick=async()=>{
  stop();const id=sequence;info.textContent='Waiting for camera permission…'
  try{
   const camera=await navigator.mediaDevices.getUserMedia({video:{width:320,height:240},audio:false})
   if(id!==sequence||!dialog.open){camera.getTracks().forEach(t=>t.stop());return}
   stream=camera;video.srcObject=camera;video.hidden=false
   $('stopHead').hidden=false;await video.play()
   if(id!==sequence)return
   $('centerHead').disabled=false
   info.textContent='Center your nose in the preview, then calibrate. Use even lighting.'
  }catch{if(sequence===id){stop();info.textContent='Camera unavailable. Use Q and E to look.'}}
 }
 $('centerHead').onclick=()=>{
  reference=frame();$('headOff').hidden=false
  info.textContent='Calibrated · lean to look. Camera stays on until you stop it or leave this tab.'
 }
 $('stopHead').onclick=$('headOff').onclick=stop
 dialog.addEventListener('close',()=>{if(!reference)stop()})
 addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 addEventListener('pagehide',stop)
 function track(now){
  if(!reference||video.readyState<2||now-previous<65)return
  previous=now
  const {dx,dy}=displacement(reference,frame())
  offset+=(-dx*.047-offset)*.35;up+=(-dy*.032-up)*.35
 }
 function apply(g){
  const l=g.life
  if(!l)return
  if(source!==g||dialog.open){
   source=g
   l.seat=val('seatRise')/100;l.back=val('seatBack')/100
   if(l.days)l.days.zoom=val('lens')
  }
  l.comfort=val('comfort')
 }
 return {measure,wheel,apply,track,get look(){return offset*axis},get lift(){return up},
  get open(){return dialog.open},get ambience(){return (val('ambience')/100)**2},get tutor(){return $('tutor').value}}
}
