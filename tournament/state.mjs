import {validTarget} from './challenge.mjs';
// Pure tournament ledger. Each completed event contributes exactly once.
export const KEY='zpl-tournament-v2';
export const EVENTS=[
 {id:'westminster-tilt',name:'Westminster Tilt',min:-8,max:7,target:6},
 {id:'ring-run',name:'Ring Run',min:0,max:2400,target:1200,knee:100},
 {id:'quintain',name:'The Quintain',min:0,max:150,target:150}
];
export function newTournament(id,challenge){if(typeof id!=='string'||!/^[-a-zA-Z0-9]{8,80}$/.test(id))throw new Error('Invalid tournament id');if(challenge!==undefined&&!validTarget(challenge))throw new Error('Invalid challenge target');return {version:2,id,scores:[],...(challenge===undefined?{}:{challenge})};}
export function validate(value){
 if(!value||value.version!==2||!Array.isArray(value.scores)||value.scores.length>3)return null;
 try{const run=newTournament(value.id,value.challenge);for(const [i,entry] of value.scores.entries()){
  const event=EVENTS[i];if(entry?.id!==event.id||!Number.isInteger(entry.score)||entry.score<event.min||entry.score>event.max||typeof entry.unhorsed!=='boolean'||(entry.unhorsed&&i!==0))return null;
  run.scores.push({id:event.id,score:entry.score,unhorsed:entry.unhorsed===true});
 }return run;}catch{return null;}
}
export function contribution(result){
 const event=EVENTS.find(e=>e.id===result.id);
 if(!event)throw new Error('Unknown event');
 if(event.id==='westminster-tilt'&&result.unhorsed)return 100;
 // A realistic Ring Run earns useful points before streak multipliers take off.
 if(event.knee){
  const score=Math.max(0,result.score);
  const points=score<=event.knee?50*score/event.knee:50+50*(score-event.knee)/(event.target-event.knee);
  return Math.round(Math.min(100,points));
 }
 return Math.round(Math.max(0,Math.min(1,result.score/event.target))*100);
}
export function total(run){return run.scores.reduce((sum,result)=>sum+contribution(result),0);}
export function rawLabel(result){return `${result.score} ${result.id==='westminster-tilt'?(Math.abs(result.score)===1?'spear point':'spear points'):'game points'}${result.unhorsed?' · unhorsing':''}`;}
export function eventURL(run){const next=EVENTS[run.scores.length];return next?`/experiments/${next.id}/?tournament=${encodeURIComponent(run.id)}`:'/tournament/#tournament-mode';}
export function record(run,token,eventId,score,details={}){
 const clean=validate(run);if(!clean)throw new Error('Invalid tournament');
 const expected=EVENTS[clean.scores.length];
 if(token!==clean.id||expected?.id!==eventId)return {run:clean,accepted:false};
 if(!Number.isInteger(score)||score<expected.min||score>expected.max)throw new Error('Invalid event score');
 if((details.unhorsed!==undefined&&typeof details.unhorsed!=='boolean')||(details.unhorsed&&eventId!=='westminster-tilt'))throw new Error('Invalid unhorsing result');
 clean.scores.push({id:eventId,score,unhorsed:details.unhorsed===true});return {run:clean,accepted:true};
}
export function read(storage){const raw=storage.getItem(KEY);if(!raw)return null;try{return validate(JSON.parse(raw));}catch{return null;}}
export function write(storage,run){const clean=validate(run);if(!clean)throw new Error('Invalid tournament');storage.setItem(KEY,JSON.stringify(clean));return clean;}
