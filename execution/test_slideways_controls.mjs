import {readFileSync} from 'node:fs';
import {audioSlip} from '../experiments/slideways/audio.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {createPedalKeys} from '../experiments/slideways/driving-keys.mjs';
import {createHazardDrive,advanceHazardTraffic,observeHazardDrive,PARKED_CARS} from '../experiments/slideways/hazard-driving.mjs';
import {step,CARS} from '../experiments/slideways/physics.mjs';
function pedals(){let value={brake:.5,throttle:.5};const k=createPedalKeys(()=>value,v=>{value={...v};});return {k,get:()=>value};}
test('up holds throttle and restores both latched pedals on release',()=>{const p=pedals();p.k.down('arrowup');assert.deepEqual(p.get(),{brake:0,throttle:1});p.k.up('arrowup');assert.deepEqual(p.get(),{brake:.5,throttle:.5});});
test('brake takes priority if both pedal keys are held',()=>{const p=pedals();p.k.down('arrowup');p.k.down('arrowdown');assert.deepEqual(p.get(),{brake:1,throttle:0});p.k.up('arrowdown');assert.deepEqual(p.get(),{brake:0,throttle:1});p.k.up('arrowup');assert.deepEqual(p.get(),{brake:.5,throttle:.5});});
test('keyboard repeat cannot overwrite saved pedal settings',()=>{const p=pedals();for(let i=0;i<10;i++)p.k.down('arrowdown');p.k.up('arrowdown');assert.deepEqual(p.get(),{brake:.5,throttle:.5});});
test('focus release clears held pedals without getting stuck',()=>{const p=pedals();p.k.down('arrowup');p.k.clear();p.k.up('arrowup');assert.deepEqual(p.get(),{brake:.5,throttle:.5});});
test('neighborhood has parked cars on both sides',()=>{assert.equal(PARKED_CARS.length,12);assert.ok(PARKED_CARS.some(c=>c.y<0));assert.ok(PARKED_CARS.some(c=>c.y>0));});
test('neighborhood can be driven through slowly without collision',()=>{const h=createHazardDrive({kind:'neighborhood'}),s=h.start(),dt=1/120;while(!h.result&&h.time<86){const u={steer:0,throttle:Math.hypot(s.vx,s.vy)<3?.5:0,brake:0};advanceHazardTraffic(h,dt);step(s,u,CARS.pickup,'dry','allseason',dt,{tractionControl:true});observeHazardDrive(h,s,u,dt);}assert.equal(h.result.passed,true);assert.ok(s.x>64);});
test('parked car contact triggers impact feedback',()=>{const h=createHazardDrive({kind:'neighborhood'}),s={...h.start(),x:PARKED_CARS[0].x,y:PARKED_CARS[0].y};const r=observeHazardDrive(h,s,{brake:0},1/120);assert.equal(r.passed,false);assert.equal(r.effect,'impact');});
test('neighborhood overspeed does not award completion',()=>{const h=createHazardDrive({kind:'neighborhood'}),s={...h.start(),x:65,vx:6};const r=observeHazardDrive(h,s,{brake:0},1/120);assert.equal(r.passed,false);assert.match(r.title,/Slow/);});

test('tire audio handles the heading wrap without a false skid',()=>{assert.ok(audioSlip({vx:-10,vy:-.01,heading:Math.PI-.001})<.01);});
test('straight backward motion does not squeal as a lateral skid',()=>{assert.ok(audioSlip({vx:-5,vy:0,heading:0})<.001);});

test('scenarios open in a closable near-full-screen window',()=>{
 const main=readFileSync(new URL('../experiments/slideways/slideways.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../experiments/slideways/slideways.css',import.meta.url),'utf8');
 assert.match(main,/textContent=on\?'Close':'Wide view'/);
 // Closing pauses a live drive rather than leaving it running behind the page.
 assert.match(main,/function closeScenarioWindow\(\)\{if\(running&&!paused[^}]*togglePause\(\);setWideView\(false\);\}/);
 assert.match(main,/key==='escape'&&!e\.defaultPrevented&&document\.body\.classList\.contains\('wide-view'\)\)\{e\.preventDefault\(\);closeScenarioWindow\(\)/);
 assert.match(css,/body\.wide-view:not\(\.kids-mode\) \.app,body\.wide-view:not\(\.kids-mode\) \.app:has\(\.driver-workspace\)\{[^}]*height:calc\(100dvh - 24px\)[^}]*border-radius:12px/);
});

