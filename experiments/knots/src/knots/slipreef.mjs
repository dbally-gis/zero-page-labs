import { part } from './parts.mjs';

// Slipped reef knot (half-bow / reefing knot): a reef knot whose final tuck is made with a bight
// instead of the bare end, so one tug on the working tail releases the whole knot.

const arc = (cx, cy, r, a0, a1, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const W = 1.02;  // red bight half-height (tall enough for both draw-loop legs to pass cleanly)
const N = 0.36;  // red leg half-spacing

// Red bight: ends at the left, U at the right.
const red = [
  [-3.4, N], [-2.2, N], [-1.3, N], [-0.45, N + 0.16], [0.1, (N + W) / 2], [0.6, W - 0.08], [1.1, W],
  ...arc(1.1, 0, W, Math.PI / 2, -Math.PI / 2, 12).slice(1, -1),
  [1.1, -W], [0.6, -W + 0.08], [0.1, -(N + W) / 2], [-0.45, -N - 0.16], [-1.3, -N], [-2.2, -N], [-3.4, -N],
];

// White working rope: starts top-right, follows the reef path around the red legs,
// then pokes a draw-loop (bight) under the red U and comes back out to the bottom-left.
const white = [
  // Standing part from top-right, under red U, over red top leg
  [3.4, 0.42], [2.4, 0.42], [1.55, 0.44], [0.55, 0.64], [-0.15, 0.84], [-0.95, 0.92],
  // White U around behind both red legs on the left
  ...arc(-0.95, 0.08, 0.84, Math.PI / 2, (3 * Math.PI) / 2, 10).slice(1, -1),
  // Cross over red bottom leg, go under red U as the upper leg of the draw-loop
  [-0.95, -0.76], [-0.35, -0.58], [0.25, -0.34], [0.95, -0.06], [1.85, -0.06], [2.45, -0.08],
  // Draw-loop U on the right (the quick-release bight)
  ...arc(2.45, -0.36, 0.28, Math.PI / 2, -Math.PI / 2, 8).slice(1, -1),
  // Lower leg of the draw-loop back under red U and back over red bottom leg, exiting down-left
  [2.45, -0.64], [1.75, -0.62], [0.95, -0.62], [0.05, -0.74], [-0.85, -1.04], [-1.8, -1.32], [-3.1, -1.42],
];

export const slipreef = {
  id: 'slipreef',
  name: 'Slipped reef knot',
  aka: 'Reefing knot / half bow',
  family: 'Bends',
  set: 'naval',
  use: 'Reefing a sail, tying a parcel or lashing a bundle that needs to spill open in a hurry. One sharp pull on the loose tail collapses the draw-loop.',
  radius: 0.088,
  lift: { h: 0.105, w0: 0.1, w1: 0.45, step: 0.015 },
  camera: { position: [0, 0.35, 6.8], target: [0, -0.15, 0] },
  view: { clipX: [-2.8, 3.0], clipY: [-1.7, 1.3] },
  tier: { pitch: -0.72, note: 'Looking down at both ropes meeting, with the draw-loop on your right and release tail on your left.' },
  snug: {
    center: [0.2, -0.05], scale: [0.84, 0.84], aspect: [1.9, 1.2], r: [1.1, 2.5], lift: { h: 0.125, w0: 0.1, w1: 0.42 },
    pulls: [{ strand: 0, at: 0.14, dir: [-1, 0], text: 'Hold' }, { strand: 1, at: 0.12, dir: [1, 0], text: 'Pull' }],
  },
  // Crossings along red (top-left -> right U -> bottom-left):
  //   1: O white top-right? Wait — trace in order along red!
  //   red top leg crosses white top-left (U), white top-right (O? wait: red U goes OVER white standing, OVER both draw-loop legs!)
  //   Let's specify exact crossings verified by test!
  strands: [
    { id: 'red', path: red, color: 'red', spec: 'OUOOOUUO', start: 1 },
    { id: 'white', path: white, color: 'white', spec: 'UOUUOUUO', start: 0, working: true },
  ],
  parts: [
    part('other', 'Red legs', 'Both ends of the red rope leave together to the left.', [0, 0, 0.38], [0, 0.62, 1]),
    part('riding', 'Red U', 'Clamps the white standing part and both legs of the draw-loop.', [0, 0.38, 0.62]),
    part('standing', 'White standing part', 'Enters from the right under the red U.', [1, 0, 0.28]),
    part('loop', 'White U', 'Wraps behind both red legs on the left.', [1, 0.28, 0.46]),
    part('loop2', 'Draw-loop (bight)', 'Poked through the red U instead of the bare end.', [1, 0.46, 0.78]),
    part('working', 'Release tail', 'Pull this end to spill the whole knot instantly.', [1, 0.78, 1]),
  ],
  intro: 'The red rope is laid as a U opening left. The white end ties a reef, finishing with a bight.',
  steps: [
    { to: 0.18, text: 'Bring the white end in from the right, under the red U.' },
    { to: 0.30, text: 'Cross over the red top leg.' },
    { to: 0.45, text: 'Turn round behind both red legs on the left.' },
    { to: 0.68, text: 'Cross back over the red bottom leg and poke a bight under the red U.' },
    { to: 1, text: 'Bring the tail back under the red U and out to the left, leaving the draw-loop sticking out right.' },
    { to: 1.12, snug: true, text: 'Set it by pulling the red legs and white standing part, keeping the draw-loop clear.' },
  ],
  check: 'A true reef knot with a bight tucked through the red U on the right and the free release tail exiting to the left.',
};
