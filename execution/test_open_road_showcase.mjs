import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {chassis,panelGeometry} from '../experiments/slideways-open-road/coachwork.mjs'
import {trafficModel,residentRig} from '../experiments/slideways-open-road/cedar-models.mjs'
import {surface,cladding} from '../experiments/slideways-open-road/showcase.mjs'

test('both axle openings clear the tire and retain the sill between them',()=>{
 const sections=chassis(),geo=panelGeometry(sections,true)
 assert.ok(geo.attributes.normal.array.every(Number.isFinite))
 assert.ok(sections.every(([z],i)=>!i||sections[i-1][0]<z))
 const vertices=geo.attributes.position
 for(const z of [-1.411,1.411,.27]){
  const ys=[]
  for(let i=0;i<vertices.count;i++)if(Math.abs(vertices.getZ(i)-z)<.001)ys.push(vertices.getY(i))
  assert.ok(ys.length)
  if(z===.27)assert.ok(Math.min(...ys)<.3)
  else assert.ok(Math.min(...ys)>.75)
 }
})
test('fleet shares sheet metal but each car steers and brakes independently',()=>{
 const a=new T.Group(),b=new T.Group()
 trafficModel(a,0xab7344,false);trafficModel(b,0xab7344,false,true)
 assert.equal(a.getObjectByName('Sculpted body').geometry,b.getObjectByName('Sculpted body').geometry)
 assert.equal(a.userData.wheels.length,4)
 assert.equal(a.userData.halos.length,2)
 a.userData.front[0].rotation.y=.42
 assert.equal(b.userData.front[0].rotation.y,0)
 assert.notEqual(a.userData.brakes[1].material,b.userData.brakes[1].material)
})
test('joint meshes reuse geometry without sharing gestures',()=>{
 const make=()=>residentRig(new T.Group(),0x235678,0xe9b074,true)
 const a=make(),b=make()
 assert.equal(a.head.children[0].geometry,b.head.children[0].geometry)
 a.pose({phase:2},1)
 assert.notEqual(a.head.rotation.y,b.head.rotation.y)
 assert.ok(a.head.children[0].geometry.attributes.position.count>300)
})
test('production pavement follows the current lane and rain independently of surface wetness',()=>{
 const m=new T.MeshStandardMaterial(),rain={value:0},clock={value:5}
 surface(m,new T.Texture(),{value:2},clock,rain)
 const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader}
 m.onBeforeCompile(shader)
 assert.match(shader.fragmentShader,/worldXZ-roadAxis.xy/)
 assert.match(shader.fragmentShader,/wetPatch=damp/)
 assert.equal(shader.uniforms.raining,rain)
 assert.equal(shader.uniforms.wetTime,clock)
 assert.notEqual(cladding(true).customProgramCacheKey(),cladding(false).customProgramCacheKey())
})
test('seated driver lowers head and reveals the phone, parked cars hide occupants',()=>{
 const root=new T.Group()
 trafficModel(root,0x344455,false)
 const glass=root.children.find(o=>o.material?.transparent&&o.material.isMeshPhysicalMaterial)
 assert.ok(glass&&glass.material.opacity<.5)
 const seated=root.children.find(o=>o.isGroup&&o.children.some(c=>c.geometry?.type==='TorusGeometry'))
 const face=seated.children[0],phone=seated.children.at(-1)
 const y=face.position.y
 root.userData.occupants({dip:1},2)
 assert.ok(face.position.y<y)
 assert.ok(phone.visible)
 root.userData.occupants({parked:true},3)
 assert.equal(seated.visible,false)
 assert.equal(phone.visible,false)
})
