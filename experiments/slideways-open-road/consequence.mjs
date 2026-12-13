import {cartoon,cast,gagTime} from './cartoon.mjs'
import {airbag} from './hard-hit.mjs'
import {humanStrike} from './impact.mjs'
import {clamp,mph} from './drive.mjs'

export function feedback(fx){
 const subject=fx.species==='dog'?'Dog':fx.species==='cyclist'?'Cyclist':'Pedestrian'
 const pedal=fx.braking?'Brake applied':fx.auto?'Brake assist active':'No brake input'
 return [subject+' struck',mph(fx.speed)+' mph at contact   ·   '+pedal,
  fx.parkingTip|| (fx.species==='dog'?'Watch the verge. Leave room for a sudden change of direction.':
  fx.species==='cyclist'?'Leave room beside the rider and wait for space to pass.':
  'Scan both sidewalks. Slow earlier and wait for the crossing to clear.')]
}

export {glassStains} from './hard-hit.mjs'

export function consequence(canvas,caption,viewport=window){
 const c=canvas.getContext('2d'),reduce=viewport.matchMedia('(prefers-reduced-motion: reduce)')
 let last
 return (g,graphic=false)=>{
  const fx=g?.life?.impact,t=fx?g.elapsed-fx.at:Infinity
  const show=fx?.serious&&t>=0&&t<4.2
  const gag=fx&&Object.hasOwn(cast,fx.species)&&t>=0&&t<gagTime
  const bag=fx?.traffic&&!fx.species&&fx.force>.59&&t>=0&&t<1.55&&!fx.parkingTip&&!g.life.camera&&!g.walk
  canvas.hidden=!show&&!gag&&!bag
  caption.hidden=!show||t<.82
  if(canvas.hidden)return
  const w=viewport.innerWidth,h=viewport.innerHeight
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.clearRect(0,0,w,h)
  if(bag){airbag(c,fx,t,w,h,reduce.matches,graphic);return}
  if(gag){cartoon(c,fx,t,w,h,reduce.matches);return}
  if(last!==fx){
   last=fx
   const [subject,metric,tip]=feedback(fx)
   caption.querySelector('strong').textContent=subject
   caption.querySelector('b').textContent=metric
   caption.querySelector('p').textContent=tip
  }
  const family=caption.querySelector('em')
  if(family){
   const visible=humanStrike(fx)&&t>=1.76
   family.hidden=!visible
   const line=fx.species==='cyclist'?'Someone is waiting for that rider to come home.':'Someone is expecting them home tonight.'
   if(visible&&family.textContent!==line)family.textContent=line
  }
  const pulse=reduce.matches?0:Math.max(0,Math.cos(t*10))**6
  const shade=c.createRadialGradient(w*.5,h*.46,h*.035,w*.5,h*.46,w*.6)
  shade.addColorStop(0,'rgba(10,4,6,'+clamp((t-.34)*.8,0,.81)+')')
  shade.addColorStop(.7,'rgba(44,0,6,'+((humanStrike(fx)?.4+.35*clamp(t,0,1):.75)+.14*pulse)+')')
  shade.addColorStop(1,'#080609')
  c.globalAlpha=clamp((4.2-t)*1.8,0,1)
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  c.globalAlpha=1
 }
}
