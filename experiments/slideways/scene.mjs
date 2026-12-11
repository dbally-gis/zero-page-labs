import {DUCK_LINE_OFFSETS} from './wildlife-plan.mjs?v=duck-line-20261205';
import {createWalkingWildlife} from './wildlife-models.mjs?v=wildlife-walkers-20261205';
import {practiceBiome,DEFAULT_BIOME} from './practice-biomes.mjs?v=biomes-20261130';
import {subdivisionPose} from './subdivision-layout.mjs?v=technique-20261130';
import {DRIVE_THROUGH_EXIT,PICKUP,RESTAURANT,pickupDepartureLane} from './drive-through.mjs?v=atmosphere-1';
import {EXIT} from './parking-lot-exit.mjs?v=atmosphere-1';
import {createTrafficScene} from './traffic-scene.mjs?v=atmosphere-1';
import {createResidentialGroup} from './neighborhood-models.mjs?v=technique-20261130';
import {createRenderMaterials} from './render-materials.mjs?v=shared-art-20261205';
import {createCinematicRenderer} from './cinematic-renderer.mjs?v=optics-20261205';
import {hasRain,visibilityLessons} from './driving-coach.mjs?v=night-driving-20261205';
import {createPickupModel,createTrafficCar} from './vehicle-models.mjs?v=technique-20261130';
import {createAtmosphere} from './atmosphere.mjs?v=atmosphere-1';
import {createEnvironmentScenery} from './environment-scene.mjs?v=atmosphere-1';
import {environmentDefinition} from './environments.mjs?v=atmosphere-1';
import {timeOfDayOf,sunElevation,sunColor,lampGlow} from './time-of-day.mjs?v=atmosphere-1';
import {createStreetLifeScene} from './street-life-scene.mjs?v=atmosphere-1';
import * as T from '../maritime/vendor/three-0.160.1.module.min.js';
import {STOP_LINE,OBSTACLE_X,PARKED_CARS} from './hazard-driving.mjs?v=technique-20261130';
import { CARS, ROUTE, OFFROAD, heightAt, terrainAt } from './physics.mjs?v=technique-20261130';

