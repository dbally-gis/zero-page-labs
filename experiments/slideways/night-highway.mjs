// Night highway: a long, mostly uneventful drive that measures vigilance, not skill at speed.
// Pure model (no DOM), so the page and the tests agree. Distances in metres, time in seconds.
// The figures are illustrative game tuning, not measured headlight photometry or human-factors norms.
export const LANE=3.6, CAR_HALF=.9, SEG=6, NOMINAL=29;            // 29 m/s ≈ 65 mph
export const BEAM_REACH={low:55,high:115};                         // how far the beams light the road, metres
export const DURATIONS=[5,10,20];
export const DIP_GAP=220;                                          // dip high beams before an oncoming car is this close
const SHOULDER=2.4, OPPOSITE_EDGE=LANE*1.5;

export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const between=(r,lo,hi)=>lo+r()*(hi-lo);

const DEBRIS=[
 {kind:'tread',label:'a strip of tyre tread',half:.45,height:.12,shade:.28,color:[38,36,34]},
 {kind:'box',label:'a cardboard box',half:.35,height:.42,shade:1,color:[170,132,84]},
 {kind:'ladder',label:'a fallen ladder',half:.85,height:.14,shade:.9,color:[176,178,170]},
 {kind:'pallet',label:'a wooden pallet',half:.6,height:.16,shade:.75,color:[140,110,72]},
 {kind:'muffler',label:'a dropped exhaust pipe',half:.5,height:.1,shade:.5,color:[96,88,80]},
];
export const debrisKinds=()=>DEBRIS.map(d=>d.kind);

// Everything that will happen on the drive, fixed by the seed: curves, dark stretches, oncoming cars and debris.
export function createPlan(seed,minutes){
 if(!DURATIONS.includes(minutes))throw new RangeError('Unknown drive length');
 const r=rng(seed),total=minutes*60,length=total*45+2000;
 const road=[];let s=0,k=0;
 while(s<length){const straight=r()<.45,len=between(r,straight?400:300,straight?1400:900);k=straight?0:(r()<.5?-1:1)*between(r,1/4000,1/1300);road.push({start:s,end:s+len,k});s+=len;}
 const zones=[];s=0;let dark=false;
 // Open country under a little moonlight, then unlit stretches with no reflector posts and worn paint.
 while(s<length){const len=NOMINAL*(dark?between(r,30,90):between(r,45,120));zones.push({start:s,end:s+len,dark});s+=len;dark=!dark;}
 const debris=[];let t=between(r,75,130);
 while(t<total-20){const kind=DEBRIS[Math.floor(r()*DEBRIS.length)];debris.push({...kind,s:t*NOMINAL,y:between(r,-.7,.7),seen:null,response:null,outcome:null,base:null,reach:null});t+=between(r,70,210);}
 const oncoming=[];t=between(r,20,45);
 while(t<total){const high=r()<.7;oncoming.push({at:t,speed:between(r,25,31),high,dipAt:high&&r()<.3?between(r,120,200):null});t+=between(r,25,95);}
 const lights=Array.from({length:Math.ceil(length/700)},(_,i)=>({s:i*700+between(r,0,500),side:r()<.5?-1:1,off:between(r,60,320)}));
 const gust=[0,1,2].map(()=>({period:between(r,6,35),phase:r()*Math.PI*2}));
 return {seed,minutes,total,road,zones,debris,oncoming,lights,gust};
}

function sectionAt(road,s){let lo=0,hi=road.length-1;while(lo<hi){const m=(lo+hi)>>1;if(road[m].end<=s)lo=m+1;else hi=m;}return lo;}
// Curvature eases in over 90 m so the bends have no kinks.
export function curvatureAt(plan,s){const i=sectionAt(plan.road,s),sec=plan.road[i],prev=i?plan.road[i-1].k:0,u=clamp((s-sec.start)/90,0,1);return prev+(sec.k-prev)*u*u*(3-2*u);}
export const elevationAt=s=>5*Math.sin(s/760)+2.5*Math.sin(s/1830+1.3);
// 0 in open country, 1 in an unlit stretch, blended over 120 m.
export function darknessAt(plan,s){const z=plan.zones,i=Math.max(0,z.findIndex(q=>q.end>s));const q=z[i];if(!q)return 0;const edge=60,into=s-q.start,left=q.end-s,v=q.dark?1:0;
 if(into<edge&&i>0){const u=.5+into/(2*edge);return v*u+(z[i-1].dark?1:0)*(1-u);}
 if(left<edge&&z[i+1]){const u=.5+left/(2*edge);return v*u+(z[i+1].dark?1:0)*(1-u);}return v;}
