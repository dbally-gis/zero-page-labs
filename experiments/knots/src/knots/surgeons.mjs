import { arc } from './shapes.mjs';
import { part } from './parts.mjs';

// Surgeon's knot: a reef knot with an extra twist in the first half so friction holds
// the bundle or suture tight while you tie the second half.

const W = 0.88;
const N = 0.36;

// Red rope: flat top leg at y = +0.44 and crisp curved bottom leg like reef.mjs!
const red = [
  [-4.0, N], [-2.6, N], [-1.5, N + 0.06], [-0.6, 0.44], [0.25, 0.44], [1.05, 0.62], [1.55, W],
  ...arc(1.55, 0, W, Math.PI / 2, -Math.PI / 2, 10).slice(1, -1),
  [1.55, -W], [0.95, -W + 0.06], [0.35, -0.68], [-0.30, -0.44], [-1.0, -N], [-2.6, -N], [-4.0, -N],
];

// White rope: crisp double twist around red's flat top leg (y = 0.44), then classic reef finish on the bottom.
const white = [
  [4.0, N], [2.7, N], [1.95, 0.38], [1.20, 0.86], [0.68, 0.88], [0.28, 0.04], [-0.28, 0.04],
  [-0.78, 0.88], [-1.32, 0.90],
  ...arc(-1.32, 0.04, 0.86, Math.PI / 2, (3 * Math.PI) / 2, 10).slice(1, -1),
  [-1.32, -0.82], [-0.55, -0.80], [0.15, -0.46], [0.75, -0.26], [1.95, -N], [2.7, -N], [4.0, -N],
];

export const surgeons = {
  id: 'surgeons',
  name: 'Surgeon’s knot',
  aka: 'Double-twist reef knot',
  family: 'Bends',
  set: 'scouting',
  use: 'Tying parcels, sutures or bandages under tension. The extra twist in the first half holds the slack so it does not loosen before you lock the second half.',
  radius: 0.082,
  lift: { h: 0.125, w0: 0.08, w1: 0.34, step: 0.015 },
  camera: { position: [0, 0.4, 6.8], target: [0, 0, 0] },
  view: { clipX: [-3.2, 3.2] },
  tier: { pitch: -0.72, note: 'Looking down at both ropes meeting, with the double twist across the top.' },
  snug: {
    center: [0, 0], scale: [0.84, 0.84], aspect: [2.1, 1], r: [1.3, 2.7], lift: { h: 0.138, w0: 0.08, w1: 0.32 },
    pulls: [{ strand: 0, at: 0.1, dir: [-1, 0], text: 'Pull' }, { strand: 1, at: 0.9, dir: [1, 0], text: 'Pull' }],
  },
  strands: [
    { id: 'red', path: red, color: 'red', spec: 'OUOUOOUO', start: 1 },
    { id: 'white', path: white, color: 'white', spec: 'UOUOUUOU', start: 0, working: true },
  ],
  parts: [
    part('other', 'Red legs', 'Both red ends leave together to the left.', [0, 0, 0.42], [0, 0.58, 1]),
    part('riding', 'Red U', 'Wraps around both white legs.', [0, 0.42, 0.58]),
    part('standing', 'White standing part', 'Enters from top-right under the red U.', [1, 0, 0.20]),
    part('loop2', 'Double twist', 'Extra wrap round the red top leg that holds tension.', [1, 0.20, 0.48]),
    part('loop', 'White U', 'Curves behind both red legs on the left.', [1, 0.48, 0.66]),
    part('working', 'White working end', 'Finishes like a reef knot under the red U.', [1, 0.66, 1]),
  ],
  intro: 'The red rope is laid as a U opening left. White adds an extra twist on the top leg before finishing like a reef.',
  steps: [
    { to: 0.25, text: 'Bring the white end in from the right, under the red U and over the red top leg.' },
    { to: 0.48, text: 'Dip under and back over the red top leg a second time—this extra twist holds the tension.' },
    { to: 0.66, text: 'Turn the white end round behind both red legs on the left.' },
    { to: 0.80, text: 'Cross back over the red bottom leg.' },
    { to: 1, text: 'Finish under the red U beside the white standing part.' },
    { to: 1.12, snug: true, text: 'Pull both sides together to set the flat reef lock over the double twist.' },
  ],
  check: 'A reef knot with one extra twist on the first half; both ends of each rope still lie together and leave on the same side.',
};
