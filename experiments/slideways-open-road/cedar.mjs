import {trip,place,reference,manualStep,duration} from './cedar-route.mjs'
import {response} from './sightline.mjs'
import {world} from './world.mjs'
import {cockpit} from './cockpit.mjs'
import {studyLight} from './cedar-study.mjs'

const $=id=>document.getElementById(id),g=trip()
const {draw,display}=cockpit($('dash')),render=world($('world'),display,studyLight,true)
const names=['Showcase','Atmosphere','Driver'],buttons=[...document.querySelectorAll('[data-tier]')]
let t=0,tier=2,playing=false,manual=false,manualCar,carry=0,last=0,dirty=true,bench=null
let measured=false,sound,loadTime,brakeAt=null,lastStats=0
let drill=null,peek=0
function observe(point){
 if(!drill||!point)return
 if(drill.first==null)drill.first=t
 if(drill.review&&t>=drill.first){
  $('ring').hidden=false
  $('ring').style.left=point.x*100+'%'
  $('ring').style.top=point.y*100+'%'
 }
}
function signal(){
 if(!drill||!playing||drill.done||drill.mark!=null)return
 drill.mark=t;refresh()
}
function startDrill(){
 jump(56,false,true)
 drill={first:null,mark:null,done:false,review:false}
 $('metrics').hidden=true;$('stats').setAttribute('aria-expanded','false');refresh()
}
function showDrill(){
 $('signal').hidden=!drill;$('ring').hidden=true
 $('drill').disabled=!!bench
 if(!drill)return
 $('cue').hidden=true
 $('stage').textContent=drill.review?'Replay · ¼ speed':drill.done?'Your sightline':'Library crossing · Guided'
 $('result').textContent=drill.done?response(drill.first,drill.mark)+' Watch the gap beside the van.':
  drill.mark!=null?'Signal recorded. Keep watching.':'Press F when you first see a pedestrian entering the road.'
 $('mark').hidden=drill.done||drill.mark!=null
 $('mark').disabled=!playing
 $('again').hidden=!drill.done
 $('reveal').hidden=!drill.done||drill.first==null
}
$('drill').onclick=$('again').onclick=startDrill
$('exit').onclick=()=>jump(54)
$('mark').onclick=signal
$('reveal').onclick=()=>{
 drill.finished=false;drill.review=true;t=drill.first-.65;playing=true;refresh()
}
const history=[]
const samples=names.map(()=>[]),first=[],held=new Set()
function mix(){
 const ctx=new AudioContext(),master=ctx.createGain()
 master.gain.value=0;master.connect(ctx.destination)
 const engine=ctx.createOscillator(),volume=ctx.createGain()
 engine.type='triangle';engine.connect(volume).connect(master);engine.start()
 const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function noise(hz,kind){
  const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  n.buffer=buf;n.loop=true;filter.type=kind;filter.frequency.value=hz
  n.connect(filter).connect(gain).connect(pan).connect(master);n.start(0,hz%2.7)
  return {gain:gain.gain,pan:pan.pan}
 }
 const wash=noise(1650,'bandpass'),joint=noise(112,'lowpass')
 const rain=noise(2400,'lowpass'),pass=noise(610,'bandpass'),tires=noise(430,'lowpass'),blade=noise(1300,'bandpass')
 return {enabled:true,update(s){
  const set=(p,v)=>p.setTargetAtTime(v,ctx.currentTime,.042)
  set(master.gain,playing&&this.enabled?.53:0)
  set(volume.gain,.032+.004*s.v);set(engine.frequency,45+4.5*s.v)
  set(rain.gain,.105);set(tires.gain,.026*s.v)
  const delta=Math.min(Math.abs(497-12*t-s.x),Math.abs(1410-10*t-s.x))
  const driver=tier===2,car=g.actors.find(a=>a.v>3)
  const dx=car?car.x-s.x:200,dz=car?car.z-g.z:-4
  set(pass.gain,.88/(1+(delta/7)**2));set(pass.pan,driver?dz/Math.hypot(dx,dz,1):-.88)
  set(wash.gain,driver?.016*s.v*(.56+.36*Math.sin(s.x*.41)+Math.max(0,Math.abs(s.d)-2.6)):0)
  set(wash.pan,Math.max(-1,Math.min(1,s.d-2.15)))
  set(joint.gain,driver?.074*s.v*Math.sin(s.x*.41)**24:0)
  set(blade.gain,.13*Math.abs(Math.sin(t*Math.PI/1.2))**12)
  set(blade.pan,.55*Math.cos(t*Math.PI/1.2))
 }}
}
function stats(){
 $('rows').innerHTML=names.map((name,i)=>{
  const list=samples[i],sorted=list.slice().sort((a,b)=>a-b)
  const avg=list.reduce((a,b)=>a+b,0)/list.length
  return '<tr><td>'+name+'</td><td>'+(first[i]!=null?first[i]+' ms':'—')+'</td><td>'+(list.length?Math.round(1000/avg):'—')+'</td><td>'+(list.length?Math.round(sorted[Math.floor(sorted.length*.95)])+' ms':'—')+'</td></tr>'
 }).join('')
 $('load').textContent=(measured?'Matched results · ':bench?'Testing · ':'Live · ')+'Page to first draw · '+loadTime+' ms'
}
function drawFrame(s){
 const start=performance.now()
 place(g,t,s);g.treatment=2;g.lens=tier;g.observe=drill?observe:null
 g.peek=tier===2&&!bench&&!drill?peek:0
 const look=g.peek*.115
 draw(g,'Rain',look,true,0,false);render(g,'Rain',look)
 first[tier]??=Math.round(performance.now()-start)
 loadTime??=Math.round(performance.now())
 $('seek').value=t
 $('counter').innerHTML=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+' <span>/ 1:30</span>'
 if(!$('metrics').hidden&&(!playing||performance.now()-lastStats>450)){stats();lastStats=performance.now()}
 dirty=false
}
function refresh(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(tier===i)))
 $('play').textContent=playing?'Ⅱ Pause':drill?.finished?'↻ Drill':t>=duration?'↻ Again':t===0&&!manual?'▶ Watch':'▶ Resume'
 $('drive').textContent=manual?'Guided view':'Take the wheel'
 $('drive').setAttribute('aria-pressed',String(manual))
 $('seek').disabled=manual||!!bench
 for(const el of document.querySelectorAll('[data-time],[data-tier],#drive,#restart'))el.disabled=!!bench
 $('bench').textContent=bench?'End comparison':'Run matched 3 × 8 s pass'
 const hit=manual&&manualCar.contact,done=t>=duration
 $('cue').hidden=playing&&!bench||!playing&&!manual&&t>0&&!done
 $('retry').hidden=!manual||(!hit&&!done)
 $('headline').textContent=bench?'Matched pass · '+names[tier]:hit?hit+' contact':done?'End of drive':manual?'Drive · 18 mph cruise':t===0?'Spring Hollow to Main Street':'Guided view · paused'
 $('detail').textContent=bench?'Library crossing · 54–62 seconds per look.':hit||done?
  (manual?(brakeAt===null?'No brake input.':'First brake at '+brakeAt.toFixed(1)+' s.')+' '+(hit?'Check the gap before committing.':manualCar.x>502?'You cleared the crossing.':'You finished short of the crossing.'):'Choose Approach and take the wheel before the van.') :
  manual?'← → steer · ↓ brake · ↑ accelerate · Q / E lean in Driver · Space to drive':
  'Space to watch · A / B / C to compare · In Driver, hold Q or E to lean around a pillar.'
 showDrill();dirty=true;last=0
 sound?.update(manual?manualCar:reference(t))
}
function jump(at,drive=false,run=false){
 drill=null;bench=null;manual=drive;t=at;playing=run;carry=0;brakeAt=null;held.clear()
 manualCar=reference(t);history.length=0;refresh()
}
function finishPass(success=false){
 const saved=bench
 bench=null;measured=success
 if(!success)samples.forEach(list=>list.length=0)
 t=saved.time;tier=saved.tier;manual=saved.manual;playing=false
 held.clear();refresh()
}
function toggle(){
 if(drill?.finished&&!playing){startDrill();return}
 if(bench){finishPass();return}
 if(t>=duration||manual&&manualCar.contact){jump(0,manual,true);return}
 playing=!playing;refresh()
}
function change(i){if(!bench){tier=i;refresh()}}
buttons.forEach((b,i)=>b.onclick=()=>change(i))
document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>jump(+b.dataset.time))
$('play').onclick=toggle
$('drive').onclick=()=>jump(t>=duration?0:t,!manual)
$('restart').onclick=()=>jump(0,manual)
$('retry').onclick=()=>{
 const anchor=history[0]
 if(!anchor){jump(0,true);return}
 jump(anchor.t,true);manualCar=anchor.car
}
$('seek').oninput=e=>jump(+e.target.value)
$('stats').onclick=()=>{
 $('metrics').hidden=!$('metrics').hidden;$('stats').setAttribute('aria-expanded',String(!$('metrics').hidden));stats()
}
$('bench').onclick=()=>{
 if(bench){finishPass();return}
 drill=null;bench={time:t,tier,manual};manual=false;t=54;playing=true;tier=0;measured=false;held.clear()
 samples.forEach(s=>s.length=0);refresh()
}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('audio').onclick=()=>{
 if(sound)sound.enabled=!sound.enabled
 else sound=mix()
 $('audio').textContent=sound.enabled?'Sound on':'Sound off'
 $('audio').setAttribute('aria-pressed',String(sound.enabled));refresh()
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(k.startsWith('arrow')&&manual){held.add(k);e.preventDefault();return}
 if(e.repeat)return
 if((k==='q'||k==='e')&&!bench&&!drill){peek=k==='q'?-1:1;dirty=true}
 if(k==='f')signal()
 if(k===' '){e.preventDefault();toggle()}
 if(k==='r'&&!bench)jump(0,manual)
 if(['a','b','c'].includes(k))change('abc'.indexOf(k))
})
window.addEventListener('keyup',e=>{
 const key=e.key.toLowerCase()
 held.delete(key)
 if(key==='q'||key==='e'){peek=0;dirty=true}
})
window.addEventListener('blur',()=>{peek=0;dirty=true;held.clear();if(bench)finishPass();else if(playing){playing=false;refresh()}})
for(const event of ['resize','roadtexture','fullscreenchange'])window.addEventListener(event,()=>dirty=true)
function frame(now){
 const ms=last?now-last:0;last=now
 if(playing){
  if(!measured&&ms>0&&!dirty&&(!bench||t>54.5)){
   const list=samples[tier];list.push(ms);if(list.length>1200)list.shift()
  }
  const dt=Math.min(ms/1000,.15)
  if(manual){
   carry+=dt
   const keys={turn:Number(held.has('arrowright'))-Number(held.has('arrowleft')),brake:held.has('arrowdown'),gas:held.has('arrowup')}
   if(keys.brake)brakeAt??=t
   while(carry>=1/90&&t<duration){
    history.push({t,car:manualCar});if(history.length>720)history.shift()
    t+=1/90;carry-=1/90;manualCar=manualStep(manualCar,t,keys,1/90)
    if(manualCar.contact){playing=false;held.clear();refresh();break}
   }
  }else if(drill){
   t+=dt*(drill.review?.25:1)
   const end=drill.review?drill.first+.42:61.5
   if(t>=end){t=end;playing=false;drill.done=drill.finished=true;refresh()}
  }else t+=dt
  if(bench&&t>=62){
   if(tier===2)finishPass(true)
   else {tier++;t=54;refresh()}
  }
  if(t>=duration){t=duration;playing=false;refresh()}
  dirty=true
 }
 if(dirty){
  const s=manual?manualCar:reference(t)
  drawFrame(s);sound?.update(s)
 }
 requestAnimationFrame(frame)
}
if(location.hash==='#spot')startDrill();else refresh();drawFrame(reference(t));$('ready').hidden=true;requestAnimationFrame(frame)
