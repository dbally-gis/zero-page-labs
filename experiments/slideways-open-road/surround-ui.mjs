import {advance,surround,tracks,cycleState,viewFan,viewport} from './surround.mjs'
import {coverage} from './field-school.mjs'
import {relative} from './network.mjs'
import {axis,uk} from './driving-side.mjs'

function overlay(canvas,g,show){
 const {width:w,height:h,half}=g.surround.frame
 if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}
 const c=canvas.getContext('2d'),scale=w/(2*half)
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,w,h)
 c.translate(w/2,h/2)
 const point=p=>{const {side,ahead}=relative(g,p);return [side*scale*axis,-ahead*scale]}
 function path(points,stroke,fill){
  c.beginPath()
  points.forEach((p,i)=>i?c.lineTo(...point(p)):c.moveTo(...point(p)))
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  c.strokeStyle=stroke;c.stroke()
 }
 c.lineWidth=1.2
 if(show){
  path(viewFan(g),'#93ffe7cc','#43efbf3b')
  for(const side of [-1,0,1])path(coverage(g,side).points,'#9ccfffaa','#4b9df42b')
 }
 const rider=g.yard.subject
 if(!rider){
  c.lineWidth=2.3;c.setLineDash([7,4])
  for(const p of tracks(g,g.v<-.01||g.reverse))path(p,'#ffe580')
  c.setLineDash([])
 }else{
  const [x,y]=point(rider)
  c.beginPath();c.arc(x,y,scale*.95,0,2*Math.PI)
  c.strokeStyle='#111e26';c.lineWidth=5;c.stroke()
  c.strokeStyle=cycleState(g)==='hidden'?'#ffb036':'#fff8d4';c.lineWidth=3;c.stroke()
 }
 c.fillStyle='#fff';c.beginPath();c.moveTo(0,-8);c.lineTo(6,5);c.lineTo(0,2);c.lineTo(-6,5);c.closePath()
 c.strokeStyle='#0b232c';c.lineWidth=3;c.stroke();c.fill()
}

