import {clamp} from './drive.mjs'

const tau=2*Math.PI
const unit=x=>clamp(x,0,1)
function noise(at){
 let seed=Math.floor(at*997)+7129
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function oval(c,x,y,w,h,a,color){
 c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill()
}
function line(c,color,width,x,y,dx,dy){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width
 c.moveTo(x,y);c.lineTo(dx,dy);c.stroke()
}

// All marks use the recorded contact clock. Scrubbing does not advance a particle simulation.
function palm(c,t,rand){
 const fall=unit((t-.2)/.8),sag=fall*fall*112
 c.save();c.translate(165,-133);c.rotate(-.24)
 const fingers=[[-45,-110,12],[-13,-145,12],[22,-157,13],[53,-125,11],[99,-36,16]]
 for(const [x,y,r] of fingers){
  const start=x*.52
  for(let j=0;j<12;j++){
   const dx=x+(rand()-.5)*r*1.7
   line(c,'#80031342',1+rand()*3,dx,y,dx-28*fall,y+sag*rand())
  }
  const dx=x-28*fall,dy=y+sag
  line(c,'#62010edb',r*1.74,start-28*fall,sag-12,dx,dy)
  oval(c,dx,dy,r,r*1.27,.18,'#9c0013')
  line(c,'#ff816662',2,dx-r*.64,dy-3,dx-r*.48,dy-9)
 }
 for(let i=0;i<52;i++){
  const x=rand()*99-44,y=rand()*46-22
  line(c,'#6a021142',rand()*6+1,x,y,x-28*fall,y+sag)
 }
 oval(c,6-28*fall,sag,53,59,-.14,'#63000dee')
 oval(c,39-28*fall,sag+12,24,43,.44,'#890212ec')
 for(let i=0;i<21;i++){
  const x=rand()*90-40
  line(c,'#30030a82',1+rand()*3,x-28*fall,sag-12,x-33*fall,sag+rand()*70)
 }
 c.restore()
}
function helmet(c,t,graphic){
 const u=unit((t-.12)/.83)
 if(t<.085||u===1)return
 c.save();c.translate(87+180*u,-46-220*u+735*u*u);c.rotate(-.52+u*4.6)
 c.lineWidth=8;c.strokeStyle='#211e26'
 c.beginPath();c.moveTo(-75,24);c.quadraticCurveTo(0,199,65,20);c.stroke()
 oval(c,0,2,108,66,0,'#1b1a1f')
 c.beginPath();c.moveTo(-106,7);c.bezierCurveTo(-110,-82,70,-101,124,-21)
 c.lineTo(51,14);c.lineTo(19,-4);c.lineTo(5,14);c.lineTo(-15,-11)
 c.lineTo(-2,24);c.lineTo(-97,35);c.closePath();c.fillStyle='#ffb320';c.fill()
 for(let j=-2;j<=2;j++)oval(c,36*j,-30+j*j*5,10,23,.34+j*.15,'#242532')
 line(c,'#fff0bb',5,-90,10,-34,1)
 line(c,'#2b2220',4,-14,-10,2,-42)
 line(c,'#2b2220',3,2,-42,-17,-59)
 if(graphic){
  oval(c,-56,15,44,17,-.43,'#6d0109da')
  for(let j=0;j<12;j++)line(c,'#98021fc4',2+j%4,-85+j*6,13,-90+j*6,28+19*Math.sin(j*2))
 }
 for(let j=0;j<8;j++){
  c.save();c.translate(48+u*(110+j*23),-4+(j-4)*u*69);c.rotate(j+u*13)
  c.fillStyle=j%2?'#ffb520':'#272832';c.beginPath();c.moveTo(0,0);c.lineTo(23,8);c.lineTo(8,24);c.fill();c.restore()
 }
 c.restore()
}

// The rebound throws a second fan across the side of the glass.
// Keep the seed separate from the first strike for frame-accurate replays.
function rebound(c,fx,age,opacity){
 const dt=age-(fx.traffic?.184:.124)
 if(dt<=0)return
 const rand=noise(fx.at+531),spread=unit(dt*8),fall=Math.max(0,dt-.15)
 c.lineCap='round'
 for(let i=0;i<66;i++){
  const angle=rand()*2.7-1.35,r=(65+rand()*390)*(fx.traffic?.7:1)
  const x=-Math.cos(angle)*r*spread,y=Math.sin(angle)*r*spread-80
  const width=1+rand()**3*20,drain=fall**1.52*(8+rand()*110)
  const red=i%3?'#6a0012':'#a80d17'
  c.globalAlpha=opacity*spread*.83
  c.beginPath();c.moveTo(x*.44,y*.53);c.quadraticCurveTo(x*.71,y*.93-28,x,y)
  c.strokeStyle=red;c.lineWidth=width*.4;c.stroke()
  c.beginPath();c.moveTo(x,y)
  c.bezierCurveTo(x+9,y+.34*drain,x-12,y+.59*drain,x,y+drain)
  c.lineWidth=width*.6;c.stroke()
  oval(c,x,y+drain,width*.69,width*1.26,angle*.15,red)
  oval(c,x-width*.19,y+drain-width*.69,width*.34,width*.107,-.38,'#ffada19b')
 }
}
// Units are thousandths of the windshield height, with +x toward the center.
export function hardStrike(c,fx,t,w,h,reduced,graphic){
 if(!fx.traffic&&!['pedestrian','cyclist'].includes(fx.species))return
 if(fx.force<=.43||fx.parkingTip||t<0||t>=(fx.traffic?2.8:4.2))return
 if(!graphic&&fx.species!=='cyclist')return
 const side=fx.side<0?1:-1,scale=Math.min(h,w*.61)*(.58+.42*fx.force)/1000
 const rand=noise(fx.at),age=reduced?.53:t
 c.save();c.translate(w*(.5-side*.213),h*.51);c.scale(scale*side,scale);c.lineCap='round'
 const opacity=unit(((fx.traffic?2.8:4.2)-t)*2)
 if(graphic){
  // A secondary sheet breaks into stringy clots, then drains under gravity.
  for(let j=0;j<84;j++){
   const a=tau*rand(),r=35+rand()**2*432,rad=3+rand()**4*26
   const lag=.065+rand()*.135,run=rand(),phase=rand()*6
   const u=unit((age-lag)*9)
   if(!u)continue
   const x=(Math.cos(a)*r*1.2+55)*u,y=(Math.sin(a)*r-85)*u
   const drip=rad*run*Math.max(0,age-lag-.17)**1.4*2.8
   c.globalAlpha=opacity*u*.88
   const color=['#420010','#73000e','#a30713','#570111'][j%4]
   line(c,color,rad*.39,x*.51,y*.51,x,y)
   c.beginPath();c.moveTo(x,y)
   c.bezierCurveTo(x-9,y+drip*.35,x+4,y+drip*.65,x-4,y+drip)
   c.strokeStyle=color;c.lineWidth=rad*.44;c.stroke()
   c.beginPath()
   for(let k=0;k<24;k++){
    const b=k*tau/24,d=rad*(1+.32*Math.sin(5*b+phase)+.21*Math.cos(9*b-phase))
    c.lineTo(x-4+d*Math.cos(b),y+drip+d*1.27*Math.sin(b))
   }
   c.closePath();c.fillStyle=color;c.fill()
   if(rad>10){
    oval(c,x-8,y+drip+rad*.47,rad*.57,rad*.66,phase,'#310009be')
    oval(c,x-4,y+drip-rad*.36,rad*.68,rad*.28,phase,'#d23a35b0')
    oval(c,x-4-rad*.32,y+drip-rad*.52,rad*.27,rad*.082,-.44,'#ffd8b8d0')
   }
  }
  rebound(c,fx,age,opacity)
  if(fx.species==='pedestrian'&&age>.105){
   c.globalAlpha=opacity*unit((age-.105)*21);palm(c,age,rand)
  }
 }
 c.globalAlpha=opacity
 if(fx.species==='cyclist')helmet(c,reduced?.32:t,graphic)
 c.restore()
}

// A brief fabric expansion in the driver's view. Its seams buckle as it deflates.
export function airbag(c,fx,t,w,h,reduced,graphic){
 if(!fx.traffic||fx.force<=.59||fx.parkingTip||t<0||t>=1.55)return
 const age=reduced?.83:t,inflate=unit((age-.018)*16)
 if(!inflate)return
 const fall=unit((age-.18)/1.22),rand=noise(fx.at)
 const size=Math.min(h,w*.67)*inflate*(.72+.28*fx.force)
 c.save()
 c.globalAlpha=unit((1.55-t)*4)
 c.translate(w*.5,h*(.69+.57*fall**1.45));c.scale(size,size*(1-.37*fall))
 c.rotate(fx.side*.09+fall*.15)
 const cloth=c.createRadialGradient(-.13,-.19,.01,0,0,.405)
 cloth.addColorStop(0,'#fff8e6');cloth.addColorStop(.72,'#e2dacc');cloth.addColorStop(1,'#79716f')
 c.beginPath()
 for(let i=0;i<144;i++){
  const a=tau*i/144,r=.37+(.01+.021*fall)*Math.sin(9*a)+.009*Math.cos(15*a)
  c.lineTo(r*Math.cos(a)*1.14,r*Math.sin(a))
 }
 c.closePath();c.fillStyle=cloth;c.fill()
 for(let i=0;i<72;i++){
  const a=i*2.4,r=.17+rand()*.15
  line(c,'#674c442c',.001+rand()*.005,.409*Math.cos(a),.352*Math.sin(a),r*Math.cos(a+.047),r*Math.sin(a+.047))
 }
 c.strokeStyle='#65505083';c.lineWidth=.002;c.setLineDash([.007,.005])
 c.beginPath();c.ellipse(0,0,.35,.306,0,0,tau);c.stroke();c.setLineDash([])
 if(graphic&&age>.09){
  c.globalAlpha*=unit((age-.09)*19)
  for(let i=0;i<170;i++){
   const a=tau*rand(),r=rand()**2*.27,x=Math.cos(a)*r-.028,y=Math.sin(a)*r-.08
   const b=(.002+rand()**5*.048)/(1+r*17)
   oval(c,x,y,b,b*(1+rand()*2),a+1.5,i%3?'#820519cd':'#450010dc')
   if(i%7===0)line(c,'#850414a8',b*.41,x,y,x+.013,y+b*4)
  }
 }
 c.restore()
}
