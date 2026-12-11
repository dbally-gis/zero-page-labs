// Night highway mode: the dialog, controls, sound and the end-of-drive report.
import {createDrive,step,toggleBeams,toggleCruise,summary,laneState,DURATIONS,DIP_GAP,BEAM_REACH} from './night-highway.mjs?v=vigil-20261209';
import {drawNightHighway} from './night-highway-view.mjs?v=vigil-20261209';

const fmt=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

function createSound(){
 let ctx=null,nodes=null;
 function start(){
  if(ctx){ctx.resume();return;}
  try{ctx=new AudioContext();}catch{return;}
  const out=ctx.createGain();out.gain.value=.5;out.connect(ctx.destination);
  const engine=ctx.createOscillator(),engine2=ctx.createOscillator(),lp=ctx.createBiquadFilter(),eg=ctx.createGain();
  engine.type='sawtooth';engine2.type='sine';lp.type='lowpass';lp.frequency.value=180;eg.gain.value=.05;
  engine.connect(lp);engine2.connect(lp);lp.connect(eg);eg.connect(out);
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);let last=0;
  for(let i=0;i<data.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;data[i]=last*3.5;}
  const road=ctx.createBufferSource(),rf=ctx.createBiquadFilter(),rg=ctx.createGain();road.buffer=buffer;road.loop=true;rf.type='lowpass';rf.frequency.value=420;rg.gain.value=.0;
  road.connect(rf);rf.connect(rg);rg.connect(out);
  const rumble=ctx.createOscillator(),ug=ctx.createGain();rumble.type='square';rumble.frequency.value=31;ug.gain.value=0;rumble.connect(ug);ug.connect(out);
  const whoosh=ctx.createBufferSource(),wf=ctx.createBiquadFilter(),wg=ctx.createGain();whoosh.buffer=buffer;whoosh.loop=true;wf.type='bandpass';wf.frequency.value=900;wg.gain.value=0;whoosh.connect(wf);wf.connect(wg);wg.connect(out);
  for(const n of [engine,engine2,road,rumble,whoosh])n.start();
  nodes={engine,engine2,rg,ug,wg,buffer,out};
 }
 return {start,
  update(d,on){if(!ctx||!nodes)return;const t=ctx.currentTime,v=on?d.v:0;
   nodes.engine.frequency.setTargetAtTime(30+v*1.6,t,.2);nodes.engine2.frequency.setTargetAtTime(15+v*.8,t,.2);
   nodes.rg.gain.setTargetAtTime(on?.035+v*.0022:0,t,.15);
   nodes.ug.gain.setTargetAtTime(on&&laneState(d.y)==='edge'&&v>3?.07:0,t,.03);
   const near=on?Math.min(...d.cars.map(c=>Math.abs(c.s-d.s)),999):999;nodes.wg.gain.setTargetAtTime(near<40?.18*(1-near/40):0,t,.05);},
  thump(){if(!ctx||!nodes)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=nodes.buffer;g.gain.setValueAtTime(.9,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.35);s.connect(g);g.connect(nodes.out);s.start();s.stop(ctx.currentTime+.4);},
  stop(){ctx?.suspend();},
  get on(){return !!ctx;}};
}

