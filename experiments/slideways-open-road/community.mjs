import {curbResponse} from './reactions.mjs'
import {worksDay,edges,point,dist,relative,bend,lightAt} from './network.mjs'
import {clamp} from './drive.mjs'

// One stable temperament per driver. Episode timing depends on the drive seed.
export const profiles=['patient','distracted','aggressive','timid','tourist','commuter','novice','patient']
export function behavior(g,a,speed,gap,next,dt){
 const type=a.style??=a.service||profiles[(a.serial+Math.floor(g.seed*8))%8]
 const phase=(g.elapsed+a.serial*31+g.seed*53)%47
 const pulse=gap>40&&a.u>25&&phase<6?Math.sin(phase*Math.PI/6)**2:0
 a.follow=1.25;a.bias=0;a.flash=false
 if(g.life.impact&&g.elapsed-g.life.impact.at<5&&gap>18&&dist(a,g)<33)speed*=.46
 const r=relative(g,a)
 const merging=g.edge===a.edge&&g.life.blink*r.side>1.9&&Math.abs(r.side)<5.7&&r.ahead<1&&r.ahead>-33
 if(merging&&type!=='distracted'&&!a.service){
  a.response=type==='aggressive'||type==='commuter'?'close':'yield'
  a.respondUntil=g.elapsed+1.35
 }
 if(a.respondUntil>g.elapsed&&a.edge===g.edge&&r.ahead<1){
  speed=a.response==='yield'?Math.min(speed,Math.max(2,g.v-3)):speed*1.15
 }
 if(type==='timid'&&a.edge===g.edge&&r.ahead>5&&r.ahead<16&&Math.abs(r.side)<1.9&&g.v>a.v)speed*=.81
 if(type==='distracted'){a.follow=.74;speed*=1-.52*pulse;a.bias=-1.56*pulse}
 if(type==='aggressive'){
  a.follow=a.impatient?.32:.52;speed*=a.impatient?1.28:1.17
  const r=relative(a,g)
  a.flash=r.ahead>0&&r.ahead<18&&Math.abs(r.side)<2&&Math.sin(g.elapsed*9)>0
 }
 if(type==='timid'){speed*=gap<25?.65:.83;a.follow=2.1}
 if(type==='tourist'){
  speed*=gap<57?.62:1-.72*pulse
  a.bias=pulse*.76
  if(gap<14)a.indicator=Math.sign(bend(edges[a.edge],next))
 }
 if(type==='commuter'&&gap<35)speed*=1.11
 if(type==='novice'){a.bias=.58*Math.sin(g.elapsed*1.8+a.serial);speed*=.91-.23*pulse}
 if(type==='delivery'&&a.u>60&&gap>45){
  if(phase<5){speed=0;a.indicator=1}
  a.curb=(a.curb||0)+clamp((phase<5?1.8:0)-(a.curb||0),-dt,dt)
  a.bias=a.curb
 }
 // A driver leaving the plaza has to find a gap in the outer lane.
 if(a.edge==='IJ'&&a.u>1190&&a.u<1530&&[21,33,35].includes(a.serial)){
  const u=a.u,offset=clamp(Math.min((u-1190)/100,(1530-u)/100),0,1)
  const busy=[g,...g.cars].some(b=>b!==a&&b.edge===a.edge&&Math.abs(b.u-u)<14&&(b.d??b.lateral??2.15)>4)
  a.indicator=u<1365?1:-1
  a.lateral=2.15+clamp((u-1190)/64,0,1)*4+offset*4
  if(u>1360&&u<1450&&busy)speed=Math.min(speed,Math.max(0,(1440-u)*.6))
  else speed=Math.min(speed,15)
 }
 if(type==='freight'&&gap<38)a.bias=-Math.sign(bend(edges[a.edge],next))*Math.sin(gap*Math.PI/38)*.83
 return speed
}
export function countyLight(e,t){
 if(e.to==='E'||e.to==='P')return 'open'
 // Dedicated phase for traffic from the east turning into School Lane.
 if(e.to==='M'){
  const u=t%32
  const [start,end]=e.id==='LM'?[0,9]:e.id==='PM'?[11,20]:[22,30]
  return u<start||u>=end?'red':u<end-2?'green':'amber'
 }
 return lightAt(e,t)
}
function waiting(g,a,e){
 return g.cars.some(b=>b!==a&&edges[b.edge].to===e.to&&a.edge!==b.edge&&
  (edges[b.edge].len-b.u<9||b.arrival!=null&&(b.arrival<a.arrival||b.arrival===a.arrival&&b.serial<a.serial)))
}
export function junctionSpace(g,a,e,gap,dt){
 if(!['E','P'].includes(e.to)||gap>35){a.arrival=null;return Infinity}
 if(gap<8.7)return Infinity
 if(e.to==='P'){
  const occupied=g.cars.some(b=>b!==a&&b.edge!==a.edge&&edges[b.edge].to==='P'&&edges[b.edge].len-b.u<8)
  return occupied?gap-10:Infinity
 }
 if(gap<13&&a.v<.65)a.arrival??=g.elapsed
 const first=g.arrival!=null&&g.arrival<a.arrival&&edges[g.edge].to===e.to
 return a.arrival==null||g.elapsed-a.arrival<(a.style==='novice'?2.7:1)||first&&g.elapsed-a.arrival<4||waiting(g,a,e)?gap-11:Infinity
}
export function roadRules(g,e,previous){
 if(e.id!==g.edge){g.arrival=null;return}
 const gap=e.len-g.u
 if(gap>30)g.arrival=null
 if(e.to==='E'&&gap<16&&gap>=9&&g.v>=0&&g.v<.35)g.arrival??=g.elapsed
 if(e.to==='E'&&gap<9&&previous>=9){
  if(g.arrival==null||waiting(g,g,e)){g.stopFaults=(g.stopFaults||0)+1;g.rule='Missed stop or earlier arrival'}
  g.arrival=null
 }
 if(e.to==='P'&&gap<8&&previous>=8&&g.cars.some(b=>b.edge!==g.edge&&edges[b.edge].to==='P'&&edges[b.edge].len-b.u<8)){
  g.stopFaults=(g.stopFaults||0)+1;g.rule='Entered an occupied roundabout'
 }
}
const signs=[]
for(const e of Object.values(edges)){
 function add(type,u,d){signs.push({...point(e,u,d),type,edge:e.id})}
 if(e.to==='E')add('stop',e.len-10,4.65)
 if(e.to==='P')add('yield',e.len-10,4.64)
 if(e.id==='WP')add('island',e.len,0)
 if(e.id==='LM')add('arrow',e.len-7,1.27)
}
// Set dressing stays out of the active lane. Moving road users use the traffic colliders.
const blocks=[['WA',159],['WA',460],['WP',113],['PM',172],['ML',200],['MS',94],['LF',113],['EW',2110],['WE',431],['PN',214],['AB',273]]
export function neighborhood(g,dt=1/90){
 const items=[],t=g.elapsed
 for(const b of signs)if(dist(g.walk||g,b)<165)items.push(b.type==='arrow'?{...b,green:countyLight(edges.LM,t)==='green'}:b)
 const day=worksDay(g)
 if(day>=0&&day<=3&&dist(g,point(edges.ML,205))<400){
  const add=(type,u,d,data={})=>items.push({...point(edges.ML,u,d),type,...data})
  if(day===2){
   for(const u of [60,350])for(const d of [-3,-1,1,3])add('barrier',u,d,{width:1,length:.33})
  }
  if(day>=2)add('patch',205,0)
  for(let j=0;j<9;j++)add('cone',125+j*20,day===1?3.69:4.7,{width:.28,length:.28})
  if(g.hour>=7&&g.hour<18)add('worker',151+Math.sin(t*.45)*4,5.3,{phase:t*6})
 }
 for(const a of g.cars||[])if(a.service==='refuse'&&a.pause&&dist(a,g)<100)
  items.push({...point(edges[a.edge],a.u-3,5.2),type:'worker',phase:t*6})
 if(g.hour>21||g.hour<5.5)return items
 for(const [i,[id,u]] of blocks.entries()){
  const e=edges[id],p=point(e,u,6.5)
  const range=dist(g.walk||g,p)
  if(range>135)continue
  const side=i%2?-1:1
  const response=g.school?null:curbResponse(g,i,point(e,u,side*5.75),dt)
  const alarm=response?.alarm??clamp(1-range/29+(g.life.horn&&range<55?.95:0),0,1)
  const attention=response?.check||0
  const wave=Math.sin(t*.61+i)
  function add(type,along,d,extra={}){
   const place=point(e,u+along,d)
   items.push({...place,type,phase:t*7+i,...extra,h:place.h+(extra.turn||0)})
  }
  add('yard',0,side*9.1,{variant:i%3,night:g.hour>17.6||g.hour<7})
  if(i%3===0){
   add('ball',6*Math.sin(t*.83+i)+.53,side*(7.6+Math.sin(2*(t*.83+i))*.82+alarm),{lift:.19+.95*Math.abs(Math.sin(t*4))})
   add('person',1,side*6.8,{bag:true})
   for(let j=0;j<2;j++){
    const f=t*.83+i-j*.46
    add('child',6*Math.sin(f),side*(7.6+Math.sin(2*f)*.82+alarm),{turn:Math.cos(f)>0?0:Math.PI,phase:t*13+j})
   }
   const cycle=(t+i*7+g.seed*31)%29
   const door=side===1?(1-alarm)*clamp(Math.min(cycle-5,11-cycle)*1.6,0,1):0
   add('car',-1,side*5.74,{door,tall:true,width:1,length:2.2})
   if(door>0)add('panel',0,4.76-.58*door,{width:.58*door,length:.4})
   add('cat',-2.4-alarm,side*(5.62+2.7*alarm),{turn:side*1.57})
  }else if(i%3===1){
   // Look toward the lane before making room for a curbside obstacle.
   const glance=Math.max(0,Math.sin(t*.83+i))**8
   const pass=Math.max(0,Math.sin((t-1.32)*.83+i))**4
   add('bike',Math.sin(t*.21)*18,-side*(5.63-.86*pass*(1-alarm)),{turn:Math.cos(t*.21)>0?0:Math.PI,glance:side*Math.max(attention,glance)})
   if(g.hour<12)add('person',12+wave*2,side*7,{bag:true})
   const check=clamp((Math.sin(t*.61+i)-.53)*3,0,1)
   const approach=check*(1-alarm)*(1-Math.min(1,response?.rethink||0))
   add('person',wave*6,side*(6.3-1.32*approach),{phone:Math.max(check,attention)<.3,glance:side*Math.max(check,attention),phase:check>.4?0:7*t,turn:Math.cos(t*.61+i)>0?0:Math.PI})
   add('person',-10+wave*4,-side*6.4,{jog:true,phase:t*12,turn:Math.cos(t*.61+i)>0?0:Math.PI})
  }else{
   add('person',1.45,7.2,{turn:Math.PI,wave:true})
   const pull=Math.max(0,Math.sin(t*1.52+i))**4*(1-alarm)
   const follow=Math.max(0,Math.sin((t-.34)*1.52+i))**4*(1-alarm)
   add('person',0,6.9-.38*follow,{wave:alarm>.2,glance:-Math.max(pull,attention)})
   add('dog',1,5.47+alarm-.98*pull,{turn:-1.57,leash:1.43-alarm+.98*pull-.38*follow})
  }
 }
 return items
}
