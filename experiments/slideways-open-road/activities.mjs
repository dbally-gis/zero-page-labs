import {cast} from './cartoon.mjs'
import {reaction} from './witness.mjs'
import {takes} from './witness-takes.mjs'
import {crunch,humanStrike} from './impact.mjs'
import {outing} from './outings.mjs'
import {edition,neighbors,schedule} from './days.mjs'
import {drills,setupPractice} from './living.mjs'
import {create,put} from './town.mjs'
import {offers,venues,nearbyVenue} from './visit.mjs'
import {conditions} from './climate.mjs'
import {places,dist} from './network.mjs'
const $=id=>document.getElementById(id)
export function practice(id,vehicle,assist){
 const g=create('free')
 setupPractice(g,id,put)
 g.vehicle=vehicle
 if(!['exit','parking'].includes(id))g.assist=assist
 return g
}
export function day(g,weather){
 if(g.life.days)return edition(g).slice(0,3)
 const hour={Sunrise:6.38,Noon:12,Rain:15,Night:22,'Golden hour':17.4,Storm:16,'After rain':16,Fog:7}[conditions[weather]]
 return ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'][Math.floor((hour+g.elapsed/150)/24)%7]
}
export function shop(g,refresh){
 $('shop').hidden=!g.inside
 if(!g.inside)return
 const l=g.life,[title,person,line]=venues[g.inside]
 $('shopKicker').textContent=person.toUpperCase()
 $('place').textContent=title
 $('talk').textContent=(l.days?.finds.at(-1)?'Field notes · '+l.days.finds.at(-1)+'. ':'')+(l.visits[g.inside]>1?'Welcome back. ':'')+line+(g.job!=='free'?' Choose Free drive for local requests.':'')
 $('balance').textContent='$'+l.cash+' · '+Math.round(l.fuel)+'% fuel · '+l.wear+'% wear'
 $('offers').replaceChildren()
 for(const a of offers(g)){
  const b=document.createElement('button')
  b.textContent=a.text;b.disabled=!a.enabled
  b.onclick=()=>{
   const done=()=>{refresh();shop(g,refresh)}
   if(a.outing){outing(g,a.outing,done);return}
   a.run();done()
  }
  $('offers').append(b)
 }
}
export function specialHUD(g){
 const l=g.life
 if(!g.walk&&!l.practice)return false
 const id=nearbyVenue(g)
 $('keys').hidden=!!g.inside
 $('mission').hidden=!!g.inside
 $('destination').textContent=g.walk?(id?places[id].name:'On foot'):drills[l.practice][0]
 $('cue').textContent=g.walk?(id?'E · Enter   /   F · Return to car':'Shift · Jog   /   E · Say hello   /   F · Return'):l.result||drills[l.practice][2]
 if(g.walk&&l.days){
  const local=neighbors.findIndex((_,i)=>{const a=schedule(g,i);return !a.away&&dist(g.walk,a.position)<4.5})
  if(local!==-1&&(!id||dist(g.walk,places[id])>=8))$('cue').textContent='E · Say hello to '+neighbors[local][0]
 }
 $('keys').textContent=g.walk?'↑ ↓ Walk　 ← → Turn　 F Back to car':(l.result?'R Retry　 Space Menu':'↑ Gas　 ↓ Brake　 ← → Steer　 B Reverse　 R Retry　 Space Menu')
 return true
}
export function roadSound(audio){
 let last=-1,chirp=-1,owner,activeEffect=false
 const bank=new Map()
 function metal(fx){
  const level=Math.ceil(fx.force*8)
  const profile=fx.force>.43&&!fx.parkingTip?(humanStrike(fx)?fx.species:fx.traffic&&fx.force>.59?'traffic':''):''
  const key=profile+':'+(fx.serious?-level:level)
  if(!bank.has(key)){
   const data=crunch(audio.sampleRate,level/8,fx.serious,profile)
   const clip=audio.createBuffer(1,data.length,audio.sampleRate)
   clip.copyToChannel(data,0);bank.set(key,clip)
  }
  const source=audio.createBufferSource(),pan=audio.createStereoPanner()
  source.buffer=bank.get(key);pan.pan.value=fx.side*.68
  source.playbackRate.value=.93+.13*Math.abs(Math.sin(fx.at*16))
  source.connect(pan).connect(audio.destination)
  playing.add(source);source.onended=()=>playing.delete(source)
  source.start()
 }
 // Match the original Slideways impact order. The portable build embeds the same files.
 const clips={},playing=new Set()
 for(const [name,src] of Object.entries(takes)){
  const bytes=Uint8Array.from(atob(src),c=>c.charCodeAt(0))
  audio.decodeAudioData(bytes.buffer).then(b=>clips[name]=b).catch(()=>{})
 }
 for(const name of ['critter-yell-v2','armadillo-yell-v1','opossum-yell-v1','duck-yell-v1','raccoon-yell-v1','driver-gasp-v1','driver-whoops-v1','cartoon-yell-v2','debris-hit-v1']){
  const url=document.getElementById(name)?.src||'../slideways/audio/'+name+'.mp3'
  fetch(url).then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).then(b=>clips[name]=b).catch(()=>{})
 }
 function play(name,offset=0,level=.42,side=0,rate=1){
  if(!clips[name])return 0
  const node=audio.createBufferSource(),volume=audio.createGain()
  node.buffer=clips[name];volume.gain.value=level
  if(rate!==1)node.playbackRate.value=rate
  if(side){
   const pan=audio.createStereoPanner()
   pan.pan.value=side;node.connect(volume).connect(pan).connect(audio.destination)
  }else node.connect(volume).connect(audio.destination)
  playing.add(node);node.onended=()=>playing.delete(node)
  node.start(audio.currentTime+offset)
  return node.buffer.duration/rate
 }
 function witness(fx){
  const rider=fx.species==='cyclist',side=fx.side<0?-.52:.52
  if(clips['witness-cry-v1']&&clips['witness-call-v1']&&(!rider||clips['rider-crash-v1'])){
   play('witness-cry-v1',.095,.56,side)
   play('witness-call-v1',1.33,.52,-side)
   if(rider)play('rider-crash-v1',.08,.47,side)
  }else{
   const key=rider?'spokes':'cry'
   if(!clips[key]){
    const pcm=reaction(audio.sampleRate,rider)
    clips[key]=audio.createBuffer(1,pcm.length,audio.sampleRate)
    clips[key].copyToChannel(pcm,0)
   }
   play(key,0,1,side)
  }
 }
 function note(hz,duration,amp,pan=0,type='sine',delay=0,end=hz){
  const a=audio.createOscillator(),v=audio.createGain(),p=audio.createStereoPanner(),t=audio.currentTime+delay
  p.pan.value=pan;a.type=type;a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(end,t+duration)
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(amp,t+.015);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
  a.connect(v).connect(p).connect(audio.destination)
  if(activeEffect){playing.add(a);a.onended=()=>playing.delete(a)}
  a.start(t);a.stop(t+duration+.01)
 }
 return (g,active,outdoors=false,replay=null)=>{
  const source=replay||g
  if(!replay&&(active||outdoors)&&!g.life.practice){
   const t=Math.floor(g.elapsed*1.5),p=g.walk||g
   if(t!==chirp){
    chirp=t
    const vol=outdoors?.048:g.life.window?.035:.009
    if(dist(p,places.dock)<90&&t%4===0)note(169,.29,vol,.6,'triangle',0,88)
    if(dist(p,places.station)<150&&t%42===0)for(const hz of [198,249,295])note(hz,2.2,vol,-.58,'sine')
    if(!g.life.rain&&g.hour>5&&g.hour<19&&t%5===0){
     const pan=Math.sin(t*1.3)
     for(let i=0;i<3;i++)note(1610+i*183,.13,vol*.55,pan,'sine',i*.14,2400+Math.sin(t)*310)
    }
    if(g.hour>19&&t%2===0)note(3200,.14,vol*.24,-.62,'sine',0,3660)
    if(t%19===0&&g.folks.some(a=>a.activity==='dogwalk'&&!a.away&&dist(p,a)<31))note(315,.24,vol,.3,'triangle',0,132)
   }
  }
  if(owner!==source||!active){
   for(const n of playing)n.stop()
   playing.clear()
   if(owner!==source){
    const returning=Array.isArray(owner)&&!replay
    owner=source;last=returning||g.elapsed-g.life.soundAt>.12?g.life.soundAt:-1
   }
   if(!active){last=g.life.soundAt;return}
  }
  const l=g.life
  if(l.soundAt!==undefined&&l.soundAt!==last&&(!replay||l.impact?.at===l.soundAt)){
   last=l.soundAt
   if(l.sound==='critical'){
    activeEffect=true
    const {side,force}=l.impact
    if(force>.43)metal(l.impact)
    note(132,.42,.17+.11*force,side,'sine',0,32)
    note(185,.22,.13,side,'triangle',.074,45)
    play('debris-hit-v1',0,.1+.14*force)
    if(humanStrike(l.impact))witness(l.impact)
    else play('driver-gasp-v1',.24,.49)
    note(2270,2.3,.016,0,'sine',.17,1960)
    for(const beat of (humanStrike(l.impact)?[.55,1.06,1.62,2.24,2.92]:[.61,1.24,1.87,2.5,3.13,3.76])){
     note(91,.23,.195,0,'sine',beat,37)
     note(76,.18,.128,0,'sine',beat+.15,42)
    }
    activeEffect=false
   }else if(l.sound==='horn'){note(390,.45,.13,0,'sawtooth');note(495,.48,.12)}
   else if(l.sound==='duck'){
    for(const offset of [0,.16,.53])note(570,.22,.06,l.pan,'sawtooth',offset,275)
   }else if(l.sound==='dog'){
    for(const offset of [0,.25])note(286,.21,.108,l.pan,'triangle',offset,103)
   }else if(l.sound==='squirrel'||l.sound==='raccoon'||l.sound==='opossum'){
    note(1620,.16,.032,l.pan,'sine',0,980)
   }else if(l.sound==='deer'){
    note(490,.39,.053,l.pan,'triangle',0,280)
   }else{
    if(l.sound==='animal'){
     activeEffect=true
     const side=l.impact.side<0?-.55:.55
     const [,,,,voice,rate]=cast[l.species]||cast.squirrel
     // Spring release, wobbly pitch slide, then the driver's delayed double take.
     note(137,.19,.24,side,'triangle',0,1140)
     note(1140,.28,.12,side,'sine',.13,195)
     const duration=play(voice,.035,1.14,side,rate)
     if(!duration)note(730,.32,.11,side,'triangle',.17,180)
     if(l.species==='dog'||l.species==='duck'){
      for(const delay of [.47,.65])note(410,.17,.112,side,'triangle',delay,118)
     }
     const response=duration?duration+.09:.8
     play(l.species==='squirrel'?'driver-whoops-v1':'driver-gasp-v1',response,.92,-side,1.16)
     for(const [j,hz] of [523,659,784,1047].entries())note(hz,.18,.059,side,'sine',1.76+j*.085,hz*1.04)
     note(430,.48,.088,side,'sine',2.05,1860)
     note(128,.16,.104,side,'triangle',2.49,62)
     activeEffect=false
    }else if(l.impact?.at===l.soundAt){
     metal(l.impact)
     play('debris-hit-v1',.026,.24*l.impact.force)
    }else if(!play('debris-hit-v1'))note(95,.39,.29,0,'triangle',0,33)
   }
  }
  if(replay)return
  if(g.actors?.some(a=>a.rescue)&&Math.floor(g.elapsed)!==l.rescueBeat){
   l.rescueBeat=Math.floor(g.elapsed)
   note(580,.76,.055,Math.sin(g.elapsed),'sine',0,1080)
  }
  if(g.community?.length&&g.elapsed>(l.nextChirp||0)){
   l.nextChirp=g.elapsed+6+3*Math.sin(g.elapsed)
   const side=Math.cos(g.elapsed)
   note(1780,.09,.015,side,'sine',0,2480);note(1920,.12,.012,side,'sine',.16,1430)
  }
  if(l.crossing&&!l.bell){note(668,1.15,.19,-.62);note(668,1.1,.19,-.4,'sine',.52);note(210,2,.15,-.71,'sawtooth')}
  l.bell=l.crossing
  if((l.blink||l.hazards)&&l.click!==Math.floor(g.elapsed*2.5)){
   l.click=Math.floor(g.elapsed*2.5);note(900,.045,.054,0,'triangle',0,320)
  }
 }
}
