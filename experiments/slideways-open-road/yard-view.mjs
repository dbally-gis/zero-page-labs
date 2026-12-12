import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
export function yardView(scene,block){
 let last,root
 return y=>{
  if(root)root.visible=!!y
  if(!y||y===last)return
  if(root){scene.remove(root);root.traverse(m=>m.material?.dispose())}
  last=y;root=new T.Group();scene.add(root)
  const {origin:o,goal,boxes,id}=y
  root.position.set(o.x,id==='hill'?5:0,o.z)
  if(id==='hill')root.rotation.x=Math.atan(.10)
  const box=(x,z,w,l,height,color,base=0,light=false)=>block(root,x,base+height/2,z,w,height,l,color,light)
  const gold=0xffc130
  box(0,0,78,78,.25,0x535f65,-.25)
  for(const b of boxes){
   const x=b.x-o.x,z=b.z-o.z
   if(b.type==='post'){
    box(x,z,b.w,b.l,4.8,0xb6bfbb)
    for(let i=0;i<5;i++)box(x,z,.735,.735,.22,i%2?0x252933:gold,.4+i*.22)
   }
   if(b.type==='curb'){
    box(x,z,b.w,b.l,.15,0xd2d5c9)
    box(x,z,b.w,b.l,.015,gold,.15)
   }
  }
  const bay=new T.Group();root.add(bay)
  bay.position.set(goal.x-o.x,.02,goal.z-o.z);bay.rotation.y=-goal.h
  for(const sign of [-1,1]){
   block(bay,sign*goal.w/2,0,0,.13,.02,goal.l,gold,true)
   block(bay,0,0,sign*goal.l/2,goal.w,.02,.13,gold,true)
   block(bay,sign*.27,0,-.95,.13,.02,.86,gold,true).rotation.y=sign*.77
  }
  block(bay,0,0,0,.13,.02,2.5,gold,true)
  if(id==='garage'){
   box(0,0,38,38,.28,0x838c92,4.8)
   for(let x=-12;x<=12;x+=6)for(let z=-15;z<=15;z+=5)box(x,z,3,.35,.09,0xfff4cf,4.67,true)
  }
  for(let i=-3;i<=3;i++)for(const sign of [-1,1]){
   const x=i*10,z=sign*35
   box(x,z,9,6,6+i*.6,sign===1?0x9f7560:0x718890)
   box(x,z-sign*3,7,.1,1.6,0x34485a,2)
   box(x,z,9.4,6.5,.38,0x354956,6+i*.6)
  }
 }
}
