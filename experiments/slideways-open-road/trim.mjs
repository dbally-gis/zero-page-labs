import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
// Round each edge by projecting the box skin onto a smaller solid plus radius.
export function RoundedBoxGeometry(w,h,d,r){
 const g=new T.BoxGeometry(w,h,d,8,8,8),p=g.attributes.position,n=g.attributes.normal
 const v=new T.Vector3(),inside=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  inside.set(Math.sign(v.x)*Math.min(Math.abs(v.x),w/2-r),Math.sign(v.y)*Math.min(Math.abs(v.y),h/2-r),Math.sign(v.z)*Math.min(Math.abs(v.z),d/2-r))
  v.sub(inside).normalize();n.setXYZ(i,v.x,v.y,v.z)
  v.multiplyScalar(r).add(inside);p.setXYZ(i,v.x,v.y,v.z)
 }
 return g
}
