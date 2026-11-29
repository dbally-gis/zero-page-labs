import {EVENTS,read,write,newTournament,total,eventURL} from './state.mjs';
const host=document.getElementById('tournament-mode');
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function paint(){
 host.replaceChildren();const intro=node('div');intro.append(node('p','Ride the whole trilogy','eyebrow'),node('h2','One tournament. Three trials.'));
 const body=node('div');host.append(intro,body);
 let run;try{run=read(sessionStorage);const probe=newTournament('storage-check');const key='zpl-tournament-storage-check';sessionStorage.setItem(key,probe.id);sessionStorage.removeItem(key);}catch{body.append(node('p','Tournament mode needs browser storage to carry your scores between games. Allow storage for this site, then reload. You can still play each game below.'));return;}
 const done=run?.scores.length===3;
 body.append(node('p',done?'The tournament is complete. Your three results are in.':'Westminster Tilt → Ring Run → The Quintain. Finish each game, then continue to the next.'));
 if(run){const score=node('p',`${done?'Combined score':'Points banked'}: ${total(run)}`,'combined-score');score.setAttribute('role','status');body.append(score);
  const list=node('ol');list.className='tournament-ledger';for(const [i,event]of EVENTS.entries()){
   const result=run.scores[i];const row=node('li');row.append(node('span',event.name),node('strong',result?`${result.score} pts`:i===run.scores.length?'Up next':'To come'));list.append(row);
  }body.append(list);
  if(!done){const resume=node('a',`Continue to ${EVENTS[run.scores.length].name} →`,'play');resume.href=eventURL(run);body.append(resume);}
 }
 const start=node('button',run?'Start a new tournament':'Play the tournament','play');start.type='button';if(run)start.classList.add('secondary');
 start.addEventListener('click',()=>{try{const fresh=write(sessionStorage,newTournament(crypto.randomUUID()));location.assign(eventURL(fresh));}catch{body.append(node('p','Could not save the new tournament. Allow browser storage and try again.'));}});body.append(start);
 body.append(node('p','Your combined score is the sum of all three results. Ring Run offers the most points. Completed games stay saved in this tab; if you leave midway, restart the current game.','mode-note'));
}
paint();window.addEventListener('pageshow',paint);
