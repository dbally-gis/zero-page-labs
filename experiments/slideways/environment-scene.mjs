import {subdivisionOffset,subdivisionSlope} from './subdivision-layout.mjs?v=technique-20261130';
import {createNeighborhoodGeometries,houseParts} from './neighborhood-models.mjs?v=technique-20261130';
import {createTrafficGeometries,trafficParts} from './vehicle-models.mjs?v=technique-20261130';
import {createRenderMaterials,softenedBox} from './render-materials.mjs?v=shared-art-20261205';
import {environmentDefinition,environmentCells,environmentCell,signalPhase} from './environments.mjs?v=atmosphere-1';
import {streetLife} from './street-life.mjs?v=atmosphere-1';
// Original modular scenery, using observed street types rather than traced map geometry.
export function createEnvironmentScenery(T,scene){
 const root=new T.Group();scene.add(root);let active=null,pbr=null,glow=null,glowLevel=0;const chunks=new Map(),materials=new Map();
 const geometry={box:new T.BoxGeometry(1,1,1),roof:new T.ConeGeometry(1,1,4),leaf:new T.IcosahedronGeometry(1,1),pole:new T.CylinderGeometry(.8,1,1,12),foliage:new T.PlaneGeometry(1,1),round:softenedBox(T),cabin:new T.BoxGeometry(1,1,1),manhole:new T.CylinderGeometry(.5,.5,1,24),wheel:new T.CylinderGeometry(.5,.5,1,20),shadow:new T.PlaneGeometry(1,1)};
 const cabinPosition=geometry.cabin.attributes.position;for(let i=0;i<cabinPosition.count;i++)if(cabinPosition.getY(i)>0){cabinPosition.setX(i,cabinPosition.getX(i)*.72);cabinPosition.setZ(i,cabinPosition.getZ(i)*.85);}geometry.cabin.computeVertexNormals();geometry.wheel.rotateX(Math.PI/2);geometry.shadow.rotateX(-Math.PI/2);
 Object.assign(geometry,createNeighborhoodGeometries(T));
 const dummy=new T.Object3D();
 function material(color,basic=false){if(!basic&&[0x527581,0x4e6f75].includes(color))return glow.window;if(!basic&&[0x45636b,0x527581,0x4e6f75,0x425c68,0x617e83].includes(color))return pbr.glass;const key=`${color}/${basic}`;if(!materials.has(key))materials.set(key,basic?new T.MeshBasicMaterial({color}):pbr.surface(color,{roughness:.88,variation:.035}));return materials.get(key);}
 const lights={};for(const axis of ['x','y'])for(const color of ['red','amber','green'])lights[axis+color]=new T.MeshBasicMaterial({color:0x172c2c});
 function build(id,ix,iy){if(!pbr){pbr=createRenderMaterials(T);pbr.glass.side=T.DoubleSide;Object.assign(geometry,createTrafficGeometries(T));glow=createGlow();setGlow(glowLevel);}const d=environmentDefinition(id),cell=environmentCell(id,ix,iy),g=new T.Group(),batches=new Map(),S=d.spacing;
  function add(shape,color,x,h,y,a,b,c,rotation=0,basic=false,rigid=false){
    const pavement=id==='suburb'&&shape==='box'&&h<=.22&&b<=.35&&color!==pbr.grass&&c<S;
    if(pavement&&a>3.05){
      const segments=Math.ceil(a/3), length=a/segments;
      for(let i=0;i<segments;i++)add(shape,color,x-a/2+length*(i+.5),h,y,length+.035,b,c,rotation,basic);
      return;
    }
    const slope=pavement?subdivisionSlope(x):0;
    if(id==='suburb'&&color!==pbr.grass&&!rigid)y+=subdivisionOffset(x);
const m=typeof color==='object'?color:material(color,basic),key=`${shape}/${m.uuid}`;if(!batches.has(key))batches.set(key,{shape,material:m,items:[]});batches.get(key).items.push([x,h,-y,a,b,c,rotation,slope]);}
  const box=(color,x,h,y,a,b,c,r=0,basic=false)=>add('box',color,x,h,y,a,b,c,r,basic);
  function tree(x,y,size=1){add('pole',0x665547,x,2.7*size,y,.25*size,5.4*size,.25*size);const phase=Math.sin(x*.73+y*.91);for(const [dx,dy,dh,scale] of [[0,0,0,1],[-1.8,0,.8,.8],[1.5,.8,.4,.85],[0,-1.7,1.5,.8]])for(let card=0;card<3;card++)add('foliage',pbr.leaf,x+dx*size,(6.4+dh)*size,y+dy*size,8*size*scale,5.2*size*scale,1,card*Math.PI/3+phase);}
  function curbRoad(horizontal,w){const other=horizontal?cell.vertical:cell.horizontal,length=(S-other)/2;for(const side of [-1,1])for(const dir of [-1,1]){const along=dir*(other/2+length/2);if(horizontal){box(0xc6c4b3,cell.x+along,.10,cell.y+side*(w/2+1.7),length,.20,3.4);box(0xb4b5a7,cell.x+along,.17,cell.y+side*(w/2+.12),length,.32,.22);}else{box(0xc6c4b3,cell.x+side*(w/2+1.7),.10,cell.y+along,3.4,.20,length);box(0xb4b5a7,cell.x+side*(w/2+.12),.17,cell.y+along,.22,.32,length);}}}
  box(id==='suburb'?pbr.grass:material(d.ground),cell.x,-.10,cell.y,S,.20,S);curbRoad(true,cell.horizontal);curbRoad(false,cell.vertical);
  box(pbr.road,cell.x,.025,cell.y,S,.05,cell.horizontal);box(pbr.road,cell.x,.028,cell.y,cell.vertical,.056,S);
  const wh=cell.horizontal,wv=cell.vertical;
  for(const dir of [-1,1]){box(pbr.patch,cell.x+dir*S*.32,.067,cell.y+dir*cell.horizontal*.22,3.8,.008,1.8);add('manhole',0x626c68,cell.x+dir*S*.18,.075,cell.y,.75,.012,.75);for(let i=0;i<4;i++)box(0x394944,cell.x+dir*S*.18,.084,cell.y-.22+i*.14,.43,.008,.025);}

  for(const side of [-1,1])for(let v=-S/2+1;v<S/2;v+=2.5){if(Math.abs(v)>cell.vertical/2+2)box(0x9c9f93,cell.x+v,.205,cell.y+side*(cell.horizontal/2+1.7),.018,.012,3.0);if(Math.abs(v)>cell.horizontal/2+2)box(0x9c9f93,cell.x+side*(cell.vertical/2+1.7),.205,cell.y+v,3.0,.012,.018);}
  for(const side of [-1,1])for(const dir of [-1,1]){box(0x747e76,cell.x+dir*S*.32,.072,cell.y+side*(cell.horizontal/2-.28),1.1,.018,.45);for(let j=0;j<5;j++)box(0x273d3e,cell.x+dir*S*.32-.4+j*.2,.085,cell.y+side*(cell.horizontal/2-.28),.045,.012,.38);}

  // Markings stop at the junction instead of drawing through the crossing.
  for(let v=-S/2+3;v<S/2;v+=8){if(Math.abs(v)>wv/2+3){if(wh>=12){for(const side of [-1,1])box(0xe9e7d6,cell.x+v,.065,cell.y+side*wh/4,4,.018,.11);}else if(id==='suburb'&&wh>10)box(0xe9bd4c,cell.x+v,.065,cell.y,4,.018,.12);}
   if(Math.abs(v)>wh/2+3&&wv>=12)for(const side of [-1,1])box(0xe9e7d6,cell.x+side*wv/4,.066,cell.y+v,.11,.018,4);}
  if(wh>12)for(const side of [-1,1])for(const dir of [-1,1])box(0xdfbb50,cell.x+dir*(S/4+wv/4),.067,cell.y+side*.13,S/2-wv/2-2,.02,.09);
  if(wv>12)for(const side of [-1,1])for(const dir of [-1,1])box(0xdfbb50,cell.x+side*.13,.067,cell.y+dir*(S/4+wh/4),.09,.02,S/2-wh/2-2);
  for(const building of cell.buildings){const b=building,color=id==='city'?[0x9aa3a5,0xb7b1a0,0x747f85][b.seed%3]:b.type==='shop'?0xcfbfa7:[0xb58c70,0xc4ae91,0xab8b73][b.seed%3];if(b.type!=='house')box(b.type==='shop'?pbr.stucco:material(color),b.x,b.height/2,b.y,b.length,b.height,b.width);
   if(b.type==='house'){const palette={brick:pbr.bricks[b.seed%3],roof:pbr.roofs[b.seed%3],trim:material(0xd8d3c4),garage:material([0xbeb9aa,0xa8a99d,0xc4beaf][b.seed%3]),seam:material(0x777d76),door:material([0x3d5050,0x675143,0x424d39][b.seed%3]),metal:pbr.metal,glass:glow.window,sill:material(0xb5b2a3),concrete:material(0xb7b9ae),foundation:material(0x898d83),post:material(0x4b514a),mailbox:material(0x34433e),hedge:material(0x526447)};for(const p of houseParts(b,{front:b.y>cell.y?-1:1,roadY:cell.y,roadHalf:wh/2}))add(p.shape,palette[p.material],p.x,p.h,p.y,p.a,p.b,p.c,p.rotation);tree(b.x+9,b.y+Math.sign(b.y-cell.y)*8,.8);}

   else{for(let height=3;height<b.height-1;height+=3.8)for(let xx=-b.length/2+2;xx<b.length/2-1;xx+=4)for(const side of [-1,1])box(id==='city'?0x527581:0x4e6f75,b.x+xx,height,b.y+side*(b.width/2+.04),2.5,2.1,.08);for(let height=3;height<b.height-1;height+=3.8)for(let yy=-b.width/2+2;yy<b.width/2-1;yy+=4)for(const side of [-1,1])box(0x527581,b.x+side*(b.length/2+.04),height,b.y+yy,.08,2.1,2.4);
    const front=b.y>cell.y?-1:1;box(0x365b5b,b.x,2.4,b.y+front*(b.width/2+1),b.length*.8,.32,2.1);box(0x617e83,b.x,1.1,b.y+front*(b.width/2+.07),3,2.2,.12);tree(cell.x+(b.x>cell.x?1:-1)*(wv/2+5),cell.y+(b.y>cell.y?1:-1)*22,.65);
    if(b.type==='tower'){box(0x68777a,b.x,b.height+.7,b.y,b.length*.65,1.4,b.width*.6);box(0x88999b,b.x+4,b.height+2,b.y+3,4,2,5);}
    else{box(0x666e69,b.x,b.height+.3,b.y,b.length+1,.6,b.width+1);box(0x9b9d90,b.x,0,b.y-front*(b.width/2+9),b.length+7,.04,14);}}
  }
  if(id==='suburb')for(const side of [-1,1])for(const offset of [-.37,-.18,.18,.37])tree(cell.x+offset*S,cell.y+side*(wh/2+5.2),1.05);
  for(const c of cell.cars){if(c.truck){garbageTruck(c);continue;}const paint=[0x334b60,0xd0d2cc,0x4b4d4f,0x783d37][c.seed%4],palette={paint:pbr.paint(paint),glass:pbr.glass,trim:material(0x243232),tire:material(0x17272b),metal:pbr.metal,head:material(0xe8d5aa),tail:material(0xb84b3c),plate:material(0xd1cdb9)};add('shadow',pbr.contactShadow,c.x,.07,c.y,c.length*1.18,1,c.width*1.6);const yaw=id==='suburb'?Math.atan(subdivisionSlope(c.x)):0,co=Math.cos(yaw),si=Math.sin(yaw),offset=id==='suburb'?subdivisionOffset(c.x):0;
    for(const p of trafficParts(c))add(p.shape,palette[p.material],c.x+p.x*co+p.z*si,p.y,c.y+offset+p.x*si-p.z*co,p.a,p.b,p.c,p.rotation+yaw,false,true);}
  for(const side of [-1,1])for(const v of [-S*.30,S*.30]){const x=cell.x+v,y=cell.y+side*(wh/2+1.9);add('pole',0x425352,x,3.5,y,.10,7,.10);box(glow.lamp,x+.6,6.95,y,1.4,.18,.55);add('shadow',glow.pool,x+.6,.095,y-side*3.2,15,1,15);if(id==='city')tree(x+5,y,.55);}
  const signalized=id==='city'||wh>12||wv>12;
  if(signalized){for(const axis of ['x','y'])for(const side of [-1,1]){const x=cell.x+(axis==='x'?side*(wv/2+1.2):side*(wv/4)),y=cell.y+(axis==='x'?side*wh/4:side*(wh/2+1.2));const px=cell.x+side*(wv/2+1.2),py=cell.y+side*(wh/2+1.2);if(axis==='x')add('pole',0x3e5152,px,3.1,py,.12,6.2,.12);box(0x3e5152,(px+x)/2,6.1,(py+y)/2,Math.max(.12,Math.abs(px-x)),.12,Math.max(.12,Math.abs(py-y)));box(0x263b3d,x,5.5,y,.52,1.65,.66);for(const [i,color] of ['red','amber','green'].entries())box(lights[axis+color],x-(axis==='x'?side*.29:0),6-i*.5,y+(axis==='y'?.36:0),axis==='x'?.07:.28,.27,axis==='x'?.29:.07);}
   for(const dir of [-1,1]){for(let offset=-wh/2+1;offset<wh/2;offset+=1.2)box(0xeee9d8,cell.x+dir*(wv/2+2),.072,cell.y+offset,2.5,.02,.52);for(let offset=-wv/2+1;offset<wv/2;offset+=1.2)box(0xeee9d8,cell.x+offset,.072,cell.y+dir*(wh/2+2),.52,.02,2.5);}
  }else for(const side of [-1,1]){const x=cell.x-side*(wv/2+1),y=cell.y+side*(wh/2+1);add('pole',0x7f8984,x,1.4,y,.07,2.8,.07);box(0xb6533a,x,2.65,y,.06,.60,.60);box(0xeee9d8,cell.x-side*(wv/2+2),.075,cell.y+side*wh/4,.25,.025,wh/2-.4);}
  function garbageTruck(c){const dir=Math.cos(c.heading)>0?1:-1,yaw=id==='suburb'?Math.atan(subdivisionSlope(c.x)):0,co=Math.cos(yaw),si=Math.sin(yaw),offset=id==='suburb'?subdivisionOffset(c.x):0;
   const part=(shape,m,lx,h,lz,a,b,w)=>add(shape,m,c.x+dir*lx*co+dir*lz*si,h,c.y+offset+dir*lx*si-dir*lz*co,a,b,w,yaw,false,true);
   add('shadow',pbr.contactShadow,c.x,.07,c.y+offset,c.length*1.12,1,c.width*1.5,yaw,false,true);
   part('box',glow.truckBody,-1.0,1.95,0,5.4,2.7,2.3);part('box',glow.truckTrim,-3.72,1.85,0,.12,2.4,2.2);
   part('box',glow.truckCab,2.65,1.55,0,2.3,2.1,2.25);part('box',pbr.glass,3.62,1.95,0,.5,.8,2.1);part('box',glow.truckTrim,2.4,.62,0,7.6,.36,2.32);
   for(const lx of [-2.8,-1.3,2.9])for(const side of [-1,1])part('wheel',material(0x17272b),lx,.5,side*1.08,1,1,.32);
   // Rear: open hopper, reflective chevron band, tail lights and flashing hazards.
   part('box',material(0x1c2424),-3.8,1.25,0,.06,1.3,1.9);part('box',material(0xd9c04a),-3.8,.72,0,.08,.16,2.2);part('box',material(0xe6e2d6),-1.0,2.0,0,5.42,.22,2.32);
   for(const side of [-1,1]){part('box',material(0x9c2a22),-3.84,1.05,side*1.0,.06,.34,.2);part('box',glow.hazard,-3.84,1.5,side*1.0,.07,.22,.2);}
   for(const [lx,h] of [[3.0,2.66],[-3.82,3.1]])for(const side of [-1,1])part('box',glow.hazard,lx,h,side*.95,.22,.16,.22);}
  if(id==='suburb')for(const s of streetLife(ix,iy).sprinklers){const w=s.wet;add('shadow',glow.wet,w.x,.071,w.y,w.length,1,w.width+.6,Math.atan(subdivisionSlope(w.x)));}
  for(const {shape,material,items} of batches.values()){const mesh=new T.InstancedMesh(geometry[shape],material,items.length);items.forEach(([x,h,z,a,b,c,r,slope],i)=>{dummy.position.set(x,h,z);dummy.scale.set(a,b,c);dummy.rotation.set(0,r,0);dummy.updateMatrix();dummy.matrix.elements[2]-=slope*a;mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=shape!=='shadow'&&(shape!=='box'||items.some(o=>o[4]>2));if(shape==='foliage')mesh.customDepthMaterial=pbr.leafDepth;mesh.receiveShadow=true;mesh.computeBoundingSphere();g.add(mesh);}root.add(g);return g;
 }
 function createGlow(){
  const windowGlass=pbr.glass.clone();windowGlass.emissive=new T.Color(0xffc27a);windowGlass.emissiveIntensity=0;
  const lamp=new T.MeshStandardMaterial({color:0xe4d4a5,roughness:.6,emissive:new T.Color(0xffd9a0),emissiveIntensity:0});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,214,150,1)');g.addColorStop(.45,'rgba(255,196,120,.45)');g.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const poolMap=new T.CanvasTexture(canvas);poolMap.colorSpace=T.SRGBColorSpace;
  const pool=new T.MeshBasicMaterial({map:poolMap,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-2});
  const wetCanvas=document.createElement('canvas');wetCanvas.width=128;wetCanvas.height=64;const wc=wetCanvas.getContext('2d');
  // Soft-edged puddle mask: darkest along the curb, feathering out into the lane.
  for(let i=0;i<26;i++){const x=12+i*4.1,y=34+Math.sin(i*1.7)*7,r=12+Math.sin(i*2.3)*5;const g=wc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');wc.fillStyle=g;wc.fillRect(0,0,128,64);}
  const wetMap=new T.CanvasTexture(wetCanvas);
  const wet=new T.MeshStandardMaterial({color:0x1d2628,roughness:.18,metalness:0,envMapIntensity:.7,alphaMap:wetMap,transparent:true,opacity:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const hazard=new T.MeshBasicMaterial({color:0x3a2a12});
  return {window:windowGlass,lamp,pool,poolMap,wet,wetMap,hazard,truckBody:pbr.surface(0x5f7d5c,{roughness:.7}),truckCab:pbr.surface(0xe6e2d6,{roughness:.55}),truckTrim:material(0x2f3a38)};
 }
 // 0 in daylight, 1 at night: porch-light windows, street lamp heads and their pools of light.
 function setGlow(level){glowLevel=level;if(!glow)return;glow.window.emissiveIntensity=level*1.15;glow.lamp.emissiveIntensity=level*2.4;glow.pool.opacity=level*.8;glow.pool.visible=level>.02;}
 function clear(){for(const g of chunks.values()){g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});root.remove(g);}chunks.clear();active=null;}
 function update(id,state,time){if(id!==active){clear();active=id;}root.visible=!!id;if(!id)return;const cells=environmentCells(id,state.x,state.y),keep=new Set(cells.map(c=>c.key));for(const [key,g] of chunks)if(!keep.has(key)){g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});root.remove(g);chunks.delete(key);}for(const c of cells)if(!chunks.has(c.key))chunks.set(c.key,build(id,c.ix,c.iy));for(const axis of ['x','y'])for(const color of ['red','amber','green'])lights[axis+color].color.setHex(signalPhase(time,axis)===color?{red:0xff4838,amber:0xffbb38,green:0x58da87}[color]:0x1d3030);glow?.hazard.color.setHex(Math.floor(time*1.7)%2?0xffa21c:0x3a2a12);}
 function dispose(){clear();Object.values(geometry).forEach(g=>g.dispose());for(const m of materials.values())m.dispose();Object.values(lights).forEach(m=>m.dispose());if(glow){for(const key of ['window','lamp','pool','poolMap','wet','wetMap','hazard','truckBody','truckCab'])glow[key].dispose();}pbr?.dispose();scene.remove(root);}
 return {update,clear,dispose,root,setGlow};
}