export function surroundSchool(draw,render,exit){
 const root=document.createElement('section')
 root.id='surround';root.hidden=true;document.body.append(root)
 const side=uk?'left':'right',key=uk?'Q':'E'
 root.innerHTML=`<div class="surTools"><button data-home>‹ Home</button><strong>360° View</strong>
 <button data-mode="parking">Parking yard</button><button data-mode="cyclist">Passing cyclist</button>
 <select aria-label="Vehicle"><option value="sedan">Sedan</option><option value="suv">SUV</option><option value="truck">Truck</option></select></div>
 <div class="surFeed"><strong>LIVE · FRONT ↑</strong><canvas aria-label="Live overhead view of your car"></canvas>
 <div><span>Driver view</span> · <span>Mirrors</span><small>Estimated coverage</small></div></div>
 <div class="surFoot"><output aria-live="polite"></output>
 <div><span></span> <button data-turn>Look ${side}</button> <button data-pause>Pause</button>
 <button data-auto aria-pressed="false">Pause at blind spot</button> <button data-zones aria-pressed="true">Sight zones</button> <button data-reset>Try again</button></div></div>`
 const get=q=>root.querySelector(q)
 const car=get('select')
 let mode='parking'
 const auto=get('[data-auto]')
 const panel=get('.surFeed'),canvas=get('canvas'),caption=get('output'),turn=get('[data-turn]'),pause=get('[data-pause]'),zones=get('[data-zones]')
 let g,last=0,dirty=true,size='',show=true
 const keys=new Set()
 function start(){
  g=surround(mode,car.value);dirty=true;keys.clear();last=0
  for(const b of root.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  root.hidden=false;document.body.classList.add('fieldActive')
  auto.hidden=mode!=='cyclist'
  g.surround.autoPause=auto.getAttribute('aria-pressed')==='true'
  get('.surFoot span').textContent='↑ Gas · ↓ Brake · ← → Steer · Hold B to reverse · Q / E Look · Space Pause'
  get('[data-home]').focus({preventScroll:true})
 }
 function close(){g=null;keys.clear();root.hidden=true;document.body.classList.remove('fieldActive');exit()}
 function look(dir){
  g.life.look=g.life.look===dir*2.02?0:dir*2.02
  dirty=true
 }
 function freeze(){
  if(g.school.done){start();return}
  g.surround.frozen=!g.surround.frozen;keys.clear();dirty=true
 }
 function describe(){
  const s=g.surround
  if(g.school.done)return (g.school.event.reason||'Stopped')+' · Press R to try again.'
  if(s.frozen&&g.yard.subject&&cycleState(g)==='shoulder')return 'There they are! Compare the side window with the circle above.'
  if(s.frozen)return 'Paused · Space to resume'+(s.mode==='cyclist'&&g.yard.subject&&cycleState(g)==='hidden'?' · Try a shoulder check with '+key:'')
  if(s.parked)return 'Nicely parked! Compare your space on each side or drive out again.'
  if(s.mode==='cyclist'){
   if(!g.yard.subject)return 'Keep driving or restart for another pass.'
   const {side:across,ahead}=relative(g,g.yard.subject)
   if(Math.abs(across)>6||Math.abs(ahead)>8.2)return 'Free drive · The cyclist is outside the overhead view.'
  }
  if(s.mode==='parking')return 'Hold B to back into the gold bay. Brake with ↓. Dashes predict your path.'
  return {
   mirror:'Watch the mirrors as the cyclist approaches. Drive or wait for the pass.',
   hidden:'Out of view · Check the mirrors and look over your shoulder.',
   shoulder:'There they are! Compare the side window with the circle above.',
   front:'Now the cyclist is ahead. Can you see them through the windshield?'
  }[cycleState(g)]
 }
 for(const b of root.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;start()}
 car.onchange=get('[data-reset]').onclick=start
 get('[data-home]').onclick=close;pause.onclick=freeze;turn.onclick=()=>look(Math.sign(g.life.look)||1)
 auto.onclick=()=>{
  const s=g.surround
  s.autoPause=!s.autoPause
  auto.setAttribute('aria-pressed',String(s.autoPause))
  if(!s.autoPause&&s.frozen&&s.noticed&&!g.school.done)freeze()
 }
 zones.onclick=()=>{show=!show;zones.setAttribute('aria-pressed',String(show));get('.surFeed div').hidden=!show;dirty=true}
 addEventListener('keydown',e=>{
  if(!g)return
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='Escape'){close();return}
  if(e.target.matches('select'))return
  if(e.code==='KeyR'){if(!e.repeat)start();return}
  if(!['Space','KeyB','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='Space')freeze()
  else if(e.code==='KeyQ'||e.code==='KeyE')look(axis*(e.code==='KeyQ'?-1:1))
  else if(!g.surround.frozen)keys.add(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{if(g&&!g.surround.frozen)freeze()})
 return {get active(){return !!g},open(){mode='parking';start()},frame(now){
  const s=g.surround
  const w=innerWidth,h=innerHeight
  let dt=last?Math.min((now-last)/1000,.08):0;last=now
  if(size!==w+'/'+h){
   size=w+'/'+h;dirty=true
  }
  if(!s.frame||dirty){
   const f=s.frame=viewport(w,h)
   Object.assign(panel.style,{left:(uk?w-f.x-f.width:f.x)+'px',top:(h-f.y-f.height)+'px',width:f.width+'px',height:f.height+'px'})
  }
  g.life.aspect=w/h
  if(!s.frozen){
   const has=k=>keys.has(k)
   const input={turn:axis*(has('ArrowRight')-has('ArrowLeft')),gas:has('ArrowUp'),brake:has('ArrowDown'),reverse:has('KeyB')}
   while(dt>0&&!s.frozen){const step=Math.min(dt,1/90);advance(g,input,step);dt-=step}
   dirty=true
  }
  if(!dirty)return
  dirty=false
  const say=(el,text)=>{if(el.textContent!==text)el.textContent=text}
  say(caption,describe())
  say(get('.surFeed span:last-of-type'),g.reverse?'Rear + sides':'Mirrors')
  say(turn,g.life.look?'Face forward':'Look '+side)
  get('[data-reset]').hidden=g.school.done
  say(pause,g.school.done?'Try again':s.frozen?'Resume':'Pause')
  const state=g.school.done?'STOPPED':s.frozen?'PAUSED':g.reverse||g.v<-.01?'REVERSE':'FREE DRIVE'
  say(get('.surFeed strong'),state+' · '+Math.round(Math.abs(g.v)*2.237)+' MPH · FRONT ↑')
  draw(g,'Noon',g.life.look,false,0,false)
  render(g,'Noon',g.life.look,false)
  overlay(canvas,g,show)
 }}
}
