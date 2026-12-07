import {mountTournament} from '../../tournament/event.mjs';
import {COURSES,GATES,NAMES,newRun,advance,courseDone,nextCourse,accuracy,multiplier} from './rules.mjs';
import {createScene} from './scene.mjs';
import {feedbackFor} from './feedback.mjs';
const $=id=>document.getElementById(id);
const tourney=mountTournament('ring-run');
let run=newRun(),phase='loading',prior='playing',direction=0,pointer=null,heldPointer=null,count=0,last=0,sound=false,audio=null,feedbackUntil=0,assetsReady=false;
const scene=createScene($('scene'),$('aim-view'));
let best=0;try{best=Number(localStorage.getItem('ring-run-best-v2'))||0;}catch{}
$('best').textContent=best||'—';
function cue(hit=true){if(!sound)return;try{audio??=new AudioContext();audio.resume();const at=audio.currentTime;for(let i=0;i<(hit?3:1);i++){const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=hit?[523,659,784][i]:150;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.0001,at+i*.055);g.gain.exponentialRampToValueAtTime(.08,at+i*.055+.012);g.gain.exponentialRampToValueAtTime(.0001,at+i*.055+.2);o.start(at+i*.055);o.stop(at+i*.055+.22);}}catch{}}
const say=text=>{$('announce').textContent=text;};
const focusStart=()=>$('start').focus({preventScroll:true});
function clearInput(){keys.clear();direction=0;pointer=null;heldPointer=null;for(const id of ['up','down'])$(id).classList.remove('held');}
function card(kicker,title,copy,button,note=''){$('card-kicker').textContent=kicker;$('card-title').textContent=title;$('card-copy').textContent=copy;$('start').textContent=button;$('card-note').textContent=note;$('curtain').hidden=false;$('start').disabled=!assetsReady;}
function update(){
 $('course').textContent=`${run.course+1} / ${COURSES}`;$('score').textContent=run.score;$('streak').textContent=run.streak;$('multi').textContent=`×${multiplier(run.streak)}`;$('course-name').textContent=NAMES[run.course];
 $('progress').style.width=`${run.judged.length/GATES*100}%`;
 const next=scene.draw(run,['playing','paused','between','finished'].includes(phase));$('approach').textContent=next?`Next pair · ${next.id+1} / ${GATES}`:'Course clear';
}
function resetFeedback(){document.querySelector('.tournament').removeAttribute('data-result');$('score-box').classList.remove('score-hit');}
function begin(){resetFeedback();clearInput();$('curtain').hidden=true;phase='countdown';count=2.1;$('countdown').hidden=false;$('pause').disabled=false;$('pause').textContent='Pause';$('feedback').textContent='Wide ring: 10 · Little ring: 30';say(`Course ${run.course+1} of ${COURSES}: ${NAMES[run.course]}. Ride!`);$('aim-view').focus({preventScroll:true});document.querySelector('.tournament').scrollIntoView({block:'start',behavior:'instant'});}
function pause(){if(!['playing','countdown'].includes(phase))return;prior=phase;phase='paused';clearInput();$('countdown').hidden=true;$('pause').textContent='Resume';card('Take a breath','The field can wait.','Your course is paused. The clock and rings will stay right here.','Resume ride');say('Paused.');focusStart();}
function resume(){phase=prior;clearInput();$('curtain').hidden=true;$('pause').textContent='Pause';$('countdown').hidden=phase!=='countdown';$('aim-view').focus({preventScroll:true});}
function midRun(){return ['countdown','playing','paused','between'].includes(phase);}
function restart(scroll=false){if(scroll&&midRun()&&!confirm('Start over? This run’s score will be lost.'))return;resetFeedback();run=newRun();phase='ready';clearInput();$('pause').disabled=true;$('pause').textContent='Pause';$('countdown').hidden=true;$('feedback').textContent='Steer the lance through a ring';card('The lists are open','Ride for the rings.','Five courses. Six pairs in each. Catch the wide ring for 10 points, or the little ring for 30. One catch per pair.','Ride out','Hold ↑ / ↓ or move your mouse in the aiming view. On a phone, drag there or hold the steer buttons.');update();if(scroll){document.querySelector('.tournament').scrollIntoView({block:'start',behavior:'instant'});focusStart();say('Run cleared. Ready to ride.');}}
function finish(){clearInput();$('pause').disabled=true;if(run.course===COURSES-1){phase='finished';const previousBest=best;if(run.score>best){best=run.score;try{localStorage.setItem('ring-run-best-v2',String(best));}catch{}}$('best').textContent=best||'—';card(run.score>previousBest?'A new personal best':'The run is complete',run.hits>=24?'A splendid run!':run.hits>=15?'Well ridden!':'Back to the practice field?',`${run.score} points · ${run.hits} / ${COURSES*GATES} rings · ${accuracy(run)}% accuracy. Best streak: ${run.bestStreak}. Little rings: ${run.risky}.`,'Ride again','Try the little rings when you feel steady. Four catches in a row raise the multiplier.');say(`Run complete. ${$('card-copy').textContent}`);focusStart();tourney.finish(run.score,document.querySelector('.invitation'),[$('start')]);}
 else{phase='between';card(`Course ${run.course+1} complete`,NAMES[run.course+1],`${run.score} points so far. Streak: ${run.streak}. Next: a quicker approach and ${run.course===0?'rings that sway':'a little more sway'}.`,'Next course','Your streak carries into the next course.');say(`Course ${run.course+1} complete. ${$('card-copy').textContent}`);focusStart();}update();}
