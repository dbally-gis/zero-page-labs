// Educational, planar bicycle model. SI units; not calibrated to any real vehicle.
export const CARS = {
  pickup: { name:'Crew-cab pickup 4×4',drive:'2H',color:0x63856b,mass:2400,length:5.916,width:2.085,wheelbase:3.672,power:10000,front:0 },
  compact: { name: 'Compact', drive: 'FWD', color: 0xf0bc36, mass: 1250, length: 3.8, width: 1.72, wheelbase: 2.45, power: 4700, front: 1 },
  sedan: { name: 'Sedan', drive: 'RWD', color: 0xb95446, mass: 1450, length: 4.55, width: 1.8, wheelbase: 2.7, power: 6800, front: 0 },
  crossover: { name: 'Crossover', drive: 'AWD', color: 0x65899b, mass: 1800, length: 4.5, width: 1.95, wheelbase: 2.75, power: 7600, front: .5 },
};
export const SURFACES = { dry: .95, snow: .38, ice: .14, gravel:.55 };
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const grip = (surface, tires) => SURFACES[surface] * (tires === 'winter' ? (['dry','gravel'].includes(surface) ? 1 : 1.35) : 1);
export function createState(overrides = {}) { return { x: 0, y: 0, vx: 0, vy: 0, heading: 0, yaw: 0, steer: 0, distance: 0, frontSlip: 0, rearSlip: 0, wheelspin:0, tcActive:0, autoFront:0, frontDrive:0, brakeWork:0, ...overrides }; }
export function step(s, input, car, surface, tires, dt, options={}) {
  if(options.parked){s.vx=0;s.vy=0;s.yaw=0;s.tcActive=0;s.wheelspin=0;return s;}
  const terrain=options.flatTerrain?{height:0,gx:0,gy:0}:terrainAt(s),slope2=terrain.gx**2+terrain.gy**2;
  const mu = grip(surface, tires)*clamp(options.gripScale??1,.01,1), g = 9.81/Math.sqrt(1+slope2), m = car.mass, L = car.wheelbase;
  const c = Math.cos(s.heading), n = Math.sin(s.heading);
  const u = s.vx*c+s.vy*n, v = -s.vx*n+s.vy*c;
  const steer = clamp(input.steer, -1, 1) * .58;
  s.steer += clamp(steer-s.steer, -2.8*dt, 2.8*dt);
  const speed = Math.hypot(s.vx, s.vy);
  const throttle = clamp(input.throttle, 0, 1), brake = clamp(input.brake, 0, 1);
  const driveDirection=input.reverse?-1:1;
  const driveSpeed=Math.max(0,u*driveDirection);
  let drive = throttle * car.power / (1 + driveSpeed/28) * (car.lowRange ? clamp(1-driveSpeed/5,0,1) : 1);
  // Bounded longitudinal force approximates ABS, never simulates wheel locking.
  const wheelLock = options.lockBrakes && brake > 0;
  const steeringReserve = options.absSteering && brake > 0 && Math.abs(s.steer) > .02;
  const stopping = brake*m*g*.95;
  const transfer = clamp((stopping*Math.sign(u||1)-drive*driveDirection)*.000015, -.12, .12);
  const frontLoad = m*g*(.54+transfer), rearLoad = m*g-frontLoad;
  // Illustrative on-demand clutch: engage from rear-axle demand before TC limiting.
  let frontShare=car.front;
  if(car.auto4wd){const rearCapacity=mu*rearLoad,target=.5*clamp((drive-rearCapacity*.85)/Math.max(1,rearCapacity*.65),0,1);s.autoFront=(s.autoFront??0)+(target-(s.autoFront??0))*(1-Math.exp(-dt*(target>(s.autoFront??0)?12:2)));frontShare=clamp(s.autoFront,0,.5);}
  else s.autoFront=0;
  s.frontDrive=frontShare;
  const capacity=Math.min(frontShare>0?mu*frontLoad/frontShare:Infinity,frontShare<1?mu*rearLoad/(1-frontShare):Infinity);
  s.wheelspin=drive>capacity?clamp(drive/capacity-1,0,5):0;s.tcActive=0;
  if(options.tractionControl&&drive>capacity*.9){drive=capacity*.9;s.tcActive=1;s.wheelspin=0;}
  const dir = u < 0 ? -1 : 1;
  const engineRate=options.neutral?0:car.lowRange?(throttle===0?.45:.08):['2H','4A','4H'].includes(car.drive)&&throttle===0?.04:0;
  const engineForce=Math.abs(u)*engineRate*m;
  let fxF = drive*driveDirection*frontShare-(stopping*.62+engineForce*frontShare)*dir;
  let fxR = drive*driveDirection*(1-frontShare)-(stopping*.38+engineForce*(1-frontShare))*dir;
  fxF = clamp(fxF,-mu*frontLoad,mu*frontLoad); fxR = clamp(fxR,-mu*rearLoad,mu*rearLoad);
  if(steeringReserve){
    fxF *= .49;
    fxR *= .65;
  }
  const forceAngle=wheelLock?0:s.steer;
  const alphaF = Math.atan2(v+L*.46*s.yaw, Math.max(.9,Math.abs(u)))-s.steer*clamp(u/1.4,-1,1);
  const alphaR = Math.atan2(v-L*.54*s.yaw, Math.max(.9,Math.abs(u)));
  const capF = Math.sqrt(Math.max(0,(mu*frontLoad)**2-fxF**2));
  const capR = Math.sqrt(Math.max(0,(mu*rearLoad)**2-fxR**2));
  const fyF = wheelLock?0:clamp(-alphaF*frontLoad*5,-capF,capF);
  const fyR = wheelLock?0:clamp(-alphaR*rearLoad*5,-capR,capR);
  const ax = (fxF*Math.cos(forceAngle)-fyF*Math.sin(forceAngle)+fxR)/m;
  const ay = (fyF*Math.cos(forceAngle)+fxF*Math.sin(forceAngle)+fyR)/m;
  const drag = (surface==='gravel'?.12:.012)+speed*.0008+(options.rollingDrag??0);
  s.vx += (ax*c-ay*n-s.vx*drag-9.81*terrain.gx/(1+slope2))*dt;
  s.vy += (ax*n+ay*c-s.vy*drag-9.81*terrain.gy/(1+slope2))*dt;
  const serviceF=stopping*.62/(stopping*.62+engineForce*frontShare||1),serviceR=stopping*.38/(stopping*.38+engineForce*(1-frontShare)||1);
  s.brakeWork+=brake>0?(Math.max(0,-fxF*dir)*serviceF+Math.max(0,-fxR*dir)*serviceR)*Math.abs(u)*dt:0;
  s.yaw += ((fyF*Math.cos(forceAngle)+fxF*Math.sin(forceAngle))*L*.46-fyR*L*.54)/(m*L*L*.27)*dt;
  s.yaw *= Math.exp(-.3*dt);
  // Prevent numerical brake-driven reversal; gravity may still roll a car downhill.
  const hillAlong=-9.81*(terrain.gx*c+terrain.gy*n)/(1+slope2);
  if (brake > 0 && Math.abs(hillAlong)<.0001) {
    const nextU=s.vx*c+s.vy*n;
    if (u*dir >= 0 && nextU*dir < 0) { s.vx-=nextU*c; s.vy-=nextU*n; }
    if (speed < .1 && (fxF*Math.cos(forceAngle)+fxR)*dir <= 0) { s.vx=0; s.vy=0; s.yaw=0; }
  } else if(brake>0&&speed<.15&&Math.min(stopping,mu*m*g)/m>=Math.abs(Math.min(drive,capacity)/m+hillAlong)){s.vx=0;s.vy=0;s.yaw=0;}
  if (speed < .08 && throttle === 0 && slope2===0) { s.vx*=.8; s.vy*=.8; s.yaw*=.8; }
  s.heading = wrap(s.heading+s.yaw*dt);
  s.x += s.vx*dt; s.y += s.vy*dt;
  s.distance += Math.hypot(s.vx,s.vy)*dt;
  s.frontSlip=Math.abs(alphaF); s.rearSlip=Math.abs(alphaR);
  return s;
}
export const ROUTE = [[-52,-31],[-27,-31],[-8,-20],[7,3],[28,19],[51,19]];
export function segmentDistance(x,y,a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1]; const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
export function roadDistance(s) { return Math.min(...ROUTE.slice(1).map((b,i)=>segmentDistance(s.x,s.y,ROUTE[i],b))); }
export function recoveryComplete(s, elapsed) {
  return elapsed>2 && Math.abs(wrap(s.heading))<.14 && Math.abs(s.vy)<.65 && Math.abs(s.yaw)<.12 && Math.abs(s.y)<5 && s.x>4;
}

