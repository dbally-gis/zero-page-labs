import {detail} from './detail-level.mjs'
import {edges,exits,point} from './network.mjs'
import {elevation} from './living.mjs'
import {cedarLight} from './cedar-light.mjs'
import {surfaces} from './habitat-surface.mjs'
import {district,resources,tile} from './habitat-kit.mjs'
import {wildlife} from './habitat-plants.mjs'
import {blackbirds} from './blackbirds.mjs'
import {interiors} from './interiors.mjs'

// All addresses are measured from the original road start, even in reverse.
// Include the mouths of adjoining roads before reaching a junction.
export function sections(id,u){
 const e=edges[id],parts=[]
 if(!e||!Number.isFinite(u))return parts
 function span(link,at,behind,ahead){
  const {road,len,rev}=link,edge=road.a+road.b
  const center=rev?len-at:at
  const first=Math.max(0,Math.floor((center-(rev?ahead:behind))/40))
  const last=Math.min(Math.ceil(len/40)-1,Math.floor((center+(rev?behind:ahead))/40))
  for(let i=first;i<=last;i++){
   const range=Math.abs(i*40+20-center)
   parts.push({edge,i,level:range<86?0:range<154?1:2})
  }
 }
 span(e,u,85,255)
 for(const [node,d] of [[e.from,u],[e.to,e.len-u]]){
  if(d>=110)continue
  for(const link of exits[node]){
   if(link.road!==e.road)span(link,-d,0,130)
  }
 }
 return parts
}

export function stream(scene,res){
 const cache=new Map()
 return (parts,fall)=>{
  const used=new Set()
  function retain(key,build){
   used.add(key)
   if(cache.has(key))return
   const group=build()
   cache.set(key,group);scene.add(group)
  }
  for(const {edge,i,level} of parts){
   const id=edge+'/'+i,road={edge,county:true}
   retain(id+'/plants/'+detail+'/'+level+'/'+fall,()=>tile(road,i,level,fall,res))
   retain(id+'/street',()=>district(road,i,level,res))
  }
  for(const [key,group] of cache){
   if(used.has(key))continue
   scene.remove(group)
   for(const m of group.children){
    if(m.isInstancedMesh)m.dispose()
    if(m.userData.sheet)m.geometry.dispose()
   }
   cache.delete(key)
  }
 }
}
export function countyHabitat(ctx){
 const light=cedarLight(ctx,true),surface=surfaces(ctx),windows=interiors(ctx.land.materials.lit)
 const burst=blackbirds(ctx.scene)
 const update=stream(ctx.scene,resources(ctx.land)),fly=wildlife(ctx.scene)
 let previous='',flockKey='',origin=0
 return {...light,prepare(g,weather,...args){
  const e=edges[g.edge],active=e&&!g.yard&&!g.road&&Number.isFinite(g.u)
  const fall=g.life.season===1
  const key=active?e.id+'/'+Math.floor(g.u/4)+'/'+fall+'/'+detail:''
  if(previous!==key){
   update(active?sections(e.id,g.u):[],fall)
   previous=key
  }
  burst(g)
  surface({life:g.life,treatment:2})
  windows(weather.day)
  const edge=active?e.road.a+e.road.b:''
  const u=active?(e.rev?e.len-g.u:g.u):0
  // Pick a fixed crossing for a whole flight, independent of tile changes.
  const flight=edge+'/'+Math.floor(g.elapsed/32)
  if(flockKey!==flight){
   flockKey=flight
   origin=u+(e?.rev?-155:0)
  }
  fly({edge,elapsed:g.elapsed,treatment:active&&!weather.snow?2:0},
   {start:origin,county:true,at:u},weather,(s,d)=>{
    const p=point(edges[edge],s,d)
    return {...p,y:elevation(p.x,p.z)}
   })
  return light.prepare(g,weather,...args)
 }}
}
