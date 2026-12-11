// Models face +X, matching the heading convention of suburban traffic.
export function createNeighborhoodRoadUser(T,kind){
 const group=new T.Group();
 const material=new Map();
 const sphere=new T.SphereGeometry(1,12,8);
 const wheels=[];
 const limbs=[];
 const dark=0x293038;
 function mesh(parent,geometry,color,x,y,z){
  if(!material.has(color))material.set(color,new T.MeshStandardMaterial({color,roughness:.82}));
  const part=new T.Mesh(geometry,material.get(color));
  part.position.set(x,y,z);
  part.castShadow=true;
  parent.add(part);
  return part;
 }
 function oval(parent,color,x,y,z,a,b,c){
  const part=mesh(parent,sphere,color,x,y,z);
  part.scale.set(a,b,c);
  return part;
 }
 function rod(parent,color,a,b,r){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),diff=end.clone().sub(start);
  const middle=start.clone().addScaledVector(diff,.5);
  const part=mesh(parent,new T.CylinderGeometry(r,r,diff.length(),8),color,middle.x,middle.y,middle.z);
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());
  return part;
 }
 function wheel(x,r,z){
  const tire=mesh(group,new T.TorusGeometry(r,r*.12,8,22),0x1d2425,x,r*1.10,z);
  wheels.push(tire);
  for(const angle of [0,Math.PI/3,Math.PI*2/3]){
   rod(tire,0xaeb6b5,[-r*Math.cos(angle),-r*Math.sin(angle),0],[r*Math.cos(angle),r*Math.sin(angle),0],r*.027);
  }
 }
 function human(x,y,height,shirt,hair,{seated=false,helmet=false,walking=false}={}){
  const person=new T.Group();
  person.position.set(x,y,0);
  person.scale.setScalar(height/1.7);
  group.add(person);
  const skin=kind==='cyclist'||kind==='child'?0x9b684c:0xc48f68;
  oval(person,shirt,0,1.23,0,.125,.25,.205);
  oval(person,skin,.022,1.59,0,.106,.131,.103);
  oval(person,hair,-.016,1.66,0,.114,.085,.111);
  if(helmet)oval(person,0xe7ede6,.019,1.71,0,.13,.084,.119);
  for(const side of [-1,1]){
   const z=side*.124;
   const hip=new T.Group();
   hip.position.set(0,1.02,z);
   person.add(hip);
   const foot=seated?[.31,-.52,0]:[.04,-.94,0];
   const knee=seated?[.36,-.10,0]:[0,-.47,0];
   rod(hip,dark,[0,0,0],knee,.065);
   rod(hip,dark,knee,foot,.052);
   oval(hip,0x303133,foot[0]+.04,foot[1],0,.115,.05,.066);
   const arm=new T.Group();
   arm.position.set(.005,1.36,side*.20);
   person.add(arm);
   const hand=walking?[.06,-.44,0]:[.27,-.22,-side*.04];
   rod(arm,shirt,[0,0,0],[.095,-.23,0],.054);
   rod(arm,skin,[.095,-.23,0],hand,.038);
   oval(arm,skin,...hand,.048,.044,.043);
   if(walking)limbs.push([hip,side,.37],[arm,-side,.24]);
  }
  return person;
 }
 if(kind==='ball'){
  const ball=oval(group,0xef8836,0,.12,0,.12,.12,.12);
  // Separate seam meshes from the scaled sphere so they remain circular.
  const seams=new T.Group();
  seams.position.copy(ball.position);
  group.add(seams);
  for(let i=0;i<3;i++){
   const seam=mesh(seams,new T.TorusGeometry(.119,.004,6,20),0x593e31,0,0,0);
   seam.rotation.y=i*Math.PI/3;
  }
  return {group,update(actor){group.position.y+=actor.bounce;seams.rotation.z=-actor.roll;}};
 }
 if(kind==='pedestrian'){
  human(0,0,1.72,0xe08c43,0x442d23,{walking:true});
 }else if(kind==='jogger'){
  human(0,0,1.76,0x2f93c4,0x2b2420,{walking:true});
  for(const limb of limbs)limb[2]*=1.7;
 }else if(kind==='dogwalker'){
  human(0,0,1.66,0x7a8f4f,0x5a4030,{walking:true});
  // A medium dog trots ahead on a short leash.
  const dog=new T.Group();dog.position.set(1.05,0,.32);group.add(dog);
  oval(dog,0xa0703f,0,.42,0,.32,.13,.12);oval(dog,0xa0703f,.34,.55,0,.12,.10,.09);oval(dog,0x3b2a1e,.45,.52,0,.06,.045,.05);
  rod(dog,0xa0703f,[-.3,.46,0],[-.45,.62,0],.025);
  for(const x of [-.2,.2])for(const z of [-.07,.07]){const leg=new T.Group();leg.position.set(x,.38,z);dog.add(leg);rod(leg,0x8a5f35,[0,0,0],[0,-.36,0],.03);limbs.push([leg,x>0?1:-1,.5]);}
  rod(group,0xc2402f,[.12,.92,.22],[1.3,.56,.32],.008);
 }else if(kind==='child'){
  human(0,0,1.12,0xf4c542,0x442d23,{walking:true});
 }else if(kind==='older'){
  human(0,0,1.59,0xb55e3f,0xdcdcd3,{walking:true});
  rod(group,0x474945,[.26,.81,.23],[.33,.06,.23],.021);
 }else if(kind==='wheelchair'){
  for(const side of [-1,1]){wheel(-.12,.29,side*.30);wheel(.37,.095,side*.23);}
  rod(group,0x294651,[-.27,.53,0],[.30,.48,0],.065);
  oval(group,0x355366,-.25,.68,0,.065,.28,.25);
  human(-.11,-.33,1.68,0x6b4496,0x3a2e29,{seated:true});
 }else if(kind==='scooter'){
  for(const x of [-.48,.48])wheel(x,.115,0);
  rod(group,0x369276,[-.45,.14,0],[.48,.14,0],.057);
  rod(group,0x39796d,[.49,.15,0],[.32,1.22,0],.025);
  rod(group,dark,[.32,1.22,-.24],[.32,1.22,.24],.022);
  human(.02,.14,1.53,0xe29340,0x4d3225,{helmet:true});
 }else{
  for(const x of [-.62,.62])wheel(x,.32,0);
  const joints=[[-.62,.35,0],[0,.39,0],[-.25,.84,0],[.43,.84,0],[.62,.35,0]];
  for(const [i,j] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]])rod(group,0x3393a4,joints[i],joints[j],.025);
  rod(group,dark,[.43,.89,-.22],[.43,.89,.22],.022);
  const rider=human(-.23,.02,1.52,0x1e7fa7,0x40332d,{seated:true,helmet:true});
  rider.rotation.z=-.13;
 }
 return {group,update(actor){
  for(const [limb,side,amplitude] of limbs)limb.rotation.z=Math.sin(actor.distance*10)*side*amplitude;
  for(const tire of wheels)tire.rotation.z=-actor.distance/(tire.position.y/1.1);
 }};
}
