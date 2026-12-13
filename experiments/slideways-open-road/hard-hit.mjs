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

// Distances are thousandths of the glass height. Dots deposit at their landing
// sites, so a later wave never moves marks that are already stuck to the glass.
const stains=['#59070b','#370409','#770e11','#8e1614','#480409']
function spray(c,fx,age,opacity){
 const rand=noise(fx.at+531),adult=!fx.traffic
 const count=fx.force>.43?(adult?64:48):(adult?46:32)
 for(let i=0;i<count;i++){
  const second=i%5===0
  const a=second?Math.PI+rand()*2.6-1.3:(rand()+rand()-1)*1.94-.42
  const length=(65+rand()**1.45*(adult?655:535))*(second?.65:1)
  const dx=Math.cos(a),dy=Math.sin(a),width=8+rand()*65
  const color=stains[i%stains.length]
  const scatter=(.55+rand())*(fx.force>.43?1.26:1)
  for(let j=0;j<32;j++){
   const d=length*(.29+.84*rand()),across=(rand()+rand()-1)*width
   const x=dx*d-dy*across,y=dy*d+dx*across+.00017*d*d
   const radius=(.64+6.3*rand()**4)*scatter/(1+d*.0014)
   const stretch=1+rand()**3*(1+d*.006)
   const t=age-(second?.137:0)-d*.00017-rand()*.028
   if(t<=0)continue
   c.globalAlpha=opacity*unit(t*52)*(.45+.51*unit(radius))
   oval(c,x,y,radius*stretch,radius,a,color)
   if(radius>1.9)oval(c,x-.24*radius,y-.52*radius,radius*.42,.32,-.27,'#ffe8ce99')
  }
 }
}

// Soft edges where thin fluid wets the laminate, dark centers where it pools.
function pool(c,x,y,r,angle,rand){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r*(.3+rand()*.58))
 // A taper on the incoming edge, with smaller satellites trailing the deposit.
 const tail=1.3+rand()*3.6
 c.beginPath();c.moveTo(-tail,0)
 c.quadraticCurveTo(-1.4,-.1,-.38,-.72)
 c.lineTo(.36,.25);c.quadraticCurveTo(-.95,.12,-tail,0)
 c.fillStyle='#720a0eb0';c.fill()
 const film=c.createRadialGradient(-.13,-.21,.08,0,0,1.3)
 film.addColorStop(0,'#230207f5');film.addColorStop(.61,'#4b0308e8')
 film.addColorStop(.86,'#830e0fc7');film.addColorStop(1,'#a6281b44')
 c.beginPath()
 let radius=1
 for(let i=0;i<56;i++){
  radius=.68*radius+.32*(.35+1.25*rand())
  const a=tau*i/56
  c.lineTo(Math.cos(a)*radius,Math.sin(a)*radius)
 }
 c.closePath();c.fillStyle=film;c.fill()
 for(let i=0;i<17;i++){
  const a=rand()*tau,d=.72+rand()*.65,b=.023+rand()**3*.18
  oval(c,Math.cos(a)*d,Math.sin(a)*d,b,b*.73,a,'#640409b3')
 }
 if(r>13){
  line(c,'#ffd6b974',.048,-.42,-.67,-.08,-.76)
  oval(c,.04,-.77,.048,.037,0,'#fff3d687')
  line(c,'#c4442799',.058,.53,.55,.68,.33)
 }
 c.restore()
}

// Only the largest beads overcome surface tension. Trace a fixed path to
// the current tip instead of stretching yesterday's trail as the drop falls.
function rivulet(c,x,y,r,t,phase,rate){
 const distance=Math.min(720,Math.max(0,t)**1.48*rate)
 if(distance<.5)return
 const offset=d=>r*(.34*Math.sin(d*.061+phase)+.63*Math.sin(d*.017))
 c.lineCap='round'
 for(let d=0;d<distance;d+=6){
  const end=Math.min(d+6,distance)
  const width=r*(.48+.12*Math.cos(phase+d*.09))
  line(c,'#700809ac',width,x+offset(d),y+d,x+offset(end),y+end)
  if(d%30===0)oval(c,x+offset(d),y+d,width*.59,width*.82,0,'#4e0509bb')
 }
 const tip=x+offset(distance),bottom=y+distance
 oval(c,tip,bottom,r*.54,r*.96,0,'#380408f5')
 oval(c,tip-r*.18,bottom-r*.32,r*.12,r*.38,.25,'#ffd8b794')
}

