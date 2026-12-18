import { coil, join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { helixKeys } from './shapes.mjs';
import { part } from './parts.mjs';

// Trilene knot: an improved clinch knot with a DOUBLE pass through the hook eye,
// cushioning monofilament against sharp hook-eye edges and boosting knot strength.

const r = 0.054;
const major = 0.36;
const tube = 0.072;
const ringC = [-0.48, 0, 0];
const Rw = tube + r + 0.015;
const Rh = 2 * r + 0.022;
const a1 = 24;
const sy = major * Math.sin((a1 * Math.PI) / 180);
const sz = Rw;
const sp = { origin: [0, sy, sz], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Double pass through the hook eye: 1.5 revolutions around the right rim leaving two parallel loops!
  const eye = torusWrap(ringC, major, Rw, [
    { alpha: a1, beta: 90 },
    { alpha: a1, beta: 180 },
    { alpha: 4, beta: 270 },
    { alpha: -6, beta: 360, lift: 0.20 },
    { alpha: -18, beta: 450, lift: 0.06 },
    { alpha: -18, beta: 540 },
    { alpha: -18, beta: 630 },
  ], 5);
  const w0 = eye[0], wEnd = eye.at(-1);
  const xStart = 0.78, pitch = 0.25, turns = 5, xEnd = xStart + turns * pitch;
  return join(
    line([[4.2, sy, sz], [1.6, sy, sz], w0], 0.035),
    eye,
    line([
      wEnd,
      [0.24, -0.32, -Rw * 0.7],
      [0.54, -0.32, sz * 0.5],
      [xStart - 0.06, -0.20, sz + Rh],
      [xStart, sy, sz + Rh],
    ], 0.035),
    coil(sp, helixKeys(turns, xStart, pitch), { R: Rh, step: 6 }),
    // Return above the 5 coils and tuck straight through BOTH loops beside the eye!
    line([
      [xEnd, sy, sz + Rh],
      [xEnd + 0.16, sy + 0.36, sz + Rh * 0.6],
      [xEnd - 0.12, sy + 0.62, sz - 0.08],
      [1.20, sy + 0.64, sz - 0.14],
      [0.52, sy + 0.44, -0.16],
      [0.44, -0.06, -0.16],
      [0.44, -0.08, sz + 0.24],
      [0.64, -0.44, sz + 0.28],
      [0.98, -0.58, sz + 0.20],
    ], 0.035),
  );
}

export const trilene = {
  id: 'trilene',
  name: 'Trilene knot',
  aka: 'Double-eye clinch knot',
  family: 'Fishing',
  set: 'fishing',
  use: 'Heavy-duty fishing knot for monofilament and fluorocarbon to hooks, swivels and lures. Passing through the hook eye twice cushions the line and prevents cutting at the eye.',
  radius: r,
  objects: [ring({ name: 'hook eye', center: ringC, major, tube, axis: 'z', color: '#767b80', shank: { x0: -0.84, len: 1.0 } })],
  camera: { position: [0.8, 0.7, 5.9], target: [0.65, 0.12, 0] },
  view: { clipX: [-1.5, 3.0], clipY: [-1.0, 1.3] },
  tier: { yaw: -0.16, pitch: 0.22, note: 'Holding the hook on the left; pass through the eye twice before wrapping.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const w = smoothstep(0.42, 0.50, u) * (1 - smoothstep(0.84, 0.90, u));
        return [x - w * Math.max(0, x - 0.58) * 0.24, y, z];
      })];
    },
    pulls: [{ at: 0.14, dir: [1, 0, 0], text: 'Pull' }, { at: 0.97, dir: [0.7, -0.5, 0], text: 'Snug' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.28, word: 'twice through', what: 'hook eye' },
    { at: 0.62, word: '5× round', what: 'standing line' },
    { at: 0.90, word: 'tuck through', what: 'both eye loops' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.20, working: true }],
  parts: [
    part('standing', 'Standing line', 'Main fishing line coming from the rod.', [0, 0, 0.22]),
    part('loop', 'Double eye loop', 'Two passes through the hook eye cushion the line.', [0, 0.22, 0.44]),
    part('loop2', 'Five wraps', 'Coiled neatly around the standing line.', [0, 0.44, 0.78]),
    part('working', 'Return & double-loop tuck', 'Passes back through both loops beside the hook eye.', [0, 0.78, 1]),
  ],
  intro: 'Pass the line through the hook eye twice to form a double loop, then wrap five turns.',
  steps: [
    { to: 0.44, text: 'Pass the tag end through the hook eye twice, leaving two small loops beside the eye.' },
    { to: 0.78, text: 'Wrap the tag end five full turns around the standing line.' },
    { to: 1, text: 'Bring the tag end back and pass it through both loops right next to the hook eye.' },
    { to: 1.12, snug: true, text: 'Moisten the line and pull both standing line and tag end to slide the coils tight.' },
  ],
  check: 'Two parallel strands through the hook eye and five tight coils seated cleanly against the double eye loop.',
};
