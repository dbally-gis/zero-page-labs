import {clamp,mph} from './drive.mjs'

export function feedback(fx){
 const subject=fx.species==='dog'?'Dog':fx.species==='cyclist'?'Cyclist':'Pedestrian'
 const pedal=fx.braking?'Brake applied':fx.auto?'Brake assist active':'No brake input'
 return [subject+' struck',mph(fx.speed)+' mph at contact   ·   '+pedal,
  fx.parkingTip|| (fx.species==='dog'?'Watch the verge. Leave room for a sudden change of direction.':
  fx.species==='cyclist'?'Leave room beside the rider and wait for space to pass.':
  'Scan both sidewalks. Slow earlier and wait for the crossing to clear.')]
}

// The same droplets stay attached to the glass when the clip is replayed.
export function glassStains(c,g,w,h,reduced,graphic){
 const fx=g.life?.impact
 if(!graphic||!fx||fx.parkingTip||fx.species==='child'||fx.speed<=1.5)return
 const t=g.elapsed-fx.at
 if(t<0||!(fx.serious&&t<4.2||fx.traffic&&fx.force>.43&&t<2.8))return
 const f=.28+.72*fx.force
 let seed=Math.floor(fx.at*901)+317
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const size=Math.min(h,w*.6)
 c.save()
 c.translate(w*(.5+(fx.side<0?-1:1)*.213),h*(fx.species==='dog'?.63:.51))
 c.scale(size*f,size*f)
 const opacity=clamp(((fx.traffic?2.8:4.2)-t)*1.6,0,1)
 for(let i=0;i<235;i++){
  const a=rand()*Math.PI*2,r=.015+rand()**2*.52
  const radius=.0007+rand()**5*.033/(1+11*r)
  const x=Math.cos(a)*r*1.12,y=Math.sin(a)*r-.33*r
  const age=reduced?.3:t-.22*r
  const flow=Math.max(0,age-.21)**1.22*radius*rand()*2.8
  const spread=clamp(age*18,0,1)
  const color=rand()<.4?'#730415':'#46000b'
  c.globalAlpha=opacity*(.62+.35*rand())
  if(age<0)continue
  c.fillStyle=color
  if(radius<.006){
   c.beginPath();c.ellipse(x*spread,y*spread,radius*(1+r*6),radius,a,0,Math.PI*2);c.fill()
  }else{
   c.beginPath()
   for(let j=0;j<21;j++){
    const u=j*2*Math.PI/21,d=radius*(1+.28*Math.cos(5*u+i)+.19*Math.sin(8*u-i))
    c.lineTo(x*spread+d*Math.cos(a+u)+Math.cos(a)*d*r*5*Math.cos(u),y*spread+d*Math.sin(a+u)+Math.sin(a)*d*r*5*Math.cos(u))
   }
   c.closePath();c.fill()
  }
  if(radius>.007){
   c.strokeStyle=color;c.lineWidth=radius*.55;c.lineCap='round'
   c.beginPath();c.moveTo(x*spread,y*spread);c.lineTo(x*spread,y*spread+flow);c.stroke()
   c.beginPath();c.arc(x*spread,y*spread+flow,radius*.35,0,Math.PI*2);c.fill()
  }
 }
 c.restore()
}

export function consequence(canvas,caption,viewport=window){
 const c=canvas.getContext('2d'),reduce=viewport.matchMedia('(prefers-reduced-motion: reduce)')
 let last
 return g=>{
  const fx=g?.life?.impact,t=fx?g.elapsed-fx.at:Infinity
  const show=fx?.serious&&t>=0&&t<4.2
  canvas.hidden=!show
  caption.hidden=!show||t<.82
  if(!show)return
  if(last!==fx){
   last=fx
   const [subject,metric,tip]=feedback(fx)
   caption.querySelector('strong').textContent=subject
   caption.querySelector('b').textContent=metric
   caption.querySelector('p').textContent=tip
  }
  const w=viewport.innerWidth,h=viewport.innerHeight
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.clearRect(0,0,w,h)
  const pulse=reduce.matches?0:Math.max(0,Math.cos(t*10))**6
  const shade=c.createRadialGradient(w*.5,h*.46,h*.035,w*.5,h*.46,w*.6)
  shade.addColorStop(0,'rgba(10,4,6,'+clamp((t-.16)*.8,0,.81)+')')
  shade.addColorStop(.7,'rgba(44,0,6,'+(.75+.14*pulse)+')')
  shade.addColorStop(1,'#080609')
  c.globalAlpha=clamp((4.2-t)*1.8,0,1)
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  c.globalAlpha=1
 }
}
