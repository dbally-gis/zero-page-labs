// Windshield optics are illustrative. Geometry projection ties glare and spray to the scene.
import {hasRain,oncomingGlare} from './driving-coach.mjs?v=night-driving-20261205';
const glassState=new WeakMap();
const hash=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};
export function wiperAngle(time,mode){return mode==='off'?-.98:Math.sin(time*(mode==='fast'?5.5:2.6))*.95;}
export function drawWeatherGlass(canvas,run,state,frame=null){
 const active=['rain','glare','night','fog'].includes(run?.kind)&&run.camera!=='outside';canvas.hidden=!active;if(!active){glassState.delete(canvas);return;}
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const c=canvas.getContext('2d');c.clearRect(0,0,w,h);const t=run.time;
 if(run.kind==='fog'){
  if(run.lights==='off')return;
  const beam=c.createRadialGradient(w*.5,h*.59,0,w*.5,h*.59,w*.46);
  const density=run.density==='dense'?1:.52;
  beam.addColorStop(0,`rgba(224,235,227,${density*(run.lights==='high'?.38:.12)})`);
  beam.addColorStop(.45,`rgba(216,229,226,${density*(run.lights==='high'?.20:.055)})`);
  beam.addColorStop(1,'rgba(213,225,224,0)');
  c.fillStyle=beam;c.fillRect(0,0,w,h);
  return;
 }
 if(run.kind==='glare'){
  const source=frame?.sun??{x:.5+Math.sin(state.heading)*1.8,y:.35,visible:true},sx=w*source.x,sy=h*source.y;
  c.save();if(run.visor){c.beginPath();c.rect(0,h*.22,w,h*.78);c.clip();}
  if(source.visible){const g=c.createRadialGradient(sx,sy,2,sx,sy,w*.72);g.addColorStop(0,'rgba(255,255,236,.98)');g.addColorStop(.06,'rgba(255,245,194,.95)');g.addColorStop(.25,'rgba(255,224,157,.57)');g.addColorStop(.65,'rgba(255,229,184,.22)');g.addColorStop(1,'rgba(255,240,210,0)');c.fillStyle=g;c.fillRect(0,0,w,h);c.save();c.translate(sx,sy);c.rotate(-.16);const flare=c.createLinearGradient(-w*.45,0,w*.45,0);flare.addColorStop(0,'rgba(255,238,184,0)');flare.addColorStop(.5,'rgba(255,245,204,.13)');flare.addColorStop(1,'rgba(255,238,184,0)');c.fillStyle=flare;c.fillRect(-w*.45,-2,w*.9,4);c.restore();c.fillStyle='#fffce9';c.beginPath();c.arc(sx,sy,Math.max(5,w*.012),0,Math.PI*2);c.fill();
   c.strokeStyle='rgba(255,240,200,.07)';c.lineWidth=1;for(let i=0;i<35;i++){const x=hash(i+81)*w,y=hash(i+19)*h;c.beginPath();c.ellipse(x,y,20+hash(i)*30,2,.25,0,Math.PI*2);c.stroke();}}
  c.restore();if(run.visor){const shade=c.createLinearGradient(0,0,0,h*.22);shade.addColorStop(0,'#172224');shade.addColorStop(1,'#424b48');c.fillStyle=shade;c.fillRect(0,0,w,h*.22);}return;
 }
 if(run.kind==='night'){
  const glare=oncomingGlare(run,state);
  const rain=hasRain(run);
  for(const lamp of frame?.oncoming??[]){
   if(!lamp.visible||glare<=0)continue;
   const x=w*lamp.x,y=h*lamp.y;
   const spread=Math.max(14,w*(rain?.48:.35)*Math.sqrt(glare));
   const bloom=c.createRadialGradient(x,y,0,x,y,spread);
   bloom.addColorStop(0,`rgba(255,251,230,${Math.min(1,.48+glare)})`);
   bloom.addColorStop(.12,`rgba(230,240,255,${glare*(rain?.89:.75)})`);
   bloom.addColorStop(1,'rgba(220,231,255,0)');
   c.fillStyle=bloom;c.fillRect(x-spread,y-spread,spread*2,spread*2);
  }
  if(!rain){glassState.delete(canvas);return;}
 }
 const night=run.weather==='night';let data=glassState.get(canvas);if(!data||data.run!==run){data={run,lastClear:new Float64Array(340).fill(-100),previousTime:t};glassState.set(canvas,data);}
 c.fillStyle=run.severeRain?'rgba(105,135,157,.18)':night?'rgba(8,20,35,.06)':'rgba(150,180,195,.06)';c.fillRect(0,0,w,h);
 const angle=wiperAngle(t,run.wipers);
 for(let i=0;i<340;i++){const x=hash(i+1)*w,y=((hash(i+701)+t*(.008+hash(i+31)*.016))%1)*h;let swept=false;
  if(run.wipers!=='off')for(const px of [.23,.66]){const dx=x-w*px,dy=y-h*.93,a=Math.atan2(dx,-dy);if(Math.hypot(dx,dy)<h*.73&&Math.abs(a-angle)<.22)swept=true;}
  if(swept)data.lastClear[i]=t;const alpha=Math.min(1,Math.max(0,(t-data.lastClear[i])/.85));if(alpha<.02)continue;
  const r=1.1+hash(i+63)*2.4;c.fillStyle=`rgba(31,64,80,${alpha*.26})`;c.beginPath();c.ellipse(x,y,r,r*1.5,.2,0,Math.PI*2);c.fill();c.strokeStyle=`rgba(216,237,246,${alpha*(night?.38:.67)})`;c.lineWidth=.8;c.beginPath();c.ellipse(x-.3,y-.6,r*.8,r*1.15,.2,Math.PI,Math.PI*1.9);c.stroke();
  if(i%4===0){c.strokeStyle=`rgba(203,226,238,${alpha*.24})`;c.beginPath();c.moveTo(x,y+3);c.lineTo(x-1,y+11+r*3);c.stroke();}}
 const lead=frame?.lead??{x:.5,y:.47,visible:true},gap=Math.max(1,run.leadX-state.x),spray=Math.max(0,1-gap/65)*.50;
 if(lead.visible){const mist=c.createRadialGradient(w*lead.x,h*lead.y,2,w*lead.x,h*lead.y,w*Math.min(.55,12/gap+.12));mist.addColorStop(0,`rgba(182,203,215,${spray})`);mist.addColorStop(1,'rgba(182,203,215,0)');c.fillStyle=mist;c.fillRect(0,0,w,h);}
 if(night&&run.lights!=='off'){const glare=c.createRadialGradient(w*.5,h*.55,1,w*.5,h*.55,w*.45);glare.addColorStop(0,`rgba(224,229,217,${run.lights==='high'?.23:.05})`);glare.addColorStop(1,'rgba(255,222,181,0)');c.fillStyle=glare;c.fillRect(0,0,w,h);}
 if(run.wipers!=='off')for(const px of [.23,.66]){const x=w*px,y=h*.93,tipX=x+Math.sin(angle)*h*.66,tipY=y-Math.cos(angle)*h*.66;c.strokeStyle='#101c22';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(tipX,tipY);c.stroke();c.lineWidth=5;c.beginPath();c.moveTo(x+(tipX-x)*.50,y+(tipY-y)*.50);c.lineTo(tipX,tipY);c.stroke();}data.previousTime=t;
}
