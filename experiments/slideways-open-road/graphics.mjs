import {newDrive} from './anything.mjs'
import {put} from './town.mjs'
import {edges,point} from './network.mjs'
import {neighborhood} from './community.mjs'
import {detail,setDetail,adaptive} from './detail-level.mjs'

export function photograph(edge,weather,t){
 const g=newDrive(.19),e=edges[edge]
 put(g,e,(edge==='WA'?155:170)+t*2)
 g.s=t*2;g.v=2;g.elapsed=t;g.hour=weather==='Rain'?18.8:weather==='Night'?22:12
 g.life.camera=0;g.life.season=0;g.folks=[];g.actors=[]
 Object.assign(g.life.days,{auto:false,offset:weather==='Rain'?3.8:0})
 if(edge==='IJ'){
  const u=420+t*15,d=2.15-1.25*Math.sin(Math.PI*Math.min(1,t/3))**2
  put(g,e,u);Object.assign(g,point(e,u,d),{v:15,d,s:t*15})
  g.life.blink=t>4.1&&t<5.9?1:0
  g.cars=[{...point(e,u+4*(t-5),6.16),edge,u:u+4*(t-5),serial:2,v:19}]
  g.community=[]
  return g
 }
 g.cars=[{...point(e,g.u+7.7,1.64),u:g.u+7.7,edge,serial:0,braking:t>3,v:2},
  {...point(e,g.u+25,-2.15),h:point(e,g.u+25).h+Math.PI,u:g.u+25,edge,serial:8,v:0}]
 g.community=neighborhood(g)
 g.vergeFox={edge,u:(edge==='WA'?155:170)+13,side:5.05,turn:-1.19,gait:0}
 if(edge==='WA')g.community.push({...point(e,g.u+10,6),type:'person',phase:t*6})
 return g
}
export function graphics(render,refresh,draw,signals){
 const $=id=>document.getElementById(id),panel=$('studio'),choice=$('quality')
 const motion=$('sceneTime'),key='open-road.quality'
 let playing=false,previous=0,start=0,count=0,level=2,auto=adaptive(),saved=2,view
 try{const q=localStorage.getItem(key);if(['auto','0','1','2'].includes(q))choice.value=q}catch{}
 function apply(){
  setDetail(choice.value==='auto'?2:Number(choice.value));auto=adaptive()
  try{localStorage.setItem(key,choice.value)}catch{}
  refresh()
 }
 choice.onchange=apply
 setDetail(choice.value==='auto'?2:Number(choice.value))
 function reset(){
  start=previous=count=0;view=null;$('sceneRate').textContent='Sampling…'
 }
 function select(i){
  level=i;setDetail(i);reset()
  panel.querySelectorAll('[data-tier]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tier===i)))
 }
 for(const b of panel.querySelectorAll('[data-tier]'))b.onclick=()=>select(+b.dataset.tier)
 $('viewChoice').onchange=$('skyChoice').onchange=reset
 function site(){
  const demo=$('siteChoice').value==='IJ'
  $('viewChoice').disabled=demo
  if(demo)$('viewChoice').value='seat'
  reset()
 }
 $('siteChoice').onchange=site
 $('aidDemo').onclick=()=>{
  $('choice').close();$('siteChoice').value='IJ';site();motion.value=0
  $('compareGraphics').click();play(true)
 }
 function play(value){playing=value;$('playScene').textContent=value?'Pause':'Play'}
 motion.oninput=()=>{play(false);view=null}
 $('playScene').onclick=()=>play(!playing)
 $('compareGraphics').onclick=()=>{
  if(!playing&&$('siteChoice').value==='IJ')site()
  saved=detail;document.body.classList.add('comparing');panel.showModal()
  play(false);select(2);$('closeStudio').focus()
 }
 panel.onclose=()=>{
  if($('siteChoice').value==='IJ'){
   $('siteChoice').value='BC';site();motion.value=1.5
  }
  setDetail(saved);document.body.classList.remove('comparing');refresh();$('compareGraphics').focus()
 }
 $('closeStudio').onclick=()=>panel.close()
 $('useQuality').onclick=()=>{choice.value=String(level);saved=level;apply();panel.close()}
 return {get open(){return panel.open},measure(dt){if(choice.value==='auto')auto(dt)},
  frame(now){
   if(!previous)start=now+600
   if(playing&&previous){motion.value=(+motion.value+Math.min(.1,(now-previous)/1000))%8;view=null}
   previous=now
   const weather=$('skyChoice').value
   view??=photograph($('siteChoice').value,weather,+motion.value)
   const lens=$('viewChoice').value
   if(lens!=='seat')view.life.camera=1
   if(lens==='rider'){
    view.life.camera=2;view.life.look=1.42*Math.max(0,Math.cos((+motion.value-1.5)*1.4));view.life.blink=1
    view.elapsed=+motion.value+.18
    view.preview={side:4.13,distance:3.67,height:1.61,aim:0,pan:0,targetHeight:.69}
   }
   if(lens==='side')view.preview={side:3.25,distance:-4.15,height:1.04,aim:7.65,offset:-.51,pan:0}
   if(lens==='wild')view.preview={side:1.45,distance:-(view.vergeFox.u-view.u-3.7),height:.83,aim:view.vergeFox.u-view.u,offset:2.9,pan:0,targetHeight:.38}
   if(lens==='seat')draw(view,weather,0,true,view.assist,false)
   render(view,weather,0,true)
   $('aidLabel').hidden=view.edge!=='IJ'
   signals(view.edge==='IJ'?view:null,null,true)
   if(now>=start)count++
   if(now-start>=1200){
    $('sceneRate').textContent=Math.round(1000*count/(now-start))+' FPS';start=now;count=0
   }
  }}
}
