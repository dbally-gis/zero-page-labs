// Draws the night highway from the driver's seat: a segment-projected road lit only by headlights,
// retroreflective posts and paint, oncoming lamps and their glare. Illustrative, not photometric.
import {LANE,SEG,curvatureAt,elevationAt,darknessAt,reach,BEAM_REACH} from './night-highway.mjs?v=vigil-20261209';

const DRAW=900, CAM_H=1.15;
const STARS=Array.from({length:180},(_,i)=>{const h=Math.imul(i+11,2654435761)>>>0,g=Math.imul(i+97,1597334677)>>>0;return {a:(h%6283)/1000,e:(g%1000)/1000,b:.35+((h>>>12)%100)/160};});
const shade=(rgb,l)=>`rgb(${rgb.map(c=>Math.round(Math.min(255,c*l))).join(',')})`;
// how brightly the beams light a point z metres ahead and u metres left of the car's axis
function beam(z,u,R,high){
 if(z<=1)return 0;
 const along=Math.min(1,.35+z/5)*Math.pow(Math.max(0,1.2-z/R),1.15);
 const spread=1.6+z*(high?.34:.28),centre=high?0:-.35-z*.03;          // low beams aim down and to the right
 return along*Math.max(0,1-((u-centre)/spread)**2);
}

