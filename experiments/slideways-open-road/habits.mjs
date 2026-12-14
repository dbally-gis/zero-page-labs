// Keep only recent outcomes, never a route or a replay.
export const skills={
 crossing:['Crossings','Check the gaps beside parked cars. Leave time for someone else to follow.','chain-crossing hidden delivery ball tailstop loading escape'],
 animals:['Unpredictable animals','Ease off at the first movement. Check the verge for a second animal.','chain-animals duck trailing squirrel deer dog leash returner undercar opossum raccoon cow armadillo blackbirds'],
 space:['Space around traffic','Open a gap before a vehicle pulls out or drifts into your lane.','chain-space wheels door rider glance weave merge ripple brake reverse freight'],
 debris:['Road surface','Look past the vehicle ahead for debris or a change in grip.','chain-debris tire cargo nails tree ladder branch pot water ice cart']
}
export const skillFor=id=>Object.keys(skills).find(k=>skills[k][2].split(' ').includes(id))
export const profileKey='open-road.coach.1'
// One observation per scene. Recognizing a cue does not erase a contact.
export function lessonOutcome(id,correct,summary){
 const result=summary.contact?'contact':summary.gap<1.1?'close':correct?'clear':'miss'
 return {skill:skillFor(id),result}
}
export function historyOf(raw){
 try{
  const list=JSON.parse(raw)
  return list.filter(x=>x&&Object.hasOwn(skills,x.skill)&&['contact','close','miss','clear'].includes(x.result)).slice(-24)
 }catch{return []}
}
export function priority(list){
 let best
 for(const skill of Object.keys(skills)){
  const recent=list.filter(x=>x.skill===skill).slice(-6)
  const errors=recent.filter(x=>x.result!=='clear').length
  const score=recent.reduce((n,x)=>Math.max(0,n+(x.result==='clear'?-1:x.result==='contact'?2:1)),0)
  if(errors>=2&&score>0&&score>(best?.score||0))best={skill,score,errors,count:recent.length}
 }
 return best
}
export function guidedPick(ids,roll,focus){
 const review=focus?ids.filter(id=>skillFor(id)===focus):[]
 if(!review.length)return ids[Math.floor(roll*ids.length)]
 // Keep half the draws unrestricted. Existing road, weather and recency filters win.
 const picks=roll<.5?review:ids
 return picks[Math.floor((roll*2%1)*picks.length)]
}
