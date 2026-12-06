// Decision models, not calibrated optical or floodwater vehicle physics.
export const FLOOD_DEPTHS=[1,6,12,36];
export function floodDescription(inches){
 if(!FLOOD_DEPTHS.includes(inches))throw new Error('Unknown water depth');
 return inches===1?'1 inch: shallow-looking water can hide potholes, debris or a damaged road. Water between tire and pavement can reduce grip; hydroplaning depends on speed, tires and water, not depth alone.':inches===6?'6 inches: water may reach vulnerable components on some cars. Splash and water ingestion can disable a vehicle. Ground clearance and intake height vary; this is not a crossing limit.':inches===12?'1 foot: NOAA warns that 12 inches of moving water can carry away a car. Buoyancy reduces tire contact and current pushes sideways. A car can become uncontrollable.':'3 feet: this is a life-threatening flood depth, well beyond levels at which floodwater can carry away cars and trucks. More ground clearance or 4WD does not prevent flotation or washout.';
}
export function floodFeedback(action,inches,moving=false){
 floodDescription(inches);
 return action==='avoid'?{passed:true,text:'Good decision: stop before the water and choose another route. Do not drive around flood barriers. The visible depth does not establish a safe crossing.'}:{passed:false,text:`Try again: do not enter floodwater.${moving?' Moving water adds sideways force and can sweep vehicles away.':' Water that looks still can conceal current or a washed-out road.'} Turn around before reaching it; no selected depth earns a safe-to-cross result.`};
}
export function fogFeedback(action,lights,slowed=false){
 if(action==='go')return {passed:false,text:'The signal is red. Keep your distance and stop before it; poor visibility is a reason to slow earlier, not continue through.'};
 if(action==='slow')return {passed:false,text:'Good first step: easing off gives more time and space. The red signal still requires a stop. Choose low beams so you can see and other drivers can see your lights.'};
 if(lights!=='low')return {passed:false,text:`Stopping for red was right. ${lights==='high'?'High beams reflect back in fog and can make it harder to see.':'With lights off, other drivers may have difficulty seeing you.'} Select low beam, then repeat the stop.`};
 return {passed:true,text:`You chose low beams and a stop before red.${slowed?' You also allowed extra time and space by easing off first.':' Next time, ease off early to allow more time and following distance.'} In real fog, keep enough space to stop within the road you can see; do not follow taillights blindly.`};
}
export function mountHazardLessons({onOpen,getUnits}){
 const $=id=>document.getElementById(id);let slowed=false,finished=false;
 const feedback=(id,r)=>{$(id).textContent=r.text;$(id).dataset.result=r.passed?'passed':'retry';};
 function render(){
  const metric=getUnits()==='metric',kind=$('hazard-kind').value;
  $('fog-lab').hidden=kind!=='fog';$('flood-lab').hidden=kind!=='flood';$('fog-config').hidden=kind!=='fog';$('flood-config').hidden=kind!=='flood';$('hazard-kind-note').textContent=kind==='night'?'Compare a dry night with severe rain and oncoming high beams. The switches stay available while you drive.':kind==='road'?'Each new run places construction debris, a pothole, or a loose object in your lane. Slow early and stop with room. Retry repeats the encounter.':kind==='tree'?'A tree falls across the road as you approach. Lift off and brake while keeping the car in its lane.':kind==='debris'?'Branches block the lane ahead. Spot the obstruction and stop with room.':kind==='wildlife'?'Stay in your lane and slow for animals. Crossings get closer together as you continue.':'';
  $('weather-config').hidden=!['rain','glare'].includes(kind);$('weather-time').parentElement.hidden=kind!=='rain';$('rain-wipers').parentElement.hidden=kind!=='rain';$('sun-visor').parentElement.hidden=kind!=='glare';if(['rain','glare'].includes(kind))$('hazard-kind-note').textContent=kind==='rain'?'Wipers clear the windshield; spray remains. Wet grip is separate. Stop behind the queue or use the marked refuge if you cannot see safely.':'Low sun can hide entering traffic. Leave space, slow early and compare the visor. Use the marked refuge if you cannot see safely.';
  const lights=$('fog-lights').value,dense=$('fog-density').value==='dense',following=$('fog-view').value==='following';
  $('fog-veil').setAttribute('opacity',dense?(lights==='high'?.83:.65):lights==='high'?.6:.28);
  $('fog-signal').setAttribute('opacity',following?0:dense?.38:1);
  $('fog-car').setAttribute('opacity',following&&lights==='off'?.25:1);
  $('fog-tail').setAttribute('opacity',following&&lights==='off'?0:1);
  $('fog-view-label').textContent=following?'FOLLOWING DRIVER SEES YOUR CAR':'YOUR WINDSHIELD · CAR AHEAD';
  $('fog-reading').textContent=`Illustrative visibility: ${metric?(dense?'30 m':'100 m'):(dense?'100 ft':'330 ft')}. Red signal ahead. ${slowed?'You chose to slow and leave more space.':'Allow more time to detect the car and signal.'}`;
  $('fog-light-note').textContent=lights==='low'?'Low beam: headlights and taillights help others see you. Check your vehicle: daytime running lights may not turn on rear lights.':lights==='high'?'High beam: light scattered back by fog can reduce what you see ahead. Switch to low beam.':'Lights off: your car is harder to see. Use low-beam headlights, including in daylight fog.';
  const inches=Number($('flood-depth').value),cm=inches*2.54,label=metric?`${cm.toFixed(1)} cm / ${inches} in`:`${inches===12?'1 ft':inches===36?'3 ft':`${inches} in`} / ${cm.toFixed(1)} cm`;
  // 70 SVG units per meter; vehicle silhouettes are illustrative, not a fording specification.
  const y=210-inches*.0254*70,pickup=$('flood-vehicle').value==='pickup';
  $('flood-water').setAttribute('y',y);$('flood-water').setAttribute('height',210-y);$('flood-line').setAttribute('d',`M40 ${y}H590`);$('flood-depth-line').setAttribute('d',`M620 210V${y}`);$('flood-depth-label').textContent=label;
  $('flood-car').setAttribute('transform',pickup?'translate(-26 -21) scale(1.08 1.1)':'');
  $('flood-body-shape').setAttribute('d',pickup?'M150 182V132H229V96H345L387 132H452L473 182Z':'M150 182V149L200 138L239 98H342L391 139H452L473 182Z');
  $('flood-glass-shape').setAttribute('d',pickup?'M240 106H281V132H240ZM293 106H339L371 132H293Z':'M213 137L246 108H284V137ZM295 108H337L373 137H295Z');$('flood-bed-detail').style.display=pickup?'':'none';
  $('flood-flow').textContent=$('flood-current').value==='moving'?'→ → CURRENT ACROSS THE ROAD → →':'APPEARS STILL · HIDDEN CONDITIONS UNKNOWN';
  $('flood-reading').textContent=`${pickup?'Pickup':'Passenger car'} · Water depth ${label}`;$('flood-impact').textContent=floodDescription(inches);
 }
 function resetFog(){slowed=false;finished=false;$('fog-feedback').textContent='Choose an action. These are decision exercises, not a measured night-vision simulation.';$('fog-feedback').removeAttribute('data-result');render();}
 $('hazard-open').addEventListener('click',()=>{onOpen();$('hazard-panel').hidden=false;render();$('hazard-panel').scrollIntoView({block:'start'});});
 $('hazard-close').addEventListener('click',()=>{$('hazard-panel').hidden=true;$('scenario-browse').focus({preventScroll:true});});
 $('hazard-kind').addEventListener('change',()=>{resetFog();$('flood-feedback').textContent='What would you do at this flooded road?';$('flood-feedback').removeAttribute('data-result');});
 $('fog-view').addEventListener('change',render);
 for(const id of ['fog-density','fog-lights'])$(id).addEventListener('change',()=>{if(finished)resetFog();else render();});
 for(const id of ['flood-depth','flood-vehicle','flood-current'])$(id).addEventListener('change',()=>{$('flood-feedback').textContent='What would you do at this flooded road?';$('flood-feedback').removeAttribute('data-result');render();});
 $('units').addEventListener('change',render);
 document.querySelectorAll('[data-fog-action]').forEach(b=>b.addEventListener('click',()=>{const action=b.dataset.fogAction;const r=fogFeedback(action,$('fog-lights').value,slowed);if(action==='slow')slowed=true;finished=r.passed;feedback('fog-feedback',r);render();}));
 document.querySelectorAll('[data-flood-action]').forEach(b=>b.addEventListener('click',()=>feedback('flood-feedback',floodFeedback(b.dataset.floodAction,Number($('flood-depth').value),$('flood-current').value==='moving'))));
 $('fog-retry').addEventListener('click',resetFog);render();
}
