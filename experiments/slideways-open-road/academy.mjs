import {relative,plan,places} from './network.mjs'

export const courses=[
 ['Foundations','wheels','tail','wet'],
 ['Observation','shoulder','blind','merge'],
 ['Neighborhoods','ball','loading','leash','escape','returner','fawn'],
 ['Intersections','stop','circle','arrow','courtesy','train'],
 ['Highway','ripple','freight','gps','passing'],
 ['Other drivers','text','weave','fatigue','rage','passenger'],
 ['Bad conditions','spray','descent','mist','snow','dusk'],
 ['Emergencies','tire','engine','rescue','sirens'],
 ['Advanced defense','missing','tailstop','double','door'],
 ['Independent driving','final']
]
export function nextStudy(history,ids){
 const counts=new Map(ids.map(id=>[id,{count:0,clear:0,late:0}]))
 for(const session of history)for(const obs of session.attempts||[]){
  const n=counts.get(obs.id)
  if(n){n.count++;n.clear+=Number(obs.clear);n.late+=Number(obs.late)}
 }
 let choice,priority=-1,complete=0,reason=''
 for(const [id,n] of counts){
  if(n.clear)complete++
  const score=!n.count?2:!n.clear?3:1-n.clear/n.count+n.late/n.count
  if(score>priority){
   choice=id;priority=score
   reason=!n.count?'New encounter':n.late>=2?n.late+' late brake inputs in '+n.count+' attempts':!n.clear?'Review before moving on':'Practice another variation'
  }
 }
 return {choice,complete,reason}
}
export function scan(g,input){
 const s=g.school
 const side=Math.abs(input.look||0)>1.35?Math.sign(input.look):0
 if(side&&side!==s.looking){
  const field=side<0?'left':'right'
  s[field]=(s[field]||0)+1
  if(s.event)s.event[field]=(s.event[field]||0)+1
 }
 if(input.mirror&&!s.inMirror){
  s.mirrors=(s.mirrors||0)+1
  if(s.event)s.event.mirrors=(s.event.mirrors||0)+1
 }
 s.looking=side;s.inMirror=!!input.mirror
 g.life.look=input.look||0;g.life.check=!!input.mirror
}
// Derive the question from a saved frame. Never infer eye direction from the keys.
export function question(frame,id){
 const actors=frame.actors||[]
 if(id==='shoulder'||id==='merge'){
  const rider=actors.find(a=>a.type==='motorcycle')
  if(!rider)return
  const r=relative(frame,rider)
  return {prompt:'Where was the motorcycle relative to your seat?',options:['Ahead','Alongside','Behind'],answer:r.ahead>2.4?0:r.ahead< -2.4?2:1,
   detail:Math.round(Math.abs(r.side)*3.281)+' ft to your '+(r.side<0?'left':'right')+' · '+Math.round(Math.abs(r.ahead)*3.281)+' ft '+(r.ahead<0?'behind':'ahead'),target:rider}
 }
 const rear=actors.find(a=>a.secondary&&a.type==='car'&&relative(frame,a).ahead<0)
 if(id==='tailstop'&&rear?.paint){
  const index=[0x2068d8,0xef4136,0xf4ce3b].indexOf(rear.paint)
  return {prompt:'What color was the car behind you?',options:['Blue','Red','Yellow'],answer:index,detail:'The rear car was '+['blue','red','yellow'][index]+'.',target:rear}
 }
 const sign=actors.find(a=>a.type==='limit')
 if(sign)return {prompt:'What number was on the roadside sign?',options:['35','45','55'],answer:sign.speed===45?1:2,detail:'The sign read '+sign.speed+'.',target:sign}
 const rider=actors.find(a=>a.glance)
 if(rider)return {prompt:'Which way did the cyclist turn their head?',options:['Left','Right'],answer:rider.glance<0?0:1,detail:'Watch the rider near the opening door in the replay.',target:rider}
 if(id==='tailstop'&&rear)return {prompt:'What was behind you?',options:['A motorcycle','A following car','An empty road'],answer:1,detail:'The following car was '+Math.round(-relative(frame,rear).ahead*3.281)+' ft behind your seat.',target:rear}
 if(id==='blind'||id==='rage'){
  const adjacent=frame.cars.find(a=>!a.background&&Math.abs(relative(frame,a).side)>2)
  if(adjacent){
   const side=relative(frame,adjacent).side
   return {prompt:'Which side had a vehicle in the adjacent lane?',options:['Left','Right'],answer:side<0?0:1,detail:'The adjacent car was on your '+(side<0?'left.':'right.'),target:{...adjacent,type:'car'}}
  }
 }
 const lead=actors.find(a=>a.type==='car'&&a.tall)||actors.find(a=>['ball','dog','squirrel','deer'].includes(a.type))
 if(!lead)return
 const r=relative(frame,lead)
 return {prompt:'Which side of your car was the '+(lead.tall?'parked vehicle':lead.type)+' on?',options:['Left','Right'],answer:r.side<0?0:1,detail:'The recorded scene shows it '+Math.round(Math.abs(r.side)*3.281)+' ft from your centerline.',target:lead}
}
export function quizCheck(s){
 const e=s.event
 if(s.mode!=='instruction'||s.done||!e||e.hit||e.asked||e.cue==null||s.time-e.cue<.82)return
 e.asked=true
 const frame=s.frames.at(-1)
 const q=question(frame,e.id)
 if(q)return {...q,frame}
}
export function lineOfSight(frame){
 const actors=frame.actors||[]
 const target=actors.find(a=>a.secondary)||actors.find(a=>a.observe)||actors.find(a=>['child','person','bike','dog','deer'].includes(a.type))
 if(!target)return
 const r=relative(frame,target),distance=Math.hypot(r.ahead,r.side)
 if(distance<.01)return
 let blocker
 for(const a of [...actors,...frame.cars]){
  if(a===target||a.type&&a.type!=='car')continue
  const b=relative(frame,a),along=(b.ahead*r.ahead+b.side*r.side)/distance
  if(along<=0||along>=distance)continue
  const across=Math.abs(b.side*r.ahead-b.ahead*r.side)/distance
  const angle=a.h-frame.h-Math.atan2(r.side,r.ahead)
  if(across<Math.abs(Math.cos(angle))*.96+Math.abs(Math.sin(angle))*2.2){blocker=a;break}
 }
 return {target,blocker,front:r.ahead>0&&Math.abs(Math.atan2(r.side,r.ahead))<.83}
}
export function routeStep(g,dt){
 const s=g.school,place=places[s.route[s.visits]]
 if(!place){s.direction='Continue on a route of your choice';return}
 const here=g.edge===place.road&&Math.abs(g.u-place.s)<13
 s.wait=here&&Math.abs(g.v)<.45?(s.wait||0)+dt:0
 if(s.wait>=1.15){
  s.visits++;s.wait=0;s.direction='Stop complete · '+place.name;s.spokenRoute=''
  return
 }
 if(s.time<(s.routeUpdate||0))return
 s.routeUpdate=s.time+.25
 const nav=plan({edge:g.edge,u:g.u,pin:place.id})
 const nearby=nav.junction<115
 s.direction=here?'Stop briefly at '+place.name:!nav.path.length?'Stop at '+place.name+' · '+Math.max(0,Math.round(nav.distance*3.281))+' ft':
  nearby?nav.turn+' onto '+nav.next.road.name:'Continue on '+nav.e.road.name+' toward '+place.name
 const phrase=here||!nav.path.length?'Stop at '+place.name:s.direction
 if(s.spokenRoute!==phrase){
  s.spokenRoute=phrase;s.announcement=phrase
 }
}
