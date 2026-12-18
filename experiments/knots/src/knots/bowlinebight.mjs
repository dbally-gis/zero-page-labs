import { arc, offset2D } from './shapes.mjs';
import { part } from './parts.mjs';

// Bowline on a bight: doubled-rope bowline forming two independent fixed loops
// locked by one bowline collar. Classic rescue harness ("Bosun's chair") and anchor knot.

const SCALE = 1.85;
const rawCore = [
  [0.05, 4.4], [0.02, 3.6], [0, 2.9], [0, 2.3],
  [-0.30, 1.75], [-0.62, 1.38], [-0.58, 0.90], [-0.14, 0.62], [0.46, 0.72], [0.74, 1.15], [0.68, 1.66], [0.36, 1.98],
  [-0.05, 2.18], [-0.55, 2.28], [-1.05, 2.40], [-1.52, 2.00], [-1.72, 0.78],
  [-1.60, -0.62], [-0.96, -1.62], [0, -1.92], [0.96, -1.62], [1.60, -0.62], [1.38, 0.04],
  [0.78, 0.24], [0.40, 0.52], [0.30, 1.04], [0.28, 1.54], [0.30, 2.04], [0.36, 2.58], [0.36, 3.04],
  [0.20, 3.42], [-0.20, 3.42], [-0.36, 3.04], [-0.36, 2.58],
  [-0.32, 2.04], [-0.28, 1.48], [-0.24, 0.92], [-0.22, 0.42],
].map(([x, y]) => [x * SCALE, y * SCALE]);

// Offset into twin parallel strands joined at the bottom by the collar bight!
// Wait: in Bowline on a bight, the doubled rope makes the twin main loops, and the bight tip loops OVER both twin loops
// to form the collar around the standing pair! Trace cleanly as twin parallel loops sharing the collar:
const d = 0.185;
const legA = offset2D(rawCore, +d);
const legB = offset2D(rawCore, -d).reverse();
const aEnd = legA.at(-1), bStart = legB[0];
const tip = [
  [aEnd[0] - 0.06, aEnd[1] - 0.45],
  [(aEnd[0] + bStart[0]) / 2, Math.min(aEnd[1], bStart[1]) - 0.68],
  [bStart[0] + 0.06, bStart[1] - 0.45],
];

const path = [...legA, ...tip, ...legB];

// Single bowline spec 'OUUOOUOUUOUOOU' (14 encounters) doubled -> every O becomes OO, every U becomes UU!
const dbl = (s) => [...s].map((c) => c + c).join('');
const rev = (s) => [...s].reverse().join('');
const spec = dbl('OUUOOUOUUOUOOU') + rev(dbl('OUUOOUOUUOUOOU'));

export const bowlinebight = {
  id: 'bowlinebight',
  name: 'Bowline on a bight',
  aka: 'Double bowline / rescue chair',
  family: 'Loops',
  set: 'climbing',
  use: 'Forms two independent, non-slipping fixed loops in the middle of a rope without needing either end. Used in rescue (one loop for each leg) and equalized dual-point anchors.',
  radius: 0.055,
  lift: { h: 0.125, w0: 0.06, w1: 0.24, step: 0.02 },
  camera: { position: [0, 0.7, 13.4], target: [0, 1.0, 0] },
  view: { clipX: [-4.2, 4.2], clipY: [-4.0, 7.0] },
  tier: { pitch: -0.74, note: 'Holding the doubled rope upright, standing pair running away from you.' },
  snug: {
    center: [0, 3.6], scale: [0.86, 0.80], aspect: [1.3, 1.5], r: [4.0, 6.5], lift: { h: 0.165, w0: 0.068, w1: 0.25 },
    pulls: [{ at: 0.03, dir: [0, 1], text: 'Pull' }, { at: 0.25, dir: [0, -1], text: 'Loops' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.12, word: 'form', what: 'doubled rabbit hole' },
    { at: 0.26, word: 'open', what: 'twin main loops' },
    { at: 0.40, word: 'up through', what: 'small loop' },
    { at: 0.50, word: 'collar over', what: 'standing pair' },
    { at: 0.78, word: 'dress', what: 'twin loops parallel' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec, start: 0.05, working: true }],
  parts: [
    part('standing', 'Standing pair (leg 1)', 'First leg entering from the top.', [0, 0, 0.06]),
    part('loop', 'First loop & small loop', 'Forms the first fixed loop and doubled rabbit hole.', [0, 0.06, 0.45]),
    part('riding', 'Locking bight collar', 'Passes through the hole and locks round the standing pair.', [0, 0.45, 0.55]),
    part('loop2', 'Second loop', 'Forms the matching independent second fixed loop.', [0, 0.55, 0.94]),
    part('working', 'Standing pair (leg 2)', 'Second leg exiting beside the first.', [0, 0.94, 1]),
  ],
  intro: 'Double the rope into a long bight and tie a bowline collar to create two matching loops.',
  steps: [
    { to: 0.16, text: 'Form a small loop (the rabbit hole) in the doubled rope.' },
    { to: 0.36, text: 'Sweep out the twin fixed loops below the small loop.' },
    { to: 0.55, text: 'Push the bight up through the small loop and wrap it around the standing pair.' },
    { to: 1, text: 'Dress both loops neatly parallel back through the collar.' },
    { to: 1.12, snug: true, text: 'Hold both loops and pull the standing pair firmly to lock the collar.' },
  ],
  check: 'Two equal, non-slipping loops locked by a clean bowline collar around the standing pair.',
};