export function drawNightHighway(ctx,W,H,d,{shake=0,flash=0}={}){
 const {plan}=d,f=W*.78,horizon=H*.47+shake,R=reach(d),high=d.beams==='high';
 const darkHere=darknessAt(plan,d.s+250),moon=1-darkHere;
 // sky: a little moonlight and stars in open country, almost nothing in the unlit stretches
 const sky=ctx.createLinearGradient(0,0,0,horizon);
 sky.addColorStop(0,`rgb(${3+4*moon},${5+7*moon},${10+14*moon})`);sky.addColorStop(1,`rgb(${6+16*moon},${8+20*moon},${12+26*moon})`);
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,horizon+2);
 ctx.fillStyle='#020304';ctx.fillRect(0,horizon,W,H-horizon);
 const yaw=d.heading+d.psi;
 if(moon>.05){for(const s of STARS){const x=((s.a-yaw*.6)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)/(Math.PI*2)*W*1.6-W*.3,y=s.e*s.e*horizon*.92;if(x<0||x>W)continue;ctx.fillStyle=`rgba(210,220,235,${s.b*moon})`;ctx.fillRect(x,y,1.4,1.4);}
  // a distant ridge, barely darker than the sky
  ctx.fillStyle=`rgba(1,2,4,${.85*moon})`;ctx.beginPath();ctx.moveTo(0,horizon);for(let x=0;x<=W;x+=W/40){const a=x/W*3+yaw*2.1;ctx.lineTo(x,horizon-H*(.018+.014*Math.sin(a*2.3)+.01*Math.sin(a*5.1+1)));}ctx.lineTo(W,horizon+2);ctx.lineTo(0,horizon+2);ctx.fill();}
 // project road segments ahead
 const base=Math.floor(d.s/SEG),offset=d.s-base*SEG,h0=elevationAt(d.s),slope=(elevationAt(d.s+5)-elevationAt(d.s-5))/10;
 const pts=[];let x=0,dx=-d.psi;
 const n=Math.ceil(DRAW/SEG)+1;
 for(let i=0;i<=n;i++){const z=i*SEG-offset;const sAbs=d.s+z;
  if(i>0){const k=curvatureAt(plan,sAbs-SEG/2);x+=dx*SEG+.5*k*SEG*SEG;dx+=k*SEG;}
  pts.push({z,c:x-d.y,h:elevationAt(sAbs)-h0-slope*z,s:sAbs,dark:darknessAt(plan,sAbs)});}
 const P=(p,u,hgt=0)=>{const z=Math.max(p.z,.8);return [W/2-f*(p.c+u)/z,horizon+f*(CAM_H-p.h-hgt)/z];};
 const ambientAt=p=>.012+.05*(1-p.dark);
 const quad=(a,b,u0,u1,fill)=>{const [x0,y0]=P(a,u0),[x1]=P(a,u1),[x2,y2]=P(b,u1),[x3]=P(b,u0);ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y0);ctx.lineTo(x2,y2);ctx.lineTo(x3,y2);ctx.closePath();ctx.fill();};
 for(let i=n-1;i>=0;i--){
  const a=pts[i],b=pts[i+1];if(b.z<1)continue;
  const za=Math.max((a.z+b.z)/2,1.5),amb=ambientAt(a),Rz=R;
  // verge and shoulder
  const lv=amb*.7+beam(za,-LANE/2-3,Rz,high)*.22,lr=amb*.7+beam(za,LANE*1.5+3,Rz,high)*.16;
  quad(a,b,-LANE/2-60,-LANE/2-2.4,shade([44,52,34],lv*1.6));quad(a,b,LANE*1.5,LANE*1.5+60,shade([44,52,34],lr*1.6));
  quad(a,b,-LANE/2-2.4,-LANE/2,shade([62,62,60],amb+beam(za,-LANE/2-1.2,Rz,high)*.55));
  // the two lanes, brightest where the beams fall
  const [ax0]=P(a,-LANE/2),[ax1]=P(a,LANE*1.5);
  const g=ctx.createLinearGradient(ax0,0,ax1,0);
  for(const u of [-LANE/2,-LANE/4,0,LANE/2,LANE,LANE*1.5])g.addColorStop((u+LANE/2)/(LANE*2),shade([66,66,70],amb+beam(za,u,Rz,high)*.62));
  quad(a,b,-LANE/2,LANE*1.5,g);
  // paint: retroreflective, so it returns the beams far brighter than the asphalt; worn in the unlit stretches
  const paint=(1-.55*a.dark);
  const lit=u=>Math.min(1.4,amb*1.4+beam(za,u,Rz*1.25,high)*2.4)*paint;
  quad(a,b,-LANE/2+.05,-LANE/2+.2,shade([236,236,226],lit(-LANE/2)));
  quad(a,b,LANE*1.5-.2,LANE*1.5-.05,shade([236,236,226],lit(LANE*1.5)*.8));
  if(((a.s%12)+12)%12<4)quad(a,b,LANE/2-.07,LANE/2+.07,shade([232,190,70],lit(LANE/2)));
  // reflector posts every 48 m in open country; none in the dark stretches
  const sp=Math.floor(b.s/48);if(Math.floor(a.s/48)!==sp&&a.dark<.5){
   const post=pts[i];const glow=Math.min(1,beam(Math.max(post.z,1),-LANE/2-1.2,Rz*2.6,high)*2.2+.02);
   if(glow>.03){const [px,py]=P(post,-LANE/2-1.4,1.0),r=Math.max(1,f*.05/Math.max(post.z,1));ctx.fillStyle=`rgba(255,246,222,${glow})`;ctx.fillRect(px-r/2,py-r,r,r*1.6);
    const [lx,ly]=P(post,LANE*1.5+1.4,1.0);ctx.fillStyle=`rgba(255,200,80,${glow*.8})`;ctx.fillRect(lx-r/2,ly-r,r,r*1.6);}}
  // debris: visible only once the beams reach it
  for(const o of plan.debris){if(o.outcome==='hit'||o.s<a.s||o.s>=b.s)continue;
   const zo=Math.max(o.s-d.s,1),l=amb*.5+beam(zo,o.y,Rz,high)*1.1*o.shade;if(l<.03)continue;
   const p={z:zo,c:a.c+(b.c-a.c)*((o.s-a.s)/SEG),h:a.h};const [x0,y0]=P(p,o.y-o.half),[x1]=P(p,o.y+o.half),[,yt]=P(p,o.y,o.height);
   ctx.fillStyle=shade(o.color,l);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y0);ctx.lineTo(x1-(x1-x0)*.08,yt);ctx.lineTo(x0+(x1-x0)*.08,yt);ctx.fill();
   if(o.kind==='ladder'){ctx.strokeStyle=shade([90,92,88],l);ctx.lineWidth=Math.max(1,(x1-x0)/40);for(let j=1;j<6;j++){const xx=x0+(x1-x0)*j/6;ctx.beginPath();ctx.moveTo(xx,y0);ctx.lineTo(xx,yt);ctx.stroke();}}}
 }
 // oncoming cars: at night you see their lamps long before the car
 let glarePoint=null;
 for(const c of d.cars){const gap=c.s-d.s;if(gap<2||gap>DRAW)continue;
  const i=Math.min(pts.length-2,Math.floor((gap+offset)/SEG)),p={...pts[i],z:gap};
  const [cx,cy]=P(p,LANE,.65),spread=f*.72/gap,bright=c.high||d.time<c.flashUntil;
  if(gap<30){const [bx0,by0]=P(p,LANE-1,0),[bx1,by1]=P(p,LANE+1,1.45);ctx.fillStyle='#050607';ctx.fillRect(bx0,by1,bx1-bx0,by0-by1);}
  for(const side of [-1,1]){const lx=cx+side*spread,r=Math.max(1,f*.1/gap),rad=r*(bright?7:4)+2;const glow=ctx.createRadialGradient(lx,cy,0,lx,cy,rad);
   glow.addColorStop(0,'rgba(255,255,248,1)');glow.addColorStop(.12,bright?'rgba(235,240,255,.75)':'rgba(255,240,215,.55)');glow.addColorStop(1,'rgba(200,215,255,0)');ctx.fillStyle=glow;ctx.fillRect(lx-rad,cy-rad,rad*2,rad*2);}
  glarePoint??=[cx,cy];}
 // disability glare: a veil of scattered light that washes out the road, fading slowly after the car passes
 if(d.dazzle>.02){const [gx,gy]=glarePoint??[W*.62,horizon];const veil=ctx.createRadialGradient(gx,gy,0,gx,gy,W*(.22+.4*d.dazzle));
  veil.addColorStop(0,`rgba(250,250,240,${.8*d.dazzle})`);veil.addColorStop(.35,`rgba(225,228,230,${.3*d.dazzle})`);veil.addColorStop(1,`rgba(200,205,215,${.1*d.dazzle})`);ctx.fillStyle=veil;ctx.fillRect(0,0,W,H);}
 if(flash>0){ctx.fillStyle=`rgba(255,120,60,${flash*.25})`;ctx.fillRect(0,0,W,H);}
 // hood and dashboard
 const dash=H*.82;ctx.fillStyle='#07090b';ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,dash+H*.04);ctx.quadraticCurveTo(W/2,dash-H*.03,W,dash+H*.04);ctx.lineTo(W,H);ctx.fill();
 const mph=Math.round(d.v*2.23694),kmh=Math.round(d.v*3.6);
 ctx.textAlign='center';ctx.fillStyle='#c9e3ee';ctx.font=`600 ${Math.round(H*.07)}px "DM Mono",ui-monospace,monospace`;ctx.fillText(String(mph),W/2,H*.93);
 ctx.font=`${Math.round(H*.024)}px "DM Mono",ui-monospace,monospace`;ctx.fillStyle='#7f98a3';ctx.fillText(`MPH · ${kmh} KM/H`,W/2,H*.97);
 ctx.textAlign='left';ctx.fillStyle=high?'#5aa8ff':'#2a3a46';ctx.fillText(high?'■ HIGH BEAM':'□ low beam',W*.06,H*.93);
 ctx.fillStyle=d.cruise!==null?'#8fdc9a':'#2a3a46';ctx.fillText(d.cruise!==null?`CRUISE ${Math.round(d.cruise*2.23694)}`:'cruise off',W*.06,H*.97);
 ctx.textAlign='right';const left=Math.max(0,plan.total-d.time),mm=Math.floor(left/60),ss=Math.floor(left%60);
 ctx.fillStyle='#7f98a3';ctx.fillText(`${mm}:${String(ss).padStart(2,'0')} LEFT`,W*.94,H*.93);ctx.fillText(`${(d.s/1609.34).toFixed(1)} MI`,W*.94,H*.97);
 return {reach:R,lowReach:BEAM_REACH.low};
}
