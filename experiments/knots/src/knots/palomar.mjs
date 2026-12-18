import { join, line, ring, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Palomar knot: doubled line passed through the hook eye, tied in an overhand knot,
// with the bight loop passed completely over the hook so it collars the eye cleanly.
// Built as one continuous strand: standing line -> upper overhand leg -> through hook eye
// -> bight collar around the eye -> back through hook eye -> lower overhand leg -> tag end.

const r = 0.056;
const major = 0.36;
const tube = 0.072;
const ringC = [-0.62, 0, 0];
const Rw = tube + r + 0.016;

// Helper: sample a doubled-overhand centreline with a lateral offset `d` so the two parallel legs
// (standing leg and tag leg) stay cleanly separated through every overhand crossing!
// Overhand loop sits around x ∈ [0.35, 2.25], y ∈ [-0.65, +1.05].
function overhandLeg(d, reverse = false) {
  const h = 0.16;
  const core = [
    [3.6, 0.0, 0],
    [2.6, 0.0, 0],
    [1.82, 0.02, -h],          // crossing 1: entry UNDER loop descent
    [1.06, 0.24, -h],          // crossing 2: rise UNDER tuck
    [0.54, 0.78, h],           // crossing 3: left loop arc OVER exit
    [0.98, 1.28, h],
    [1.72, 1.36, 0],
    [2.26, 0.92, 0],
    [2.20, 0.36, 0],
    [1.82, 0.02, h],           // crossing 1: loop descent OVER entry
    [1.48, -0.52, 0],
    [0.98, -0.60, 0],
    [0.86, -0.10, h],
    [1.02, 0.32, h],           // crossing 2: tuck OVER rise
    [1.14, 0.96, -h],          // crossing 3: exit UNDER left loop arc
    [0.54, 0.76, -h],
    [0.24, 0.42, -h * 0.6],
  ];
  const pts = core.map((p, i) => {
    const a = core[Math.max(0, i - 1)], b = core[Math.min(core.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len, ny = tx / len;
    return [p[0] + nx * d, p[1] + ny * d, p[2]];
  });
  return reverse ? pts.reverse() : pts;
}

function build() {
  const d = r * 1.55; // twin spacing = 2*d = 3.1*r > 2*r
  const legIn = overhandLeg(+d, false);
  const legOut = overhandLeg(-d, true);

  // Hook eye entry & Palomar collar loop around the hook eye/shank:
  // Ring centre is [-0.62, 0, 0], major = 0.36, tube = 0.072 -> right rim at x = -0.26, hole around x = -0.52.
  const eIn = legIn.at(-1);
  const eOut = legOut[0];
  const collar = [
    eIn,
    [-0.02, 0.36, Rw + 0.08],
    [-0.30, 0.22, Rw + 0.08],
    // Through hook eye hole (x = -0.56, y = +0.16, front -> back).
    [-0.56, 0.16, Rw + 0.04],
    [-0.58, 0.16, -Rw - 0.06],
    // Bight passed over the hook: curves around the bottom outside of the hook eye (radius > major + Rw).
    [-0.66, -0.28, -Rw - 0.24],
    [-0.62, -0.60, -Rw - 0.04],
    [-0.62, -0.62, Rw + 0.08],
    [-0.24, -0.54, Rw + 0.10],
    // Back through hook eye hole on the lower side (x = -0.54, y = -0.15, front -> back -> out right).
    [-0.48, -0.18, Rw + 0.06],
    [-0.54, -0.15, -Rw - 0.04],
    [-0.22, -0.14, -Rw - 0.06],
    [0.04, 0.08, -Rw * 0.6],
    eOut,
  ];

  return join(
    line(legIn, 0.035),
    line(collar, 0.035),
    line(legOut, 0.035),
  );
}

export const palomar = {
  id: 'palomar',
  name: 'Palomar knot',
  aka: 'Doubled overhand hook knot',
  family: 'Fishing',
  set: 'fishing',
  use: 'One of the strongest fishing knots for braided and monofilament line alike. Because the line passes through the eye doubled and locks with an overhand, it resists slipping under heavy strikes.',
  radius: r,
  objects: [ring({ name: 'hook eye', center: ringC, major, tube, axis: 'z', color: '#767b80', shank: { x0: -0.98, len: 1.0 } })],
  camera: { position: [0.7, 0.6, 6.2], target: [0.6, 0.35, 0] },
  view: { clipX: [-1.7, 3.0], clipY: [-0.9, 1.7] },
  tier: { yaw: -0.14, pitch: 0.20, note: 'Holding the hook on the left while tying the doubled overhand to the right.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => {
      // Gently draw the overhand loop down toward the hook eye.
      const w = smoothstep(0.05, 0.85, x);
      return [x - w * Math.max(0, x - 0.35) * 0.14, y - w * Math.max(0, y - 0.15) * 0.14, z];
    })],
    pulls: [{ at: 0.10, dir: [1, 0, 0], text: 'Pull both' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'over', what: 'standing line' },
    { at: 0.46, word: 'through', what: 'hook eye' },
    { at: 0.53, word: 'collar over', what: 'hook eye' },
    { at: 0.78, word: 'parallel through', what: 'overhand loop' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.14, working: true }],
  parts: [
    part('standing', 'Standing line', 'Main line entering the doubled overhand.', [0, 0, 0.16]),
    part('loop', 'Overhand (first leg)', 'First half of the doubled overhand knot.', [0, 0.16, 0.42]),
    part('riding', 'Bight over hook', 'Passes through the eye and loops cleanly over the hook to lock.', [0, 0.42, 0.58]),
    part('loop2', 'Overhand (second leg)', 'Runs parallel beside the first leg through the overhand.', [0, 0.58, 0.86]),
    part('working', 'Tag end', 'Pulled together with the standing line to seat the knot.', [0, 0.86, 1]),
  ],
  intro: 'Double the line into a long bight; the animation traces the doubled path from standing line to tag end.',
  steps: [
    { to: 0.42, text: 'Form a doubled overhand loop on the right of the hook.' },
    { to: 0.50, text: 'Pass the doubled bight through the eye of the hook.' },
    { to: 0.58, text: 'Open the bight and pass it completely over the hook so it collars the eye.' },
    { to: 1, text: 'Keep both legs parallel through the overhand knot out to the tag end.' },
    { to: 1.12, snug: true, text: 'Moisten the line and pull both standing line and tag end to seat the collar snug on the eye.' },
  ],
  check: 'Two parallel strands through the hook eye, a clean loop collared around the eye, and a compact doubled overhand seated against it.',
};
