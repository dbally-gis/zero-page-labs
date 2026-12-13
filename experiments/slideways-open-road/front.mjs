import {newDrive} from './anything.mjs'
import {scrapyard} from './mayhem.mjs'
import {put} from './town.mjs'
import {edges,point} from './network.mjs'
import {neighborhood} from './community.mjs'
import {stage} from './situations.mjs'
import {climate} from './climate.mjs'

// A separate cast for the title sequence. Never step the player's trip or coach.
export const locations={
 drive:['WP',44,'Sunrise','sedan',2,5],
 predict:['WA',165,'Noon','suv',0,0],
 school:['PM',75,'Noon','wagon',0,3],
 challenges:['IJ',520,'After rain','coupe',1,18],
 exam:['ML',48,'Golden hour','sedan',3,5],
 free:['BC',170,'Golden hour','truck',1,7],
 mayhem:[null,0,'Scrap metal · 90 seconds','coupe',1,0]
}
export function shot(id){
 const [edge,start,sky,vehicle,paint,speed]=locations[id]
 if(!edge){
  const g=scrapyard();g.preview=true;g.z=31
  return t=>{g.elapsed=t;return [g,sky,0]}
 }
 const g=newDrive(.19)
 g.cars=[];g.folks=[];g.vehicle=vehicle;g.life.camera=2;g.life.paint=paint
 g.life.season=id==='free'?1:0
 Object.assign(g.life.days,{auto:false,offset:0})
 return time=>{
  const t=time%24
  put(g,edges[edge],start+t*speed)
  g.s=t*speed;g.elapsed=t;g.v=speed;g.hour=climate(sky,t,g.life).hour
  g.community=neighborhood(g)
  g.preview={side:1.65+1.05*Math.sin(t*.32),height:1.96+.56*Math.cos(t*.31),distance:id==='predict'?6.6:8}
  if(id==='predict'){
   g.actors=stage({id:'delivery',edge,site:start+15,delay:0,r:.3,v:10},1.11)
   g.preview.side=-1.1+Math.sin(t*.4)*.82
  }else{
   g.actors=[{...point(edges[edge],g.u+24+5*Math.sin(t*.36),g.d),type:'car',v:speed,width:.98,length:2.2}]
   if(id==='challenges')g.actors.push({...point(edges[edge],g.u+8+16*Math.sin(t*.31),g.d+4),type:'car',truck:true,tall:true,v:16})
   else{
    const p=point(edges[edge],g.u+86-(t*12)%100,-2.15)
    g.actors.push({...p,type:'car',h:p.h+Math.PI,v:12})
   }
  }
  return [g,sky,0]
 }
}
export function front(render){
 const $=id=>document.getElementById(id),motion=matchMedia('(prefers-reduced-motion: reduce)')
 let paused=motion.matches,last=0,time=0,dirty=true,id,view
 function select(mode){
  if(id===mode)return
  id=mode;time=0;dirty=true;view=shot(id)
  const [edge,,sky]=locations[id]
  $('roadType').textContent=edge?'CEDAR COUNTY　 /　 0'+(Object.keys(locations).indexOf(id)+1):'ARCADE　 /　 07'
  $('roadName').textContent=edge?edges[edge].road.name:'Breakers Yard'
  $('roadTime').textContent=sky
 }
 select('drive')
 const entries=[...document.querySelectorAll('[data-scene]')]
 for(const [i,item] of entries.entries()){
  item.addEventListener('keydown',e=>{
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
   e.preventDefault();e.stopPropagation()
   entries[(i+(e.key==='ArrowDown'?1:-1)+entries.length)%entries.length].focus()
  })
  for(const event of ['pointerenter','focus'])item.addEventListener(event,()=>select(item.dataset.scene))
 }
 function toggle(still){
  paused=still;$('still').setAttribute('aria-pressed',String(paused))
  $('still').textContent=paused?'▶　Play scenery':'Ⅱ　Pause scenery'
 }
 toggle(paused)
 $('still').onclick=()=>toggle(!paused)
 motion.addEventListener('change',()=>toggle(motion.matches))
 for(const name of ['roadtexture','resize','pageshow'])window.addEventListener(name,()=>dirty=true)
 return {refresh(){dirty=true},draw(now){
  if(document.hidden||(!dirty&&(paused||now-last<48)))return
  if(!paused&&!dirty)time+=Math.min(.12,(now-last)/1000)
  last=now;dirty=false;render(...view(time))
 }}
}