function deposits(c,fx,age,opacity){
 const rand=noise(fx.at+911)
 // Keep the original wet core. A second, wider band restores the reach of the first design.
 const core=fx.traffic?59:79
 const outerSize=fx.traffic?41:fx.species==='cyclist'?49:72
 for(let i=0;i<core+(fx.traffic?60:87);i++){
  const outer=i>=core
  const rebound=i%4===3
  const a=(rebound?Math.PI:0)+(rand()+rand()-1)*2.2-.5
  const d=outer?(110+rand()*(rebound?345:550)):rand()**1.25*(rebound?390:620)
  const x=Math.cos(a)*d,y=Math.sin(a)*d-18
  const r=outer?(10+rand()**1.6*outerSize)/(1+d*.0011):(7+rand()**2.4*68)/(1+d*.0036)
  const t=age-(rebound?.147:.025)-d*.00028
  const phase=rand()*tau,rate=r*(1.2+rand()*3.4),hold=.09+rand()*.56
  if(t<=0)continue
  c.globalAlpha=opacity*unit(t*34)
  pool(c,x,y,r*unit(.2+t*18),a,noise(fx.at+24+i))
  if(r>10&&(!outer||i%3===0))rivulet(c,x,y,Math.min(11,r*.35),t-hold,phase,rate)
 }
}

export function glassStains(c,g,w,h,reduced,graphic){
 const fx=g.life?.impact
 if(!graphic||!fx||fx.parkingTip||fx.speed<=1.5)return
 const adult=fx.species==='pedestrian'||fx.species==='cyclist'
 if(!adult&&!(fx.traffic&&!fx.species&&fx.force>.43))return
 const t=g.elapsed-fx.at,end=adult?4.2:2.8
 if(t<0||t>=end)return
 const side=fx.side<0?1:-1,scale=Math.min(h,w*.61)*(.28+.72*fx.force)/1000
 const age=reduced?.64:t,opacity=unit((end-t)*1.8)
 c.save();c.translate(w*(.5-side*.213),h*.51);c.scale(scale*side,scale)
 spray(c,fx,age,opacity)
 if(fx.force>.43)deposits(c,fx,age,opacity)
 c.restore()
}

// Units are thousandths of the windshield height, with +x toward the center.
export function hardStrike(c,fx,t,w,h,reduced,graphic){
 if(!['pedestrian','cyclist'].includes(fx.species))return
 if(fx.force<=.43||fx.parkingTip||t<0||t>=(fx.traffic?2.8:4.2))return
 if(!graphic&&fx.species!=='cyclist')return
 const side=fx.side<0?1:-1,scale=Math.min(h,w*.61)*(.58+.42*fx.force)/1000
 const rand=noise(fx.at),age=reduced?.53:t
 c.save();c.translate(w*(.5-side*.213),h*.51);c.scale(scale*side,scale);c.lineCap='round'
 const opacity=unit(((fx.traffic?2.8:4.2)-t)*2)
 if(graphic&&fx.species==='pedestrian'&&age>.105){
  c.globalAlpha=opacity*unit((age-.105)*21)*.73
  palm(c,age,rand)
 }
 c.globalAlpha=opacity
 if(fx.species==='cyclist')helmet(c,reduced?.32:t,graphic)
 c.restore()
}

// A brief fabric expansion in the driver's view. Its seams buckle as it deflates.
export function airbag(c,fx,t,w,h,reduced,graphic){
 if(fx.species||!fx.traffic||fx.force<=.59||fx.parkingTip||t<0||t>=1.55)return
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
  // Absorbent fabric takes a diffuse, stippled stain without glass highlights.
  for(let i=0;i<52;i++){
   const a=tau*rand(),r=rand()**2*.25,x=Math.cos(a)*r-.028,y=Math.sin(a)*r-.08
   const width=(.005+rand()**3*.078)/(1+r*14)
   const ink=i%3?'#820519cd':'#450010dc'
   for(let j=0;j<25;j++){
    const b=tau*rand(),d=width*rand()**.68
    const size=width*(.04+.33*rand()**2)*(1-.62*d/width)
    oval(c,x+Math.cos(b)*d,y+Math.sin(b)*d*1.3,size,size*.76,b,ink)
   }
  }
 }
 c.restore()
}
