import {clamp} from './drive.mjs'
import {shift} from './network.mjs'
import {reportDelay,impact,contactKind} from './impact.mjs'

const cases=[
 ['shopper','Shopper crossing','Look past both vans for feet and bags at the edge of the aisle.'],
 ['cart','Loose shopping cart','An empty cart can keep rolling after its owner stops.'],
 ['family','Adult and trailing child','Check again after the adult passes. A shorter figure can be hidden by the next vehicle.'],
 ['opposite','Car reversing opposite','White reverse lamps can be the first sign of movement. Leave the aisle open.'],
 ['through','Cross traffic','Wait for the whole car to clear before moving.'],
 ['ball','Ball and child','A rolling ball is a reason to stop and look for someone following it.'],
 ['double','Cart, then a shopper','Scan both ways again once the cart is clear.']
]
export function market(seed){
 const index=Math.min(cases.length-1,Math.floor(seed*cases.length))
 const [kind,name,tip]=cases[index]
 const fraction=seed*cases.length-index
 return {kind,name,tip,side:fraction<.5?-1:1,offset:(fraction*2%1)*.42,peak:0,nearest:Infinity}
}
export function marketRows(add){
 // Front-in spaces. Parked vans project past the player's rear bumper.
 for(let i=-4;i<=4;i++){
  if(!i)continue
  const tall=Math.abs(i)===1||i===-3
  add(tall?'van':'car',i*3.25,tall?.79:0,tall?2.1:1.94,4.48)
  add(i===3?'van':'car',i*3.25,13.75,i===3?2.1:1.94,4.48,Math.PI)
 }
 add('curb',0,-3.1,34,.2)
 add('curb',0,16.75,34,.2)
}
export function marketTraffic(g,input){
 const s=g.school,m=s.market,e=s.event,t=s.time
 if(m.start==null&&g.v<-.02){m.start=t;e.cue=t}
 const age=m.start==null?0:t-m.start
 const a=age-m.offset-(m.delay||0),d=m.side,items=[]
 const put=(type,x,z,w,l,h,extra={})=>items.push({...shift(g.yard.origin,x,-z),type,h,w,l,...extra})
 const cross=(type,start,speed,z,dir=d,extras={})=>{
  const distance=(a-start)*speed
  if(Math.abs(distance)>15)return
  const child=type==='child',cart=type==='cart',car=type==='car',ball=type==='ball'
  put(type,dir*distance,z,car?1.94:cart?.78:child?.46:.58,car?4.4:cart?1.17:child?.49:.61,dir*Math.PI/2,
   {phase:distance*5,moving:true,decor:ball,...extras})
 }
 const back=m.kind==='opposite'
 const reverse=back&&m.start!=null&&a>=0&&a<3.9
 const u=clamp((a-.8)/2.45,0,1)-clamp((a-4.1)/2.45,0,1)
 put('car',0,13.75-(back?6.45*u*u*(3-2*u):0),1.94,4.4,Math.PI,
  {paint:0xc14a32,reverse,braking:back&&a>=3.25&&a<4.1,moving:back})
 switch(m.kind){
 case 'shopper':cross('person',2.38,1.55,5.6,d,{bag:true});break
 case 'cart':cross('cart',2.5,2.04,5.4);break
 case 'through':cross('car',2.85,4.1,7.3,d,{paint:0x295479});break
 case 'family':
  cross('person',1.25,1.62,5.9,d,{bag:true})
  cross('child',2.94,2.08,5.25);break
 case 'ball':
  cross('ball',1.15,3.9,5.4,d,{lift:.19+.26*Math.abs(Math.sin(a*8))})
  cross('child',2.6,3.25,5.9);break
 case 'double':
  cross('cart',1.94,2.05,5.2)
  cross('person',4.85,1.56,6.65,-d,{phone:true});break
 }
 if(g.v<0)m.peak=Math.max(m.peak,-g.v)
 if(m.start!=null&&input.brake&&m.brake==null){m.brake=t;e.response=t-m.start}
 if(age>.3&&Math.abs(g.v)<.06&&input.brake&&g.z-g.yard.origin.z<4)m.waited=true
 return items
}
export function marketContact(g,b){
 const s=g.school,e=s.event
 const kind=contactKind(b.type)
 const name=({car:'car',van:'van',person:'pedestrian',child:'child',cart:'shopping cart',curb:'curb',panel:'open door',dog:'dog'})[b.type]
 e.hit=true;e.hitAt=s.time;e.reason='Contact with '+name;e.contacts++;g.bumps++
 impact(g,Math.abs(g.v),Math.sign(b.x-g.x),kind,false,b)
 g.life.impact.parkingTip=s.market.tip
 g.v=0;g.load=0
 s.market.finish=s.time+reportDelay(g.life.impact,1)
}
