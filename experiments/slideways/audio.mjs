import {wiperReversed} from './ambience.mjs?v=atmosphere-1';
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
 let context=null,master=null,enabled=true,buffers={},loops={},loading=null,ambient=null;
 try{enabled=localStorage.getItem('slideways.sound')!=='off';}catch{}
 function label(){button.textContent=enabled?'Sound on':'Sound off';button.setAttribute('aria-pressed',String(enabled));button.dataset.audioState=context?.state||'waiting';button.dataset.loaded=String(Object.keys(buffers).length);}
 function unlock(){if(!context){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;context=new Audio();master=context.createGain();master.gain.value=enabled?.6:0;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=5;master.connect(limiter);limiter.connect(context.destination);ambient=createAmbience(context,master);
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

 function update(state,input,active,surroundings=null){if(!context)return;const speed=Math.hypot(state.vx,state.vy),slip=audioSlip(state),t=context.currentTime;ambient?.update(surroundings,speed);
 if(loops.engine){loops.engine.gain.gain.setTargetAtTime(active?.12+Math.min(speed/30,.12)+input.throttle*.08:0,t,.12);loops.engine.source.playbackRate.setTargetAtTime(.7+Math.min(speed/22,.8)+input.throttle*.2,t,.1);}
 if(loops.tires)loops.tires.gain.gain.setTargetAtTime(active?Math.min(.22,Math.max(0,slip-.12)*.35):0,t,.12);
 }
 button.addEventListener('click',()=>{unlock();enabled=!enabled;try{localStorage.setItem('slideways.sound',enabled?'on':'off');}catch{}if(master)master.gain.setTargetAtTime(enabled?.6:0,context.currentTime,.05);label();});
 document.addEventListener('pointerdown',unlock,{once:true});document.addEventListener('keydown',unlock,{once:true});label();return {unlock,play,update,clearWildlife};
}

// Synthesized surroundings: noise beds for rain, wind and road, plus scheduled birds,
// crickets and wiper thunks. Levels come from ambienceLevels() in ambience.mjs.
function createAmbience(context,out){
 const length=context.sampleRate*2,buffer=context.createBuffer(1,length,context.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
 const bus=context.createGain();bus.gain.value=1;bus.connect(out);
 function bed(...filters){
  const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.loop=true;source.loopStart=Math.random();
  let node=source;for(const [type,frequency,Q=.7] of filters){const f=context.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=Q;node.connect(f);node=f;}
  gain.gain.value=0;node.connect(gain);gain.connect(bus);source.start(0,Math.random()*1.5);return {gain,filter:node};
 }
 const beds={rain:bed(['highpass',700],['lowpass',6800],['peaking',2400,.8]),wind:bed(['bandpass',380,.6]),road:bed(['lowpass',210]),hiss:bed(['bandpass',2900,.55]),distant:bed(['lowpass',150],['lowpass',260])};
 let nextBird=0,nextCricket=0,previousAngle=null,previousDelta=0;
 function tone(frequency,start,duration,level,{to=frequency,type='sine',pan=0}={}){
  const osc=context.createOscillator(),gain=context.createGain(),panner=context.createStereoPanner();
  osc.type=type;osc.frequency.setValueAtTime(frequency,start);osc.frequency.exponentialRampToValueAtTime(to,start+duration);
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(level,start+Math.min(.012,duration/3));gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  panner.pan.value=pan;osc.connect(gain);gain.connect(panner);panner.connect(bus);osc.start(start);osc.stop(start+duration+.02);
  osc.onended=()=>{osc.disconnect();gain.disconnect();panner.disconnect();};
 }
 function thunk(start){
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=700;
  gain.gain.setValueAtTime(.16,start);gain.gain.exponentialRampToValueAtTime(.0001,start+.09);source.connect(filter);filter.connect(gain);gain.connect(bus);source.start(start,Math.random());source.stop(start+.1);
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  tone(85,start,.07,.07,{to:55});
 }
 function update(surroundings,speed){
  const t=context.currentTime,l=surroundings?.levels??{};
  for(const key of Object.keys(beds))beds[key].gain.gain.setTargetAtTime(l[key]??0,t,.35);
  beds.wind.filter.frequency.setTargetAtTime(300+Math.min(speed,35)*22,t,.3);
  if((l.birds??0)>0&&t>=nextBird){
   // A short phrase of two to five rising chirps from somewhere in the trees.
   const pan=Math.random()*1.6-.8,base=2400+Math.random()*1800,notes=2+Math.floor(Math.random()*4);
   for(let i=0;i<notes;i++)tone(base*(1+i*.04),t+.05+i*.13,.08,.018*l.birds,{to:base*1.35,pan});
   nextBird=t+1.2+Math.random()*3.4;
  }
  if((l.crickets??0)>0&&t>=nextCricket){
   for(const pan of [-.6,.5])for(let i=0;i<3;i++)tone(4300+pan*120,t+.04+i*.045+(pan>0?.31:0),.028,.007*l.crickets,{type:'triangle',pan});
   nextCricket=t+.75+Math.random()*.2;
  }
  const angle=surroundings?.wiperAngle;
  if(l.wipers&&l.wipers!=='off'&&Number.isFinite(angle)&&previousAngle!==null){const delta=angle-previousAngle;if(Math.abs(delta)>1e-4){if(wiperReversed(previousDelta,delta))thunk(t+.01);previousDelta=delta;}}
  previousAngle=Number.isFinite(angle)?angle:null;if(previousAngle===null)previousDelta=0;
 }
 return {update};
}
