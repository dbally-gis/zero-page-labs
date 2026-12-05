export const ATMOSPHERE={suburb:{density:.0042,horizon:0xd3d9d0,exposure:1.02},city:{density:.0053,horizon:0xc5d1d3,exposure:1.02},practice:{density:.0028,horizon:0xc9d7db,exposure:1.02}};
export function createAtmosphere(T,renderer,scene,{comparison=false}={}){
 const uniforms={horizon:{value:new T.Color(0xd3d9d0)},zenith:{value:new T.Color(0x427fa6)},sunDirection:{value:new T.Vector3(-40,57,30).normalize()}};
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms,
 vertexShader:'varying vec3 vSkyWorld;void main(){vec4 world=modelMatrix*vec4(position,1.);vSkyWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}',
 fragmentShader:`varying vec3 vSkyWorld;uniform vec3 horizon;uniform vec3 zenith;uniform vec3 sunDirection;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 float clouds(vec2 p){return noise(p)*.57+noise(p*2.03)*.28+noise(p*4.11)*.15;}
 void main(){vec3 d=normalize(vSkyWorld-cameraPosition);float up=max(0.,d.y);vec3 sky=mix(horizon,zenith,pow(up,.62));float sun=max(0.,dot(d,sunDirection));sky+=vec3(1.,.75,.45)*pow(sun,24.)*.18;sky+=vec3(1.,.9,.68)*smoothstep(.9992,.99965,sun)*2.;
 vec2 p=d.xz/max(.12,d.y+.10)*2.9+vec2(3.2,8.1);
 float wisps=smoothstep(.50,.76,clouds(p*.57+12.))*smoothstep(.05,.35,up);
 sky=mix(sky,vec3(.86,.89,.91),wisps*.26);
 float vapor=clouds(p);
 float cover=smoothstep(.48,.72,vapor)*smoothstep(.018,.17,up);
 float rim=clamp(.5+(vapor-clouds(p+sunDirection.xz*.14))*3.,0.,1.);
 vec3 cloud=mix(vec3(.47,.54,.59),vec3(1.,.96,.87),rim);
 sky=mix(sky,cloud,cover*.77);gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const geo=new T.SphereGeometry(380,32,16),sky=new T.Mesh(geo,material);sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
 let environmentTarget=null;
 if(!comparison){const probeScene=new T.Scene(),probe=sky.clone();probe.position.set(0,0,0);probeScene.add(probe);const pmrem=new T.PMREMGenerator(renderer);environmentTarget=pmrem.fromScene(probeScene,.025,.1,800);scene.environment=environmentTarget.texture;pmrem.dispose();probeScene.remove(probe);}
 const fogs=Object.fromEntries(Object.entries(ATMOSPHERE).map(([key,p])=>[key,new T.FogExp2(p.horizon,p.density)]));
 function update(camera,{environment=null,hazard=null,practice=null}={}){sky.position.copy(camera.position);sky.visible=!['fog','rain','glare'].includes(hazard?.kind);if(!sky.visible)return;const key=environment?.id??'practice',p=ATMOSPHERE[key]??ATMOSPHERE.practice;const palette=!hazard&&!environment?practice:null;uniforms.horizon.value.setHex(palette?.horizon??p.horizon);uniforms.zenith.value.setHex(palette?.sky??0x427fa6);scene.fog=fogs[key]??fogs.practice;if(palette)scene.fog.color.setHex(palette.horizon);else scene.fog.color.setHex(p.horizon);renderer.toneMappingExposure=p.exposure;}
 function dispose(){scene.remove(sky);geo.dispose();material.dispose();if(scene.environment===environmentTarget?.texture)scene.environment=null;environmentTarget?.dispose();}
 return {update,dispose};
}
