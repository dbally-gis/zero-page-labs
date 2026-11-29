import {mountTournament} from '../../tournament/event.mjs';
import {PASSES,NAMES,newGame,advance,nextPass,passDone,presentation,returnAt,duckNow} from './rules.mjs';
import {createScene} from './scene.mjs';
const $=id=>document.getElementById(id),yard=document.querySelector('.tournament'),keys=new Set();
const tourney=mountTournament('quintain');
const scene=createScene($('scene'),$('aim-view'));
let game=newGame(),phase='loading',prior='playing',count=0,last=0,direction=0,pointer=null,heldPointer=null,dragStart=null,assetsReady=false,sound=false,audio=null;
let best=0;try{best=Number(localStorage.getItem('quintain-best-v1'))||0;}catch{}
$('best').textContent=best||'—';
function cue(good){if(!sound)return;try{audio??=new AudioContext();audio.resume();const at=audio.currentTime;for(let i=0;i<(good?3:1);i++){const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=good?[523,659,784][i]:140;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.0001,at+i*.06);g.gain.exponentialRampToValueAtTime(.08,at+i*.06+.01);g.gain.exponentialRampToValueAtTime(.0001,at+i*.06+.2);o.start(at+i*.06);o.stop(at+i*.06+.22);}}catch{}}
function clearInput(){keys.clear();direction=0;pointer=null;heldPointer=null;for(const id of ['up','down'])$(id).classList.remove('held');}
function setCard(kicker,title,copy,button,note=''){$('card-kicker').textContent=kicker;$('card-title').textContent=title;$('card-copy').textContent=copy;$('start').textContent=button;$('card-note').textContent=note;$('curtain').hidden=false;$('start').disabled=!assetsReady;}
function resetFeedback(){yard.removeAttribute('data-result');$('score-box').classList.remove('score-hit');$('feedback').textContent='Put the red tip on the marked target';}
function update(){
 $('course').textContent=`${game.pass+1} / ${PASSES}`;$('score').textContent=game.score;$('hits').textContent=game.hits;$('course-name').textContent=NAMES[game.pass];
 const visual=scene.draw(game,['playing','paused','between','finished'].includes(phase));
 yard.dataset.stage=visual.mode;yard.dataset.duck=String(visual.duck);
 $('aim-mode').textContent=visual.mode==='return'?'Duck the return':'Down the lance';
 $('approach').textContent=visual.mode==='approach'?`Shield · ${visual.timeLeft.toFixed(1)}s`:visual.mode==='return'?`Weight · ${visual.timeLeft.toFixed(1)}s`:'Pass clear';
 $('aim-help').textContent=visual.mode==='return'?'Press ↓ to duck immediately, or drag to the green zone. Stay low until the weight passes.':'Line up the red tip with the marked target. The strike happens when you reach the shield.';
 $('down').textContent=visual.mode==='return'?'↓ DUCK NOW':'↓ Down';
 const duration=returnAt(game)===null?3.8:returnAt(game)+.65;$('progress').style.width=`${Math.min(1,game.time/duration)*100}%`;
}
function begin(){clearInput();resetFeedback();$('curtain').hidden=true;phase='countdown';count=2.1;$('countdown').hidden=false;$('pause').disabled=false;$('pause').textContent='Pause';$('aim-view').focus({preventScroll:true});yard.scrollIntoView({block:'start',behavior:'instant'});}
function pause(){if(!['playing','countdown'].includes(phase))return;prior=phase;phase='paused';clearInput();$('countdown').hidden=true;$('pause').textContent='Resume';setCard('Take a breath','The yard can wait.','The shield and counterweight are paused right here.','Resume pass');}
function resume(){phase=prior;clearInput();$('curtain').hidden=true;$('pause').textContent='Pause';$('countdown').hidden=phase!=='countdown';$('aim-view').focus({preventScroll:true});}
function restart(scroll=false){game=newGame();phase='ready';clearInput();resetFeedback();$('pause').disabled=true;$('pause').textContent='Pause';$('countdown').hidden=true;setCard('A lesson in the lists','Hit. Then get low.','Five passes. Hit the marked target for 10 points, or its centre for 20. Then press ↓ to duck the returning weight for 10 more.','Ride out','Hold ↑ / ↓ or move the mouse in the aiming view. On a phone, drag there or hold the steer buttons. After a hit, press Down to duck immediately.');update();if(scroll)yard.scrollIntoView({block:'start',behavior:'instant'});}
function finish(){clearInput();$('pause').disabled=true;
 if(game.pass===PASSES-1){phase='finished';const oldBest=best;if(game.score>best){best=game.score;try{localStorage.setItem('quintain-best-v1',String(best));}catch{}}$('best').textContent=best||'—';setCard(game.score>oldBest?'A new personal best':'Training complete',game.dodges===PASSES?'A splendid escape!':game.hits?'Well struck. Ride again?':'Back to the practice yard?',`${game.score} points · ${game.hits} / ${PASSES} shields hit · ${game.bullseyes} ${game.bullseyes===1?'bullseye':'bullseyes'} · ${game.dodges} clean ${game.dodges===1?'escape':'escapes'}.`,'Ride again','A stronger hit earns more, but leaves less time to duck.');tourney.finish(game.score,document.querySelector('.invitation'),[$('start')]);}
 else{phase='between';const result=game.strike.kind==='miss'?'The shield went untouched.':game.events.at(-1).kind==='duck'?'You struck and escaped.':'The counterweight found you.';setCard(`Pass ${game.pass+1} complete`,NAMES[game.pass+1],`${result} ${game.score} points so far.`,'Next pass','Line up the marked target first. After the strike, press Down to duck immediately.');}
 update();
}
$('start').addEventListener('click',()=>{if(!assetsReady){loadArt();return;}if(phase==='paused'){resume();return;}if(phase==='between'){nextPass(game);begin();return;}game=newGame();begin();});
$('pause').addEventListener('click',()=>phase==='paused'?resume():pause());$('restart').addEventListener('click',()=>restart(true));
$('sound').addEventListener('click',()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));if(sound)cue(true);});
window.addEventListener('keydown',e=>{if(!['playing','countdown'].includes(phase))return;if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowDown')duckNow(game);keys.add(e.key);pointer=null;direction=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);}if(e.key==='Escape')pause();});
window.addEventListener('keyup',e=>{keys.delete(e.key);direction=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);});
window.addEventListener('blur',()=>{keys.clear();pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();pause();}});
const aim=$('aim-view');
function pointerAim(e){const r=aim.getBoundingClientRect();return Math.max(0,Math.min(260,(e.clientY-r.top)/r.height*260));}
aim.addEventListener('pointerdown',e=>{if(!['playing','countdown'].includes(phase))return;e.preventDefault();heldPointer=e.pointerId;dragStart={y:e.clientY,aim:game.aim};aim.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')pointer=pointerAim(e);});
aim.addEventListener('pointermove',e=>{if(!['playing','countdown'].includes(phase))return;if(e.pointerType==='mouse'){pointer=pointerAim(e);direction=0;}else if(heldPointer===e.pointerId){const r=aim.getBoundingClientRect();pointer=Math.max(0,Math.min(260,dragStart.aim+(e.clientY-dragStart.y)/r.height*260));direction=0;}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])aim.addEventListener(event,()=>{heldPointer=null;pointer=null;});
for(const[id,dir]of[['up',-1],['down',1]]){const b=$(id);b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('pointerdown',e=>{if(!['playing','countdown'].includes(phase))return;e.preventDefault();if(dir===1)duckNow(game);pointer=null;direction=dir;b.classList.add('held');b.setPointerCapture(e.pointerId);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{direction=0;b.classList.remove('held');});}
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
 if(phase==='countdown'){count-=dt;const value=String(Math.max(1,Math.ceil(count/.7)));if($('countdown').textContent!==value)$('countdown').textContent=value;if(count<=0){phase='playing';$('countdown').hidden=true;}}
 else if(phase==='playing'){
  const events=advance(game,dt,direction,pointer);
  for(const event of events){const f=presentation(event);$('feedback').textContent=f.label;yard.dataset.result=f.tone;if(event.points>0){$('score-box').classList.remove('score-hit');void $('score-box').offsetWidth;$('score-box').classList.add('score-hit');}else $('score-box').classList.remove('score-hit');cue(event.points>0);}
  if(passDone(game))finish();
 }
 update();requestAnimationFrame(frame);
}
async function loadArt(){phase='loading';$('start').disabled=true;$('start').textContent='Preparing the yard…';try{await Promise.all(['../ring-run/art/field-v2.webp','../ring-run/art/rider-v2.webp','../ring-run/art/stand-v2.webp','art/arm.webp','art/duck.webp'].map(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=reject;i.src=src;})));assetsReady=true;restart();}catch{phase='error';$('start').textContent='Retry artwork';$('start').disabled=false;$('card-copy').textContent='The artwork could not load. Check your connection and try again.';}}
loadArt();requestAnimationFrame(frame);
