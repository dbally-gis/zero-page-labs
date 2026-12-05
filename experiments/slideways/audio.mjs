export function audioSlip(state){const speed=Math.hypot(state.vx,state.vy);if(speed<.5)return 0;const d=Math.atan2(state.vy,state.vx)-state.heading,a=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));return Math.min(a,Math.PI-a);}
export function hazardImpactSound(kind,species){
 if(kind==='wildlife'){
  const cue=`wildlife-${species}`;
  return Object.hasOwn(wildlifeHitCues,cue)?cue:'wildlife-hit';
 }
 if(['road','tree','debris'].includes(kind))return 'debris-hit';
 return 'car-hit';
}
const wildlifeHitCues={'wildlife-hit':'critter-yell','wildlife-raccoon':'raccoon-yell','wildlife-opossum':'opossum-yell','wildlife-duck':'duck-yell','wildlife-armadillo':'armadillo-yell'};
const driverVoices=['cartoon-yell','driver-gasp','driver-whoops'];
const wildlifeVoices=[...Object.values(wildlifeHitCues),...driverVoices];
const gains={'flat':.46,'car-hit':.72,'debris-hit':.59,'cartoon-yell':.34,'driver-gasp':.34,'driver-whoops':.34,'duck-yell':.36,'armadillo-yell':.36,'critter-yell':.36,'raccoon-yell':.36,'opossum-yell':.36,pothole:.4,impact:.8};
export function createDrivingAudio(button){
 const checkWildlife=new URLSearchParams(location.search).has("check-wildlife-audio");
 const wildlifeSources=new Set();
 let nextWildlifeVoiceAt=0,driverVoiceIndex=0;
 let context=null,master=null,enabled=true,buffers={},loops={},loading=null;
 try{enabled=localStorage.getItem('slideways.sound')!=='off';}catch{}
 function label(){button.textContent=enabled?'Sound on':'Sound off';button.setAttribute('aria-pressed',String(enabled));button.dataset.audioState=context?.state||'waiting';button.dataset.loaded=String(Object.keys(buffers).length);}
 function unlock(){if(!context){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;context=new Audio();master=context.createGain();master.gain.value=enabled?.6:0;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=5;master.connect(limiter);limiter.connect(context.destination);
 loading=Promise.allSettled(['engine','tires','impact','splash','success','flat','car-hit','debris-hit',...wildlifeVoices].map(async name=>{const version=name==='cartoon-yell'||name==='critter-yell'?2:1;const r=await fetch(`./audio/${name}-v${version}.mp3`);if(!r.ok)throw new Error('Sound unavailable');buffers[name]=await context.decodeAudioData(await r.arrayBuffer());})).then(()=>{for(const name of ['engine','tires'])if(buffers[name]){const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffers[name];source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(master);source.start();loops[name]={source,gain};}label();});}
 context.resume().then(label).catch(()=>{});label();}
 function play(name,delay=0){if(!context||!enabled)return;
 const critter=wildlifeHitCues[name];
 if(critter){
  const cue=buffers[critter]?critter:'critter-yell';
  const delay=Math.max(0,nextWildlifeVoiceAt-context.currentTime);
  const driverDelay=delay+(buffers[cue]?buffers[cue].duration+.12:0);
  play(cue,delay);
  const available=driverVoices.filter(voice=>buffers[voice]);
  const driver=available[driverVoiceIndex%available.length];
  if(driver){
   play(driver,driverDelay);
   driverVoiceIndex++;
  }
  nextWildlifeVoiceAt=context.currentTime+driverDelay+(buffers[driver]?.duration??0);
  return;
 }
 const buffer=buffers[name]??(['pothole','car-hit','debris-hit'].includes(name)?buffers.impact:null);if(!buffer)return;
 const s=context.createBufferSource(),g=context.createGain();s.buffer=buffer;g.gain.value=gains[name]??.55;
 if(name==='pothole'){const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=430;s.connect(filter);filter.connect(g);g.connect(master);s.start(context.currentTime+delay);s.onended=()=>{s.disconnect();filter.disconnect();g.disconnect();};return;}s.connect(g);g.connect(master);
 const startTime=context.currentTime+delay;
 s.start(startTime);
 if(wildlifeVoices.includes(name))wildlifeSources.add(s);
 s.onended=()=>{
  const completedWildlifeVoice=wildlifeSources.delete(s);
  if(checkWildlife&&completedWildlifeVoice){
   console.info('Slideways wildlife playback completed',name,startTime,buffer.duration);
  }
  s.disconnect();g.disconnect();
 };}

 function clearWildlife(){
  for(const source of wildlifeSources)source.stop();
  wildlifeSources.clear();
  nextWildlifeVoiceAt=0;
 }

 function update(state,input,active){if(!context)return;const speed=Math.hypot(state.vx,state.vy),slip=audioSlip(state),t=context.currentTime;
 if(loops.engine){loops.engine.gain.gain.setTargetAtTime(active?.12+Math.min(speed/30,.12)+input.throttle*.08:0,t,.12);loops.engine.source.playbackRate.setTargetAtTime(.7+Math.min(speed/22,.8)+input.throttle*.2,t,.1);}
 if(loops.tires)loops.tires.gain.gain.setTargetAtTime(active?Math.min(.22,Math.max(0,slip-.12)*.35):0,t,.12);
 }
 button.addEventListener('click',()=>{unlock();enabled=!enabled;try{localStorage.setItem('slideways.sound',enabled?'on':'off');}catch{}if(master)master.gain.setTargetAtTime(enabled?.6:0,context.currentTime,.05);label();});
 document.addEventListener('pointerdown',unlock,{once:true});document.addEventListener('keydown',unlock,{once:true});label();return {unlock,play,update,clearWildlife};
}
