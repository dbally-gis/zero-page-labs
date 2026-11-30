import {floodEffects,floodDepthLabel,floodProfile} from './flood-effects.mjs?v=technique-20261130';
import {formatSpeed,formatDistance} from './units.mjs?v=technique-20261130';
export function renderFloodView(run,state,units){
 const $=id=>document.getElementById(id),panel=$('flood-live');panel.hidden=run?.kind!=='flood';if(panel.hidden)return;
 const p=floodProfile(run.depth,run.vehicle),e=floodEffects(run.depth),wet=run.entered;
 $('flood-live-depth').textContent=floodDepthLabel(run.depth,units);
 $('flood-live-water').setAttribute('y',p.waterY);$('flood-live-water').setAttribute('height',p.waterHeight);
 $('flood-live-line').setAttribute('d',`M20 ${p.waterY}H360`);
 $('flood-live-body').setAttribute('d',p.body);$('flood-live-glass').setAttribute('d',p.glass);
 $('flood-live-stage').textContent=wet?'WATER CONTACT':'DEPTH PREVIEW · STOP BEFORE WATER';panel.dataset.wet=String(wet);
 $('flood-live-speed').textContent=wet?`${formatSpeed(run.entrySpeed??0,units)} → ${formatSpeed(Math.hypot(state.vx,state.vy),units)}`:'Not in water';
 $('flood-live-drag').textContent=wet?e.drag<.2?'Light resistance':e.drag<.8?'Increased resistance':'Strong resistance':'Water resists forward motion';
 $('flood-live-grip').textContent=wet?e.gripScale<.5?'Much less tire force':e.gripScale<.9?'Reduced tire force':'Slight tire-force reduction':'Deeper water reduces tire hold';
 $('flood-live-current').textContent=run.current==='moving'?wet?`${formatDistance(Math.abs(state.y-run.entryY),units)} sideways since entry`:'Moving across the road':'No current added in this example';
 $('flood-live-power').textContent=wet&&e.powerLoss?'Power loss illustrated · throttle cannot drive the car':'Hidden road damage and vehicle limits remain unknown';
}
