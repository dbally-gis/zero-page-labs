// Pure tournament ledger. Each completed event contributes exactly once.
export const KEY='zpl-tournament-v1';
export const EVENTS=[
 {id:'westminster-tilt',name:'Westminster Tilt',min:-8,max:7},
 {id:'ring-run',name:'Ring Run',min:0,max:2400},
 {id:'quintain',name:'The Quintain',min:0,max:150}
];
export function newTournament(id){if(typeof id!=='string'||!/^[-a-zA-Z0-9]{8,80}$/.test(id))throw new Error('Invalid tournament id');return {version:1,id,scores:[]};}
export function validate(value){
 if(!value||value.version!==1||!Array.isArray(value.scores)||value.scores.length>3)return null;
 try{const run=newTournament(value.id);for(const [i,entry] of value.scores.entries()){
  const event=EVENTS[i];if(entry?.id!==event.id||!Number.isInteger(entry.score)||entry.score<event.min||entry.score>event.max)return null;
  run.scores.push({id:event.id,score:entry.score});
 }return run;}catch{return null;}
}
export function total(run){return run.scores.reduce((sum,result)=>sum+result.score,0);}
export function eventURL(run){const next=EVENTS[run.scores.length];return next?`/experiments/${next.id}/?tournament=${encodeURIComponent(run.id)}`:'/tournament/#tournament-mode';}
export function record(run,token,eventId,score){
 const clean=validate(run);if(!clean)throw new Error('Invalid tournament');
 const expected=EVENTS[clean.scores.length];
 if(token!==clean.id||expected?.id!==eventId)return {run:clean,accepted:false};
 if(!Number.isInteger(score)||score<expected.min||score>expected.max)throw new Error('Invalid event score');
 clean.scores.push({id:eventId,score});return {run:clean,accepted:true};
}
export function read(storage){const raw=storage.getItem(KEY);if(!raw)return null;try{return validate(JSON.parse(raw));}catch{return null;}}
export function write(storage,run){const clean=validate(run);if(!clean)throw new Error('Invalid tournament');storage.setItem(KEY,JSON.stringify(clean));return clean;}
