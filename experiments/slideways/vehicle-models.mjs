// Original procedural vehicle meshes, informed by reference silhouettes; not CAD replicas.
export const TRAFFIC_STYLES={
 sedan:{roof:1.48,base:1.00,rearFoot:-1.18,rearRoof:-.61,frontRoof:.45,frontFoot:1.12,pillar:-.02},
 hatch:{roof:1.55,base:1.01,rearFoot:-1.61,rearRoof:-1.18,frontRoof:.35,frontFoot:1.10,pillar:-.12},
 crossover:{roof:1.74,base:1.10,rearFoot:-1.55,rearRoof:-1.19,frontRoof:.42,frontFoot:1.13,pillar:-.04}
};
const mix=(a,b,t)=>a+(b-a)*t;
export function profileValue(points,x){for(let i=1;i<points.length;i++)if(x<=points[i][0])return mix(points[i-1][1],points[i][1],Math.max(0,(x-points[i-1][0])/(points[i][0]-points[i-1][0])));return points.at(-1)[1];}
export function archBottom(x,wheels,radius,center,base){let y=base;for(const wheel of wheels){const dx=x-wheel;if(Math.abs(dx)<radius)y=Math.max(y,center+Math.sqrt(radius*radius-dx*dx));}return y;}
export function loftGeometry(T,{from,to,top,bottom,width,segments=64,sides=16,roundness=.25}){
 const positions=[],uv=[],indices=[];
 for(let i=0;i<=segments;i++){const x=mix(from,to,i/segments),low=bottom(x),high=Math.max(low+.015,top(x)),half=width(x);for(let j=0;j<sides;j++){const angle=j/sides*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle);positions.push(x,(high+low)/2+(high-low)/2*Math.sign(c)*Math.pow(Math.abs(c),roundness),half*Math.sign(s)*Math.pow(Math.abs(s),roundness));uv.push(i/segments,j/sides);}}
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=(i+1)*sides+j,d=(i+1)*sides+(j+1)%sides;indices.push(a,b,c,b,d,c);}
 for(const i of [0,segments]){const center=positions.length/3,x=mix(from,to,i/segments);positions.push(x,(top(x)+bottom(x))/2,0);uv.push(.5,.5);for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;indices.push(center,...(i===0?[b,a]:[a,b]));}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function merged(T,parts){const position=[],normal=[],uv=[];for(const original of parts){const g=original.index?original.toNonIndexed():original,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){position.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n?.getX(i)??0,n?.getY(i)??1,n?.getZ(i)??0);uv.push(u?.getX(i)??0,u?.getY(i)??0);}if(g!==original)g.dispose();original.dispose();}const result=new T.BufferGeometry();result.setAttribute('position',new T.Float32BufferAttribute(position,3));result.setAttribute('normal',new T.Float32BufferAttribute(normal,3));result.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return result;}
