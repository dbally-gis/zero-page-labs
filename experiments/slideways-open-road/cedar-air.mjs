import {detail} from './detail-level.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {driver,sightline} from './sightline.mjs'
import {elevation} from './living.mjs'
import {sweep} from './windshield.mjs'

// A single depth-aware pass before the cockpit, never over the instruments.
const fragmentShader=`
varying vec2 st;
uniform sampler2D viewMap,depthMap;
uniform vec2 size,sunPoint;
uniform mat4 toWorld;
uniform float tier,wetAir;
uniform float dust,time,blade,exposure,seat,shine,mist,beams,daylight,gaze;
float distanceAt(vec2 p){
 float z=texture2D(depthMap,p).x;
 return .06*650./(650.-z*649.94);
}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 bead(vec2 p,float cells,float age){
 vec2 grid=p*cells;
 vec2 id=floor(grid);
 float r=hash(id);
 vec2 delta=fract(grid)-.24-.5*vec2(hash(id.yx+23.),r);
 delta.y+=.09*sin(1.9*time+r*63.);
 delta.x*=1.29;
 float mask=(1.-smoothstep(.15,.195,length(delta)))*step(r,.4*age);
 return vec3(delta*mask,mask);
}
void main(){
 vec2 uv=st;
 float aspect=size.x/size.y;
 vec2 screen=vec2(uv.x+gaze*.61,(1.-uv.y)/aspect);
 float scale=min(size.x/1340.,size.y/735.);
 float base=(size.y-192.*scale)/size.x;
 float wet=1.,smear=0.;
 if(seat>.5){
  for(int i=0;i<2;i++){
   vec2 r=vec2(.42+float(i)*.4,base)-screen;
   float a=atan(r.y,r.x);
   float radius=length(r);
   if(blade>=0.&&radius>.084&&radius<.34&&a>.0&&a<1.51){
    float phase=acos(clamp(1.-(a-.02)/.735,-1.,1.))/6.2831853;
    float age=min(fract(time/1.2-phase),fract(time/1.2+phase));
    wet=min(wet,smoothstep(.01,.81,age));
    smear+=exp(-age*6.)*(.022+.015*sin(radius*1770.))+.055*exp(-abs(a-blade)*78.);
   }
  }
 }
 vec3 drop=seat*(bead(screen,39.,wet)+.54*bead(screen,89.,wet));
 uv+=vec2(-1.,aspect)*drop.xy*.028;
 vec3 color=texture2D(viewMap,uv).rgb;
 float d=distanceAt(uv);
 // Integrate a shallow rolling mist layer up to the nearest surface.
 float extent=min(d,84.);
 float fog=0.;
 for(int stepIndex=0;stepIndex<8;stepIndex++){
  float travel=(float(stepIndex)+.5)*extent/8.;
  float altitude=1.42+travel*((uv.y-.5)*1.14-.048);
  float layer=altitude-.66-.39*sin(time*.31+travel*.29+uv.x*6.);
  fog+=exp(-layer*layer*.79)*extent*.00094;
 }
 color=mix(color,vec3(.56,.56,.54)*daylight,fog*mist);
 // Paired depth samples darken creases while cancelling a flat slope.
 float occ=0.;
 float jitter=hash(gl_FragCoord.xy);
 vec2 dir=vec2(cos(jitter*6.28),sin(jitter*6.28));
 for(int i=0;i<4;i++){
  vec2 offset=dir*clamp(.14*size.y/max(d,1.),2.,18.)/size;
  float diff=d-.5*(distanceAt(uv-offset)+distanceAt(uv+offset));
  occ+=smoothstep(.016,.23,diff)*(1.-smoothstep(.34,1.3,diff));
  dir=mat2(.707,.707,-.707,.707)*dir;
 }
 color*=1.-.092*occ;
 // Integrate unblocked sky toward the light. Geometry breaks up the shafts.
 float shaft=0.;
 for(int i=0;i<12;i++){
  float f=(float(i)+jitter)/12.;
  vec2 probe=mix(uv,sunPoint,f*.89);
  shaft+=smoothstep(110.,390.,distanceAt(probe))*(1.-f);
 }
 vec2 toSun=(uv-sunPoint)*vec2(aspect,1.);
 float radius=length(toSun);
 float visible=smoothstep(95.,320.,distanceAt(sunPoint));
 vec3 gold=vec3(1.,.62,.28);
 float haze=(1.-exp(-min(d,98.)*.004))*exp(-abs(uv.y-.55)*5.);
 color=mix(color,vec3(.57,.63,.7)*daylight,haze*.6*mist);
 color+=gold*shine*(shaft*.044*exp(-radius*3.)+.46*visible*exp(-radius*8.));
 // Scattered light in the two low beams, truncated by foreground depth.
 vec2 aim=vec2((uv.x-.5)*aspect,uv.y-.435);
 float cone=exp(-pow(abs(abs(aim.x)-.067),2.)*49.-aim.y*aim.y*390.);
 color+=vec3(.91,.9,.77)*cone*.043*beams*smoothstep(1.,18.,d);
 if(dust>0.){
  vec2 pane=screen*vec2(510.,490.);
  float specks=step(.987,hash(floor(pane)))*(1.-smoothstep(.05,.49,length(fract(pane)-.5)));
  float edge=smoothstep(.19,.48,abs(screen.x-.5));
  float arc=length(screen-vec2(.42,base));
  float film=.009+.011*pow(abs(sin(434.*arc)),16.)+specks*.21;
  color+=gold*dust*edge*film*(.22+shine+daylight*.39);
 }
 color=mix(color,vec3(.88,.91,.99)*daylight,smear);
 color+=daylight*drop.z*vec3(.84,.91,1.)*(.025+max(0.,drop.y)*1.64);
 color*=1.-.16*exposure*mix(.34,1.,visible);
 color*=1.055-.24*dot(st-.5,st-.5);
 if(tier>.5){
  // Reconstruct the surface in county coordinates so passing cloud shade
  // stays on the ground during a head turn, including UK mode.
  vec4 hit=toWorld*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
  vec3 p=hit.xyz/max(.00001,hit.w);
  vec2 q=p.xz*.065+vec2(time*.105,time*.037);
  float cloud=smoothstep(-.35,1.35,sin(q.x+sin(q.y))+cos(q.y*.71+q.x*.42));
  float ground=1.-smoothstep(115.,340.,d);
  color*=1.-daylight*ground*cloud*(.10+.045*tier);
  color+=vec3(.042,.032,.018)*shine*shaft*exp(-radius*3.)*tier;
  if(tier>1.5){
   // Anisotropic halation from bright sources seen through wet glass.
   vec3 halo=vec3(0.);
   for(int j=1;j<=4;j++){
    vec2 spread=vec2(float(j*j)*1.45,.4)/size;
    halo+=max(vec3(0.),texture2D(viewMap,uv+spread).rgb-.69);
    halo+=max(vec3(0.),texture2D(viewMap,uv-spread).rgb-.69);
   }
   color+=halo*(.016+.047*wetAir)*(1.-.9*daylight);
   float air=ground*smoothstep(6.,48.,d);
   color=mix(color,vec3(.34,.43,.54)*(.11+.74*daylight),air*wetAir*.105);
   color+=vec3(.056,.048,.027)*cone*beams*wetAir*smoothstep(2.,14.,d);
  }
 }
 gl_FragColor=vec4(max(vec3(0.),color),1.);
 #include <colorspace_fragment>
}`

