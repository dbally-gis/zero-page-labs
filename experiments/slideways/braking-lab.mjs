import {createRunEnding} from './run-ending.mjs?v=run-ending-20261130';
import {TRANSFER_LEAD,YIELD_LINE} from './braking-route.mjs?v=learner-path-20261130';
import {CARS,createState,step} from './physics.mjs?v=brake-lessons-20261130';
import {BARRIER,BARRIER_LEFT,ESCAPE_EDGE,ROAD_RIGHT,drawBrakingDriver} from './braking-view.mjs?v=brake-lessons-20261130';
import {createPedalKeys} from './driving-keys.mjs?v=technique-20261130';
import {formatDistance} from './units.mjs?v=technique-20261130';

const grip = {dry:.86,wet:.59,snow:.29,ice:.13};
const worn = {dry:.91,wet:.66,snow:.67,ice:.76};
const lockedGrip = {dry:.72,wet:.68,snow:1.02,ice:.56};
const start = -25;
const laneCenter = 3.4;
const steeringGain = .36;

export function brakeRun(setup) {
  return {setup:{...setup}, x:start, y:0, speed:setup.mph*.44704, brakeAt:null,
    steer:0, locked:false, stopped:false,
    ...(setup.escape?{vehicle:createState({x:start,vx:setup.mph*.44704}),path:[{x:start,y:0}],lockAt:null}: {})};
}

function advanceEscape(run,dt,brake,steer,throttle){
  const {vehicle,setup}=run;
  run.locked=Boolean(brake&&!setup.abs);
  if(run.locked&&run.lockAt===null)run.lockAt={x:run.x,y:run.y};
  const surfaceGrip=grip[setup.surface]*(setup.tread==='worn'?worn[setup.surface]:1);
  const scale=surfaceGrip*(run.locked?lockedGrip[setup.surface]:1)/.95;
  step(vehicle,{brake,steer:-steer*.34,throttle},CARS.pickup,'dry','allseason',dt,
    {flatTerrain:true,gripScale:scale,absSteering:setup.abs,lockBrakes:run.locked});
  run.x=vehicle.x;run.y=vehicle.y;run.heading=vehicle.heading;
  run.speed=Math.hypot(vehicle.vx,vehicle.vy);
  run.steer=vehicle.steer;
  const {heading,x,y}=vehicle;
  const c=Math.cos(heading),s=Math.sin(heading);
  const halfLength=CARS.pickup.length/2,halfWidth=CARS.pickup.width/2;
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>[
    x+a*halfLength*c-b*halfWidth*s,y+a*halfLength*s+b*halfWidth*c,
  ]);
  const crossing=[];
  for(const [i,[x0,y0]] of corners.entries()){
    const [x1,y1]=corners[(i+1)%corners.length];
    if((x0<=BARRIER&&x1>BARRIER)||(x1<=BARRIER&&x0>BARRIER)){
      crossing.push(y0+(y1-y0)*(BARRIER-x0)/(x1-x0));
    }
  }
  run.contact=crossing.length>0&&Math.min(...crossing)<BARRIER_LEFT&&Math.max(...crossing)>-1.55;
  run.offRoad=corners.some(([,edge])=>edge<ROAD_RIGHT||edge>ESCAPE_EDGE);
  const atRest=brake&&run.speed<.32;
  run.cleared=!run.contact&&!run.offRoad&&corners.every(([edge])=>edge>BARRIER);
  run.stopped=Boolean(run.contact||run.offRoad||run.cleared||atRest);
  const prior=run.path.at(-1);
  if(run.stopped||Math.hypot(run.x-prior.x,run.y-prior.y)>.3)run.path.push({x:run.x,y:run.y});
}

export function advanceBrakeRun(run,dt,brake,steer=0,throttle=0) {
  if(run.stopped)return;
  const {surface,tread,abs,escape}=run.setup;
  if(brake && run.brakeAt===null)run.brakeAt=run.x;
  if(escape){advanceEscape(run,dt,brake,steer,throttle);return;}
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
  run.stopped=brake&&(time<dt || run.speed<1e-8);
  if(run.stopped)run.speed=0;
}


