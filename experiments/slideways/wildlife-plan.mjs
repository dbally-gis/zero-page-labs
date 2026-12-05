// Seeded plans keep simulation tests reproducible; the UI supplies a fresh seed per attempt.
const SPECIES=['squirrel','opossum','raccoon','duck','armadillo'];
export const DUCK_LINE_OFFSETS=[.85,1.7,4.2];
const speeds={squirrel:[6.2,1.8],raccoon:[3.4,.8],opossum:[1.8,.55],duck:[1.35,.5],armadillo:[2.45,.65]};
export function wildlifePlan(seed=1,previousSpecies){
 let value=seed>>>0;const random=()=>{value=(value+0x6D2B79F5)>>>0;let t=value;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const choices=previousSpecies?SPECIES.filter(species=>species!==previousSpecies):SPECIES;
 const species=choices[Math.floor(random()*choices.length)],direction=random()<.5?1:-1;
 const triggerX=-34+random()*20;
 const x=triggerX+26+random()*12;
 const pace=random(), hesitation=random();
 const [base,range]=speeds[species];
 const speed=base+pace*range;
 return {species,direction,triggerX,x,duckLine:species==='duck'&&random()<.55,startY:direction*-8,speed,pause:species==='raccoon'?.65+hesitation*.65:0};
}
export function wildlifeMotion(plan,elapsed){
 const t=Math.max(0,elapsed);
 let distance,bob,phase=0;
 if(plan.species==='squirrel'){
  // A short launch into a sprint. The exponential acceleration starts from rest.
  distance=plan.speed*(t-.26*(1-Math.exp(-t/.26)));
  bob=Math.abs(Math.sin(t*24))*.082*(1-Math.exp(-t/.16));
 }else if(plan.species==='raccoon'){
  const edgeTime=2/plan.speed;
  const waiting=t>=edgeTime&&t<edgeTime+plan.pause;
  const moving=t-Math.min(plan.pause,Math.max(0,t-edgeTime));
  distance=moving*plan.speed;
  bob=waiting?0:Math.abs(Math.sin(moving*15))*.045;
 }else if(plan.species==='duck'||plan.species==='armadillo'){
  const duck=plan.species==='duck';
  const cadence=2*Math.PI*(duck?1.55:2.85);
  phase=t*cadence;
  distance=plan.speed*(t-(duck?.18:.25)*Math.sin(2*phase)/(2*cadence));
  bob=(1-Math.cos(2*phase))*(duck?.008:.014);
 }else{
  const cadence=2*Math.PI*2.4;
  distance=plan.speed*(t-.64*Math.sin(t*cadence)/cadence);
  bob=(1-Math.cos(t*cadence))*.018;
 }
 return {y:plan.startY+plan.direction*distance,bob,phase};
}

export function wildlifePosition(plan,elapsed){return wildlifeMotion(plan,elapsed).y;}
