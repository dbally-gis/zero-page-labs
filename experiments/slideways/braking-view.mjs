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
  const {surface}=run.setup;
  const wet=surface==='wet', snowy=surface==='snow', icy=surface==='ice';
  const sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,wet?'#536877':'#7ba5bd');sky.addColorStop(1,wet?'#a9bac3':'#d7e2e5');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon+1);
  // Layer clouds against the horizon, keeping the next stopping cue clear.
  for(let i=0;i<12;i++){
    const x=((i*.173+Math.sin(i*7.2)*.17+1.3)%1)*w;
    const y=(.10+(i%4)*.19)*horizon;
    const r=w*(.065+(i%3)*.029);
    const cloud=ctx.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0,wet?'rgba(188,203,210,.26)':'rgba(246,247,238,.47)');
    cloud.addColorStop(1,'rgba(232,239,237,0)');
    ctx.save();ctx.translate(x,y);ctx.scale(1,.34);ctx.translate(-x,-y);
    ctx.fillStyle=cloud;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  const field=ctx.createLinearGradient(0,horizon,0,h);
  field.addColorStop(0,snowy?'#cbd7dc':'#8d9a84');
  field.addColorStop(1,snowy?'#edf2f2':'#5b694b');
  ctx.fillStyle=field;
  ctx.fillRect(0,horizon,w,h-horizon);
  for(let layer=0;layer<2;layer++){
    const silhouette=[[-w*.1,horizon]];
    for(let i=-1;i<=21;i++){
      const x=i*w/20;
      const skyline=.58+.27*Math.sin(i*1.41+heading*9+layer*2)+.13*Math.sin(i*2.59);
      silhouette.push([x,horizon-h*(.024+layer*.019)*skyline]);
    }
    silhouette.push([w*1.1,horizon]);
    polygon(silhouette,layer===0?'#a0ada9':snowy?'#9eadae':'#7e917f');
  }

  const left=run.setup.escape?ROAD_RIGHT:-2.3;
  const right=run.setup.escape?ESCAPE_EDGE:2.3;
  const pavement=ctx.createLinearGradient(0,horizon,0,h);
  pavement.addColorStop(0,wet?'#7e9099':snowy?'#aebdc2':icy?'#a5bac3':'#737e80');
  pavement.addColorStop(.52,wet?'#425460':snowy?'#798d93':icy?'#678895':'#475155');
  pavement.addColorStop(1,wet?'#253740':snowy?'#637980':icy?'#51727f':'#343f44');
  road(run.x-8,run.x+360,left-.5,right+.5,snowy?'#c6d6dc':'#938778');
  road(run.x-8,run.x+360,left,right,pavement);
  for(const y of [-.84,.84]){
    const tracks=ctx.createLinearGradient(0,horizon,0,h);
    tracks.addColorStop(0,'rgba(23,32,35,0)');
    tracks.addColorStop(1,snowy?'rgba(28,48,55,.28)':'rgba(23,32,35,.26)');
    road(run.x-8,run.x+135,y-.22,y+.22,tracks);
  }
  if(wet||icy){
    const sheen=ctx.createLinearGradient(0,horizon,0,h);
    sheen.addColorStop(0,icy?'rgba(237,249,255,.48)':'rgba(203,225,235,.38)');
    sheen.addColorStop(1,'rgba(191,218,229,0)');
    for(const y of [-1.4,-.3,.66,1.38])road(run.x-8,run.x+105,y-.18,y+.25,sheen);
  }
  if(snowy){
    for(let x=Math.floor(run.x/3)*3;x<run.x+100;x+=3){
      const width=.16+Math.abs(Math.sin(x*5.6))*.23;
      road(x,x+2.75,left-.35,left+width,'#d8e1e4');
      road(x,x+2.75,right-width,right+.35,'#d8e1e4');
    }
  }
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
  if(wet){
    ctx.strokeStyle='rgba(222,238,245,.18)';ctx.lineWidth=1;
    for(let i=0;i<85;i++){
      const x=(.5+.5*Math.sin(i*117.5))*w;
      const y=((.5+.5*Math.sin(i*71.6)+run.x*.015)%1+1)%1*h*.84;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y+3+i%9);ctx.stroke();
    }
  }
  const hood=ctx.createLinearGradient(0,h*.84,0,h);
  hood.addColorStop(0,'#41565a');
  hood.addColorStop(.28,'#34464c');
  hood.addColorStop(1,'#16272e');
  polygon([[0,h],[w*.16,h*.88],[w*.4,h*.84],[w*.6,h*.84],[w*.84,h*.88],[w,h]],hood);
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
