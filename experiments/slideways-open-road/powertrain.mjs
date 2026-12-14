import {sweep} from './windshield.mjs'
// Firing harmonics, closed-window cutoff and road coupling.
export const voices={
 sedan:[[0,1,.22,.08,.06],730,.86],coupe:[[0,1,.46,.27,.2,.07,.1],1430,1.12],
 truck:[[0,1,.17,.48,.24,.25],890,1.08],van:[[0,1,.54,.18,.25,.14,.09],1130,1.24],
 suv:[[0,1,.32,.19,.07,.06],590,.82],wagon:[[0,1,.24,.33,.12,.03],660,.94]
}
export function powertrain(ctx,engine,volume,harmGain,roadNoise,noise){
 const filter=ctx.createBiquadFilter(),bus=ctx.createGain(),rub=ctx.createBiquadFilter(),wipe=ctx.createGain()
 bus.gain.value=wipe.gain.value=0
 filter.Q.value=.4;rub.type='bandpass';rub.Q.value=1.2
 volume.connect(filter);harmGain.connect(filter);filter.connect(bus);roadNoise.connect(bus)
 noise.connect(rub).connect(wipe).connect(bus);bus.connect(ctx.destination)
 let previous,gear,tick,model
 function sound(hz,amp,length){
  const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime
  osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.43,t+length)
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amp,t+.004)
  env.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(env).connect(bus);osc.start(t);osc.stop(t+length)
 }
 return (g,active,level,wipers,wet)=>{
  const [partials,cutoff,road]=voices[g.vehicle]||voices.sedan
  const set=(p,v)=>p.setTargetAtTime(v,ctx.currentTime,.045)
  if(g.vehicle!==model){
   model=g.vehicle;engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials)))
  }
  set(bus.gain,active?level:0)
  set(filter.frequency,g.life.window?3000:cutoff*(.85+.6*g.load))
  const phase=sweep(g.elapsed)/1.51
  set(rub.frequency,430+phase*670)
  set(wipe.gain,wipers?(wet?.044:.071)*Math.abs(Math.sin(phase*Math.PI)):0)
  const beat=g.life.blink?Math.floor((g.elapsed-g.life.blinked)*2.7):null
  if(active&&previous===g){
   if(gear!==g.gear&&g.v>2)sound(124,.048,.14)
   if(beat!=null&&beat!==tick)sound(beat%2?936:1470,.026,.037)
  }
  previous=active?g:null;gear=g.gear;tick=beat
  return road
 }
}
