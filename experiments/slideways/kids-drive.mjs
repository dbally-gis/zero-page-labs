export const KIDS_SPEED_LIMIT=4.47; // 10 mph, in m/s.
export const KIDS_KEYS={ArrowUp:'go',ArrowDown:'reverse',ArrowLeft:'left',ArrowRight:'right'};

export const KIDS_REVERSE_LIMIT=2; // About 4.5 mph.
export function kidsInput(actions,state){
  const steer=(Number(actions.has('left'))-Number(actions.has('right')))*.45;
  const speedAlong=state.vx*Math.cos(state.heading)+state.vy*Math.sin(state.heading);
  const direction=Number(actions.has('go'))-Number(actions.has('reverse'));
  const braking=direction===0||direction*speedAlong<-.08;
  return {steer,reverse:direction<0,throttle:braking?0:direction<0?.55:1,brake:braking?.8:0};
}

export function limitKidsSpeed(state){
  const speed=Math.hypot(state.vx,state.vy);
  const reversing=state.vx*Math.cos(state.heading)+state.vy*Math.sin(state.heading)<0;
  const limit=reversing?KIDS_REVERSE_LIMIT:KIDS_SPEED_LIMIT;
  if(speed<=limit)return;
  const scale=limit/speed;
  state.vx*=scale;
  state.vy*=scale;
}

export function mountKidsControls(root,{onInput,onReset}){
  const held=new Map();
  const buttons=[...root.querySelectorAll('[data-kids-input]')];
  function update(){
    const actions=new Set(held.values());
    for(const button of buttons){
      button.toggleAttribute('data-held',actions.has(button.dataset.kidsInput));
    }
    onInput(actions);
  }
  function hold(id,action){held.set(id,action);update();}
  function release(id){if(held.delete(id))update();}
  function clear(){held.clear();update();}
  for(const button of buttons){
    const action=button.dataset.kidsInput;
    button.addEventListener('pointerdown',event=>{
      button.setPointerCapture(event.pointerId);
      hold(event.pointerId,action);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(event,event=>release(event.pointerId));
    }
    button.addEventListener('keydown',event=>{
      if(event.key===' '||event.key==='Enter'){
        event.preventDefault();hold('button',action);
      }
    });
    button.addEventListener('keyup',event=>{
      if(event.key===' '||event.key==='Enter'){event.preventDefault();release('button');}
    });
    button.addEventListener('blur',()=>release('button'));
  }
  window.addEventListener('keydown',event=>{
    const action=KIDS_KEYS[event.key];
    if(!action)return;
    event.preventDefault();
    hold(event.key,action);
  });
  window.addEventListener('keyup',event=>release(event.key));
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  root.querySelector('#kids-reset').addEventListener('click',()=>{clear();onReset();});
}

export function kidsTireEffects(flatTires,speed){
  const left=Number(flatTires.has('fl'))+Number(flatTires.has('rl'));
  const right=Number(flatTires.has('fr'))+Number(flatTires.has('rr'));
  const count=left+right;
  return {rollingDrag:count*.19,gripScale:1-count*.12,pull:(left-right)*Math.min(speed,1)*.085};
}

export const KIDS_WHEEL_NAMES={fl:'Front left',fr:'Front right',rl:'Rear left',rr:'Rear right'};

export function potholePuncture(pothole,state,car,flatTires,random=Math.random){
  if(pothole?.type!=='pothole'||pothole.punctured||Math.hypot(state.vx,state.vy)<.25)return null;
  const checked=pothole.checkedWheels??=new Set();
  const c=Math.cos(state.heading),s=Math.sin(state.heading);
  for(const wheel of Object.keys(KIDS_WHEEL_NAMES)){
    if(checked.has(wheel)||flatTires.has(wheel))continue;
    const forward=car.wheelbase/2*(wheel[0]==='f'?1:-1);
    const lateral=(car.width/2-.17)*(wheel[1]==='l'?1:-1);
    const dx=state.x+forward*c-lateral*s-pothole.x;
    const dy=state.y+forward*s+lateral*c-pothole.y;
    if(Math.hypot(dx/(pothole.halfX+.12),dy/(pothole.halfY+.12))>1)continue;
    checked.add(wheel);
    if(random()<.25){
      pothole.punctured=true;
      return wheel;
    }
  }
  return null;
}

export function mountKidsTires(root,dash,flatTires){
  const buttons=[...root.querySelectorAll('[data-kids-tire]')];
  const indicators=[...dash.querySelectorAll('[data-wheel-psi]')];
  function setFlat(tire,flat){
    if(flat)flatTires.add(tire);
    else flatTires.delete(tire);
    const button=buttons.find(button=>button.dataset.kidsTire===tire);
    const indicator=indicators.find(indicator=>indicator.dataset.wheelPsi===tire);
    const pressure=flat?'0 PSI':'35 PSI';
    button.setAttribute('aria-pressed',String(flat));
    button.querySelector('output').textContent=pressure;
    indicator.dataset.flat=String(flat);
    indicator.querySelector('strong').textContent=pressure;
  }
  for(const button of buttons){
    button.addEventListener('click',()=>{
      const tire=button.dataset.kidsTire;
      setFlat(tire,!flatTires.has(tire));
    });
  }
  return setFlat;
}
