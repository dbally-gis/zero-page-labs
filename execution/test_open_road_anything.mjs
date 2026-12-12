import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newDrive,tune,driveStep,pool,service} from '../experiments/slideways-open-road/anything.mjs'
import {edges,dist} from '../experiments/slideways-open-road/network.mjs'
import {put,create,saveTrip,restoreTrip} from '../experiments/slideways-open-road/town.mjs'
import {climate,accumulate} from '../experiments/slideways-open-road/climate.mjs'

test('random starts leave space for a manual, ungraded departure',()=>{
 const roads=new Set(),hours=new Set()
 for(let n=0;n<64;n++){
  const g=newDrive(n/64)
  roads.add(g.edge);hours.add(Math.floor(g.hour))
  assert.equal(g.assist,0);assert.equal(g.job,'free');assert.equal(g.roam.level,2)
  assert.ok(g.cars.every(c=>dist(c,g)>=35))
  assert.equal(g.life.encounters.length,0)
 }
 assert.ok(roads.size>7&&hours.size>12)
})
test('intensity adjusts moving time, waiting at a light spends none of it',()=>{
 const g=newDrive(.1)
 const waits=[0,1,2,3].map(k=>{tune(g,k);return g.roam.wait})
 assert.ok(waits.slice(1).every((v,i)=>v<waits[i]))
 for(let t=0;t<500;t++)driveStep(g,{},1/90)
 assert.equal(g.roam.wait,waits[3])
})
test('road, visibility and surface select hazards',()=>{
 const g=newDrive(.1)
 g.edge='PM'
 for(const id of ['squirrel','duck','leash','glance','wheels','delivery','tailstop'])assert.ok(pool(g,{}).includes(id))
 g.edge='IJ'
 assert.ok(!pool(g,{}).includes('leash'));assert.ok(pool(g,{}).includes('freight'))
 g.edge='GI';g.life.season=2
 for(const id of ['cow','deer','beam','water','ice','tree'])assert.ok(pool(g,{wet:true,night:true,storm:true}).includes(id))
})
test('front rolls through rain, thunder, lingering water, fog and clearing',()=>{
 const l=newDrive(.37).life;l.season=0;l.days.weatherSeed=0
 const sky=t=>climate('Sunrise',t,l)
 assert.ok(!sky(0).rain&&sky(210).rain&&sky(265).storm)
 for(let t=180;t<310;t++)accumulate(l,sky(t),1)
 assert.ok(sky(321).wet&&!sky(321).rain)
 assert.ok(sky(368).bank>.9&&sky(410).bank===0)
 l.season=3
 assert.ok(sky(250).snow&&!sky(250).rain&&!sky(0).snow)
})
test('wet first frost reduces grip on the actual bridge in either direction',()=>{
 for(const id of ['DG','GD']){
  const g=newDrive(.3);g.life.season=2
  put(g,edges[id],id==='DG'?560:edges[id].len-560)
  driveStep(g,{wet:true},1/90)
  assert.equal(g.surface,'ice')
  driveStep(g,{wet:false},1/90)
  assert.equal(g.surface,'asphalt')
 }
})
test('moving runs rotate encounters and keep a bounded replay outside county saves',()=>{
 const town=create('free',.42),save=()=>saveTrip(town,1,true,false),before=save()
 const g=newDrive(.125,3);g.assist=1
 for(let t=0;t<4500;t++)driveStep(g,{gas:g.v<11,hour:g.hour},1/90)
 assert.ok(g.roam.seen>=2&&g.roam.log.length)
 assert.equal(new Set(g.roam.recent).size,g.roam.recent.length)
 assert.ok(g.roam.clip.length>1&&g.roam.clip.length<=101)
 assert.ok(g.roam.clip.every(f=>!f.roam&&!f.history&&Number.isFinite(f.x)))
 assert.equal(save(),before);assert.equal(restoreTrip(before).g.edge,town.edge)
})
test('service requires a stop and preserves trip history',()=>{
 const g=newDrive(.4);g.life.damage=.5;g.life.flat=true;g.v=9;g.bumps=2
 assert.equal(service(g,'van'),false)
 g.v=0;assert.ok(service(g,'van'));assert.equal(g.vehicle,'van')
 assert.equal(g.life.damage,0);assert.equal(g.life.flat,false);assert.equal(g.bumps,2)
})
test('landing entries and standalone controls are wired',()=>{
 const read=f=>readFileSync(new URL('../experiments/slideways-open-road/'+f,import.meta.url),'utf8')
 for(const mode of ['drive','school','free'])assert.ok(read('index.html').includes('?mode='+mode))
 const main=read('main.mjs'),html=read('drive.html')
 for(const id of ['roll','studyRoad','exploreRoad','intensity','lastClip','pitStop','finishRoad']){
  assert.ok(html.includes('id="'+id+'"'));assert.ok(main.includes("$('"+id+"')"))
 }
 assert.ok(main.includes('if(town||g.school||g.roam)return'))
})

test('junction conflicts cross the intersection instead of appearing mid-block',()=>{
 const seen=new Set()
 for(let n=0;n<16;n++){
  const g=newDrive(n/16)
  put(g,edges.PM,edges.PM.len-40)
  g.elapsed=9;g.v=10;g.roam.wait=0
  driveStep(g,{hour:12},1/90)
  const e=g.roam.active
  assert.ok(e.junction);assert.equal(e.site,edges.PM.len)
  assert.equal(g.actors[0].rescue,e.id==='ambulance')
  seen.add(e.id)
 }
 assert.deepEqual(seen,new Set(['runner','ambulance']))
})
test('a staged contact is visible in instant replay before the next tick',()=>{
 const g=newDrive(.45)
 put(g,edges.WA,155);g.v=9
 g.roam.active={id:'wheels',edge:g.edge,site:g.u-8,start:-4,delay:0,min:Infinity}
 driveStep(g,{hour:13},1/90)
 assert.equal(g.bumps,1)
 assert.equal(g.roam.clip.at(-1).life.impact.at,g.elapsed)
 assert.ok(g.roam.wait>=15)
 assert.ok(g.life.damage>0)
})
