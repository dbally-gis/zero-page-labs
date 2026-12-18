import { part } from './parts.mjs';

// Stevedore knot: a figure-eight stopper with one extra half-turn round the standing part
// before tucking up through the upper loop (6 alternating crossings). Bulkier than a figure-eight, still easy to untie.

const raw = [
  [-3.8, 0], [-2.1, 0], [-1.25, 0.02], [0, 0.08], [0.76, 0.46], [1.02, 1.14], [0.36, 1.60], [-0.42, 1.42],
  [-0.68, 0.74], [-0.38, 0.02], [0.02, -0.58], [0.58, -1.04], [0.22, -1.62], [-0.50, -1.42], [-0.86, -0.74],
  // Extra full turn around the standing part cleanly to the left (never re-crossing [-0.86, -0.74]!):
  [-0.86, 0.04], [-1.22, 0.54], [-1.66, 0.04], [-1.52, -0.68], [-1.20, -0.64], [-1.22, 0.04],
  // Up through the upper loop just like a figure-eight!
  [-1.08, 0.64], [-0.48, 0.76], [0.28, 0.88], [1.10, 0.96], [2.1, 0.96], [3.8, 0.96],
];
const path = raw.map(([x, y]) => [x * 1.4, y * 1.4]);

export const stevedore = {
  id: 'stevedore',
  name: 'Stevedore knot',
  aka: 'Cargo stopper knot',
  family: 'Stoppers',
  set: 'naval',
  use: 'A bulky maritime stopper at the end of a halyard or sheet that will not slip through a large block or fairlead, yet breaks open easily after a load.',
  radius: 0.075,
  lift: { h: 0.11, w0: 0.05, w1: 0.28, step: 0.015 },
  camera: { position: [-0.2, 0.2, 7.6], target: [-0.2, 0.1, 0] },
  view: { clipX: [-3.4, 3.2], clipY: [-2.6, 2.6] },
  tier: { pitch: -0.68, note: 'Holding the figure-eight flat, taking one extra turn round the standing part on the left.' },
  snug: {
    center: [-0.35, 0.08], scale: [0.84, 0.80], aspect: [1.5, 1.2], r: [1.8, 3.6], lift: { h: 0.125, w0: 0.05, w1: 0.26 },
    pulls: [{ at: 0.10, dir: [-1, 0], text: 'Pull' }, { at: 0.90, dir: [1, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.36, word: 'over', what: 'standing part' },
    { at: 0.56, word: 'extra turn', what: 'round standing part' },
    { at: 0.78, word: 'up through', what: 'upper loop' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOUOUOUOUOU', start: 0.20, working: true }],
  parts: [
    part('standing', 'Standing part', 'Enters from the left.', [0, 0, 0.22]),
    part('loop', 'Upper loop', 'Formed first by crossing over the standing part.', [0, 0.22, 0.44]),
    part('loop2', 'Extra half-turn', 'Wraps once more round the standing part than a figure-eight.', [0, 0.44, 0.72]),
    part('working', 'Working end', 'Comes up through the upper loop to finish the bulky stopper.', [0, 0.72, 1]),
  ],
  intro: 'Begin like a figure-eight knot, then add one more turn around the standing part before tucking through.',
  steps: [
    { to: 0.42, text: 'Make a loop up and back, crossing over the standing part.' },
    { to: 0.72, text: 'Take the end behind the standing part and wrap one extra turn round it.' },
    { to: 1, text: 'Bring the end up through the upper loop from the front.' },
    { to: 1.12, snug: true, text: 'Pull both ends so the extra turn packs neatly beside the figure-eight.' },
  ],
  check: 'A figure-eight with an extra coil wrapped cleanly round the standing part—wider than an 8, still easy to break open.',
};