export function learnRoadOutcome(run,brake,dt){
  if(run.setup.lesson==='transfer'){
    if(run.x>=TRANSFER_LEAD-5){run.contact=true;run.stopped=true;}
    return;
  }
  if(run.setup.lesson!=='yield')return;
  const front=run.x+CARS.pickup.length/2;
  if(run.stopped&&brake&&front<YIELD_LINE){
    if(front>=YIELD_LINE-6)run.yielded=true;
    run.stopped=false;
  }
  run.crossing=(run.crossing??0)+dt;
  if(front>=YIELD_LINE&&(!run.yielded||run.crossing<5)){run.failedYield=true;run.stopped=true;}
  if(run.x>YIELD_LINE+9)run.stopped=true;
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

export function mountBrakingLab({onFreeDrive}={}) {
  const $=id=>document.getElementById('brake-'+id);
  const dialog=$('lab'), canvas=$('lane'), ctx=canvas.getContext('2d');
  const ending=createRunEnding($('stage'));
  let runs=[], ghost=null, previous=null, last=null, completed=false, frame=0, time=0, held=false, steer=0, replay=false;
  let pedals={brake:0,throttle:0}, lesson=null, dryLesson=null, prediction='';
  const learningSteps={
    dry:{title:'Dry stop',prompt:'Hold ↓ at the yellow line until the truck stops.',surface:'dry',mph:35,next:'wet'},
    wet:{title:'Wet stop',prompt:'Stop at the same starting speed. Compare both surfaces at the same brake point.',surface:'wet',mph:35,next:'transfer'},
    transfer:{title:'Stop for a car ahead',prompt:'A car is stopped ahead on wet pavement. Make a prediction, then decide when to brake.',surface:'wet',mph:35,next:'yield'},
    yield:{title:'Yield to cross traffic',prompt:'Stop before the white line. Wait for the crossing car to clear, then hold ↑ to proceed.',surface:'dry',mph:25,next:'escape'},
    escape:{title:'ABS on wet pavement',prompt:'At the yellow line, hold ↓ and steer left. Release ← when prompted while keeping the brake on.',surface:'wet',mph:35},
  };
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
    mph:Number($('speed').value),escape:$('exercise').value==='escape',lesson});
  const distance=m=>`${formatDistance(m,'imperial')} / ${formatDistance(m,'metric')}`;
  const title=r=>`${r.setup.surface} · ${r.setup.tread} tread · ABS ${r.setup.abs?'on':'off'}`;
  const escapeRuns=new Map();
  let replayPath=0;
  function animatePaths(now){
    replayPath ||= now;
    const fraction=Math.min(1,(now-replayPath)/1600);
    paint(true,fraction);
    if(fraction<1)frame=requestAnimationFrame(animatePaths);
    else{frame=0;replayPath=0;}
  }
  const paint=(overview=false,fraction=1)=>{
    if(!overview&&!replay){drawBrakingDriver(ctx,canvas,runs[0]??brakeRun(config()));return;}
    if(runs[0]?.setup.escape){
      const active=runs[0], paths=[...escapeRuns.values()];
      const w=canvas.width,h=canvas.height;
      const px=x=>45+(x-start)/(Math.max(BARRIER+10,...paths.map(r=>r.x))-start)*(w-90);
      const py=y=>h*.73-y*h*.058;
      ctx.fillStyle='#e1e8df';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#414e50';ctx.fillRect(0,py(ESCAPE_EDGE),w,py(ROAD_RIGHT)-py(ESCAPE_EDGE));
      ctx.fillStyle='#527262';ctx.fillRect(0,py(ESCAPE_EDGE),w,py(1.8)-py(ESCAPE_EDGE));
      ctx.fillStyle='#ffd354';ctx.fillRect(px(0),py(ESCAPE_EDGE),3,py(ROAD_RIGHT)-py(ESCAPE_EDGE));
      ctx.fillStyle='#ec7743';ctx.fillRect(px(BARRIER),py(BARRIER_LEFT),9,py(-1.55)-py(BARRIER_LEFT));
      ctx.font='bold 15px system-ui';ctx.fillStyle='#192b30';
      ctx.fillText('BRAKE CUE',px(0)+6,22);ctx.fillText('FOAM BARRIER',px(BARRIER)-70,h-12);
      paths.forEach((r,i)=>{
        ctx.strokeStyle=ctx.fillStyle=r.setup.abs?'#98ffdf':'#ffb8a1';
        ctx.lineWidth=r===active?5:3;ctx.setLineDash(r===active?[]:[8,5]);
        const points=r.path.slice(0,Math.max(1,Math.ceil(r.path.length*fraction)));
        ctx.beginPath();points.forEach(({x,y},j)=>j?ctx.lineTo(px(x),py(y)):ctx.moveTo(px(x),py(y)));ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();ctx.arc(px(points.at(-1).x),py(points.at(-1).y),6,0,Math.PI*2);ctx.fill();
        if(r.lockAt&&points.at(-1).x>=r.lockAt.x){ctx.fillRect(px(r.lockAt.x)-3,py(r.lockAt.y)-5,6,10);ctx.fillText('LOCK',px(r.lockAt.x)+5,py(r.lockAt.y)+21);}
        ctx.fillText(r.setup.abs?'ABS ON':'ABS OFF',14,py(ESCAPE_EDGE)+21+i*20);
      });
      return;
    }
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
      const marker=(x,label,color,offset=62)=>{if(px(x)<5||px(x)>w-5)return;ctx.fillStyle=color;ctx.fillRect(px(x)-1,y-44,3,88);ctx.fillText(label,Math.min(w-101,px(x)+5),y+offset);};
      ctx.font='bold 15px system-ui';if(r.setup.lesson==='transfer')marker(TRANSFER_LEAD,'STOPPED CAR','#ffe090');
      else if(r.setup.lesson==='yield')marker(YIELD_LINE,'YIELD LINE','#fff');
      else marker(0,'BRAKE CUE','#ffe090');
      if(overview&&r.brakeAt!==null)marker(r.brakeAt,'FIRST BRAKE','#ffab81',79);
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
  function showEnding(title,detail){
    const actions=[];
    if(!$('next').hidden)actions.push(['Next lesson',()=>$('next').click()]);
    if(!$('compare').hidden&&!$('compare').disabled&&!replay)actions.push(['Compare stops',()=>begin(true)]);
    actions.push(['Try again',()=>begin(replay)],['Review result',()=>$('results').scrollIntoView({block:'nearest'})]);
    if(onFreeDrive)actions.push(['Free drive',()=>{dialog.close();onFreeDrive();}]);
    ending.show(title,detail,actions);
  }
  function complete(){
    completed=true;
    clearControls();
    if(runs[0].setup.escape){
      const r=runs[0];
      escapeRuns.set(r.setup.abs,r);
      $('results').textContent=r.contact?'Contact with the foam barrier.':r.offRoad?'The truck left the practice lane.':r.cleared?'You cleared the foam barrier.':r.y>2.55?'You stopped in the escape lane.':'You stopped before clearing the barrier.';
      const hint=r.lockAt?'Watch the lock marker. Repeat with ABS on and compare where the truck turns.':r.offRoad?'Release Left sooner and keep braking.':r.contact?'Begin steering as you apply the brake.':'Repeat with simulated ABS off and compare the path.';
      $('results').textContent+=' '+hint;
      $('status').textContent=escapeRuns.size===2?'Both attempts shown. The square marks the first wheel lock.':'Switch ABS and repeat at the same speed to compare paths.';
      $('compare').disabled=true;
      $('path-replay').hidden=false;
      paint(true);
      showEnding('Escape attempt complete',$('results').textContent);
      return;
    }
    if(lesson==='transfer'||lesson==='yield'){
      const r=runs[0];
      if(lesson==='transfer'){
        const gameGap=TRANSFER_LEAD-5-r.x;
        $('results').textContent=r.contact?'You reached the stopped car. Try again and start braking earlier.':
          `You stopped with ${distance(gameGap)} of clearance. ${prediction==='earlier'?'You predicted an earlier brake point on wet pavement.':'Compare your prediction with the wet and dry replay: the wet run needed more space.'}`;
        $('next').hidden=Boolean(r.contact);
      }else{
        $('results').textContent=r.failedYield?'You crossed the yield line too soon. Stop at the line and wait until the crossing car clears.':'You stopped, let the crossing car clear, and drove through.';
        $('next').hidden=Boolean(r.failedYield);
      }
      $('status').textContent=r.contact||r.failedYield?'Try the approach again.':'Continue when ready.';
      paint(true);
      showEnding(r.contact||r.failedYield?'Try another approach':'Practice complete',$('results').textContent);
      return;
    }
    if(!replay){previous=last;last={...runs[0]};if(lesson==='dry')dryLesson=last;}
    $('results').replaceChildren();
    for(const run of runs){
      const {before,after,total,early}=stopMetrics(run);
      const p=document.createElement('p');
      p.textContent=`${title(run)} · ${run.setup.mph} mph (${Math.round(run.setup.mph*1.609344)} km/h). Before braking: ${distance(before)}. After first brake: ${distance(after)}. ${early?`Braked ${distance(-run.brakeAt)} before the signal. `:`Signal to stop: ${distance(total)}. `}`;
      $('results').append(p);
    }
    if(ghost&&ghost.stopped){
      const delta=runs[0].x-ghost.x;
      const p=document.createElement('p');
      p.textContent=`Ideal ghost · full brake at the signal: ${distance(ghost.x)}. ${Math.abs(delta)<.05?'Your stop matched the ghost.':`You stopped ${distance(Math.abs(delta))} ${delta>0?'past':'before'} the ghost.`}`;
      $('results').append(p);
    }
    $('status').textContent=replay?'Both replays braked at the yellow line.':runs[0].setup.surface==='dry'?'Now select wet pavement and compare at the same brake point.':'Change one setting to see what changes the stop.';
    $('compare').disabled=lesson==='wet'?!dryLesson:!last||lesson==='dry';
    if(lesson==='dry'||lesson==='wet'&&replay)$('next').hidden=false;
    paint(true);
    showEnding(replay?'Comparison complete':'Truck stopped',replay?'Both runs used the same brake point.':'Review your brake point and final stopping distance.');
  }
  function tick(now){
    let dt=Math.min(.05,(now-time)/1000);time=now;
    if(replay)for(const run of runs)advanceSignalStop(run,dt,steer);
    else{
      advanceBrakeRun(runs[0],dt,pedals.brake,steer,pedals.throttle);
      learnRoadOutcome(runs[0],pedals.brake,dt);
      if(ghost)advanceSignalStop(ghost,dt);
    }
    if(runs.every(r=>r.stopped)&&(!ghost||ghost.stopped)){frame=0;complete();return;}
    const r=runs[0];
    if(r.x>360&&!replay&&!pedals.brake){clearControls();$('status').textContent='You passed the test lane.';frame=0;showEnding('End of test lane','Restart when you’re ready to try the approach again.');return;}
    const mph=Math.round(r.speed/.44704);
    $('status').textContent=`${mph} mph / ${Math.round(r.speed*3.6)} km/h · ${r.locked?'Wheels locked':r.setup.escape&&r.y>2.2&&steer<0?'RELEASE LEFT · KEEP BRAKING':r.stopped?'Stopped':lesson==='yield'&&r.yielded?(r.crossing>=5?'Cross traffic clear':'Hold for cross traffic'):pedals.brake&&!replay||replay&&r.x>=0?'Braking':pedals.throttle?'Accelerating':lesson==='transfer'?'Wet approach':lesson==='yield'?r.crossing>=5?'Cross traffic clear':r.yielded?'Hold for cross traffic':r.x>=0?'Yield line ahead':'Cross traffic approaching':r.x>=0?'BRAKE NOW':'Approaching brake signal'}`;
    paint();frame=requestAnimationFrame(tick);
  }
  function begin(compare=false){
    ending.hide();
    cancelAnimationFrame(frame);
    replayPath=0;
    $('path-replay').hidden=true;
    $('next').hidden=true;
    replay=compare;
    const next=config();
    if(next.escape){
      const matched=[...escapeRuns.values()].every(r=>r.setup.mph===next.mph);
      if(!matched)escapeRuns.clear();
    }
    const both=lesson==='wet'&&dryLesson?dryLesson.setup:last&&JSON.stringify(next)===JSON.stringify(last.setup)&&previous?previous.setup:last?.setup;
    runs=compare?[brakeRun({...both,escape:next.escape}),brakeRun(next)]:[brakeRun(next)];
    ghost=!compare&&!next.escape&&lesson!=='transfer'&&lesson!=='yield'?brakeRun(next):null;
    completed=false;clearControls();held=false;
    $('results').replaceChildren();$('compare').disabled=true;
    canvas.focus();time=performance.now();paint();frame=requestAnimationFrame(tick);
  }
  function command(key,down){
    if(!frame||replay||completed||ending.visible)return;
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
  $('exercise').onchange=()=>{
    const escape=$('exercise').value==='escape';
    $('surface').value=escape?'wet':'dry';
    $('speed').value=escape?'25':'55';
    $('surface').disabled=$('tread').disabled=escape;
    $('speed').options[0].disabled=escape;
    $('path-replay').hidden=true;
    if(escape)$('tread').value='good';
    $('compare').disabled=escape||!last;
    $('status').textContent=escape?'Practice at 25 mph. At 35 mph, brake and steer left at the yellow line. Release Left when prompted, then repeat with ABS off.':'Start with a dry stop, then change to wet and compare.';
    if(!frame){runs=[];ghost=null;completed=false;$('results').replaceChildren();paint();}
  };
  $('path-replay').onclick=()=>{
    if(!completed||!runs[0]?.setup.escape)return;
    cancelAnimationFrame(frame);
    replayPath=0;frame=requestAnimationFrame(animatePaths);
  };
  $('answer').onchange=()=>{$('start').disabled=lesson==='transfer'&&!$('answer').value;};
  $('start').onclick=()=>{prediction=$('answer').value;begin();};
  $('next').onclick=()=>open(learningSteps[lesson].next);
  $('compare').onclick=()=>begin(true);
  $('close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    ending.hide();
    cancelAnimationFrame(frame);frame=0;replayPath=0;clearControls();
    if(!completed){
      runs=[];ghost=null;
      $('status').textContent='Start a run to measure your stop.';
    }
  });
  function open(next=null){
    ending.hide();
    cancelAnimationFrame(frame);frame=0;clearControls();
    lesson=next;
    $('settings').hidden=Boolean(lesson)&&lesson!=='escape';
    $('prediction').hidden=lesson!=='transfer';
    $('answer').value='';
    $('start').disabled=lesson==='transfer';
    $('next').hidden=true;
    $('path-replay').hidden=true;
    $('results').replaceChildren();
    runs=[];ghost=null;completed=false;replay=false;
    if(lesson){
      const setup=learningSteps[lesson];
      $('exercise').value=lesson==='escape'?'escape':'stop';
      $('exercise').onchange();
      $('surface').value=setup.surface;
      $('speed').value=String(setup.mph);
      $('tread').value='good';$('abs').value='on';
      $('title').textContent=setup.title;
      $('status').textContent=setup.prompt;
    }else{
      $('title').textContent='Braking Lab';
      $('status').textContent='Start with dry pavement, good tread and ABS on.';
    }
    $('compare').hidden=Boolean(lesson)&&lesson!=='wet';
    $('compare').disabled=Boolean(lesson)||config().escape||!last;
    if(!dialog.open)dialog.showModal();
    (lesson==='transfer'?$('answer'):$('start')).focus();
    paint();
  }
  return open;
}
