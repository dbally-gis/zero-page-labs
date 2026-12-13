// Bounded, deterministic fallback for offline play. Two resonant voices and a bicycle freewheel.
export function reaction(rate,rider){
 const length=Math.ceil(rate*3.25),data=new Float32Array(length)
 let seed=42387
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
 function cry(offset,duration,pitch,level){
  const bands=[850,1290,2800].map(hz=>{
   const r=Math.exp(-Math.PI*hz*.19/rate)
   return {a:2*r*Math.cos(6.283*hz/rate),b:r*r,x:0,y:0}
  })
  let phase=0,jitter=0
  const start=Math.floor(offset*rate)
  for(let i=0;i<duration*rate;i++){
   const t=i/rate,u=t/duration
   jitter+=.045*(noise()-jitter)
   const hz=pitch*(.63+.58*(1-Math.exp(-24*t))-.44*u*u+.072*Math.sin(t*34)+jitter*.34)
   phase=(phase+hz/rate)%1
   const air=noise(),pulse=Math.sin(phase*6.283)*Math.exp(-phase*3.1)
   const raw=pulse+.065*air+.12*Math.sin(t*183)*pulse
   let voice=0
   for(const b of bands){
    const value=raw+b.a*b.x-b.b*b.y
    b.y=b.x;b.x=value;voice+=value
   }
   const breath=Math.min(1,t*23,(1-u)*5)*(.78+.22*Math.sin(16*t))
   data[start+i]+=level*breath*Math.tanh(.34*voice)
  }
 }
 cry(.09,1.21,rider?599:564,.21)
 cry(1.29,.42,298,.105)
 cry(1.86,.81,251,.088)
 // Secondary strike, then an uneven series of wet taps on the glass.
 for(let j=0;j<42;j++){
  const start=Math.floor((.092+.44*((noise()+1)/2)**3)*rate)
  const freq=260+1150*(noise()+1)
  for(let i=0;i<rate*.08;i++){
   const t=i/rate
   data[start+i]+=.039*Math.exp(-80*t)*(noise()+Math.sin(t*freq*6.283*(1-4*t)))
  }
 }
 if(rider){
  let at=.16
  for(let j=0;j<32;j++){
   const hz=[1250,1855,2720,911][j%4],start=Math.floor(rate*at)
   for(let i=0;i<rate*.18;i++){
    const t=i/rate
    data[start+i]+=.095*Math.exp(-25*t-j*.057)*(Math.sin(6.283*t*hz)+noise()*.44)
   }
   at+=.022+j*.0035
  }
 }
 for(let i=0;i<length;i++)data[i]=.22*Math.tanh(data[i]*4)
 return data
}