// slow crosswind, as a curvature the driver must correct
export const windAt=(plan,t)=>plan.gust.reduce((sum,g,i)=>sum+Math.sin(t*2*Math.PI/g.period+g.phase)*[.00022,.00014,.0001][i],0)-.00004;

export function createDrive({seed=1,minutes=10}={}){
 const plan=createPlan(seed,minutes);
 return {plan,time:0,s:0,v:NOMINAL,y:0,psi:0,wheel:0,heading:0,beams:'low',cruise:NOMINAL,dazzle:0,
  cars:[],nextCar:0,lane:'in',departures:[],dazzled:[],hits:0,ended:null,
  minute:[],darkEmpty:0,darkEmptyHigh:0,lastBrake:0};
}

export function reach(d){return BEAM_REACH[d.beams]*(1-.6*d.dazzle);}
export function glareFrom(car,gap){if(gap<=0||gap>450)return 0;return (car.high?1:.25)*Math.pow(1-gap/450,1.6);}
export function laneState(y){return y-CAR_HALF<-LANE/2-.1?'edge':y+CAR_HALF>LANE/2+.1?'centre':'in';}

const STEER_K=.006;
// One step. input: {throttle 0–1, brake 0–1, steer −1…1 (left positive)}. Returns the notable things that happened.
export function step(d,input,dt){
 const events=[];if(d.ended)return events;
 const {plan}=d;d.time+=dt;
 d.wheel+=clamp(input.steer-d.wheel,-2.5*dt,2.5*dt);
 if(input.brake>0&&d.cruise!==null){d.cruise=null;events.push({type:'cruise-off'});}
 const shoulder=laneState(d.y)==='edge'&&d.y<-LANE/2-.2;
 let a=input.brake>0?-8*input.brake:input.throttle>0?2.2*input.throttle:d.cruise!==null?clamp((d.cruise-d.v)*.8,-1.5,1.2):-.35-.0006*d.v*d.v;
 if(shoulder)a-=.8;
 d.v=clamp(d.v+a*dt,0,42);
 const k=curvatureAt(plan,d.s),wind=windAt(plan,d.time)*clamp(d.v/NOMINAL,0,1.3);
 d.psi+=((d.wheel*STEER_K+wind-k)*d.v-.15*d.psi)*dt;
 d.y+=d.v*Math.sin(d.psi)*dt;const ds=d.v*Math.cos(d.psi)*dt;d.s+=ds;d.heading+=k*ds;
 // lane keeping, by minute; a deliberate swerve round debris is not drift
 // the swerve lasts until you are back in lane (or 8 s after passing)
 const avoiding=d.plan.debris.some(o=>o.seen!==null&&(!o.outcome||(!o.back&&d.time-o.passedAt<8)));
 for(const o of d.plan.debris)if(o.outcome&&!o.back&&laneState(d.y)==='in')o.back=true;
 const m=Math.floor(d.time/60),b=d.minute[m]??={n:0,sum:0,sq:0,departures:0};if(!avoiding){b.n++;b.sum+=d.y;b.sq+=d.y*d.y;}
 const lane=laneState(d.y);
 if(lane!=='in'&&d.lane==='in'&&!avoiding){d.departures.push({time:d.time,side:lane});b.departures++;events.push({type:'departure',side:lane});}
 if(lane!=='in')d.lane=lane;else if(Math.abs(d.y)<LANE/2-CAR_HALF-.15)d.lane='in';
 if(d.y<-LANE/2-SHOULDER||d.y>OPPOSITE_EDGE+.6){d.ended={reason:'off-road',time:d.time};events.push({type:'end',reason:'off-road'});return events;}
 // oncoming traffic
 while(d.nextCar<plan.oncoming.length&&plan.oncoming[d.nextCar].at<=d.time){const c=plan.oncoming[d.nextCar++];d.cars.push({...c,s:d.s+950,flashUntil:0,dazzledBy:false,checked:false});}
 let glare=0;
 for(const c of d.cars){c.s-=c.speed*dt;const gap=c.s-d.s;
  if(c.high&&c.dipAt!==null&&gap<c.dipAt)c.high=false;
  if(!c.checked&&gap<DIP_GAP){c.checked=true;if(d.beams==='high'){c.dazzledBy=true;c.flashUntil=d.time+.7;d.dazzled.push({time:d.time});events.push({type:'dazzled-them'});}}
  glare=Math.max(glare,glareFrom(c,gap));
  if(Math.abs(gap)<4.6&&d.y+CAR_HALF>LANE-.95){d.ended={reason:'head-on',time:d.time};events.push({type:'end',reason:'head-on'});return events;}
 }
 d.cars=d.cars.filter(c=>c.s-d.s>-60);
 // photostress: the eye recovers from glare more slowly than the glare arrives
 d.dazzle=glare>d.dazzle?glare:Math.max(glare,d.dazzle-dt*.55);
 // high-beam use on empty dark road
 if(darknessAt(plan,d.s)>.5&&!d.cars.some(c=>c.s-d.s<600&&c.s-d.s>0)){d.darkEmpty+=dt;if(d.beams==='high')d.darkEmptyHigh+=dt;}
 // debris
 const lit=reach(d);
 for(const o of plan.debris){
  if(o.outcome)continue;const ahead=o.s-d.s;if(ahead>lit+5)break;
  if(o.seen===null&&ahead<=lit){o.seen=d.time;o.reach=ahead;o.glare=d.dazzle;o.base={steer:input.steer,throttle:input.throttle};}
  if(o.seen!==null&&o.response===null&&(input.brake>0||Math.abs(input.steer-o.base.steer)>.3||(o.base.throttle>0&&input.throttle===0)))o.response=d.time-o.seen;
  if(ahead<=0){const hit=Math.abs(d.y-o.y)<CAR_HALF+o.half;o.outcome=hit?'hit':o.response===null?'clear':'avoided';o.speed=d.v;o.passedAt=d.time;
   if(hit){d.hits++;d.v*=.65;events.push({type:'hit',debris:o});}else events.push({type:'passed',debris:o});}
 }
 if(d.time>=plan.total){d.ended={reason:'complete',time:d.time};events.push({type:'end',reason:'complete'});}
 return events;
}

