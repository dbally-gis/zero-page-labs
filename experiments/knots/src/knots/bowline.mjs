import { part } from './parts.mjs';
// Bowline: a fixed loop that will not slip or jam.
// One rope, drawn from the standing part (top) to the tail. Tied the "rabbit" way:
// a small loop with the loop side on top, end up through it, round behind the standing part, back down.

const SCALE = 1.35;
const raw = [
  // Standing part, coming down from the top.
  [0.05, 4.7], [0.02, 3.8], [0, 3.1], [0, 2.5],
  // Small loop (the "rabbit hole"): crosses at X, runs round anticlockwise.
  [-0.25, 1.9], [-0.55, 1.5], [-0.52, 1.0], [-0.12, 0.7], [0.4, 0.78], [0.66, 1.18], [0.6, 1.66], [0.32, 1.98],
  // Back over the standing part at X, then out to the left as the main loop.
  [-0.05, 2.18], [-0.5, 2.26], [-0.95, 2.4], [-1.4, 2.05], [-1.6, 0.8],
  [-1.5, -0.6], [-0.9, -1.55], [0, -1.85], [0.9, -1.55], [1.5, -0.6], [1.3, 0.0],
  // Working end: up through the hole…
  [0.75, 0.22], [0.36, 0.5], [0.26, 1.0], [0.24, 1.5], [0.27, 2.0], [0.32, 2.55], [0.32, 3.0],
  // …round behind the standing part…
  [0.18, 3.32], [-0.18, 3.32], [-0.33, 3.0], [-0.33, 2.55],
  // …and back down the hole. The tail finishes inside the main loop.
  [-0.3, 2.0], [-0.27, 1.45], [-0.22, 0.9], [-0.2, 0.4], [-0.18, -0.05],
];
const path = raw.map(([x, y]) => [x * SCALE, y * SCALE]);

export const bowline = {
  id: 'bowline',
  name: 'Bowline',
  aka: 'King of knots',
  family: 'Loops',
  set: 'scouting',
  use: 'A fixed loop at the end of a line: mooring to a ring, a rescue loop, a sheet to a sail clew. Easy to untie after a heavy load.',
  radius: 0.075,
  lift: { h: 0.09, w0: 0.03, w1: 0.38, step: 0.015 },
  camera: { position: [0, 0.3, 9.6], target: [0, 0, 0] },
  view: { clipY: [-3, 5.2] },
  // Tier's-eye view: you hold the knot in front of you, the standing part running away towards the load.
  tier: { pitch: -0.78, note: 'As you hold it: the standing part runs away from you.' },
  // Dress and set: the core snugs down towards the collar; the main loop and the long ends stay put.
  snug: {
    center: [0, 2.7], scale: [0.85, 0.7], r: [0.6, 3.4], lift: { h: 0.1, w0: 0.04, w1: 0.4 },
    // Where to hold and which way to pull, as [rope fraction, direction in the drawing].
    pulls: [{ at: 0.045, dir: [0, 1], text: 'Pull' }, { at: 0.5, dir: [0, -1], text: 'Hold' }, { at: 0.985, dir: [0, -1], text: 'Hold' }],
  },
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUUOOUOUUOUOOU', start: 0.09, working: true }],
  parts: [
    part('standing', 'Standing part', 'Takes the load. The collar of the knot wraps round it.', [0, 0, 0.11]),
    part('loop', 'Small loop', 'The rabbit hole. It nips the end once the knot is set.', [0, 0.11, 0.29]),
    part('loop2', 'Main loop', 'The fixed loop you wanted. It will not slip or jam.', [0, 0.29, 0.71]),
    part('working', 'Working end', 'Up through the small loop, round the standing part, back down.', [0, 0.71, 1]),
  ],
  intro: 'The standing part comes down from the top. Leave plenty of rope below it for the loop.',
  steps: [
    { to: 0.3, text: 'Make a small loop, with the rope below lying on top of the standing part. This is the rabbit hole.' },
    { to: 0.71, text: 'Run the rope round in a big loop, the size you want, and bring the end up underneath the small loop.' },
    { to: 0.8, text: 'The rabbit comes up out of the hole: the end goes up through the small loop from underneath.' },
    { to: 0.885, text: 'Round the back of the tree: take the end behind the standing part.' },
    { to: 1, text: 'Back down the hole, beside itself. The end lies alongside its own up-going leg.' },
    { to: 1.12, snug: true, text: 'Dress and set: straighten the parts so nothing is twisted, hold the end and the loop together, and pull the standing part hard.' },
  ],
  check: 'The end goes up and down through the small loop and round the standing part in a collar. The tail finishes inside the main loop.',
};
