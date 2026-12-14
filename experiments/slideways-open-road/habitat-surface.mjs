import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {rng} from './habitat-route.mjs'

export const scans=['pine-relief','hardwood','hardwood-relief','ground-relief']
function texture(name){
 const map=new T.TextureLoader().load(document.getElementById(name)?.src||'./'+name+'.webp',()=>dispatchEvent(new Event('roadtexture')))
 if(name==='hardwood')map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}

// A 12 x 36 metre repair sheet. Red is tar, green is infill, the remaining channel is reserved.
function repairs(){
 const c=document.createElement('canvas');c.width=768;c.height=2048
 const p=c.getContext('2d'),rand=rng(818)
 p.fillStyle='black';p.fillRect(0,0,c.width,c.height)
 for(let j=0;j<7;j++){
  const x=130+rand()*480,y=rand()*1800,w=38+rand()*120,h=60+rand()*160
  p.fillStyle='#008500';p.strokeStyle='#940000';p.lineWidth=2
  p.beginPath();p.moveTo(x,y)
  for(let i=0;i<=52;i++){
   const a=i/13,b=Math.floor(a),f=a-b
   p.lineTo(x+(b===0?f:b===1?1:b===2?1-f:0)*w+rand()*3,y+(b===1?f:b===2?1:b===3?1-f:0)*h+rand()*3)
  }
  p.fill();p.stroke()
 }
 for(let j=0;j<46;j++){
  let x=rand()*768,y=rand()*2048,a=rand()*6.28
  p.strokeStyle=j%4?'#7b0000':'#ec0000';p.lineWidth=.6+rand()*2.7;p.beginPath();p.moveTo(x,y)
  for(let i=0;i<33;i++){
   a+=(rand()-.5)*1.25;x+=Math.cos(a)*5;y+=Math.sin(a)*5;p.lineTo(x,y)
  }
  p.stroke()
 }
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 return map
}

