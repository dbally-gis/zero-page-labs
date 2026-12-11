import {timeSky} from './time-of-day.mjs?v=atmosphere-1';
const WEATHER_SKY={
 fog:{horizon:0xbec9c8,zenith:0x8d9ea5,cloud:.72,sun:0,exposure:.94,fill:.65,direct:.8},
 rain:{horizon:0x9aadb6,zenith:0x526976,cloud:.93,sun:.03,exposure:.95,fill:.66,direct:.85},
 glare:{horizon:0xe8c5a0,zenith:0x758fa0,cloud:.21,sun:1,exposure:.92,fill:.51,direct:3.05},
 night:{horizon:0x263746,zenith:0x0a1425,cloud:.09,sun:0,exposure:.66,fill:.15,direct:.10},
 stormNight:{horizon:0x263644,zenith:0x182331,cloud:.18,sun:0,exposure:.63,fill:.13,direct:.08},
};
export const ATMOSPHERE={suburb:{density:.0042,horizon:0xd3d9d0,exposure:1.02},city:{density:.0053,horizon:0xc5d1d3,exposure:1.02},practice:{density:.0028,horizon:0xc9d7db,exposure:1.02}};
export function createAtmosphere(T,renderer,scene,{comparison=false}={}){
 const uniforms={horizon:{value:new T.Color(0xd3d9d0)},zenith:{value:new T.Color(0x427fa6)},cloudCover:{value:.77},sunStrength:{value:1},cloudLight:{value:1},sunDirection:{value:new T.Vector3(-40,57,30).normalize()}};
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms,
 vertexShader:'varying vec3 vSkyWorld;void main(){vec4 world=modelMatrix*vec4(position,1.);vSkyWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}',
 fragmentShader:`varying vec3 vSkyWorld;uniform vec3 horizon;uniform vec3 zenith;uniform vec3 sunDirection;uniform float cloudCover;uniform float sunStrength;uniform float cloudLight;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 float clouds(vec2 p){return noise(p)*.57+noise(p*2.03)*.28+noise(p*4.11)*.15;}
 void main(){vec3 d=normalize(vSkyWorld-cameraPosition);float up=max(0.,d.y);vec3 sky=mix(horizon,zenith,pow(up,.62));float sun=max(0.,dot(d,sunDirection));sky+=vec3(1.,.75,.45)*pow(sun,24.)*.18*sunStrength;sky+=vec3(1.,.9,.68)*smoothstep(.9997,.99983,sun)*2.*sunStrength;
 vec2 p=d.xz/max(.12,d.y+.10)*2.9+vec2(3.2,8.1);
 float wisps=smoothstep(.50,.76,clouds(p*.57+12.))*smoothstep(.05,.35,up);
 sky=mix(sky,vec3(.86,.89,.91),wisps*.26*cloudLight);
 float vapor=clouds(p);
 float cover=smoothstep(.48,.72,vapor)*smoothstep(.018,.17,up);
 float rim=clamp(.5+(vapor-clouds(p+sunDirection.xz*.14))*3.,0.,1.);
 vec3 cloud=mix(vec3(.47,.54,.59),vec3(1.,.96,.87),rim);
 sky=mix(sky,cloud*cloudLight,cover*cloudCover);gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const geo=new T.SphereGeometry(380,32,16),sky=new T.Mesh(geo,material);sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
 let environmentTarget=null,overcastTarget=null;
 function captureSky(){
  const probeScene=new T.Scene(),probe=sky.clone();
  probe.position.set(0,0,0);probe.visible=true;probeScene.add(probe);
  const pmrem=new T.PMREMGenerator(renderer);
  const target=pmrem.fromScene(probeScene,.025,.1,800);
  pmrem.dispose();
  return target;
 }
 if(!comparison){
  environmentTarget=captureSky();
  scene.environment=environmentTarget.texture;
 }
 function reflection(wet,night){
  if(comparison||night)return null;
  if(wet&&!overcastTarget)overcastTarget=captureSky();
  return (wet?overcastTarget:environmentTarget).texture;
 }
 const fogs=Object.fromEntries(Object.entries(ATMOSPHERE).map(([key,p])=>[key,new T.FogExp2(p.horizon,p.density)]));
 function update(camera,{environment=null,hazard=null,practice=null,wet=false,night=false,sunDirection=null,timeOfDay='day'}={}){
  sky.position.copy(camera.position);
  sky.visible=true;
  const key=environment?.id??'practice',base=ATMOSPHERE[key]??ATMOSPHERE.practice;
  const lowSun=!night&&[undefined,null,'rain'].includes(hazard?.kind)?timeSky(timeOfDay,hazard?.kind==='rain'):null;
  const weather=night?(wet?WEATHER_SKY.stormNight:WEATHER_SKY.night):lowSun??WEATHER_SKY[hazard?.kind];
  const palette=!hazard&&!environment?practice:null;
  const horizon=weather?.horizon??palette?.horizon??base.horizon;
  uniforms.horizon.value.setHex(horizon);
  uniforms.zenith.value.setHex(weather?.zenith??palette?.sky??0x427fa6);
  uniforms.cloudCover.value=weather?.cloud??.67;
  uniforms.cloudLight.value=night?.035:timeOfDay==='dusk'?.55:weather?.sun===0?.68:1;
  uniforms.sunStrength.value=weather?.sun??1;
  if(sunDirection)uniforms.sunDirection.value.copy(sunDirection);
  if(!weather){
   scene.fog=fogs[key]??fogs.practice;
   scene.fog.color.setHex(horizon);
  }else{
   scene.fog.color.setHex(horizon);
  }
  renderer.toneMappingExposure=weather?.exposure??base.exposure;
  return weather;
 }
 function dispose(){scene.remove(sky);geo.dispose();material.dispose();if(scene.environment===environmentTarget?.texture)scene.environment=null;environmentTarget?.dispose();overcastTarget?.dispose();}
 return {update,reflection,dispose};
}
