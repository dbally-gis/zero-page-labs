import {scrapyard,smashStep} from './mayhem.mjs'
import {mph} from './drive.mjs'
const $=id=>document.getElementById(id)
function crunch(audio,force){
 const t=audio.currentTime
 const noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.55),audio.sampleRate)
 const values=noise.getChannelData(0)
 for(let i=0;i<values.length;i++)values[i]=(Math.random()*2-1)*(i%5500<750?1:.36)
 const src=audio.createBufferSource(),tone=audio.createOscillator(),gain=audio.createGain(),filter=audio.createBiquadFilter()
 filter.frequency.setValueAtTime(4200,t);filter.frequency.exponentialRampToValueAtTime(130,t+.4)
 src.buffer=noise;src.connect(filter).connect(gain);tone.connect(gain)
 tone.frequency.setValueAtTime(146,t);tone.frequency.exponentialRampToValueAtTime(29,t+.29)
 gain.gain.setValueAtTime(.055+Math.min(1,force/30)*.091,t);gain.gain.exponentialRampToValueAtTime(.001,t+.52)
 gain.connect(audio.destination);tone.start();tone.stop(t+.55);src.start()
}
function radar(c,g){
 c.clearRect(0,0,320,320)
 c.save();c.translate(160,160);c.scale(2.34,2.34)
 c.fillStyle='#0c2021ba';c.fillRect(-65,-65,130,130)
 c.lineWidth=.7;c.strokeStyle='#ffc96a';c.strokeRect(-65,-65,130,130)
 for(const o of g.targets){
  if(o.hit)continue
  const r=o.axis?2.35:o.kind==='wreck'?1.85:1.1
  c.fillStyle=o.axis?'#ff6739':o.kind==='wreck'?'#ffc353':'#e2dfc5'
  c.fillRect(o.x-r,o.z-r,2*r,2*r)
 }
 c.translate(g.x,g.z);c.rotate(g.h)
 c.beginPath();c.moveTo(0,-5);c.lineTo(3.7,4);c.lineTo(0,2);c.lineTo(-3.7,4);c.closePath()
 c.fillStyle='#70ffe3';c.strokeStyle='#12262b';c.fill();c.stroke();c.restore()
}
export function arcade(render,getAudio){
 const map=$('yardRadar').getContext('2d')
 const dialog=$('raceBreak'),keys=new Set()
 let g,last,acc,engine,volume
 const quiet=()=>{keys.clear();if(volume)volume.gain.value=0}
 function start(){
  quiet();dialog.close();g=scrapyard();last=performance.now();acc=0
  $('combo').textContent='↑ Hit the gas to start'
 }
 function pause(){
  if(dialog.open){
   if(g.remaining){last=performance.now();dialog.close()}
   return
  }
  quiet()
  $('raceTitle').textContent=g.remaining?'Mayhem paused':g.hits===g.targets.length?'Yard cleared!':'Time’s up'
  $('raceStats').textContent=g.score.toLocaleString()+' points · '+g.hits+' smashed · Best chain ×'+g.best
  $('raceResume').hidden=!g.remaining
  dialog.showModal()
 }
 $('raceResume').onclick=pause;$('raceAgain').onclick=start
 dialog.oncancel=e=>{e.preventDefault();pause()}
 function key(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.key.toLowerCase()
  if(dialog.open){
   if(k==='r'&&!e.repeat){e.preventDefault();start()}
   return
  }
  if(['arrowup','arrowdown','arrowright','arrowleft',' ','shift','escape','r'].includes(k))e.preventDefault()
  if(k===' '||k==='escape'){if(!e.repeat)pause();return}
  if(k==='r'){if(!e.repeat)start();return}
  keys.add(k)
 }
 function draw(now){
  if(dialog.open)return
  const audio=getAudio()
  if(audio&&!engine){
   engine=audio.createOscillator();engine.type='sawtooth';volume=audio.createGain();volume.gain.value=0
   engine.connect(volume).connect(audio.destination);engine.start()
  }
  if(volume)volume.gain.value=audio?.state==='running'?.019:0
  if(engine)engine.frequency.value=42+Math.abs(g.v)*3.6
  const down=k=>keys.has(k),input={gas:down('arrowup'),brake:down('arrowdown'),turn:Number(down('arrowright'))-Number(down('arrowleft')),boost:down('shift')}
  const previous=g.events.at(-1)
  acc+=Math.min(.1,(now-last)/1000);last=now
  while(acc>=1/90){smashStep(g,input,1/90);acc-=1/90}
  const hit=g.events.at(-1)
  if(audio&&hit&&hit!==previous)crunch(audio,hit.force)
  $('points').textContent=g.score.toLocaleString()
  $('chain').textContent=g.chain?'×'+g.chain+' CHAIN　 '+(g.until-g.elapsed).toFixed(1)+'s':g.hits+' / '+g.targets.length+' SMASHED'
  $('timer').textContent=Math.ceil(g.remaining)+' s'
  $('velocity').textContent=mph(g.v)+' MPH'
  $('nitro').value=g.boost
  if(g.elapsed>0&&g.elapsed<3&&!hit)$('combo').textContent='Chain hits · Moving cars +850'
  if(hit||g.elapsed>3)$('combo').textContent=hit?.points&&g.elapsed-hit.time<.82?'+'+hit.points:''
  radar(map,g);render(g)
  if(!g.remaining)pause()
 }
 return {start,pause,draw,key,up:e=>keys.delete(e.key.toLowerCase()),stop(){quiet();dialog.close();g=null},get paused(){return dialog.open}}
}