export function surfaces(ctx){
 const {land,roadMat,scene}=ctx,enabled={value:0},season={value:0}
 const [pine,wood,relief,ground]=scans.map(texture)
 const repair=repairs()
 // Add the scan slope in world space, so the same bark responds to changing sunlight.
 function patch(mat,key,maps,decl,code,anchor='#include <color_fragment>'){
  const base=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
   base(s)
   Object.assign(s.uniforms,{habitat:enabled,autumnMix:season})
   for(const [k,v] of Object.entries(maps))s.uniforms[k]={value:v}
   s.vertexShader='varying vec3 survey;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec4 spot73=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     spot73=instanceMatrix*spot73;
    #endif
    survey=(modelMatrix*spot73).xyz;
    #include <project_vertex>`)
   s.fragmentShader='varying vec3 survey;uniform float habitat,autumnMix;'+decl+'\n'+s.fragmentShader.replace(anchor,anchor+'\n if(habitat>.5){'+code+'}\n')
  }
  mat.customProgramCacheKey=()=>key
  mat.needsUpdate=true
 }
 const detail=`uniform sampler2D scanSlope,soilTex;`
 const soil={scanSlope:ground,soilTex:land.verge.map}
 const lawns=new Set([land.lawn])
 scene.traverse(m=>{if(m.material?.map===land.lawn.map)lawns.add(m.material)})
 for(const mat of lawns)patch(mat,'meadow73',soil,detail,`
  vec2 spot=survey.xz;
  float gaps=texture2D(soilTex,spot*.028).g;
  vec3 earth=texture2D(soilTex,spot*.26).rgb;
  float cover73=smoothstep(.048,.225,gaps+earth.r*.17);
  vec3 grass73=texture2D(map,spot*.195).rgb*vec3(.72,1.12,.58);
  grass73*=.9+smoothstep(-.3,.3,sin(spot.x*1.77+spot.y*.28))*.18;
  vec2 ridges=texture2D(scanSlope,spot*.26).xy-.5;
  diffuseColor.rgb=mix(earth*vec3(1.32,1.24,1.06),grass73,cover73)*(.94+ridges.x*.9-ridges.y*.65);
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.19,.86,.54),autumnMix);
 `)
 patch(land.materials.trunk,'trunk73',{pineSlope:pine,hardwood:wood,woodSlope:relief},
 'uniform sampler2D pineSlope,hardwood,woodSlope;',`
  float hardwoodMix=step(.51,fract(sin(barkOrigin.x+barkOrigin.y*4.)*13.));
  vec2 pos=vec2(vMapUv.x*.68,survey.y*.47);
  vec3 grain=mix(texture2D(map,pos).rgb,texture2D(hardwood,pos).rgb,hardwoodMix);
  vec2 relief73=mix(texture2D(pineSlope,pos).xy,texture2D(woodSlope,pos).xy,hardwoodMix)-.5;
  diffuseColor.rgb=grain*clamp(.96+1.45*relief73.x-.95*relief73.y,.32,1.85);
 `)
 const trunk=land.materials.trunk,bark=trunk.onBeforeCompile
 trunk.onBeforeCompile=s=>{
  bark(s)
  s.vertexShader='varying vec2 barkOrigin;\n'+s.vertexShader.replace('spot73=instanceMatrix*spot73;', 'spot73=instanceMatrix*spot73; barkOrigin=instanceMatrix[3].xz;')
  s.fragmentShader='varying vec2 barkOrigin;\n'+s.fragmentShader
 }
 patch(roadMat,'seals73',{sheet73:repair,ground73:ground},'uniform sampler2D sheet73,ground73;',`
  vec2 spot=survey.xz;
  vec2 fix=texture2D(sheet73,spot*vec2(.082,.027)).rg;
  vec2 erode=texture2D(ground73,spot*.24).xy-.5;
  diffuseColor.rgb*=1.-fix.x*.81-fix.y*.48+.28*erode.x;
  roughnessFactor=mix(roughnessFactor,.31,fix.x);
  normal=normalize(normal+mat3(viewMatrix)*vec3(erode.x,0.,erode.y)*.095);
 `,'#include <normal_fragment_maps>')
 for(const [name,mat] of Object.entries({siding:land.materials.siding,brick:land.materials.brick})){
  patch(mat,name+'73',{wood73:wood,grain73:ground},'uniform sampler2D wood73,grain73;',`
   vec2 pos=vec2(survey.x+survey.z,survey.y);
   float grain73v=texture2D(wood73,pos.yx*vec2(1.,.24)).r;
   float stain=texture2D(grain73,pos*.19).x;
   diffuseColor.rgb*=.71+.37*stain+min(.41,grain73v*1.3);
   diffuseColor.rgb*=.65+.35*smoothstep(.1,1.5,survey.y+.34*stain);
  `)
 }
 // The road paint, slab joints, roof shingles and galvanized rails are
 // different instances of the existing common box material.
 const common=ctx.mat,base=common.onBeforeCompile
 common.onBeforeCompile=s=>{
  base(s)
  s.uniforms.age73=enabled;s.uniforms.relief73={value:ground}
  s.vertexShader='varying vec3 dim73,local73;\n'+s.vertexShader.replace('paintLine=float(', 'dim73=span; local73=position*span; paintLine=float(')
  s.fragmentShader='varying vec3 dim73,local73;uniform float age73;uniform sampler2D relief73;\n'+s.fragmentShader.replace('#include <opaque_fragment>', `
   if(age73>.5){
    vec2 address73=slab.xz+vec2(0.,slab.y);
    float grit73=texture2D(relief73,address73*.63).r;
    if(paintLine>.5)outgoingLight*=.45+.55*smoothstep(.18,.49,grit73);
    else if(dim73.y<.17&&dim73.x>1.8&&dim73.z>4.){
     vec2 seams=abs(fract(local73.xz/1.67)-.5);
     outgoingLight*=(.8+grit73*.33)*(1.-.48*smoothstep(.489,.5,max(seams.x,seams.y)));
    }else if(dim73.x>6.&&dim73.y<.51&&dim73.z>10.){
     vec2 rows=local73.xz*vec2(3.3,2.25);
     rows.y+=.5*mod(floor(rows.x),2.);
     float fade73=1.-smoothstep(.15,.95,fwidth(rows.x));
     vec2 seams=abs(fract(rows)-.5);
     outgoingLight*=.93+.15*grit73-.38*fade73*smoothstep(.443,.5,max(seams.x,seams.y));
    }else if(dim73.x<.23&&dim73.z>8.)outgoingLight*=.58+grit73*.73;
   }
   #include <opaque_fragment>`)
 }
 const seen=new WeakSet()
 return g=>{
  enabled.value=Number(g.treatment>0);season.value=Number(g.life.season===1)
  // County strips stream into the scene as the player changes district.
  for(const group of scene.children){
   if(!group.visible||!group.isGroup||seen.has(group))continue
   seen.add(group)
   for(const m of group.children){
    const mat=m.material
    if(!mat||seen.has(mat))continue
    if(mat!==roadMat&&mat.map===roadMat.map&&mat.isMeshLambertMaterial){
     seen.add(mat)
     patch(mat,'ruts73',soil,detail,`
      vec2 spot=survey.xz;
      float rough=texture2D(scanSlope,spot*.37).x;
      float rut=abs(abs(abs(vMapUv.x*9.)-2.18)-.83);
      vec3 gravel73=texture2D(soilTex,spot*.37).rgb;
      diffuseColor.rgb=gravel73*vec3(2.02,1.49,1.01)*(.68+rough*.75)*(.52+.48*smoothstep(.07,.43,rut+.11*rough));
     `)
    }
    if(mat.isMeshStandardMaterial&&mat.color.getHex()===0x367887){
     seen.add(mat)
     patch(mat,'lake73',{clock73:land.time.value},'uniform float clock73;',`
      float ripple73=sin(survey.x*7.1+clock73*2.4+sin(survey.z*3.))+sin(survey.z*16.-clock73*1.8+sin(survey.x*5.));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.09*ripple73,0.,.035*ripple73));
      diffuseColor.rgb*=.81+.22*ripple73;
     `,'#include <normal_fragment_maps>')
     const before=mat.onBeforeCompile
     mat.onBeforeCompile=s=>{before(s);s.uniforms.clock73=land.time}
    }
   }
  }
 }
}
