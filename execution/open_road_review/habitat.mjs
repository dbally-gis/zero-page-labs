import {world} from '../../experiments/slideways-open-road/world.mjs'
import {cockpit} from '../../experiments/slideways-open-road/cockpit.mjs'
import {cedarLight} from '../../experiments/slideways-open-road/cedar-light.mjs'
import {wildlife} from '../../experiments/slideways-open-road/habitat-plants.mjs'
import {elevation} from '../../experiments/slideways-open-road/living.mjs'
import {edges,point} from '../../experiments/slideways-open-road/network.mjs'
import {conditions,climate} from '../../experiments/slideways-open-road/climate.mjs'
import {surfaces} from '../../experiments/slideways-open-road/habitat-surface.mjs'
import {tile,district,resources} from '../../experiments/slideways-open-road/habitat-kit.mjs'
import {roads,length,blocks,setup,position,advance,contact,travel} from '../../experiments/slideways-open-road/habitat-route.mjs'

const $=id=>document.getElementById(id),one=s=>document.querySelector(s)
const buttons=[...document.querySelectorAll('.switch button')]
const labels=['Driver','Terrain','Full detail'],held=new Set()
let index=0,road=roads[0],sky=road.sky,t=2,tier=2,autumn=false,playing=false,manual=null,hit=null,look=0
let dirty=true,last=null,bench=null,report='',captures=[[],[],[]],tileCount=0
const g=setup(),{draw,display}=cockpit($('dash'))
function study(ctx){
 const light=cedarLight(ctx,true)
 ctx.renderer.debug.onShaderError=(gl,p,vs,fs)=>{
  throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].filter(Boolean).join(' / ')||'Shader link failed')
 }
 const fly=wildlife(ctx.scene),surface=surfaces(ctx),res=resources(ctx.land),cache=new Map()
 function layer(key,build,visible,used){
  used.add(key)
  let group=cache.get(key)
  if(!group){
   group=build();ctx.scene.add(group);cache.set(key,group)
  }
  group.visible=visible
 }
 return {...light,prepare(state,...args){
  const used=new Set()
  for(const {i,level} of blocks(state.u,edges[state.edge].len)){
   const id=state.edge+'/'+i
   layer(id+'/'+level+'/'+autumn,()=>tile(road,i,level,autumn,res),tier>0,used)
   layer(id+'/district',()=>district(road,i,level,res),tier===2,used)
  }
  for(const [key,group] of cache){
   if(used.has(key))continue
   ctx.scene.remove(group)
   for(const m of group.children){
    if(m.isInstancedMesh)m.dispose()
    if(m.userData.sheet)m.geometry.dispose()
   }
   cache.delete(key)
  }
  tileCount=used.size/2
  fly(state,road,args[0],(u,d)=>{
   const p=point(edges[state.edge],u,d)
   return {...p,y:elevation(p.x,p.z)}
  })
  surface(state)
  return light.prepare(state,...args)
 }}
}
const render=world($('world'),display,study,true)
const stops=roads.map((r,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<b>0'+(i+1)+'</b>'+r.title
 b.onclick=()=>select(i);one('nav').append(b);return b
})
function select(i){
 if(bench)return
 index=i;road=roads[i];sky=road.sky;cancelReport();reset(2)
}
function reset(at=0){
 if(bench)return
 playing=false;held.clear();manual=hit=null;look=0;t=at;refresh()
}
function cancelReport(){report='';captures=[[],[],[]];stats()}
function stats(){
 one('tbody').innerHTML=captures.map((list,i)=>{
  const sorted=list.slice().sort((a,b)=>a-b)
  return '<tr><td>'+labels[i]+'</td><td>'+(list.length?Math.round(1000*list.length/list.reduce((a,b)=>a+b,0)):'—')+'</td><td>'+(list.length?Math.round(sorted[Math.floor(.95*list.length)])+' ms':'—')+'</td></tr>'
 }).join('')
 $('perf').textContent=bench?'Testing '+labels[tier]+'…':report||'p95 is the frame time below which 95% of frames finished.'
}
function refresh(){
 last=null;dirty=true
 one('h1').textContent=edges[road.edge].road.name
 $('weather').textContent=sky.toUpperCase()+'　 /　'+(manual?'MANUAL':'GUIDED')
 $('season').textContent=autumn?'Autumn':'Summer'
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(tier===i)))
 stops.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
 $('play').textContent=playing?'Ⅱ Pause':hit||t>=length?'↻ Again':'▶ Play'
 $('drive').textContent=manual?'Guided drive':'Take the wheel'
 $('seek').disabled=!!manual||!!bench
 $('help').textContent=manual?'← → Steer　↑ Gas　↓ Brake　Space Play / pause':'Q / E　Look around　 ·　 H　Hide controls'
 for(const el of [...buttons,...stops,$('reset'),$('drive'),$('sky'),$('cue'),$('season'),$('play')])el.disabled=!!bench
 $('bench').textContent=bench?'Cancel test':'Run three passes'
 $('status').hidden=!(hit||t>=length)
 $('status').innerHTML='<strong>'+(hit?'Contact · '+hit.type:'Drive complete')+'</strong>'+road.tip+'　R to retry.'
 stats()
}
function toggle(){
 if(bench)return
 if(hit||t>=length){const drive=!!manual;reset();if(drive)manual={...travel(0),steer:0,d:2.15}}
 playing=!playing;refresh()
}
function change(i){if(!bench){tier=i;refresh()}}
buttons.forEach((b,i)=>b.onclick=()=>change(i))
$('seek').oninput=e=>reset(+e.target.value)
$('reset').onclick=()=>{const drive=!!manual;reset();if(drive){manual={...travel(0),steer:0,d:2.15};refresh()}}
$('play').onclick=toggle
$('cue').onclick=()=>reset(10.05)
$('drive').onclick=()=>{
 if(manual){reset();return}
 reset();manual={...travel(0),steer:0,d:2.15};playing=true;refresh()
}
$('season').onclick=()=>{autumn=!autumn;cancelReport();refresh()}
$('sky').onclick=()=>{sky=conditions[(conditions.indexOf(sky)+1)%conditions.length];cancelReport();refresh()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('compare').onclick=()=>{
 $('stats').hidden=!$('stats').hidden
 $('compare').setAttribute('aria-expanded',String(!$('stats').hidden))
}
function finish(success){
 const saved=bench;bench=null;playing=false
 if(!success)cancelReport()
 else report=road.title+' · '+sky+' · '+tileCount+' active sections'
 ;({t,tier,manual,hit}=saved);refresh()
}
$('bench').onclick=()=>{
 if(bench){finish(false);return}
 bench={t,tier,manual,hit};manual=hit=null;held.clear();look=0;t=5;tier=0;playing=true;cancelReport();refresh()
}
let hidden=false
function hide(){
 hidden=!hidden
 for(const el of [one('header'),one('footer'),$('help')])el.hidden=hidden
 if(hidden&&!$('stats').hidden)$('compare').click()
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(bench){if(e.key==='Escape')finish(false);return}
 if(e.key.startsWith('Arrow')&&manual)e.preventDefault()
 held.add(e.key)
 if(e.repeat)return
 const k=e.key.toLowerCase()
 if(k===' '){e.preventDefault();toggle()}
 else if(k==='h')hide()
 else if(k==='r')$('reset').click()
 else if('abc'.includes(k))change('abc'.indexOf(k))
 else if(/^[1-8]$/.test(k))select(Number(k)-1)
 else if(k==='q'||k==='e'){look=k==='q'?-.77:.77;dirty=true}
})
window.addEventListener('keyup',e=>{held.delete(e.key);if(['q','e'].includes(e.key.toLowerCase())){look=0;dirty=true}})
window.addEventListener('blur',()=>{held.clear();look=0;if(bench)finish(false);else{playing=false;refresh()}})
for(const name of ['resize','roadtexture','fullscreenchange'])window.addEventListener(name,()=>dirty=true)
function frame(now){
 const ms=last==null?0:now-last;last=now
 if(playing){
  if(bench&&t>5.5&&ms>0&&!dirty)captures[tier].push(ms)
  let dt=Math.min(.125,ms/1000)
  if(manual){
   while(dt>0){
    const delta=Math.min(1/90,dt);dt-=delta
    manual=advance(manual,held,delta);t+=delta
    hit=contact(position(g,road,t,manual))
    if(hit){playing=false;refresh();break}
   }
  }else t+=dt
  if(bench&&t>=11){
   if(tier===2)finish(true)
   else {tier++;t=5;refresh()}
  }
  if(t>=length){t=length;playing=false;refresh()}
  dirty=true
 }
 if(dirty){
  position(g,road,t,manual)
  g.life.season=autumn?1:0;g.treatment=tier
  const rain=climate(sky,t,g.life).rain
  draw(g,sky,look,rain,0,false);render(g,sky,look,rain)
  $('seek').value=t;one('time').textContent=t.toFixed(1)+' / 20 s'
  $('score').textContent=Math.round(g.v*2.237)+' MPH'
  $('ready').hidden=true;dirty=false
 }
 requestAnimationFrame(frame)
}
refresh();requestAnimationFrame(frame)
