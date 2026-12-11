// Free Drive time of day. Night reuses the night-driving model (kind/weather 'night');
// golden hour and dusk only change light, sky and ambience.
export const TIMES_OF_DAY=['day','golden','dusk','night'];
const TIME_NAMES={day:'Daytime',golden:'Golden hour',dusk:'Dusk',night:'Night'};

export function timeOfDayOf(run){
 if(run?.weather==='night')return 'night';
 return TIMES_OF_DAY.includes(run?.timeOfDay)?run.timeOfDay:'day';
}

// Whether the time of day can change for these conditions (glare and fog are their own light).
export function timeOfDayAdjustable(run){return !!run&&!['glare','fog'].includes(run.kind);}

export function conditionsLabel(run){
 const time=timeOfDayOf(run);
 if(run?.surface)return `${run.surface==='ice'?'Icy roads':'Packed snow'}${time==='day'?'':' · '+TIME_NAMES[time]}`;
 if(run?.kind==='rain')return time==='day'?'Heavy rain':time==='night'?'Rain at night':`Rain at ${TIME_NAMES[time].toLowerCase()}`;
 if(run?.kind==='night')return run.severeRain?'Night · severe rain':'Night';
 if(run?.kind==='fog')return 'Fog';
 if(run?.kind==='glare')return 'Low sun glare';
 return TIME_NAMES[time];
}

export function withTimeOfDay(run,time){
 if(!TIMES_OF_DAY.includes(time))throw new Error('Unknown time of day');
 const next={...run,timeOfDay:time};
 if(time==='night'){
  next.weather='night';
  if(next.kind!=='rain'){next.kind='night';next.wipers=next.wipers??'fast';}
 }else{
  if(next.kind==='night'){next.kind=next.severeRain?'rain':null;delete next.severeRain;}
  if(next.kind==='rain')next.weather='day';else delete next.weather;
 }
 next.label=conditionsLabel(next);
 return next;
}

// Sky palettes in the same shape as the weather palettes in atmosphere.mjs.
export const TIME_SKY={
 golden:{horizon:0xf2c48e,zenith:0x5d86ab,cloud:.42,sun:.95,exposure:.96,fill:.46,direct:2.3},
 dusk:{horizon:0xd98d6c,zenith:0x2c3d60,cloud:.30,sun:.42,exposure:.80,fill:.30,direct:.75},
 goldenRain:{horizon:0xc6ab92,zenith:0x56677a,cloud:.92,sun:.12,exposure:.90,fill:.52,direct:.8},
 duskRain:{horizon:0x8f7a74,zenith:0x29364a,cloud:.95,sun:.02,exposure:.74,fill:.30,direct:.35},
};
export function timeSky(time,overcast){return time==='golden'||time==='dusk'?TIME_SKY[overcast?time+'Rain':time]:null;}

// Sun elevation in degrees; the low sun sets in the west-northwest of the practice grid.
export function sunElevation(time){return time==='golden'?11:time==='dusk'?2.5:52;}
export function sunColor(time){return time==='golden'?0xffbf7a:time==='dusk'?0xff9466:null;}

// How brightly porch, window and street lamps glow (0 day … 1 night).
export function lampGlow(time){return time==='night'?1:time==='dusk'?.75:time==='golden'?.12:0;}
