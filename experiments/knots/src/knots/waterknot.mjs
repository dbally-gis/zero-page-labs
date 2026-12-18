import { offset2D } from './shapes.mjs';
import { part } from './parts.mjs';

// Water knot (tape knot / ring bend): an overhand knot tied in one end (red),
// then retraced strictly antiparallel from the opposite side by the second rope (white).
// Standard bend for joining flat climbing webbing and tubular slings.

const core = [
  [-3.8, 0], [-1.9, 0], [-0.5, 0.05], [0.75, 0.28], [1.35, 0.96], [0.88, 1.72], [0, 1.94], [-0.78, 1.56],
  [-0.92, 0.75], [-0.52, -0.02], [-0.14, -0.68], [0.52, -0.84], [0.80, -0.30], [0.58, 0.40], [0.50, 1.00],
  [1.25, 1.16], [2.4, 1.20], [3.8, 1.20],
].map(([x, y]) => [x * 1.35, y * 1.35]);

const d = 0.21;
const red = offset2D(core, +d);
const white = offset2D(core, -d).reverse(); // enters from the right, retraces red antiparallel to the left!

export const waterknot = {
  id: 'waterknot',
  name: 'Water knot',
  aka: 'Tape knot / ring bend',
  family: 'Bends',
  set: 'climbing',
  use: 'Joining flat climbing webbing or slings into a runner, and tying two cords together cleanly. One end ties a loose overhand; the other follows it backwards through every bend.',
  radius: 0.072,
  lift: { h: 0.125, w0: 0.065, w1: 0.28, step: 0.015 },
  camera: { position: [0.2, 0.4, 8.2], target: [0.2, 0.5, 0] },
  view: { clipX: [-3.4, 3.6], clipY: [-1.8, 3.2] },
  tier: { pitch: -0.68, note: 'Holding the loose red overhand open while threading the white end backwards through it.' },
  snug: {
    center: [0.35, 0.65], scale: [0.80, 0.78], aspect: [1.4, 1.2], r: [2.2, 4.0], lift: { h: 0.145, w0: 0.07, w1: 0.26 },
    pulls: [
      { strand: 0, at: 0.10, dir: [-1, 0], text: 'Pull' },
      { strand: 1, at: 0.10, dir: [1, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'enter beside', what: 'red tail' },
    { at: 0.52, word: 'follow', what: 'red loop' },
    { at: 0.72, word: 'exit beside', what: 'red standing part' },
  ],
  // Every single overhand crossing (OUOUOU) becomes a 2x2 parallel crossing (OOUUOOUUOOUU / UUOOUUOOUUOO).
  strands: [
    { id: 'red', path: red, color: 'red', spec: 'OOUUOOUUOOUU', start: 1 },
    { id: 'white', path: white, color: 'white', spec: 'UUOOUUOOUUOO', start: 0.14, working: true },
  ],
  parts: [
    part('other', 'Red overhand', 'Tied loosely first as the template for the white end to follow.', [0, 0, 1]),
    part('standing', 'White standing part', 'Enters from the right, opposite the red standing part.', [1, 0, 0.24]),
    part('loop', 'Follow-through', 'Traces the red overhand backwards without crossing over it.', [1, 0.24, 0.78]),
    part('working', 'White tail', 'Exits neatly parallel alongside the red standing part.', [1, 0.78, 1]),
  ],
  intro: 'Tie a loose overhand knot in the red end first. The white end enters from the right and follows it backwards.',
  steps: [
    { to: 0.38, text: 'Feed the white end into the loose red overhand right beside the red tail.' },
    { to: 0.64, text: 'Follow the red path all the way round the loop, keeping both strands flat and parallel.' },
    { to: 1, text: 'Finish back out alongside the red standing part with generous tails on both sides.' },
    { to: 1.12, snug: true, text: 'Dress both strands flat against each other and pull both standing parts hard to set.' },
  ],
  check: 'Both strands lie flat side by side through every bend of the overhand, with the standing ends exiting opposite ways.',
};