// The comparison keeps a fixed rainy sunset. Production follows the live clock,
// vehicle camera, weather fronts and the actual wiper switch.
export function optics(g,weather,wipers=true,look=0){
 const driverView=!g.walk&&!g.life.camera&&!g.preview&&!g.life.impact?.launch
 const rain=weather.rain&&!weather.snow
 const mist=weather.storm||weather.fog<100?1.35:rain?1:weather.wet?.55:.18
 return {rain,driverView,glass:driverView&&rain,blade:wipers?sweep(g.elapsed):-1,
  daylight:.08+.92*weather.day,mist,beams:driverView&&Math.abs(look)<.45&&(weather.beam||g.life.high)?mist:0}
}

export function spraySource(g){
 let nearest=null,best=46
 for(const list of [g.actors,g.cars]){
  if(!list)continue
  for(const a of list){
   if((list===g.actors&&a.type!=='car')||!(a.v>3)||!Number.isFinite(a.h))continue
   const distance=Math.hypot(a.x-g.x,a.z-g.z)
   if(distance<best){nearest=a;best=distance}
  }
 }
 return nearest
}

export function atmosphere(ctx){
 const {renderer,scene,cam,sky}=ctx
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
 const size=new T.Vector2(),sunPoint=new T.Vector2(),source=new T.Vector3()
 const uniforms={toWorld:{value:new T.Matrix4()},tier:{value:0},wetAir:{value:0},viewMap:{value:target.texture},depthMap:{value:target.depthTexture},size:{value:size},sunPoint:{value:sunPoint}}
 for(const key of ['dust','time','blade','seat','exposure','shine','mist','beams','daylight','gaze'])uniforms[key]={value:0}
 const pass=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,fragmentShader,
  vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'})
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 const sample=sightline(scene,cam),motion=driver(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const active={value:0}
 localMaterials(ctx,active)
 const spray=wheelSpray(scene)
 let enabled=false
 function prepare(g,weather,wipers=true,look=0){
  const study=!weather
  const view=optics(g,weather??{rain:true,day:1,beam:true},wipers,look)
  enabled=!study||g.lens>0
  active.value=Number(enabled)
  spray(g,enabled&&(view.rain||(weather?.wet&&!weather.snow)))
  const seat=view.driverView&&(!study||g.lens===2)
  uniforms.daylight.value=view.daylight
  uniforms.mist.value=view.mist
  uniforms.beams.value=view.beams
  uniforms.gaze.value=look
  cam.updateMatrixWorld()
  uniforms.tier.value=study?0:detail
  uniforms.wetAir.value=weather?.rain?1:weather?.wet?.45:0
  uniforms.toWorld.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  source.copy(sky.material.uniforms.sunDir.value).multiplyScalar(200).add(cam.position).applyMatrix4(cam.matrixWorldInverse)
  const facing=source.z< -1
  if(facing)source.applyMatrix4(cam.projectionMatrix)
  const sun=facing&&Math.abs(source.x)<1.4&&Math.abs(source.y)<1.4
  sunPoint.set(sun ? .5+.5*source.x : .5,sun ? .5+.5*source.y : .5)
  const glow=study?1:Math.min(1,sky.material.uniforms.shine.value)*weather.day
  const strength=Number(sun)*glow*Math.max(0,1-Math.abs(source.x)*.93)*(1-.4*Math.min(1,Math.abs(g.peek||0)))
  const head=motion(g,strength)
  if(seat&&!reduced.matches){
   const k=g.life.comfort??1
   cam.translateX(-head.lean*.67*k+(g.peek||0)*.21);cam.translateY(head.heave*.4*k);cam.translateZ(-head.nod*1.8*k)
   cam.rotateX(-head.nod*.6*k);cam.rotateZ(head.lean*.095*k)
  }
  uniforms.dust.value=seat&&view.driverView?Math.min(1,Math.max(0,(g.elapsed-(g.life.washed??-120))/90)):0
  uniforms.time.value=g.elapsed;uniforms.blade.value=view.blade
  uniforms.seat.value=Number(seat&&view.glass);uniforms.exposure.value=seat?head.adapt:0
  uniforms.shine.value=sun?glow*(.68+strength*.48):0
 }
 function present(g){
  if(enabled){
   renderer.getDrawingBufferSize(size)
   target.setSize(size.x,size.y)
   renderer.setRenderTarget(target)
   try{renderer.render(scene,cam)}finally{renderer.setRenderTarget(null)}
   renderer.render(pass,flat)
  }else renderer.render(scene,cam)
  if(typeof g.observe==='function')g.observe(sample())
  return true
 }
 return {prepare,present}
}

// Window coordinates are in the local facade plane. A second plane recedes
// behind the mullions, so curtains and furniture slide relative to the glass.
function localMaterials({land,mat,roadMat},active){
 const glass=land.materials.lit
 glass.onBeforeCompile=s=>{
  s.uniforms.enhanced=active
  s.vertexShader='varying vec4 pane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 eye=cameraPosition-instanceMatrix[3].xyz;
   vec3 right=normalize(instanceMatrix[0].xyz);
   vec3 front=normalize(instanceMatrix[2].xyz);
   bool facing=length(instanceMatrix[0].xyz)>length(instanceMatrix[2].xyz);
   pane=vec4(facing?position.x:position.z,position.y,
     dot(eye,facing?right:front)/max(1.,abs(dot(eye,facing?front:right))),length(instanceMatrix[1].xyz));`)
  s.fragmentShader='uniform float enhanced;varying vec4 pane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(enhanced>.5&&pane.w>1.25){
    float x=pane.x-.57*pane.z,y=pane.y;
    vec3 room=mix(vec3(.12,.058,.036),vec3(.96,.54,.21),smoothstep(-.36,.31,y));
    if(abs(x)>.78)room*=.42;
    if(abs(x+.21)<.17&&y<-.07)room*=.19;
    if(abs(x-.23)<.015&&y<.1)room*=.32;
    if(abs(x-.23)<.115-y*.18&&y>.035&&y<.22)room=vec3(1.,.79,.43);
    if(abs(pane.x)>.32+.043*sin(6.*y))room*=.38+.24*sin(91.*pane.x);
    outgoingLight=mix(room,vec3(.12,.21,.32),clamp(abs(pane.z)*.32,.11,.75));
   }
   #include <opaque_fragment>`)
 }
 const leaf=land.materials.canopy,wind=leaf.onBeforeCompile
 leaf.onBeforeCompile=s=>{
  wind(s);s.uniforms.enhanced=active
  s.fragmentShader='uniform float enhanced;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=enhanced*diffuseColor.rgb*vec3(.47,.28,.065)*pow(max(0.,normalize(vViewPosition).z),8.);
   #include <opaque_fragment>`)
 }
 // Break up concrete and return bright painted markings to the headlights.
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{enhanced:active,aggregate:{value:land.verge.map}})
  s.vertexShader='varying vec3 slab;varying float paintLine;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   paintLine=float(span.y<.035&&span.x<.16&&span.z>3.);
   slab=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`)
  s.fragmentShader='uniform float enhanced;uniform sampler2D aggregate;varying vec3 slab;varying float paintLine;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(enhanced>.5&&slab.y<.14){
    float grit=texture2D(aggregate,slab.xz*.74).g;
    outgoingLight*=.83+1.4*grit;
    if(paintLine>.5)
     outgoingLight+=diffuseColor.rgb*.49*smoothstep(.0,.8,normalize(vViewPosition).z);
   }
   #include <opaque_fragment>`)
 }
 const base=roadMat.onBeforeCompile
 roadMat.onBeforeCompile=s=>{
  base(s);s.uniforms.enhanced=active
  s.fragmentShader='uniform float enhanced;\n'+s.fragmentShader.replace('pool=clamp(.12+.85*wetPatch-.35*seal,0.,1.);',`
    pool=clamp(.12+.85*wetPatch-.35*seal,0.,1.);
    float gutter=smoothstep(3.75,4.47,lane+.18*ripple);
    pool=mix(pool,1.,enhanced*gutter);
    outgoingLight*=1.-enhanced*(.46*gutter+.13*tracks);`)
 }
}

function wheelSpray(scene){
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  color:0xe5f4ff,transparent:true,opacity:.33,depthWrite:false}),176)
 mesh.frustumCulled=false;scene.add(mesh)
 const obj=new T.Object3D()
 return (g,wet)=>{
  const car=wet&&spraySource(g)
  mesh.visible=!!car
  if(!mesh.visible)return
  mesh.position.set(car.x,elevation(car.x,car.z),car.z)
  mesh.rotation.y=-car.h
  for(let i=0;i<mesh.count;i++){
   const age=(g.elapsed*2.65+i*.618)%1,side=i%2?1:-1
   obj.position.set(side*(.93+age*(.52+.37*Math.cos(i*17))),.09+age*(1-age)*(1.3+.9*Math.sin(i*53)),
    1.4+age*(1.8+Math.sin(i)*.7))
   obj.scale.set(.017,.012,.085).multiplyScalar(1.-age*.78)
   obj.rotation.x=1.46*age-.73;obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
}