// Frame the origin and player without constraining movement.
export function overviewFrame(s) {
  const minX=Math.min(-110,s.x-25),maxX=Math.max(460,s.x+25),minY=Math.min(-100,-s.y-25),maxY=Math.max(100,-s.y+25);
  const half=Math.max((maxX-minX)/3,(maxY-minY)/2,90),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  return {x:cx-half*1.5,y:cy-half,width:half*3,height:half*2,marker:half*.035};
}

export function pickupForRange(range='2H') {
 if(!['2H','4A','4H','4L'].includes(range))throw new Error('Unknown pickup range');
 return {...CARS.pickup,drive:range,front:['2H','4A'].includes(range)?0:.5,auto4wd:range==='4A',power:CARS.pickup.power*(range==='4L'?2.7:1),lowRange:range==='4L'};
}
export const OFFROAD={x:180,y:0,half:60};
export function surfaceAt(s,base){if(s.x>=240&&s.x<=430&&Math.abs(s.y)<=60)return 'gravel';return Math.abs(s.x-OFFROAD.x)<=OFFROAD.half&&Math.abs(s.y-OFFROAD.y)<=OFFROAD.half?'gravel':base;}

export function heightAt(x,y){
 const h=x<240?0:x<320?(x-240)*.18:x<350?14.4:x<430?(430-x)*.18:0;
 const lateral=clamp((60-Math.abs(y))/50,0,1);
 return h*lateral;
}
export function terrainAt(s){const e=.05;return {height:heightAt(s.x,s.y),gx:(heightAt(s.x+e,s.y)-heightAt(s.x-e,s.y))/(2*e),gy:(heightAt(s.x,s.y+e)-heightAt(s.x,s.y-e))/(2*e)};}

export function configuredVehicle(key,range='2H',gear='D'){
 const c=key==='pickup'?pickupForRange(range):{...CARS[key]};
 if(gear==='low'&&!c.lowRange){c.power*=2;c.lowRange=true;}
 return c;
}
