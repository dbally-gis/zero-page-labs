import {readChallenge,challengeMessage} from './challenge.mjs';
import {mountResultsCard} from './results-card.mjs';
import {BEST_KEY,readBest,updateBest,bestMessage} from './best.mjs';
import {EVENTS,read,write,newTournament,total,eventURL,contribution,rawLabel} from './state.mjs';
const host=document.getElementById('tournament-mode');
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function paint(){
 host.replaceChildren();const intro=node('div');intro.append(node('p','Ride the whole trilogy','eyebrow'),node('h2','One tournament. Three trials.'));
 const body=node('div');host.append(intro,body);
 let run;try{run=read(sessionStorage);const probe=newTournament('storage-check');const key='zpl-tournament-storage-check';sessionStorage.setItem(key,probe.id);sessionStorage.removeItem(key);}catch{body.append(node('p','Tournament mode needs browser storage to carry your scores between games. Allow storage for this site, then reload. You can still play each game below.'));return;}
 if(!run&&sessionStorage.getItem('zpl-tournament-v1'))body.append(node('p','Tournament scoring is now balanced. Start a new run for the 300-point challenge; your earlier run is kept separately.','mode-note'));
 const invitation=readChallenge(location.search);
 if(invitation!==null){
  const invite=node('section',null,'challenge-invitation');invite.setAttribute('aria-label','Tournament challenge');
  invite.append(node('p','A challenge from a friend','eyebrow'),node('h3',invitation===300?'Match a perfect 300 / 300':`Can you beat ${invitation} / 300?`),node('p','Ride Westminster Tilt, Ring Run and The Quintain. Your combined score decides it.'));
  const accept=node('button',run?'Start this challenge · replace current run':'Accept the challenge','play');accept.type='button';
  accept.addEventListener('click',()=>{if(keep())begin(invitation);});invite.append(accept);body.append(invite);
 }
 const done=run?.scores.length===3;
 // an unfinished run is lost when a new one starts, so ask first; a finished run's best is already saved
 function keep(){return !run||done||confirm(`Abandon this tournament? ${run.scores.length} of 3 games ${run.scores.length===1?'is':'are'} banked, and starting again loses ${run.scores.length===1?'it':'them'}.`);}
 function begin(target){try{const fresh=write(sessionStorage,newTournament(crypto.randomUUID(),target));location.assign(eventURL(fresh));}catch{body.append(node('p','Could not save the new tournament. Allow browser storage and try again.'));}}
 if(run?.challenge!==undefined){const challenge=node('p',done?`Challenge target: ${run.challenge} / 300 · ${challengeMessage(run.challenge,total(run))}`:`Challenge target: ${run.challenge} / 300${run.challenge===300?' · Match a perfect run.':` · Score ${run.challenge+1} to beat it.`}`,'challenge-progress');challenge.setAttribute('role','status');body.append(challenge);}

 let best=null,bestError=false;
 try{best=readBest(localStorage);best=updateBest(localStorage,run).best;}catch{bestError=true;}
 const bestBox=node('div',null,'personal-best');
 bestBox.append(node('p','Personal best','eyebrow'),node('p',best?`${total(best.run)} / 300`:'— / 300','best-value'));
 if(bestError)bestBox.append(node('p','Personal best could not be saved. Allow browser storage, then reload to try again.','best-note'));
 else if(!best)bestBox.append(node('p','Finish all three games to set your first best.','best-note'));
 else if(!done)bestBox.append(node('p',total(best.run)===300?'A perfect score. Can you match it?':`Your next target: ${total(best.run)+1} points.`,'best-note'));
 if(done&&best){const message=node('p',bestMessage(best,run),'best-message');message.setAttribute('role','status');bestBox.append(message);if(best.run.id===run.id)bestBox.classList.add('new-best');}
 intro.append(bestBox);
 body.append(node('p',done?'The tournament is complete. Your three results are in.':'Westminster Tilt → Ring Run → The Quintain. Finish each game, then continue to the next.'));
 if(run){const score=node('p',`${done?'Combined score':'Points banked'}: ${total(run)} / 300`,'combined-score');score.setAttribute('role','status');body.append(score);
  const list=node('ol');list.className='tournament-ledger';for(const [i,event]of EVENTS.entries()){
   const result=run.scores[i];const row=node('li');const name=node('span',event.name);if(result)name.append(node('small',rawLabel(result),'raw-score'));row.append(name,node('strong',result?`${contribution(result)} / 100`:i===run.scores.length?'Up next':'To come'));list.append(row);
  }body.append(list);
  if(done)mountResultsCard(body,run,best);
  if(!done){const resume=node('a',`Continue to ${EVENTS[run.scores.length].name} →`,'play');resume.href=eventURL(run);body.append(resume);}
 }
 const start=node('button',invitation!==null?'Play without the challenge':run?'Start a new tournament':'Play the tournament','play');start.type='button';if(run||invitation!==null)start.classList.add('secondary');
 start.addEventListener('click',()=>{if(keep())begin(invitation!==null?undefined:run?.challenge);});body.append(start);
 const rules=node('details');rules.className='scoring-rules';rules.append(node('summary','How tournament points work'),node('p','Westminster Tilt: 6 spear points (three clean helm strikes), or an unhorsing, earns 100. Ring Run: 40 game points earns 20 tournament points, 100 earns 50, and 1,200 earns 100, so full marks need the little rings. The Quintain: 150 game points earns 100. Ring Run rewards early progress more generously, then climbs more gradually. Other games scale proportionally. Each game rounds to a whole point, from 0 to 100; penalties reduce your original score before conversion.'));body.append(rules);
 body.append(node('p','Each game contributes up to 100 tournament points, for 300 total. Your personal best is saved in this browser. Completed games stay saved in this tab; if you leave midway, restart the current game.','mode-note'));
}
paint();window.addEventListener('pageshow',paint);window.addEventListener('storage',e=>{if(e.key===BEST_KEY||e.key===null)paint();});
