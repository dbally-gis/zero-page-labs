import test from 'node:test';
import assert from 'node:assert/strict';
import {createState, step, configuredVehicle} from '../experiments/slideways/physics.mjs';
import {stepSubdivision, subdivisionPose} from '../experiments/slideways/subdivision-layout.mjs';

test('centered steering preserves world heading instead of following the road curve', () => {
  const state = createState({x:-36,vx:5});
  const truck = configuredVehicle('pickup');
  for(let i=0;i<360;i++)stepSubdivision(step,state,{steer:0,throttle:0,brake:0},truck,'dry','allseason',1/120,{flatTerrain:true});
  assert.ok(Math.abs(subdivisionPose(state.x,state.y,state.heading).heading)<1e-6);
  assert.ok(Math.abs(state.y)>.3);
});
