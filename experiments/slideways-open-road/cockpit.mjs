import {mirrorLayout} from './driver-seat.mjs'
import {cabins} from './ride.mjs'
import {uk,lettering} from './driving-side.mjs'
import {X,spur,towns} from './roadcraft.mjs'
import {windscreenImpact,crushShape} from './impact.mjs'
import {hardStrike} from './hard-hit.mjs'
import {glassStains} from './consequence.mjs'
import {windshield,sweep} from './windshield.mjs'
import {climate} from './climate.mjs'
import {mph,clamp} from './drive.mjs'
import {worksDay,roads,edges,point,plan,trace} from './network.mjs'
const tau=Math.PI*2
export function cockpit(canvas){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const glass=canvas.getContext('2d'),rainOnGlass=windshield(glass)
 const display=document.createElement('canvas')
 display.width=2010;display.height=330
 const instruments=display.getContext('2d')
 let c=glass
 let w,h,k
 function resize(){
  c=glass
  const ratio=Math.min(devicePixelRatio,1.12)
  w=innerWidth;h=innerHeight;k=Math.min(w/1340,h/735)
  canvas.width=w*ratio;canvas.height=h*ratio;c.setTransform(ratio,0,0,ratio,0,0)
 }
 resize();window.addEventListener('resize',resize)
 const amber='#ffc14b',ivory='#f8f3de',dim='#9fbbba'
 function path(points,color,width=0){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function box(x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function circle(x,y,r,col,stroke=0){
  c.beginPath();c.arc(x,y,r,0,tau)
  if(stroke){c.strokeStyle=col;c.lineWidth=stroke;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function text(s,x,y,size,col=ivory,align='center'){
  c.font='bold '+size+'px Arial';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;lettering(c,s,x,y)
 }
 function gradient(y,end,...colors){
  const g=c.createLinearGradient(0,y,0,end)
  colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g
 }
 function dial(x,y,fraction,label,step){
  c.save();c.translate(x,y)
  circle(0,0,76,'#050a0c');circle(0,0,72,gradient(-72,72,'#a3acaa','#343c3d','#788480'),3)
  circle(0,0,68,gradient(-68,70,'#203236','#0a1418'))
  for(let i=0;i<=40;i++){
   const a=uk?Math.PI-2.32-i*.119:2.32+i*.119
   c.save();c.rotate(a);path([[i%5?59:54,0],[64,0]],i>34&&step===1?'#fc643a':ivory,i%5?1:3);c.restore()
   if(!(i%5))text(i/5*step,44*Math.cos(a),44*Math.sin(a),11)
  }
  text(label,0,36,10,dim)
  c.rotate(uk?Math.PI-2.32-fraction*4.76:2.32+fraction*4.76);path([[-11,-3],[62,0],[-11,3]],'#ff7337')
  circle(0,0,8,'#6b7779');circle(0,0,5,'#162123');c.restore()
 }
 function gps(g){
  box(-132,-84,264,188,19,'#0e1214');box(-126,-78,252,176,15,'#516060')
  box(-123,-75,246,170,13,'#132c2c')
  if(g.road){
   const r=g.road,x=g.x-X
   if(r.high){
    const u=-g.z,exit=g.connector||r.exit
    for(const d of [-2,2,6,10,14])path([[-64+d*5,-39],[-64+d*5,57]],dim,d===-2||d===14?2:1)
    for(let j=-60;j<60;j+=4){
     const ramp=spur(u-j)
     if(ramp!=null)box(-70+5*ramp,j,13,5,1,'#55757a')
    }
    text(towns[r.exit-1],63,-12,15,ivory)
    text('EXIT '+exit,63,12,14,amber)
    text(Math.max(0,Math.round(exit*800-u))+' m',63,35,13,dim)
    circle(-64+x*5,0,5,'#7ff6db')
    text('I-17  /  NORTH',0,-57,12,ivory)
   }else{
    box(-25,-64,50,125,0,'#48585d');box(-111,-25,222,50,0,'#48585d')
    const goal=r.back?[-18,54]:r.right?[88,18]:[-88,-6]
    if(!r.back)path([[r.lane*3,53],[r.lane*3,goal[1]],[goal[0],goal[1]]],amber,3)
    if(r.back)path([[18,54],[18,-6],[-18,-6],goal],amber,3)
    circle(...goal,6,amber);circle(x*3,clamp(g.z*3,-62,58),6,'#82f5df')
   }
   text(r.high?'FREEWAY':r.back?'U-TURN':r.right?'RIGHT  →':'←  LEFT',0,78,14,ivory)
   return
  }
  if(g.yard?.station){text('PRACTICE YARD',0,0,14,amber);return}
  if(g.yard){
   const {boxes,goal}=g.yard
   const x=(g.x+goal.x)/2,z=(g.z+goal.z)/2
   const scale=Math.min(9,195/(10+Math.abs(g.x-goal.x)),105/(8+Math.abs(g.z-goal.z)))
   function shape(b,color,outline=false){
    c.save();c.translate((b.x-x)*scale,(b.z-z)*scale);c.rotate(b.h)
    c.strokeStyle=c.fillStyle=color;c.lineWidth=2
    c[outline?'strokeRect':'fillRect'](-b.w*scale/2,-b.l*scale/2,b.w*scale,b.l*scale)
    c.restore()
   }
   c.save();c.beginPath();c.rect(-118,-70,236,135);c.clip()
   shape(goal,amber,true)
   for(const b of boxes)shape(b,'#87a4aa')
   if(g.yard.bays)for(const bay of g.yard.bays)shape(bay,amber,true)
   if(!g.yard.bays&&g.yard.id!=='market')for(const b of g.actors)shape(b,'#b0c3c6')
   shape({x:g.x,z:g.z,h:g.h,w:1.92,l:g.bodyLength},'#42dcb8')
   c.translate((g.x-x)*scale,(g.z-z)*scale);c.rotate(g.h)
   path([[-4,0],[0,-7],[4,0]],'#122c31',2)
   c.restore()
   if(g.yard.bays){text(g.lotPhase==='enter'?'PARK IN GOLD':'EXIT  →',0,78,15,amber);return}
   if(g.yard.id==='market'){text('STOP IN GOLD',0,78,15,amber);return}
   text(g.margin<2?Math.max(0,Math.round(g.margin*100))+' CM CLEAR':'PARKING VIEW',0,78,15,g.margin<.35?'#ff8262':amber)
   return
  }
  const pos=a=>[(a.x-550)*.056,(a.z+540)*.05-9]
  const pin=g.school?.route?.[g.school.visits]
  const gps=pin&&g.school.final?{edge:g.edge,u:g.u,x:g.x,z:g.z,pin}:g
  const {dest,distance:dist}=plan(gps)
  for(const r of roads){
   const e=edges[r.a+r.b],track=[]
   for(let u=0;u<r.len;u+=20)track.push(pos(point(e,u)))
   track.push(pos(point(e,r.len)))
   path(track,e.id==='ML'&&worksDay(g)===2?'#fa6c44':r.dirt?'#a68755':'#58736e',3)
  }
  if(dest){
   path(trace(gps).map(pos),amber,3)
   circle(...pos(dest),5,amber);circle(...pos(dest),2,'#352914')
  }
  const [x,y]=pos(g)
  c.save();c.translate(x,y);c.rotate(g.h)
  path([[0,-9],[6,7],[0,4],[-6,7]],'#f3fffa');c.restore()
  text('CEDAR COUNTY',0,-38,9,dim)
  box(-117,48,234,41,9,'#233f3f')
  text(g.school?.final&&dest?(g.school.mode==='saturday'&&pin==='fuel'?'RX LOCKER':dest.label):g.sessionLabel|| (g.life?.practice?'PRACTICE':dest?.label||'FREE DRIVE'),-103,69,13,ivory,'left')
  if(!dest){text(g.roam?'J  WATCH CLIP':g.sessionLabel?'':g.life?.practice?'R  TRY AGAIN':'J  MAP',103,69,12,amber,'right');return}
  text(dist< -8?'REVERSE':Math.abs(dist)<8?'STOP':dist>161? (dist/1609).toFixed(1)+' mi':Math.round(dist*3.281)+' ft',103,69,17,amber,'right')
 }
 function draw(g,mode,look,wipers,assist,graphic){
  c=glass;c.clearRect(0,0,w,h)
  const sky=climate(mode,g.elapsed,g.life),night=sky.night
  rainOnGlass(g,sky,w,h,k,look,wipers)
  if(g.life.condensation>.01){
   const fog=c.createRadialGradient(w*.5,h*.45,h*.12,w*.5,h*.45,h*.68)
   fog.addColorStop(0,'#edf8ff00');fog.addColorStop(1,'#edf8ff')
   c.save();c.globalAlpha=g.life.condensation;c.fillStyle=fog;c.fillRect(0,0,w,h);c.restore()
  }
  if(g.life?.glare>0){
   const x=w*(.5+.53*(g.life.source-look)),y=h*.46
   const flare=c.createRadialGradient(x,y,0,x,y,w*.46)
   flare.addColorStop(0,'#ffffff');flare.addColorStop(.12,'#e2f4ffb0');flare.addColorStop(1,'#c6deff00')
   c.save();c.globalAlpha=g.life.glare;c.fillStyle=flare;c.fillRect(0,0,w,h);c.restore()
  }
  c.save();c.translate(-look*w*.61,0)
  const edge=h-k*184
  path([[-w,edge-7*k],[w*.18,edge-22*k],[w*.83,edge-22*k],[2*w,edge-7*k],[2*w,edge+50*k],[-w,edge+50*k]],gradient(edge-26*k,edge+12*k,night?'#101820':'#779599','#1a343d','#101c21'))
  const fold=crushShape(g)
  if(fold){
   // Bent bonnet on the side that took the impact, behind the broken glass.
   const {side,depth,age}=fold
   c.save();c.translate(w*.5,edge-18*k);c.scale(side*k,k*depth)
   const peak=-116-(reduced.matches?0:15*Math.exp(-3*age)*Math.sin(33*age))
   path([[-200,15],[75,-24],[218,-39],[318,peak],[370,peak+33],[460,-39],[620,-24],[620,30],[-200,30]],gradient(0,peak,night?'#080e14':'#19212c',night?'#455365':'#96aaba'))
   path([[75,-24],[318,peak],[239,-16]],night?'#162432':'#3a495d')
   path([[318,peak],[371,peak+33],[460,-39],[350,-44]],night?'#0b121a':'#202c38')
   path([[110,-29],[318,peak],[370,peak+33]],'#d2dae6',1.7)
   c.restore()
  }
  windscreenImpact(c,g,w,h,reduced.matches)
  if(graphic&&g.life?.impact){
   c.save()
   c.beginPath();c.rect(-w,0,w*3,edge-8*k);c.clip()
   glassStains(c,g,w,h,reduced.matches,graphic)
   c.restore()
  }
  const hit=g.life?.impact
  if(hit)hardStrike(c,hit,g.elapsed-hit.at,w,h,reduced.matches,graphic)
  for(const i of [0,1]){
   c.save();c.translate(w*(.42+i*.4),edge-8*k)
   c.rotate(wipers?sweep(g.elapsed):.02)
   path([[0,0],[-w*.32,0]],'#151c21',5*k)
   path([[-w*.085,-4],[-w*.34,-4]],'#252c30',8*k);c.restore()
  }
  for(const side of [-1,1]){
   c.save();c.translate(side<0?0:w,0);c.scale(-side,1)
   path([[-20,0],[.035*w,0],[.095*w,edge-8*k],[0,edge-8*k]],'#10171b')
   path([[0,0],[.02*w,0],[.084*w,edge-10*k],[.058*w,edge-10*k]],'#424849')
   c.restore()
  }
  c.restore()
  c=instruments;c.setTransform(1.5,0,0,1.5,1005,330);c.clearRect(-670,-220,1340,220)
  const [series,accent]=cabins[g.vehicle]||cabins.sedan
  if(g.vehicle==='van'||g.vehicle==='coupe'){
   for(const side of [-1,1]){
    const x=side*117,rpm=side<0,scale=rpm?g.rpm/8000:mph(Math.abs(g.v))/100
    box(x-72,-166,144,130,13,'#0b171c')
    text(rpm?'ENGINE RPM':'MPH',x,-145,11,accent)
    text(rpm?Math.round(g.rpm/50)*50:mph(Math.abs(g.v)),x,-107,29)
    for(let j=0;j<16;j++){
     const h=g.vehicle==='coupe'?9+j*1.4:20
     box(x-63+j*8,-54-h,6,h,1,j/16<scale?(rpm&&j>12?amber:accent):'#263638')
    }
   }
  }else{
  dial(-117,-101,Math.min(.98,g.rpm/8000),'RPM × 1K',1)
  dial(117,-101,mph(Math.abs(g.v))/80,'MPH',10)
   for(const x of [-117,117]){
    circle(x,-101,68,accent,1.5)
    circle(x,-101,66,gradient(-168,-70,'#deffff21','#b2eeff00'))
   }
  }
  text(series,0,-68,9,accent)
  text(String(mph(Math.abs(g.v))),0,-122,50);text((g.v<-.05?'R':'D'+g.gear)+'   MPH',0,-87,14,amber)
  text(g.cruise?'CRUISE '+mph(g.cruise):['MANUAL','LIGHT','GUIDED'][assist],0,-161,10,accent)
  for(const x of [-313,303]){
   box(x-44,-143,88,94,13,'#737f7c');box(x-41,-140,82,88,12,'#080e11')
   for(let i=0;i<7;i++)box(x-35,-132+i*11,70,4,2,'#354043')
  }
  c.save();c.translate(501,-106);gps(g);c.restore()
  text(sky.clock,0,-53,14,sky.beam?amber:dim)
  if(sky.beam||g.life?.high)text(g.life?.high?'HIGH':'LOW',0,-184,12,g.life?.high?'#65bdff':'#84e1db')
  if(g.life){
   const l=g.life
   if(Math.floor(g.elapsed*2.5)%2===0){
    if(l.blink===-1||l.hazards)text('◀',-53,-182,16,'#6dffab')
    if(l.blink===1||l.hazards)text('▶',53,-182,16,'#6dffab')
   }
   const alert=l.hydro>.15?'HYDRO':l.fade>.03?'BRAKE FADE':l.balance|| (l.defrost?'DEFROST':'')
   if(alert)text(alert,0,-16,10,amber)
   else if(l.powerLoss||l.abs||l.tc||l.damage)text(l.abs?'ABS':l.tc?'TC':l.powerLoss?'ENGINE':'DAMAGE',0,-16,10,amber)
   else if(l.flat||l.wear>60||l.days?.depth>.15||l.fuel<12)text(l.flat?'TIRE':l.fuel<12?'LOW FUEL':l.wear>60?'SERVICE':'SNOW',0,-16,10,amber)
   text(Math.ceil(l.fuel)+'% FUEL',0,-34,11,l.fuel<15?amber:dim)
  }
  c=glass
  for(const side of [-1,1]){
   const sw=w*.106,sh=sw*.54
   c.strokeStyle='#171f24';c.lineWidth=12;c.beginPath()
   c.roundRect((side<0?.014:.88)*w,h*.58,sw,sh,13);c.stroke()
  }
  const {mw,mh,center}=mirrorLayout(g,w,h)
  box(center-14,0,28,18,2,'#1a2022')
  c.strokeStyle='#161c1e';c.lineWidth=12;c.beginPath();c.roundRect(center-mw/2-2,18,mw+4,mh+4,9);c.stroke()
  c.strokeStyle='#566060';c.lineWidth=1;c.stroke()
 }
 return {draw,display}
}
