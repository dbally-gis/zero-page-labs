import {clamp,message} from './drive.mjs'
import {worksDay,edges,point,places,dist,shift,relative} from './network.mjs'

export const seasons=['Summer','Autumn','First frost','Winter']
export function initialize(g){
 if(!g.life||g.life.practice)return
 g.life.days??={offset:0,depth:0,puddles:0,auto:true,journal:{},greetings:{},finds:[],cache:{},last:0}
 return g.life.days
}
export function remember(g,item){
 const d=g.life.days
 if(!d||d.finds.includes(item))return
 d.finds.push(item);message(g,'Field notes · '+item)
}
export function sleep(g){
 const d=initialize(g)
 d.offset+=24+6.5-g.hour
 g.hour=6.5;d.cache={};d.fed=false;d.fished=false;d.depth=0;delete d.bin
 remember(g,'First light')
}
export function program(hour){
 return hour<5?'Midnight freight':hour<9?'Morning edition':hour<14?'Market hour':hour<18?'After school':hour<21?'Porch sessions':'Night birds'
}
export const weekly=['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday']
export const edition=g=>weekly[Math.floor(((g.life.days?.offset||0)+g.elapsed/150+(g.life.days?.base??6.38))/24)%7]
export function headlines(g){
 const on=edition(g),h=g.hour
 return [
  ['Saturday','Sunday'].includes(on)?['Market morning','Growers set up at Market Square from 8 to 14. Look for the striped stalls.']:['School day','Watch for the yellow bus around Pine Elementary before 9 and after 14.'],
  h<10?['Breakfast at Orchard','Jo opens the café on Foundry Street early. Bring your camera for the squirrels.']:h<18?['A walk to the falls','From the park gate follow the gravel path past the visitor center. Look for a trail marker.']:['Clear skies wanted','Beacon Observatory welcomes visitors after sunset. Listen for the night birds.'],
  ...(worksDay(g)>=0?[['Main Street · East block',[
   'Survey crews out today. Lane work starts tomorrow.',
   'Shoulder closed today. The full block closes tomorrow.',
   'Closed for resurfacing. GPS routes around the barricades.',
   'Reopened with fresh pavement. Crews are painting the edges.',
   'Work complete. Both directions open.'
  ][worksDay(g)]]]:[]),
  ['County line','The freight gate is just beyond Cedar Junction. Slow down for the flaggers on the summit road.']
 ]
}
// A daily itinerary is reconstructed from local time, including when the district was unloaded.
export const neighbors=[
 ['Mina','home','books','cafe'],['Theo','press','station','market'],['Rosa','range','farm','dock'],
 ['Eli','dock','park','diner'],['Jules','camp','stars','press'],['June','farm','market','range']
]
export function schedule(g,i){
 const [name,home,work,evening]=neighbors[i],h=g.hour-i*.14
 const id=h<7||h>=20?home:h<16?work:evening
 const site=places[id],dir=i%2?1:-1,phase=g.elapsed*.38+i
 const spot=shift(site,4.15,dir*(10+i*1.32))
 const position=shift(spot,0,Math.sin(phase)*2.2)
 position.h+=Math.cos(phase)<0?Math.PI:0
 return {name,id,spot,position,park:shift(site,3.85,dir*(16+i*2.42)),away:h<5.4||h>21}
}
export function greet(g){
 const d=g.life.days
 if(!d)return false
 for(let i=0;i<neighbors.length;i++){
  const {name,position,away}=schedule(g,i)
  if(away||dist(position,g.walk)>4.5)continue
  const count=d.greetings[name]=(d.greetings[name]||0)+1
  message(g,name+' · '+(count>1?'Good to see you again! ': 'Hello there! ')+['Find the footbridge by Juniper Falls.','The train passes just east of the platform.','Feed the herd at the ranch.','There are turtles near the docks.','Try the observatory after dusk.','Watch for ducklings by the water.'][i])
  g.notice=6;return true
 }
 return false
}
export const habitats=[]
function habitat(type,edge,u,d,i=0){
 const home=point(edges[edge],u,d)
 habitats.push({type,home,edge,u,d,i,id:type+'-'+edge+u+'-'+i})
}
for(const u of [206,279,389,502,628]){
 habitat('squirrel','WA',u,7.6);habitat('squirrel','WA',u,7.6,1)
 habitat('cat','WA',u+4,-7.7);habitat('raccoon','WA',u+18,7)
}
for(const u of [126,277,390,501,659]){
 for(let i=0;i<6;i++)habitat('duck','AB',u,14,i)
 habitat('turtle','AB',u+5,9.8);habitat('frog','AB',u-6,9.7)
}
for(const u of [124,367,523,770,1035]){
 for(let i=0;i<3;i++)habitat('deer','BC',u,-8,i)
 habitat('rabbit','BC',u+4,6.8)
}
for(let u=100;u<1600;u+=90)for(let i=0;i<4;i++)habitat('cow','GI',u+i*4,(-1)**i*(10+i*2),i)
export function behavior(g,a,alarm){
 const {type:k,i,home}=a,d=g.life.days,t=g.elapsed,phase=t*.35+a.u+i
 const night=g.hour<5.6||g.hour>19.7
 let side=0,along=0,scale=1,graze=false,lift=0,climb=0,flight=0,moving=true,state='roam',h=home.h
 const escape=alarm>0
 if(k==='squirrel'){
  const run=Math.sin(t*1.54+a.u-i*.61)
  state=escape?'climb':Math.cos(phase)>.55?'bury':'chase'
  along=run*2.1*(1-alarm);side=-1.5*(1-alarm)
  climb=alarm*1.45;lift=alarm*(2.2+i*.74);scale=1.33;graze=state==='bury';moving=!graze
  if(Math.cos(t*1.54+a.u-i*.61)<0)h+=Math.PI
 }else if(k==='duck'){
  const f=t*.21+a.u-i*.34-(i===5?.33:0)
  state=escape?'scatter':night?'sleep':Math.sin(phase)>.84?'dive':'swim'
  flight=i?0:alarm
  side=2*Math.cos(f)+alarm*5;along=6*Math.sin(f)
  h+=Math.atan2(-2*Math.sin(f),6*Math.cos(f));scale=i?.68:1.23
  lift=-.15+(state==='dive'?-.22:flight*.46);moving=state!=='sleep'
  if(night&&!escape){along=i*.65;side=-2;lift=-.19}
 }else if(k==='deer'||k==='rabbit'){
  state=escape?'flee':night?'rest':'graze';graze=!escape;moving=escape&&alarm<.99
  side=Math.sign(a.d)*alarm*(k==='deer'?14:6);along=i*2.7+Math.sin(phase)
  h+=Math.sign(a.d)*1.57;scale=k==='rabbit'?.77:i?.74:1
  lift=k==='rabbit'&&moving?Math.abs(Math.sin(t*9))*.33:0
 }else if(k==='cow'){
  state=d.fed?'feed':g.life.rain?'shelter':'graze'
  side=d.fed?Math.sign(a.d)*(8-Math.abs(a.d)):g.life.rain?Math.sign(a.d)*11:0
  along=1.6*Math.sin(phase*.23);h+=i*1.53;graze=true;moving=false
 }else if(k==='cat'||k==='raccoon'){
  state=escape?'hide':k==='cat'?'stalk':'raid'
  along=Math.sin(phase)*1.3;side=Math.sign(a.d)*alarm*3;graze=!escape
  h+=Math.cos(phase)<0?Math.PI:0
 }else{
  state=escape?'dive':'bask';side=alarm*2.4;lift=alarm*-.21
  scale=k==='frog'?.52:1;moving=escape
 }
 return {...shift(home,side,along),h,state,scale,graze,lift,climb,flight,moving,phase:t*(moving?11:2)+i}
}
export function animalsNear(g,p,draw){
 const d=g.life.days
 if(!d||g.life.practice)return
 const night=g.hour<5.6||g.hour>19.7,t=g.elapsed
 for(const a of habitats){
  const range=dist(a.home,p)
  if(range>87||a.type==='raccoon'&&!night||a.type==='squirrel'&&night)continue
  const memo=d.cache[a.id]??={until:-10,start:t-1}
  const alarm=range<(g.walk?5:a.type==='deer'?27:14)||g.life.horn&&range<45||g.life.high&&night&&range<40&&relative(g,a.home).ahead>0
  if(alarm){
   if(memo.until<t)memo.start=t
   memo.until=t+4+a.i*.23
  }
  const intensity=clamp(Math.min((t-memo.start)*1.36,(memo.until+3-t)/3),0,1)
  const pose=behavior(g,a,intensity)
  draw(a.type,a.i,pose)
 }
}
