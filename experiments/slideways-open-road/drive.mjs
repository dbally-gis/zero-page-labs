// Clockwise circuit, metres. Positive lateral offsets are to the driver's right.
import {CatmullRomCurve3,Vector3} from '../maritime/vendor/three-0.160.1.module.min.js'
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const controls=[[0,650],[0,400],[0,140],[0,-120],[0,-280],[0,-460],[55,-610],[210,-700],[410,-750],[690,-680],[910,-795],[1180,-805],[1390,-725],[1480,-540],[1480,-270],[1480,-90],[1480,70],[1480,270],[1480,530],[1400,710],[1170,790],[910,770],[660,680],[380,800],[150,800],[40,755]]
const curve=new CatmullRomCurve3(controls.map(([x,z])=>new Vector3(x,0,z)),true)
curve.arcLengthDivisions=4096
export const length=Math.round(curve.getLength())
export const wrap=s=>((s%length)+length)%length
const samples=curve.getSpacedPoints(length)
export function at(s,d=0){
 const u=wrap(s),i=Math.floor(u),a=samples[i],b=samples[i+1],h=Math.atan2(b.x-a.x,a.z-b.z)
 return {x:a.x+(b.x-a.x)*(u-i)+Math.cos(h)*d,z:a.z+(b.z-a.z)*(u-i)+Math.sin(h)*d,h}
}
function nearest(x,z){
 const point=new Vector3(x,0,z)
 return samples.reduce((best,p,i)=>p.distanceToSquared(point)<samples[best].distanceToSquared(point)?i:best,0)
}
export const cafe=nearest(1480,70),crossings=[nearest(0,140),nearest(1480,530)]
export const home=100
export function lane(s){
 const dist=Math.abs(wrap(s-cafe+length/2)-length/2)
 const k=clamp((86-dist)/62,0,1)
 return 2.15+13*k*k*(3-2*k)
}
export const lights=(t,i)=>((t+7*i)%26)<15?'green':((t+7*i)%26)<18?'amber':'red'
export function start(seed=Math.random()){
 return {s:home,d:lane(home),yaw:0,v:0,steer:0,elapsed:0,leg:0,hold:0,coffee:100,bumps:0,reds:0,
  cooldown:0,note:'',notice:0,seed,events:[860+seed*180,cafe+580+(1-seed)*160].map((s,i)=>({s,side:i?1:-1,time:-1})),history:[],cruise:0}
}
export const goal=g=>g.leg?length+home:cafe
export const mph=v=>Math.round(Math.abs(v)*2.237)
export function message(g,text){g.note=text;g.notice=3}
export function resetLane(g){
 g.s=Math.min(g.s,goal(g)-36);g.d=lane(g.s);g.yaw=g.steer=g.v=g.hold=g.cruise=0
 message(g,'Back in your lane')
}
export function traffic(t,i){
 // One lap takes exactly 17 light cycles. The offsets keep opposing
 // vehicles out of the junction while traffic crosses the main road.
 const arrival=26*i+7+Math.sin(i*11)*5
 return {s:wrap(crossings[0]+(arrival-t)*length/(26*17)),d:-2.25}
}
export function crossTraffic(t,i,j){
 return ((t+7*i)%26-20-j*2.7)*11*(j?-1:1)
}
function hit(g,text){
 if(g.cooldown>0)return
 g.cruise=0;g.bumps++;g.cooldown=2;g.v*=.18
 if(g.leg)g.coffee=Math.max(0,g.coffee-14)
 message(g,text)
}
export function step(g,input,dt){
 if(g.leg===2)return
 g.elapsed+=dt;g.notice-=dt;g.cooldown-=dt
 const s=g.s,v=g.v,wet=input.wet,curveRate=angle(at(s+2).h-at(s-2).h)/4
 const manual=input.turn||0
 const aim=angle(at(s+13).h-at(s).h)/13
 const offset=lane(s+clamp(v*.65,4,15))-g.d
 const assist=clamp(offset*.092-g.yaw*1.16+aim*3.2,-.42,.42)
 const desired=manual?manual*clamp(3.5/(Math.abs(v)+4),.082,.52):input.assist&&v>=0?assist:0
 g.steer+=(desired-g.steer)*(1-Math.exp(-dt*7))
 const limit=wet?4.5:7.6
 const lateral=clamp(v*v*Math.tan(g.steer)/2.7,-limit,limit)
 if(input.brake||input.reverse||input.gas)g.cruise=0
 const braking=input.brake?(input.gentle?Math.min(3,limit):limit):0
 const power=input.brake?0:input.reverse?-2.8:input.gas?4.4:0
 const drag=.32+v*v*.004+(Math.abs(g.d-lane(s))>3&&Math.abs(g.d)>4.7?3:0)
 const speed=v+(g.cruise?drag+clamp((g.cruise-v)*4,-2,2):power)*dt
 g.v=clamp(Math.sign(speed)*Math.max(0,Math.abs(speed)-(drag+braking)*dt),-5,26)
 g.acceleration=(g.acceleration||0)+((g.v-v)/dt-(g.acceleration||0))*(1-Math.exp(-dt*7))
 g.yaw=clamp(g.yaw+((Math.abs(v)>.1?lateral/v:0)-curveRate*v*Math.cos(g.yaw))*dt,-1.15,1.15)
 g.s=Math.max(home-55,s+v*Math.cos(g.yaw)*dt)
 g.d+=Math.sin(g.yaw)*v*dt
 if(Math.abs(g.d-lane(g.s))>5.7||g.d>4.95&&Math.abs(g.s-cafe)>90||Math.abs(g.s-cafe)<14&&g.d<13.8){
  hit(g,'Off the road · lane reset');resetLane(g);message(g,'Off the road · lane reset')
 }
 if(g.leg===1)g.coffee=Math.max(0,g.coffee-dt*Math.max(0,Math.hypot(lateral,(g.v-v)/dt)-4.6)*1.7)
 for(let i=0;i<crossings.length;i++){
  const dist=crossings[i]-g.s
  if(crossings[i]-s>8&&dist<=8&&lights(g.elapsed,i)==='red'){g.reds++;message(g,'Red light crossed')}
  if(Math.abs(dist)<5)for(let j=0;j<2;j++){
   if(Math.abs(dist-(j?2:-2))<3&&Math.abs(crossTraffic(g.elapsed,i,j)-g.d)<3)hit(g,'Cross traffic contact')
  }
 }
 for(let i=0;i<17;i++){
  const c=traffic(g.elapsed,i)
  if(Math.abs(wrap(c.s-g.s+length/2)-length/2)<4.4&&Math.abs(c.d-g.d)<1.85)hit(g,'Oncoming car contact')
 }
 for(const e of g.events){
  if(e.time<0&&e.s-g.s<48&&e.s>g.s)e.time=0
  if(e.time>=0&&e.time<5){
   e.time+=dt
   if(Math.abs(e.s-g.s)<2.5&&Math.abs(e.side*(7-e.time*3.6)-g.d)<1.35&&!e.touched){e.touched=true;hit(g,'Wildlife contact')}
  }
 }
 const remaining=goal(g)-g.s
 if(Math.abs(remaining)<8&&Math.abs(g.d-lane(g.s))<1.85&&Math.abs(g.v)<.22){
  g.hold+=dt
  if(g.hold>=1.2){
   g.leg++;g.hold=0;g.cruise=0
   message(g,'Breakfast collected · keep the coffee steady')
  }
 }else g.hold=0
 if(remaining< -75)resetLane(g)
 if(!g.history.length||g.elapsed-g.history.at(-1).elapsed>=.1){
  const {s,d,yaw,v,steer,elapsed,leg,coffee}=g
  g.history.push({s,d,yaw,v,steer,elapsed,leg,coffee,acceleration:g.acceleration,cruise:g.cruise,events:g.events.map(e=>({...e}))})
  if(g.history.length>100)g.history.shift()
 }
}
