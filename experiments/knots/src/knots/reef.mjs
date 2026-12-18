import { part } from './parts.mjs';
// Reef (square) knot and its look-alike, the granny, tied by the bight method.
// Red is laid out first as a U-shaped bight; the white working end is threaded through it.
// Same 2D layout for both knots: only the over/under order of the white end differs.

const arc = (cx, cy, r, a0, a1, n = 6) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const W = 0.72; // bight half-height
const N = 0.26; // leg half-spacing where legs pass through the other bight

// Red bight: ends at the left, the U at the right.
const red = [
  [-3.4, N], [-2.4, N], [-1.6, N], [-0.5, N + 0.1], [0, (N + W) / 2], [0.5, W - 0.1], [1.0, W],
  ...arc(1.0, 0, W, Math.PI / 2, -Math.PI / 2, 8).slice(1, -1),
  [1.0, -W], [0.5, -W + 0.1], [0, -(N + W) / 2], [-0.5, -N - 0.1], [-1.6, -N], [-2.4, -N], [-3.4, -N],
];

// White working end: starts at the top right, U at the left, finishes at the bottom right.
const white = red.map(([x, y]) => [-x, y]);

export const layout = { red, white };

const base = {
  family: 'Bends',
  set: 'scouting',
  radius: 0.095,
  lift: { h: 0.105, w0: 0.12, w1: 0.5, step: 0.02 },
  camera: { position: [0, 0.4, 6.4], target: [0, 0, 0] },
  view: { clipX: [-3, 3] },
  tier: { pitch: -0.72, note: 'As you hold it: looking down at both ropes meeting in front of you.' },
  snug: {
    center: [0, 0], scale: [0.8, 0.82], aspect: [2.0, 1], r: [0.95, 2.2], lift: { h: 0.13, w0: 0.12, w1: 0.5 },
    pulls: [{ strand: 0, at: 0.1, dir: [-1, 0], text: 'Pull' }, { strand: 1, at: 0.9, dir: [1, 0], text: 'Pull' }],
  },
  // The quiz tell: each rope's U (bight) and how it passes the other rope's two legs.
  // A reef's U passes both legs the same way (both over or both under); a granny's goes over one and under the other.
  tell: {
    bights: [[0, 0.4, 0.6], [1, 0.4, 0.6]],
    hint: { u: [1, 0.4, 0.6], legs: [[0, 0, 0.4], [0, 0.6, 1]] },
  },
};

export const reef = {
  ...base,
  id: 'reef',
  name: 'Reef knot',
  aka: 'Square knot',
  use: 'Binding a bundle, tying off a bandage, reefing a sail. Not a bend for joining two ropes under load: it can capsize and slip.',
  strands: [
    { id: 'red', path: red, color: 'red', spec: 'OUOOUO', start: 1 },
    { id: 'white', path: white, color: 'white', spec: 'UOUUOU', start: 0, working: true },
  ],
  parts: [
    part('other', 'Red legs', 'The two ends of the red rope. They lie together and leave to the left.', [0, 0, 0.4], [0, 0.6, 1]),
    part('riding', 'Red U', 'The red bight. It wraps both white legs.', [0, 0.4, 0.6]),
    part('standing', 'White standing part', 'The white rope where it takes the load.', [1, 0, 0.4]),
    part('loop', 'White U', 'The white bight. In a reef it wraps both red legs.', [1, 0.4, 0.6]),
    part('working', 'White working end', 'The end that moves while you tie.', [1, 0.6, 1]),
  ],
  intro: 'The red rope is laid down as a U, opening to the left. The white end does the work.',
  steps: [
    { to: 0.22, text: 'Bring the white end in from the right, under the red U.' },
    { to: 0.38, text: 'Cross over the red top leg.' },
    { to: 0.6, text: 'Turn the white end round behind both red legs.' },
    { to: 0.76, text: 'Cross back over the red bottom leg.' },
    { to: 1, text: 'Finish under the red U, beside the white standing part. Each U now wraps both legs of the other rope.' },
    { to: 1.12, snug: true, text: 'Dress and set: pull both ends on each side together so the two Us lock flat.' },
  ],
  check: 'Each rope’s U wraps around both legs of the other. The two parts of each rope lie together and leave on the same side.',
};

// The granny: the first half is the same; the second half goes the other way round.
export const granny = {
  ...reef,
  id: 'granny',
  name: 'Granny knot',
  aka: 'The common mistake',
  use: 'Not a knot to use. It forms when the second half is tied the same way as the first. It jams or slips.',
  strands: [
    { ...reef.strands[0], spec: 'OUOUOU' },
    { ...reef.strands[1], spec: 'UOUOUO' },
  ],
  steps: reef.steps.slice(0, 2).concat([
    { to: 0.6, text: 'The mistake starts here: the white U goes under the red top leg but over the bottom one.' },
    { to: 0.76, text: 'It crosses under the red bottom leg…' },
    { to: 1, text: '…and finishes over the red U. Each U catches one leg over and one under, so the knot twists.' },
    { to: 1.12, snug: true, text: 'Pull both sides: instead of lying flat, the granny sits crooked and twists, then jams or slips.' },
  ]),
  check: 'Each U goes over one leg of the other rope and under the other. The knot sits crooked and twists when pulled.',
};
