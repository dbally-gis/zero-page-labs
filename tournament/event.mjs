import {updateBest} from './best.mjs';
import {EVENTS,read,write,record,total,eventURL,contribution,rawLabel} from './state.mjs';
function node(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e;}
function nextLink(run){const next=EVENTS[run.scores.length];const a=node('a',next?`Continue to ${next.name} →`:'See tournament results →');a.href=eventURL(run);a.className='tourney-next';return a;}
export function mountTournament(eventId){
 const token=new URLSearchParams(location.search).get('tournament');
 if(!token)return {finish:()=>false};
 const bar=node('aside');bar.className='tourney-bar';bar.setAttribute('aria-label','Tournament progress');
 const text=node('p'),exit=node('a','Tournament overview ↗');exit.href='/tournament/#tournament-mode';bar.append(text,exit);
 document.querySelector('main').before(bar);
 let run,active=false;
 try{run=read(sessionStorage);if(run)write(sessionStorage,run);}catch{ text.textContent='Tournament progress cannot be saved. Allow browser storage, then restart from the tournament page.';return {finish:()=>false};}
 if(!run||run.id!==token){text.textContent='This tournament link is not active in this tab. Return to the tournament page to start or resume.';return {finish:()=>false};}
 const event=EVENTS[run.scores.length];
 if(event?.id!==eventId){text.textContent='This event is already recorded or is not next in your tournament.';bar.append(nextLink(run));return {finish:()=>false};}
 active=true;
 const title=node('strong',`Tournament · ${run.scores.length+1} of 3 · ${event.name}`);
 text.append(title,document.createTextNode(`${total(run)} / 300 tournament points banked${run.challenge===undefined?'':` · Challenge target: ${run.challenge} / 300`} · Finish this game to continue.`));
 return {get active(){return active;},finish(score,container,controls=[],details={}){
  if(!active)return false;
  try{
   // Re-read so a stale page cannot overwrite newer progress.
   const current=read(sessionStorage);const result=record(current,token,eventId,score,details);
   if(!result.accepted){text.textContent='This result was already recorded. Continue from the tournament overview.';return false;}
   run=write(sessionStorage,result.run);active=false;
   const panel=node('div');panel.className='tourney-result';panel.setAttribute('role','status');
   panel.append(node('p',`${event.name}: ${contribution(run.scores.at(-1))} / 100 tournament points (${rawLabel(run.scores.at(-1))}). Total: ${total(run)} / 300.`),nextLink(run));container.append(panel);
   if(run.scores.length===3){try{updateBest(localStorage,run);}catch{panel.append(node('p','Tournament complete. Your personal best could not be saved; open results to try again.'));}}
   for(const control of controls)control.hidden=true;
   const restart=document.getElementById('restart');if(restart)restart.disabled=true;
   text.textContent=`${run.scores.length} of 3 complete · ${total(run)} / 300 tournament points`;
   panel.querySelector('a').focus({preventScroll:true});return true;
  }catch{ text.textContent='Your result could not be saved. Allow browser storage and use Save tournament result to try again.';
   if(!container.querySelector('.tourney-retry')){const retry=node('button','Save tournament result');retry.className='tourney-retry';retry.addEventListener('click',()=>{retry.remove();this.finish(score,container,controls,details);});container.append(retry);}return false;
  }
 }};
}
