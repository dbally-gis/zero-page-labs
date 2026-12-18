import { arc } from './shapes.mjs';
import { part } from './parts.mjs';

// Sheepshank: traditional rope shortener (or bypassing a frayed section in the middle of a rope)
// without cutting either end—three parallel folded legs locked by a half-hitch collar at each end.

const path = [
  // Left standing end enters -> crosses over the left bight and forms the LEFT half-hitch collar!
  [-4.4, 0.40], [-3.2, 0.40], [-2.45, 0.40], [-1.62, 0.42],
  [-1.56, 1.06], [-2.22, 1.24], [-2.84, 0.74], [-2.84, 0.04], [-2.48, -0.62], [-1.85, -0.80],
  // Bottom leg runs right to the RIGHT bight
  [-0.8, -0.80], [0.8, -0.80], [1.85, -0.80],
  // Right bight U-turn (trapped inside the right half-hitch collar!)
  ...arc(1.95, -0.40, 0.40, -Math.PI / 2, Math.PI / 2, 10).slice(1, -1),
  // Middle leg runs left back to the LEFT bight
  [1.85, 0.0], [0.0, 0.0], [-1.85, 0.0],
  // Left bight U-turn curving cleanly LEFT (trapped inside the left half-hitch collar!)
  ...arc(-1.95, 0.40, 0.40, Math.PI * 1.5, Math.PI * 0.5, 10).slice(1, -1),
  // Top leg runs right to the RIGHT half-hitch collar
  [-1.85, 0.80], [0.8, 0.80], [1.85, 0.80],
  // Right half-hitch loop (180° rotational mirror of the left collar) -> exits Right standing end!
  [2.48, 0.62], [2.84, -0.04], [2.84, -0.74], [2.22, -1.24], [1.56, -1.06],
  [1.62, -0.42], [2.45, -0.40], [3.2, -0.40], [4.4, -0.40],
];

export const sheepshank = {
  id: 'sheepshank',
  name: 'Sheepshank',
  aka: 'Rope shortener',
  family: 'Utility',
  set: 'scouting',
  use: 'Temporarily shortening a long rope or taking tension off a damaged middle section without cutting either end. Must stay under steady tension (or be toggled through the bights) so the half hitches do not spill.',
  radius: 0.068,
  lift: { h: 0.115, w0: 0.05, w1: 0.24, step: 0.015 },
  camera: { position: [0, 0.2, 8.6], target: [0, 0, 0] },
  view: { clipX: [-3.6, 3.6], clipY: [-1.4, 1.4] },
  tier: { pitch: -0.68, note: 'Holding the three parallel folds flat while slipping a half hitch over each end bight.' },
  snug: {
    center: [0, 0], scale: [0.86, 0.80], aspect: [2.2, 1.0], r: [2.6, 4.2], lift: { h: 0.125, w0: 0.05, w1: 0.22 },
    pulls: [{ at: 0.04, dir: [-1, 0], text: 'Tension' }, { at: 0.96, dir: [1, 0], text: 'Tension' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.16, word: 'left collar', what: 'half hitch' },
    { at: 0.44, word: 'fold Z-bights', what: 'three parallel legs' },
    { at: 0.84, word: 'right collar', what: 'half hitch' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOUOUOUOU', start: 0.08, working: true }],
  parts: [
    part('standing', 'Left standing end', 'Enters from the left under tension.', [0, 0, 0.10]),
    part('loop', 'Left half-hitch collar', 'Grips the left folded bight.', [0, 0.10, 0.24]),
    part('riding', 'Three parallel folds', 'Takes up the extra slack in a neat S-fold.', [0, 0.24, 0.76]),
    part('loop2', 'Right half-hitch collar', 'Grips the right folded bight.', [0, 0.76, 0.90]),
    part('working', 'Right standing end', 'Exits straight to the right under tension.', [0, 0.90, 1]),
  ],
  intro: 'Fold the slack into an S-shape (three parallel legs) and lock each folded bight with a half hitch.',
  steps: [
    { to: 0.24, text: 'Form the left half-hitch collar around the incoming end.' },
    { to: 0.56, text: 'Lay the bottom and middle folds across to form the right bight.' },
    { to: 0.76, text: 'Loop back through the left half-hitch collar and lay the top fold.' },
    { to: 1, text: 'Lock the right bight inside the matching right half-hitch collar.' },
    { to: 1.12, snug: true, text: 'Keep steady outward tension on both standing ends so both collars stay locked.' },
  ],
  check: 'Three neat parallel legs held tight by one half-hitch collar on each folded bight.',
};
