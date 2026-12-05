// Both models face +Z and keep their feet at road level.
export function createWalkingWildlife(T,species){
 const model=new T.Group();
 const sphere=new T.SphereGeometry(1,16,10);
 const materials=new Map();
 const legs=[];
 function part(parent,color,x,y,z,a,b,c){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.86}));
  const mesh=new T.Mesh(sphere,materials.get(color));
  mesh.position.set(x,y,z);
  mesh.scale.set(a,b,c);
  mesh.castShadow=true;
  parent.add(mesh);
  return mesh;
 }
 function leg(color,x,y,z,length,phase){
  const pivot=new T.Group();
  pivot.position.set(x,y,z);
  part(pivot,color,0,-length*.45,0,.026,length*.53,.028);
  part(pivot,color,0,-length,.042,.048,.022,.072);
  model.add(pivot);
  legs.push({pivot,phase});
 }
 let head;
 if(species==='duck'){
  part(model,0xaaa69b,0,.31,-.06,.21,.18,.34);
  part(model,0x543528,0,.34,.14,.15,.14,.16);
  part(model,0x245944,0,.47,.18,.09,.19,.10);
  head=new T.Group();
  head.position.set(0,.62,.19);
  model.add(head);
  part(head,0x205a43,0,0,0,.105,.105,.128);
  part(head,0xd7a849,0,-.026,.135,.075,.033,.105);
  part(model,0xf5efe0,0,.43,.18,.093,.039,.095);
  part(model,0x3d3d39,0,.35,-.36,.106,.06,.115);
  for(const side of [-1,1]){
   part(head,0x131d19,side*.088,.028,.047,.018,.017,.019);
   part(model,0x73695f,side*.156,.32,-.10,.061,.112,.237);
   part(model,0x37466e,side*.194,.278,-.14,.024,.031,.103);
   leg(0xc07836,side*.096,.167,-.015,.135,side<0?0:Math.PI);
  }
 }else{
  part(model,0x77756d,0,.245,-.03,.24,.223,.365);
  for(let i=0;i<7;i++){
   const z=-.23+i*.058;
   part(model,i%2?0x969087:0x857f76,0,.27,z,.245-Math.abs(i-3)*.007,.20-Math.abs(i-3)*.008,.041);
  }
  head=new T.Group();
  head.position.set(0,.23,.33);
  model.add(head);
  part(head,0x827a70,0,0,.055,.108,.088,.15);
  part(head,0x514c46,0,-.023,.175,.053,.039,.061);
  const tail=part(model,0x736b65,0,.125,-.48,.045,.048,.21);
  tail.rotation.x=-.2;
  for(const side of [-1,1]){
   part(head,0x665e57,side*.065,.086,-.012,.026,.081,.035).rotation.z=-side*.19;
   part(head,0x161b19,side*.086,.028,.101,.014,.014,.015);
   leg(0x645b53,side*.155,.17,-.23,.137,side<0?0:Math.PI);
   leg(0x645b53,side*.155,.17,.21,.137,side<0?Math.PI:0);
  }
 }
 function animate(phase){
  for(const {pivot,phase:offset} of legs)pivot.rotation.x=Math.sin(phase+offset)*.53;
  model.rotation.z=Math.sin(phase)*(species==='duck'?.105:.033);
  head.rotation.x=Math.cos(2*phase)*.11;
 }
 return {model,animate};
}
