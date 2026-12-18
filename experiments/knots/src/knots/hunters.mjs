import { part } from './parts.mjs';

// Hunter's bend (rigger's bend): two interlocking overhand loops laid together cleanly.
// Strong, compact, symmetrical, and resists jamming under heavy steady loads.

// Red enters from left-bottom -> forms an overhand loop around the upper-right -> exits top-left.
// White is the 180°-rotated twin: enters from right-top -> interlocks symmetrically -> exits bottom-right!
const redPath = [
  [-4.2, -0.32], [-2.6, -0.32], [-1.50, -0.32], [-0.35, -0.32],
  [0.98, -0.30], [1.74, 0.68], [1.88, -0.04], [1.30, -0.98],
  [0.24, -1.42], [-0.74, -1.20], [-0.88, -0.42], [-0.62, 0.56],
  [-0.22, 1.18], [0.06, 1.80], [0.16, 2.35],
];
const whitePath = redPath.map(([x, y]) => [-x, -y]);

export const hunters = {
  id: 'hunters',
  name: 'Hunter’s bend',
  aka: 'Rigger’s bend',
  family: 'Bends',
  set: 'naval',
  use: 'Joining two lines of similar thickness for general rigging, mooring or camp utility. Formed from two interlocking overhand loops—strong, smooth and easier to break open than a fisherman’s bend.',
  radius: 0.072,
  lift: { h: 0.14, w0: 0.06, w1: 0.28, step: 0.015 },
  camera: { position: [0, 0.2, 7.6], target: [0, 0, 0] },
  view: { clipX: [-3.2, 3.2], clipY: [-2.1, 2.1] },
  tier: { pitch: -0.72, note: 'Holding both interlocking overhand loops flat so the two standing ends leave horizontally.' },
  snug: {
    center: [0, 0], scale: [0.82, 0.82], aspect: [1.3, 1.1], r: [2.4, 4.0], lift: { h: 0.16, w0: 0.06, w1: 0.26 },
    pulls: [
      { strand: 0, at: 0.10, dir: [-1, 0], text: 'Pull' },
      { strand: 1, at: 0.10, dir: [1, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.28, word: 'enter', what: 'red overhand loop' },
    { at: 0.56, word: 'interlock', what: 'second overhand loop' },
    { at: 0.84, word: 'tuck tail', what: 'opposite red tail' },
  ],
  strands: [
    { id: 'red', path: redPath, color: 'red', spec: 'OUOUOUOUOU', start: 1 },
    { id: 'white', path: whitePath, color: 'white', spec: 'OUOUOUOUOU', start: 0.12, working: true },
  ],
  parts: [
    part('other', 'Red overhand loop', 'Laid first as the interlocking half on the left.', [0, 0, 1]),
    part('standing', 'White standing end', 'Enters from top-right, opposite red.', [1, 0, 0.24]),
    part('loop', 'White overhand loop', 'Interlocks cleanly through the red loop.', [1, 0.24, 0.72]),
    part('working', 'White tail', 'Exits opposite the red tail.', [1, 0.72, 1]),
  ],
  intro: 'Interlock two identical overhand loops so each rope wraps the neck of the other.',
  steps: [
    { to: 0.40, text: 'Bring the white line in from the right and thread it through the red loop.' },
    { to: 0.72, text: 'Curve the white end round to form the matching interlocking overhand loop.' },
    { to: 1, text: 'Tuck the white tail out the bottom opposite the red tail.' },
    { to: 1.12, snug: true, text: 'Pull both standing ends apart until the two collars seat symmetrically together.' },
  ],
  check: 'Two identical interlocking overhand collars with standing ends leaving opposite horizontally and tails opposite vertically.',
};
