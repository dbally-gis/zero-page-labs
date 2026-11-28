// The lance bob is reused verbatim from Westminster Tilt, rules.mjs, revision 9546dd0.
export const AIM_HEIGHT = 260;
export function gallopBob(t, phase = 0) {
  return 20 * Math.sin(2 * Math.PI * 2.1 * t + phase) + 7 * Math.sin(2 * Math.PI * 0.7 * t + phase * 1.7);
}
export const COURSES = 5, GATES = 6;
export const NAMES = ['The opening field', 'Under the pennants', 'The narrow choice', 'A restless breeze', 'The king’s run'];
export const clamp = (v, lo=0, hi=AIM_HEIGHT) => Math.max(lo, Math.min(hi, v));
export function courseGates(course) {
  if (!Number.isInteger(course) || course<0 || course>=COURSES) throw new RangeError('Invalid course');
  // Both choices alternate above/below the resting lance’s full ±27 bob envelope.
  // Holding one height cannot ride a streak through consecutive gates.
  const centres = [76,184,72,188,74,186];
  return centres.map((y,i)=>({id:i, at:3+i*(2.7-course*.18), safe:{y,radius:20-course,base:10}, risk:{y:y<130?36:224,radius:11-course*.25,base:30}, sway:course*1.8, phase:i*.9}));
}
export function targetY(gate,kind,t) { return gate[kind].y+Math.sin(t*1.7+gate.phase)*gate.sway; }
export function judge(gate,tipY,t) {
  for (const kind of ['safe','risk']) if (Math.abs(tipY-targetY(gate,kind,t))<=gate[kind].radius-2) return {kind,base:gate[kind].base};
  return {kind:'miss',base:0};
}
export function newRun() {return {course:0,time:0,aim:130,score:0,streak:0,bestStreak:0,hits:0,risky:0,judged:[],events:[]};}
export function multiplier(streak) {return 1+Math.min(2,Math.floor(streak/4));}
// Samples base steering at the exact crossing, so a slow frame cannot move the target window.
export function advance(run, dt, direction=0, pointer=null) {
  if (!Number.isFinite(dt)||dt<0||!Number.isFinite(direction)||(pointer!==null&&!Number.isFinite(pointer))) throw new RangeError('Invalid input');
  const previous=run.time, start=run.aim;
  run.time+=dt;
  run.aim=pointer===null?clamp(start+direction*220*dt):clamp(pointer);
  const events=[];
  for (const gate of courseGates(run.course)) {
    if (run.judged.includes(gate.id)||gate.at>run.time||gate.at<previous) continue;
    const atAim=pointer===null?clamp(start+direction*220*(gate.at-previous)):clamp(pointer);
    const result=judge(gate,atAim+gallopBob(gate.at,run.course*.6),gate.at);
    run.judged.push(gate.id);
    run.streak=result.base?run.streak+1:0;
    const points=result.base*multiplier(run.streak);
    run.score+=points;
    if(result.base)run.hits++;
    if(result.kind==='risk')run.risky++;
    run.bestStreak=Math.max(run.bestStreak,run.streak);
    const event={...result,points,gate:gate.id,time:gate.at,course:run.course};
    events.push(event);run.events.push(event);
  }
  return events;
}
export function courseDone(run) {return run.time>=courseGates(run.course).at(-1).at+1;}
export function nextCourse(run) {
  if (!courseDone(run)||run.course>=COURSES-1) return false;
  run.course++;run.time=0;run.aim=130;run.judged=[];return true;
}
export function accuracy(run) {return run.events.length?Math.round(run.hits/run.events.length*100):0;}
