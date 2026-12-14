import test from 'node:test'
import assert from 'node:assert/strict'
import {cabin} from '../experiments/slideways-open-road/cabin.mjs'
import {cabins} from '../experiments/slideways-open-road/ride.mjs'

test('each cockpit has an unobstructed steering rim that still responds to input',()=>{
 const ctx={clearRect(){},fillStyle:'',fillText(){}}
 Object.assign(globalThis,{innerWidth:1440,innerHeight:900,document:{createElement:()=>({getContext:()=>ctx})}})
 try{
  let wheel
  const draw=cabin({clearDepth(){},render(scene){
   scene.traverse(m=>{if(m.geometry?.type==='TorusGeometry'&&m.geometry.parameters.radius===277)wheel=m.parent})
  }},{})
  for(const vehicle of Object.keys(cabins))for(const road of [false,true])for(const steer of [-.2,0,.2]){
   draw({vehicle,road,steer,s:0,v:0,gear:1,coffee:0},{solar:0},0)
   assert.ok(wheel)
   assert.ok(wheel.children.every(m=>m.isMesh),'no hand rigs attached to wheel')
   assert.ok(wheel.children.some(m=>m.material.color.getHex()===0xffaf23),'orange steering reference')
   assert.ok(steer===0?wheel.rotation.z===0:wheel.rotation.z*steer<0)
  }
 }finally{
  delete globalThis.innerWidth;delete globalThis.innerHeight;delete globalThis.document
 }
})
