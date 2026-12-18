import { coil, join, line, ring, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Uni knot (Duncan loop): pass through hook eye, run parallel alongside the standing line,
// double back to form a long loop, wrap 4 turns inside the loop around both parallel lines, and slide snug.

const r = 0.056;
const major = 0.34;
const tube = 0.072;
const ringC = [-0.46, 0, 0];
const Rw = tube + r + 0.014;
const a1 = 22;
const sy = major * Math.sin((a1 * Math.PI) / 180); // ≈ +0.127 (standing line y)
const py = sy - (2 * r + 0.09);                    // ≈ -0.075 (parallel return leg y, wide clear gap)
const sz = Rw;
const cy = (sy + py) / 2;                          // centre of the doubled bundle
const Rb = (sy - py) / 2 + 2 * r + 0.032;          // wrap radius around BOTH parallel lines
const bundle = { origin: [0, cy, sz], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function torusWrap(keys, step = 5) {
  const pts = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const a = keys[k], b = keys[k + 1];
    const n = Math.max(1, Math.round(Math.abs(b.beta - a.beta) / step));
    for (let i = k === 0 ? 0 : 1; i <= n; i++) {
      const s = smoothstep(0, 1, i / n);
      const alpha = ((a.alpha + (b.alpha - a.alpha) * s) * Math.PI) / 180;
      const beta = ((a.beta + ((b.beta - a.beta) * i) / n) * Math.PI) / 180;
      const rho = Rw + (a.lift || 0) + ((b.lift || 0) - (a.lift || 0)) * s;
      const R = major + rho * Math.cos(beta);
      pts.push([ringC[0] + R * Math.cos(alpha), ringC[1] + R * Math.sin(alpha), ringC[2] + rho * Math.sin(beta)]);
    }
  }
  return pts;
}

function build() {
  const eye = torusWrap([
    { alpha: a1, beta: 90 },
    { alpha: a1, beta: 180 },
    { alpha: -14, beta: 270 },
  ]);
  const w0 = eye[0];
  const wEnd = eye.at(-1);

  // 4 wraps around the doubled bundle from x = 0.72 to x = 1.92 (pitch 0.30 >> 2*r = 0.112).
  const xStart = 0.72;
  const pitch = 0.30;
  const turns = 4;
  const xEnd = xStart + turns * pitch;
  const coilKeys = [];
  for (let t = 0; t <= turns * 2; t++) {
    coilKeys.push({ phi: t * 180, t: xStart + (t / 2) * pitch });
  }

  return join(
    // Standing line from the right into the hook eye.
    line([[4.3, sy, sz], [1.6, sy, sz], w0]),
    eye,
    // Parallel leg running right beside the standing line out to x = 2.24.
    line([
      wEnd,
      [0.14, py - 0.06, -Rw * 0.5],
      [0.44, py, sz],
      [1.30, py, sz],
      [2.16, py, sz],
      // Double back below to form the long Duncan loop (lower arm at y = -0.68, well below coil bottom).
      [2.46, -0.36, sz],
      [2.20, -0.68, sz],
      [0.82, -0.68, sz],
      [0.56, -0.38, sz + Rb * 0.8],
      [xStart, cy, sz + Rb],
    ], 0.035),
    // Four full turns inside the loop around BOTH the standing line and the parallel leg.
    coil(bundle, coilKeys, { R: Rb, step: 6 }),
    // Tag end exits smoothly out to the right from the last turn.
    line([
      [xEnd, cy, sz + Rb],
      [xEnd + 0.18, cy + 0.24, sz + Rb * 0.8],
      [xEnd + 0.56, cy + 0.36, sz + 0.08],
      [xEnd + 1.05, cy + 0.40, sz + 0.04],
    ], 0.035),
  );
}

export const uni = {
  id: 'uni',
  name: 'Uni knot',
  aka: 'Duncan loop / Grinner knot',
  family: 'Fishing',
  set: 'fishing',
  use: 'A dependable all-purpose fishing knot for hooks, lures and swivels in mono or braided line. Tied loose, it acts as a sliding loop; slid down, it seats tight against the eye.',
  radius: r,
  objects: [ring({ name: 'hook eye', center: ringC, major, tube, axis: 'z', color: '#767b80', shank: { x0: -0.82, len: 1.0 } })],
  camera: { position: [0.9, 0.7, 6.0], target: [0.75, 0, 0] },
  view: { clipX: [-1.5, 3.2], clipY: [-1.0, 1.0] },
  tier: { yaw: -0.16, pitch: 0.22, note: 'Holding the hook on your left, laying the loop alongside the standing line to your right.' },
  // Snugging slides the whole four-turn collar left along the standing line toward the hook eye.
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const slide = 0.34 * smoothstep(0.32, 0.44, u);
        return [x - slide, y, z];
      })];
    },
    pulls: [{ at: 0.12, dir: [1, 0, 0], text: 'Pull' }, { at: 0.96, dir: [1, 0.15, 0], text: 'Snug' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.23, word: 'through', what: 'hook eye' },
    { at: 0.44, word: 'loop back', what: 'along standing line' },
    { at: 0.62, word: 'wrap 1–2', what: 'inside loop' },
    { at: 0.84, word: 'wrap 3–4', what: 'inside loop' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.19, working: true }],
  parts: [
    part('standing', 'Standing line', 'Main fishing line from the rod.', [0, 0, 0.21]),
    part('loop', 'Parallel leg', 'Runs back alongside the standing line.', [0, 0.21, 0.36]),
    part('loop2', 'Duncan loop', 'Doubled back toward the hook eye; the wraps pass inside this loop.', [0, 0.36, 0.50]),
    part('riding', 'Four wraps', 'Wrapped inside the loop around both parallel lines.', [0, 0.50, 0.90]),
    part('working', 'Tag end', 'Pulled to cinch the wraps before sliding the knot to the eye.', [0, 0.90, 1]),
  ],
  intro: 'The main line comes in from the right to the eye of the hook.',
  steps: [
    { to: 0.36, text: 'Pass the tag end through the hook eye and lay it parallel along the standing line.' },
    { to: 0.50, text: 'Double the tag end back toward the hook eye to form a long loop alongside the line.' },
    { to: 0.72, text: 'Wrap the tag end twice inside the loop around both parallel lines.' },
    { to: 1, text: 'Make two more wraps inside the loop (four in all) and bring the tag end out.' },
    { to: 1.12, snug: true, text: 'Moisten the line, pull the tag end to snug the coils, then pull the standing line to slide the knot to the eye.' },
  ],
  check: 'Four tidy coils gripping both the standing line and the loop leg, sliding cleanly down to the hook eye.',
};
