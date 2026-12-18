import { arc, offset2D } from './shapes.mjs';
import { part } from './parts.mjs';

// Surgeon's loop: a fast, strong fixed loop made by doubling the line into a bight
// and tying a double-overhand (two tucks through the loop) with the doubled bight.

const core = [
  [-3.6, 0], [-1.9, 0], [-0.75, 0.02], [0.65, 0.16], [1.48, 0.86], [0.96, 1.76], [-0.16, 1.92], [-1.02, 1.48],
  [-1.12, 0.70], [-0.74, -0.04], [-0.46, -0.84], [0.10, -0.94],
  [0.26, -0.26], [0.16, 0.56], [0.12, 1.20], [-0.26, 1.40], [-0.54, 1.04], [-0.48, 0.42],
  [-0.14, -0.24], [0.48, -0.70], [0.96, -0.46], [0.96, 0.28], [0.92, 1.02], [1.56, 1.22], [2.25, 1.24],
].map(([x, y]) => [x * 1.45, y * 1.45]);

const d = 0.19;
const legA = offset2D(core, +d);
const legB = offset2D(core, -d).reverse();
const aEnd = legA.at(-1), bStart = legB[0];
const loopCx = (aEnd[0] + bStart[0]) / 2 + 0.75;
const loopCy = (aEnd[1] + bStart[1]) / 2;
const bightLoop = [
  [aEnd[0] + 0.42, aEnd[1] + 0.40],
  ...arc(loopCx, loopCy, 0.72, Math.PI * 0.62, -Math.PI * 0.62, 12),
  [bStart[0] + 0.42, bStart[1] - 0.40],
];

const path = [...legA, ...bightLoop, ...legB];
const dbl = (s) => [...s].map((c) => c + c).join('');
const rev = (s) => [...s].reverse().join('');
const spec = dbl('OUOUOUOUOUOU') + rev(dbl('OUOUOUOUOUOU'));

export const surgeonsloop = {
  id: 'surgeonsloop',
  name: 'Surgeon’s loop',
  aka: 'Double overhand loop',
  family: 'Fishing',
  set: 'fishing',
  use: 'Tying a fast, dependable loop at the end of a fishing leader or utility cord in low light or cold weather. Stronger than a single overhand loop.',
  radius: 0.056,
  lift: { h: 0.125, w0: 0.06, w1: 0.22, step: 0.02 },
  camera: { position: [0.4, 0.5, 9.8], target: [0.4, 0.5, 0] },
  view: { clipX: [-3.4, 5.2], clipY: [-2.0, 3.4] },
  tier: { pitch: -0.68, note: 'Holding the doubled line in front of you, tucking the bight through the loop twice.' },
  snug: {
    center: [0.35, 0.65], scale: [0.87, 0.84], aspect: [1.5, 1.3], r: [3.4, 5.6], lift: { h: 0.168, w0: 0.07, w1: 0.24 },
    pulls: [{ at: 0.05, dir: [-1, 0], text: 'Pull' }, { at: 0.50, dir: [1, 0], text: 'Loop' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.22, word: 'form', what: 'doubled overhand loop' },
    { at: 0.38, word: 'tuck bight twice', what: 'through loop' },
    { at: 0.50, word: 'open', what: 'fixed end loop' },
    { at: 0.78, word: 'dress', what: 'both legs parallel' },
  ],
  strands: [{ id: 'line', path, color: 'white', spec, start: 0.10, working: true }],
  parts: [
    part('standing', 'Standing line', 'Main line entering the doubled loop.', [0, 0, 0.11]),
    part('loop', 'Double overhand (first leg)', 'First parallel strand tucked twice through the loop.', [0, 0.11, 0.45]),
    part('riding', 'End loop', 'The fixed loop at the end of the leader.', [0, 0.45, 0.55]),
    part('loop2', 'Double overhand (second leg)', 'Parallel return strand following every turn.', [0, 0.55, 0.89]),
    part('working', 'Tag end', 'Exits neatly beside the standing line.', [0, 0.89, 1]),
  ],
  intro: 'Double the end of the line into a bight and tie a double overhand knot, passing the bight through twice.',
  steps: [
    { to: 0.28, text: 'Form a loose overhand loop in the doubled line.' },
    { to: 0.45, text: 'Pass the bight up through the loop once, then tuck it through a second time.' },
    { to: 0.55, text: 'Shape the open end loop cleanly on the right.' },
    { to: 1, text: 'Keep both strands parallel back through both turns to the tag end.' },
    { to: 1.12, snug: true, text: 'Moisten and pull the standing line and loop together to seat the knot.' },
  ],
  check: 'A tidy doubled barrel knot with two tucks and a clean fixed loop protruding at the end.',
};
