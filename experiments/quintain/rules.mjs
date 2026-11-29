// Shared lance motion and steering convention from the two earlier tournament games.
export { gallopBob } from '../ring-run/rules.mjs';
import { gallopBob } from '../ring-run/rules.mjs';
export const PASSES = 5, STRIKE_TIME = 3, DUCK_AIM = 205, AIM_HEIGHT = 260;
export const NAMES = ['Meet the shield', 'The low challenge', 'Keep your nerve', 'A quicker return', 'The final pass'];
export const clamp = value => Math.max(0, Math.min(AIM_HEIGHT,value));
export function targetY(pass,t) {
  if (!Number.isInteger(pass)||pass<0||pass>=PASSES) throw new RangeError('Invalid pass');
  return [76,72,80,68,78][pass] + (pass>1?Math.sin(t*1.7+pass)*1.4:0);
}
export function strikeResult(pass,tipY) {
  const error=Math.abs(tipY-targetY(pass,STRIKE_TIME));
  return error<=8 ? {kind:'bullseye',points:20,delay:1.1-pass*.025}
    : error<=20 ? {kind:'edge',points:10,delay:1.45-pass*.025}
    : {kind:'miss',points:0,delay:null};
}
export function newGame() {
  return {pass:0,time:0,aim:130,score:0,hits:0,bullseyes:0,dodges:0,strike:null,returned:false,events:[],results:[]};
}
export function returnAt(game) {return game.strike?.delay===null||!game.strike?null:STRIKE_TIME+game.strike.delay;}
export function stage(game) {
  if(!game.strike)return 'approach';
  if(game.strike.kind==='miss')return 'miss';
  return game.returned?'clear':'return';
}
export function duckNow(game) {
  if(stage(game)!=='return')return false;
  game.aim=AIM_HEIGHT;return true;
}
export function isDucking(game) {return game.aim>=DUCK_AIM;}
export function passDone(game) {
  const end=returnAt(game);
  return game.strike!==null && game.time >= (end===null?STRIKE_TIME+.8:end+.65);
}
export function advance(game,dt,direction=0,pointer=null) {
  if(!Number.isFinite(dt)||dt<0||!Number.isFinite(direction)||(pointer!==null&&!Number.isFinite(pointer)))throw new RangeError('Invalid input');
  const start=game.time,base=game.aim;
  // Down becomes a direct duck command after a successful strike.
  const aimAt=time=>pointer!==null?clamp(pointer):direction>0&&time>STRIKE_TIME&&game.strike&&game.strike.kind!=='miss'?AIM_HEIGHT:clamp(base+direction*220*(time-start));
  game.time+=dt;game.aim=aimAt(game.time);
  const fresh=[];
  if(!game.strike && start<=STRIKE_TIME && game.time>=STRIKE_TIME) {
    const tip=aimAt(STRIKE_TIME)+gallopBob(STRIKE_TIME,game.pass*.6);
    game.strike=strikeResult(game.pass,tip);
    const event={...game.strike,type:'strike',pass:game.pass,time:STRIKE_TIME,tip};
    if(event.kind!=='miss'){game.hits++;if(event.kind==='bullseye')game.bullseyes++;}
    game.score+=event.points;fresh.push(event);game.events.push(event);
  }
  game.aim=aimAt(game.time);
  const back=returnAt(game);
  if(back!==null&&!game.returned&&start<=back&&game.time>=back) {
    game.returned=true;
    const duck=aimAt(back)>=DUCK_AIM;
    const event={type:'return',kind:duck?'duck':'caught',points:duck?10:-10,time:back,pass:game.pass};
    game.score+=event.points;if(duck)game.dodges++;
    fresh.push(event);game.events.push(event);
  }
  return fresh;
}
export function nextPass(game) {
  if(!passDone(game)||game.pass>=PASSES-1)return false;
  game.results.push({strike:game.strike.kind,duck:game.returned&&game.events.at(-1)?.kind==='duck'});
  game.pass++;game.time=0;game.aim=130;game.strike=null;game.returned=false;
  return true;
}
export function presentation(event) {
  if(event.kind==='bullseye')return {tone:'catch',label:`BULLSEYE! +${event.points} · NOW DUCK!`,short:`+${event.points}`};
  if(event.kind==='edge')return {tone:'catch',label:`SHIELD HIT! +${event.points} · NOW DUCK!`,short:`+${event.points}`};
  if(event.kind==='duck')return {tone:'catch',label:'CLEAN ESCAPE! +10',short:'+10'};
  if(event.kind==='caught')return {tone:'miss',label:'TOO SLOW · Counterweight hit −10',short:'−10'};
  return {tone:'miss',label:'MISS · No points this pass',short:'MISS'};
}
