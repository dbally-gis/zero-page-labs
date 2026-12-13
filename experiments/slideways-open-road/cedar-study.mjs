// Local comparison only. Keep the production county free of study assets.
import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {cedarLight} from './cedar-light.mjs'
import {atmosphere} from './cedar-air.mjs'
import {outfits,sidewalk} from './cedar-detail.mjs'

import {surface,autumn} from './showcase.mjs'
export {pavement} from './showcase.mjs'

export function studyLight(ctx){
 const {scene,land,sun,ambient,sky,beam}=ctx,level={value:0},clock={value:0}
 const outfit=outfits(),walk=sidewalk(scene),trees=autumn(land)
 ctx.renderer.debug.onShaderError=(gl,program,vs,fs)=>{
  throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].filter(Boolean).join(' / ')||'Shader link failed')
 }
 let high
 const lighting=cedarLight(ctx,false,{
  countyGeometry:true,
  outfit,
  filter:g=>walk(g)?{...g,actors:g.actors.filter(a=>a.type!=='dog')}:g,
  surface:mat=>surface(mat,land.verge.map,level,clock),
  target:g=>g.treatment===2?(high??=new T.WebGLRenderTarget(1280,640)):null,
  update(g){
   level.value=g.treatment;clock.value=g.elapsed;trees(g.treatment)
   if(!g.treatment)return
   const show=g.treatment===2,u=sky.material.uniforms
   u.topColor.value.set(0x334e68);u.bottomColor.value.set(0xffbe82)
   u.sunDir.value.set(1,.165,-.31).normalize()
   u.shine.value=show?1.16:.96
   sun.position.copy(sun.target.position).addScaledVector(u.sunDir.value,114)
   sun.color.set(0xffcf98);sun.intensity=show?3.1:2.8
   ambient.intensity=1.29;beam.intensity=116
   scene.fog.color.set(0xdcb995)
   air.prepare(g)
  }
 })
 const air=atmosphere(ctx)
 return {...lighting,present:air.present}
}
