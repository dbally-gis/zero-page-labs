import * as T from '../maritime/vendor/three-0.160.1.module.min.js'

// Pack aggregate slopes, fine stone colour and a repair mask into one mip chain.
export function pavement(size=512){
 let seed=917
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const n=size*size,h=new Float32Array(n),data=new Uint8Array(4*n)
 for(let i=0;i<n;i++)h[i]=random()**2
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,k=4*i
  data[k]=128+116*(h[y*size+(x+1)%size]-h[y*size+(x+size-1)%size])
  data[k+1]=128+116*(h[(i+size)%n]-h[(i+n-size)%n])
  data[k+2]=255*h[i]
 }
 for(let j=0;j<7;j++){
  let x=random()*size,y=random()*size,dir=random()*6.28
  for(let k=0;k<size*.54;k++){
   dir+=.52*(random()-.5);x+=Math.cos(dir);y+=Math.sin(dir)
   const i=4*(Math.floor((y+size)%size)*size+Math.floor((x+size)%size))
   data[i+3]=255
  }
 }
 return data
}
export function surface(mat,scan,level,clock,raining={value:1}){
 const grain=new T.DataTexture(pavement(),512,512)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true
 grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.anisotropy=4;grain.needsUpdate=true
 const base=mat.onBeforeCompile
 mat.onBeforeCompile=s=>{
  base(s)
  Object.assign(s.uniforms,{stone:{value:grain},earth:{value:scan},quality:level,wetTime:clock,raining})
  s.fragmentShader=`uniform sampler2D stone,earth;
  uniform float quality,wetTime,raining;
  `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 relief=vec2(0.);
   float wetPatch=0.,seal=0.,fleck=0.;
   if(quality>.5 && cover<.95){
    vec2 worldXZ=wetPos.xz;
    vec4 gravel=texture2D(stone,worldXZ*.57);
    vec2 macroUV=worldXZ*.047;
    float irregular=texture2D(earth,macroUV).r;
    float wear=texture2D(earth,worldXZ.yx*.183+irregular*.04).g;
    float lateral=abs(dot(worldXZ-roadAxis.xy,roadAxis.zw));
    float tire=exp(-5.*pow(abs(abs(lateral-2.15)-.84),2.));
    seal=texture2D(stone,worldXZ*.066+vec2(.017*wear,.012*irregular)).a;
    fleck=gravel.b-.33;
    wetPatch=damp*smoothstep(.12,.52,1.4*irregular+.77*wear+.22*tire+.14*sin(lateral*3.+sin(dot(worldXZ,roadAxis.wz)*.51)));
    relief=(gravel.rg-.5)*(.23-.18*wetPatch);
    if(quality>1.5 && raining>.5){
     vec2 cell=worldXZ*2.4;
     vec2 q=fract(cell)-.5;
     float age=fract(wetTime*1.65+fract(sin(dot(floor(cell),vec2(13.7,49.1)))*453.41));
     float crest=(length(q)-age*.42)*58.;
     relief+=q*exp(-crest*crest*.21)*(1.-age)*wetPatch*.19;
    }
    relief*=1.-cover;
    normal=normalize(normal+mat3(viewMatrix)*vec3(relief.x,0.,relief.y));
    roughnessFactor=mix(.78,.19,wetPatch)+.1*fleck;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.86,.93),damp)*(.91+.55*fleck+.67*wear-.22*tire-.52*seal);
   }`).replace('uv.y+=.015*ripple+.033*(grit-.14);',`
    if(quality<.5)uv.y+=.015*ripple+.033*(grit-.14);
    else{
     uv+=relief*.23+vec2(.001,.004)*ripple;
     pool=clamp(.12+.85*wetPatch-.35*seal,0.,1.);
     outgoingLight*=.87+.32*fleck;
    }`)
 }
}
// Alternate autumn crown with smaller leaf groups, lit edges and gaps for sky.
export function autumn(land){
 const mat=land.materials.canopy,depth=land.depth.canopy,base=mat.map
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 let seed=51
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<216;i++){
  const a=rand()*Math.PI*2,r=Math.sqrt(rand())*193,x=256+r*Math.cos(a),y=256+r*Math.sin(a)
  for(let j=0;j<74;j++){
   const dx=(rand()-.5)*72,dy=(rand()-.5)*66
   ctx.fillStyle='hsl('+(30+rand()*34)+',42%,'+(92-y*.072-dy*.26-24*rand())+'%)'
   ctx.beginPath();ctx.ellipse(x+dx,y+dy,3+rand()*3,5+rand()*6,rand()*3,0,Math.PI*2);ctx.fill()
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return tier=>{
  mat.map=depth.map=tier===2?map:base
  if(tier===2)mat.color.set(0xffc789)
 }
}

// World-scale courses follow each building, including houses on curved streets.
export function cladding(brick){
 const mat=new T.MeshLambertMaterial()
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 facade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   facade=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`)
  s.fragmentShader='varying vec3 facade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 wall=vec2(facade.x+facade.z,facade.y);
   vec2 units=wall*vec2(3.72,${brick?'10.4':'5.4'});
   units.x+=mod(floor(units.y),2.)*.5;
   float fade=1.-smoothstep(.24,.95,fwidth(units.y));
   vec2 line=abs(fract(units)-.5);
   float seam=smoothstep(.405,.49,line.y);
   float tone=fract(sin(dot(floor(units),vec2(52.13,16.37)))*873.7);
   ${brick?`seam=max(seam,smoothstep(.46,.49,line.x));
   diffuseColor.rgb*=1.+fade*(tone-.5)*.38;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.38,.3),seam*.54*fade);`:
   `diffuseColor.rgb*=1.+fade*(.12*(fract(units.y)-.5)-.33*seam);`}
  `)
 }
 mat.customProgramCacheKey=()=>brick?'county-brick':'county-siding'
 return mat
}