export function mountNightHighway({onFreeDrive}={}){
 const $=id=>document.getElementById('nh-'+id),dialog=document.getElementById('night-highway'),canvas=$('view'),ctx=canvas.getContext('2d');
 let drive=null,running=false,paused=false,frame=0,last=0,acc=0,flash=0,shake=0,soundOn=true,pointer=null;
 const held=new Set(),sound=createSound();
 const input=()=>({throttle:held.has('up')?1:0,brake:held.has('down')?1:0,steer:pointer!==null?pointer.steer:(held.has('left')?1:0)-(held.has('right')?1:0)});
 const status=t=>{$('status').textContent=t;};
 function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(w&&h&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h;}}
 function paint(){resize();drawNightHighway(ctx,canvas.width,canvas.height,drive??createDrive({seed:1,minutes:5}),{shake,flash});}
 function start(){
  const minutes=Number($('length').value);drive=createDrive({seed:(Math.random()*2**31)>>>0,minutes});
  $('intro').hidden=true;$('report').hidden=true;$('stage').hidden=false;$('controls').hidden=false;$('pause').textContent='Pause';
  running=true;paused=false;held.clear();pointer=null;last=performance.now();acc=0;dialog.classList.add('nh-driving');
  if(soundOn)sound.start();
  status(`${minutes}-minute drive. Cruise is set at 65 mph. Keep your lane and stay ready.`);
  canvas.focus({preventScroll:true});cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);
 }
 function pause(on=!paused){if(!running)return;paused=on;held.clear();pointer=null;$('pause').textContent=paused?'Resume':'Pause';$('paused').hidden=!paused;if(paused){sound.update(drive,false);status('Paused. The clock has stopped.');}else{last=performance.now();status('Driving.');canvas.focus({preventScroll:true});}}
 function tick(now){
  frame=requestAnimationFrame(tick);
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(running&&!paused){acc+=dt;
   while(acc>=1/120){acc-=1/120;for(const e of step(drive,input(),1/120)){
    if(e.type==='hit'){flash=1;sound.thump();}
    if(e.type==='end'){finish();break;}}
    if(!running)break;}
   shake=laneState(drive.y)==='edge'&&drive.v>3?(Math.random()-.5)*3:0;
  }
  flash=Math.max(0,flash-dt*2);
  if(drive){sound.update(drive,running&&!paused&&soundOn);paint();}
 }
 function finish(){running=false;dialog.classList.remove('nh-driving');held.clear();sound.update(drive,false);$('controls').hidden=true;report(summary(drive));}
 function report(r){
  const title=r.reason==='head-on'?'Head-on collision':r.reason==='off-road'?'You left the road':r.reason==='complete'?'Drive complete':'Drive stopped';
  const lead=r.reason==='head-on'?'You were across the centre line when a car came the other way.':r.reason==='off-road'?'The car ran off the pavement. On a long, empty road, a few seconds without small corrections is enough.':`${fmt(r.time)} of night highway, ${(r.distance/1609.34).toFixed(1)} miles.`;
  const lines=[];
  if(r.debris.length){const hit=r.debris.filter(o=>o.outcome==='hit').length;lines.push(`<li><b>Debris:</b> ${r.debris.length-hit} of ${r.debris.length} passed without contact.${r.meanResponse!==null?` Average response ${r.meanResponse.toFixed(2)} s after it came into your lights; slowest ${r.slowest.toFixed(2)} s.`:''}</li>`);}
  else lines.push('<li><b>Debris:</b> nothing reached your lights this time. On another night, something will.</li>');
  if(r.debris.some(o=>o.outcome==='hit'&&o.dazzled))lines.push('<li><b>Dazzled:</b> oncoming lights had cut your view when debris appeared. When glare blinds you, ease off and watch the right edge line until your eyes recover.</li>');
  else if(r.debris.some(o=>o.outcome==='hit'&&o.reach<BEAM_REACH.high*.6))lines.push('<li><b>Seen late:</b> it came into your lights too close to steer round. On an empty road, high beams show it twice as far away.</li>');
  if(r.drift!==null){const e=Math.round(r.early*100),l=Math.round(r.late*100);lines.push(`<li><b>Lane keeping:</b> your weave was ${e} cm in the first third of the drive and ${l} cm in the last. ${l>e*1.25+2?'It loosened as the drive went on: that slow drift is what slipping attention looks like.':l<e*.8?'You tightened up as you settled in.':'You held it steady.'}</li>`);}
  lines.push(`<li><b>Drifted over a line:</b> ${r.departures===0?'never':r.departures===1?'once':`${r.departures} times`}${r.departures?' (not counting swerves around debris)':''}.</li>`);
  if(r.oncoming)lines.push(`<li><b>Oncoming cars:</b> ${r.oncoming}. ${r.dazzled?`Your high beams were still on when ${r.dazzled===1?'one driver':`${r.dazzled} drivers`} came within ${DIP_GAP} m.`:'You never dazzled an oncoming driver.'}</li>`);
  if(r.highBeamShare!==null)lines.push(`<li><b>High beams on empty dark road:</b> ${Math.round(r.highBeamShare*100)}% of the time. ${r.highBeamShare<.4?'Low beams light the road about half as far, so debris appears later.':'More light ahead means more time to react.'}</li>`);
  const full=r.wobble.filter(w=>w.minute<Math.floor(r.time/60));
  const max=Math.max(.3,...full.map(w=>w.sd));
  const bars=full.map((w,i)=>{const h=w.sd/max*70,x=6+i*(288/Math.max(1,full.length));return `<rect x="${x.toFixed(1)}" y="${(80-h).toFixed(1)}" width="${(288/Math.max(1,full.length)-3).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5"${w.departures?' class="nh-dep"':''}><title>Minute ${i+1}: ${Math.round(w.sd*100)} cm${w.departures?`, ${w.departures} drift${w.departures>1?'s':''}`:''}</title></rect>`;}).join('');
  const rows=r.debris.map(o=>`<tr><td>${fmt(o.time)}</td><td>${esc(o.label)}</td><td>${Math.round(o.reach)} m</td><td>${o.response===null?'none':`${o.response.toFixed(2)} s`}</td><td class="nh-${o.outcome}">${o.outcome==='hit'?'Hit':o.outcome==='avoided'?'Avoided':'Passed clear, no reaction'}</td></tr>`).join('');
  $('report').innerHTML=`<h3>${title}</h3><p>${lead}</p><ul>${lines.join('')}</ul>${full.length>=2?`<figure><svg viewBox="0 0 300 92" role="img" aria-label="Lane weave by minute"><line x1="4" y1="80.5" x2="296" y2="80.5"/>${bars}</svg><figcaption>Lane weave, minute by minute. Taller bars mean more wandering; orange minutes include a drift over a line.</figcaption></figure>`:''}${rows?`<table><thead><tr><th>When</th><th>What</th><th>Lit at</th><th>Response</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table>`:''}<p class="nh-note">A practice exercise with illustrative numbers, not a test of fitness to drive. If you feel drowsy on a real road, stop somewhere safe and rest.</p><div class="nh-again"><button id="nh-again">Drive again</button>${onFreeDrive?'<button id="nh-free">Free drive</button>':''}</div>`;
  $('report').hidden=false;status(`${title}. Report below.`);
  $('again').onclick=start;if(onFreeDrive)$('free').onclick=()=>{dialog.close();onFreeDrive();};
  $('report').querySelector('h3').setAttribute('tabindex','-1');$('report').querySelector('h3').focus();
 }
 const KEYS={arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
 // Listen on the document in the capture phase so the car steers wherever focus has
 // wandered (backdrop, a button, the body after a click outside the canvas).
 document.addEventListener('keydown',e=>{
  if(!dialog.open||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(KEYS[k]&&running){e.preventDefault();e.stopPropagation();if(paused)pause(false);held.add(KEYS[k]);return;}
  if(!running||e.repeat)return;
  if(k==='h'){e.preventDefault();toggleBeams(drive);}
  else if(k==='c'){e.preventDefault();toggleCruise(drive);}
  else if(k===' '&&!['BUTTON','A'].includes(e.target.tagName)){e.preventDefault();pause();}
 },true);
 document.addEventListener('keyup',e=>{if(!dialog.open)return;const k=KEYS[e.key.toLowerCase()];if(k){held.delete(k);e.stopPropagation();}},true);
 // While driving, nothing in the dialog is selectable and a stray click hands focus back to the road.
 dialog.addEventListener('selectstart',e=>{if(running)e.preventDefault();});
 dialog.addEventListener('pointerdown',e=>{if(running&&!e.target.closest('button,select'))canvas.focus({preventScroll:true});});
 for(const [id,key] of [['left','left'],['right','right'],['gas','up'],['brake','down']]){const b=$(id);
  b.addEventListener('pointerdown',e=>{if(!running)return;if(paused)pause(false);held.add(key);b.setPointerCapture(e.pointerId);b.classList.add('held');});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{held.delete(key);b.classList.remove('held');});
  b.addEventListener('contextmenu',e=>e.preventDefault());}
 $('beams').onclick=()=>{if(running){toggleBeams(drive);canvas.focus({preventScroll:true});}};
 $('cruise').onclick=()=>{if(running){toggleCruise(drive);canvas.focus({preventScroll:true});}};
 $('pause').onclick=()=>pause();
 $('sound').onclick=()=>{soundOn=!soundOn;$('sound').setAttribute('aria-pressed',String(soundOn));$('sound').textContent=soundOn?'Sound on':'Sound off';if(soundOn&&running)sound.start();};
 // drag on the view to steer: distance from where you pressed sets the wheel
 canvas.addEventListener('pointerdown',e=>{if(!running)return;e.preventDefault();canvas.focus({preventScroll:true});if(paused)pause(false);pointer={x:e.clientX,steer:0};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(pointer)pointer.steer=Math.max(-1,Math.min(1,-(e.clientX-pointer.x)/(canvas.getBoundingClientRect().width*.22)));});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{pointer=null;});
 $('start').onclick=start;
 $('close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{running=false;dialog.classList.remove('nh-driving');paused=false;held.clear();cancelAnimationFrame(frame);frame=0;sound.stop();});
 const away=()=>{if(running&&!paused)pause(true);};
 window.addEventListener('blur',away);document.addEventListener('visibilitychange',()=>{if(document.hidden)away();});
 $('length').innerHTML=DURATIONS.map(m=>`<option value="${m}"${m===10?' selected':''}>${m} minutes</option>`).join('');
 return function open(){
  drive=null;running=false;$('intro').hidden=false;$('report').hidden=true;$('controls').hidden=true;$('paused').hidden=true;$('stage').hidden=false;status('');
  if(!dialog.open)dialog.showModal();
  paint();$('start').focus();
  cancelAnimationFrame(frame);frame=0;
 };
}
