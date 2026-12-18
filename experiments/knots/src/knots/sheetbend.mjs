import { part } from './parts.mjs';

// Sheet bend: joins two ropes, even of different thickness.
// Blue makes a U (bight); red comes up through it, round behind both legs, and tucks under itself.
const blueRaw = [
  [-3.6, 0.36], [-1.6, 0.36], [-0.4, 0.36], [0.3, 0.36], [0.72, 0.28], [0.92, 0], [0.72, -0.28], [0.3, -0.36],
  [-0.4, -0.36], [-1.6, -0.36], [-3.6, -0.36],
];
const redRaw = [
  [3.6, 0.02], [2.0, 0.02], [1.2, 0.02], [0.55, 0.02], [-0.08, 0.02], [-0.3, 0.2], [-0.42, 0.62], [-0.72, 0.82],
  [-0.95, 0.42], [-0.95, -0.3], [-0.8, -0.74], [-0.3, -0.82], [0.12, -0.5], [0.2, -0.12], [0.16, 0.14], [0.0, 0.2],
];

const S = 1.3; // room for the rope's thickness
const blue = blueRaw.map(([x, y]) => [x * S, y * S]);
const red = redRaw.map(([x, y]) => [x * S, y * S]);

export const sheetbend = {
  id: 'sheetbend',
  name: 'Sheet bend',
  aka: 'Weaver’s knot',
  family: 'Bends',
  set: 'scouting',
  use: 'Joins two ropes, and is the bend to use when one is thicker or stiffer: make the U in the thicker one.',
  radius: 0.075,
  lift: { h: 0.085, w0: 0.04, w1: 0.26, step: 0.015 },
  camera: { position: [0, 0.3, 6.4], target: [0, 0, 0] },
  view: { clipX: [-2.6, 2.6] },
  tier: { pitch: -0.72, note: 'As you hold it: the thick white U in your left hand, the red line coming from the right.' },
  snug: {
    center: [-0.25, 0], scale: [0.8, 0.8], aspect: [1.7, 1], r: [0.9, 2.3], lift: { h: 0.09, w0: 0.04, w1: 0.24 },
    pulls: [
      { strand: 0, at: 0.78, dir: [-1, 0], text: 'Pull' },
      { strand: 0, at: 0.22, dir: [-1, 0], text: 'Hold' },
      { strand: 1, at: 0.25, dir: [1, 0], text: 'Pull' },
    ],
  },
  strands: [
    { id: 'blue', path: blue, color: 'white', spec: 'OUOUO', start: 1 },
    { id: 'red', path: red, color: 'red', spec: 'UOOUUOU', start: 0, working: true },
  ],
  parts: [
    part('other', 'White legs', 'The two legs of the white rope: standing part below, short end on top.', [0, 0, 0.42], [0, 0.58, 1]),
    part('loop', 'White U', 'Make the U in the thicker rope.', [0, 0.42, 0.58]),
    part('standing', 'Red standing part', 'Comes up through the U from behind.', [1, 0, 0.45]),
    part('riding', 'Red turn', 'Goes round behind both legs of the U.', [1, 0.45, 0.85]),
    part('working', 'Red working end', 'Tucks under its own standing part, not through the U.', [1, 0.85, 1]),
  ],
  intro: 'Make a U in the white rope. The red end does the work.',
  steps: [
    { to: 0.54, text: 'Bring the red end up through the white U from behind, over the top leg.' },
    { to: 0.78, text: 'Take it round behind both legs of the white U.' },
    { to: 0.935, text: 'Bring it back to the front, over the bottom leg.' },
    { to: 1, text: 'Tuck it under its own standing part, not through the U. Both short ends finish on the same side.' },
    { to: 1.12, snug: true, text: 'Dress and set: hold the white short end and pull both standing parts so the red tail stays trapped.' },
  ],
  check: 'The red end lies trapped between the red standing part and the white U. The two short ends sit on the same side.',
};
