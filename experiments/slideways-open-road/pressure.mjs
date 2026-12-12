import {center,edges} from './network.mjs'
export const challenges={
 late:['Running late','A shrinking appointment clock.'],
 passenger:['Passenger','A talkative passenger makes requests.'],
 angry:['Impatient driver','A driver behind closes the gap and flashes.'],
 missed:['Missed turn','Your passenger second-guesses the directions.'],
 night:['Long night','Three stops in darkness with occasional reminders of the hour.']
}
export function pressureDrive(g,kind,baseline){
 const s=g.school,night=kind==='night'
 Object.assign(s,{mode:'pressure',pressure:kind,baseline,seconds:night?1080:420,route:night?['market','fuel','home']:['market'],program:[],hard:0,fullStops:0,passes:0,landmark:15})
 g.life.days.offset=0;g.life.days.auto=false
 g.sessionLabel=baseline?challenges[kind][0]:'Relaxed drive'
 if(kind==='angry'&&baseline){
  const a=g.cars.find(c=>c.edge==='WP')
  Object.assign(a,center(edges.WP,24),{u:24,style:'aggressive',v:9,impatient:true})
 }
}
const chatter=['Can we stop for coffee?','Did you see that house?','Are we nearly there?','Could you turn the music up?']
export function pressureStep(g){
 const s=g.school
 if(g.v>2)s.rolling=true
 if(g.v<.2&&s.rolling){s.fullStops++;s.rolling=false}
 if(g.acceleration< -4&&g.v>1&&!s.brakingHard){s.hard++;s.brakingHard=true}
 if(g.acceleration> -2)s.brakingHard=false
 if(!s.baseline)return
 const t=s.time,kind=s.pressure
 if(kind==='late'){
  const left=Math.round(s.baseline.time*.88-t)
  s.message=left>0?'Appointment in '+left+' s':'Passenger · We’re late!'
 }else if(kind==='passenger')s.message=t%17>12?'Passenger · '+chatter[Math.floor(t/17)%4]:''
 else if(kind==='night')s.message=t%50>44?'Passenger · It’s getting late. How much farther?':''
 else if(kind==='missed'){
  if(g.edge!==s.lastRoad){
   if(s.lastRoad&&s.expected&&g.edge!==s.expected)s.lostUntil=t+6
   s.lastRoad=g.edge
  }
  s.message=t<s.lostUntil?'Passenger · We missed it!':edges[g.edge].len-g.u<68?'Passenger · Was that our turn?':''
 }
}
export function measurements(s){
 return {time:s.time,mph:s.distance/Math.max(.1,s.time)*2.237,close:s.short,stops:s.fullStops,hard:s.hard,mirrors:s.mirrors||0,near:s.passes,errors:s.stops+s.badLights,hits:s.impacts}
}
export function comparison(s,line){
 const a=s.baseline,b=measurements(s)
 if(!s.complete){line('Unfinished','Stop at each marked destination to finish the comparison.');return}
 if(!a){line('Relaxed run',b.time.toFixed(1)+' s · '+b.mph.toFixed(1)+' mph average. Repeat with pressure using the same route, starting traffic seed and vehicle.');return}
 const delta=a.time-b.time
 line('Time difference',(Math.abs(delta)<.05?'Same time to 0.1 s':Math.abs(delta).toFixed(1)+' s '+(delta<0?'slower':'faster'))+' on the second trip. Familiarity can affect this comparison.')
 line('Relaxed → Pressure',challenges[s.pressure][0])
 for(const [key,name] of Object.entries({time:'Seconds',mph:'Mean mph',close:'Seconds following under 1 s',stops:'Full stops',hard:'Hard brakes',mirrors:'Mirror inputs',near:'Close passes sampled',errors:'Stop, yield or red errors',hits:'Contacts'}))
  line(name,a[key].toFixed(1)+' → '+b[key].toFixed(1))
}
