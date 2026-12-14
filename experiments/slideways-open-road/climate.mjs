import {clamp} from './drive.mjs'
// Preset start hours. A minute on the road advances the sun by 24 minutes.
const presets={
 Sunrise:[6.38,'#6c9ac0','#ffcea1','#ffce88',2.72,1.55,335],
 Noon:[12,'#367fc1','#ccecff','#fff3dc',2.72,1.85,415],
 Rain:[15,'#475865','#aec0bf','#c6ddfc',.32,1.25,160],
 Night:[22,'#050b1d','#1c2b45','#819cca',.16,.28,139],
 'Golden hour':[17.4,'#758ab1','#ff9d61','#ffb661',2.66,1.38,300],
 Storm:[16,'#263140','#697c85','#90adce',.26,.81,119],
 'After rain':[16,'#4483a8','#f1dfba','#ffe2ab',2.28,1.67,275],
 Fog:[7,'#909caa','#c6cecc','#fff6cc',.36,1.64,68]
}
export const conditions=Object.keys(presets)
export function forecast(t,l){
 const q=(t+(l?.days?.offset||0)*150)%600
 return q<135?'Clear until the front arrives':q<180?'Rain approaching':q<250?'Showers, thunder to follow':q<295?'Storm passing':q<370?'Clearing skies':'Fair weather'
}
export function climate(mode,t,l){
 const seed=l?.days?.weatherSeed,roam=seed!=null
 const q=roam?((t+seed*420)%(410+seed*90)):(t+(l?.days?.offset||0)*150)%600
 const live=l?.days?.auto
 const front=live?clamp(Math.min((q-135)/50,(325-q)/40),0,1):0
 const bank=roam&&live?clamp(Math.min((q-328)/30,(406-q)/24),0,1):0
 const snow=l?.season===3&&(!roam||front>.32)
 const [start,top,bottom,light,power,fill,fog]=presets[mode]
 const hour=(start+t/(roam?55:l?.days?.morning?300:150)+(l?.days?.offset||0))%24,solar=(hour-6)*Math.PI/13
 const elevation=Math.sin(solar),day=clamp((elevation+.09)*5,0,1)
 const storm=!snow&&(mode==='Storm'||live&&q>=250&&q<295),rain=!snow&&(storm||mode==='Rain'||front>.6),wet=rain||mode==='After rain'||(l?.days?.puddles||0)>.28
 const flash=storm?Math.pow(Math.max(0,1-Math.abs((t%24)-10)*2),3):0
 const mins=Math.floor(hour*60)
 const clock=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')
 const gust=roam?front*(.65+.35*Math.sin(t*1.3)):0
 const label=snow?'Snow':storm?'Thunderstorm':rain?'Showers':bank>.4?'Fog':wet?'Wet pavement':front>.2?'Clouds gathering':day<.45?'Night':hour>17?'Evening':hour<9?'Morning':'Clear'
 return {start,hour,front,snow,bank,gust,label,top,bottom,light,power:power*(1-front*.8),fill,fog:snow?125:fog*(1-.56*front)*(1-.82*bank),solar,elevation,day,storm,rain,wet,flash,clock,
  night:day<.45,beam:day<.6||rain||snow||bank>.4||mode==='Fog',sun:!rain&&mode!=='Fog'?day:0}
}
export function motion(g){
 const lat=clamp(g.v*g.v*Math.tan(g.steer)/2.7,-8,8)
 const bump=(Math.sin(g.s*1.86)+.34*Math.sin(g.s*4.63))*.00023*Math.abs(g.v)
 if(g.life){
  const [a,b,c,d]=g.life.springs
  const scale=g.life.comfort??1
  return {lat,bump:(bump+(a+b+c+d)*.16)*scale,roll:(a+c-b-d)*.145*scale,pitch:(a+b-c-d)*.124*scale}
 }
 return {lat,bump,roll:lat*.004,pitch:clamp((g.acceleration||0)*.0035,-.03,.018)}
}

export function accumulate(l,sky,dt){
 const d=l.days
 if(!d)return
 l.rain=sky.rain
 d.depth=clamp(d.depth+dt*(sky.snow?.034:-.055),0,1)
 d.puddles=clamp(d.puddles+dt*(sky.rain?.075:-.013),0,1)
}
