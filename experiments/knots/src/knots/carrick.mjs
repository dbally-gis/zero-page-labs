import { arc } from './shapes.mjs';
import { part } from './parts.mjs';

// Carrick bend (full / sailor's carrick bend): the strongest, most jam-resistant bend for heavy hawsers.
// Symmetric 8-crossing alternating weave with standing ends leaving diagonally opposite.

const R = 1.18;
// Red strand: enters top-left (standing), loops down around the bottom-right in a clean C/oval,
// crosses over itself at left-center, and exits bottom-left (short end).
const red = [
  [-3.8, 0.86], [-2.2, 0.86], [-1.25, 0.84], [-0.45, 0.72],
  [0.35, 0.56], [1.05, 0.22], [1.26, -0.32], [0.95, -0.92],
  [0.20, -1.16], [-0.62, -1.04], [-1.18, -0.58], [-1.22, 0.08],
  [-0.86, 0.62], [-0.45, 0.96], [-0.15, 1.38],
  // Short end exits top-center/left? No — classic Carrick bend has standing end TOP-LEFT and tail BOTTOM-LEFT!
];

// Clean exact symmetric Carrick bend (two interlocking loops, rotated 180° from each other!):
// Strand 0 (red): starts TOP-LEFT [-3.6, 0.92], curves down-right into a wide loop around bottom-right,
// comes up-left across the middle, and exits TOP-RIGHT? Wait: in a classic Carrick bend:
//   - Red standing end: LEFT-TOP [-3.8, 0.72] -> runs right-down across lower arc -> curves up around right -> crosses left across upper arc -> exits LEFT-BOTTOM [-3.2, -0.72]?
//   NO! If red exits LEFT-BOTTOM and white enters RIGHT-BOTTOM, look at the exact 180°-rotational Carrick bend:
//   Red: [-3.8, 0.78] (standing left-top) -> curves gently across [0, 0.95] -> [1.1, 0.55] -> [1.25, -0.15] -> [0.65, -0.82] -> [-0.25, -0.85] -> [-0.95, -0.32] -> [-0.82, 0.42] -> [-0.10, 0.90]?
//   Trace simple exact 180°-symmetric Carrick bend:
//     Red starts TOP-LEFT [-3.8, 0.95], sweeps down-right through (-0.6, 0.55) -> (0.55, 0.55) -> (1.2, 0.05)
//     -> (1.0, -0.75) -> (0.15, -1.05) -> (-0.75, -0.78) -> (-1.15, -0.15) -> (-0.85, 0.55)?
//   Wait: in the true Carrick bend (ABOK #1439), EACH rope makes a simple loop (1 self-crossing!) and the two loops weave at 6 mutual crossings = 8 crossings total!
//   Let's write that exact 180°-symmetric pair:
// Classic 180°-symmetric Carrick bend: each strand forms an open loop (1 self-crossing),
// and the two loops weave cleanly at 6 mutual crossings (8 total, every crossing ~90° and alternating).
const redPath = [
  [-4.0, 0.66], [-2.5, 0.66], [-1.35, 0.66], [-0.35, 0.66],
  [0.55, 0.64], [1.46, 0.36], [1.62, -0.32], [1.18, -1.16],
  [0.24, -1.42], [-0.78, -1.16], [-1.26, -0.38], [-1.14, 0.44],
  [-0.86, 1.24], [-0.62, 1.82], [-0.52, 2.30],
];
// Rotate 180° (x -> -x, y -> -y) for white!
const whitePath = redPath.map(([x, y]) => [-x, -y]);

export const carrick = {
  id: 'carrick',
  name: 'Carrick bend',
  aka: 'Sailor’s bend / Josephine knot',
  family: 'Bends',
  set: 'naval',
  use: 'Joining two heavy, stiff or wet hawsers. Every crossing alternates over and under, so it capsizes cleanly under load and can still be untied afterward.',
  radius: 0.078,
  lift: { h: 0.135, w0: 0.08, w1: 0.32, step: 0.015 },
  camera: { position: [0, 0.3, 7.4], target: [0, 0, 0] },
  view: { clipX: [-3.0, 3.0], clipY: [-2.0, 2.0] },
  tier: { pitch: -0.72, note: 'Looking straight down at the flat woven mat before it capsizes under load.' },
  snug: {
    center: [0, 0], scale: [0.85, 0.85], aspect: [1.3, 1.1], r: [1.5, 3.0], lift: { h: 0.15, w0: 0.08, w1: 0.30 },
    pulls: [
      { strand: 0, at: 0.12, dir: [-1, 0], text: 'Pull' },
      { strand: 1, at: 0.12, dir: [1, 0], text: 'Pull' },
    ],
  },
  // Pure alternating 8-crossing weave (each strand meets 8 crossings: 2 self + 6 mutual = OUOUOUOU / UOUOUOUO).
  strands: [
    { id: 'red', path: redPath, color: 'red', spec: 'OUOUOUOU', start: 1 },
    { id: 'white', path: whitePath, color: 'white', spec: 'OUOUOUOU', start: 0.12, working: true },
  ],
  parts: [
    part('other', 'Red loop', 'Laid flat first as a simple underhand loop on the left.', [0, 0, 1]),
    part('standing', 'White standing end', 'Enters from the bottom right, diagonally opposite red.', [1, 0, 0.24]),
    part('loop', 'Lower weave', 'Passes under red, then over red across the bottom.', [1, 0.24, 0.50]),
    part('riding', 'Upper weave', 'Weaves alternating under, over, under across the top of the red loop.', [1, 0.50, 0.80]),
    part('working', 'White short end', 'Exits diagonally opposite the red short end.', [1, 0.80, 1]),
  ],
  intro: 'Lay the red rope down in a single open loop. The white end weaves through it alternating over and under.',
  steps: [
    { to: 0.34, text: 'Bring the white end in from the bottom right, crossing over red then under red.' },
    { to: 0.56, text: 'Curve up around the left side of the red loop, weaving over then under.' },
    { to: 0.78, text: 'Cross back across the top of the mat, alternating over and under red.' },
    { to: 1, text: 'Finish by crossing over your own standing leg so the ends exit diagonally opposite.' },
    { to: 1.12, snug: true, text: 'Pull both diagonal standing ends gently so the flat weave draws up symmetrically.' },
  ],
  check: 'A symmetric basket-weave mat where every single crossing alternates over and under, with standing ends leaving diagonally opposite.',
};
