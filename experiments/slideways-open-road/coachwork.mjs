import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {sculpt} from './animals.mjs'

// Local sky and skyline highlights in linear light, modulated by the scene's
// actual hemisphere light. No second scene capture per traffic vehicle.
export function finish(color,glass=false){
 const m=new T.MeshPhysicalMaterial({color,roughness:glass?.14:.29,metalness:glass?.36:.28,
  clearcoat:1,clearcoatRoughness:glass?.08:.15})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   float az=atan(ray.z,ray.x);
   float edge=.09+.064*sin(7.*az)+.033*sin(41.*az);
   float window=smoothstep(edge-.024,edge+.024,ray.y);
   vec3 glint=mix(vec3(.088,.095,.11),mix(vec3(.91,.83,.70),vec3(.25,.45,.68),smoothstep(.07,.56,ray.y)),window);
   #if NUM_HEMI_LIGHTS > 0
    glint*=hemisphereLights[0].skyColor;
   #endif
   outgoingLight+=glint*(.055+.34*rim);
   #include <opaque_fragment>`)
 }
 return m
}
const profiles=new Map()
export function panelGeometry(sections,arches=false){
 const key=JSON.stringify([arches,sections])
 if(profiles.has(key))return profiles.get(key)
 // A recessed sill, belt crease, rounded shoulders and gently crowned top.
 const half=[[0,0],[.83,0],[.946,.04],[.978,.17],[.996,.55],[1,.69],[.991,.72],[.96,.85],[.903,.932],[.78,.978],[.5,.996],[0,1]]
 const ring=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
 const n=ring.length,pos=[],idx=[]
 for(const [z,width,base,top] of sections){
  const start=pos.length/3
  const distance=Math.abs(Math.abs(z)-1.411)
  const cut=arches&&distance<.43?.384+Math.sqrt(.43**2-distance**2):base
  for(const [x,y] of ring){
   const b=Math.max(base,cut)
   pos.push(x*width,b+(top-b)*y,z)
  }
  if(start)for(let j=0;j<n;j++){
   const a=start+j,b=start+(j+1)%n
   idx.push(a-n,b-n,a,a,b-n,b)
  }
 }
 // Duplicate end rings so the bonnet, glass and tailgate keep distinct normals.
 for(const end of [0,1]){
  const start=end?(sections.length-1)*n:0,i=pos.length/3
  pos.push(...pos.slice(start*3,(start+n)*3))
  for(let j=1;j<n-1;j++)idx.push(i,i+j+1-end,i+j+end)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
 profiles.set(key,g);return g
}
export function chassis(){
 const sections=[[-2.24,.712,.32,.706],[-2.21,.816,.303,.789],[-2.135,.894,.262,.844],[-1.964,.939,.239,.918]]
 for(const side of [-1,1]){
  for(const u of [-.44,-.429,-.4,-.35,-.28,-.18,0,.18,.28,.35,.4,.429,.44]){
   const z=side*1.411+u
   sections.push([z,.953+.027*Math.cos(3.56*u),.246,.993+.04*z-.068*Math.max(0,-z-1.5)])
  }
  if(side<0)sections.push([-.73,.945,.25,.996],[.27,.949,.245,1.006],[.78,.953,.248,1.027])
 }
 return sections.concat([[2,.93,.264,1.037],[2.137,.874,.29,1.008],[2.201,.812,.326,.961]])
}
const trim=new Map()
export function detailing(parent,paint,van,wagon){
 const key=[paint,van,wagon].join()
 if(trim.has(key)){parent.add(trim.get(key).clone());return}
 const b=sculpt(parent),ink=0x171d24,chrome=0xb2b9bb
 for(const s of [-1,1]){
  // Sloping A pillar, B pillar and bright window surround.
  b.taper(paint,[.838*s,.961,-1.295],[.674*s,1.484,-.51],.041,.048)
  b.taper(ink,[.843*s,.948,.106],[.692*s,1.514,.123],.052,.043)
  b.taper(chrome,[s*.861,.961,-1.219],[s*.866,1.018,van?-.31:1.467],.012,.012)
  if(!van){
   b.taper(paint,[s*.674,1.505,wagon?1.252:.62],[s*.82,1.012,1.597],.071,.108)
   b.taper(chrome,[s*.695,1.504,-.498],[s*.702,1.528,wagon?1.251:.621],.014,.014)
   b.oval(ink,s*.535,.391,2.196,.103,.041,.043)
   b.oval(chrome,s*.535,.391,2.213,.085,.032,.032)
   b.oval(ink,s*.535,.391,2.23,.071,.026,.023)
  }else{
   for(const y of [.61,1.71,2.01])b.oval(chrome,s*.691,y,2.215,.078,.031,.029)
   b.oval(ink,s*.088,1.37,2.226,.061,.024,.034)
   b.taper(chrome,[s*.95,2.158,-.47],[s*.95,2.158,2.063],.018,.018)
  }
  for(const z of [-.123,.82]){
   b.oval(ink,s*.944,.793,z,.023,.039,.121)
   b.oval(chrome,s*.961,.804,z,.021,.018,.098)
  }
  b.taper(ink,[s*.951,.287,.126],[s*.951,.902,.126],.008,.008)
  b.taper(chrome,[s*.95,.329,-.953],[s*.95,.329,.953],.014,.014)
  b.oval(ink,s*.697,.748,-2.146,.232,.109,.093)
  b.oval(chrome,s*.698,.733,-2.182,.211,.082,.071)
  b.oval(ink,s*.713,.437,-2.146,.153,.058,.049)
  b.oval(0xd6dfdf,s*.715,.439,-2.183,.111,.018,.024)
  b.oval(chrome,s*.985,1.081,-.624,.121,.056,.016)
  b.taper(ink,[s*.802,.952,-.836],[s*.973,1.048,-.697],.027,.038)
 }
 b.taper(ink,[-.87,.48,2.164],[.87,.48,2.164],.049,.049)
 for(let j=-3;j<=3;j++)b.taper(ink,[j*.045,.546,2.218],[j*.045+.016,.613,2.218],.009,.009,5)
 const mesh=b.finish();mesh.name='Window surrounds and brightwork';trim.set(key,mesh)
}
let wheel
export function alloy(hub,side){
 if(!wheel){
  const b=sculpt(hub)
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5
   b.taper(0xb9c0c3,[.144,.047*Math.cos(a),.047*Math.sin(a)],[.134,.214*Math.cos(a+.14),.214*Math.sin(a+.14)],.014,.023,5)
  }
  b.oval(0x52565c,.15,0,0,.014,.062,.062)
  wheel=b.finish();wheel.name='Alloy spokes'
 }else hub.add(wheel.clone())
 hub.children.at(-1).scale.x=side
}

let occlusion,flare
export function roadContact(parent,w,l,y){
 if(!occlusion){
  const pixels=new Uint8Array(64*64*4)
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const r=((i-31.5)/32)**4+((j-31.5)/32)**4
   pixels[4*(64*j+i)+3]=Math.max(0,1-r)**4*186
  }
  const map=new T.DataTexture(pixels,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true
  occlusion=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 }
 const m=new T.Mesh(new T.PlaneGeometry(w,l).rotateX(-Math.PI/2),occlusion)
 m.userData.ground=true;m.position.y=y;parent.add(m)
 return m
}
export function beams(root){
 if(!flare){
  const pixels=new Uint8Array(64*64*4)
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const r=Math.hypot(i-31.5,j-31.5)/32
   pixels.set([255,236,192,Math.max(0,1-r)**3*150],4*(64*j+i))
  }
  const map=new T.DataTexture(pixels,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true
  flare=new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 }
 return [-1,1].map(s=>{
  const glow=new T.Sprite(flare);glow.position.set(.665*s,.768,-2.32);glow.scale.set(1.55,.8,1)
  root.add(glow);return glow
 })
}