export function createScene(canvas,{comparison=false}={}) {
  let disposed=false;
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,comparison?1.25:2));
  renderer.shadowMap.enabled=!comparison; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setClearColor(0xb9cbd1); renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.95;
  const cinematic=comparison?null:createCinematicRenderer(T,renderer);
  const scene=new T.Scene(); scene.fog=new T.Fog(0xc6d5db,145,330);
  const camera=new T.PerspectiveCamera(39,1,.5,450);
 const backupCamera=new T.PerspectiveCamera(62,16/9,.08,450);
  const hemi=new T.HemisphereLight(0xddeaf2,0x777461,.65);scene.add(hemi);
  const sun=new T.DirectionalLight(0xffefd6,2.8);sun.position.set(-40,57,30);sun.castShadow=!comparison;
  sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-95;sun.shadow.camera.right=95;sun.shadow.camera.top=85;sun.shadow.camera.bottom=-85;sun.shadow.normalBias=.035;sun.shadow.bias=-.00012;sun.shadow.radius=4;scene.add(sun,sun.target);
  // Real spotlights light the road, lane paint and other vehicles, rather than only lamp meshes.
  const roadLights=[0,1].map(()=>{const light=new T.PointLight(0xffd6a0,0,20,1.7);scene.add(light);return light;});
  const rainPositions=[],rainTips=[];for(let i=0;i<650;i++){const x=Math.sin(i*71.9)*.5+.5,y=(Math.sin(i*42.7)*.5+.5)*18,z=Math.sin(i*91.3)*14;rainPositions.push(x*80-15,y,z,x*80-15,y,z-.04);rainTips.push(0,.38);}
  const rainGeometry=new T.BufferGeometry();rainGeometry.setAttribute('position',new T.Float32BufferAttribute(rainPositions,3));rainGeometry.setAttribute('tip',new T.Float32BufferAttribute(rainTips,1));const rainMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0},origin:{value:new T.Vector3()},night:{value:0},snow:{value:0}},vertexShader:`attribute float tip;uniform float clock;uniform vec3 origin;uniform float snow;varying float distanceFade;void main(){vec3 p=position;p.y=mod(p.y-clock*mix(13.,1.6,snow),18.)+tip*mix(1.,.12,snow);p.x=mod(p.x+15.+clock*.55,80.)-15.+sin(clock+position.z)*.8*snow;vec4 eye=modelViewMatrix*vec4(p+origin,1.);distanceFade=clamp(1.-length(eye.xyz)/65.,0.,1.);gl_Position=projectionMatrix*eye;}`,fragmentShader:`uniform float night;uniform float snow;varying float distanceFade;void main(){gl_FragColor=vec4(mix(mix(vec3(.72,.82,.87),vec3(.40,.55,.65),night),vec3(1.),snow),distanceFade*mix(.20,.8,snow));}`});const exteriorRain=new T.LineSegments(rainGeometry,rainMaterial);exteriorRain.frustumCulled=false;scene.add(exteriorRain);
  const headlights=[-1,1].map(side=>{const lamp=new T.SpotLight(0xffedcf,0,95,.30,.65,1.7);lamp.castShadow=false;scene.add(lamp,lamp.target);return {lamp,side};});
  const sunVector=new T.Vector3(),sunAim=new T.Vector3();
  const projected=(position)=>{const p=position.clone().project(camera);return {x:(p.x+1)/2,y:(1-p.y)/2,visible:p.z>-1&&p.z<1&&Math.abs(p.x)<1.5};};
  const movingTraffic=createTrafficScene(T,scene);
  const atmosphere=createAtmosphere(T,renderer,scene,{comparison});
  const assetLoader=new T.TextureLoader();
  const foliageArt=assetLoader.load('./art/oak-foliage-v1.png');foliageArt.colorSpace=T.SRGBColorSpace;
  const asphaltArt=assetLoader.load('./art/asphalt-v1.png',()=>{if(!disposed)paint(mode,surface);});asphaltArt.colorSpace=T.SRGBColorSpace;asphaltArt.wrapS=asphaltArt.wrapT=T.RepeatWrapping;asphaltArt.repeat.set(38,2.4);asphaltArt.anisotropy=4;
  const gravelArt=assetLoader.load('./art/gravel-v1.png');gravelArt.colorSpace=T.SRGBColorSpace;gravelArt.wrapS=gravelArt.wrapT=T.RepeatWrapping;gravelArt.repeat.set(24,24);gravelArt.anisotropy=4;
  const wildlifeArt={},mirroredWildlifeArt={};for(const species of ['squirrel','opossum','raccoon']){const texture=assetLoader.load(`./art/${species}-running-v1.png`,()=>{if(!disposed)applyWildlifeArt();});texture.colorSpace=T.SRGBColorSpace;wildlifeArt[species]=texture;}
  const mat=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness});
  const snow=mat(0xe8f1ee),tarmac=mat(0x7f989f),trunk=mat(0x746f61),pine=mat(0x527770),orange=mat(0xdf7837),white=mat(0xf5f5df),rubber=mat(0x202d31);
  function box(w,h,d,material,parent=scene,x=0,y=0,z=0){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  const groundMaterial=new T.MeshStandardMaterial({roughness:.65});
  const ground=new T.Mesh(new T.PlaneGeometry(2000,2000),groundMaterial);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  let seed=43; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const surfaceCanvas=document.createElement('canvas'); surfaceCanvas.width=2048;surfaceCanvas.height=1708;
  const ctx=surfaceCanvas.getContext('2d'); const texture=new T.CanvasTexture(surfaceCanvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const baseCanvas=document.createElement('canvas');baseCanvas.width=512;baseCanvas.height=512;
  const baseCtx=baseCanvas.getContext('2d'),baseTexture=new T.CanvasTexture(baseCanvas);baseTexture.colorSpace=T.SRGBColorSpace;baseTexture.wrapS=baseTexture.wrapT=T.RepeatWrapping;baseTexture.repeat.set(200,200);groundMaterial.map=baseTexture;
  const pad=new T.Mesh(new T.PlaneGeometry(180,150),new T.MeshStandardMaterial({map:texture,roughness:.5}));pad.rotation.x=-Math.PI/2;pad.position.y=.025;pad.receiveShadow=true;scene.add(pad);
  const gravelCanvas=document.createElement('canvas');gravelCanvas.width=1024;gravelCanvas.height=1024;const gc=gravelCanvas.getContext('2d');gc.fillStyle='#af9877';gc.fillRect(0,0,1024,1024);
  for(let i=0;i<16000;i++){gc.fillStyle=i%2?'#6b60432a':'#efe1bc33';gc.fillRect(rand()*1024,rand()*1024,rand()*5+1,rand()*4+1);}
  gc.strokeStyle='#e6d7ad';gc.lineWidth=3;gc.setLineDash([12,16]);gc.strokeRect(100,100,824,824);gc.setLineDash([]);gc.fillStyle='#f6e7c7';gc.font='bold 27px sans-serif';gc.textAlign='center';gc.fillText('GRAVEL / LOW RANGE GATES',512,140);
  const gravelTexture=new T.CanvasTexture(gravelCanvas);gravelTexture.colorSpace=T.SRGBColorSpace;
  const gravel=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({map:gravelArt,roughness:1}));gravel.rotation.x=-Math.PI/2;gravel.position.set(OFFROAD.x,.035,0);gravel.receiveShadow=true;scene.add(gravel);
  const mountainGeo=new T.PlaneGeometry(190,120,95,60);mountainGeo.rotateX(-Math.PI/2);mountainGeo.translate(335,0,0);
  const verts=mountainGeo.attributes.position,colors=[];
  for(let i=0;i<verts.count;i++){const x=verts.getX(i),z=verts.getZ(i);verts.setY(i,heightAt(x,-z)+.045);const color=new T.Color(Math.abs(z)<7?0xb49a72:0x88906c);colors.push(color.r,color.g,color.b);}
  mountainGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));mountainGeo.computeVertexNormals();
  const mountain=new T.Mesh(mountainGeo,new T.MeshStandardMaterial({vertexColors:true,map:gravelArt,roughness:1}));mountain.receiveShadow=true;scene.add(mountain);
  const mountainLines=new T.Group();scene.add(mountainLines);
  for(const y of [-7,7]){const points=[];for(let x=240;x<=430;x+=2)points.push(new T.Vector3(x,heightAt(x,y)+.1,-y));mountainLines.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xe9d9ac})));}
  function point(x,y){return [(x+90)/180*2048,(75-y)/150*1708];}
  function path(points){ctx.beginPath();points.forEach((p,i)=>{const a=point(...p);i?ctx.lineTo(...a):ctx.moveTo(...a);});}
  function pavementWear(surface){
    seed=917;
    const frozen=surface!=='dry';
    for(let i=0;i<62;i++){
      const x=rand()*2048,y=rand()*1708,r=22+rand()*118;
      const shade=frozen
        ? (i%3===0?'rgba(227,245,251,.20)':'rgba(50,85,99,.12)')
        : (i%3===0?'rgba(195,190,174,.10)':'rgba(19,25,26,.16)');
      const fade=ctx.createRadialGradient(x,y,0,x,y,r);
      fade.addColorStop(0,shade);
      fade.addColorStop(1,'transparent');
      ctx.fillStyle=fade;
      ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    if(frozen)return;
    for(let i=0;i<26;i++){
      let x=rand()*2048,y=rand()*1708;
      ctx.beginPath();
      ctx.moveTo(x,y);
      for(let step=0;step<5;step++){
        x+=7+rand()*13;
        y+=(rand()-.5)*22;
        ctx.lineTo(x,y);
      }
      ctx.lineWidth=1.4;
      ctx.strokeStyle='rgba(15,19,20,.30)';
      ctx.stroke();
    }
  }
  function paint(mode,surface) {
    ctx.fillStyle=surface==='dry'?'#526269':surface==='ice'?'#789ba9':'#91a9af';ctx.fillRect(0,0,2048,1708);
    if(surface==='dry'&&asphaltArt.image){const pattern=ctx.createPattern(asphaltArt.image,'repeat');pattern.setTransform(new DOMMatrix().scale(128/asphaltArt.image.width));ctx.fillStyle=pattern;ctx.fillRect(0,0,2048,1708);}
    seed=43;
    for(let i=0;i<(surface==='dry'&&asphaltArt.image?0:38000);i++){const a=rand();ctx.fillStyle=a>.5?'#f1f9f910':'#1f465519';ctx.fillRect(rand()*2048,rand()*1708,rand()*8+1,rand()*2+1);}
    pavementWear(surface);
    if(mode==='home') {
      path(ROUTE);ctx.strokeStyle=surface==='dry'?'#6b7b7c':'#8fa9af';ctx.lineWidth=12/180*2048;ctx.lineJoin='round';ctx.stroke();
      path(ROUTE);ctx.strokeStyle='#f8f8eaa8';ctx.lineWidth=.18/180*2048;ctx.setLineDash([13,12]);ctx.stroke();ctx.setLineDash([]);
      const p=point(51,19);ctx.fillStyle='#f2ba3f55';ctx.fillRect(p[0]-50,p[1]-50,100,100);ctx.strokeStyle='#efbd4f';ctx.lineWidth=4;ctx.strokeRect(p[0]-50,p[1]-50,100,100);
    } else if(mode==='grip') {
      // Parking bays leave the center open for continuous circles and slides.
      ctx.strokeStyle=surface==='dry'?'#e7e5cf99':'#faf7df88';ctx.lineWidth=2.5;
      for(const side of [-1,1]){
        path([[-70,side*43],[70,side*43]]);ctx.stroke();
        for(let x=-70;x<=70;x+=3.5){path([[x,side*43],[x,side*50]]);ctx.stroke();}
      }
      for(const side of [-1,1]){
        path([[side*69,-33],[side*69,33]]);ctx.stroke();
        for(let y=-33;y<=33;y+=3.5){path([[side*69,y],[side*77,y]]);ctx.stroke();}
      }

      const p=point(10,0);[10,20,32].forEach(r=>{ctx.beginPath();ctx.ellipse(...p,r/180*2048,r/150*1708,0,0,Math.PI*2);ctx.strokeStyle='#fbfbecb0';ctx.lineWidth=3;ctx.stroke();});
      const p2=point(10,-.5);ctx.fillStyle='#f7f6e6';ctx.font='600 22px sans-serif';ctx.textAlign='center';ctx.fillText('FIND YOUR GRIP',p2[0],p2[1]);
    } else {
      for(const y of [-5,5]){path([[-25,y],[65,y]]);ctx.strokeStyle='#fffceb9c';ctx.lineWidth=3;ctx.stroke();}
      path([[-25,0],[65,0]]);ctx.setLineDash([14,20]);ctx.strokeStyle='#fffcebaa';ctx.stroke();ctx.setLineDash([]);
      const p=point(36,0);ctx.fillStyle='#e8b34544';ctx.fillRect(p[0],p[1]-55,160,110);
    }
    baseCtx.fillStyle=surface==='dry'?'#526269':surface==='ice'?'#789ba9':'#91a9af';baseCtx.fillRect(0,0,512,512);if(surface==='dry'&&asphaltArt.image)baseCtx.drawImage(asphaltArt.image,0,0,512,512);
    seed=43;for(let i=0;i<1500;i++){baseCtx.fillStyle=i%2?'#f1f9f910':'#1f465519';baseCtx.fillRect(rand()*512,rand()*512,rand()*4+1,rand()*2+1);}baseTexture.needsUpdate=true;groundMaterial.roughness=surface==='ice'?.25:.65;
    texture.needsUpdate=true;
    pad.material.roughness=surface==='ice'?.25:.65;
  }
  const banks=[],trees=[];
  let biome=DEFAULT_BIOME;
  function setBiome(id){
    biome=id;
    const appearance=practiceBiome(biome,surface);
    snow.color.setHex(appearance.banks);
    pine.color.setHex(appearance.trees);
    trunk.color.setHex(appearance.trunks);
    for(const tree of trees){
      tree.userData.biomeHidden=appearance.treeScale===0;
      tree.scale.setScalar(appearance.treeScale||1);
    }
    for(const bank of banks)bank.scale.y=bank.userData.initialHeight*(biome==='desert'&&surface==='dry'?1.7:1);
  }
  // Low terrain features frame the practice pad.
  for(let i=0;i<100;i++){
    const side=i%4; const x=side<2?(rand()-.5)*190:(side===2?-93:93);const z=side<2?(side===0?-78:78):(rand()-.5)*160;
    const m=new T.Mesh(new T.SphereGeometry(1,7,5),snow);m.position.set(x,rand()*.4,z);m.scale.set(2+rand()*5,.8+rand()*1.5,2+rand()*4);m.receiveShadow=true;m.userData.initialHeight=m.scale.y;banks.push(m);scene.add(m);
  }
  for(let i=0;i<(comparison?24:95);i++) {
    const angle=rand()*Math.PI*2, radius=107+rand()*70;
    const tree=new T.Group();tree.position.set(Math.cos(angle)*radius,0,Math.sin(angle)*radius*.9);const h=4+rand()*8;
    box(.5,h*.35,.5,trunk,tree,0,h*.17,0);
    for(let j=0;j<3;j++){
      const cone=new T.Mesh(new T.ConeGeometry(h*(.27-j*.055),h*.55,7),j%2?pine:snow);cone.position.y=h*(.38+j*.19);cone.castShadow=true;tree.add(cone);
      if(j===0){const lower=new T.Mesh(new T.ConeGeometry(h*.275,h*.45,7),pine);lower.position.y=h*.31;lower.castShadow=true;tree.add(lower);}
    }
    if(!(tree.position.x>105&&tree.position.x<445&&Math.abs(tree.position.z)<75)){trees.push(tree);scene.add(tree);}
  }
  const cones=new T.Group();scene.add(cones);
  function cone(x,y){const group=new T.Group();group.position.set(x,.05,-y);box(.8,.09,.8,rubber,group,0,.045,0);const c=new T.Mesh(new T.ConeGeometry(.31,.95,12),orange);c.position.y=.54;c.castShadow=true;group.add(c);const band=new T.Mesh(new T.CylinderGeometry(.12,.18,.18,12),white);band.position.y=.69;group.add(band);cones.add(group);}
  // Modest parking-lot lighting gives scale without obstructing the practice pad.
  for(const x of [-81,81])for(const y of [-54,0,54]){
    const pole=new T.Group();pole.userData.lotFixture=true;pole.position.set(x,0,-y);box(.16,6,.16,trunk,pole,0,3,0);box(1.8,.12,.55,rubber,pole,.65,6,0);box(.75,.06,.4,white,pole,.8,5.92,0);scene.add(pole);
  }
  const gates=new T.Group();scene.add(gates);
  const gateMeshes=[];
  function setCourse(mode){
    while(cones.children.length){const child=cones.children[0];child.traverse(o=>{if(o.geometry)o.geometry.dispose();});cones.remove(child);}
    while(gates.children.length){const child=gates.children[0];child.geometry.dispose();child.material.dispose();gates.remove(child);}gateMeshes.length=0;
    // Flat off-road practice: broad circle and narrow slalom gates.
    for(let i=0;i<8;i++)cone(180+42*Math.cos(i*Math.PI/4),42*Math.sin(i*Math.PI/4));
    for(let i=0;i<5;i++){const x=145+i*13,y=-25+(i%2)*10;cone(x,y-2.3);cone(x,y+2.3);}
    if(mode==='home'){
      ROUTE.forEach((p,i)=>{if(i===0)return;const prev=ROUTE[i-1],dx=p[0]-prev[0],dy=p[1]-prev[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
        cone(p[0]+nx*5,p[1]+ny*5);cone(p[0]-nx*5,p[1]-ny*5);
        const mesh=new T.Mesh(new T.TorusGeometry(4.6,.08,5,32,Math.PI),new T.MeshBasicMaterial({color:0xf5c75b,transparent:true,opacity:.65}));mesh.rotation.y=Math.atan2(-dy,dx)+Math.PI/2;mesh.position.set(p[0],.12,-p[1]);gates.add(mesh);gateMeshes.push(mesh);
      });
    }else if(mode==='grip'){cone(10,0);[0,1,2,3,4,5,6,7].forEach(i=>cone(10+35*Math.cos(i*Math.PI/4),35*Math.sin(i*Math.PI/4)));}
    else{[-20,0,20,40,60].forEach(x=>{cone(x,6);cone(x,-6);});}
  }
  const lessonMarkers=new T.Group();scene.add(lessonMarkers);
  function setLesson(definition=null){
    lessonMarkers.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});lessonMarkers.clear();
    if(!definition)return;
    const target=definition.target,points=definition.path.map(([x,y])=>new T.Vector3(x,.09,-y));
    const route=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineDashedMaterial({color:0xe5b52c,dashSize:1,gapSize:.7}));route.computeLineDistances();lessonMarkers.add(route);
    if(target.type==='gate'){
      for(const side of [-1,1])box(.35,1.6,.35,new T.MeshStandardMaterial({color:0xdba52b}),lessonMarkers,target.x,.8,-target.y+side*4);
    }else{
      const w=target.type==='bay'?8:28,h=target.type==='bay'?6:10;
      const bay=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0xf2bc37,transparent:true,opacity:.3}));bay.rotation.x=-Math.PI/2;bay.position.set(target.x,.08,-target.y);lessonMarkers.add(bay);
      const corners=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2],[-w/2,-h/2]].map(([x,y])=>new T.Vector3(x+target.x,.1,y-target.y));lessonMarkers.add(new T.Line(new T.BufferGeometry().setFromPoints(corners),new T.LineBasicMaterial({color:0xe6ad2c})));
    }
  }
  const vehicle=new T.Group();scene.add(vehicle);let frontWheels=[],lampMaterials=null;
  function rounded(w,h,d,r,material,parent,x,y,z){const shape=new T.Shape();shape.moveTo(-w/2+r,-d/2);shape.lineTo(w/2-r,-d/2);shape.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);shape.lineTo(w/2,d/2-r);shape.quadraticCurveTo(w/2,d/2,w/2-r,d/2);shape.lineTo(-w/2+r,d/2);shape.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);shape.lineTo(-w/2,-d/2+r);shape.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2,steps:1});geo.rotateX(-Math.PI/2);const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  function setCar(key) {
    vehicle.traverse(o=>o.userData.ownedTextures?.forEach(t=>t.dispose()));
    vehicle.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material && ![rubber,white].includes(o.material))o.material.dispose();});vehicle.clear();frontWheels=[];
    const car=CARS[key],L=car.length,W=car.width,high=key==='pickup'?.38:key==='crossover'?.3:0;
    const body=new T.MeshPhysicalMaterial({color:key==='pickup'?0x526e62:car.color,roughness:.28,metalness:.38,clearcoat:1,clearcoatRoughness:.18,envMapIntensity:.9}),glass=new T.MeshPhysicalMaterial({color:0x263f4d,roughness:.20,metalness:.08,clearcoat:.5,envMapIntensity:.8}),metal=new T.MeshStandardMaterial({color:0xc2cfcd,roughness:.25,metalness:.85}),light=mat(0xfff2c3,.25),red=mat(0xb52620,.4);lampMaterials={head:light,tail:red};
    if(key==='pickup'){const model=createPickupModel(T,{car,body,glass,metal,rubber,light,red,white,comparison});vehicle.add(model.group);frontWheels.push(...model.frontWheels);return;
    }else{
      rounded(L,.58,W,.25,body,vehicle,0,.43,0);
      rounded(L*.53,.61+high,W*.84,.24,glass,vehicle,-L*.08,.98,0);
      rounded(L*.37,.08,W*.78,.15,body,vehicle,-L*.12,1.56+high,0);
      for(const z of [-W*.43,W*.43]){box(.09,.55+high,.06,body,vehicle,-.22,1.27+high*.5,z);box(.28,.12,.14,body,vehicle,L*.19,1.08,z*1.2);}
    }
    if(key!=='pickup')box(.08,.16,W*.5,rubber,vehicle,L/2+.04,.62,0);
    if(key!=='pickup')for(const side of [-1,1]){box(.12,.16,.4,light,vehicle,L/2+.06,.89,side*W*.31);box(.1,.16,.36,red,vehicle,-L/2-.06,.84,side*W*.34);}
    for(const x of [-car.wheelbase/2,car.wheelbase/2])for(const z of [-W*.5,W*.5]){
      const pivot=new T.Group();pivot.position.set(x,.47,z);vehicle.add(pivot);
      const tire=new T.Mesh(new T.CylinderGeometry(key==='pickup'?.46:.39,key==='pickup'?.46:.39,key==='pickup'?.31:.25,24),rubber);tire.rotation.x=Math.PI/2;tire.castShadow=true;pivot.add(tire);
      const rim=new T.Mesh(new T.CylinderGeometry(key==='pickup'?.28:.25,key==='pickup'?.28:.25,key==='pickup'?.32:.262,16),metal);rim.rotation.x=Math.PI/2;pivot.add(rim);
      for(let k=0;k<5;k++){const spoke=box(.045,.39,.27,rubber,pivot);spoke.rotation.z=k*Math.PI/5;}
      if(x>0){frontWheels.push(pivot);
        if(comparison){const direction=box(.65,.045,.11,new T.MeshBasicMaterial({color:0xf5bb28,depthTest:false,depthWrite:false}),pivot,.45,.42,0);direction.castShadow=false;direction.renderOrder=20;}
      }
    }
    if(key==='crossover'){for(const z of [-.59,.59])box(1.55,.08,.06,metal,vehicle,-.25,1.83,z);}
  }
  const hazardWorld=new T.Group();scene.add(hazardWorld);let nightRoad=null,oncomingCar=null,oncomingHead=null,leadCar=null,tailLights=[],waterMesh=null,fallingTree=null,roadDebris=null,crossingAnimal=null,signalCue=null,wildlifeRoad=null;
  function applyWildlifeArt(){
    if(!crossingAnimal)return;
    const {species,direction,walkers}=crossingAnimal.userData;
    const walker=walkers[species];
    for(const {model} of Object.values(walkers))model.visible=model===walker?.model;
    const sprite=crossingAnimal.userData.sprite;
    if(sprite)sprite.visible=!walker;
    crossingAnimal.userData.fallback.visible=!walker&&!sprite;
    if(walker){
      walker.model.rotation.y=direction>0?Math.PI:0;
      return;
    }
    const texture=wildlifeArt[species];
    if(!texture?.image)return;
    let map=texture;
    if(direction>0){
      if(!mirroredWildlifeArt[species]){
        const mirrored=texture.clone();
        mirrored.repeat.x=-1;mirrored.offset.x=1;mirrored.needsUpdate=true;
        mirroredWildlifeArt[species]=mirrored;
      }
      map=mirroredWildlifeArt[species];
    }
    let animal=sprite;
    if(!animal){
      animal=new T.Sprite(new T.SpriteMaterial({map,transparent:true,alphaTest:.06,depthWrite:false}));
      animal.center.set(.5,0);animal.position.y=.02;
      crossingAnimal.add(animal);crossingAnimal.userData.sprite=animal;
    }else animal.material.map=map;
    crossingAnimal.userData.fallback.visible=false;
    const width=species==='squirrel'?1.05:1.25;
    animal.scale.set(width,width*texture.image.height/texture.image.width,1);

  }
  function hazardCue(text,color){
    const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#152f35';x.beginPath();x.roundRect(4,4,504,96,18);x.fill();x.fillStyle=color;x.fillRect(18,20,10,64);x.font='700 42px sans-serif';x.textAlign='center';x.fillStyle='#fff8e4';x.fillText(text,270,66);x.fillStyle=color;x.beginPath();x.moveTo(242,100);x.lineTo(270,126);x.lineTo(298,100);x.fill();
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const cue=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false,sizeAttenuation:false}));cue.scale.set(.30,.075,1);cue.renderOrder=30;hazardWorld.add(cue);return cue;
  }
  function addResidentialStreet(h,positions,setback){
    hazardPbr=createRenderMaterials(T);const p=hazardPbr;
    const palette={brick:p.brickWall,roof:p.roof,bricks:p.bricks,roofs:p.roofs,trim:mat(0xd6d1bf),garage:mat(0xb5b6ab),seam:mat(0x777d76),door:mat(0x3a4b48),metal:p.metal,glass:p.glass,sill:mat(0xb7b2a2),concrete:mat(0xb8bbaf),foundation:mat(0x898d83),post:mat(0x4b514a),mailbox:mat(0x34433e),hedge:mat(0x526447)};
    for(const side of [-1,1]){const houses=positions.map((x,i)=>({x,y:side*setback,length:18,width:13,height:i%3===0?5.4:3.2,seed:i}));hazardWorld.add(createResidentialGroup(T,houses,palette,{front:-side,roadY:0,roadHalf:h.kind==='neighborhood'?4:4.5}));}
  }
  let hazardPbr=null;
  function makeRoadObject(object,elevation){
    const group=new T.Group();group.position.set(object.x,elevation,-object.y);
    if(object.type==='pothole'){
      const rim=new T.Mesh(new T.CircleGeometry(1,11),mat(0x1d2527));
      rim.rotation.x=-Math.PI/2;rim.scale.set(object.halfX*1.2,object.halfY*1.2,1);rim.position.y=.014;group.add(rim);
      const base=new T.Mesh(new T.CircleGeometry(1,9),mat(0x0b1215));
      base.rotation.x=-Math.PI/2;base.scale.set(object.halfX,object.halfY,1);base.position.y=.02;group.add(base);
    }else if(object.type==='construction'){
      const orange=mat(0xdb622a),white=mat(0xf8e7bc);
      for(const z of [-.5,.5]){
        const cone=new T.Mesh(new T.ConeGeometry(.3,.84,12),orange);cone.rotation.z=Math.PI*.42;cone.position.set(.05,.25,z);group.add(cone);
        box(.26,.10,.31,white,group,.13,.25,z);
      }
      box(1.45,.12,.27,mat(0xa58768),group,-.35,.12,.08);
    }else{
      const darkRubber=mat(0x252d31),cardboard=mat(0xa97a51);
      const tireChunk=new T.Mesh(new T.TorusGeometry(.36,.13,9,20,Math.PI*1.45),darkRubber);
      tireChunk.rotation.set(Math.PI/2,.1,.75);tireChunk.position.set(-.12,.14,-.3);group.add(tireChunk);
      box(.58,.35,.49,cardboard,group,.28,.18,.38).rotation.y=.36;
    }
    return group;
  }
  let freeRoadObject=null,freeRoadMesh=null;
  function setFreeRoadObject(object){
    if(object===freeRoadObject)return;
    if(freeRoadMesh){
      scene.remove(freeRoadMesh);
      const materials=new Set();
      freeRoadMesh.traverse(mesh=>{mesh.geometry?.dispose();if(mesh.material)materials.add(mesh.material);});
      materials.forEach(material=>material.dispose());
    }
    freeRoadObject=object;
    freeRoadMesh=object?makeRoadObject(object,heightAt(object.x,object.y)+.035):null;
    if(freeRoadMesh)scene.add(freeRoadMesh);
  }
  const wildlifeRoadPeriod=192;
  function buildWildlifeRoad(){
    const group=new T.Group();
    const length=wildlifeRoadPeriod*3;
    let seed=712;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function strip(width,y,z,material,map,scale=4){
      const geometry=new T.PlaneGeometry(length,width);
      if(map){
        const uv=geometry.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length/(scale*map.repeat.x),uv.getY(i)*width/(scale*map.repeat.y));
      }
      const mesh=new T.Mesh(geometry,material);
      mesh.rotation.x=-Math.PI/2;
      mesh.position.set(25,y,z);
      mesh.receiveShadow=true;
      group.add(mesh);
    }
    const asphalt=new T.MeshStandardMaterial({color:0x929392,map:asphaltArt,bumpMap:asphaltArt,bumpScale:.014,roughness:.95});
    const shoulder=new T.MeshStandardMaterial({color:0x9a8970,map:gravelArt,roughness:1});
    const grass=new T.MeshStandardMaterial({color:0x748357,map:gravelArt,roughness:1});
    strip(132,.045,0,grass,gravelArt,12);
    strip(15.2,.075,0,shoulder,gravelArt);
    strip(12,.11,0,asphalt,asphaltArt);
    for(const side of [-1,1]){
      strip(.105,.116,side*5.55,mat(0xd2cec0));
      strip(.09,.117,side*.12,mat(0xd9ad50));
      // Seal-coated wheel paths are broad and subdued at driver height.
      strip(.55,.114,side*1.8,new T.MeshStandardMaterial({color:0x292d2b,transparent:true,opacity:.09,depthWrite:false,roughness:1}));
      strip(.55,.114,side*3.6,new T.MeshStandardMaterial({color:0x292d2b,transparent:true,opacity:.09,depthWrite:false,roughness:1}));
    }
    const treeTrunks=[],treeCrowns=[],brush=[];
    const transform=new T.Object3D();
    function instanceList(geometry,material,placements,shadow){
      const mesh=new T.InstancedMesh(geometry,material,placements.length);
      const tint=new T.Color();
      placements.forEach(([x,y,z,sx,sy,angle,shade],i)=>{
        transform.position.set(x,y,z);
        transform.scale.set(sx,sy,sx);
        transform.rotation.y=angle;
        transform.updateMatrix();
        mesh.setMatrixAt(i,transform.matrix);
        mesh.setColorAt(i,tint.setRGB(shade,shade,shade));
      });
      mesh.castShadow=shadow;
      group.add(mesh);
    }
    for(const side of [-1,1]){
      for(let i=0;i<38;i++){
        const x=25-wildlifeRoadPeriod/2+(i+.15+random()*.7)*wildlifeRoadPeriod/38;
        const z=side*(i%2===0?14+random()*9:29+random()*29);
        const height=5+random()*7;
        const shade=.74+random()*.26;
        const rotation=random()*Math.PI;
        for(const tile of [-wildlifeRoadPeriod,0,wildlifeRoadPeriod]){
          treeTrunks.push([x+tile,height*.25,z,height*.023,height*.52,rotation,shade]);
          for(let k=0;k<3;k++)treeCrowns.push([x+tile,height*.68,z,height*.82,height*.74,rotation+k*Math.PI/3,shade]);
        }
      }
      for(let i=0;i<43;i++){
        const x=25-wildlifeRoadPeriod/2+(i+random())*wildlifeRoadPeriod/43;
        const z=side*(10.4+random()*7);
        const width=.7+random()*2.25;
        const shade=.6+random()*.4;
        const rotation=random()*Math.PI;
        for(const tile of [-wildlifeRoadPeriod,0,wildlifeRoadPeriod])brush.push([x+tile,width*.23,z,width,width*.42,rotation,shade]);
      }
    }
    const foliage=new T.MeshStandardMaterial({color:0xb3bf91,map:foliageArt,alphaTest:.45,side:T.DoubleSide,roughness:1});
    instanceList(new T.CylinderGeometry(.6,1,1,7),mat(0x5d4a3c),treeTrunks,true);
    instanceList(new T.PlaneGeometry(1,1),foliage,treeCrowns,true);
    instanceList(new T.IcosahedronGeometry(.5,1),mat(0x68794b),brush,false);
    return group;
  }

  function setHazard(h){
    const oldGeometry=new Set(),oldMaterials=new Set(),oldMaps=new Set();hazardWorld.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)oldGeometry.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){oldMaterials.add(m);if(m.map&&![asphaltArt,gravelArt,foliageArt,...Object.values(wildlifeArt),...Object.values(mirroredWildlifeArt)].includes(m.map))oldMaps.add(m.map);}});oldGeometry.forEach(g=>g.dispose());oldMaterials.forEach(m=>m.dispose());oldMaps.forEach(t=>t.dispose());hazardWorld.clear();hazardPbr?.dispose();hazardPbr=null;leadCar=null;nightRoad=null;oncomingCar=null;oncomingHead=null;tailLights=[];waterMesh=null;fallingTree=null;roadDebris=null;crossingAnimal=null;signalCue=null;wildlifeRoad=null;
    if(!h)return;
    const wet=hasRain(h);
    const asphalt=new T.MeshStandardMaterial({color:wet?0x778892:0xa5a39e,map:asphaltArt,bumpMap:asphaltArt,bumpScale:wet?.009:.016,roughness:wet?.19:.92,metalness:wet?.22:0});
    if(h.kind==='night')nightRoad=asphalt;
    const mark=mat(0xf5ead0),edge=mat(0xe8dfc4),post=mat(0x24383d);
    const verge=new T.MeshStandardMaterial({color:wet?0x718074:0x879072,map:gravelArt,roughness:1});
    if(h.kind==='wildlife'){
      wildlifeRoad=buildWildlifeRoad();
      hazardWorld.add(wildlifeRoad);
    }else{
      const roadLength=190;
      const width=h.kind==='neighborhood'?8:visibilityLessons.includes(h.kind)?9:12;
      box(roadLength,.08,width,asphalt,hazardWorld,25,.07,0);
      if(h.kind!=='neighborhood'){
        const gravelShoulder=new T.MeshStandardMaterial({color:wet?0x7d7770:0xa29a87,map:gravelArt,roughness:1});
        for(const side of [-1,1])box(roadLength,.034,1.5,gravelShoulder,hazardWorld,25,.069,side*(width/2+.73));
      }
      for(const z of [-10.5,10.5])box(roadLength,.12,9,verge,hazardWorld,25,.02,z);
      for(const z of h.kind==='neighborhood'?[-3.8,3.8]:visibilityLessons.includes(h.kind)?[-3.6,3.6]:[-5.4,5.4])box(roadLength,.018,.12,edge,hazardWorld,25,.125,z);
      for(let x=-65;x<115;x+=6)box(3,.02,.12,mark,hazardWorld,x,.13,0);
      for(let x=-55;x<105;x+=12)for(const z of [-6.4,6.4]){box(.1,.9,.1,post,hazardWorld,x,.5,z);box(.13,.18,.13,mark,hazardWorld,x,.9,z);}
    }
    if(visibilityLessons.includes(h.kind)){
      const bark=mat(0x655c4b),leaf=new T.MeshStandardMaterial({color:0x819377,map:foliageArt,alphaTest:.4,side:T.DoubleSide,roughness:1}),trunkGeo=new T.CylinderGeometry(.13,.22,4,9),crownGeo=new T.PlaneGeometry(2,2);
      for(let i=0;i<26;i++){const x=-62+i*7.2,side=i%2?1:-1,z=side*(12+(i%4)*2);const tree=new T.Group();tree.position.set(x,0,z);hazardWorld.add(tree);const trunk=new T.Mesh(trunkGeo,bark);trunk.position.y=2;trunk.castShadow=true;tree.add(trunk);for(let k=0;k<3;k++){const crown=new T.Mesh(crownGeo,leaf);crown.position.set(Math.sin(i+k)*1.3,4.5+k*.7,Math.cos(k*2)*.9);crown.scale.set(2.3,2,2.4);crown.rotation.y=k*Math.PI/3+Math.PI/2;crown.castShadow=true;tree.add(crown);}}
      addResidentialStreet(h,[-48,-23,3,29,56,82],21);
      for(let i=0;i<8;i++){const x=-55+i*24;box(.18,7,.18,post,hazardWorld,x,3.5,-7);box(.2,.2,2.4,post,hazardWorld,x,7,-5.9);box(.6,.15,.7,new T.MeshStandardMaterial({color:0xe7dcb9,emissive:0xffd398,emissiveIntensity:h.weather==='night'?2:0}),hazardWorld,x,6.9,-4.8);}
    }
    if(['rain','glare','night'].includes(h.kind)){box(20,.06,2.4,asphalt,hazardWorld,-19,.08,5.2);box(24,.06,4,asphalt,hazardWorld,-19,.08,8);for(const z of [6.2,9.8])box(24,.02,.12,mark,hazardWorld,-19,.13,z);const refuge=hazardCue('REFUGE · STOP CLEAR','#81c8b4');refuge.position.set(-16,2,9);if(h.kind==='rain'){
        const shape=new T.Shape();
        shape.moveTo(-5,-.55);shape.bezierCurveTo(-4.1,-1.15,-1.4,-.50,.6,-.92);
        shape.bezierCurveTo(2.4,-1.22,5.0,-.84,5.15,-.2);shape.bezierCurveTo(4.7,.46,3.4,.75,1.2,.82);
        shape.bezierCurveTo(-1.8,.52,-3.3,1.14,-5.0,.22);shape.closePath();
        const pool=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshPhysicalMaterial({
          color:0x506573,roughness:.14,metalness:.25,clearcoat:.7,transparent:true,opacity:.58,depthWrite:false,
        }));
        pool.rotation.x=-Math.PI/2;pool.position.set(-16.5,.116,2);hazardWorld.add(pool);
      }}
    if(visibilityLessons.includes(h.kind)){
      box(.5,6,.5,post,hazardWorld,38,3,-5.6);box(.35,.35,6.2,post,hazardWorld,38,6,-2.6);
      box(.42,2.2,.92,post,hazardWorld,37.8,5.0,2);
      for(let i=0;i<3;i++){const lens=new T.Mesh(new T.SphereGeometry(.3,20,12),new T.MeshBasicMaterial({color:i===0?0xff3d2e:i===1?0x665833:0x264e42}));lens.position.set(37.55,5.7-i*.68,2);hazardWorld.add(lens);}
      signalCue=hazardCue('RED SIGNAL','#ff6550');signalCue.position.set(37.4,7.2,2);
      box(.3,.025,5.1,mark,hazardWorld,STOP_LINE,.14,2.7);
      const paint=new T.MeshPhysicalMaterial({color:0x597e8a,roughness:.28,metalness:.3,clearcoat:1}),glass=new T.MeshPhysicalMaterial({color:0x233d49,roughness:.22,metalness:.08,side:T.DoubleSide}),tail=new T.MeshStandardMaterial({color:0xe94832,emissive:0xff1608,emissiveIntensity:2});
      tailLights=[tail];leadCar=createTrafficCar(T,{length:4.4,width:1.9,seed:0,heading:0},{paint,glass,metal:mat(0xb6c2bc,.3),tire:mat(0x17272b),trim:post,head:mark,tail,plate:mark});hazardWorld.add(leadCar);leadCar.position.z=2;
      if(h.kind==='night'){
        oncomingHead=new T.MeshStandardMaterial({color:0xe9f1ff,emissive:0xdbe9ff,emissiveIntensity:3});
        oncomingCar=createTrafficCar(T,{length:4.4,width:1.9,seed:2,heading:Math.PI},{paint,glass,metal:mat(0xb6c2bc,.3),tire:mat(0x17272b),trim:post,head:oncomingHead,tail,plate:mark});
        oncomingCar.position.z=-2;
        hazardWorld.add(oncomingCar);
      }
    }else if(h.kind==='flood'){
      const rippleCanvas=document.createElement('canvas');
      rippleCanvas.width=rippleCanvas.height=128;
      const waves=rippleCanvas.getContext('2d'),image=waves.createImageData(128,128);
      for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        const a=x*Math.PI/64,b=y*Math.PI/64;
        const height=128+40*Math.sin(3*a+2*b+Math.sin(b))+26*Math.sin(a-5*b)+17*Math.sin(7*a+8*b);
        const index=(y*128+x)*4;
        image.data.fill(height,index,index+3);image.data[index+3]=255;
      }
      waves.putImageData(image,0,0);
      const waveMap=new T.CanvasTexture(rippleCanvas);
      waveMap.wrapS=waveMap.wrapT=T.RepeatWrapping;waveMap.repeat.set(9,4);
      waterMesh=new T.Mesh(new T.PlaneGeometry(60,18,40,16),new T.MeshPhysicalMaterial({
        color:0x536c5f,roughness:.24,metalness:.04,clearcoat:.58,clearcoatRoughness:.22,
        map:waveMap,bumpMap:waveMap,bumpScale:.035,transparent:true,opacity:h.depth>=12?.93:h.depth>=6?.78:.55,depthWrite:false,
      }));
      waterMesh.rotation.x=-Math.PI/2;waterMesh.position.set(30,.11+h.depth*.0254,0);hazardWorld.add(waterMesh);
      // Painted warning on the approach, with a roadside diamond ahead of the water.
      const sign=new T.Group();sign.position.set(-8,0,-6);hazardWorld.add(sign);box(.12,2.7,.12,post,sign,0,1.35,0);
      const face=box(.08,1.35,1.35,mat(0xeab736),sign,0,2.7,0);face.rotation.x=Math.PI/4;
      for(const z of [-2,2])box(.18,.03,2,mark,hazardWorld,-5,.15,z);
    }else if(h.kind==='neighborhood'){
      const curb=mat(0xb9bbae),window=mat(0x466775,.3),stone=mat(0x8f8d79),tire=mat(0x1d2c30);
      for(const z of [-5,5]){box(190,.14,1.8,curb,hazardWorld,25,.14,z);box(190,.25,.17,stone,hazardWorld,25,.12,z<0?-4.05:4.05);}
      addResidentialStreet(h,[-38,-13,12,37,62,87],17);
      PARKED_CARS.forEach((c,i)=>{const paint=new T.MeshPhysicalMaterial({color:[0x8bada6,0xb88c68,0x798fa6,0xb4b2a1][i%4],roughness:.28,metalness:.3,clearcoat:1}),glass=new T.MeshPhysicalMaterial({color:0x233d49,roughness:.22,metalness:.08,side:T.DoubleSide});const g=createTrafficCar(T,{...c,seed:i,heading:c.y>0?Math.PI:0},{paint,glass,metal:mat(0xbac5c2,.3),tire,trim:post,head:mark,tail:mat(0xa74435),plate:mark});g.position.set(c.x,.03,-c.y);hazardWorld.add(g);});
      box(.28,.025,7,mat(0xe6b13c),hazardWorld,64,.14,0);for(const z of [-3,3])box(.2,2,.2,mat(0xe6b13c),hazardWorld,64,1,z);
    }else{
      const bark=mat(0x6d5140),cut=mat(0xc3a076),leaf=mat(0x3e6756),fur=mat(0x98755c),dark=mat(0x182a2c);
      function branch(parent,length,radius,x,y,z,angle=0){const m=new T.Mesh(new T.CylinderGeometry(radius*.65,radius,length,9),bark);m.position.set(x,y,z);m.rotation.x=angle;m.castShadow=true;parent.add(m);return m;}
      function tuft(parent,x,y,z,size){const m=new T.Mesh(new T.IcosahedronGeometry(size,1),leaf);m.position.set(x,y,z);m.scale.set(1,.6,1);m.castShadow=true;parent.add(m);}
      if(h.kind==='tree'){
        fallingTree=new T.Group();fallingTree.position.set(OBSTACLE_X,0,-7);hazardWorld.add(fallingTree);branch(fallingTree,13,.37,0,6.5,0);
        for(let i=0;i<7;i++){branch(fallingTree,3,.09,(i%2?1:-1)*.6,6+i*.85,(i%3-1)*.6,.65);tuft(fallingTree,(i%2?1:-1)*1.4,7+i*.65,(i%3-1)*1.5,2);}
      }else if(h.kind==='road'){
        roadDebris=makeRoadObject(h.road,.112);hazardWorld.add(roadDebris);
      }else if(h.kind==='debris'){
        roadDebris=new T.Group();roadDebris.position.set(OBSTACLE_X,.15,2);hazardWorld.add(roadDebris);
        for(let i=0;i<9;i++){const m=branch(roadDebris,1.6+i%3,.08+(i%3)*.04,(i%3-1)*1.4,.15,(i%4-1.5)*.8,Math.PI/2);m.rotation.z=i*.8;if(i%2===0)tuft(roadDebris,(i%3-1)*1.4,.3,(i%4-1.5)*.8,.7);}
      }else{
        crossingAnimal=new T.Group();crossingAnimal.userData.species=h.wildlife.species;crossingAnimal.userData.direction=h.wildlife.direction;hazardWorld.add(crossingAnimal);
        const fallback=new T.Group();
        crossingAnimal.add(fallback);
        crossingAnimal.userData.fallback=fallback;
        const walkers=Object.fromEntries(['duck','armadillo'].map(species=>[species,createWalkingWildlife(T,species)]));
        crossingAnimal.userData.walkers=walkers;
        crossingAnimal.userData.duckFollowers=DUCK_LINE_OFFSETS.map(()=>{
          const follower=createWalkingWildlife(T,'duck');
          follower.model.visible=false;
          hazardWorld.add(follower.model);
          return follower;
        });
        for(const {model} of Object.values(walkers))crossingAnimal.add(model);
        function ellipsoid(x,y,z,a,b,c,material){const m=new T.Mesh(new T.SphereGeometry(1,12,8),material);m.position.set(x,y,z);m.scale.set(a,b,c);m.castShadow=true;fallback.add(m);return m;}
        ellipsoid(0,.32,0,.2,.25,.42,fur);ellipsoid(0,.53,.35,.18,.19,.19,fur);
        for(const x of [-.1,.1]){ellipsoid(x,.72,.3,.055,.12,.055,fur);ellipsoid(x*1.6,.57,.42,.025,.025,.025,dark);}
        ellipsoid(0,.48,.54,.05,.04,.04,dark);const tail=ellipsoid(0,.65,-.45,.19,.42,.22,fur);tail.rotation.x=-.5;
        for(const x of [-.15,.15])for(const z of [-.2,.2])ellipsoid(x,.11,z,.06,.1,.12,fur);
        applyWildlifeArt();
      }
    }
  }
  const impactBits=new T.Group();scene.add(impactBits);const fragments=[];
  for(let i=0;i<24;i++){const dust=i>7,material=new T.MeshBasicMaterial({color:dust?0xb6b7a1:0x445b58,transparent:true,opacity:0,depthWrite:false}),m=new T.Mesh(dust?new T.IcosahedronGeometry(.16+i%3*.05,0):new T.BoxGeometry(.09,.07,.12),material);impactBits.add(m);fragments.push(m);}impactBits.visible=false;
  const headingArrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),5,0xe7af26,1.25,.65);
  const travelArrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),6,0x078e9c,1.25,.65);scene.add(headingArrow,travelArrow);
  const ghost=new T.Group();const ghostBody=new T.Mesh(new T.BoxGeometry(3.9,.8,1.75),new T.MeshBasicMaterial({color:0xfbfff2,transparent:true,opacity:.18,wireframe:true}));ghostBody.position.y=.7;ghost.add(ghostBody);ghost.position.set(35,0,0);scene.add(ghost);
  const maxTracks=7000,positions=new Float32Array(maxTracks*6),trackGeo=new T.BufferGeometry();trackGeo.setAttribute('position',new T.BufferAttribute(positions,3));let count=0,lastTrack=null;
  const tracks=new T.LineSegments(trackGeo,new T.LineBasicMaterial({color:0x4e737a,transparent:true,opacity:.38}));tracks.frustumCulled=false;scene.add(tracks);
  function clearTracks(){count=0;lastTrack=null;trackGeo.setDrawRange(0,0);}
  const trainingObjects=scene.children.filter(o=>!o.isLight&&![vehicle,ghost,headingArrow,travelArrow,tracks,impactBits].includes(o));
  const worldScenery=createEnvironmentScenery(T,scene),streetLife=createStreetLifeScene(T,scene);
  const calmMotion=matchMedia('(prefers-reduced-motion: reduce)');let speedFov=0;
  let mode='grip',surface='snow',carKey='compact',focus=new T.Vector3(),initial=true;
  const exitMarkings=new T.Group();
  scene.add(exitMarkings);
  const exitPaint=new T.MeshBasicMaterial({color:0xfff1cf});
  const lotPaving=new T.MeshStandardMaterial({color:0x555954,roughness:1});
  box(23,.045,13,lotPaving,exitMarkings,-1,.135,-111);
  for(const x of [-10,-7,-4,5,8])box(.1,.012,4,exitPaint,exitMarkings,x,.166,-109);
  for(let x=-3.25;x<=3.25;x+=.5){
    const pose=subdivisionPose(x,129.7,0);
    box(.55,.014,.18,exitPaint,exitMarkings,x,.155,-pose.y).rotation.y=pose.heading;
  }
  for(let x=-3.25;x<=3.25;x+=.65){
    const pose=subdivisionPose(x,131,0);
    box(.3,.014,1.35,exitPaint,exitMarkings,x,.155,-pose.y).rotation.y=pose.heading;
  }
  exitMarkings.visible=false;
  const driveThroughSet=new T.Group();
  scene.add(driveThroughSet);
  const restaurantWall=new T.MeshStandardMaterial({color:0xbfaa87,roughness:.85});
  const restaurantTrim=new T.MeshStandardMaterial({color:0x9f3424,roughness:.7});
  const windowGlass=new T.MeshStandardMaterial({color:0x28404a,roughness:.28});
  // Sample the lane in road coordinates so the paint, actors, and window agree.
  for(let x=7;x<=44;x+=.5){
    const pose=subdivisionPose(x,PICKUP.y,0);
    box(.57,.055,6.9,lotPaving,driveThroughSet,x,.14,-pose.y).rotation.y=pose.heading;
    for(const side of (x<DRIVE_THROUGH_EXIT.bendX?[-1,1]:[-1])){
      const edgePose=subdivisionPose(x,PICKUP.y+side*3,0);
      box(.56,.012,.11,exitPaint,driveThroughSet,x,.176,-edgePose.y).rotation.y=edgePose.heading;
    }
  }
  for(const y of [108,112,116])box(8,.05,4.1,lotPaving,driveThroughSet,1.55,.14,-y);
  for(let angle=0;angle<=Math.PI/2;angle+=.075){
    const x=1.55+5.45*(1-Math.cos(angle)),y=117+5*Math.sin(angle);
    const pose=subdivisionPose(x,y,Math.PI/2-angle);
    box(.67,.055,6.9,lotPaving,driveThroughSet,x,.14,-pose.y).rotation.y=pose.heading;
    for(const side of [-1,1]){
      const edge=subdivisionPose(x+side*3*Math.cos(angle),y-side*3*Math.sin(angle),Math.PI/2-angle);
      box(.76,.012,.11,exitPaint,driveThroughSet,edge.x,.176,-edge.y).rotation.y=edge.heading;
    }
  }
  for(const point of pickupDepartureLane()){
    const pose=subdivisionPose(point.x,point.y,point.heading);
    box(.76,.054,6.9,lotPaving,driveThroughSet,pose.x,.142,-pose.y).rotation.y=pose.heading;
    for(const side of [-1,1]){
      const x=point.x-side*3*Math.sin(point.heading);
      const y=point.y+side*3*Math.cos(point.heading);
      const edgePose=subdivisionPose(x,y,point.heading);
      box(.79,.012,.12,exitPaint,driveThroughSet,x,.181,-edgePose.y).rotation.y=edgePose.heading;
    }
  }
  for(let dx=-3;dx<=3;dx+=.5){
    for(const [y,width,depth] of [[EXIT.stop,.55,.18],[EXIT.crossing,.28,1.35]]){
      const pose=subdivisionPose(DRIVE_THROUGH_EXIT.x+dx,y,0);
      box(width,.014,depth,exitPaint,driveThroughSet,pose.x,.186,-pose.y).rotation.y=pose.heading;
    }
  }
  const facade=subdivisionPose(RESTAURANT.x,RESTAURANT.y,RESTAURANT.heading);
  const restaurant=new T.Group();
  restaurant.position.set(facade.x,0,-facade.y);
  restaurant.rotation.y=facade.heading;
  driveThroughSet.add(restaurant);
  box(RESTAURANT.length,4.2,RESTAURANT.width,restaurantWall,restaurant,0,2.1,0);
  box(14.6,.38,7.6,restaurantTrim,restaurant,0,4.3,0);
  box(2.6,1.2,.08,windowGlass,restaurant,0,1.95,3.55);
  box(2.9,.12,.55,restaurantTrim,restaurant,0,1.3,3.75);
  box(3.5,.2,1.2,restaurantTrim,restaurant,0,2.8,3.85);
  const target=subdivisionPose(PICKUP.x,PICKUP.y,0);
  box(.2,.014,4.8,exitPaint,driveThroughSet,target.x,.185,-target.y).rotation.y=target.heading;
  driveThroughSet.visible=false;

  function setup(m,s,c,biomeId=DEFAULT_BIOME){worldScenery.clear();setHazard(null);setLesson();mode=m;surface=s;carKey=c;setBiome(biomeId);paint(m,s);setCourse(m);setCar(c);clearTracks();initial=true;ghost.visible=m==='catch';}
  function setSurface(next){
    if(next===surface)return;
    surface=next;
    setBiome(biome);
    paint(mode,surface);
  }
  function draw(state,{arrows=true,gate=0,comparisonView=null,hazard=null,environment=null,freeHazard=null,driverView=false,backupFrame=null,chaseView=false,practiceWeather='Sunny',practiceTime=0,braking=false,impact=null}={}){
    setFreeRoadObject(freeHazard);
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(canvas.width!==Math.round(width*renderer.getPixelRatio())||canvas.height!==Math.round(height*renderer.getPixelRatio())){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
    ground.position.set(state.x,0,-state.y);baseTexture.offset.set(state.x/10,state.y/10);
    sun.position.set(state.x-40,57,-state.y+30);sun.target.position.set(state.x,0,-state.y);sun.target.updateMatrixWorld();
    const flatRoad=!!environment||hazard?.kind==='wildlife';
    const terrain=flatRoad?{height:0,gx:0,gy:0}:terrainAt(state),alt=terrain.height;
    trainingObjects.forEach(o=>o.visible=!environment&&!o.userData.biomeHidden);if(hazard?.kind==='wildlife')for(const object of [pad,gravel,mountain,mountainLines,...trees,...banks])object.visible=false;
    exitMarkings.visible=!!environment?.lotExit;
    driveThroughSet.visible=!!environment?.driveThrough;
    worldScenery.update(environment?.id??null,state,environment?.time??0);movingTraffic.update(environment?.traffic??null);
    if(environment?.id==='suburb')state={...state,...subdivisionPose(state.x,state.y,state.heading)};
    vehicle.position.set(state.x,alt,-state.y);vehicle.rotation.y=state.heading;vehicle.rotation.z=Math.atan(terrain.gx*Math.cos(state.heading)+terrain.gy*Math.sin(state.heading));vehicle.rotation.x=Math.atan(-terrain.gx*Math.sin(state.heading)+terrain.gy*Math.cos(state.heading));frontWheels.forEach(w=>w.rotation.y=state.steer);
    const mobile=width<650;const target=new T.Vector3(state.x-(mobile?2.4:6),alt,-state.y+(mobile?1.8:3.6));
    if(initial){focus.copy(target);initial=false;}else focus.lerp(target,.12);
    camera.position.set(focus.x+(mobile?12:10.8),focus.y+(mobile?24:18.6),focus.z+(mobile?18:16.2));camera.lookAt(focus);
    if(comparisonView){const v=comparisonView;camera.position.set(v.x,v.altitude+v.span/(2*Math.tan(39*Math.PI/360))/Math.min(1,camera.aspect),-v.y+.01);camera.lookAt(v.x,v.altitude,-v.y);}
    if(lampMaterials){lampMaterials.head.emissive.setHex(0xffedb6);lampMaterials.head.emissiveIntensity=(hazard??environment?.conditions)?((hazard??environment.conditions).lights==='off'?0:(hazard??environment.conditions).lights==='high'?1.8:.8):.15;lampMaterials.tail.emissive.setHex(0xff1608);lampMaterials.tail.emissiveIntensity=braking?2:hazard?.lights==='off'?0:.55;}
    scene.children.forEach(o=>{if(o.userData.lotFixture)o.visible=!hazard&&!environment;});
    cones.visible=!hazard&&!environment;gates.visible=!hazard&&!environment;lessonMarkers.visible=!hazard&&!environment;
    const isDriver=hazard||environment?(hazard??environment).camera!=='outside':driverView&&!comparisonView;
    if(hazard||environment){
      const h=hazard??{...environment,kind:'environment'},dense=h.density==='dense',high=h.lights==='high';
      scene.fog=new T.Fog(h.kind==='fog'?0xb9c6c5:0xb8cbd1,h.kind==='fog'?(high?1:dense?4:15):80,h.kind==='fog'?(high?(dense?24:55):dense?48:130):230);
      renderer.setClearColor(environment?environmentDefinition(environment.id).sky:h.kind==='fog'?0xb9c6c5:0xb8cbd1);camera.fov=isDriver?2*Math.atan(Math.tan(70*Math.PI/360)/Math.max(1,camera.aspect))*180/Math.PI:45;camera.near=.12;camera.updateProjectionMatrix();
      vehicle.visible=!isDriver;
      if(!isDriver){camera.position.set(state.x-9*Math.cos(state.heading),alt+4,-state.y+9*Math.sin(state.heading)+1);camera.lookAt(state.x+6*Math.cos(state.heading),alt+.9,-state.y-6*Math.sin(state.heading));}
      if(signalCue)signalCue.visible=Math.hypot(38-state.x,-2-state.y)<(h.lights==='high'?(h.density==='dense'?20:50):h.lights==='off'?(h.density==='dense'?32:70):h.density==='dense'?45:95);
      tailLights.forEach(m=>m.emissiveIntensity=h.leadSpeed<2.7?3:.35);if(leadCar){leadCar.position.x=h.leadX;leadCar.position.z=h.kind==='glare'?-h.cutY:2;}
      if(oncomingCar){
        oncomingCar.position.x=h.oncomingX;
        oncomingCar.visible=h.oncomingX>-70;
        oncomingHead.emissiveIntensity=h.highBeams?12:3;
        const wet=hasRain(h);
        nightRoad.color.setHex(wet?0x778892:0xa5a39e);
        nightRoad.roughness=wet?.19:.92;
        nightRoad.metalness=wet?.12:0;
      }
      if(fallingTree)fallingTree.rotation.x=h.revealed?Math.min(Math.PI/2,(h.time-h.revealTime)*.8):0;
      if(roadDebris)roadDebris.visible=true;
      if(wildlifeRoad)wildlifeRoad.position.x=Math.round((state.x-25)/wildlifeRoadPeriod)*wildlifeRoadPeriod;
      if(crossingAnimal){
        if(crossingAnimal.userData.species!==h.wildlife.species||crossingAnimal.userData.direction!==h.wildlife.direction){
          crossingAnimal.userData.species=h.wildlife.species;
          crossingAnimal.userData.direction=h.wildlife.direction;
          applyWildlifeArt();
        }
        crossingAnimal.userData.walkers[h.wildlife.species]?.animate(h.animalPhase);
        const {duckLine,direction,x}=h.wildlife;
        const leadHit=duckLine?h.duckHitMembers.includes(0):h.wildlifeHit;
        crossingAnimal.visible=h.revealed&&!leadHit&&Math.abs(h.animalY)<10;
        crossingAnimal.position.set(x,.05+(h.animalBob??0),-h.animalY);
        crossingAnimal.userData.duckFollowers.forEach(({model,animate},i)=>{
          const y=h.animalY-direction*DUCK_LINE_OFFSETS[i];
          model.visible=h.revealed&&duckLine&&!h.duckHitMembers.includes(i+1)&&Math.abs(y)<10;
          if(!model.visible)return;
          model.position.set(x,.05,-y);
          model.rotation.y=direction>0?Math.PI:0;
          animate(h.animalPhase+1.2*(i+1));
        });
      }
      if(waterMesh){
        const p=waterMesh.geometry.attributes.position,amplitude=Math.min(h.depth*.0254*.06,.045);
        const moving=h.current==='moving',clock=h.time*(moving?1.6:.58);
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i);
          p.setZ(i,(Math.sin(x*.58+y*.34+clock)*.64+Math.sin(x*1.43-y*.8-clock*1.4)*.36)*amplitude);
        }
        p.needsUpdate=true;waterMesh.geometry.computeVertexNormals();
        waterMesh.material.map.offset.set(clock*.007%1,clock*(moving?.085:.009)%1);
      }
    }else{vehicle.visible=!isDriver;scene.fog=new T.Fog(0xc6d5db,145,330);renderer.setClearColor(0xb9cbd1);if(!isDriver&&(camera.fov!==39||camera.near!==.5)){camera.fov=39;camera.near=.5;camera.updateProjectionMatrix();}}
    if(isDriver){
      const forwardX=Math.cos(state.heading),forwardZ=-Math.sin(state.heading);
      // Speed widens the view a little and the road surface hums through the seat.
      const speedNow=Math.hypot(state.vx,state.vy),calm=calmMotion.matches;
      speedFov+=((calm?0:Math.min(1,speedNow/31))-speedFov)*.06;
      const fov=2*Math.atan(Math.tan((70+speedFov*9)*Math.PI/360)/Math.max(1,camera.aspect))*180/Math.PI;
      if(Math.abs(camera.fov-fov)>.01||camera.near!==.12){camera.fov=fov;camera.near=.12;camera.updateProjectionMatrix();}
      const clock=performance.now()/1000,rumble=calm?0:Math.min(1,speedNow/25)*(flatRoad?.008:.016);
      camera.position.set(state.x+.25*forwardX,alt+(carKey==='pickup'?1.8:1.35)+(Math.sin(clock*37)+Math.sin(clock*23.3)*.6)*rumble,-state.y+.25*forwardZ);
      camera.lookAt(camera.position.x+28*forwardX,camera.position.y-2.4,camera.position.z+28*forwardZ);
    }
    if(chaseView){
      const c=Math.cos(state.heading),s=Math.sin(state.heading);
      camera.position.set(state.x-9*c,alt+4.2,-state.y+9*s);
      camera.lookAt(state.x+4*c,alt+.9,-state.y-4*s);
    }
    const cond=hazard??environment?.conditions??null;
    const practiceRain=!hazard&&!environment&&practiceWeather==='Rain';
    const practiceSnow=(!hazard&&!environment&&practiceWeather==='Snow')||cond?.surface==='snow';
    const practiceFog=!hazard&&!environment&&practiceWeather==='Fog';
    const skyWeather=practiceRain?{kind:'rain'}:practiceFog?{kind:'fog'}:cond?.surface?{kind:'rain'}:cond;
    const wet=hasRain(cond)||practiceRain;
    const night=['rain','night'].includes(cond?.kind)&&cond.weather==='night';
    const glare=cond?.kind==='glare';
    const timeOfDay=environment?timeOfDayOf(cond):night?'night':'day',lowSun=timeOfDay==='golden'||timeOfDay==='dusk';
    if(lowSun){const e=sunElevation(timeOfDay)*Math.PI/180;sunVector.set(-.8*Math.cos(e),Math.sin(e),.6*Math.cos(e));}
    else sunVector.set(glare?180:-40,glare?12:57,glare?0:30).normalize();
    const weather=atmosphere.update(camera,{environment,hazard:skyWeather,practice:practiceBiome(biome,surface),wet,night,sunDirection:sunVector,timeOfDay});
    worldScenery.setGlow(environment?lampGlow(timeOfDay):0);
    streetLife.update(environment?.id==='suburb',state,environment?.time??0,{spray:!wet&&!practiceSnow&&cond?.surface!=='ice'&&!['dusk','night'].includes(timeOfDay)});
    if(weather){
      const fog=skyWeather.kind==='fog';
      const dense=!practiceFog&&skyWeather.density==='dense',high=skyWeather.lights==='high';
      const near=fog?(high?1:dense?4:practiceFog?5:15):night?9:wet?13:timeOfDay==='golden'?45:26;
      const far=fog?(high?(dense?24:55):dense?48:practiceFog?54:130):night?(wet?54:125):wet?78:timeOfDay==='golden'?250:timeOfDay==='dusk'?185:155;
      scene.fog=new T.Fog(weather.horizon,near,far);
      renderer.setClearColor(weather.horizon);
    }
    hemi.intensity=weather?.fill??.63;
    hemi.color.setHex(night?0x90afc9:timeOfDay==='dusk'?0xb3a9c6:timeOfDay==='golden'?0xe8dccb:wet?0xcbdde7:0xdcebf4);
    sun.intensity=weather?.direct??2.65;
    scene.environment=atmosphere.reflection(wet,night);
    const lightingRun=hazard??environment?.conditions??environment,lampsOn=!!lightingRun&&lightingRun.lights!=='off',nightDriving=night;
    headlights.forEach(({lamp,side})=>{const co=Math.cos(state.heading),si=Math.sin(state.heading),offset=side*.70;lamp.position.set(state.x+2.45*co-offset*si,alt+.82,-state.y-2.45*si-offset*co);const reach=lightingRun?.lights==='high'?70:38;lamp.target.position.set(state.x+reach*co,alt+(lightingRun?.lights==='high'?1.1:-.5),-state.y-reach*si);lamp.intensity=lampsOn?(nightDriving?850:timeOfDay==='dusk'?380:15):0;lamp.angle=lightingRun?.lights==='high'?.22:.35;lamp.distance=lightingRun?.lights==='high'?100:65;});
    sun.target.position.set(state.x,alt,-state.y);
    sun.position.copy(sun.target.position).addScaledVector(sunVector,glare||lowSun?180:78);
    sun.color.setHex(sunColor(timeOfDay)??(glare?0xffce94:wet?0xe1e9f0:0xffecd0));
    sun.target.updateMatrixWorld();

    headingArrow.position.set(state.x,alt+.25,-state.y);headingArrow.setDirection(new T.Vector3(Math.cos(state.heading),0,-Math.sin(state.heading)));headingArrow.visible=arrows;
    const speed=Math.hypot(state.vx,state.vy);travelArrow.position.set(state.x,alt+.3,-state.y);travelArrow.visible=arrows&&speed>.4;if(speed>.4)travelArrow.setDirection(new T.Vector3(state.vx/speed,0,-state.vy/speed));
    if(speed>.5 && (!lastTrack || Math.hypot(state.x-lastTrack.x,state.y-lastTrack.y)>.4)){
      if(lastTrack){for(const side of [-1,1]){const W=CARS[carKey].width*.44; const coords=[lastTrack.x-Math.sin(lastTrack.heading)*W*side,(flatRoad?0:heightAt(lastTrack.x,lastTrack.y))+.07,-lastTrack.y-Math.cos(lastTrack.heading)*W*side,state.x-Math.sin(state.heading)*W*side,alt+.07,-state.y-Math.cos(state.heading)*W*side];positions.set(coords,(count%maxTracks)*6);count++;}trackGeo.attributes.position.needsUpdate=true;trackGeo.setDrawRange(0,Math.min(count,maxTracks)*2);}
      lastTrack={x:state.x,y:state.y,heading:state.heading};
    }
    gateMeshes.forEach((mesh,i)=>{mesh.material.color.setHex(i<gate?0x62968d:i===gate?0xffcb4d:0xdce9e5);mesh.material.opacity=i<gate?.2:i===gate?.9:.4;});
    impactBits.visible=!!impact&&impact.time<1.3;
    if(impactBits.visible){const t=impact.time,e=Math.max(0,1-t/1.3);impactBits.position.set(state.x+Math.cos(state.heading)*1.8,alt+.2,-state.y-Math.sin(state.heading)*1.8);fragments.forEach((m,i)=>{const a=i*2.399;m.position.set(Math.cos(a)*(1+i%4*.3)*t,Math.max(.03,(1+i%3*.4)*t-2.7*t*t),Math.sin(a)*(1+i%4*.3)*t);m.material.opacity=e*(i>7?.35:1);m.rotation.set(t*3+i,t*2,i);if(i>7)m.scale.setScalar(1+t*2);});const shake=Math.sin(t*51)*e*.065;camera.position.y+=shake;camera.position.x+=shake*.6;vehicle.position.x+=Math.sin(t*27)*e*.06;}
    exteriorRain.visible=hasRain(cond)||practiceRain||practiceSnow;rainMaterial.uniforms.snow.value=practiceSnow?1:0;rainMaterial.uniforms.clock.value=cond?.time??practiceTime%36;rainMaterial.uniforms.origin.value.set(state.x,alt,-state.y);rainMaterial.uniforms.night.value=nightDriving?1:0;roadLights.forEach((lamp,i)=>{lamp.intensity=nightDriving&&hazard?150:0;lamp.position.set(Math.floor((state.x+55)/24)*24-55+i*24,6.6,-4.8);});
    if(cinematic){
      const glass=isDriver&&wet?(cond??{time:practiceTime,wipers:'fast'}):null;
      cinematic.render(scene,camera,{rain:wet,glass,night});
    }else renderer.render(scene,camera);
    if(backupFrame&&isDriver){
      const frame=backupFrame.getBoundingClientRect(),bounds=canvas.getBoundingClientRect();
      const x=frame.left-bounds.left,y=bounds.bottom-frame.bottom;
      const c=Math.cos(state.heading),s=Math.sin(state.heading),rear=CARS[carKey].length/2+.15;
      backupCamera.position.set(state.x-rear*c,alt+1.28,-state.y+rear*s);
      backupCamera.lookAt(state.x-(rear+9)*c,alt+.3,-state.y+(rear+9)*s);
      backupCamera.aspect=frame.width/frame.height;
      backupCamera.updateProjectionMatrix();
      renderer.setViewport(x,y,frame.width,frame.height);
      renderer.setScissor(x,y,frame.width,frame.height);
      renderer.setScissorTest(true);
      renderer.render(scene,backupCamera);
      renderer.setScissorTest(false);
      renderer.setViewport(0,0,width,height);
    }
    return {oncoming:oncomingCar?.visible?[-.606,.606].map(offset=>projected(new T.Vector3(oncomingCar.position.x-2.27,.73,-2+offset))):null,lead:leadCar?projected(new T.Vector3(leadCar.position.x,1.1,leadCar.position.z)):null,sun:projected(sunAim.copy(camera.position).addScaledVector(sunVector,350)),aspect:camera.aspect};
  }
  setup(mode,surface,carKey);
  function dispose(){disposed=true;hazardPbr?.dispose();cinematic?.dispose();movingTraffic.dispose();atmosphere.dispose();worldScenery.dispose();streetLife.dispose();const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const val of Object.values(m))if(val?.isTexture)textures.add(val);}});geometries.forEach(g=>g.dispose());[asphaltArt,gravelArt,foliageArt,...Object.values(wildlifeArt),...Object.values(mirroredWildlifeArt)].forEach(t=>textures.add(t));textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());renderer.dispose();}
  return {draw,setup,setSurface,setBiome,setLesson,setHazard,clearTracks,renderer,dispose};
}
