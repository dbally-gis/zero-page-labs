import { part } from './parts.mjs';

// Ashley's stopper knot (oysterman's stopper): a bulky, three-lobed triangular stopper
// made by tying a slip knot and passing the working end straight through the slipped bight!

const path = [
  // Standing part enters from the left -> forms a classic overhand loop
  [-3.8, 0], [-2.0, 0], [-0.72, 0.04],
  [0.72, 0.52], [1.46, 1.18], [0.84, 1.82], [-0.14, 1.88], [-0.88, 1.38],
  [-0.94, 0.64], [-0.56, -0.04], [-0.22, -0.70], [0.36, -0.84],
  // Forms the slipped bight loop protruding right (the first two lobes), then loops back through that bight!
  [0.64, -0.24], [0.50, 0.44], [0.56, 1.14], [1.36, 1.24], [2.12, 0.88],
  [1.92, 0.14], [1.24, 0.08], [0.96, -0.44], [1.14, -1.08],
  // Working end curves up and passes cleanly through the bight eye to form the third triangular lobe!
  [1.76, -1.16], [2.26, -0.58], [2.04, 0.04], [1.74, 0.84], [1.96, 1.56], [2.50, 1.82], [3.3, 1.82],
];

export const ashleystopper = {
  id: 'ashleystopper',
  name: 'Ashley’s stopper knot',
  aka: 'Oysterman’s stopper',
  family: 'Stoppers',
  set: 'naval',
  use: 'An extra-large, flat-faced three-lobed stopper for oversized blocks and grommets where even a figure-eight might pull through.',
  radius: 0.072,
  lift: { h: 0.118, w0: 0.055, w1: 0.26, step: 0.015 },
  camera: { position: [0.3, 0.35, 7.6], target: [0.3, 0.35, 0] },
  view: { clipX: [-2.8, 3.0], clipY: [-1.6, 2.2] },
  tier: { pitch: -0.68, note: 'Holding the slip-knot bight open on the right while threading the tail back through it.' },
  snug: {
    center: [0.65, 0.40], scale: [0.84, 0.82], aspect: [1.4, 1.2], r: [1.6, 3.3], lift: { h: 0.132, w0: 0.055, w1: 0.24 },
    pulls: [{ at: 0.10, dir: [-1, 0], text: 'Pull' }, { at: 0.92, dir: [1, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'form', what: 'overhand loop' },
    { at: 0.56, word: 'push bight', what: 'through loop' },
    { at: 0.82, word: 'tuck end', what: 'through bight eye' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOUOUOU', start: 0.18, working: true }],
  parts: [
    part('standing', 'Standing part', 'Enters from the left.', [0, 0, 0.20]),
    part('loop', 'Overhand loop', 'First collar of the slip knot.', [0, 0.20, 0.42]),
    part('loop2', 'Slipped bight', 'Pushed through the overhand to form the open eye on the right.', [0, 0.42, 0.72]),
    part('working', 'Locking pass & end', 'Threaded straight through the bight eye to lock all three lobes.', [0, 0.72, 1]),
  ],
  intro: 'Tie a loose slip knot first, then pass the working end straight through the slipped bight.',
  steps: [
    { to: 0.42, text: 'Make an overhand loop crossing under the standing part.' },
    { to: 0.72, text: 'Push a bight through the loop as if tying a slip knot.' },
    { to: 1, text: 'Bring the working end round and straight through the eye of that bight.' },
    { to: 1.12, snug: true, text: 'Draw the standing part and working end so the three lobes seat into a broad triangle.' },
  ],
  check: 'Three neat symmetric lobes forming a flat, wide triangular face against the standing part.',
};
