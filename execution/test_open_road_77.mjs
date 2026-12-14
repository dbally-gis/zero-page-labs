import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../experiments/maritime/vendor/three-0.160.1.module.min.js'
import {preference,direction} from '../experiments/slideways-open-road/driving-side.mjs'
import {drivingGlove,rearDetail} from '../experiments/slideways-open-road/close-detail.mjs'
import {curbResponse,followLeader,chains} from '../experiments/slideways-open-road/reactions.mjs'
import {edges} from '../experiments/slideways-open-road/network.mjs'
import {attempt,transferDrive,transferResult,retry} from '../experiments/slideways-open-road/second-chance.mjs'
import {pool} from '../experiments/slideways-open-road/anything.mjs'
import {skillFor} from '../experiments/slideways-open-road/habits.mjs'

test('driving side survives storage denial and explicit links win',()=>{
 const store=()=>({getItem:()=> 'uk'})
 assert.equal(preference('',store),'uk')
 assert.equal(preference('?side=us',store),'us')
 assert.equal(preference('?side=uk',()=>{throw Error()}),'uk')
 assert.equal(preference('',()=>{throw Error()}),'us')
})
test('directions reflect without changing time or paired key legends',()=>{
 assert.equal(direction('← → Steer · 5 seconds left · Turn right →',true),'← → Steer · 5 seconds left · Turn left ←')
 assert.equal(direction('LEFT ◀',true),'RIGHT ▶')
 assert.equal(direction('Look left',false),'Look left')
})
test('UK instrument lettering counter-reflects at its anchor',async()=>{
 globalThis.location={search:'?side=uk'}
 try{
  const {axis,lettering}=await import('../experiments/slideways-open-road/driving-side.mjs?uk')
  const calls=[]
  const c={textAlign:'left',save(){},restore(){},scale(...p){calls.push(p)},translate(...p){calls.push(p)},fillText(...p){calls.push(p)}}
  lettering(c,'RIGHT →',31,42)
  assert.equal(axis,-1)
  assert.deepEqual(calls,[[31,42],[-1,1],['LEFT ←',0,0]])
  assert.equal(c.textAlign,'right')
 }finally{delete globalThis.location}
})
test('cockpit and tailgate meshes have finite vertices and shared glove geometry',()=>{
 const a=new T.Group(),b=new T.Group()
 drivingGlove(a,-1,null);drivingGlove(b,1,null)
 assert.equal(a.children[0].geometry,b.children[0].geometry)
 assert.equal(a.children[0].scale.x,-1)
 for(const [van,wagon] of [[false,false],[true,false],[false,true]])rearDetail(a,van,wagon)
 for(const m of a.children)for(const attr of Object.values(m.geometry.attributes))
  assert.ok(attr.array.every(Number.isFinite))
})
const dt=1/90
test('a passing vehicle triggers a sustained reaction, then the curbside actor relaxes',()=>{
 const other={x:0,z:18,h:0,v:12}
 const g={x:40,z:10,h:0,v:0,cars:[other],elapsed:0,life:{}}
 const step=()=>curbResponse(g,0,{x:3,z:0},dt)
 for(let i=0;i<90;i++)step()
 assert.ok(step().alarm>.9)
 other.z=-15
 assert.ok(step().alarm>.8)
 for(let i=0;i<250;i++)step()
 assert.ok(step().alarm<.05)
})
test('reaction delay varies with the driver',()=>{
 const respond=style=>{
  const car={style,v:13}
  for(let i=1;i<100;i++)if(followLeader(car,{v:6,braking:true},19,dt)<13)return i
 }
 assert.ok(respond('distracted')>respond('timid'))
})
test('chains appear after the opening encounter on a clear road',()=>{
 const {g}=transferDrive('animals','WA')
 assert.ok(!pool(g,{}).some(id=>id.startsWith('chain-')))
 g.roam.recent=['squirrel']
 assert.ok(pool(g,{}).includes('chain-animals'))
 assert.ok(!pool(g,{fog:true}).includes('chain-animals'))
})
for(const skill of Object.keys(chains)){
 test(skill+' · fresh roads, response window and consequences',()=>{
  let from='WA'
  for(let i=0;i<6;i++){
   const {g,weather}=transferDrive(skill,from,i)
   assert.notEqual(edges[g.edge].road,edges[from].road)
   assert.equal(skillFor(g.roam.active.id),skill)
   assert.ok(g.actors.some(a=>a.type==='car'&&!a.parked))
   from=g.edge
   if(skill==='space'){
    const [lead,tail]=g.actors.filter(a=>a.type==='car'&&!a.parked)
    const sight=(lead.d-.75-g.d+.32)/(lead.u-g.u)
    assert.ok(sight<(tail.d-tail.width-g.d+.32)/(tail.u-g.u))
   }
   const a=attempt(g)
   for(let tick=0;tick<900;tick++){
    const s=g.roam.active?.sequence
    const brake=s?.signal!=null&&g.elapsed>s.signal+.81
    a.tick({turn:0,gas:!brake&&g.v<12+i%3,brake,hour:15,wet:weather===6},dt)
    if(skill==='space'&&s)assert.ok(s.lead.u-s.tail.u>4.4)
   }
   assert.equal(transferResult(a.finish()).result,'clear')
  }
  const {g}=transferDrive(skill,'ML'),a=attempt(g)
  for(let i=0;i<900;i++)a.tick({turn:0,gas:true,hour:15},dt)
  assert.equal(transferResult(a.finish()).result,'contact')
 })
}
test('retry restores an in-progress brake wave with identical actor state',()=>{
 const {g}=transferDrive('space','WA')
 const a=attempt(g)
 for(let i=0;i<120;i++)a.tick({turn:0},dt)
 const b=attempt(g),copy=retry({state:b.state}),c=attempt(copy)
 for(let i=0;i<140;i++)for(const run of [b,c])run.tick({turn:0,brake:true},dt)
 assert.deepEqual(g.actors,copy.actors)
 assert.deepEqual(b.finish().track,c.finish().track)
})
