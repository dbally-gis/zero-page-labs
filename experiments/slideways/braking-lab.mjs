import {createPedalKeys} from './driving-keys.mjs?v=technique-20261130';
import {formatDistance} from './units.mjs?v=technique-20261130';

const grip = {dry:.86,wet:.59,snow:.29,ice:.13};
const worn = {dry:.91,wet:.66,snow:.67,ice:.76};
const lockedGrip = {dry:.72,wet:.68,snow:1.02,ice:.56};
const start = -25;
const escapeStart = 25;
const escapeEnd = 46;
const laneCenter = 3.4;
const steeringGain = .36;

export function brakeRun(setup) {
  return {setup:{...setup}, x:start, y:0, speed:setup.mph*.44704, brakeAt:null,
    steer:0, locked:false, stopped:false, escapeSamples:0, missedEscape:false};
}

export function advanceBrakeRun(run,dt,brake,steer=0,throttle=0) {
  if(run.stopped)return;
  const {surface,tread,abs,escape}=run.setup;
  if(brake && run.brakeAt===null)run.brakeAt=run.x;
  run.locked=brake&&!abs&&run.speed>0;
  const traction=grip[surface]*(tread==='worn'?worn[surface]:1);
  const decel=brake?9.81*traction*(run.locked?lockedGrip[surface]:1)
    :-throttle*Math.min(2.7,Math.max(0,33.5-run.speed));
  const time=decel>0?Math.min(dt,run.speed/decel):dt;
  const distance=(run.speed-decel*time/2)*time;
  run.x+=distance;
  run.speed=Math.max(0,run.speed-decel*time);
  run.steer=steer;
  if(!run.locked)run.y=Math.min(laneCenter,Math.max(-1.25,run.y-steer*distance*traction*steeringGain));
  if(escape&&run.x>=escapeStart&&run.x<=escapeEnd){
    run.escapeSamples++;
    if(run.y<2.6)run.missedEscape=true;
  }
  run.stopped=brake&&(time<dt || run.speed<1e-8);
  if(run.stopped)run.speed=0;
}

export function advanceSignalStop(run,dt,steer=0) {
  const approach=run.x<0?Math.min(dt,-run.x/run.speed):0;
  if(approach>0)advanceBrakeRun(run,approach,false,steer);
  if(approach<dt)advanceBrakeRun(run,dt-approach,true,steer);
}

export function stopMetrics(run) {
  return {before:Math.max(0,run.brakeAt??0),after:run.brakeAt===null?0:run.x-run.brakeAt,
    total:Math.max(0,run.x),early:(run.brakeAt??0)<0};
}

