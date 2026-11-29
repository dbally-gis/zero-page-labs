import {validate,total} from './state.mjs';
// Scope records to this scoring curve; a future scoring season can retain this key.
export const BEST_KEY='zpl-tournament-best-practical-v1';
export function validateBest(value){
 if(value?.version!==1)return null;
 const run=validate(value.run);
 if(!run||run.scores.length!==3)return null;
 const previous=value.previous;
 if(previous!==null&&(!Number.isInteger(previous)||previous<0||previous>=total(run)))return null;
 return {version:1,run,previous};
}
export function readBest(storage){
 const raw=storage.getItem(BEST_KEY);if(!raw)return null;
 try{return validateBest(JSON.parse(raw));}catch{return null;}
}
export function updateBest(storage,run){
 const best=readBest(storage),clean=validate(run);
 if(!clean||clean.scores.length!==3)return {best,changed:false};
 if(best&&total(clean)<=total(best.run))return {best,changed:false};
 const next={version:1,run:clean,previous:best?total(best.run):null};
 storage.setItem(BEST_KEY,JSON.stringify(next));return {best:next,changed:true};
}
export function bestMessage(best,run){
 const clean=validate(run);if(!clean||clean.scores.length!==3||!best)return '';
 if(best.run.id===clean.id)return best.previous===null?'Your first tournament best!':`New personal best! +${total(clean)-best.previous} points`;
 return total(clean)===total(best.run)?'Personal best matched.':`${total(best.run)-total(clean)} points from your personal best.`;
}
