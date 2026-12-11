// Ambient sound mix: pure levels so the audio graph stays a thin renderer of this table.
import {hasRain} from './driving-coach.mjs?v=night-driving-20261205';
import {timeOfDayOf} from './time-of-day.mjs?v=atmosphere-1';

// run: hazard or Free Drive conditions (may be null); world: 'suburb' | 'city' | null.
export function ambienceLevels({speed=0,active=false,run=null,world=null,practiceRain=false,outside=false}={}){
 const rain=hasRain(run)||practiceRain;
 const severe=!!run?.severeRain;
 const time=timeOfDayOf(run);
 const dark=time==='night'||time==='dusk';
 const snow=run?.surface==='snow'||run?.surface==='ice';
 const fog=run?.kind==='fog';
 const motion=active?Math.min(1,speed/30):0;
 // Inside the cabin the outside world is muffled; the chase camera hears it plainly.
 const cabin=outside?1:.55;
 return {
  rain:rain?(severe?.34:.24)*(outside?1.2:1):0,
  wind:active?.015+motion*motion*.16:0,
  road:active?motion*(rain?.05:.075):0,
  hiss:active&&rain?Math.min(1,speed/18)*.13:0,
  birds:!rain&&!snow&&!dark?(fog?.35:1)*cabin:0,
  crickets:dark&&!rain&&!snow?(time==='night'?1:.6)*cabin:0,
  distant:world?(world==='city'?.07:.035)*cabin:0,
  wipers:rain&&run?.wipers&&run.wipers!=='off'&&!outside?run.wipers:'off'
 };
}

// A wiper blade "thunks" when it reverses at the end of each sweep.
export function wiperReversed(previousDelta,delta){return previousDelta!==0&&Math.sign(delta)!==0&&Math.sign(delta)!==Math.sign(previousDelta);}
