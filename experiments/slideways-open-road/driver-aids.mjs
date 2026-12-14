import {edges,relative,strip} from './network.mjs'
import {axis} from './driving-side.mjs'

// Distances in county coordinates. Reflect once, at the display boundary.
export function occupied(g){
 let mask=0
 for(const group of [g.cars,g.actors,g.folks,g.community])for(const b of group||[]){
  const type=b.type||b.activity||'car'
  if(b.away||b.parked||b.fall||!['car','motorcycle','bike','tractor','truck','bus','cyclist'].includes(type))continue
  if(Math.abs(b.x-g.x)>25||Math.abs(b.z-g.z)>25)continue
  const alignment=Math.cos(b.h-g.h)
  if(!(alignment>.65)||b.v<0||b.v===0&&!b.activity)continue
  const {ahead,side}=relative(g,b),lateral=Math.abs(side)
  const half=b.length??(b.motorcycle||type==='bike'?1:b.service==='freight'||b.service==='bus'?4.4:2.15)
  const closing=Math.min(7,Math.max(0,(b.v||0)*alignment-g.v)*.8)
  if(lateral<1.35||lateral>5.25||ahead>half+.35||ahead< -half-5.5-closing)continue
  mask|=side<0?1:2
 }
 return mask
}

// A signed distance to each actual painted line. Stay with the departure
// lane while straddling its divider, until the car has settled on either side.
export function laneWarning(g,previous=0){
 const e=edges[g.edge],d=g.d
 if(!e||g.yard||g.road||e.road.dirt||g.v<7||Math.min(g.u,e.len-g.u)<18||
    Math.abs(g.yaw)>.52||strip(e,g.u)>2.2||d<-.34)return 0
 const express=e.road.zone==='express'
 const gap=Math.min(g.u,e.len-g.u)
 const outer=express?4.39+3.65*Math.min(1,Math.max(0,(gap-45)/110)):4.35
 const divider=express&&outer>7.59
 const ramp=g.edge==='IJ'&&g.u>1190&&g.u<1530
 if(d>outer+.45||ramp&&d>6.9)return 0
 const half=g.vehicle==='van'||g.vehicle==='truck'?1.04:.92
 const drift=Math.sin((g.yaw||0)+(g.life.slip||0))*g.v
 let side=0
 for(const [line,s] of [[.14,-1],[outer,1],[4.19,d<4.19?1:-1]]){
  if(line===4.19&&!divider)continue
  const distance=(line-d)*s
  if(distance<-.5||distance>half+(previous===s?.33:.075)+Math.max(0,Math.min(.38,drift*s*.28)))continue
  if(drift*s<-.25&&distance>half-.14)continue
  side=s;break
 }
 // Don't buzz for an indicated change, including the far half of the line.
 if(divider&&Math.abs(d-4.19)<1.55){
  if(g.life.blink&&!g.life.hazards&&(g.life.blink*drift>.01||g.life.blink===side&&Math.abs(drift)<.01))return 0
  if(previous&&side===-previous)return previous
 }
 return side===g.life.blink&&!g.life.hazards?0:side
}
export function warnings(){
 let source,last=-1,left=-Infinity,right=-Infinity,lane=0,alert=0,next=0
 return g=>{
  const now=g?.elapsed
  if(!g||source!==g||now<last||now-last>.4){
   left=right=-Infinity;lane=alert=next=0;source=g
  }
  last=now
  if(!g)return null
  const mask=occupied(g)
  if(mask&1)left=now
  if(mask&2)right=now
  lane=laneWarning(g,lane)
  const L=now-left<.22,R=now-right<.22
  const signal=g.life.hazards?0:g.life.blink
  const conflict=L&&(signal===-1||lane===-1)?-1:R&&(signal===1||lane===1)?1:0
  const code=conflict*2||lane
  const pulse=!!code&&(alert!==code||now>=next)
  if(pulse)next=now+1.55
  alert=code
  return {L,R,lane,conflict,pulse}
 }
}
export function rumble(pad,urgent){
 try{
  const motor=pad?.vibrationActuator
  motor?.playEffect?.('dual-rumble',{startDelay:0,duration:urgent?230:135,
   weakMagnitude:urgent?.76:.43,strongMagnitude:urgent?.42:.18})?.catch?.(()=>{})
 }catch{} // Unsupported or disconnected pad. Visual alerts stay active.
}
function buzz(audio,side,urgent){
 if(audio?.state!=='running')return
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain()
 const pan=audio.createStereoPanner()
 pan.pan.value=.72*side*axis;osc.type='triangle';osc.frequency.value=urgent?156:92
 osc.connect(gain).connect(pan).connect(audio.destination)
 gain.gain.value=0
 for(const offset of urgent?[0,.115]:[0,.084]){
  const start=t+offset
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(.088,start+.009)
  gain.gain.linearRampToValueAtTime(0,start+.072)
 }
 osc.start(t);osc.stop(t+.21)
}
export function driverAids($){
 const update=warnings(),layer=$('driverAids'),pref=$('aidMode'),key='open-road.warnings'
 try{const value=localStorage.getItem(key);if(['on','visual','off'].includes(value))pref.value=value}catch{}
 pref.onchange=()=>{try{localStorage.setItem(key,pref.value)}catch{}}
 return (g,audio,demo=false)=>{
  if(!g||g.yard||g.walk||g.inside||g.life.camera||g.reverse||g.v<0||g.school?.exam||(!demo&&(g.pair?g.pair==='off':pref.value==='off'))){
   update(null);layer.hidden=true;return
  }
  const {L,R,lane,conflict,pulse}=update(g)
  layer.hidden=false
  layer.classList.toggle('expanded',!!g.life.check)
  for(const s of [-1,1]){
   const lamp=$(s<0?'leftSpot':'rightSpot')
   lamp.hidden=!(s<0?L:R)
   lamp.classList.toggle('urgent',conflict===s)
   $(s<0?'leftLine':'rightLine').hidden=lane!==s
  }
  if(demo){
   const word=s=>s<0?'Left':'Right'
   const label=conflict?word(conflict)+' · Occupied lane':lane?word(lane)+' · Lane drift':
    L||R?word(L?-1:1)+' · Blind spot':'Holding lane'
   if($('aidLabel').textContent!==label)$('aidLabel').textContent=label
  }
  if(pulse&&pref.value==='on'&&!demo){
   buzz(audio,conflict||lane,!!conflict)
   rumble(navigator.getGamepads?.().find(p=>p?.mapping==='standard'),!!conflict)
  }
 }
}
