// Deliberately illustrative coefficients, never a vehicle-specific fording limit.
export function floodEffects(depth){
 const meters=depth*.0254;
 return {meters,drag:.08+meters*1.8,gripScale:Math.max(.08,1-meters*.95),push:meters*2.2,powerLoss:depth>=12};
}
export function floodDepthLabel(inches,units='imperial'){
 const imperial=inches===12?'1 ft':inches===36?'3 ft':`${inches} in`,metric=`${(inches*2.54).toFixed(1)} cm`;
 return units==='metric'?`${metric} / ${imperial}`:`${imperial} / ${metric}`;
}
export function floodProfile(depth,vehicle='car'){
 const y=125-depth*.0254*70,pickup=vehicle==='pickup';
 return {waterY:y,waterHeight:125-y,body:pickup?'M48 91V61H139V27H225L254 61H335V91Z':'M48 96V76L91 65L131 37H225L261 69H335V96Z',glass:pickup?'M150 37H217L242 61H150Z':'M106 65L138 46H217L243 65Z'};
}
