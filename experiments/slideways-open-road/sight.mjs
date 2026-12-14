import {eyeSide,forwardAxis} from './driver-seat.mjs'
import {relative,shift} from './network.mjs'
import {elevation} from './living.mjs'
import {clamp} from './drive.mjs'

export function eyeHeight(g){
 return (['truck','suv','van'].includes(g.vehicle)?1.93:g.vehicle==='coupe'?1.23:1.53)+(g.life?.seat??g.life?.days?.seat??0)
}
export const verticalFov=(aspect,zoom=0)=>clamp(72*1.58/aspect,56,77)+zoom
const heights={child:1.02,person:1.62,guard:1.66,worker:1.68,dog:.61,duck:.33,squirrel:.19,deer:1.42,bike:1.5,motorcycle:1.56,box:1}
const roof=b=>b.service==='freight'?3.4:b.tall||b.truck||b.van||b.bus||b.service?2.58:1.65
// Intersect the eye-to-target segment with a rotated vehicle footprint.
function behind(eye,end,b,y0,y1){
 const a=relative(b,eye),z=relative(b,end)
 let lo=0,hi=1
 for(const [axis,r] of [['side',b.width||.96],['ahead',b.length||2.2]]){
  const d=z[axis]-a[axis]
  if(Math.abs(d)<1e-7){if(Math.abs(a[axis])>r)return false;continue}
  const l=(-r-a[axis])/d,h=(r-a[axis])/d
  lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))
  if(hi<lo)return false
 }
 return hi>0&&lo<1&&Math.min(y0+lo*(y1-y0),y0+hi*(y1-y0))<=elevation(b.x,b.z)+roof(b)
}
export function sight(frame,serial,focus){
 const actors=frame.actors||[],life=frame.life||{}
 const target=focus||(serial==null?null:frame.cars.find(a=>a.serial===serial))||actors.find(a=>a.secondary)||actors.find(a=>a.observe)||actors.find(a=>heights[a.type])||actors.find(a=>a.type==='car'&&a.v!=null)
 if(!target)return
 const eye=shift(frame,eyeSide(life),-(life.back||0))
 const r=relative(eye,target),distance=Math.hypot(r.ahead,r.side)
 if(distance<.01)return
 const look=life.look||0,angle=Math.atan2(r.side,r.ahead)-look
 const aspect=life.aspect||16/9,span=Math.tan(verticalFov(aspect,life.days?.zoom)*Math.PI/360)*aspect
 const x=forwardAxis(look)+Math.tan(angle)/(2*span)
 const front=Math.cos(angle)>0&&x>0&&x<1
 const height=eyeHeight(frame)+(life.headLift||0),y0=elevation(eye.x,eye.z)+height
 const y1=elevation(target.x,target.z)+(heights[target.type]??roof(target))*(target.small?.65:1)+(target.lift||0)
 let blocker,reason=''
 for(const b of [...actors,...(frame.cars||[])]){
  if(b===target||b.type&&b.type!=='car'||b.motorcycle)continue
  if(behind(eye,target,b,y0,y1)){blocker=b;reason='Vehicle';break}
 }
 for(let m=1;!reason&&m<distance;m+=1.5){
  const t=m/distance
  if(elevation(eye.x+t*(target.x-eye.x),eye.z+t*(target.z-eye.z))>y0+t*(y1-y0))reason='Hill crest'
 }
 // Same horizontal pillar position as the cockpit overlay near the horizon.
 const glass=x+look*.61
 if(!reason&&front&&(Math.abs(glass-.034)<.038||Math.abs(glass-.966)<.038))reason='Windshield pillar'
 if(!reason&&!front)reason='Outside view'
 if(!reason&&distance>(life.visibilityRange??Infinity))reason='Fog or haze'
 if(!reason&&life.dark&&target.type&&target.type!=='car'&&distance>(life.high?162:80)*(target.reflective?1:.62))reason='Beyond light estimate'
 if(!reason&&life.spray>.72)reason='Heavy spray'
 return {target,blocker,front,reason,visible:!reason,height,distance}
}
export function spray(g,wet){
 if(!wet)return 0
 let strength=0
 for(const group of [g.cars,g.actors])for(const b of group||[]){
  if(!(b.truck||b.bus||b.van||b.service==='freight'||b.service==='bus'||b.service==='delivery')||!(b.v>=4))continue
  const r=relative(g,b)
  if(r.ahead< -5||r.ahead>30||Math.abs(r.side)>6)continue
  strength=Math.max(strength,clamp((30-Math.abs(r.ahead))/22,0,1)*clamp((b.v+g.v)/24,0,1))
 }
 return strength
}
