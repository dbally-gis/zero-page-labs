import {lettering as paintLabel} from './driving-side.mjs'
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {rng} from './habitat-route.mjs'

// Original trade lettering, painted on one sheet for the entire route.
const designs=[
 ['#893731','HOLLOW','C A F É','HOT COFFEE'],
 ['#222b37','VINYL','RECORDS','33 ⅓  •  45'],
 ['#954825','BAKERY','FRESH BREAD','EST. 1954'],
 ['#174847','TOOLS','HARDWARE','KEYS CUT'],
 ['#384c61','TAILOR','ALTERATIONS','BY HAND'],
 ['#4b5933','GREEN','GROCER','LOCAL PRODUCE'],
 ['#164739','PINEWOOD','TRAILHEAD','NORTH FORK  ›'],
 ['#583732','SAWYER','LOGGING CO.','CEDAR COUNTY'],
 ['#224c50','MILL CREEK','SERVICES','EXIT  17   ↗'],
 ['#246044','Cedar Jct','NORTH   17','2 MILES'],
 ['#992e25','FRUIT','FARM STAND','PICK YOUR OWN'],
 ['#294e61','HERON','BOAT RENTALS','OPEN  7 – 6'],
 ['#9e5129','ORCHARD','CAFÉ','OPEN DAILY'],
 ['#294459','CEDAR','ELEMENTARY','GO BLUEBIRDS'],
 ['#1c5046','MARKET','FRESH DAILY','CEDAR COUNTY'],
 ['#17384a','ROUTE 17','FREIGHT','DOCK   02']
]
export function signSheet(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const p=c.getContext('2d'),rand=rng(725)
 designs.forEach(([color,title,label,note],i)=>{
  p.save();p.translate(i%4*512,Math.floor(i/4)*256)
  p.fillStyle=color;p.fillRect(0,0,512,256)
  p.strokeStyle='#f7dfb3';p.lineWidth=5;p.strokeRect(10,10,492,236)
  p.lineWidth=1.7;p.strokeRect(17,17,478,222)
  p.textAlign='center';p.fillStyle='#ffcc7d';p.font='bold 28px sans-serif';paintLabel(p,label,256,58,439)
  p.fillStyle='#fff4ce';p.font='bold 88px Georgia';paintLabel(p,title,256,151,436)
  p.font='bold 27px sans-serif';paintLabel(p,note,256,213,372)
  for(let j=0;j<1800;j++){
   p.fillStyle=j%2?'#fff8c822':'#24180626'
   p.fillRect(rand()*512,rand()*256,rand()*6,rand()*2)
  }
  p.restore()
 })
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshLambertMaterial({map,side:T.DoubleSide})
}
export function lettering(){
 const vertices=[],uv=[],idx=[]
 function add(id,c,h,w,height,angle){
  const j=vertices.length/3,u=id%4/4,v=.75-Math.floor(id/4)/4
  for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
   vertices.push(c.x+w*(x-.5)*Math.cos(angle),h+height*(y-.5),c.z+w*(x-.5)*Math.sin(angle))
   uv.push(u+.001+.248*x,v+.001+.248*y)
  }
  idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 function finish(group,material){
  if(!idx.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material);mesh.userData.sheet=true;group.add(mesh)
 }
 return {add,finish}
}
