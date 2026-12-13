import * as T from '../maritime/vendor/three-0.160.1.module.min.js'

// Sample the lead shoulder, chest and face against the actual parked vehicle.
// A point on the coat emerging is a reference event, not proof it was noticed.
export function sightline(scene,cam){
 const ray=new T.Raycaster(),point=new T.Vector3(),direction=new T.Vector3()
 let van,person
 return ()=>{
  van??=scene.getObjectByName('cedar-van')
  person??=scene.getObjectByName('cedar-coat')
  if(!van?.visible||!person?.visible)return null
  for(const [height,offset] of [[1.21,-.15],[1.31,0],[1.55,0]]){
   point.copy(person.position);point.y+=height;point.z+=offset
   direction.subVectors(point,cam.position)
   ray.far=direction.length();ray.set(cam.position,direction.normalize())
   if(ray.intersectObject(van,true).some(hit=>hit.object.material?.opacity>.5&&hit.object.visible))continue
   point.project(cam)
   if(Math.abs(point.x)<.82&&Math.abs(point.y)<.55&&Math.abs(point.z)<1)
    return {x:(point.x+1)/2,y:(1-point.y)/2}
  }
  return null
 }
}

export function response(first,mark){
 if(mark==null)return 'No signal recorded.'
 if(first==null)return 'No clear sightline measured.'
 const dt=mark-first
 return Math.abs(dt).toFixed(2)+' s '+(dt<0?'before the measured sightline.':'after the first clear sightline.')
}

// Bounded driver motion in metres and radians. Time jumps reset the filter.
export function driver(){
 let last=-1,v=0,nod=0,lean=0,adapt=0
 return (g,light)=>{
  const dt=g.elapsed-last
  if(dt<0||dt>.25||last<0){nod=lean=0;adapt=light}
  else if(dt>0){
   nod+=(T.MathUtils.clamp((v-g.v)/dt,-4,6)*.005-nod)*(1-Math.exp(-dt*9))
   lean+=(T.MathUtils.clamp(g.steer*g.v*.04,-.09,.09)-lean)*(1-Math.exp(-dt*6))
   adapt+=(light-adapt)*(1-Math.exp(-dt*(light>adapt?5:1.5)))
  }
  last=g.elapsed;v=g.v
  const seam=Math.sin((g.s||0)*.41)**24*Math.min(1,Math.abs(g.v)/7)
  return {nod,lean,adapt,heave:.012*seam}
 }
}