test('hazard lesson settings sit on the road view, so Drive does not resize it',()=>{
 const html=readFileSync(new URL('../experiments/slideways/index.html',import.meta.url),'utf8');
 const main=readFileSync(new URL('../experiments/slideways/slideways.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../experiments/slideways/slideways.css',import.meta.url),'utf8');
 const playground=html.slice(html.indexOf('<section class="playground"'),html.indexOf('<section class="controls"'));
 assert.match(playground,/<section id="hazard-panel"/);
 assert.match(css,/\.playground #hazard-panel\{position:absolute/);
 // Run controls wait for their button in the window instead of opening a squeezing column.
 assert.match(main,/setUtilityPane\('run',visible&&!document\.body\.classList\.contains\('wide-view'\)\)/);
 assert.match(css,/body\.wide-view:not\(\.kids-mode\):not\(\.library-open\) \.driver-side\{position:absolute/);
});
test('every scenario card has its picture',async()=>{
 const {existsSync}=await import('node:fs');
 const html=readFileSync(new URL('../experiments/slideways/index.html',import.meta.url),'utf8');
 const select=html.slice(html.indexOf('<select id="scenario-select"'),html.indexOf('</select>',html.indexOf('<select id="scenario-select"')));
 const values=[...select.matchAll(/<option value="([a-z]+:[a-z-]+)"/g)].map(m=>m[1]);
 assert.ok(values.includes('hazard:highway'));
 // Same mapping as scenario-library.mjs.
 const art=v=>['lesson:unpredictable','lesson:lot-exit','lesson:drive-through'].includes(v)?'world-suburb':v==='lesson:parking'?'hazard-neighborhood':v.replace(':','-');
 const missing=values.filter(v=>!existsSync(new URL(`../experiments/slideways/art/scenarios/${art(v)}.webp`,import.meta.url)));
 assert.deepEqual(missing,[]);
});

test('scenario window lays out like a map: chips on top, instrument cluster on the dashboard',()=>{
 const html=readFileSync(new URL('../experiments/slideways/index.html',import.meta.url),'utf8');
 const css=readFileSync(new URL('../experiments/slideways/slideways.css',import.meta.url),'utf8');
 const top=html.slice(html.indexOf('<div class="scene-top">'),html.indexOf('<div class="view-tools">'));
 assert.match(top,/<div id="live-weather" hidden>/);
 assert.match(css,/body\.wide-view:not\(\.kids-mode\) \.app \.controls\{position:absolute;left:50%;bottom:12px/);
 // Pedal levels are indicators driven by the arrow keys, not click targets.
 assert.match(css,/\.controls \.segments button\{[^}]*pointer-events:none/);
});

test('the start card previews the lesson road and drives on Enter',()=>{
 const main=readFileSync(new URL('../experiments/slideways/slideways.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../experiments/slideways/slideways.css',import.meta.url),'utf8');
 assert.match(main,/function previewHazard\(\)\{\s*if\(\$\('hazard-panel'\)\.hidden\)return;\s*startHazardDrive\(\);running=false;/);
 assert.match(main,/\$\('hazard-open'\)\.addEventListener\('click',previewHazard\)/);
 assert.match(main,/\$\('hazard-panel'\)\.addEventListener\('keydown',e=>\{if\(e\.key==='Enter'/);
 // An arrow key under the card starts the lesson rather than a run hidden beneath it.
 assert.match(main,/function start\(\)\{if\(drivingWorld\?\.replay\)return;if\(!\$\('hazard-panel'\)\.hidden\)\{startHazardDrive\(\);return;\}/);
 assert.match(css,/\.playground:has\(#hazard-panel:not\(\[hidden\]\)\) #flood-live,/);
});
test('lights appear once: the chip replaces the Run controls copy',()=>{
 const main=readFileSync(new URL('../experiments/slideways/slideways.mjs',import.meta.url),'utf8');
 assert.match(main,/if\(!\$\('live-weather'\)\.hidden&&!\$\('live-lights'\)\.parentElement\.hidden\)\$\('driving-lights'\)\.parentElement\.hidden=true;/);
});
