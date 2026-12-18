import { part } from './parts.mjs';

// Figure-eight knot: the stopper that does not jam. One more half-turn than the overhand.
const raw = [
  [-3.6, 0], [-1.6, 0], [-0.9, 0.02], [0, 0.06], [0.62, 0.38], [0.86, 0.98], [0.32, 1.42], [-0.38, 1.25],
  [-0.62, 0.68], [-0.38, 0.02], [-0.02, -0.5], [0.52, -0.92], [0.24, -1.42], [-0.42, -1.25], [-0.82, -0.62],
  [-0.76, -0.02], [-0.35, 0.46], [0.2, 0.72], [0.8, 0.82], [1.8, 0.82], [3.6, 0.82],
];
// Spread out so the four crossings near the middle have room for the rope's thickness.
const path = raw.map(([x, y]) => [x * 1.4, y * 1.4]);

export const figure8 = {
  id: 'figure8',
  name: 'Figure-eight knot',
  aka: 'Flemish knot',
  family: 'Stoppers',
  set: 'scouting',
  use: 'A stopper at the end of a line that stays easy to untie after a load. Sailors put one in each sheet end.',
  radius: 0.08,
  lift: { h: 0.09, w0: 0.05, w1: 0.32, step: 0.015 },
  camera: { position: [0, 0.3, 6.4], target: [0, 0, 0] },
  view: { clipX: [-3.0, 3.0] },
  tier: { pitch: -0.68, note: 'As you hold it: looking down at the 8 with the ends to each side.' },
  snug: {
    center: [0.05, 0.1], scale: [0.86, 0.76], aspect: [1.4, 1.2], r: [1.4, 3.2], lift: { h: 0.11, w0: 0.05, w1: 0.3 },
    pulls: [{ at: 0.13, dir: [-1, 0], text: 'Pull' }, { at: 0.88, dir: [1, 0], text: 'Pull' }],
  },
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOUOU', start: 0.27, working: true }],
  parts: [
    part('standing', 'Standing part', 'The long part of the rope.', [0, 0, 0.25]),
    part('loop', 'Upper loop', 'Made first, by crossing over the standing part.', [0, 0.25, 0.56]),
    part('loop2', 'Lower loop', 'Goes round behind the standing part.', [0, 0.56, 0.75]),
    part('working', 'Working end', 'Comes up through the upper loop.', [0, 0.75, 1]),
  ],
  intro: 'The standing part comes in from the left.',
  steps: [
    { to: 0.5, text: 'Make a loop up and back, crossing over the standing part.' },
    { to: 0.73, text: 'Take the end on round behind the standing part.' },
    { to: 1, text: 'Bring it up through the upper loop, from the front.' },
    { to: 1.12, snug: true, text: 'Pull both ends to set it. It should lie flat like an 8.' },
  ],
  check: 'Two loops in an 8, four crossings, alternating over and under. The end leaves beside the standing part.',
};
