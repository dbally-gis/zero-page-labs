import { part } from './parts.mjs';

// Double sheet bend: a sheet bend with an extra turn around the white bight
// for joining slippery lines or ropes of very different thickness.
const blueRaw = [
  [-4.0, 0.42], [-2.2, 0.42], [-0.6, 0.42], [0.35, 0.42], [0.82, 0.32], [1.02, 0],
  [0.82, -0.32], [0.35, -0.42], [-0.6, -0.42], [-2.2, -0.42], [-4.0, -0.42],
];

// Red comes up through the white U, runs along the middle of the U, wraps round behind both legs (turn 1),
// tucks under its standing part, wraps round behind both legs a second time to the left (turn 2),
// and tucks under its own standing part again!
const redRaw = [
  [3.8, 0.04], [2.2, 0.04], [1.3, 0.04], [0.55, 0.04], [-0.25, 0.04], [-0.95, 0.04],
  // Turn 1 (x ∈ [-1.65, -0.85]): up over top leg, behind both legs, up over bottom leg, under own standing part
  [-1.12, 0.30], [-1.22, 0.78], [-1.48, 0.90], [-1.66, 0.44], [-1.66, -0.44],
  [-1.50, -0.88], [-1.18, -0.88], [-0.95, -0.46], [-0.88, -0.06],
  // Crosses UNDER own standing part at (-0.88, 0.04), arcs RIGHT to wrap Turn 2 cleanly beside Turn 1 (x ∈ [-0.55, +0.25])
  [-0.84, 0.34], [-0.66, 0.82], [-0.36, 0.88], [-0.20, 0.44], [-0.20, -0.44],
  [-0.08, -0.88], [0.22, -0.86], [0.34, -0.42], [0.26, -0.08], [0.16, 0.24],
];

const S = 1.4;
const blue = blueRaw.map(([x, y]) => [x * S, y * S]);
const red = redRaw.map(([x, y]) => [x * S, y * S]);

export const doublesheet = {
  id: 'doublesheet',
  name: 'Double sheet bend',
  aka: 'Double weaver’s knot',
  family: 'Bends',
  set: 'naval',
  use: 'Joining two ropes when one is much thicker, stiffer or more slippery than the other. The second turn doubles the grip on the bight.',
  radius: 0.070,
  lift: { h: 0.115, w0: 0.06, w1: 0.28, step: 0.015 },
  camera: { position: [-0.4, 0.3, 7.6], target: [-0.4, 0, 0] },
  view: { clipX: [-3.6, 2.8], clipY: [-1.7, 1.7] },
  tier: { pitch: -0.72, note: 'Holding the thick white U in your left hand while laying both red turns.' },
  snug: {
    center: [-0.75, 0], scale: [0.78, 0.78], aspect: [2.2, 1.2], r: [2.6, 4.0], lift: { h: 0.125, w0: 0.06, w1: 0.26 },
    pulls: [
      { strand: 0, at: 0.80, dir: [-1, 0], text: 'Pull' },
      { strand: 0, at: 0.20, dir: [-1, 0], text: 'Hold' },
      { strand: 1, at: 0.18, dir: [1, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.28, word: 'up through', what: 'white U' },
    { at: 0.48, word: 'behind', what: 'white legs (turn 1)' },
    { at: 0.62, word: 'under', what: 'red standing part' },
    { at: 0.80, word: 'behind', what: 'white legs (turn 2)' },
    { at: 0.96, word: 'under', what: 'red standing part' },
  ],
  strands: [
    { id: 'blue', path: blue, color: 'white', spec: 'OUUOOUOUO', start: 1 },
    { id: 'red', path: red, color: 'red', spec: 'UOOOOUUOUOUUUOU', start: 0, working: true },
  ],
  parts: [
    part('other', 'White legs', 'Standing part below, short end on top.', [0, 0, 0.42], [0, 0.58, 1]),
    part('loop', 'White U', 'Form the U in the thicker rope.', [0, 0.42, 0.58]),
    part('standing', 'Red standing part', 'Enters up through the white U from behind.', [1, 0, 0.30]),
    part('loop2', 'First turn', 'Wraps round behind both white legs and tucks under itself.', [1, 0.30, 0.65]),
    part('riding', 'Second turn', 'Wraps round both white legs a second time beside the first.', [1, 0.65, 0.90]),
    part('working', 'Red working end', 'Tucked again under its own standing part.', [1, 0.90, 1]),
  ],
  intro: 'Make a U in the thicker white rope. The thinner red end wraps it twice.',
  steps: [
    { to: 0.36, text: 'Bring the red end up through the white U from behind and over the top leg.' },
    { to: 0.58, text: 'Take it round behind both legs of the white U and back over the bottom leg.' },
    { to: 0.68, text: 'Tuck it under its own standing part (this much is a single sheet bend).' },
    { to: 0.88, text: 'Instead of stopping, take the end round behind both white legs a second time.' },
    { to: 1, text: 'Tuck it back under its own standing part alongside the first turn.' },
    { to: 1.12, snug: true, text: 'Hold the white short end and pull both standing parts to lock both turns tight.' },
  ],
  check: 'Two parallel turns wrapping the white U, with the red tail trapped under its own standing part and both short ends on the same side.',
};
