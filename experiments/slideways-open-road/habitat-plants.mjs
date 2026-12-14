import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {rng} from './habitat-route.mjs'

// Sixteen cutouts on one sheet. Each crown is grown from a branching skeleton,
// with a separate set of silhouettes for the tree line.
export function atlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 const c=canvas.getContext('2d'),random=rng(7031)
 const line=(x,y,u,v,width,col)=>{
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 const oval=(x,y,w,h,a,col)=>{
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,6.284);c.fill()
 }
 for(let k=0;k<16;k++){
  c.save();c.translate(k%4*512+256,Math.floor(k/4)*512+496)
  c.beginPath();c.rect(-250,-489,500,499);c.clip()
  if(k<4||k>=12){
   const sp=k%4,pine=sp<2,far=k>=12
   if(pine){
    line(0,0,2,-453,far?9:4,'#655337')
    for(let i=0;i<66;i++){
     const y=-446+i*5.83,w=(sp?.84:1.12)*(15+(446+y)*.405)*(.52+.53*random())
     for(const s of [-1,1]){
      const sag=(far?10:24)+random()*36
      line(0,y,w*s,y+sag,3,'#554630')
      const light=26+random()*24-13*y/430
      for(let n=0;n<46;n++){
       const f=n/46,x=f*w*s,z=y+sag*f+18*Math.sin(f*3)
       const l=8+random()*26
       const col='hsl('+(104+random()*45)+',26%,'+(light+random()*13-f*12)+'%)'
       line(x,z,x+s*l,z+l*(sp?.98:-.45),far?4:2,col)
       for(let j=0;j<4;j++)oval(x+random()*12*s,z+random()*12,1.9,5+random()*8,s*(.3+random()),col)
      }
     }
    }
   }else{
    line(0,0,3,-266,sp===2?16:8,'#695948')
    for(let i=0;i<75;i++){
     const a=random()*6.283,r=Math.sqrt(random()),x=(sp===2?186:124)*Math.cos(a)*r,y=-272+150*Math.sin(a)*r
     line(0,-146,x*.59,-209+(y+230)*.28,4,'#65523e')
     line(x*.59,-209+(y+230)*.28,x,y,2.6,'#5a513b')
     const light=21+random()*31-y*.045
     for(let j=0;j<188;j++){
      const angle=random()*6.28,rad=Math.sqrt(random())*53
      oval(x+Math.cos(angle)*rad,y+Math.sin(angle)*rad*.76,2+random()*4,4+random()*7,angle,
       'hsl('+(68+random()*32)+',38%,'+(light+random()*22-Math.sin(angle)*14)+'%)')
     }
    }
   }
  }else if(k===4||k===5||k===6||k===7){
   for(let j=0;j<155;j++){
    const x=(random()-.5)*412,h=(58+random()*367)*(1-Math.abs(x)*.002),w=random()*6+2
    const tip=x+(random()-.41)*115
    const col='hsl('+(k===5?36+random()*16:60+random()*41)+',41%,'+(23+random()*40)+'%)'
    c.fillStyle=col;c.beginPath();c.moveTo(x,-1);c.quadraticCurveTo(x+w,-h*.7,tip,-h);c.lineTo(x-w,-3);c.fill()
    if(j%4===0){
     if(k===6||k===7){
      for(let n=0;n<8;n++)oval(tip+Math.cos(n*.785)*10,-h+Math.sin(n*.785)*10,5,9,-n*.785,k===6?'#f9e4a7':'#b39ad7')
      oval(tip,-h,5,5,0,'#bc6024')
     }else for(let n=0;n<11;n++)oval(tip+Math.cos(n*3)*4,-h+5*n,2.3,8,Math.cos(n*3)*.54,'#d9be74')
    }
   }
  }else if(k===8||k===9){
   for(let j=0;j<16;j++){
    const a=(j-7.5)*.17,h=194+random()*220
    for(let i=0;i<31;i++){
     const f=i/31,x=Math.sin(a)*f*218,y=-Math.cos(a)*h*f-f*(1-f)*244
     const col='hsl('+(85+random()*28)+',47%,'+(22+f*31)+'%)'
     for(const s of [-1,1])oval(x+Math.cos(a)*s*9,y+Math.sin(a)*s*9,4,4+24*Math.sin(f*3),a+s*1.1,col)
    }
   }
  }else if(k===10){
   for(let j=0;j<70;j++){
    const x=(random()-.5)*420,y=-80-random()*330,z=x+random()*40-20
    line(x,0,z,y,5,'#90954a')
    if(j%6===0)oval(z,y,9,41,.06,'#773e25')
   }
  }else{
   for(let i=0;i<140;i++){
    const x=random()*424-212,h=(random()*187+174)*(1-.69*(x/220)**2)
    const top=-424+Math.abs(x)*.45+random()*29
    line(x,top,x*.88,top+h,2,'#51462e')
    for(let y=top;y<top+h;y+=9)oval(x*(1-(y+441)*.00034),y,4,11,random()-.5,random()>.5?'#87ab42':'#607a31')
   }
  }
  c.restore()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function leafMaterial(land){
 const mat=new T.MeshLambertMaterial({map:atlas(),vertexColors:true,alphaTest:.41,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{windTime:land.time,windForce:land.gust})
  s.vertexShader='uniform float windTime,windForce;attribute float flex;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=position.x*.53+position.z*.32;
   transformed.x+=flex*windForce*(sin(phase+windTime*1.94)+.26*sin(phase*3.2+windTime*4.6));
   transformed.z+=flex*.46*sin(phase+windTime);
   if(flex>.001&&flex<.03)transformed.y-=.62*smoothstep(44.,86.,distance(position,cameraPosition));
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal*=faceDirection;')
 }
 return mat
}

export function canopy(){
 const vertices=[],colors=[],uv=[],index=[],normals=[],flex=[],color=new T.Color()
 function card(id,p,y,w,h,angle,tint,wind=.05){
  const a=Math.cos(angle)*w/2,b=Math.sin(angle)*w/2,n=vertices.length/3
  const u=(id%4)/4,v=.75-Math.floor(id/4)/4
  color.set(tint)
  for(const [side,up] of [[-1,0],[1,0],[1,1],[-1,1]]){
   vertices.push(p.x+side*a,y+up*h,p.z+side*b)
   normals.push(side*.22,.94,.18);flex.push(up*wind)
   const tone=up?1:.52
   colors.push(color.r*tone,color.g*tone,color.b*tone)
   uv.push(u+(side>0?.249:.001),v+(up?.249:.001))
  }
  index.push(n,n+1,n+2,n,n+2,n+3)
 }
 function mesh(mat){
  if(!index.length)return
  const geo=new T.BufferGeometry()
  for(const [key,list,k] of [['position',vertices,3],['color',colors,3],['uv',uv,2],['normal',normals,3],['flex',flex,1]])geo.setAttribute(key,new T.Float32BufferAttribute(list,k))
  geo.setIndex(index)
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.userData.sheet=true
  return m
 }
 return {card,mesh}
}

// Flock paths use route coordinates, never the camera position. A seek restores
// the wing beat as well as the position of each bird.
export function wildlife(scene){
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.13,.58,0,.23,.32,0,.21,.08,0,.16],3))
 wing.setIndex([0,1,2,0,2,3])
 const flock=new T.InstancedMesh(wing,new T.MeshBasicMaterial({color:0x232928,side:T.DoubleSide}),18)
 const insects=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial(),80)
 const dummy=new T.Object3D()
 for(const m of [flock,insects]){m.frustumCulled=false;scene.add(m)}
 let night
 return (g,road,climate,locate)=>{
  const t=road.county?g.elapsed%32:g.elapsed
  flock.visible=g.treatment>0&&!climate.night&&!climate.storm
  insects.visible=g.treatment>0&&!climate.rain&&['BC','GI','AB','WP','CD','JE','DG','NH'].includes(g.edge)
  if(flock.visible){
   for(let i=0;i<9;i++){
    const phase=t*6.6+i*2.71
    const d=(t-4)*4.9+i*1.53-6
    const p=locate(road.start+65+Math.sin(i*3)*4+t*1.51,d)
    for(const s of [-1,1]){
     dummy.position.set(p.x,p.y+6.8+Math.sin(i*2.4)*1.3+.26*t+.08*Math.cos(phase),p.z)
     dummy.rotation.set(0,-p.h-1.29,s*(.13+.66*Math.sin(phase)*Math.max(.08,Math.sin(i+t*1.73))),'YXZ')
     dummy.scale.set(s*.88,1,.84);dummy.updateMatrix()
     flock.setMatrixAt(i*2+(s===1?1:0),dummy.matrix)
    }
   }
   flock.instanceMatrix.needsUpdate=true
  }
  if(insects.visible){
   if(night!==climate.night){
    night=climate.night
    for(let i=0;i<80;i++)insects.setColorAt(i,new T.Color(night?0xfcff83:[0xffae35,0xfff8dc,0x79bdcd][(i>>1)%3]))
    insects.instanceColor.needsUpdate=true
   }
   for(let i=0;i<40;i++){
    const s=i%2?1:-1,a=i*37.4+g.elapsed
    // Recycle only the most distant insects, leaving nearby ones on the same plants.
    const slot=road.county?i*4.9+196*Math.round((road.at-i*4.9)/196):road.start+i*4.9
    const p=locate(slot+Math.cos(a)*1.4,s*((g.edge==='WP'?8:6.1)+.75*Math.sin(a)))
    for(const j of [-1,1]){
     const flap=Math.sin(g.elapsed*21+i),w=night?.018*(.52+.48*Math.sin(a*2)):.044
     dummy.position.set(p.x+j*w*.62,p.y+.89+.33*Math.sin(a*2.4)+.094*Math.sin(6*a),p.z)
     dummy.rotation.set(.25,a,j*flap*1.33)
     dummy.scale.set(w,w*(night?1:.15),w*.8);dummy.updateMatrix()
     insects.setMatrixAt(i*2+(j===1?1:0),dummy.matrix)
    }
   }
   insects.instanceMatrix.needsUpdate=true
  }
 }
}
