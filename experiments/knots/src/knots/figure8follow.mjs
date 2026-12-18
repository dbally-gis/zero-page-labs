import { join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { offset2D } from './shapes.mjs';
import { liftZ } from '../geometry.mjs';
import { part } from './parts.mjs';

// Figure-eight follow-through (rethreaded figure-eight): the standard climbing harness tie-in knot.
// Ties a loose single figure-eight, passes the working end through the harness tie-in ring,
// then retraces strictly parallel back through every crossing of the figure-eight.

const r = 0.062;
const major = 0.42;
const tube = 0.075;
const ringC = [4.95, 1.85, 0];
const Rw = tube + r + 0.016;

const raw = [
  [-3.4, 0], [-1.9, 0], [-1.15, 0.02], [0, 0.08], [0.72, 0.44], [0.96, 1.08], [0.34, 1.56], [-0.42, 1.38],
  [-0.64, 0.72], [-0.32, 0.02], [0.06, -0.58], [0.60, -1.04], [0.24, -1.62], [-0.56, -1.44], [-1.14, -0.72],
  [-1.12, -0.02], [-0.52, 0.54], [0.24, 0.84], [0.98, 0.92], [1.70, 0.92],
].map(([x, y]) => [x * 2.1, y * 2.1]);

const d = 0.205;
const legA2 = offset2D(raw, +d);
const legB2 = offset2D(raw, -d).reverse();

// Use liftZ on the two parallel strands so every 2x2 figure-eight crossing has exact 3D height!
const [legA3, legB3] = liftZ(
  [legA2, legB2],
  ['OOUUOOUUOOUUOOUU', 'UUOOUUOOUUOOUUOO'],
  { h: 0.132, w0: 0.075, w1: 0.24, step: 0.03 },
);

function build() {
  const aEnd = legA3.at(-1);
  const bStart = legB3[0];
  // Wrap cleanly around the left rim of the harness tie-in ring (alpha = 180° is left rim facing the knot!).
  const wrap = torusWrap(ringC, major, Rw, [
    { alpha: 158, beta: 90 },
    { alpha: 168, beta: 180 },
    { alpha: 196, beta: 270 },
  ], 5);
  return join(
    legA3,
    line([aEnd, [4.05, aEnd[1] + 0.18, Rw * 0.7], wrap[0]], 0.035),
    wrap,
    line([wrap.at(-1), [4.05, bStart[1] - 0.18, -Rw * 0.6], bStart], 0.035),
    legB3,
  );
}

export const figure8follow = {
  id: 'figure8follow',
  name: 'Figure-eight follow-through',
  aka: 'Rethreaded figure-eight / tie-in knot',
  family: 'Loops',
  set: 'climbing',
  use: 'Tying a climbing rope directly into a harness tie-in point or around an anchor ring. Strong, easy to visually verify, and unties after a fall.',
  radius: r,
  objects: [ring({ name: 'tie-in ring', center: ringC, major, tube, axis: 'z', color: '#767b80' })],
  camera: { position: [0.7, 0.4, 12.0], target: [0.7, 0.35, 0] },
  view: { clipX: [-4.0, 5.8], clipY: [-3.6, 3.8] },
  tier: { pitch: -0.62, note: 'Holding the single figure-eight in front of your harness while retracing back from the tie-in ring.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => {
      const w = 1 - smoothstep(3.4, 4.4, x);
      const sx = x < 3.6 ? 0.05 + (x - 0.05) * (1 - 0.08 * w) : x;
      const sy = y < 3.5 ? 0.12 + (y - 0.12) * (1 - 0.10 * w) : y;
      return [sx, sy, z];
    })],
    pulls: [{ at: 0.05, dir: [-1, 0, 0], text: 'Pull' }, { at: 0.95, dir: [-1, 0, 0], text: 'Tail' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.22, word: 'tie', what: 'single figure-8' },
    { at: 0.49, word: 'through', what: 'tie-in ring' },
    { at: 0.66, word: 'retrace', what: 'parallel back' },
    { at: 0.88, word: 'exit beside', what: 'standing part' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.12, working: true }],
  parts: [
    part('standing', 'Standing part', 'Main climbing rope heading up to the belay/anchor.', [0, 0, 0.13]),
    part('loop', 'First figure-eight', 'Tied loose first, leaving a long tail to thread the harness.', [0, 0.13, 0.44]),
    part('riding', 'Tie-in loop', 'Passes through the harness tie-in ring or anchor.', [0, 0.44, 0.56]),
    part('loop2', 'Follow-through', 'Traces right beside the first strand back through every crossing.', [0, 0.56, 0.88]),
    part('working', 'Tail', 'Exits parallel alongside the standing part with at least a hand-width of tail.', [0, 0.88, 1]),
  ],
  intro: 'Tie a loose single figure-eight first, pass the end through the tie-in ring, then trace it backwards.',
  steps: [
    { to: 0.44, text: 'Tie a loose single figure-eight knot about an arm’s length from the end.' },
    { to: 0.56, text: 'Pass the working end through the harness tie-in ring.' },
    { to: 0.78, text: 'Follow the original figure-eight backwards, keeping the second strand neatly parallel.' },
    { to: 1, text: 'Finish back out beside the standing part with zero twists.' },
    { to: 1.12, snug: true, text: 'Dress all ten parallel tracks flat and pull all four legs firmly to set.' },
  ],
  check: 'Ten clean parallel tracks in a figure-eight with no crossed strands, looped snugly through the tie-in ring.',
};
