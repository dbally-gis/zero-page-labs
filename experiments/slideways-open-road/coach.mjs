export const skills={
 'Hazard recognition':'ball','Following distance':'ripple','Speed management':'spray','Lane control':'weave',
 'Intersection judgment':'stop','Pedestrian awareness':'hidden','Adverse weather':'wet','Emergency response':'rescue','Scene recall':'shoulder','Shoulder checks':'shoulder'
}
// Chrome may share local storage across file URLs. Separate builds just like the trip slot.
export function profileKey(location){
 return 'slideways.awareness.profile.v1'+(location?.protocol==='file:'?'.'+location.pathname.split('/').pop():'')
}
const key=profileKey(globalThis.location)
export function readProfile(){
 try{const p=JSON.parse(localStorage.getItem(key));if(Array.isArray(p))return p.slice(-60)}catch{}
 return []
}
export function evidence(s){
 const score={}
 if(!s.county&&s.results.some(e=>!e.assist&&!e.assisted&&!e.auto)){
  const attempts=s.results.filter(e=>!e.reason&&!e.assist&&!e.assisted&&!e.auto).map(e=>({
   id:e.id,clear:e.result==='Clear'&&e.recall!==false,late:e.brake!=null&&e.cue!=null&&e.brake-e.cue>1.65
  }))
  if(attempts.length)score.attempts=attempts
 }
 if(s.final&&s.complete)score.attempts=[{id:'final',clear:!s.impacts&&!s.badLights&&!s.stops,late:false}]
 if(s.county&&!s.complete)return score
 const add=(name,ok)=>{
  const v=score[name]??=[0,0];v[1]++;if(ok)v[0]++
 }
 if(s.county&&s.complete){
  add('Speed management',s.speeding<s.moving*.05)
  add('Lane control',s.outside<s.moving*.04)
  add('Following distance',s.short<s.moving*.03)
  if(s.wet>20)add('Adverse weather',!s.impacts&&s.outside<s.moving*.05)
  if(s.badLights||s.stops)add('Intersection judgment',false)
 }
 for(const e of s.results){
  if(e.manual||e.reason||e.assist||e.auto||e.assisted)continue
  const ok=e.result==='Clear'
  if((s.county?s.results.some(o=>o.mark!=null):s.lastMark!==undefined)&&e.cue!=null)add('Hazard recognition',e.mark!=null)
  if(Number.isFinite(e.headway))add('Following distance',!e.shortGap&&!e.hit)
  if(!s.county)add('Lane control',!e.departure)
  if(['stop','circle','arrow','red','yield','blocked'].includes(e.id))add('Intersection judgment',ok)
  if(e.recall!=null)add('Scene recall',e.recall)
  if(e.id==='shoulder')add('Shoulder checks',!!e.right)
  if(['missing','escape','courtesy','loading','tailstop','hidden','dismissal','ball','door'].includes(e.id))add('Pedestrian awareness',ok)
  if(['spray','wet','mist','snow','dusk'].includes(e.id))add('Adverse weather',ok)
  if(['tire','engine','rescue','double','text','reach'].includes(e.id))add('Emergency response',ok)
  if(['descent','spray','works','train'].includes(e.id))add('Speed management',ok)
 }
 if(s.results.some(e=>!e.reason&&!e.assist&&!e.assisted&&!e.auto))for(let i=0;i<(s.falseAlarms||0);i++)add('Hazard recognition',false)
 return score
}
export function recommendation(history){
 let worst=1,id='ball'
 for(const [name,lesson] of Object.entries(skills)){
  const [clear,total]=tally(history,name)
  if(total&&clear/total<worst){worst=clear/total;id=lesson}
 }
 return id
}
export function tally(history,name){
 return history.reduce(([a,b],entry)=>[a+(entry[name]?.[0]||0),b+(entry[name]?.[1]||0)],[0,0])
}
export function record(s){
 if(s.recorded)return
 s.recorded=true
 const item=evidence(s)
 if(!Object.keys(item).length)return
 try{localStorage.setItem(key,JSON.stringify([...readProfile(),item].slice(-60)))}catch{s.unsaved=true}
}
export function resetProfile(){try{localStorage.removeItem(key)}catch{}}
export function coach(){
 const voice=window.speechSynthesis
 let active=false
 const stop=()=>{if(active)voice.cancel();active=false}
 function say(text){
  if(!voice)return
  stop()
  const line=new SpeechSynthesisUtterance(text)
  line.lang='en-US';line.rate=1.02;line.volume=.8
  active=true;voice.speak(line)
 }
 return {stop,say,available:!!voice,update(g,enabled){
  if(!enabled){stop();return}
  const s=g.school,e=s.event
  if(e.cue==null||e.hit)return
  if(!e.spoken){e.spoken=true;say(s.hint);return}
  if(s.time-e.cue<5||e.followup)return
  if(e.shortGap){e.followup=true;say('The gap closed. Leave more room ahead.')}
  else if(e.mark!=null&&e.mark<1.5&&e.brake!==null&&e.stopped){e.followup=true;say('You spotted the change early and stopped. Keep watching.')}
 }}
}
