import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {locations,shot} from '../experiments/slideways-open-road/front.mjs'
import {scrapyard,smashStep,arenaLimit} from '../experiments/slideways-open-road/mayhem.mjs'
const read=f=>readFileSync(new URL('../experiments/slideways-open-road/'+f,import.meta.url),'utf8')
const tick=(g,n,input={})=>{for(let j=0;j<n;j++)smashStep(g,{turn:0,...input},1/90)}
test('both front doors expose the same seven modes in the same order',()=>{
 const names=['drive','predict','school','challenges','exam','free','mayhem']
 assert.deepEqual(Object.keys(locations),names)
 for(const page of ['index.html','drive.html']){
  const html=read(page)
  assert.deepEqual([...html.matchAll(/data-scene="(.*?)"/g)].map(m=>m[1]),names)
  assert.equal([...html.matchAll(/<h1[ >]/g)].length,1)
  const ids=[...html.matchAll(/ id="(.*?)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
 }
 for(const name of names){
  assert.ok(read('index.html').includes('drive.html?mode='+name+'"'))
  assert.ok(read('main.mjs').includes("entry==='"+name+"'"))
 }
})
test('lot controls live inside challenges and past lot links still work',()=>{
 const dialog=read('drive.html').split('<dialog id="choice"')[1].split('</dialog>')[0]
 for(const id of ['lotRoad','parkRoad','lotGear','lotSite'])assert.ok(dialog.includes('id="'+id+'"'))
 for(const mode of ['lot','market'])assert.ok(read('main.mjs').includes("entry==='"+mode+"'"))
})
test('each preview animates a separate scene without starting a simulated trip',()=>{
 for(const id of Object.keys(locations)){
  const frame=shot(id),g=frame(0)[0],other=shot(id)(0)[0]
  assert.notEqual(g,other)
  frame(5)
  assert.equal(other.elapsed,0)
  assert.equal(g.elapsed,5)
  assert.ok(Number.isFinite(g.h+g.x+g.z))
  assert.equal(g.arcade?g.score:g.bumps,0)
 }
})
test('arena clock waits for input and the final score freezes after 90 seconds',()=>{
 const g=scrapyard()
 tick(g,180);assert.equal(g.remaining,90)
 tick(g,8100,{gas:true,boost:true})
 assert.equal(g.remaining,0)
 assert.ok(g.hits>2&&g.score>500&&g.best>=2)
 const end=structuredClone(g)
 tick(g,90,{gas:true,turn:1})
 assert.deepEqual(g,end)
})
test('demolition is isolated from coaching, traffic, and saved trips',()=>{
 const g=scrapyard()
 assert.deepEqual([...new Set(g.targets.map(o=>o.kind))].sort(),['barrel','crate','wreck'])
 assert.equal(g.targets.filter(o=>o.axis).length,4)
 assert.equal(g.targets.length,60)
 tick(g,500,{gas:true})
 for(const name of ['roam','school','folks','history','trip'])assert.equal(g[name],undefined)
 assert.equal(scrapyard().score,0)
})
test('a destroyed target pays once, combo expires and impacts replenish boost',()=>{
 const g=scrapyard()
 g.targets=[{x:0,z:50,r:.8,kind:'crate',points:100},{x:0,z:50,r:.8,kind:'crate',points:100},{x:40,z:30,r:.8,kind:'crate',points:100}]
 g.v=12;g.boost=.3
 tick(g,5,{gas:true})
 assert.equal(g.score,300);assert.ok(g.boost>.46)
 tick(g,350)
 assert.equal(g.hits,2);assert.equal(g.score,300);assert.equal(g.chain,0)
})
test('boost burns charge, steering changes heading and outer walls contain the car',()=>{
 const g=scrapyard(),normal=scrapyard()
 tick(g,65,{boost:true,turn:-.5});tick(normal,65,{gas:true})
 assert.ok(g.v>normal.v&&g.boost<1&&g.h<0)
 for(let j=0;j<1100;j++){
  tick(g,1,{gas:true,turn:Math.sin(j*.007)})
  assert.ok(Math.max(Math.abs(g.x),Math.abs(g.z))<=arenaLimit)
 }
})