export function toggleBeams(d){d.beams=d.beams==='high'?'low':'high';return d.beams;}
export function toggleCruise(d){d.cruise=d.cruise===null&&d.v>10?d.v:null;return d.cruise;}

const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
// What the drive showed, for the report.
export function summary(d){
 const wobble=d.minute.map((b,i)=>({minute:i,sd:b.n?Math.sqrt(Math.max(0,b.sq/b.n-(b.sum/b.n)**2)):0,departures:b.departures}));
 const debris=d.plan.debris.filter(o=>o.outcome).map(o=>({time:o.seen,label:o.label,kind:o.kind,reach:o.reach,response:o.response,outcome:o.outcome,dazzled:o.glare>.3}));
 const third=Math.max(1,Math.floor(wobble.length/3)),full=wobble.filter(w=>w.minute<Math.floor(d.time/60));
 const early=mean(full.slice(0,third).map(w=>w.sd)),late=mean(full.slice(-third).map(w=>w.sd));
 const responses=debris.filter(o=>o.response!==null).map(o=>o.response);
 return {reason:d.ended?.reason??'stopped',time:d.time,distance:d.s,debris,wobble,early,late,
  drift:early!==null&&late!==null&&full.length>=3?late-early:null,
  departures:d.departures.length,hits:d.hits,meanResponse:mean(responses),slowest:responses.length?Math.max(...responses):null,
  oncoming:d.nextCar,dazzled:d.dazzled.length,highBeamShare:d.darkEmpty>5?d.darkEmptyHigh/d.darkEmpty:null};
}
