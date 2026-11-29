import {targetY,STRIKE_TIME,DUCK_AIM,returnAt,stage,isDucking,gallopBob} from './rules.mjs';
import {riderArt} from '../ring-run/art/meta.mjs';
import {quintainArt} from './art/meta.mjs';
const NS='http://www.w3.org/2000/svg',Y=v=>205+1.1*v;
function el(tag,attrs={},p){const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);p?.append(n);return n;}
function label(p,x,y,value,size=20,color='#55351e'){const n=el('text',{x,y,'text-anchor':'middle','font-family':'Georgia,serif','font-size':size,'font-weight':700,fill:color,stroke:'#fff0cc','stroke-width':3,'paint-order':'stroke'},p);n.textContent=value;return n;}
export function createScene(svg,aim){
 svg.replaceChildren();aim.replaceChildren();
 el('image',{href:'../ring-run/art/field-v2.webp',width:1200,height:600,preserveAspectRatio:'xMidYMid slice'},svg);
 const defs=el('defs',{},svg),clip=el('clipPath',{id:'post-only'},defs);const postClip=el('rect',{x:115,y:160,width:80,height:400},clip);
 const dummy=el('g',{},svg),post=el('g',{},dummy);
 el('image',{href:'../ring-run/art/stand-v2.webp',x:-14,y:40,width:196,height:510,preserveAspectRatio:'none','clip-path':'url(#post-only)'},post);
 const armG=el('g',{},dummy),arm=el('image',{href:'art/arm.webp'},armG);
 const riderG=el('g',{},svg),rider=el('image',{href:'../ring-run/art/rider-v2.webp',width:riderArt.width,height:riderArt.height},riderG);
 const shadow=el('ellipse',{cx:270,cy:546,rx:175,ry:8,fill:'#5e4528',opacity:.13},svg);svg.insertBefore(shadow,riderG);
 const shaft=el('line',{stroke:'#f3dba6','stroke-width':7,'stroke-linecap':'round'},svg);
 const stripes=el('line',{stroke:'#913624','stroke-width':7,'stroke-dasharray':'14 15'},svg);
 const tip=el('circle',{cx:600,r:5,fill:'#b83227',stroke:'#fff0c4','stroke-width':2},svg);
 const spark=el('g',{'pointer-events':'none'},svg),halo=el('circle',{fill:'#ffe29444',stroke:'#f9d36f','stroke-width':5},spark),reward=label(spark,0,0,'',37);
 const dust=Array.from({length:10},(_,i)=>el('circle',{r:2+i%3,fill:'#d7b268'},svg));
 el('image',{href:'../ring-run/art/field-v2.webp',width:400,height:260,preserveAspectRatio:'xMidYMax slice'},aim);
 el('rect',{width:400,height:260,fill:'#f7eaca',opacity:.82},aim);
 const duckZone=el('rect',{x:0,y:DUCK_AIM,width:400,height:260-DUCK_AIM,fill:'#255e3b',opacity:.15},aim);
 const zoneLabel=label(aim,280,236,'DUCK ZONE',15,'#254e32');
 const target=el('g',{},aim),shield=el('path',{d:'M-26 -26Q0 -37 26 -26V5Q23 25 0 34Q-23 25 -26 5Z',fill:'#a23c2a',stroke:'#e7c672','stroke-width':4},target);
 el('circle',{r:20,fill:'#f5dc8b22',stroke:'#fff1ba','stroke-width':2},target);
 el('circle',{r:8,fill:'#e6c266',stroke:'#fff2bd','stroke-width':2},target);
 const targetHint=label(target,78,5,'20 / 10',17);
 const spear=el('path',{fill:'#f0d399',stroke:'#76512b','stroke-width':2},aim),marker=el('circle',{cx:200,r:5,fill:'#b83227',stroke:'#fff3d0','stroke-width':2},aim);
 const warning=el('g',{visibility:'hidden'},aim),warningText=label(warning,200,83,'DUCK!',37,'#913c24'),timer=label(warning,200,123,'',27,'#913c24');
 const weight=el('path',{d:'M-25 -20Q0 -30 25 -20L31 17Q0 35 -31 17Z',fill:'#8f7650',stroke:'#58442d','stroke-width':3},warning);el('path',{d:'M-8 -21L-5 -35H5L8 -21M-20 0H20',fill:'none',stroke:'#d5b76d','stroke-width':3},weight);
 const result=label(aim,200,36,'',24,'#24513a');
 return {draw(game,active){
  const mode=stage(game),back=returnAt(game),duck=isDucking(game)&&['return','clear'].includes(mode),bob=active?gallopBob(game.time,game.pass*.6):0;
  const t=game.time,atY=targetY(game.pass,Math.min(t,3)),tipY=Y(game.aim+bob);
  const bodyBob=active?Math.sin(t*13.2)*3:0,rock=active?Math.sin(t*13.2+.8)*1.3:0,a=rock*Math.PI/180;
  rider.setAttribute('href',duck?'art/duck.webp':'../ring-run/art/rider-v2.webp');
  const px=riderArt.pivot[0]*riderArt.width,py=riderArt.pivot[1]*riderArt.height;
  riderG.setAttribute('transform',`translate(${riderArt.x} ${riderArt.y+bodyBob}) rotate(${rock} ${px} ${py})`);
  const glove=duck?quintainArt.duck.glove:riderArt.glove,gx=glove[0]*riderArt.width-px,gy=glove[1]*riderArt.height-py;
  const hx=riderArt.x+px+gx*Math.cos(a)-gy*Math.sin(a),hy=riderArt.y+bodyBob+py+gx*Math.sin(a)+gy*Math.cos(a);
  for(const n of[shaft,stripes]){n.setAttribute('x1',hx);n.setAttribute('y1',hy);n.setAttribute('x2',600);n.setAttribute('y2',tipY);}tip.setAttribute('cy',tipY);
  // At the returning-weight deadline the dummy has moved from shield contact to the rider.
  const progress=back===null?0:Math.max(0,Math.min(1,(t-STRIKE_TIME)/(back-STRIKE_TIME)));
  const x=t<=3?600+(3-t)*245:back===null?600-(t-3)*245:600-270*progress-Math.max(0,t-back)*245;
  const spec=quintainArt.arm,aw=360,ah=aw*spec.height/spec.width,sx=spec.shield[0]*aw,sy=spec.shield[1]*ah,apx=spec.pivot[0]*aw-sx,apy=spec.pivot[1]*ah-sy;
  dummy.setAttribute('transform',`translate(${x} ${Y(atY)})`);
  const postTop=Y(atY)+apy-6;postClip.setAttribute('y',postTop);postClip.setAttribute('height',Math.max(1,550-postTop));
  post.setAttribute('transform',`translate(${apx-150} ${-Y(atY)})`);
  arm.setAttribute('x',-sx);arm.setAttribute('y',-sy);arm.setAttribute('width',aw);arm.setAttribute('height',ah);
  const angle=back===null?0:progress*(180-0.09*180/Math.PI);
  armG.setAttribute('transform',`rotate(${angle} ${apx} ${apy})`);
  const event=game.events.at(-1),age=event?.pass===game.pass?t-event.time:Infinity,positive=event&&event.points>0;
  spark.setAttribute('visibility',age>=0&&age<1.3&&positive?'visible':'hidden');
  if(age>=0&&age<1.3&&positive){spark.setAttribute('transform',`translate(${event.type==='strike'?600:330} ${event.type==='strike'?Y(atY):270})`);spark.setAttribute('opacity',1-age/1.3);halo.setAttribute('r',25+age*40);reward.setAttribute('y',-40-age*20);reward.textContent=`+${event.points}`;}
  dust.forEach((d,i)=>{const u=(t*2+i*.14)%1;d.setAttribute('cx',180-u*130);d.setAttribute('cy',539-u*26);d.setAttribute('opacity',active?(1-u)*.4:0);});
  target.setAttribute('transform',`translate(200 ${atY})`);target.setAttribute('visibility',mode==='approach'?'visible':'hidden');
  marker.setAttribute('cy',game.aim+bob);spear.setAttribute('d',`M110 260L196 ${game.aim+bob+14}L200 ${game.aim+bob}L204 ${game.aim+bob+14}L146 260Z`);
  warning.setAttribute('visibility',mode==='return'?'visible':'hidden');timer.textContent=back===null?'':`${Math.max(0,back-t).toFixed(1)}s`;
  warningText.textContent=duck?'STAY LOW!':'DUCK!';warningText.setAttribute('fill',duck?'#275b38':'#913c24');
  weight.setAttribute('transform',`translate(${385-progress*220} 167) rotate(${progress*35-20})`);
  duckZone.setAttribute('opacity',duck?.45:mode==='return'?.25:.12);
  result.textContent=age>=0&&age<1.5?(event.points>0?`✓ +${event.points}`:event.kind==='caught'?'HIT −10':'MISS'):'';
  result.setAttribute('fill',positive?'#245d3c':'#65543d');
  return {mode,duck,timeLeft:mode==='approach'?Math.max(0,3-t):back===null?0:Math.max(0,back-t)};
 }};
}
