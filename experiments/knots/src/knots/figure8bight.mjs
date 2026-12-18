import { part } from './parts.mjs';

// Figure-eight on a bight: the primary climbing and rescue fixed loop.
// Tied identically to the figure-eight stopper, but in a doubled rope (a bight),
// so every crossing is a clean parallel pair over a parallel pair.

// Base figure-eight centreline, scaled generously so the doubled strands never crowd each other.
const raw = [
  [-3.4, 0], [-1.9, 0], [-1.15, 0.02], [0, 0.08], [0.72, 0.44], [0.96, 1.08], [0.34, 1.56], [-0.42, 1.38],
  [-0.64, 0.72], [-0.32, 0.02], [0.06, -0.58], [0.60, -1.04], [0.24, -1.62], [-0.56, -1.44], [-1.14, -0.72],
  [-1.12, -0.02], [-0.52, 0.54], [0.24, 0.84], [0.98, 0.92], [1.75, 0.92],
].map(([x, y]) => [x * 2.15, y * 2.15]);

const d = 0.205; // half-spacing between the two parallel strands (2d = 0.41 >> 2r = 0.13)
function offset(pts, dist) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    return [p[0] + (-ty / len) * dist, p[1] + (tx / len) * dist];
  });
}

const arc = (cx, cy, r, a0, a1, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const legA = offset(raw, +d);
const legB = offset(raw, -d).reverse();
// Climbing bight loop on the right joining legA end to legB start.
const endA = legA.at(-1), startB = legB[0];
const loopCx = (endA[0] + startB[0]) / 2 + 0.78;
const loopCy = (endA[1] + startB[1]) / 2;
const bightLoop = [
  [endA[0] + 0.45, endA[1] + 0.42],
  ...arc(loopCx, loopCy, 0.72, Math.PI * 0.62, -Math.PI * 0.62, 12),
  [startB[0] + 0.45, startB[1] - 0.42],
];

const path = [...legA, ...bightLoop, ...legB];

export const figure8bight = {
  id: 'figure8bight',
  name: 'Figure-eight on a bight',
  aka: 'Figure-eight loop',
  family: 'Loops',
  set: 'climbing',
  use: 'Strong, non-jamming fixed loop for climbing anchors, rescue lines and rigging. Easy to inspect at a glance because the two strands run strictly parallel throughout.',
  radius: 0.065,
  lift: { h: 0.132, w0: 0.075, w1: 0.23, step: 0.015 },
  camera: { position: [0.4, 0.3, 10.4], target: [0.4, 0.15, 0] },
  view: { clipX: [-4.2, 5.9], clipY: [-3.6, 3.8] },
  tier: { pitch: -0.68, note: 'Holding the doubled rope in front of you, working the bight loop out to the right.' },
  snug: {
    center: [0.05, 0.12], scale: [0.85, 0.81], aspect: [1.6, 1.4], r: [3.6, 5.8], lift: { h: 0.165, w0: 0.08, w1: 0.27 },
    pulls: [{ at: 0.05, dir: [-1, 0], text: 'Pull' }, { at: 0.50, dir: [1, 0], text: 'Loop' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.22, word: 'over', what: 'standing part' },
    { at: 0.37, word: 'under', what: 'standing part' },
    { at: 0.43, word: 'up through', what: 'upper loop' },
    { at: 0.78, word: 'parallel through', what: 'figure-eight' },
  ],
  // Every single-strand crossing of figure-eight ('OUOUOUOU') becomes a 2x2 parallel pair ('OO'/'UU').
  strands: [{ id: 'rope', path, color: 'white', spec: 'OOUUOOUUOOUUOOUUUUOOUUOOUUOOUUOO', start: 0.12, working: true }],
  parts: [
    part('standing', 'Standing part', 'Main load-bearing leg entering the doubled figure-eight.', [0, 0, 0.13]),
    part('loop', 'First leg (figure-8)', 'Traces the classic figure-eight path into the loop.', [0, 0.13, 0.45]),
    part('riding', 'Bight loop', 'The fixed anchor loop at the end of the knot.', [0, 0.45, 0.55]),
    part('loop2', 'Parallel return leg', 'Follows right beside the first leg back through every crossing.', [0, 0.55, 0.88]),
    part('working', 'Tail', 'Exits cleanly beside the standing part.', [0, 0.88, 1]),
  ],
  intro: 'Double the rope into a bight, then tie a figure-eight with the doubled line.',
  steps: [
    { to: 0.27, text: 'Bring the doubled line up and back across the standing pair to start the upper loop.' },
    { to: 0.38, text: 'Continue round behind the standing pair to form the lower loop of the 8.' },
    { to: 0.55, text: 'Pass the bight up through the upper loop to form the anchor loop.' },
    { to: 1, text: 'Dress both strands strictly parallel through the figure-eight, with no twists.' },
    { to: 1.12, snug: true, text: 'Pull the anchor loop against both standing legs to dress and set the knot flat.' },
  ],
  check: 'Ten parallel tracks in a clean figure-eight with zero crossed-over strands, and a smooth fixed loop at the top.',
};
