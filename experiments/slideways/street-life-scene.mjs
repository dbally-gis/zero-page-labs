// Animated neighborhood life: sidewalk walkers and oscillating lawn sprinklers.
import {streetLife,walkerPose} from './street-life.mjs?v=atmosphere-1';
import {createNeighborhoodRoadUser} from './neighborhood-road-user-models.mjs?v=atmosphere-1';
import {environmentCells} from './environments.mjs?v=atmosphere-1';
import {subdivisionOffset} from './subdivision-layout.mjs?v=technique-20261130';

const DROPS=150;
export function createStreetLifeScene(T,scene){
 const root=new T.Group();scene.add(root);
 const cells=new Map();
 const dropCanvas=document.createElement('canvas');dropCanvas.width=dropCanvas.height=32;const dc=dropCanvas.getContext('2d'),dg=dc.createRadialGradient(16,16,0,16,16,16);dg.addColorStop(0,'rgba(255,255,255,1)');dg.addColorStop(.5,'rgba(255,255,255,.6)');dg.addColorStop(1,'rgba(255,255,255,0)');dc.fillStyle=dg;dc.fillRect(0,0,32,32);
 const dropMap=new T.CanvasTexture(dropCanvas);
 const dropMaterial=new T.PointsMaterial({color:0xe2f2f8,size:.2,map:dropMap,transparent:true,opacity:.85,depthWrite:false});
 const headMaterial=new T.MeshStandardMaterial({color:0x2f3b3a,roughness:.6});
 const headGeometry=new T.CylinderGeometry(.06,.09,.16,10);
 function build(ix,iy){
  const life=streetLife(ix,iy),group=new T.Group();root.add(group);
  const walkers=life.walkers.map(w=>{const model=createNeighborhoodRoadUser(T,w.kind);group.add(model.group);return {w,model};});
  const sprinklers=life.sprinklers.map(s=>{
   const head=new T.Mesh(headGeometry,headMaterial);head.position.set(s.x,.08,-(s.y+subdivisionOffset(s.x)));group.add(head);
   const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(DROPS*3),3));
   const drops=new T.Points(geometry,dropMaterial);drops.frustumCulled=false;group.add(drops);
   return {s,head,drops,geometry};
  });
  return {group,walkers,sprinklers};
 }
 function dispose(cell){root.remove(cell.group);const shared=new Set([headGeometry,dropMaterial,headMaterial]);cell.group.traverse(o=>{if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();if(o.material&&!shared.has(o.material))o.material.dispose();});}
 // spray: false when it's raining, freezing or dark; sprinklers then sit idle.
 function update(active,state,time,{spray=true}={}){
  root.visible=active;
  if(!active){for(const [key,cell] of cells){dispose(cell);cells.delete(key);}return;}
  const near=environmentCells('suburb',state.x,state.y),keep=new Set(near.map(c=>c.key));
  for(const [key,cell] of cells)if(!keep.has(key)){dispose(cell);cells.delete(key);}
  for(const c of near)if(!cells.has(c.key))cells.set(c.key,build(c.ix,c.iy));
  for(const cell of cells.values()){
   for(const {w,model} of cell.walkers){
    const p=walkerPose(w,time),offset=subdivisionOffset(p.x);
    model.group.position.set(p.x,0,-(p.y+offset));model.group.rotation.y=p.heading;
    model.update({distance:p.distance*(w.kind==='jogger'?.9:1.4),bounce:0,roll:0});
    if(w.kind==='jogger')model.group.position.y=Math.abs(Math.sin(p.distance*4.5))*.06;
   }
   for(const {s,drops,geometry} of cell.sprinklers){
    drops.visible=spray;if(!spray)continue;
    // An oscillating fan sprinkler sweeps a 120° arc that reaches the curb and road edge.
    const sweep=Math.sin(time*.9+s.phase)*1.05,toward=-s.side,positions=geometry.attributes.position.array;
    for(let i=0;i<DROPS;i++){
     const lane=(i%9)/8-.5,age=((time*1.6+i*.137)%1),reach=age*8.6,angle=sweep+lane*.5;
     const dx=Math.sin(angle)*reach,dy=toward*Math.cos(angle)*reach,x=s.x+dx,y=s.y+dy;
     positions[i*3]=x;positions[i*3+1]=.1+age*3.1-age*age*3.1;positions[i*3+2]=-(y+subdivisionOffset(x));
    }
    geometry.attributes.position.needsUpdate=true;
   }
  }
 }
 function disposeAll(){for(const cell of cells.values())dispose(cell);cells.clear();dropMaterial.dispose();dropMap.dispose();headMaterial.dispose();headGeometry.dispose();scene.remove(root);}
 return {update,dispose:disposeAll};
}
