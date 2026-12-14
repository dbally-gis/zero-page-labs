import {point,edges,relative} from './network.mjs'
import {clamp} from './drive.mjs'

export const situations={
 trailing:['One duck looks back','WA','A duck turns toward the curb as the group clears.','Watch the space behind the group for a late duckling.'],
 undercar:['Under the bumper','WA','A squirrel runs behind the parked car.','Keep watching the far corner of the car.'],
 delivery:['The delivery van','WA','A ball bounces out from behind a van.','Watch the gap beyond the van for a child.'],
 glance:['Eyes down','WA','The oncoming driver dips their head toward a lit phone.','Watch where the front wheels are pointing.'],
 ball:['Ball in the street','EW','A red ball rolls from the right sidewalk.','Check the sidewalk behind the ball. Someone may follow.'],
 wheels:['Pulling away','WA','The parked car turns its front wheels.','Watch the front tires. Leave room for the car to pull out.'],
 leash:['Taut leash','WA','The dog steps ahead and pulls the leash tight.','Slow while the dog is still on the sidewalk.'],
 hidden:['Between parked SUVs','ML','A pedestrian steps into the gap between two SUVs.','Check the gaps between parked cars for movement.'],
 ripple:['Brake lights ahead','IJ','The third car ahead brakes before the others.','Look past the nearest car and build space early.'],
 freight:['Shifting load','IJ','A crate starts sliding on a truck.','Increase separation while the load is still on the truck.'],
 fawn:['Second deer','BC','A doe bounds across the road.','Check both verges for another deer.'],
 weave:['Distracted approach','WA','The approaching car touches the centerline twice.','Leave space early. Watch for another drift.'],
 dismissal:['School dismissal','MS','A crossing guard raises a stop sign beside the bus.','Stop before the stripes and wait for the guard to clear.'],
 lot:['Market parking aisle','LF','Reverse lights appear beside the shopping carts.','Wait for the reversing vehicle and watch the cart.'],
 tractor:['Farm traffic','GI','A tractor moves out of the field.','Reduce speed and build a gap behind the tractor.'],
 door:['Downtown delivery','WA','A parked van’s door begins to open.','Give the door room and look for the rider passing it.'],
 works:['Temporary signals','CD','The work light switches to red at the taper.','Stop before the cones. Wait for the green light.'],
 descent:['Mountain descent','DG','A truck ahead slows on the grade.','Control speed early and watch brake temperature.'],
 spray:['Standing water','IJ','Water covers the right wheel track.','Reduce speed before reaching the water. Keep steering smooth.'],
 peek:['Beyond the stop line','PM','The van on the corner hides traffic from the right.','Stop at the line. Ease forward for a view to the right before crossing.'],
 stop:['Four-way stop','PM','Cross traffic arrives first at the stop line.','Stop at the line. Let the earlier arrival clear.'],
 circle:['Mini roundabout','PN','A car enters the circle from the left.','Yield before entry. Keep the island to your left.'],
 arrow:['Protected left','LM','Oncoming traffic finishes crossing before the green arrow.','Wait for the left arrow, then turn left toward School Lane.'],
 train:['Rail crossing','WE','The crossing lights start flashing.','Stop short of the gate and wait for it to rise.'],
 crest:['Beyond the crest','GI','A stationary car is hidden by the rise ahead.','Watch the crest. Compare the available distance when the car first appears.'],
 mist:['Queue in fog','IJ','A queue slows inside a fog bank.','Notice how much road you can see beyond the first car.'],
 snow:['Snow on the grade','DG','The truck slows on packed snow.','Compare your stopping distance with the dry descent.'],
 dusk:['Deer at dusk','BC','A doe crosses at twilight.','Watch both shoulders for the second animal.'],
 shoulder:['The blind spot','IJ','A motorcycle moves up beside the car.','Use Q and E for the shoulder view. Hold your lane until the rider clears.'],
 missing:['Behind the van','WA','One pedestrian steps out from behind a parked van.','Watch the gap for someone following behind.'],
 zipper:['The closing gap','IJ','A driver approaches in the right lane as traffic slows ahead.','Signal right with X and check the gap. Watch whether the other car yields.'],
 invitation:['Beyond the wave','WA','A stopped driver waves while a rider approaches behind them.','Look beyond the van before crossing its path.'],
 courtesy:['The wave-through','WA','A driver waves from a stopped vehicle.','Look past the stopped vehicle for a second road user.'],
 returner:['Double back','WA','A squirrel runs toward the centerline.','Watch the oncoming car as the squirrel doubles back.'],
 escape:['Gate left open','WA','A dog breaks away near a gate.','Watch the walker following the dog.'],
 tailstop:['Pressure from behind','WA','A person starts to cross. A car is close behind.','Look in the mirror and manage the space ahead early.'],
 loading:['The grocery stop','WA','A parent unloads a van as a child moves around it.','Watch the gap beside the van for movement.'],
 merge:['Ramp traffic','IJ','Traffic enters from the right.','Track the merging car and the rider behind it.'],
 sirens:['Siren at the lights','LM','A rescue vehicle approaches across the junction.','Watch cross traffic even when the signal changes.']
}
export const perception=['ball','wheels','leash','hidden','ripple','freight','fawn','weave']
export const clues=['trailing','undercar','delivery','glance']
export const junctions=['peek','stop','circle','arrow','sirens']
export function launch(id,road){
 return ({crest:454,merge:1215,sirens:road.len-94,ball:2020,dismissal:69,lot:88,hidden:94,fawn:410,dusk:410,snow:150,descent:150,tractor:1425,works:140,train:290})[id]??(junctions.includes(id)?road.len-94:road.id==='WA'?211:315)
}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
export function stage(e,t){
 const {id,edge,r,v}=e,road=edges[edge],x=t-e.delay,a=Math.max(0,x)
 const s=e.site??(junctions.includes(id)?road.len:id==='dismissal'?160:id==='train'?382:e.u+v*e.delay+Math.min(65,3.35*v+6))
 const out=[],quiet=e.quiet
 function add(type,u,d,width=0,length=width,data={}){
  const b={...point(road,u,d),type,width,length,u,d,...data}
  out.push(b);return b
 }
 const car=(u,d,extras={})=>add('car',u,d,.96,2.2,extras)
 const person=(u,d,type='person')=>add(type,u,d,.27,.31,{phase:t*8,turn:-Math.PI/2})
 const walk=(start,distance,duration)=>quiet?0:distance*clamp((a-start)/duration,0,1)
 if(e.overlap)car(s+38-x*12,-2.15,{v:12,turn:Math.PI,secondary:true})
 switch(id){
 case 'delivery':
  car(s-3.2,5.1,{tall:true})
  add('ball',s,6.4-4*a,0,0,{lift:.23+.52*Math.abs(Math.sin(8*a))*Math.exp(-a)})
  person(s+.65,6.1-walk(1.35,11,6.7),'child').observe=true
  break
 case 'trailing':{
  const turn=smooth((a-.35)/.38)-smooth((a-1.18)/.44)
  for(let i=0;i<3;i++)add('duck',s-.5*i,2.6+.67*i-2.4*x,.22,.27,{small:i>0,turn:-1.57+(i?0:2.35*turn),phase:t*13+i})
  add('duck',s+1,5.6-walk(1.94,11,5.6),.16,.18,{small:true,turn:-1.57,phase:t*16,secondary:true})
  break
 }
 case 'undercar':{
  car(s-2.8,5.15,{tall:true})
  const run=smooth((x+1.4)/1.7)
  add('squirrel',s-6+6*run,6.9-1.5*run-walk(2.94,12,3.04),.21,.21,{turn:-1.57*run,phase:t*18,observe:true})
  break
 }
 case 'glance':{
  const dip=smooth(a/.5)-smooth((a-2)/.48)
  car(s+32-x*11,-2.15+.48*dip+(quiet?0:3.4*(smooth((a-1.4)/1.12)-smooth((a-3.5)/.84))),{v:11,turn:Math.PI,dip,observe:true})
  break
 }
 case 'shoulder':{
  add('motorcycle',(e.riderU??e.u+v*Math.min(t,e.delay+1))-4.2+r*6+Math.max(0,x-1)*(v+5),5.43,.38,1.07,{v:v+(x>1?5:0),observe:true})
  car(e.u+v*t+48,2.15,{v})
  break
 }
 case 'merge':{
  const w=smooth((x-.55)/3.1)
  car(e.u+v*t+27-2*t,9.7-7.55*w,{v:v-2,indicator:-1})
  add('motorcycle',e.u+v*t-7+3*t,6.1-3.96*smooth((x-2.2)/1.84),.38,1.07,{v:v+3,secondary:true})
  break
 }
 case 'zipper':{
  const elapsed=Math.max(0,t-(e.signalAt??Infinity))
  car(e.u+v*t-12+2.5*t+(r<.5?-6:3)*elapsed,6.15,{v:v+2.5+(elapsed?(r<.5?-6:3):0),braking:r<.5&&elapsed>0,secondary:true})
  car(s+14+Math.min(0,x)*v+Math.min(a,3)*7,2.15,{braking:x>=0,v:x<0?v:a<3?7:0})
  break
 }
 case 'invitation':
  car(s,-2.15,{tall:true,turn:Math.PI})
  person(s-1,-.83).wave=x>0
  add('motorcycle',s+43-14*a,-4.65+7.2*smooth((a-1.45)/2.2),.38,1.07,{turn:Math.PI-.27,v:14,secondary:true})
  break
 case 'missing':case 'loading':case 'courtesy':{
  const side=id==='courtesy'?-1:1
  car(s-3.6,side*(id==='courtesy'?2.15:4.97),{tall:true,turn:side<0?Math.PI:0})
  if(id==='courtesy'){
   person(s-4,-.81).wave=true
   add('bike',s+32-8*a,-4.21+10.7*smooth((a-1.6)/4.1),.39,.96,{turn:Math.PI-.4*Math.sin(Math.PI*clamp((a-1.6)/4.1,0,1)),v:8,phase:t*9,secondary:true})
  }else{
   if(id==='loading')Object.assign(person(s-6.6,5.38),{bag:true,reflective:true})
   else person(s,5.7-2.87*a).phone=true
   Object.assign(person(s+1,6.1-2.92*Math.max(0,a-1.93),id==='loading'?'child':'person'),{secondary:true,reflective:id==='loading'})
  }
  break
 }
 case 'returner':
  add('squirrel',s,5.72-4.7*(1.51-Math.abs(1.51-a)),.21,.21,{turn:a<1.51?-1.57:1.57,phase:17*t})
  car(s+41-13*x,-2.15,{v:13,turn:Math.PI,secondary:true});break
 case 'escape':
  add('yard',s,8.6,0,0,{variant:2})
  add('dog',s,6.82-3.67*a,.43,.49,{turn:-1.57,phase:t*12})
  person(s+1,7-2.5*Math.max(0,a-1.35)).secondary=true;break
 case 'tailstop':{
  person(s,6.2-1.52*a)
  const wait=Math.max(0,x-1.12),b=Math.min(wait,v/6)
  car(e.u+v*t-14-3*b*b-v*(wait-b),2.15,{braking:wait>0,v:v-6*b,secondary:true,paint:r<.33?0x2068d8:r<.67?0xef4136:0xf4ce3b});break
 }
 case 'sirens':{
  const end=road.len
  add('lamp',end-9,4.6,0,0,{red:x<1.8})
  car(end,34-10*a,{turn:-1.57,v:10,rescue:true,secondary:true})
  break
 }
 case 'ball':
  add('ball',s,6.5-3.85*a,0,0,{lift:.21+.39*Math.abs(Math.sin(9*a))*Math.exp(-a)})
  person(s+1,7-walk(1.55,14,4.2),'child');break
 case 'wheels':{
  const move=quiet?0:smooth((a-1.35)/2)
  car(s+move*8,4.97-2.86*move,{steer:-.59*smooth(a/.48)*(1-move),indicator:x>=0?-1:0});break
 }
 case 'leash':{
  const d=6.31-.94*smooth(a/.75)-walk(1.3,12,3.6)
  person(s,6.58);add('dog',s+1,d,.4,.49,{turn:-1.57,phase:t*13,leash:d>4?6.58-d:0});break
 }
 case 'hidden':
  for(const offset of [-4,4])car(s+offset,5.23,{tall:true})
  person(s,6.34-2.12*smooth(a/.95)-walk(1.12,11,5.6)+1.6*smooth((a-1.32)/.75)*Number(!!quiet)).glance=smooth(a/.74);break
 case 'crest':
  car(585,2.15,{v:0,braking:x>=0,observe:true})
  break
 case 'mist':case 'snow':case 'ripple':case 'descent':{
  const count=['mist','ripple'].includes(id)?3:1
  for(let i=0;i<count;i++){
   const b=Math.max(0,x-(count-1-i)*.81),m=Math.min(b,2)
   const drop=quiet?1:Math.max(1,v-3)
   car(e.u+v*t+37+i*16-drop*(m*m/4+Math.max(0,b-2)),2.15+i*.29,{v:v-drop*m*.5,braking:b>0&&b<2.7,truck:['snow','descent'].includes(id),beacon:i===2})
  }break
 }
 case 'freight':{
  const u=e.u+v*t+39
  car(u,2.15,{truck:true,v})
  const fall=quiet?0:Math.max(0,x-1.65)
  add('box',u-1.2-.66*smooth(a)-v*fall,2.15+.44*Math.sin(a*4),.72,.7,{lift:.61+1.02*(1-smooth(fall*2)),tilt:Math.sin(a*4)*.22+fall*2});break
 }
 case 'dusk':case 'fawn':
  add('deer',s,6.8-5.2*a,.56,.52,{phase:t*13,turn:-1.57})
  add('deer',s+4,7-walk(e.followDelay??2,14,3.7),.36,.41,{phase:t*14,turn:-1.57,small:true});break
 case 'weave':
  car(s+42-x*13,-2.15+1.23*Math.sin(Math.min(2,a)*Math.PI)**2+(quiet?0:3.86*smooth((a-2)/.91)*(1-smooth((a-4)/.8))),{turn:Math.PI,v:13});break
 case 'dismissal':
  car(s-15,5.65,{bus:true})
  person(s+1,5.6-4.85*smooth(a/2.4)+4.85*smooth((a-6)/2),'guard').raised=x>=0&&a<7
  for(let i=0;i<3;i++)person(s-1+i,6.44-2.4*Math.max(0,a-i*.54),'child');break
 case 'lot':
  add('lot',s,8)
  for(const off of [-8,-4,4,8])car(s+off,8,{turn:1.57})
  car(s,7.5-5*smooth((a-.75)/2),{turn:1.57,reverse:x>=0})
  add('cart',s-5,6.5-a*1.4,.45,.6);break
 case 'tractor':add('tractor',s+a*3.4,6.3-4.15*smooth(a/2.7),1.31,2.3,{v:3.4});break
 case 'door':
  car(s,4.86,{tall:true,door:smooth(a/.68)})
  if(a>0){
   const reach=1.22*Math.sin(smooth(a/.68)*1.33)
   add('panel',s+.98,3.88-reach/2,reach/2,.34)
  }
  add('bike',s-16+5*a,3.51-1.4*smooth((a-1)/1.7),.38,.91,{phase:t*9,v:5,glance:r<.5?-1:1});break
 case 'works':
  add('lamp',s-8,4.5,0,0,{red:x>=0&&a<6})
  for(let i=0;i<12;i++)add('cone',s+i*3,4.28-Math.min(1.3,i*.34),.18,.19)
  for(let i=0;i<2;i++)person(s+12+i*3,4,'worker')
  break
 case 'spray':
  add('limit',e.u+34,8.64,0,0,{speed:r<.5?45:55})
  add('water',s,3.05,0,0,{wet:x>=0});break
 case 'peek':
  add('stop',s-11,4.72)
  car(s-8.2,5.42,{tall:true})
  car(s-1.9,24-6.4*Math.max(0,a-3.4-r),{turn:-1.57,v:a>3.4+r?6.4:0,observe:true})
  break
 case 'stop':
  add('spur',s,-14)
  for(const side of [-1,1])add('stop',s+side*4.8,side*9,0,0,{turn:-side*1.57})
  for(const d of [-1,1]){add('stop',s-9,4.79*d);add('stop',s+9,-4.79*d,0,0,{turn:Math.PI})}
  car(s+2,-10+5*Math.max(0,a-.72),{turn:1.57,v:a>.72?5:0});break
 case 'circle':{
  add('island',s,0,.84,.84)
  const angle=Math.min(3.14,a*.97)
  car(s+2.42*Math.max(0,a-3.14/.97)-2.49*Math.sin(angle),-2.49*Math.cos(angle),{turn:Math.PI-angle,v:2.42})
  break
 }
 case 'arrow':
  add('arrow',s-7,1.27,0,0,{green:a>=4})
  car(s+23-10*x,-2.15,{turn:Math.PI,v:10});break
 case 'train':
  add('gate',s-4,4.74,0,0,{down:smooth(a)-smooth(a-7),red:x>=0&&a<8})
  for(let i=0;i<5;i++)add('train',s,25+i*11-a*12,5.4,1.63);break
 }
 for(const b of out)b.h+=b.turn||0
 return out
}
export function actorGap(g,b){
 const r=relative(g,b),angle=g.h-b.h,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
 return Math.max(Math.abs(r.side)-.96-b.width*c-b.length*s,Math.abs(r.ahead)-2.2-b.length*c-b.width*s)
}