function quad(T,points){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;}
function tube(T,points,radius=.018){const path=new T.CurvePath();for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])));return new T.TubeGeometry(path,Math.max(2,points.length*3),radius,6,false);}
function cabinParts(T,p){const glass=[],frames=[],baseW=p.baseW??.78,roofW=p.roofW??.65,base=p.base,roof=p.roof;
 for(const side of [-1,1]){
  const outer=[[p.rearFoot,base,side*baseW],[p.rearRoof,roof-.045,side*roofW],[p.frontRoof,roof-.045,side*roofW],[p.frontFoot,base,side*baseW]];
  glass.push(quad(T,[[p.rearFoot+.06,base+.03,side*(baseW+.01)],[p.rearRoof+.04,roof-.08,side*(roofW+.01)],[p.pillar-.04,roof-.08,side*(roofW+.01)],[p.pillar-.04,base+.03,side*(baseW+.01)]]));
  glass.push(quad(T,[[p.pillar+.04,base+.03,side*(baseW+.01)],[p.pillar+.04,roof-.08,side*(roofW+.01)],[p.frontRoof-.04,roof-.08,side*(roofW+.01)],[p.frontFoot-.06,base+.03,side*(baseW+.01)]]));
  frames.push(tube(T,[...outer,outer[0]],.025),tube(T,[[p.pillar,base,side*baseW],[p.pillar,roof-.04,side*roofW]],.038));
 }
 glass.push(quad(T,[[p.frontFoot,base,-baseW],[p.frontRoof,roof-.045,-roofW],[p.frontRoof,roof-.045,roofW],[p.frontFoot,base,baseW]]));
 glass.push(quad(T,[[p.rearFoot,base,baseW],[p.rearRoof,roof-.045,roofW],[p.rearRoof,roof-.045,-roofW],[p.rearFoot,base,-baseW]]));
 frames.push(tube(T,[[p.frontFoot,base,-baseW],[p.frontRoof,roof-.045,-roofW],[p.frontRoof,roof-.045,roofW],[p.frontFoot,base,baseW]],.035),tube(T,[[p.rearFoot,base,-baseW],[p.rearRoof,roof-.045,-roofW],[p.rearRoof,roof-.045,roofW],[p.rearFoot,base,baseW]],.035));
 const roofGeo=loftGeometry(T,{from:p.rearRoof-.07,to:p.frontRoof+.07,bottom:()=>roof-.055,top:x=>roof+.035-Math.pow((x-(p.frontRoof+p.rearRoof)/2)/(p.frontRoof-p.rearRoof),2)*.04,width:()=>roofW+.065,segments:14});
 return {glass:merged(T,glass),frame:merged(T,frames),roof:roofGeo};
}
export function createTrafficGeometries(T,styles=Object.keys(TRAFFIC_STYLES)){const spokeParts=[];for(let k=0;k<5;k++){const g=new T.BoxGeometry(.07,.43,.08);g.translate(0,.215,0);g.rotateZ(k*Math.PI*2/5);spokeParts.push(g);}const geometries={rimRing:new T.TorusGeometry(.44,.06,8,28),spokes:merged(T,spokeParts)};for(const [style,p] of Object.entries(TRAFFIC_STYLES).filter(([key])=>styles.includes(key))){
 const top=style==='crossover'?[[-2.2,.94],[-1.85,1.12],[.95,1.13],[1.75,1.03],[2.2,.84]]:[[-2.2,.80],[-1.87,.98],[.9,1.01],[1.75,.94],[2.2,.77]];
 geometries[style+'Body']=loftGeometry(T,{from:-2.2,to:2.2,roundness:.50,sides:24,top:x=>profileValue(top,x),bottom:x=>archBottom(x,[-1.36,1.36],.395,.34,.36),width:x=>.90*(1-.16*Math.pow(Math.abs(x)/2.2,5))});
 const parts=cabinParts(T,p);for(const [key,g] of Object.entries(parts))geometries[style+key[0].toUpperCase()+key.slice(1)]=g;
 }return geometries;}
