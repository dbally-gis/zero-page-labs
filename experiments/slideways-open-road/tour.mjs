import {program} from './days.mjs'
import {message,clamp} from './drive.mjs'
import {edges,dist} from './network.mjs'
import {destinations as stops} from './county.mjs'

export function album(slot){
 const key=slot+'.photos',album=document.getElementById('photos')
 let photos=[]
 try{photos=JSON.parse(localStorage.getItem(key)||'[]').filter(p=>p.url.startsWith('data:image/jpeg;base64,')).slice(0,12)}catch{}
 function refresh(){
  album.replaceChildren()
  for(const p of photos){
   const a=document.createElement('a'),img=new Image()
   img.src=a.href=p.url;img.alt=p.label;a.download=p.label+'.jpg'
   a.append(img,p.label);album.append(a)
  }
  if(!photos.length)album.textContent='Press P while exploring to save a picture here.'
 }
 refresh()
 return (g,kind)=>{
  const source=document.getElementById('world'),c=document.createElement('canvas')
  c.width=640;c.height=640*source.height/source.width
  c.getContext('2d').drawImage(source,0,0,c.width,c.height)
  const site=stops.find(p=>dist(g.walk||g,p)<45)?.name||edges[g.edge].road.name
  const label=kind?kind.toUpperCase()+' · '+site:site
  if(kind&&g.life.days)g.life.days.journal[kind]=site
  try{
   const url=c.toDataURL('image/jpeg',.78)
   photos=[{label,url},...photos].slice(0,12)
   refresh();localStorage.setItem(key,JSON.stringify(photos));message(g,'Photo saved · '+label+' · Y album')
  }catch{message(g,'Photo storage unavailable')}
 }
}
export function broadcast(audio){
 let beat=-1
 const siren=audio.createOscillator(),gain=audio.createGain(),music=audio.createGain()
 gain.gain.value=music.gain.value=0;siren.connect(gain).connect(audio.destination);siren.start()
 music.connect(audio.destination)
 return (g,active,weather)=>{
  const t=audio.currentTime,radio=active&&g.life.radio
  const rescue=g.cars.find(c=>c.service==='rescue'&&c.lit!==false)
  const proximity=rescue?clamp(1-dist(rescue,g)/130,0,1):0
  siren.frequency.setTargetAtTime(740+Math.sin(g.elapsed*4)*260,t,.05)
  gain.gain.setTargetAtTime(active?proximity**2*(g.life.window?.15:.056):0,t,.05)
  music.gain.setTargetAtTime(radio?.045:0,t,.06)
  const b=Math.floor(g.elapsed/.32)
  if(!radio||beat===b)return
  beat=b
  if(b%96===0&&g.notice<=0){
   const hazard=g.life.encounters.find(o=>o.edge===g.edge&&o.u>g.u&&o.u-g.u<450&&!o.clear)
   message(g,'KCDR · '+program(g.hour)+' · '+weather+' · '+(hazard?'Watch for delays on '+edges[g.edge].road.name:'Clear run reported on '+edges[g.edge].road.name))
  }
  const chord=(g.hour<9?[0,5,9,7]:g.hour<18?[5,7,4,9]:[9,4,5,0])[Math.floor(b/8)%4]
  for(const pitch of [chord+[12,19,24,16,19,28,24,19][b%8],...(b%4?[]:[chord-12])]){
   const osc=audio.createOscillator(),env=audio.createGain()
   osc.type=pitch<0?'triangle':'sine';osc.frequency.value=130.81*2**(pitch/12)
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.85,t+.018);env.gain.exponentialRampToValueAtTime(.001,t+.84)
   osc.connect(env).connect(music);osc.start();osc.stop(t+.86)
  }
 }
}
