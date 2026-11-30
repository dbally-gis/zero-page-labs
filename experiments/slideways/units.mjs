export const unitSystem=value=>value==='metric'?'metric':'imperial';
export const speedUnit=system=>unitSystem(system)==='metric'?'km/h':'mph';
export function speedValue(metersPerSecond,system){return metersPerSecond*(unitSystem(system)==='metric'?3.6:2.2369362920544);}
export function formatSpeed(metersPerSecond,system){return `${Math.round(speedValue(metersPerSecond,system))} ${speedUnit(system)}`;}
export function formatDistance(meters,system){return `${(meters*(unitSystem(system)==='metric'?1:3.2808398950131)).toFixed(1)} ${unitSystem(system)==='metric'?'m':'ft'}`;}
export function formatBrakeEnergy(joules,system){
  if(unitSystem(system)==='metric')return `${(joules/1000).toFixed(0)} kJ`;
  return `${new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(joules*.73756214927727)} ft·lb`;
}
