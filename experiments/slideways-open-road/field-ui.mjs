import {setupStation,stations,vehicles,move,outcome,visibleFrom} from './field-school.mjs'
import {axis,uk} from './driving-side.mjs'

function plan(g,info){
 const {origin:o,boxes,line,station:id}=g.yard
 const near=id==='flank'||id==='bumper'
 const top=Math.min(near?-11:id==='gates'?-25:-17,g.z-o.z-3)
 const bottom=Math.max(info?15:4,g.z-o.z+3)
 const width=Math.max(near?12:22,2*Math.abs(g.x-o.x)+6)
 const xy=p=>(p.x-o.x)+','+(p.z-o.z)
 const body=(p,w,l,color)=>`<g transform="translate(${xy(p)}) rotate(${p.h*180/Math.PI})"><rect x="${-w/2}" y="${-l/2}" width="${w}" height="${l}" rx=".18" fill="${color}"/>${l>2?'<path d="M-.75 -.5L-.65 -1.2H.65L.75 -.5Z" fill="#162e37"/>':''}</g>`
 const target=g.actors.find(b=>b.id==='focus')
 return `<svg role="img" aria-label="Overhead map. Your car is white." viewBox="${-width/2} ${top} ${width} ${bottom-top}">
 <defs><pattern id="grid93" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#577577" stroke-width=".025"/></pattern></defs>
 <rect x="-34" y="-34" width="68" height="68" fill="url(#grid93)"/>
 ${info?info.mirrors.map(({points},i)=>`<polygon points="${points.map(xy).join(' ')}" fill="${i===1?'#74c5fb':'#59eece'}" fill-opacity=".23" stroke="#9ce5df" stroke-width=".045"/>`).join(''):''}
 ${line==null?'':`<path d="M-2.45 ${line}h4.9" stroke="white" stroke-width=".21"/>`}
 ${body(g,1.92,g.bodyLength,'#fffde7')}
 ${info?`<path d="M${xy(info.eye)}L${xy(target)}" stroke="${info.direct?'#67ff94':'#ff8363'}" stroke-dasharray=".22 .13" stroke-width=".12"/>${body(target,target.width*2,target.length*2,'#ffb343')}`:''}
 ${boxes.map(b=>body(b,b.w,b.l,'#a0aebc')).join('')}</svg>`
}
export function fieldSchool(draw,render,exit){
 const el=document.createElement('section')
 el.id='field93';el.hidden=true;document.body.append(el)
 const get=id=>el.querySelector('#'+id)
 let g,seed,paused,last,dirty,size,refreshMap
 const keys=new Set()
 function start(id,vehicle){
  keys.clear();dirty=true;last=0;paused=false
  g=setupStation(id,vehicle,seed)
  const study=!!g.focusActor,ids=Object.keys(stations).filter(k=>['blind','rider','behind'].includes(k)===study)
  const measured=id==='gates'||id==='line'
  refreshMap=reveal
  el.hidden=false;document.body.classList.add('fieldActive')
  el.innerHTML=`<div class="fieldTop"><button id="leave93">‹ Home</button>
  <select id="station93" aria-label="Exercise">${ids.map(k=>`<option value="${k}">${stations[k][0]}</option>`).join('')}</select>
  <select id="car93" aria-label="Vehicle">${vehicles.map(k=>`<option value="${k}">${k.toUpperCase()}</option>`).join('')}</select>
  <button id="next93">Next exercise →</button></div>
  <div class="fieldPrompt"><strong>${study?'The Invisible World':'Know Your Car'}</strong> · ${stations[id][1]}</div>
  <aside id="map93" hidden></aside>
  <div class="fieldBottom"><output id="msg93" aria-live="polite"></output>
  <small>↑ Gas · ↓ Brake · ← → Steer · Hold B to reverse · Q / E Look · Space Pause · R Try again</small><br>
  ${study?`<label>Lean <input type="range" id="lean93" min="-50" max="50" value="0"></label>
  <label>Side mirrors <input type="range" id="angle93" min="-12" max="22" value="0"></label>
  <button id="turn93">Shoulder check</button><button id="show93">Reveal overhead</button>`:
  measured?'<button id="show93">Measure</button>':
  '<label>Gap in cm <input id="guess93" type="number" min="0" max="9999" required></label><button id="show93">Check estimate</button>'}
  <button id="reset93">Try again</button>
  ${id==='bumper'||id==='flank'?'<button id="gap93">New gap</button>':''}</div>`
  const car=get('car93'),station=get('station93'),show=get('show93'),map=get('map93'),msg=get('msg93')
  car.value=vehicle;station.value=id
  car.onchange=station.onchange=()=>start(station.value,car.value)
  get('next93').onclick=()=>start(ids[(ids.indexOf(id)+1)%ids.length],vehicle)
  get('reset93').onclick=()=>start(id,vehicle)
  if(get('gap93'))get('gap93').onclick=()=>{seed=Math.random();start(id,vehicle)}
  get('leave93').onclick=close
  function reveal(){
   const info=study?visibleFrom(g):null
   map.hidden=false;map.innerHTML=plan(g,info)+'<small>White · You &nbsp; / &nbsp; Grid · 1 m</small>'
   if(info){
    const names=uk?['Right','Center','Left']:['Left','Center','Right']
    const seen=names.filter((_,i)=>info.mirrors[i].inside)
    map.innerHTML+='<p>Amber · Subject<br>Sight line · '+(info.direct?'Clear':info.why==='Vehicle'?'Blocked by van':info.why)+'<br>Mirror fans · '+(seen.join(', ')||'Outside')+'</p><small>Estimated from above. Side mirrors in teal, center in blue.</small>'
   }
  }
  if(study){
   const change=()=>{dirty=true;if(!map.hidden)reveal()}
   for(const slider of [get('lean93'),get('angle93')])slider.onpointerup=()=>slider.blur()
   get('lean93').oninput=e=>{g.life.lean=axis*e.target.value/100;change()}
   get('angle93').oninput=e=>{g.life.mirror=e.target.value*Math.PI/180;change()}
   get('turn93').onclick=e=>{g.life.look=g.life.look?0:2.02;e.target.textContent=g.life.look?'Face forward':'Shoulder check';change()}
   show.onclick=()=>{if(map.hidden)reveal();else map.hidden=true;show.textContent=map.hidden?'Reveal overhead':'Hide overhead'}
  }else show.onclick=()=>{
   const guess=get('guess93')
   if(Math.abs(g.v)>.03){msg.textContent='Brake to a stop before measuring.';return}
   if(guess&&!guess.reportValidity())return
   guess?.blur()
   msg.textContent=outcome(g,Number(guess?.value)/100)
   reveal()
  }
  get('leave93').focus({preventScroll:true})
 }
 function close(){keys.clear();g=null;el.hidden=true;document.body.classList.remove('fieldActive');exit()}
 function pause(){
  if(g.school.done)return
  paused=!paused;keys.clear();get('msg93').textContent=paused?'Paused · Space to continue':''
 }
 addEventListener('keydown',e=>{
  if(!g)return
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(e.key==='Escape'){close();return}
  if(e.target.matches('input,select')){if(e.key==='Enter'&&e.target.id==='guess93')get('show93').click();return}
  if(e.code==='KeyR'){if(!e.repeat)get('reset93').click();return}
  if(e.code==='KeyQ'||e.code==='KeyE'){
   if(e.repeat)return
   const a=axis*(e.code==='KeyQ'?-1:1)*2.02
   g.life.look=g.life.look===a?0:a
   if(get('turn93'))get('turn93').textContent=g.life.look?'Face forward':'Shoulder check'
   if(!get('map93').hidden)refreshMap()
   dirty=true;return
  }
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause();return}
  if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyB'].includes(e.code)){e.preventDefault();keys.add(e.code)}
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{keys.clear();if(g&&!paused)pause()})
 return {get active(){return !!g},open(id){seed=Math.random();start(id,'sedan')},frame(now){
  let dt=last?Math.min((now-last)/1000,.08):0;last=now
  if(!paused&&!g.school.done&&(keys.size||g.v||g.steer||g.reverse||g.braking)){
   const has=k=>keys.has(k)
   const input={turn:axis*(has('ArrowRight')-has('ArrowLeft')),gas:has('ArrowUp'),brake:has('ArrowDown'),reverse:has('KeyB')}
   while(dt>0){const step=Math.min(dt,1/90);move(g,input,step);dt-=step}
   if(g.school.done){
    keys.clear();get('msg93').textContent=g.school.event.reason+' · Press R to try again'
    refreshMap()
   }else if(g.v){
    if(!g.focusActor)get('map93').hidden=true
    get('msg93').textContent=''
   }
   if(g.focusActor&&!get('map93').hidden)refreshMap()
   dirty=true
  }
  const dims=innerWidth+'/'+innerHeight
  if(!dirty&&size===dims)return
  dirty=false;size=dims;g.life.aspect=innerWidth/innerHeight
  draw(g,'Noon',g.life.look,false,0,false);render(g,'Noon',g.life.look,false)
 }}
}
