import {TRANSFER_LEAD,YIELD_LINE} from './braking-route.mjs?v=learner-path-20261130';
export const BARRIER=20;
export const BARRIER_LEFT=.65;
export const ESCAPE_EDGE=9.5;
export const ROAD_RIGHT=-2.9;

export function drawBrakingDriver(ctx,canvas,run){
  const {width:w,height:h}=canvas, horizon=h*.31;
  const heading=run.heading??0, c=Math.cos(heading), s=Math.sin(heading);
  const center=w/2, focal=w*.58;
  const point=(x,y,z)=>{
    const dx=x-run.x,dy=y-run.y,forward=Math.max(.55,dx*c+dy*s);
    return [center+focal*(dx*s-dy*c)/forward,horizon+(1.85-z)*focal/forward];
  };
  function polygon(points,color){
    ctx.fillStyle=color;ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  }
  function road(x0,x1,y0,y1,color,z=0){
    if((x1-run.x)*c+Math.max((y0-run.y)*s,(y1-run.y)*s)<=.6)return;
    polygon([point(x0,y0,z),point(x0,y1,z),point(x1,y1,z),point(x1,y0,z)],color);
  }
  const wet=run.setup.surface==='wet';
  const sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,wet?'#536877':'#7ba5bd');sky.addColorStop(1,wet?'#a9bac3':'#d7e2e5');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon+1);
  ctx.fillStyle=run.setup.surface==='snow'?'#d8e1e4':'#617763';ctx.fillRect(0,horizon,w,h-horizon);
  road(run.x-8,run.x+360,run.setup.escape?ROAD_RIGHT:-2.3,run.setup.escape?ESCAPE_EDGE:2.3,wet?'#354850':'#454e50');
  if(run.setup.escape)road(run.x-8,run.x+145,1.85,ESCAPE_EDGE,'#40675b');
  for(let x=Math.ceil((run.x-5)/8)*8;x<run.x+140;x+=8){
    road(x,x+3,1.75,1.89,'#e4e5cd');
    road(x,x+3,-2.25,-2.12,'#b3bac0');
  }
  if(run.setup.lesson==='yield'){
    road(YIELD_LINE+4,YIELD_LINE+11,-18,18,'#455156');
    road(YIELD_LINE,YIELD_LINE+.35,-2.25,2.25,'#f8f7e9');
  }else if(run.setup.lesson!=='transfer'){
    road(0,.38,-2.25,run.setup.escape?ESCAPE_EDGE:2.25,'#ffd354');
  }
  function trafficCar(x,y,halfWidth,color){
    if(x<run.x+.6)return;
    polygon([point(x,y-halfWidth,0),point(x,y+halfWidth,0),point(x,y+halfWidth,1.5),point(x,y-halfWidth,1.5)],color);
    polygon([point(x,y-halfWidth*.78,.86),point(x,y+halfWidth*.78,.86),point(x,y+halfWidth*.78,1.28),point(x,y-halfWidth*.78,1.28)],'#314853');
    for(const side of [-1,1]){
      const lamp=y+side*halfWidth*.72;
      polygon([point(x,lamp-.14,.35),point(x,lamp+.14,.35),point(x,lamp+.14,.57),point(x,lamp-.14,.57)],'#ff6350');
    }
  }
  if(run.setup.lesson==='transfer')trafficCar(TRANSFER_LEAD-2,0,1.05,'#a7433c');
  if(run.setup.lesson==='yield'&&(run.crossing??0)<5)trafficCar(YIELD_LINE+5,-12+(run.crossing??0)*4.8,1.9,'#778fba');
  if(run.setup.escape&&run.x<BARRIER+.8){
    const x=BARRIER;
    polygon([point(x,-1.55,0),point(x,BARRIER_LEFT,0),point(x,BARRIER_LEFT,1.05),point(x,-1.55,1.05)],'#eb7139');
    polygon([point(x,-1.49,.58),point(x,BARRIER_LEFT-.06,.58),point(x,BARRIER_LEFT-.06,.76),point(x,-1.49,.76)],'#fff1d7');
  }
  polygon([[0,h],[w*.16,h*.88],[w*.4,h*.84],[w*.6,h*.84],[w*.84,h*.88],[w,h],[0,h]],'#1c2a30');
  ctx.fillStyle='#e8f0e9';ctx.font='bold 18px system-ui';
  ctx.fillText(run.setup.escape?'GREEN LANE · LEFT':run.setup.lesson==='yield'?'CROSS TRAFFIC':run.setup.lesson==='transfer'?'STOPPED CAR AHEAD':'STOP DISTANCE',16,h-15);

  ctx.save();ctx.translate(w-75,66);
  ctx.fillStyle='#17262d';ctx.fillRect(-52,-52,104,104);
  ctx.strokeStyle='#a5bdbf';ctx.strokeRect(-16,-33,32,67);
  for(const x of [-21,21]){
    ctx.save();ctx.translate(x,-22);ctx.rotate(-(run.steer??0));
    ctx.fillStyle=run.locked?'#ff9c78':'#bcebdc';ctx.fillRect(-4,-10,8,20);ctx.restore();
    ctx.fillStyle='#79979a';ctx.fillRect(x-4,12,8,18);
  }
  ctx.fillStyle='#f3f5ee';ctx.font='bold 12px system-ui';ctx.textAlign='center';
  ctx.fillText(run.locked?'WHEELS LOCKED':'FRONT WHEELS',0,47);
  ctx.restore();
}
