import { part } from './parts.mjs';

// Zeppelin bend (Rosendahl bend): two interlocking "6" and "9" loops!
// Symmetric, ultra-strong, and famous for never jamming even after extreme heavy loads.

// Red forms a "6" on the left (standing part exits top-left, loop sits bottom-center, tail tucks down-through center-right!).
// White is the exact 180° rotational twin (forms a "9" on the right, standing part exits bottom-right, tail tucks up-through center-left!).
const redPath = [
  [-4.4, 0.82], [-2.7, 0.82], [-1.42, 0.80],
  // Upper-left drop into the bottom of the "6" loop
  [-0.90, 0.18], [-1.02, -0.88], [-0.24, -1.42], [0.80, -1.28],
  [1.42, -0.52], [1.22, 0.46], [0.28, 0.88],
  // Tail curves left across the top of the "6" and tucks cleanly through the center-left eye!
  [-0.46, 0.58], [-0.46, -0.22], [-0.14, -0.76], [0.22, -1.60], [0.36, -2.35],
];
const whitePath = redPath.map(([x, y]) => [-x, -y]);

export const zeppelins = {
  id: 'zeppelins',
  name: 'Zeppelin bend',
  aka: 'Rosendahl bend',
  family: 'Bends',
  set: 'naval',
  use: 'Joining two ropes under heavy or cyclic loads where easy untying afterward matters—mooring lines, tow lines and general rigging. Even after extreme tension, push the collars together and it falls open.',
  radius: 0.072,
  lift: { h: 0.132, w0: 0.06, w1: 0.26, step: 0.015 },
  camera: { position: [0, 0.2, 8.0], target: [0, 0, 0] },
  view: { clipX: [-3.4, 3.4], clipY: [-2.3, 2.3] },
  tier: { pitch: -0.72, note: 'Holding the red “6” and white “9” flat together so each tail threads through both eyes.' },
  snug: {
    center: [0, 0], scale: [0.83, 0.82], aspect: [1.3, 1.2], r: [2.8, 4.4], lift: { h: 0.16, w0: 0.06, w1: 0.25 },
    pulls: [
      { strand: 0, at: 0.10, dir: [-1, 0], text: 'Pull' },
      { strand: 1, at: 0.10, dir: [1, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.28, word: 'lay “9” loop', what: 'over red “6”' },
    { at: 0.62, word: 'tuck tail', what: 'through both eyes' },
    { at: 0.86, word: 'exit opposite', what: 'red tail' },
  ],
  // Will verify exact crossing count and alternating spec via check-batch!
  strands: [
    { id: 'red', path: redPath, color: 'red', spec: 'OUOUOUOU', start: 1 },
    { id: 'white', path: whitePath, color: 'white', spec: 'OUOUOUOU', start: 0.12, working: true },
  ],
  parts: [
    part('other', 'Red “6” loop', 'Laid first with its tail tucked down through both loops.', [0, 0, 1]),
    part('standing', 'White standing end', 'Enters from the bottom right, opposite red.', [1, 0, 0.24]),
    part('loop', 'White “9” loop', 'Mirrors the red “6” loop cleanly over the middle.', [1, 0.24, 0.64]),
    part('working', 'White tail', 'Wraps round and tucks up through both eyes, opposite the red tail.', [1, 0.64, 1]),
  ],
  intro: 'Overlay a red “6” loop and a white “9” loop, then tuck each tail back through the double eye.',
  steps: [
    { to: 0.38, text: 'Bring the white line in from bottom-right and curve up into the “9” loop over red.' },
    { to: 0.64, text: 'Complete the “9” loop around the top of the red “6”.' },
    { to: 1, text: 'Tuck the white tail through both loops so the two tails exit straight out opposite sides.' },
    { to: 1.12, snug: true, text: 'Pull both standing ends apart—the two loops lock symmetrically and never jam.' },
  ],
  check: 'Two symmetric interlocking collars with standing ends leaving opposite horizontally and tails exiting opposite vertically.',
};