export function trafficParts(car){const style=Object.keys(TRAFFIC_STYLES)[(car.seed??0)%3],sx=car.length/4.4,sz=car.width/1.85,dir=Math.cos(car.heading??0)>0?1:-1,result=[];
 const add=(shape,material,x,y,z,a=1,b=1,c=1)=>result.push({shape,material,x:x*sx*dir,y,z:z*sz*dir,a:a*sx,b,c:c*sz,rotation:dir<0?Math.PI:0});
 for(const [part,mat] of [['Body','paint'],['Glass','glass'],['Roof','paint'],['Frame','trim']])add(style+part,mat,0,0,0);
 for(const side of [-1,1])for(const x of [-1.36,1.36]){add('wheel','tire',x,.34,side*.85,.66,.66,.18);add('wheel','tire',x,.34,side*.85,.43,.43,.19);add('rimRing','metal',x,.34,side*.949,.40,.40,.30);add('spokes','metal',x,.34,side*.953,.40,.40,.20);add('wheel','metal',x,.34,side*.85,.10,.10,.225);}
 for(const end of [-1,1]){add('round','trim',end*2.12,.43,0,.13,.12,1.53);for(const side of [-1,1]){add('round',end>0?'glass':'tail',end*2.23,.71,side*.59,.055,.14,.36);if(end>0)add('round','head',2.27,.73,side*.59,.025,.035,.28);}}
 for(const side of [-1,1]){for(const x of [-.10,.92])add('round','trim',x,.72,side*.895,.012,.43,.012);add('round','trim',-.4,.44,side*.865,2.7,.035,.035);add('round','metal',.78,1.04,side*.98,.14,.04,.04);}
 for(const y of [.47,.51,.55])add('round','metal',2.221,y,0,.015,.012,.74);add('round','plate',2.226,.65,0,.018,.105,.29);
 add('round','plate',-2.24,.60,0,.07,.13,.34);add('round','trim',2.235,.54,0,.045,.12,.82);
 for(const side of [-1,1]){add('round','trim',.78,1.07,side*.93,.23,.13,.17);for(const x of [-.53,.48])add('round','metal',x,.99,side*.89,.17,.035,.045);}
 return result;
}
export function createTrafficCar(T,car,materials){const g=new T.Group(),assets=createTrafficGeometries(T,[Object.keys(TRAFFIC_STYLES)[(car.seed??0)%3]]),rounded=(w,h,d)=>new T.BoxGeometry(w,h,d,2,2,2),wheel=new T.CylinderGeometry(.5,.5,1,20);wheel.rotateX(Math.PI/2);assets.wheel=wheel;assets.round=rounded(1,1,1);const used=new Set();for(const p of trafficParts(car)){const material=materials[p.material]??materials.paint;const mesh=new T.Mesh(assets[p.shape],material);used.add(p.shape);mesh.position.set(p.x,p.y,p.z);mesh.scale.set(p.a,p.b,p.c);mesh.rotation.y=p.rotation;mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);}for(const [key,geo] of Object.entries(assets))if(!used.has(key))geo.dispose();return g;}
export function createPickupModel(T,{car,body,glass,metal,rubber,light,red,white,comparison=false}){
 const group=new T.Group(),frontWheels=[];glass.side=T.DoubleSide;
 function mesh(geo,material,x=0,y=0,z=0){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 function block(w,h,d,m,x,y,z){const geo=new T.BoxGeometry(w,h,d,3,3,3);return mesh(geo,m,x,y,z);}
 const wheelX=car.wheelbase/2,halfW=car.width/2;
 const bodyWidth=x=>halfW*(.97+.035*Math.exp(-(((x-wheelX)/.53)**2))-.035*Math.exp(-(((x-.15)/.72)**2)));
 const main=loftGeometry(T,{from:-.86,to:2.90,top:x=>profileValue([[-.86,1.35],[1.35,1.38],[1.65,1.46],[2.45,1.43],[2.9,1.28]],x),bottom:x=>archBottom(x,[wheelX],.515,.445,.49),width:x=>bodyWidth(x)*(1-.07*Math.pow(Math.max(0,x)/2.9,6)),segments:74});mesh(main,body);
 block(4.8,.16,1.40,rubber,0,.39,0);
 for(const side of [-1,1]){
  const s=new T.Shape();s.moveTo(-2.89,.51);for(let i=1;i<=48;i++){const x=-2.89+i*(2.03/48);s.lineTo(x,archBottom(x,[-wheelX],.515,.445,.51));}s.lineTo(-.86,1.43);s.lineTo(-2.86,1.43);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:.10,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:3,steps:1});geo.translate(0,0,side>0?halfW-.11:-halfW+.01);mesh(geo,body);
  block(2.08,.055,.14,rubber,-1.86,1.465,side*(halfW-.04));
  for(const axle of [-wheelX,wheelX]){const pts=[];for(let i=0;i<=22;i++){const t=i/22*Math.PI;pts.push([axle+Math.cos(t)*.53,.445+Math.sin(t)*.53,side*(halfW-.025)]);}mesh(tube(T,pts,.035),body);}
  mesh(tube(T,[[-.80,.58,side*halfW],[1.29,.58,side*halfW]],.018),metal);
  block(2.25,.075,.23,rubber,.20,.37,side*(halfW+.04));
  for(const x of [-.68,.12])mesh(tube(T,[[x,.59,side*(halfW+.006)],[x,1.32,side*(halfW+.006)]],.006),rubber);
  for(const x of [-.46,.58])block(.20,.045,.04,metal,x,1.29,side*(bodyWidth(x)+.017));
  block(.16,.10,.21,rubber,1.17,1.51,side*(halfW+.06));block(.25,.23,.17,body,1.18,1.55,side*(halfW+.19));block(.012,.16,.14,glass,1.05,1.56,side*(halfW+.19));
 }
 // Open short box: floor below the rails, independent tailgate and front bulkhead.
 block(1.95,.075,car.width*.82,rubber,-1.85,1.01,0);for(const z of [-.6,-.3,0,.3,.6])block(1.85,.025,.025,metal,-1.85,1.06,z);
 block(.10,.42,car.width*.90,body,-.88,1.22,0);block(.10,.86,car.width*.96,body,-2.88,.99,0);
 const cabin=cabinParts(T,{rearFoot:-.83,rearRoof:-.74,frontRoof:.83,frontFoot:1.40,pillar:.10,base:1.37,roof:2.00,baseW:.94,roofW:.82});mesh(cabin.glass,glass);mesh(cabin.frame,body);mesh(cabin.roof,body);
 // Hood is a curved sheet rather than a second stacked block.
 const hoodPositions=[],hoodIndices=[];for(let i=0;i<=18;i++){const x=mix(1.42,2.81,i/18);for(let j=0;j<=12;j++){const z=mix(-.83,.83,j/12),y=profileValue([[1.42,1.48],[2.3,1.475],[2.81,1.38]],x)+.045*(1-(z/.83)**2);hoodPositions.push(x,y,z);}}for(let i=0;i<18;i++)for(let j=0;j<12;j++){const a=i*13+j;hoodIndices.push(a,a+1,a+13,a+1,a+14,a+13);}const hood=new T.BufferGeometry();hood.setAttribute('position',new T.Float32BufferAttribute(hoodPositions,3));hood.setIndex(hoodIndices);hood.computeVertexNormals();mesh(hood,body);
 for(const side of [-1,1])mesh(tube(T,[[1.46,1.495,side*.56],[2.20,1.49,side*.61],[2.72,1.40,side*.66]],.009),body);
 function fascia(w,h,r,m,x,y,z=0){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);const geo=new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});geo.rotateY(Math.PI/2);return mesh(geo,m,x,y,z);}
 function shield(scale,material,x){const s=new T.Shape();s.moveTo(-.70,.30);s.lineTo(.70,.30);s.quadraticCurveTo(.86,.30,.84,.16);s.lineTo(.72,-.22);s.quadraticCurveTo(.70,-.30,.60,-.30);s.lineTo(-.60,-.30);s.quadraticCurveTo(-.70,-.30,-.72,-.22);s.lineTo(-.84,.16);s.quadraticCurveTo(-.86,.30,-.70,.30);const g=new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3});g.scale(scale,scale,1);g.rotateY(Math.PI/2);mesh(g,material,x,1.09,0);}
 shield(1,metal,2.90);shield(.92,rubber,2.95);for(const y of [.88,1.00,1.12,1.24])fascia(1.27+(y-.88)*.48,.027,.010,metal,2.99,y);fascia(.77,.19,.025,rubber,3.035,1.26);
 for(const side of [-1,1]){fascia(.39,.23,.055,metal,2.88,1.35,side*.83);fascia(.34,.16,.035,glass,2.93,1.35,side*.83);for(const zz of [.77,.90])block(.035,.075,.078,metal,2.975,1.35,side*zz);block(.035,.025,.34,light,2.995,1.435,side*.82);block(.035,.09,.025,light,2.995,1.395,side*.65);fascia(.23,.12,.04,light,2.92,.64,side*.80);block(.12,.44,.15,red,-2.94,1.20,side*.94);}
 fascia(1.99,.19,.055,metal,2.88,.57);fascia(1.18,.17,.035,rubber,2.94,.65);block(.15,.17,1.96,metal,-2.93,.49,0);block(.14,.10,1.80,rubber,2.82,.38,0);
 for(const x of [-wheelX,wheelX])for(const side of [-1,1]){const pivot=new T.Group();pivot.position.set(x,.445,side*.89);group.add(pivot);const tire=new T.Mesh(new T.CylinderGeometry(.425,.425,.275,36),rubber);tire.rotation.x=Math.PI/2;tire.castShadow=true;pivot.add(tire);const rim=new T.Mesh(new T.CylinderGeometry(.267,.267,.285,28),metal);rim.rotation.x=Math.PI/2;pivot.add(rim);const inset=new T.Mesh(new T.CylinderGeometry(.225,.225,.29,24),rubber);inset.rotation.x=Math.PI/2;pivot.add(inset);for(let k=0;k<6;k++){const angle=k*Math.PI/3;const spoke=new T.Mesh(new T.BoxGeometry(.035,.43,.297),metal);spoke.rotation.z=angle;pivot.add(spoke);}const hub=new T.Mesh(new T.CylinderGeometry(.075,.075,.307,20),metal);hub.rotation.x=Math.PI/2;pivot.add(hub);if(x>0){frontWheels.push(pivot);if(comparison){const mark=new T.Mesh(new T.BoxGeometry(.65,.035,.10),new T.MeshBasicMaterial({color:0xf5bb28,depthTest:false,depthWrite:false}));mark.position.set(.45,.42,0);mark.renderOrder=20;pivot.add(mark);}}}
 return {group,frontWheels};
}