export function mountBrakingLab() {
  const $=id=>document.getElementById('brake-'+id);
  const dialog=$('lab'), canvas=$('lane'), ctx=canvas.getContext('2d');
  let runs=[], ghost=null, previous=null, last=null, completed=false, frame=0, time=0, held=false, steer=0, replay=false;
  let pedals={brake:0,throttle:0};
  const directions=new Set();
  function setPedals(next){
    pedals=next;
    for(const [id,value] of [['apply',pedals.brake],['throttle',pedals.throttle]]){
      $(id).setAttribute('aria-pressed',String(Boolean(value)));
    }
  }
  const pedalKeys=createPedalKeys(()=>pedals,setPedals);
  function clearControls(){
    pedalKeys.clear();
    setPedals({brake:0,throttle:0});
    directions.clear();
    steer=0;
  }
  const config=()=>({surface:$('surface').value,tread:$('tread').value,abs:$('abs').value==='on',
    mph:Number($('speed').value),escape:$('exercise').value==='escape'});
  const distance=m=>`${formatDistance(m,'imperial')} / ${formatDistance(m,'metric')}`;
  const title=r=>`${r.setup.surface} · ${r.setup.tread} tread · ABS ${r.setup.abs?'on':'off'}`;
  const paint=(overview=false)=>{
    const w=canvas.width,h=canvas.height, rows=runs.length||1;
    const origin=overview?Math.min(start,...runs.map(r=>r.brakeAt??0)):((runs[0]?.x??start)-12);
    const far=overview?Math.max(50,...runs.map(r=>r.x+10),(ghost?.x??0)+10):origin+105;
    const px=x=>45+(x-origin)/(far-origin)*(w-85), row=h/rows;
    ctx.fillStyle=runs[0]?.setup.surface==='snow'?'#dce4e5':'#9ba78c';ctx.fillRect(0,0,w,h);
    for(const [i,r] of (runs.length?runs:[brakeRun(config())]).entries()){
      const y=row*(i+.52);
      ctx.fillStyle=r.setup.surface==='snow'?'#7f929a':r.setup.surface==='ice'?'#648090':r.setup.surface==='wet'?'#32434a':'#424b4b';
      ctx.fillRect(0,y-44,w,88);
      ctx.strokeStyle='#fbf0cf';ctx.setLineDash([14,13]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();ctx.setLineDash([]);
      if(r.setup.escape){ctx.fillStyle='#506b59';ctx.fillRect(px(escapeStart),y-44,px(escapeEnd)-px(escapeStart),42);ctx.fillStyle='#fff';ctx.fillText('LEFT ESCAPE LANE',px(escapeStart)+5,y-29);}
      const marker=(x,label,color)=>{if(px(x)<5||px(x)>w-5)return;ctx.fillStyle=color;ctx.fillRect(px(x)-1,y-44,3,88);ctx.fillText(label,Math.min(w-74,px(x)+5),y+62);};
      ctx.font='bold 15px system-ui';marker(0,'SIGNAL','#ffe090');
      if(overview&&r.brakeAt!==null&&Math.abs(r.brakeAt)>.5)marker(r.brakeAt,'BRAKE','#ffab81');
      if(r.stopped)marker(r.x,replay?'STOP':'YOUR STOP','#fff');
      if(ghost&&i===0){
        const ghostX=px(ghost.x);
        ctx.strokeStyle='#bfeaff';ctx.lineWidth=2;
        ctx.setLineDash([5,3]);ctx.strokeRect(ghostX-20,y-32,40,22);ctx.setLineDash([]);
        ctx.strokeRect(ghostX-10,y-28,12,14);
        if(ghost.stopped){
          ctx.beginPath();ctx.moveTo(ghostX,y-34);ctx.lineTo(ghostX,y-49);ctx.stroke();
          ctx.fillStyle='#14262c';ctx.fillText('GHOST STOP',Math.max(4,Math.min(w-105,ghostX-36)),y-55);
        }
      }
      if(!overview&&r.locked){ctx.fillStyle='#1d2629';ctx.fillRect(px(r.x)-44,y+10,30,4);ctx.fillRect(px(r.x)-44,y+30,30,4);}
      const carY=y+21-r.y*12;
      ctx.save();ctx.translate(px(r.x),carY);ctx.rotate(r.locked?0:r.steer*.085);
      ctx.fillStyle=i?'#8a6ada':'#178b81';ctx.fillRect(-20,-11,40,22);
      ctx.fillStyle='#20363c';ctx.fillRect(-14,-8,12,16);ctx.fillStyle='#a8d7dc';ctx.fillRect(0,-8,8,16);
      ctx.fillStyle=(r.locked||(i===0&&!replay?pedals.brake:r.brakeAt!==null))?'#ff6f68':'#b95850';ctx.fillRect(-21,-8,3,5);ctx.fillRect(-21,3,3,5);
      ctx.restore();ctx.fillStyle='#162323';ctx.fillText(title(r),14,i*row+21);
    }
  };
  function complete(){
    completed=true;
    clearControls();
    if(!replay){previous=last;last={...runs[0]};}
    $('results').replaceChildren();
    for(const run of runs){
      const {before,after,total,early}=stopMetrics(run);
      const p=document.createElement('p');
      p.textContent=`${title(run)} · ${run.setup.mph} mph (${Math.round(run.setup.mph*1.609344)} km/h). Before braking: ${distance(before)}. After first brake: ${distance(after)}. ${early?`Braked ${distance(-run.brakeAt)} before the signal. `:`Signal to stop: ${distance(total)}. `}${run.setup.escape?(run.escapeSamples?(run.missedEscape?'Outside the marked escape lane.':'Cleared the marked escape lane.'):'Stopped before the escape zone.'):''}`;
      $('results').append(p);
    }
    if(ghost&&ghost.stopped){
      const delta=runs[0].x-ghost.x;
      const p=document.createElement('p');
      p.textContent=`Ideal ghost · full brake at the signal: ${distance(ghost.x)}. ${Math.abs(delta)<.05?'Your stop matched the ghost.':`You stopped ${distance(Math.abs(delta))} ${delta>0?'past':'before'} the ghost.`}`;
      $('results').append(p);
    }
    $('status').textContent=replay?'Both replays braked at the yellow line.':runs[0].setup.surface==='dry'?'Now select wet pavement and compare at the same brake point.':'Change one setting to see what changes the stop.';
    $('compare').disabled=!last;
    paint(true);
  }
  function tick(now){
    let dt=Math.min(.05,(now-time)/1000);time=now;
    if(replay)for(const run of runs)advanceSignalStop(run,dt,steer);
    else{
      advanceBrakeRun(runs[0],dt,pedals.brake,steer,pedals.throttle);
      if(ghost)advanceSignalStop(ghost,dt);
    }
    if(runs.every(r=>r.stopped)&&(!ghost||ghost.stopped)){frame=0;complete();return;}
    const r=runs[0];
    if(r.x>360&&!replay&&!pedals.brake){clearControls();$('status').textContent='You passed the test lane. Start another run and brake at the signal.';frame=0;return;}
    const mph=Math.round(r.speed/.44704);
    $('status').textContent=`${mph} mph / ${Math.round(r.speed*3.6)} km/h · ${r.locked?'Wheels locked':r.stopped?'Stopped':pedals.brake&&!replay||replay&&r.x>=0?'Braking':pedals.throttle?'Accelerating':r.x>=0?'BRAKE NOW':'Approaching brake signal'}`;
    paint();frame=requestAnimationFrame(tick);
  }
  function begin(compare=false){
    cancelAnimationFrame(frame);
    replay=compare;
    const next=config(), both=last&&JSON.stringify(next)===JSON.stringify(last.setup)&&previous?previous.setup:last?.setup;
    runs=compare?[brakeRun({...both,escape:next.escape}),brakeRun(next)]:[brakeRun(next)];
    ghost=!compare&&!next.escape?brakeRun(next):null;
    completed=false;clearControls();held=false;
    $('results').replaceChildren();$('compare').disabled=true;
    canvas.focus();time=performance.now();paint();frame=requestAnimationFrame(tick);
  }
  function command(key,down){
    if(!frame||replay||completed)return;
    if(key==='arrowdown'||key==='arrowup'){
      if(down)pedalKeys.down(key);
      else pedalKeys.up(key);
      return;
    }
    if(down)directions.add(key);
    else directions.delete(key);
    steer=Number(directions.has('arrowright'))-Number(directions.has('arrowleft'));
  }
  const arrowKeys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  dialog.addEventListener('keydown',e=>{
    if(!arrowKeys.includes(e.key)||e.target.tagName==='SELECT')return;
    e.preventDefault();e.stopPropagation();command(e.key.toLowerCase(),true);
  });
  dialog.addEventListener('keyup',e=>{
    if(!arrowKeys.includes(e.key))return;
    e.stopPropagation();command(e.key.toLowerCase(),false);
  });
  $('apply').onclick=()=>{if(frame&&!completed&&!replay)setPedals({brake:pedals.brake?0:1,throttle:0});};
  $('throttle').onclick=()=>{if(frame&&!completed&&!replay)setPedals({brake:0,throttle:pedals.throttle?0:1});};
  window.addEventListener('blur',clearControls);
  for(const key of ['left','right']){
    const button=$(key),arrow=key==='left'?'arrowleft':'arrowright';
    button.onpointerdown=e=>{held=true;button.setPointerCapture(e.pointerId);command(arrow,true);};
    button.onlostpointercapture=()=>{if(held)command(arrow,false);held=false;};
    button.onkeydown=e=>{if(e.key===' '||e.key==='Enter')command(arrow,true);};
    button.onkeyup=e=>{if(e.key===' '||e.key==='Enter')command(arrow,false);};
  }
  $('start').onclick=()=>begin();
  $('compare').onclick=()=>begin(true);
  $('close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame);frame=0;clearControls();
    if(!completed){
      runs=[];ghost=null;
      $('status').textContent='Start a run to measure your stop.';
    }
  });
  return ()=>{
    dialog.showModal();
    $('compare').disabled=!last;
    paint(completed);
  };
}
