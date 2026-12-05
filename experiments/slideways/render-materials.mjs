export function softenedBox(T,radius=.075){const g=new T.BoxGeometry(1,1,1,4,4,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=T.MathUtils.clamp(x,-.5+radius,.5-radius),b=T.MathUtils.clamp(y,-.5+radius,.5-radius),c=T.MathUtils.clamp(z,-.5+radius,.5-radius),v=new T.Vector3(x-a,y-b,z-c).normalize().multiplyScalar(radius);p.setXYZ(i,a+v.x,b+v.y,c+v.z);}g.computeVertexNormals();return g;}
export function createRenderMaterials(T){
 const textures=[],owned=[],loader=new T.TextureLoader();let disposed=false;
 function texture(path,repeat=true){const t=loader.load(path,()=>{if(disposed)t.dispose();});t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;textures.push(t);return t;}
 const asphalt=texture('./art/asphalt-v1.png'),brick=texture('./art/brick-albedo-v1.png'),foliage=texture('./art/oak-foliage-v1.png',false);
 function own(m){owned.push(m);return m;}
 function surface(color,{map=null,scale=1,strength=1,roughness=.9,variation=.04}={}){
  const m=own(new T.MeshStandardMaterial({color,roughness,envMapIntensity:.3}));
  m.onBeforeCompile=shader=>{shader.uniforms.surfaceMap={value:map};shader.uniforms.surfaceScale={value:scale};shader.uniforms.surfaceStrength={value:map?strength:0};shader.uniforms.surfaceVariation={value:variation};
   const varying='varying vec3 vSurfaceWorld;varying vec3 vSurfaceNormal;';
   shader.vertexShader=varying+'\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 detailPosition=vec4(position,1.);vec3 detailNormal=normal;
 #ifdef USE_INSTANCING
 detailPosition=instanceMatrix*detailPosition;detailNormal=mat3(instanceMatrix)*detailNormal;
 #endif
 vSurfaceWorld=(modelMatrix*detailPosition).xyz;vSurfaceNormal=normalize(mat3(modelMatrix)*detailNormal);`);
   shader.fragmentShader=`${varying}uniform sampler2D surfaceMap;uniform float surfaceScale;uniform float surfaceStrength;uniform float surfaceVariation;float materialNoise(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
float materialWeather(vec2 p){vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(materialNoise(cell),materialNoise(cell+vec2(1.,0.)),f.x),mix(materialNoise(cell+vec2(0.,1.)),materialNoise(cell+vec2(1.)),f.x),f.y);}\n`+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 detailN=abs(vSurfaceNormal);vec2 detailUV=detailN.y>detailN.x&&detailN.y>detailN.z?vSurfaceWorld.xz:detailN.x>detailN.z?vSurfaceWorld.zy:vSurfaceWorld.xy;
 if(surfaceStrength>0.)diffuseColor.rgb*=mix(vec3(1.),texture2D(surfaceMap,detailUV*surfaceScale).rgb,surfaceStrength);
 float weather=materialWeather(detailUV*.24)*.78+materialNoise(detailUV*29.)*.22;diffuseColor.rgb*=1.-surfaceVariation+weather*surfaceVariation*2.;
 diffuseColor.rgb*=mix(.90,1.,smoothstep(0.,2.,vSurfaceWorld.y));`);
  };m.customProgramCacheKey=()=>`world-surface-v2-${!!map}`;return m;
 }
 const road=surface(0xc2c8c5,{map:asphalt,scale:.32,strength:.90,roughness:.94,variation:.12});
 const roof=surface(0x798076,{map:asphalt,scale:1.1,strength:.8,roughness:.97});
 const brickWall=surface(0xf6eade,{map:brick,scale:.8,strength:1,roughness:.94,variation:.025});
 const bricks=[brickWall,surface(0xcdbca9,{map:brick,scale:.8,strength:1}),surface(0xe0c4ad,{map:brick,scale:.8,strength:1})],roofs=[roof,surface(0x565b59,{map:asphalt,scale:1.1,strength:.8}),surface(0x756452,{map:asphalt,scale:1.1,strength:.8})],patch=surface(0x909994,{map:asphalt,scale:.32,strength:.9,variation:.03});
 const stucco=surface(0xd3c7b2,{roughness:.95,variation:.08});
 const grass=surface(0x70825a,{roughness:1,variation:.18});
 const metal=own(new T.MeshStandardMaterial({color:0xb9c4c0,roughness:.27,metalness:.8}));
 const glass=own(new T.MeshPhysicalMaterial({color:0x233d49,roughness:.22,metalness:.08,clearcoat:.4,clearcoatRoughness:.18,envMapIntensity:.75}));
 const leaf=own(new T.MeshStandardMaterial({map:foliage,color:0xd5debe,alphaTest:.48,alphaToCoverage:true,side:T.DoubleSide,roughness:1,envMapIntensity:.25}));
 const leafDepth=own(new T.MeshDepthMaterial({map:foliage,alphaTest:.48,side:T.DoubleSide,depthPacking:T.RGBADepthPacking}));
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,15,64,64,62);gradient.addColorStop(0,'rgba(0,0,0,.8)');gradient.addColorStop(.6,'rgba(0,0,0,.5)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const shadowTexture=new T.CanvasTexture(shadowCanvas);textures.push(shadowTexture);const contactShadow=own(new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.6,depthWrite:false,toneMapped:false}));
 const paints=new Map();function paint(color){if(!paints.has(color))paints.set(color,own(new T.MeshPhysicalMaterial({color,roughness:.28,metalness:.38,clearcoat:1,clearcoatRoughness:.2,envMapIntensity:.8})));return paints.get(color);}
 function dispose(){disposed=true;textures.forEach(t=>t.dispose());owned.forEach(m=>m.dispose());}
 return {road,roof,bricks,roofs,patch,contactShadow,brickWall,stucco,grass,metal,glass,leaf,leafDepth,paint,surface,dispose};
}
