import { part } from './parts.mjs';

// Alpine butterfly loop (true 2-twist mid-line bight construction).
// Tied completely in the middle of a rope without touching either end — topologically the unknot
// when the standing ends are joined, yet locks solidly under 3-way load (left, right, or loop).

const arc = (cx, cy, r, a0, a1, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

// Exact flattened 2-twist Alpine Butterfly with crisp X-angles at both twists so every crossing clears cleanly:
// Left standing end -> Twist 1 (OVER) -> right eye rim -> Twist 2 (UNDER) -> left wing (OVER left end)
// -> bottom -> UP behind lower eye, IN FRONT of upper eye -> main top loop -> exact mirror to right end.
const path = [
  [-4.2, -0.82], [-2.8, -0.82], [-1.85, -0.82], [-0.90, -0.80], [0.0, -0.38],
  [0.92, 0.08], [1.26, 0.34], [0.88, 0.56], [0.0, 0.84],
  [-0.95, 1.22], [-1.85, 0.74], [-2.02, -0.26], [-1.52, -1.30], [-0.80, -1.40],
  [-0.56, -0.82], [-0.54, 0.16], [-0.56, 1.16], [-0.76, 1.70],
  ...arc(0, 2.32, 0.98, Math.PI * 0.85, Math.PI * 0.15, 12),
  [0.76, 1.70], [0.56, 1.16], [0.54, 0.16], [0.56, -0.82],
  [0.80, -1.40], [1.52, -1.30], [2.02, -0.26], [1.85, 0.74], [0.95, 1.22],
  [0.0, 0.84], [-0.88, 0.56], [-1.26, 0.34], [-0.92, 0.08],
  [0.0, -0.38], [0.90, -0.80], [1.85, -0.82], [2.8, -0.82], [4.2, -0.82],
];

export const butterfly = {
  id: 'butterfly',
  name: 'Alpine butterfly loop',
  aka: 'Lineman’s loop / butterfly knot',
  family: 'Loops',
  set: 'climbing',
  use: 'The strongest mid-line loop for glacier travel, highlines, isolating a damaged section of rope, or rigging an attachment point in the middle of a line. Takes load in any direction without slipping or jamming.',
  radius: 0.066,
  lift: { h: 0.118, w0: 0.085, w1: 0.28, step: 0.015 },
  camera: { position: [0, 0.4, 8.6], target: [0, 0.65, 0] },
  view: { clipX: [-3.3, 3.3], clipY: [-1.6, 4.1] },
  tier: { pitch: -0.65, note: 'Holding the two twists upright in front of you, tucking the bight through the central eye.' },
  snug: {
    center: [0, 0.2], scale: [0.85, 0.82], aspect: [1.4, 1.35], r: [2.4, 4.2], lift: { h: 0.145, w0: 0.09, w1: 0.27 },
    pulls: [
      { at: 0.04, dir: [-1, 0], text: 'Pull' },
      { at: 0.50, dir: [0, 1], text: 'Loop' },
      { at: 0.96, dir: [1, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.17, word: 'form', what: 'central eye' },
    { at: 0.31, word: 'over', what: 'left standing end' },
    { at: 0.40, word: 'up through', what: 'central eye' },
    { at: 0.50, word: 'open', what: 'butterfly loop' },
    { at: 0.62, word: 'down through', what: 'central eye' },
    { at: 0.88, word: 'mirror', what: 'double twist' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec: 'UOOOUUUOUUOOOOUUOUOUOUOU', start: 0.09, working: true }],
  parts: [
    part('standing', 'Left standing end', 'Enters from the left; takes straight-line load.', [0, 0, 0.10]),
    part('loop', 'Double twist (left)', 'First side of the two-twist eye.', [0, 0.10, 0.27]),
    part('riding', 'Tucked loop', 'Folded down over the standing ends and tucked up through the central eye.', [0, 0.27, 0.73]),
    part('loop2', 'Double twist (right)', 'Symmetric second side of the two-twist eye.', [0, 0.73, 0.90]),
    part('working', 'Right standing end', 'Exits to the right, directly opposite the left end.', [0, 0.90, 1]),
  ],
  intro: 'Make a bight in the middle of the line and twist it twice to form a central eye.',
  steps: [
    { to: 0.26, text: 'Lay the left side of the rope through the two twists of the central eye.' },
    { to: 0.42, text: 'Fold the left wing down over the standing line, behind the lower twist and up through the eye.' },
    { to: 0.58, text: 'Form the fixed butterfly loop cleanly above the eye.' },
    { to: 0.75, text: 'Mirror the right side back through the eye and down over the right standing line.' },
    { to: 1, text: 'Complete the matching double twist and lead out to the right standing end.' },
    { to: 1.12, snug: true, text: 'Pull both standing ends apart while drawing the loop up to set the symmetric collar.' },
  ],
  check: 'Symmetric wings on each side, standing ends exiting straight out in opposite directions, and a clean loop locked through the central eye.',
};
