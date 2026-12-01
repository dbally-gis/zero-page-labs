import test from 'node:test';
import assert from 'node:assert/strict';
import {CARS, createState, step} from '../experiments/slideways/physics.mjs';
import {kidsInput, limitKidsSpeed, KIDS_REVERSE_LIMIT, kidsTireEffects, potholePuncture} from '../experiments/slideways/kids-drive.mjs';
import {createFreeHazards, advanceFreeHazards} from '../experiments/slideways/hazard-driving.mjs';

function drive(state, actions, frames) {
  const held = new Set(actions);
  for (let frame = 0; frame < frames; frame++) {
    step(state, kidsInput(held, state), CARS.pickup, 'dry', 'all-season', 1 / 120);
    limitKidsSpeed(state);
  }
}

test('Kids Drive brakes before reversing and stops when released', () => {
  const state = createState();
  drive(state, ['go'], 240);
  assert.ok(state.vx > 3);
  drive(state, ['reverse'], 30);
  assert.ok(state.vx > 0 && state.vx < 3);
  drive(state, ['reverse'], 360);
  assert.equal(state.vx, -KIDS_REVERSE_LIMIT);
  drive(state, [], 120);
  assert.equal(state.vx, 0);
  drive(state, ['go'], 120);
  assert.ok(state.vx > 0);
});

test('Kids Drive spawns a pothole and reports a single contact per encounter', () => {
  const hazards = createFreeHazards(() => .5, {kids: true});
  const state = createState();
  assert.equal(advanceFreeHazards(hazards, state, CARS.pickup), null);
  assert.equal(hazards.object.type, 'pothole');
  state.x = hazards.object.x;
  assert.equal(advanceFreeHazards(hazards, state, CARS.pickup).type, 'pothole');
  assert.equal(advanceFreeHazards(hazards, state, CARS.pickup), null);
});

test('Flat tires add cumulative drag and pull toward the selected side', () => {
  const healthy = kidsTireEffects(new Set(), 4);
  const left = kidsTireEffects(new Set(['fl', 'rl']), 4);
  const right = kidsTireEffects(new Set(['fr', 'rr']), 4);
  const balanced = kidsTireEffects(new Set(['fl', 'rr']), 4);
  assert.ok(left.pull > 0);
  assert.ok(right.pull < 0);
  assert.equal(balanced.pull, 0);
  assert.ok(left.gripScale < healthy.gripScale);
  const state = createState({vx: 4});
  step(state, {steer: 0, throttle: 0, brake: 0}, CARS.pickup, 'dry', 'all-season', .1, left);
  const inflated = createState({vx: 4});
  step(inflated, {steer: 0, throttle: 0, brake: 0}, CARS.pickup, 'dry', 'all-season', .1, healthy);
  assert.ok(state.vx < inflated.vx);
});

test('Pothole damage follows the contacted wheel in forward and reverse', () => {
  const car = CARS.pickup;
  const lateral = car.width / 2 - .17;
  for (const [wheel, x, y, vx] of [
    ['fl', car.wheelbase / 2, lateral, 4],
    ['fr', car.wheelbase / 2, -lateral, 4],
    ['rl', -car.wheelbase / 2, lateral, -2],
    ['rr', -car.wheelbase / 2, -lateral, -2],
  ]) {
    const hole = {type: 'pothole', x, y, halfX: .85, halfY: .7};
    assert.equal(potholePuncture(hole, createState({vx}), car, new Set(), () => .1), wheel);
    assert.equal(potholePuncture(hole, createState({vx}), car, new Set(), () => .1), null);
  }
});

test('A pothole between wheels stays harmless and an eligible miss rolls only once', () => {
  const car = CARS.pickup;
  const state = createState({vx: 4});
  const hole = {type: 'pothole', x: car.wheelbase/2, y: 0, halfX: .85, halfY: .7};
  const flat = new Set();
  const unexpectedRoll = () => assert.fail('No new puncture roll expected');
  assert.equal(potholePuncture(hole, state, car, flat, unexpectedRoll), null);
  hole.y = .87;
  assert.equal(potholePuncture(hole, state, car, flat, () => .9), null);
  assert.equal(potholePuncture(hole, state, car, flat, unexpectedRoll), null);
});