$('start').addEventListener('click',()=>{if(!assetsReady){loadArt();return;}if(phase==='paused'){resume();return;}if(phase==='between'){nextCourse(run);begin();return;}run=newRun();begin();});
$('pause').addEventListener('click',()=>phase==='paused'?resume():pause());$('restart').addEventListener('click',()=>restart(true));
$('sound').addEventListener('click',()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));if(sound)cue();});
const keys=new Set();
window.addEventListener('keydown',e=>{if(!['playing','countdown'].includes(phase))return;if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();keys.add(e.key);pointer=null;direction=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);}if(e.key==='Escape')pause();});
window.addEventListener('keyup',e=>{keys.delete(e.key);direction=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);});
window.addEventListener('blur',()=>{keys.clear();pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();pause();}});
$('restart').addEventListener('click',()=>keys.clear());
const aim=$('aim-view');let dragStart;
function pointerAim(e){const r=aim.getBoundingClientRect();return Math.max(0,Math.min(260,(e.clientY-r.top)/r.height*260));}
aim.addEventListener('pointerdown',e=>{if(!['playing','countdown'].includes(phase))return;e.preventDefault();heldPointer=e.pointerId;dragStart={y:e.clientY,aim:run.aim};aim.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')pointer=pointerAim(e);});
aim.addEventListener('pointermove',e=>{if(!['playing','countdown'].includes(phase))return;if(e.pointerType==='mouse'){pointer=pointerAim(e);direction=0;}else if(heldPointer===e.pointerId){const r=aim.getBoundingClientRect();pointer=Math.max(0,Math.min(260,dragStart.aim+(e.clientY-dragStart.y)/r.height*260));direction=0;}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])aim.addEventListener(event,()=>{heldPointer=null;pointer=null;});
for(const[id,dir]of[['up',-1],['down',1]]){const b=$(id);b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('pointerdown',e=>{if(!['playing','countdown'].includes(phase))return;e.preventDefault();pointer=null;direction=dir;b.classList.add('held');b.setPointerCapture(e.pointerId);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{direction=0;b.classList.remove('held');});}
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
 if(phase==='countdown'){count-=dt;const numeral=String(Math.max(1,Math.ceil(count/.7)));if($('countdown').textContent!==numeral)$('countdown').textContent=numeral;if(count<=0){phase='playing';$('countdown').hidden=true;}}
 else if(phase==='playing'){
  const events=advance(run,dt,direction,pointer);
  for(const event of events){
   const feedback=feedbackFor(event,run.streak);
   $('feedback').textContent=feedback.message;say(feedback.message);
   document.querySelector('.tournament').dataset.result=feedback.tone;
   if(feedback.hit){$('score-box').classList.remove('score-hit');void $('score-box').offsetWidth;$('score-box').classList.add('score-hit');}
   feedbackUntil=run.time+1.6;cue(feedback.hit);
  }
  if(!events.length&&run.time>feedbackUntil&&$('feedback').textContent!=='Steer the lance through a ring'){$('feedback').textContent='Steer the lance through a ring';resetFeedback();}
  if(courseDone(run))finish();
 }
 update();requestAnimationFrame(frame);
}
async function loadArt(){phase='loading';$('start').disabled=true;$('start').textContent='Preparing the field…';try{await Promise.all(['field-v2','rider-v2','stand-v2'].map(name=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=reject;i.src=`art/${name}.webp`;})));assetsReady=true;restart();}catch{phase='error';$('start').textContent='Retry artwork';$('start').disabled=false;$('card-copy').textContent='The artwork could not load. Check your connection and try again.';}}
// In a tournament the first run counts: Start over would let a player throw away a bad run.
if(tourney.active)$('restart').hidden=true;
loadArt();requestAnimationFrame(frame);
