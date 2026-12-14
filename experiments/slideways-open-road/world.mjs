import {depotFace,lotSurface} from './yard-materials.mjs'
import {mirrorSpec,backupSpec} from './mirror-field.mjs'
import {closeModels} from './county-models.mjs'
import {lettering} from './driving-side.mjs'
import {cladding} from './showcase.mjs'
import {chassis,panelGeometry,finish as lacquer} from './coachwork.mjs'
import {trafficModel,residentRig} from './cedar-models.mjs'
import {roadView} from './roadcraft-view.mjs'
import {yardView} from './yard-view.mjs'
import {eyeSide,forwardAxis,mirrorLayout,projectSeat} from './driver-seat.mjs'
import {eyeHeight,verticalFov} from './sight.mjs'
import {trainingView} from './training-view.mjs'
import {district} from './district.mjs'
import {playerCar,atmosphere} from './exterior.mjs'
import {county} from './county.mjs'
import {wildlife,countryside} from './wild.mjs'
import {elevation,grade} from './living.mjs'
import {interior} from './visit.mjs'
import {services} from './town.mjs'
import {streets,residents} from './streets.mjs'
import {countyLight} from './community.mjs'
import {dist,edges,lightAt,destination,shift,point} from './network.mjs'
import {cabin} from './cabin.mjs'
import {landscape,ornament,suburban} from './landscape.mjs'
import {climate,motion} from './climate.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {at,wrap,length,lane,cafe,home,crossings,clamp} from './drive.mjs'
const PI=Math.PI
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function texture(grass){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d'),r=random(104)
 ctx.fillStyle=grass?'#89984c':'#595858';ctx.fillRect(0,0,512,512)
 for(let i=0;i<48000;i++){
  ctx.fillStyle=r()<.5?'#16140a35':'#ffeebb27'
  ctx.fillRect(r()*512,r()*512,r()*3,grass?r()*8:2)
 }
 if(!grass){
  for(let x of [60,184,315,445]){
   const grad=ctx.createLinearGradient(x-34,0,x+34,0)
   grad.addColorStop(0,'#16141500');grad.addColorStop(.5,'#16141533');grad.addColorStop(1,'#16141500')
   ctx.fillStyle=grad;ctx.fillRect(x-34,0,68,512)
  }
  ctx.strokeStyle='#231e1d9a';ctx.beginPath()
  for(let i=0;i<17;i++)ctx.lineTo(80+i*6,100+r()*12+i*3)
  ctx.stroke()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 return map
}
import {contactScene,reviewShot} from './contact-motion.mjs'
import {recoil} from './impact.mjs'
import {breakers} from './breaker-view.mjs'
import {detail as roadDetail} from './detail-level.mjs'
export function world(canvas,display,extension,cinematic=false){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const cabinView=cabin(renderer,display)
 const windshield=new T.CanvasTexture(document.getElementById('dash'))
 windshield.colorSpace=T.SRGBColorSpace;windshield.generateMipmaps=false;windshield.minFilter=T.LinearFilter
 const front=new T.Scene()
 front.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:windshield,transparent:true,depthTest:false})))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.06,650)
 scene.add(cam)
 const ambient=new T.HemisphereLight(0xfff6eb,0xa5998c),sun=new T.DirectionalLight()
 scene.add(ambient,sun,sun.target)
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:260})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.0003
 const sky=new T.Mesh(new T.SphereGeometry(550,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{topColor:{value:new T.Color()},bottomColor:{value:new T.Color()},day:{value:1},sunDir:{value:new T.Vector3()},shine:{value:1},seconds:{value:0}},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
  uniform vec3 topColor,bottomColor;uniform float day,shine,seconds;uniform vec3 sunDir;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
  float noise(vec2 p){vec2 f=fract(p); f=f*f*(3.-2.*f);vec2 i=floor(p);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){vec3 d=normalize(dir);float h=max(.0,d.y);
  vec3 col=mix(bottomColor,topColor,smoothstep(0.,.48,h));
  vec2 uv=d.xz/(h+.06)*2.+vec2(.009*seconds,0.);
  float n=noise(uv)*.54+noise(uv*2.7)*.29+noise(uv*7.)*.17;
  col=mix(col,vec3(.99,.93,.87),smoothstep(.50,.77,n)*smoothstep(.01,.15,h)*day*.75);
  float s=max(0.,dot(d,sunDir));
  col+=vec3(1.,.75,.41)*(pow(s,35.)*.44+pow(s,5800.)*3.)*shine;
  col+=smoothstep(.997,.9999,hash(floor(d.xy*800.+d.z*124.)))*.65*(1.-day)*smoothstep(.03,.25,h);
  float ridge=.024+.095*noise(d.xz*5.)+.024*noise(d.xz*21.);
  col=mix(col,bottomColor*vec3(.52,.65,.66),.74*(1.-smoothstep(ridge-.003,ridge,d.y)));
  col=mix(col,bottomColor*vec3(.36,.49,.53),.72*(1.-smoothstep(ridge*.53-.004,ridge*.53,d.y)));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 const land=landscape(random(349))
 const roadMat=new T.MeshStandardMaterial({map:texture(false)}),groundMat=new T.MeshLambertMaterial({map:texture(true)})
 // A patchy sky sheen only shows at shallow angles on wet asphalt.
 const cover={value:0}
 const noonSky=new T.Color(0x388ecd),dayHaze=new T.Color(0xd7e9f3),damp={value:0},horizon={value:new T.Color()}
 roadMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{damp,horizon,cover})
  shader.fragmentShader='uniform float cover;uniform float damp;uniform vec3 horizon;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Break up recurring tire bands at a second scale. Fade fine grain before it shimmers.
   vec2 p=vMapUv*vec2(14.,3.);
   float detail=1.-smoothstep(8.,36.,length(vViewPosition));
   float aggregate=texture2D(map,mat2(.79,.61,-.61,.79)*vMapUv*3.71).r;
   outgoingLight*=1.+detail*clamp((aggregate-.095)*1.15,-.12,.13);
   float sheenNoise=sin(p.x+sin(p.y*.43)*2.)*.14+sin(p.y*2.13+p.x*.5)*.11;
   float water=smoothstep(.41,.74,.43+sheenNoise+.08*sin(p.x*3.21+p.y*4.77)+.1*sin(p.y*.82));
   outgoingLight=mix(outgoingLight,vec3(.82,.86,.88)*(.13+length(outgoingLight)),cover*(.78+.2*water));
   float grazing=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
   float film=damp*water*(1.-cover);
   outgoingLight*=1.-film*.19;
   outgoingLight=mix(outgoingLight,horizon,damp*.085*grazing+film*.36*pow(grazing,3.)*(.91+aggregate));
   #include <opaque_fragment>`)
 }
 const ground=new T.Mesh(new T.PlaneGeometry(6600,6600),groundMat)
 groundMat.map.repeat.set(400,400);ground.rotation.x=-PI/2;ground.position.set(720,-.84,0);ground.receiveShadow=true;scene.add(ground)
 let r=random(588)
 const pick=a=>a[Math.floor(r()*a.length)]
 const geo={box:new T.BoxGeometry(),leaf:new T.DodecahedronGeometry(.5,0),pine:new T.ConeGeometry(.5,1,8),pole:new T.CylinderGeometry(.5,.5,1,10)}
 Object.assign(geo,land.shapes)
 if(cinematic){
  geo.siding=geo.brick=geo.box
  land.materials.siding=cladding(false);land.materials.brick=cladding(true)
  geo.parked=panelGeometry(chassis(),true)
  geo.glazing=panelGeometry([[-1.34,.82,.902,.967],[-.55,.839,.896,1.498],[.11,.851,.91,1.557],[.69,.827,.91,1.505],[1.63,.81,.935,1.017]])
  land.materials.parked=lacquer(0xffffff);land.materials.glazing=lacquer(0x344957,true)
 }
 const mat=new T.MeshLambertMaterial(),dummy=new T.Object3D()
 const groups=[],signs=new Map(),signals=[],lamps=[]
 let batches,group,origin
 function place(x,y,z){
  const c=Math.cos(origin.h),s=Math.sin(origin.h)
  const X=origin.x+c*x+s*z,Z=origin.z+s*x-c*z
  return [X,y+elevation(X,Z),Z]
 }
 function prop(type,x,y,z,w,h,l,color,rot=0,tilt=0){
  dummy.position.set(...place(x,y,z));dummy.rotation.set(0,-origin.h+rot,tilt,'YXZ')
  dummy.scale.set(w,h,l);dummy.updateMatrix()
  ;(batches[type]??=[]).push([dummy.matrix.clone(),color])
 }
 const box=(...a)=>prop('box',...a),pole=(x,h,z,w=.16)=>prop('pole',x,h/2,z,w,h,w,0x5c5044)
 function sign(x,y,z,w,h,label,bg='#12635b',rot=0){
  const key=label+bg+w+h
  if(!signs.has(key)){
   const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
   const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
   ctx.fillStyle=ctx.strokeStyle='#fff6d8';ctx.lineWidth=8;ctx.strokeRect(9,9,c.width-18,c.height-18)
   ctx.font='900 '+Math.round(c.height*.59)+'px Helvetica, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
   lettering(ctx,label,384,c.height*.54,704)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   signs.set(key,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  }
  const m=new T.Mesh(new T.PlaneGeometry(w,h),signs.get(key))
  m.position.set(...place(x,y,z));m.rotation.y=-origin.h+rot;group.add(m)
 }
 function tree(x,z,h,pine){
  prop('trunk',x,h*.31-.33,z,h*.05,h*.69+.7,h*.05,0xffffff,r()*3)
  if(pine){
   const narrow=r()<.35?.32:.53
   for(let k=0;k<3;k++){
    const width=h*(narrow-.067*k)
    prop('fir',x,h*(.45+k*.184),z,width,h*.61,width,pick([0x326241,0x467346,0x527f4d,0x275940]),r()*5)
   }
  }else for(let k=0;k<6;k++){
   const a=k*2.4,rad=k===5?0:h*.236
   const w=h*(.57+r()*.27)
   prop('trunk',x+Math.cos(a)*rad*.47,h*.52,z+Math.sin(a)*rad*.47,h*.021,h*.36,h*.021,0xdec5ad,a,-.82)
   prop('canopy',x+Math.cos(a)*rad,h*(k===5?.91:.62+r()*.17),z+Math.sin(a)*rad,w,w*.84,w,pick([0x648638,0x95ae48,0x527233,0x739338,0x577834]),r()*6,r()*.4)
  }
 }
 function house(side){
  const x=side*23,wall=pick([0xb86b51,0xeccda7,0xc6c6a9,0x98afae,0xd9ac89]),roof=pick([0x534640,0x564d48,0x444750])
  prop(cinematic?'siding':'box',x,1.85,0,11,3.7,17,wall)
  if(cinematic){
   const trim=0xf6e7cf,iron=0x283136
   // Vary the street elevation on a fixed lot without consuming the simulation RNG.
   const lot=Math.floor(origin.x*.027+origin.z*.063+side*5)
   box(side*16.82,3.46,0,.17,.19,18.4,trim)
   for(const end of [-1,1]){
    box(side*17.32,1.72,end*8.36,.16,3.44,.16,trim)
    for(let i=0;i<5;i++)box(x,4.09+i*.107,end*8.61,1.26-i*.12,.06,.12,iron)
   }

   const mail=side*7.72
   box(mail,.59,2,.12,1.14,.12,0x604432)
   box(mail,1.21,2,.56,.29,.35,lot%2?0x24464c:0x813c28)
   box(mail,1.37,2,.59,.04,.39,iron)
   box(mail,1.4,1.817,.04,.31,.025,0xd13b1f)
   if(lot%3)for(let k=0;k<2;k++){
    const z=-1.9+.68*k
    box(side*8,.53,z,.6,.94,.59,k?0x255377:0x294337)
    box(side*8,1.04,z,.67,.1,.64,iron)
    for(const end of [-1,1])prop('pole',side*8.2,.13,z+end*.25,.25,.08,.25,iron,Math.PI/2,Math.PI/2)
   }
   for(let j=-5;j<=5;j++)box(side*4.61,.038,j*.078,.31,.016,.042,iron)
   for(const end of [-1,1])for(const dx of [-2.7,2.7]){
    box(x+dx,1.86,end*8.57,1.62,1.97,.14,0xf5e5ca)
    prop('lit',x+dx,1.86,end*8.67,1.37,1.73,.07,0x324650)
    box(x+dx,1.86,end*8.72,1.37,.074,.046,0xefead7)
    box(x+dx,1.86,end*8.72,.065,1.74,.046,0xefead7)
    for(const j of [-1,1])box(x+dx+j*1.02,1.86,end*8.58,.36,1.93,.13,roof)
   }
   for(let j=0;j<8;j++)box(side*12.53,.69,j-1,.084,.99,.09,0xf9eada)
   box(side*12.53,1.22,2.5,.172,.13,7.55,0xffedda)
   box(x,3.62,8.56,11,.15,.14,0xf1e4d1)
  }
  for(const a of [-1,1])box(x+a*2.95,4.5,0,6.8,.4,18.4,roof,0,-a*.34)
  box(x,4.12,0,6,1,17,wall)
  box(x+1,5,5,1.1,3,1.25,0x975b47)
  box(side*11.35,.01,-5,13.1,.05,5,0xbdb29d)
  box(side*17.4,1.38,-5,.3,2.76,5.5,0xede3d4)
  for(let j=1;j<6;j++)box(side*17.2,j*.44,-5,.08,.03,5.4,0x9f9386)
  for(const z of [0,3,6]){
   box(side*17.38,1.7,z,.27,1.95,1.9,0xf8ead6)
   prop('lit',side*17.21,1.7,z,.1,1.62,1.58,0x345463)
   box(side*17.09,1.7,z,.15,.07,1.65,0xeae1cc)
   box(side*17.14,1.7,z,.1,1.65,.08,0xffefd3)
  }
  const style=Math.abs(Math.floor(origin.x*.13+origin.z*.29))%4
  box(side*17.18,1.23,-2,.26,2.5,1.34,[0x235048,0x922e24,0x243d61,0x734624][style])
  prop('lit',side*16.94,2.27,-2.98,.24,.45,.24,0xffda81)
  if(style===1||style===3){
   for(const z of [2,6]){
    box(side*12.65,.5,z,.74,.93,.74,0xb35635)
    box(side*12.65,1,z,.93,.59,.93,0x537641)
   }
  }
  if(style===2)for(let j=0;j<5;j++)box(side*10,.21,1+j*1.3,1,.42,1.12,0x4d692c)
  prop('lit',side*17,1.8,-2,.15,.61,.81,0x607775)
  box(side*14.96,.1,3,5,.26,9.2,0xa59b8b)
  for(let i=0;i<14;i++)box(side*17.47,.3+i*.24,3,.12,.04,10.4,0xa39480)
  box(side*15,2.97,3,5,.24,9,roof)
  for(const z of [-1,3,7])box(side*12.8,1.5,z,.22,3,.22,0xf2e3cc)
  pole(side*5.9,1.1,0,.12);box(side*5.9,1.18,0,.58,.32,.34,0x31444b);box(side*5.9,1.36,-.2,.17,.18,.05,0xde4730)
  if(r()>.19)tree(side*(8.9+r()*2),8+r()*5,6+r()*10,r()<.28)
  if(r()<.42){
   box(x,5.81,-4.4,8,4.3,7.6,wall)
   for(const a of [-1,1])box(x+a*2.22,8.47,-4.4,5,.31,8.6,roof,0,-a*.32)
   for(const a of [-1,1]){
    box(side*18.9,6.4,-4.4+a*1.9,.26,1.92,1.38,0xfff3cd)
    box(side*18.74,6.4,-4.4+a*1.9,.12,1.66,1.13,0x294654)
   }
  }
  if(r()<.54){
   const px=10.6*side,paint=pick([0x9c3c29,0x25475c,0x537065,0xe6ded3,0x47484b])
   if(cinematic){
    prop('parked',px,.04,-5,1,1,1,paint,side*PI/2)
    prop('glazing',px,.04,-5,1,1,1,0xffffff,side*PI/2)
    box(px,1.58,-5,1.22,.08,1.31,paint)
   }else{
    box(px,.68,-5,4.55,.88,1.99,paint);box(px,1.32,-5,2.64,.58,1.78,0x24333b)
    box(px,1.65,-5,2.7,.14,1.87,paint)
   }
   box(px-side*2.3,.47,-5,.1,.18,1.9,0x161e22)
   box(px-side*2.32,.49,-5,.1,.16,.49,0xe3deb9)
   box(px,1.29,-5,.11,.57,cinematic?1.69:1.85,paint)
   for(const a of [-1,1]){
    for(const b of [-1,1]){
     prop('pole',px+a*1.45,.39,-5+b*.93,.8,.26,.8,0x191b1b,Math.PI/2,Math.PI/2)
     prop('pole',px+a*1.45,.39,-5+b*1.071,.45,.04,.45,0x93918d,Math.PI/2,Math.PI/2)
    }
    box(px-side*2.29,.86,-5+a*.68,.07,.23,.42,0xf9e6bc)
   }
  }
  if(r()<.38){
   for(let i=0;i<12;i++)box(side*(9+i*.49),.83,-12,.42,1.7,.17,0xb89264)
  }
  for(let i=0;i<16;i++)prop('leaf',side*(10+r()*1.5),.22,r()*5, .44,.48,.51,pick([0xd68336,0xffda68,0x557f36,0x6b8835,0x879c47]),r())
  for(let k=0;k<7;k++)prop('leaf',side*12,.5,k+1,1.65,1.4,1.6,0x617d38,r())
 }
 function ribbon(start,end,left,right,y,material){
  const p=[],uv=[],idx=[]
  for(let s=start;s<=end;s++){
   for(const [u,d] of [[0,left],[1,right]]){
    const a=at(s,d(s));p.push(a.x,y+elevation(a.x,a.z),a.z);uv.push(u,s/9)
   }
   const i=2*(s-start)
   if(s<end)idx.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;group.add(mesh)
 }
 const stripe=new T.MeshLambertMaterial({color:0xede7d4}),yellow=new T.MeshLambertMaterial({color:0xf4b836})
 for(let start=0;start<length;start+=100){
  const end=Math.min(start+100,length)
  begin(at(start+50),80)
  for(const side of [-1,1])land.bank(group,start,end,side)
  ribbon(start,end,()=>-4.8,()=>4.8,0,roadMat)
  if(end>cafe-100&&start<cafe+100)ribbon(start,end,s=>lane(s)-2.32,s=>lane(s)+2.32,.012,roadMat)
  for(const d of [-.15,.15,-4.35,4.35])ribbon(start,end,()=>d-.067,()=>d+.067,.022,Math.abs(d)<1?yellow:stripe)
  for(let s=start;s<end;s+=10){
   origin=at(s)
   const town=suburban(s)
   const nearCross=crossings.some(c=>Math.abs(s-c)<22)
   for(const side of [-1,1]){
    const shop=side===1&&Math.abs(s-cafe)<112
    if(Math.abs(s-2190)<=20){
     // Short concrete span over Cedar Creek. Leave the asphalt profile intact.
     box(side*4.76,.07,0,.44,.32,10.2,0xa09e92)
     box(side*4.76,1.06,0,.26,.2,10.2,0xdcdacc)
     for(const z of [-4,-2,0,2,4])box(side*4.76,.6,z,.24,.95,.28,0xacaba1)
     if(s===2190)box(side*40,-.48,0,80,.07,42,0x458381)
     continue
    }
    if(!shop&&!nearCross){
     ornament({s,side,r,prop,box,pole,sign,group})
     if(side===1&&(Math.abs(s-3400)<25||Math.abs(s-4100)<25||Math.abs(s-680)<25))continue
     if(town){
      box(side*7.4,-.012,0,1.7,.07,10.2,0xb9ae97)
      if(s%30===0&&!(side===1&&Math.abs(s-home)<24)){
       if(r()<.16&&s>150){tree(side*14,0,15,false);tree(side*18,8,12,true)}
       else house(side)
      }
      if(s%50===0){
       pole(side*5.6,7,0);box(side*4.9,7,0,1.6,.12,.12,0x424b4b);prop('lit',side*4.1,6.88,0,.7,.18,.36,0xffe1a0)
      }
     }else{
      if(s%20===0)box(side*5.38,.48,0,.14,.96,.16,0xfaf0dc)
      tree(side*(9+r()*6),0,8+r()*10,r()<.64)
      for(let k=0;k<3;k++){
       const x=side*(5.6+r()*3)
       prop('leaf',x,-.12,r()*10,1.25,r()+.36,1.16,pick([0x8c9e43,0x627638,0x777964]),r())
       prop('grass',x-.2,.16,r()*10,.77,.92,.7,0x9ca349,r(),r()-.5)
      }
     }
    }
    if(!crossings.some(c=>Math.abs(s-c)<108))for(let k=0;k<3;k++)tree(side*(33+r()*48),r()*10,13+r()*15,true)
   }
  }
  if(start<=cafe&&end>cafe){
   origin=at(cafe)
   box(10,2.2,3,5.7,4.4,19,0xc75336);box(10,4.5,3,6.4,.4,20,0xffebbe)
   box(10,4.96,3,6,.54,19,0x236054)
   // Counter, attendant and striped awning facing the collection lane.
   box(13.04,1.49,0,.32,.73,.66,0xe36629)
   prop('leaf',13.07,2,0,.48,.55,.53,0xac6740)
   box(13.08,2.24,0,.65,.13,.59,0xf3d475)
   for(const side of [-1,1]){
    prop('leaf',13.29,2.04,side*.094,.053,.061,.046,0x231915)
    box(13.23,1.55,side*.28,.43,.17,.17,0xab6a43)
   }
   box(13.305,1.925,0,.033,.021,.122,0x532526)
   box(13.36,1.21,-.32,.23,.32,.21,0xf9d694)
   box(13.36,1.39,-.32,.26,.06,.23,0x2c3035)
   box(12.91,1.93,0,.16,2.3,4.8,0x163d40)
   box(13.18,1.02,0,.69,.1,5,0xffdfaf)
   for(let j=-5;j<=5;j++)box(13.49,3.4,j*.54,1.58,.15,.54,j%2?0xfff0cd:0xf04426,0,-.13)
   sign(13,4.05,0,5,.76,'PICK UP','#126055',PI/2)
   pole(10,8,-14,.34);sign(10,7,-14.18,10,2.2,'SUNRISE DINER','#bb4527')
   sign(10,5.24,-14.18,6,.88,'BREAKFAST  →')
   for(let k=0;k<4;k++)tree(23,k*14-20,10,false)
  }
  if(start===home){
   origin=at(home)
   box(15,2.2,0,10,4.4,12,0x704632)
   box(10,2,0,.21,3.92,8,0xb6bdb1)
   box(15,4.52,0,11,.37,13,0x2a3e40)
   box(7.3,.042,0,5.1,.04,8,0xa69680)
   sign(9.86,3.18,0,5,.94,'104  •  GARAGE','#264440',-PI/2)
  }
  for(const [s,title] of [[home,'HOME  •  104'],[cafe-118,'DINER  ↗'],[800,'PINE RIDGE'],[2130,'CEDAR CREEK'],[cafe+700,'←  CEDAR LOOP'],[length-250,'SPRING HOLLOW']]){
   if(s>=start&&s<end){origin=at(s);pole(6.9,2.8,0);sign(6.9,2.55,-.14,4.4,1.03,title)}
  }
  finish()
 }
 function begin(pos,radius){
  group=new T.Group();batches={};groups.push([pos,group,radius]);scene.add(group);return group
 }
 function finish(){
  for(const [type,items] of Object.entries(batches)){
   const m=new T.InstancedMesh(geo[type],land.materials[type]||mat,items.length)
   items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(color))})
   if(type==='canopy'||type==='fir')m.customDepthMaterial=land.depth[type]
   m.castShadow=type!=='grass';m.receiveShadow=true;group.add(m)
   if(type==='grass')m.userData.near=true
  }
 }
 streets({box,prop,pole,sign,tree,house,begin,finish,setOrigin:p=>{origin=p},roadMat,land,signals,cinematic})
 const stream=county({box,prop,pole,sign,tree:(x,z,h,pine)=>{
  const old=r;r=random(Math.floor((origin.x+x)*773+(origin.z+z)*193))
  tree(x,z,h,pine);r=old
 },begin,finish,setOrigin:p=>{origin=p},roadMat,land,scene,groups,stripe,yellow})
 let roadside
 function block(parent,x,y,z,w,h,l,color,glow=false){
  const m=new T.Mesh(geo.box,glow?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z);m.scale.set(w,h,l);parent.add(m);m.castShadow=!glow;return m
 }
 function car(_,index,paintOverride){
  const a=new T.Group(),paint=pick([0xb34232,0xfdecd1,0x334e65,0x393839,0x568782,0xadaca4])
  if(cinematic&&(!services[index]||services[index]==='delivery')){
   const van=services[index]==='delivery'
   trafficModel(a,paintOverride??(van?0xeadfc7:paint),van,index%3===1)
   scene.add(a);return a
  }
  a.userData.body=block(a,0,.65,0,1.92,.81,4.4,paint);block(a,0,1.26,.14,1.7,.63,2.65,0x233643)
  a.userData.roof=block(a,0,1.59,.14,1.75,.12,2.67,paint);block(a,0,.61,-2.21,.94,.34,.05,0x222321)
  a.userData.head=[];a.userData.brakes=[];a.userData.front=[]
  for(const side of [-1,1]){
   for(const z of [1.41,-1.41]){
    const tire=new T.Mesh(geo.pole,new T.MeshLambertMaterial({color:0x1b1d1d}))
    if(z<0)a.userData.front.push(tire)
    tire.rotation.z=PI/2;tire.scale.set(.77,.26,.77);tire.position.set(side*.91,.385,z);a.add(tire)
   }
   a.userData.head.push(block(a,side*.72,.83,-2.21,.42,.25,.06,0xfff6be,true))
   a.userData.brakes.push(block(a,side*.72,.83,2.21,.42,.25,.06,0xef4025,true))
   block(a,side*.85,1.29,.22,.08,.62,.1,paint)
  }
  const bus=services[index]==='bus',van=!!services[index]&&!bus
  a.userData.lights=[]
  if(services[index]==='rescue')for(const s of [-1,1])a.userData.lights.push(block(a,s*.54,2.54,0,1,.21,.42,s===1?0x287fff:0xff2810,true))
  if(services[index]==='refuse'){
   block(a,0,1.54,2.55,2,1.73,.64,0x397247)
   for(const x of [-.82,.82])block(a,x,1.31,2.92,.13,2,.17,0xf8b22c)
  }
  if(services[index]==='freight'){
   block(a,0,1.99,5.63,2.51,2.81,6.7,0xd2d2cc)
   for(const s of [-1,1])for(const z of [6.4,7.7])block(a,s*1.04,.51,z,.38,1,1,0x242226)
  }
  a.userData.blinkers=[-1,1].map(s=>block(a,s*.91,.96,van?2.31:2.25,.14,.12,.08,0xffb21c,true))
  if(bus||van){
   const color=bus?0xf7af21:services[index]==='refuse'?0x3c8451:0xeadfc7
   block(a,0,1.34,.32,2.07,1.85,3.84,color)
   block(a,0,2.34,.32,2.1,.16,3.89,color)
   block(a,0,1.75,-1.614,1.84,.84,.05,0x29404f)
   block(a,0,1.76,2.25,1.83,.71,.04,0x273746)
   for(const side of [-1,1]){
    for(let n=0;n<(bus?5:1);n++)block(a,side*1.04,1.76,-1.19+n*.74,.045,.71,.64,0x273746)
    block(a,side*1.04,1.17,.34,.05,.18,3.77,bus?0x282522:0x388780)
    a.userData.brakes.push(block(a,side*.84,.86,2.26,.26,.29,.06,0xef4025,true))
   }
  }
  scene.add(a);return a
 }
 const nearModels=cinematic?closeModels(scene):null
 const bird=new T.OrthographicCamera(-6,6,9,-9,.1,32)
 function overhead(g){
  const {x,y,width,height,half}=g.surround.frame
  bird.top=half*height/width;bird.bottom=-bird.top
  bird.updateProjectionMatrix()
  bird.position.set(g.x,14+elevation(g.x,g.z),g.z)
  bird.up.set(Math.sin(g.h),0,-Math.cos(g.h))
  bird.lookAt(g.x,bird.position.y-1,g.z)
  const shadows=renderer.shadowMap.autoUpdate
  try{
   renderer.shadowMap.autoUpdate=false
   outsideCar(g,true,0,false)
   renderer.setViewport(x,y,width,height)
   renderer.setScissor(x,y,width,height);renderer.setScissorTest(true)
   renderer.render(scene,bird)
  }finally{
   renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
   renderer.shadowMap.autoUpdate=shadows;outsideCar(g,false,0,false)
  }
 }
 const outsideCar=playerCar(scene),air=atmosphere(scene),room=interior(renderer)
 const special=[car(null,22),car(null,7)]
 special.forEach(a=>a.visible=false)
 const makeResidents=(scene,block,extras)=>residents(scene,block,extras,cinematic?residentRig:null)
 const cars=Array.from(services,car),updatePeople=makeResidents(scene,block)
 cars.forEach(a=>a.visible=false)
 const drawRoad=roadView(scene,cinematic?roadMat:null)
 const drawYard=yardView(scene,block,cinematic?roadMat:null,depotFace)
 const surfaceFor=lotSurface(roadMat)
 const highlight=new T.Mesh(new T.RingGeometry(.89,1,40),new T.MeshBasicMaterial({color:0xff7849,depthTest:false,transparent:true}))
 highlight.rotation.x=-Math.PI/2;highlight.renderOrder=100;scene.add(highlight)
 const drawTraining=trainingView(scene,block,car,makeResidents)
 const locals=district(scene,block,car)
 const wild=wildlife(scene),rural=countryside(scene)
 const target=new T.Group();scene.add(target)
 for(let i=0;i<2;i++)for(const side of [-1,1]){
  block(target,side*1.77,.04,i?5:-5,.14,.025,3.2,0xffc240,true)
  block(target,side*1.35,.04,i?6.6:-6.6,1,.025,.14,0xffc240,true)
 }
 const marker=new T.Mesh(new T.OctahedronGeometry(.64),new T.MeshBasicMaterial({color:0xffbd27}))
 target.add(marker)
 const beam=new T.SpotLight(0xffe6b9,850,105,.54,.68,1.42)
 scene.add(beam,beam.target);beam.position.set(0,-.4,-1.45);beam.target.position.set(0,-2,-22)
 for(let i=0;i<3;i++){
  const l=new T.PointLight(0xffb45c,65,25,1.7);scene.add(l);lamps.push(l)
 }
 // Render a narrow, horizontally reversed rear camera into the overhead mirror.
 const centerSpec=mirrorSpec(0),sideSpec=mirrorSpec(1)
 const rear=new T.PerspectiveCamera(centerSpec.fov,centerSpec.aspect,.3,650)
 const glass=new T.WebGLRenderTarget(512,128)
 const overlay=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const reflection=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:glass.texture,depthTest:false}))
 reflection.geometry.scale(-1,1,1);reflection.material.side=T.DoubleSide;overlay.add(reflection)
 const rearMask=document.createElement('canvas')
 rearMask.width=512;rearMask.height=128
 const ink=rearMask.getContext('2d')
 const rearTexture=new T.CanvasTexture(rearMask)
 rearTexture.colorSpace=T.SRGBColorSpace
 const obstruction=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:rearTexture,transparent:true,depthTest:false}))
 overlay.add(obstruction)
 let previousMask=''
 const flanks=[-1,1].map(side=>({side,camera:new T.PerspectiveCamera(sideSpec.fov,sideSpec.aspect,.25,650),glass:new T.WebGLRenderTarget(256,138)}))
 let weather,fieldKey,mirrorTime=-1
 addEventListener('roadtexture',()=>{mirrorTime=-1})
 let ratio=1.25
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,ratio));renderer.setSize(innerWidth,innerHeight,false)
  cam.aspect=innerWidth/innerHeight;cam.fov=clamp(72*1.58/cam.aspect,56,77)
  cam.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 const study=extension?.({scene,renderer,roadMat,land,cam,ambient,sun,sky,beam,mat},cinematic)
 let treatment,arena
 return function render(g,mode,look,wipers=false){
  const targetRatio=g.treatment==null&&document.getElementById('quality')?.value==='auto'?[.85,1,1.25][roadDetail]:1.25
  if(targetRatio!==ratio){ratio=targetRatio;resize()}
  if(g.arcade){arena??=breakers(renderer);arena(g);return}
  if(treatment!==g.treatment){mirrorTime=-1;treatment=g.treatment}
  if(g.inside){room(g);return}
  const skyWeather=climate(mode,g.elapsed,g.life)
  const {top,bottom,light,power,fill,fog,solar,front:cloud,snow,day,night,rain,wet,flash,sun:glow,beam:headlights}=skyWeather
  if(mode!==weather){
   mirrorTime=-1;weather=mode;scene.fog=new T.Fog(bottom,mode==='Fog'?3:15,fog)
   roadMat.roughness=wet?.19:.93;roadMat.color.set(wet?0x969ba3:0xffffff)
  }
  const depth=g.life.days?.depth||g.life.pack||0
  cover.value=depth
  if(!land.materials.snow){
   land.materials.snow=new T.MeshLambertMaterial({color:0xeaf4ff,side:T.DoubleSide})
  }
  scene.fog.far=fog
  roadMat.color.set(wet?0x969ba3:0xffffff)
  roadMat.roughness=wet?.22:.91
  const uniforms=sky.material.uniforms
  const morning=mode==='Sunrise'?Math.min(1,g.elapsed/310):mode==='Night'?day:0
  scene.fog.color.set(bottom).lerp(dayHaze,morning).multiplyScalar(.09+.91*day+flash)
  damp.value=wet?Math.max(.32,g.life.days?.puddles??1):0;horizon.value.copy(scene.fog.color)
  uniforms.topColor.value.set(top).lerp(noonSky,morning).multiplyScalar(.12+.88*day+flash)
  uniforms.topColor.value.lerp(scene.fog.color,snow?.84:cloud*.76)
  uniforms.bottomColor.value.copy(scene.fog.color)
  uniforms.day.value=day*(rain?.24:1);uniforms.shine.value=glow
  uniforms.seconds.value=land.time.value=g.elapsed
  land.gust.value=g.life.days?.weatherSeed!=null?1+cloud*(1.8+.58*Math.sin(g.elapsed*1.3)):rain?2.7:1+cloud
  land.materials.lit.emissiveIntensity=night?1.5:rain?.45:0
  ambient.intensity=(mode==='Night'?1.76:fill)*day+.31*(1-day)+flash*2.4;sun.color.set(light).lerp(dayHaze,morning*.62);sun.intensity=(mode==='Night'?2.72:power)*day+.18*(1-day)
  beam.visible=!g.walk&&(headlights||g.life.high)
  beam.distance=g.life.high?162:80;beam.intensity=g.life.high?2200:850
  const nose=shift(g,0,2.35),focus=shift(g,0,26)
  beam.position.set(nose.x,elevation(nose.x,nose.z)+.88,nose.z)
  beam.target.position.set(focus.x,elevation(focus.x,focus.z)+(g.life.high?.43:-.45),focus.z)
  const {roll,pitch,bump}=motion(g)
  const p=g.walk||g,h=p.h
  cam.position.set(p.x,elevation(p.x,p.z)+(g.walk?1.67:eyeHeight(g))+bump,p.z)
  if(!g.walk&&!g.life.camera){
   const lean=eyeSide(g.life)
   const back=g.life.back||0
   cam.position.x+=Math.cos(h)*lean-Math.sin(h)*back;cam.position.z+=Math.sin(h)*lean+Math.cos(h)*back
   cam.position.y+=g.life.headLift||0
  }
  const fov=verticalFov(cam.aspect,g.life.days?.zoom)
  const seated=!g.walk&&!g.life.camera&&!g.observer&&!g.preview&&!g.roadsideImpact
  projectSeat(cam,fov,seated?forwardAxis(look):.5)
  cam.rotation.set(g.walk?-.07:-.048+pitch+grade(g),-h-look,g.walk?0:roll,'YXZ')
  const view=g.walk?0:g.life.camera||0
  stream(p)
  if(view!==3)roadside=null
  if(view===1){
   const a=shift(g,0,1.85)
   cam.position.set(a.x,elevation(a.x,a.z)+1.14+bump,a.z)
  }
  if(view>=2){
   if(g.yard||g.road)roadside={...shift(g,5,6),edge:null}
   else if(!roadside||dist(roadside,p)>41||roadside.edge!==g.edge)roadside={...point(edges[g.edge],g.u+32,6.3),edge:g.edge}
   const a=view===2?shift(g,look*5,-8):roadside
   cam.position.set(a.x,elevation(a.x,a.z)+(view===2?3.65:1.48),a.z)
   const aim=shift(g,0,view===2?6:0)
   if(view===4){
    let nearest=Infinity,vehicle=null
    for(const b of [...g.cars,...(g.actors||[])]){
     if(b.type&&!['car','motorcycle'].includes(b.type))continue
     const d=dist(g,b)
     if(d>3&&d<nearest){vehicle=b;nearest=d}
    }
    if(vehicle){
     const p=shift(vehicle,0,2.32)
     cam.position.set(p.x,elevation(p.x,p.z)+1.58,p.z)
    }else cam.position.set(a.x,elevation(a.x,a.z)+10,a.z)
   }
   if(view===5){
    cam.position.set(g.x,19+elevation(g.x,g.z),g.z+.001)
    cam.lookAt(g.x,0,g.z)
   }else if(view===6){
    const other=g.focusActor&&g.actors.find(b=>b.id===g.focusActor)
    if(other)cam.position.set(other.x,elevation(other.x,other.z)+(other.type==='child'?1.05:other.type==='dog'?.55:1.63),other.z)
    cam.lookAt(g.x,elevation(g.x,g.z)+1,g.z)
   }else cam.lookAt(aim.x,elevation(aim.x,aim.z)+1,aim.z)
  }
  if(g.observer){
   const b=g.observer
   cam.position.set(b.x,elevation(b.x,b.z)+1.53,b.z)
   cam.lookAt(g.x,elevation(g.x,g.z)+1,g.z)
  }
  if(g.preview){
   const a=shift(g,g.preview.side,-g.preview.distance),aim=shift(g,g.preview.offset??0,g.preview.aim??2)
   cam.fov=42;cam.updateProjectionMatrix()
   cam.position.set(a.x,elevation(a.x,a.z)+g.preview.height,a.z)
   cam.lookAt(aim.x,elevation(aim.x,aim.z)+(g.preview.targetHeight??1.02),aim.z)
   cam.rotateY(g.preview.pan??.19)
  }
  if(g.roadsideImpact){
   const fx=g.life.impact
   // Track along the roadway, never laterally through storefronts or trees.
   const {center,eye}=reviewShot(g,fx)
   const ground=elevation(center.x,center.z)
   cam.position.set(eye.x,ground+(fx.launch?3.74:2.15),eye.z)
   cam.lookAt(center.x,ground+(fx.launch?1.37:.78),center.z)
  }
  const kick=reduced.matches?0:recoil(g)
  if(kick&&view!==3){
   cam.translateZ(-.34*kick)
   cam.rotateX(-.095*kick)
   cam.rotateZ(.066*kick*(g.life.impact.side||.6))
  }
  const season=g.life.season||0
  land.lawn.color.set([0xafd886,0xe6bc78,0xf6ffff,0xffffff][season])
  land.materials.canopy.color.set([0xffffff,0xff983c,0xcadbe6,0xadc2d5][season])
  land.materials.grass.color.set([0xffffff,0xffac56,0xc3e0ee,0xc8e6ff][season])
  sun.intensity*=.88+.12*Math.sin(g.elapsed*.082+p.x*.008+p.z*.012)
  sky.position.copy(cam.position)
  sun.target.position.set(p.x+Math.sin(h)*28,elevation(p.x,p.z),p.z-Math.cos(h)*28)
  uniforms.sunDir.value.set(.43*Math.cos(solar),Math.max(.08,.12+Math.sin(solar)),-Math.cos(solar)).normalize()
  sun.position.copy(sun.target.position).addScaledVector(uniforms.sunDir.value,114)
  for(const [pos,section,radius] of groups){
   const distance=dist(p,pos)
   section.visible=distance<fog+radius
   if(section.visible)for(const child of section.children){
    if(child.userData.near)child.visible=distance<135&&depth<.42
    if(Array.isArray(child.material)&&(child.material[1]===land.lawn||child.material[1]===land.materials.snow))child.material[1]=depth>.18?land.materials.snow:land.lawn
    if(child.material===land.lawn||child.material===land.materials.snow)child.material=depth>.18?land.materials.snow:land.lawn
   }
  }
  lamps.forEach((l,i)=>{
   const e=edges[g.edge],s=Math.round(g.u/50)*50+(i-1)*50
   const a=point(e,s,4.5)
   l.visible=night&&!e.road.dirt&&s>0&&s<e.len;l.position.set(a.x,6+elevation(a.x,a.z),a.z)
  })
  signals.forEach(([m,e,j])=>m.material.color.set((g.controlLight&&g.controlEdge===e.id?g.controlLight:g.life.days?countyLight(e,g.elapsed):lightAt(e,g.elapsed))===['red','amber','green'][j]?[0xff3015,0xffb51a,0x24ff91][j]:0x161919))
  const rendered=contactScene(g)
  if(cinematic)surfaceFor(g.yard)
  updatePeople(rendered);drawYard(g.yard,view===5);drawRoad(g)
  const marked=view===5&&g.focusActor&&g.actors.find(b=>b.id===g.focusActor)
  highlight.visible=!!marked
  if(marked){
   highlight.position.set(marked.x,1,marked.z)
   highlight.scale.setScalar(marked.type==='car'?2.6:.95)
  }
  const alternate=study?.prepare(rendered,skyWeather,mode,wipers,look)
  drawTraining(alternate??(view===6&&g.focusActor?{...rendered,actors:rendered.actors.filter(b=>b.id!==g.focusActor)}:rendered))
  for(const m of cars)m.visible=false
  for(const m of special)m.visible=false
  nearModels?.begin(g)
  g.cars.forEach((c,i)=>{
   if(c.motorcycle)return
   const a=c.service==='rescue'?special[0]:c.van?special[1]:cars[i];a.visible=dist(p,c)<fog
   if(!a.visible)return
   a.position.set(c.x,elevation(c.x,c.z)+.04,c.z);a.rotation.set(grade(c),-c.h,0,'YXZ')
   nearModels?.replace(g,c,a,p,night||rain)
   for(const lamp of a.userData.halos||[])lamp.visible=c.lit!==false&&(night||rain||!!c.flash)
   a.userData.occupants?.({...c,dip:Math.min(1,Math.abs(c.drift||0))},g.elapsed)
   for(const wheel of a.userData.wheels||[])wheel.rotation.x=-(c.u??0)/.368
   a.userData.head.forEach(m=>m.scale.x=(a.userData.lampWidth||.42)*(c.flash?1.74:1))
   a.userData.lights.forEach((m,j)=>m.visible=c.lit!==false&&Math.floor(g.elapsed*7)%2===j)
   a.userData.blinkers.forEach((m,j)=>m.visible=c.indicator===j*2-1&&Math.sin(g.elapsed*8)>0)
   a.userData.brakes.forEach(b=>b.material.color.set(c.braking?0xff2516:0x76211a))
  })
  const wildlifeList=wild(g,p);rural(g,p);locals(g,p,wildlifeList)
  outsideCar(g,!!g.walk||view>=2,roll,beam.visible)
  air(g,night,rain)
  const dest=destination(g)
  target.visible=!g.walk&&!!dest&&dist(g,dest)<fog
  if(target.visible){target.position.set(dest.x,elevation(dest.x,dest.z)+.08,dest.z);target.rotation.y=-dest.h}
  marker.position.y=3.45+.16*Math.sin(g.elapsed*3);marker.rotation.y=g.elapsed
  study?.reflect(g)
  if(!study?.present?.(g))renderer.render(scene,cam)
  let subject=null
  if(g.capture){
   const screen=new T.Vector3()
   let best=Infinity
   for(const {kind,p:a} of wildlifeList){
    const distance=dist(p,a)
    if(distance>34)continue
    screen.set(a.x,elevation(a.x,a.z)+.3+(a.lift||0),a.z).project(cam)
    if(Math.abs(screen.x)>.87||Math.abs(screen.y)>.78||Math.abs(screen.z)>1)continue
    const score=distance*(1+Math.abs(screen.x))
    if(score<best){best=score;subject=kind}
   }
  }
  if(g.walk||view)return subject
  const {trip,lot,backing,mw,mh,center}=mirrorLayout(g,innerWidth,innerHeight)
  if(glass.width!==(lot?1024:512)){
   glass.setSize(lot?1024:512,lot?512:128)
   mirrorTime=-1
  }
  const key=g.yard?.station&&[g.yard.station,g.vehicle,g.life.lean,g.life.mirror,backing].join('/')
  if(key!==fieldKey){mirrorTime=-1;fieldKey=key}
  if(Math.abs(g.elapsed-mirrorTime)>(lot?.03:g.life.check?.045:.068)||mirrorTime<0){
   rear.fov=lot?72:backing?backupSpec.fov:centerSpec.fov;rear.aspect=backing?backupSpec.aspect:centerSpec.aspect;rear.updateProjectionMatrix()
   rear.position.copy(cam.position)
   if(backing){const tail=shift(g,0,lot?-g.bodyLength/2:backupSpec.offset);rear.position.set(tail.x,elevation(tail.x,tail.z)+1.04,tail.z)}
   rear.rotation.set((backing?-.36:-.052)-grade(g),Math.PI-h,0,'YXZ')
   renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(glass);renderer.render(scene,rear);renderer.setRenderTarget(null)
   for(const view of flanks){
    const a=shift(g,view.side*sideSpec.arm)
    view.camera.position.set(a.x,1.29+elevation(a.x,a.z),a.z)
    view.camera.rotation.set(-.095,PI-h+view.side*mirrorSpec(view.side,g.life.mirror).angle,0,'YXZ')
    renderer.setRenderTarget(view.glass);renderer.render(scene,view.camera)
   }
   renderer.setRenderTarget(null)
   renderer.shadowMap.autoUpdate=true;mirrorTime=g.elapsed
  }
  windshield.needsUpdate=true
  renderer.autoClear=false;renderer.render(front,flat)
  renderer.setViewport(center-mw/2,innerHeight-20-mh,mw,mh)
  const mask=g.vehicle+'-'+rain+!!backing+lot+(trip&&lot?Math.round(g.steer*80)+'guides':'')
  if(mask!==previousMask){
   previousMask=mask
   ink.clearRect(0,0,512,128)
   if(rain){
    ink.fillStyle='#9eaebd44';ink.fillRect(0,0,512,128)
    for(let i=0;i<92;i++){
     ink.fillStyle='#d9f2ff75';ink.beginPath();ink.ellipse((i*77)%512,(i*57)%128,1,2+i%3,0,0,6.29);ink.fill()
    }
   }
   if(lot){
    ink.save();ink.lineWidth=3;ink.strokeStyle='#0b171b';ink.strokeRect(1,1,510,126)
    ink.fillStyle='#0b171be0';ink.fillRect(210,2,92,12)
    ink.fillStyle='#ffda83';ink.textAlign='center';ink.font='bold 9px sans-serif'
    ink.scale(1.65,1);lettering(ink,'REAR VIEW',256/1.65,11);ink.restore()
   }
   if(trip&&lot){
    // Project the two swept edges of the bumper through the actual mirrored camera.
    const wheelbase=g.bodyLength-1.47,curvature=Math.tan(g.steer)/wheelbase
    const axle=shift(g,0,-wheelbase/2)
    ink.lineWidth=1.6
    for(const side of [-1,1]){
     let last
     for(let k=1;k<=30;k++){
      const d=-k*.2,a=d*curvature
      const mid=shift({...axle,h:g.h+a/2},0,a?2*Math.sin(a/2)/curvature:d)
      const p=shift({...mid,h:g.h+a},side*.96,-.735)
      const v=new T.Vector3(p.x,elevation(p.x,p.z)+.035,p.z).project(rear)
      const pos=[256*(1-v.x),64*(1-v.y)]
      if(last){
       ink.strokeStyle=k<=6?'#ff6447':k<=14?'#ffda57':'#52f5ba'
       ink.beginPath();ink.moveTo(...last);ink.lineTo(...pos);ink.stroke()
      }
      last=pos
     }
    }
    if(rain||g.life.flurries){
     ink.fillStyle='#5f514653'
     for(let j=0;j<20;j++){ink.beginPath();ink.ellipse(j*97%512,j*j*23%128,4+j%9,2+j%4,0,0,7);ink.fill()}
    }
   }
   if(!backing&&g.vehicle==='van'){
    for(let i=0;i<4;i++){
     const h=[62,41,57,76][i]
     ink.fillStyle=i%2?'#5e432e':'#886747';ink.fillRect(i*128,128-h,126,h)
     ink.fillStyle='#b69565';ink.fillRect(i*128+52,128-h,20,h)
    }
   }
   rearTexture.needsUpdate=true
  }
  obstruction.visible=true
  reflection.material.map=glass.texture;renderer.render(overlay,flat)
  obstruction.visible=false
  for(const view of flanks){
   const sw=innerWidth*(g.life.check?.18:.106),sh=sw*.54
   renderer.setViewport(view.side<0?innerWidth*.014:innerWidth*.986-sw,innerHeight*.42-sh,sw,sh)
   reflection.material.map=view.glass.texture
   renderer.render(overlay,flat)
  }
  renderer.autoClear=true
  renderer.setViewport(0,0,innerWidth,innerHeight)
  cabinView(g,climate(mode,g.elapsed,g.life),look)
  if(g.surround?.frame)overhead(g)
  return subject
 }
}
