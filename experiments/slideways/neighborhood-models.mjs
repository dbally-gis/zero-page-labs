// Original modular residential architecture, in meters. Shared by street batches and lessons.
export function createNeighborhoodGeometries(T){
 const p=[[-.5,0,-.5],[-.5,0,.5],[-.5,1,0],[.5,0,-.5],[.5,0,.5],[.5,1,0]],indices=[0,2,1,3,4,5,0,3,5,0,5,2,2,5,4,2,4,1,0,1,4,0,4,3];
 const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));roof.setIndex(indices.flatMap((v,i)=>i%3===0?[v,indices[i+2],indices[i+1]]:[]));roof.computeVertexNormals();return {gable:roof};
}
export function houseParts(b,{front=b.y>0?-1:1,roadY=0,roadHalf=4.2}={}){
 const out=[],L=b.length,W=b.width,H=Math.min(5.8,b.height),frontY=b.y+front*W/2,rearY=b.y-front*W/2;
 const add=(shape,material,x,h,y,a,c,d,rotation=0)=>out.push({shape,material,x,h,y,a,b:c,c:d,rotation});
 const box=(m,x,h,y,a,c,d)=>add('box',m,x,h,y,a,c,d);
 box('brick',b.x,H/2,b.y,L,H,W);add('gable','roof',b.x,H-.05,b.y,L+1.0,2.4,W+1.1);
 for(const side of [-1,1])box('trim',b.x,H+.03,b.y+side*(W/2+.45),L+1.1,.22,.20);
 // Street-facing attached garage, porch and three distinct openings.
 const garageX=b.x-L*.24,garageY=frontY+front*.12,doorX=b.x+L*.16;
 box('trim',garageX,1.47,garageY,5.5,2.94,.15);box('garage',garageX,1.43,garageY+front*.10,5.12,2.72,.10);
 for(let row=1;row<5;row++)box('seam',garageX,.18+row*.51,garageY+front*.17,5.12,.025,.025);
 for(const dx of [-1.3,0,1.3])box('seam',garageX+dx,1.43,garageY+front*.18,.025,2.64,.025);
 box('trim',doorX,1.35,frontY+front*.14,1.45,2.7,.22);box('door',doorX,1.30,frontY+front*.27,1.1,2.6,.10);box('metal',doorX+.37,1.24,frontY+front*.35,.05,.05,.06);
 box('concrete',doorX,.17,frontY+front*.9,3.0,.34,1.8);add('gable','roof',doorX,2.9,frontY+front*.65,3.5,.75,2.2);
 for(const dx of [-1.25,1.25])box('trim',doorX+dx,1.55,frontY+front*1.1,.13,2.8,.13);
 function window(x,h,y,width=1.65){box('trim',x,h,y,width+.22,1.85,.18);box('glass',x,h,y+front*.11,width,1.57,.06);box('trim',x,h,y+front*.15,.045,1.58,.04);box('trim',x,h+.08,y+front*.15,width,.045,.04);box('sill',x,h-.9,y+front*.18,width+.32,.12,.32);}
 window(b.x+L*.37,1.95,frontY+front*.15,1.5);
 if(H>4.5)for(const dx of [-L*.25,L*.08,L*.36])window(b.x+dx,H-1.05,frontY+front*.15,1.4);
 for(const dx of [-L*.3,0,L*.3]){box('trim',b.x+dx,2.1,rearY-front*.10,1.9,1.9,.15);box('glass',b.x+dx,2.1,rearY-front*.19,1.65,1.62,.06);}
 // Downspouts, foundation, service detail and chimney avoid blank wall slabs.
 box('foundation',b.x,.20,b.y,L+.08,.4,W+.08);
 for(const side of [-1,1]){box('trim',b.x+side*(L/2-.1),H*.5,frontY+front*.18,.08,H,.08);for(const dy of [-W*.25,W*.25]){box('trim',b.x+side*(L/2+.05),2.3,b.y+dy,.16,1.8,1.7);box('glass',b.x+side*(L/2+.15),2.3,b.y+dy,.06,1.52,1.42);}}
 if(b.seed%3===0){box('brick',b.x+L*.28,H+1.25,b.y-W*.2,1.0,2.5,1.2);box('trim',b.x+L*.28,H+2.55,b.y-W*.2,1.14,.16,1.34);}
 const edge=roadY-front*roadHalf,driveLength=Math.abs(frontY-edge);box('concrete',garageX,.075,(frontY+edge)/2,5.8,.15,driveLength);box('seam',garageX,.155,(frontY+edge)/2,.025,.012,driveLength);
 for(let i=1;i<Math.floor(driveLength/3);i++)box('seam',garageX,.156,edge-front*i*3,5.8,.012,.025);
 box('concrete',doorX,.08,(frontY+edge)/2,1.1,.16,driveLength);
 box('post',b.x+L*.33,.65,edge-front*1.0,.10,1.3,.10);box('mailbox',b.x+L*.33,1.25,edge-front*1.0,.48,.30,.32);
 for(const dx of [-1.0,1.0])box('hedge',doorX+dx,.48,frontY+front*2.1,.85,.85,.7);
 return out;
}
export function createResidentialGroup(T,buildings,palette,options={}){
 const group=new T.Group(),geos={box:new T.BoxGeometry(1,1,1),...createNeighborhoodGeometries(T)},batches=new Map(),dummy=new T.Object3D();
 for(const building of buildings)for(const p of houseParts(building,options)){const mat=p.material==='brick'&&palette.bricks?palette.bricks[building.seed%3]:p.material==='roof'&&palette.roofs?palette.roofs[building.seed%3]:palette[p.material],key=p.shape+'/'+mat.uuid;if(!batches.has(key))batches.set(key,{shape:p.shape,mat,parts:[]});batches.get(key).parts.push(p);}
 for(const {shape,mat,parts} of batches.values()){const mesh=new T.InstancedMesh(geos[shape],mat,parts.length);parts.forEach((p,i)=>{dummy.position.set(p.x,p.h,-p.y);dummy.scale.set(p.a,p.b,p.c);dummy.rotation.set(0,p.rotation,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}return group;
}
