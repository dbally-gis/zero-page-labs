// Seeded plans keep simulation tests reproducible; the UI supplies a fresh seed per attempt.
const SPECIES=['squirrel','opossum','raccoon'];
export function wildlifePlan(seed=1,previousSpecies){
 let value=seed>>>0;const random=()=>{value=(value+0x6D2B79F5)>>>0;let t=value;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const choices=previousSpecies?SPECIES.filter(species=>species!==previousSpecies):SPECIES;
 const species=choices[Math.floor(random()*choices.length)],direction=random()<.5?1:-1;
 const triggerX=-34+random()*20;
 return {species,direction,triggerX,x:triggerX+26+random()*12,startY:direction*-8,speed:species==='opossum'?2.4+random():3.4+random()*1.5,pause:random()<.4?.2+random()*.35:0};
}
export function wildlifePosition(plan,elapsed){
 const edgeTime=2/plan.speed,travel=Math.max(0,elapsed)-Math.min(plan.pause,Math.max(0,elapsed-edgeTime));
 return plan.startY+plan.direction*travel*plan.speed;
}
