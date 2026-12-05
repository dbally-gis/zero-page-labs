import test from 'node:test';
import assert from 'node:assert/strict';
import {continueStreetContact} from '../experiments/slideways/street-contact.mjs';
import {streetMapGeometry} from '../experiments/slideways/environment-view.mjs';

test('static contact preserves the approach position without repeating feedback',()=>{
 const run={time:1,camera:'driver'};
 const previous={x:3,y:1,heading:.1};
 const current={x:3.05,y:1.04,heading:.15,vx:5,vy:.5,yaw:.2};
 const parked={kind:'parked car',object:{x:5,y:1}};
 assert.equal(continueStreetContact(run,current,previous,parked),true);
 assert.equal(current.x,3);
 assert.equal(current.heading,.1);
 assert.ok(current.vx>0);
 assert.equal(run.camera,'driver');
 run.time=2;
 assert.equal(continueStreetContact(run,current,previous,{...parked,object:{...parked.object}}),false);
 assert.equal(run.contactNotice.until,4.5);
 assert.equal(continueStreetContact(run,current,previous,null),false);
 assert.equal(continueStreetContact(run,current,previous,parked),true);
});

test('a person contact warns once while preserving camera and motion',()=>{
 const run={time:1,camera:'driver'},current={x:0,y:0,heading:0,vx:5,vy:0};
 const person={kind:'road user',object:{id:'road-user-test',label:'cyclist'}};
 assert.equal(continueStreetContact(run,current,current,person),true);
 assert.match(run.contactNotice.text,/cyclist/);
 assert.ok(Math.abs(current.vx-3.6)<1e-9);
 assert.equal(run.camera,'driver');
 assert.equal(continueStreetContact(run,current,current,person),false);
});

test('suburban map centerlines bend with the scene while city centerlines stay straight',()=>{
 const cell=[{ix:0,iy:0}];
 const firstLine=id=>streetMapGeometry(id,cell).match(/polyline points="([^"]+)"/)[1].split(' ');
 assert.ok(new Set(firstLine('suburb').map(p=>p.split(',')[1])).size>12);
 assert.equal(new Set(firstLine('city').map(p=>p.split(',')[1])).size,1);
});
