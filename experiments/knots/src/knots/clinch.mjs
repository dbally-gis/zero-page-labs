import { coil, join, line, ring, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Improved clinch knot: the classic fishing knot for monofilament to a hook eye or swivel.
// Through the hook eye, five turns round the standing line, back through the eye loop,
// then tucked back through the large loop created by the return pass.

const r = 0.056;
const major = 0.34;
const tube = 0.072;
const ringC = [-0.46, 0, 0];
const Rw = tube + r + 0.014;     // rope centre around hook eye wire
const Rh = 2 * r + 0.022;        // coil radius around standing line
const a1 = 22;
const sy = major * Math.sin((a1 * Math.PI) / 180);
const sz = Rw;
const sp = { origin: [0, sy, sz], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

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
    { alpha: -16, beta: 270 },
  ]);
  const w0 = eye[0];
  const wEnd = eye.at(-1);

  // Five turns around the standing line from x = 0.72 to x = 2.02 (pitch 0.26 >> 2*r = 0.112).
  const xStart = 0.72;
  const pitch = 0.26;
  const turns = 5;
  const xEnd = xStart + turns * pitch;
  const coilKeys = [];
  for (let t = 0; t <= turns * 2; t++) {
    coilKeys.push({ phi: t * 180, t: xStart + (t / 2) * pitch });
  }

  return join(
    // Standing line coming from the right into the hook eye.
    line([[4.2, sy, sz], [1.5, sy, sz], w0]),
    eye,
    // Drop gently below the standing line to leave an open "eye loop" between x = 0.05 and x = 0.72.
    line([
      wEnd,
      [0.14, -0.24, -Rw * 0.6],
      [0.44, -0.28, sz * 0.5],
      [xStart - 0.04, -0.18, sz + Rh],
      [xStart, sy, sz + Rh],
    ], 0.035),
    // Five full helical wraps around the standing line.
    coil(sp, coilKeys, { R: Rh, step: 6 }),
    // Return pass running cleanly above the coils back toward the hook eye (forming the big loop).
    line([
      [xEnd, sy, sz + Rh],
      [xEnd + 0.16, sy + 0.36, sz + Rh * 0.6],
      [xEnd - 0.10, sy + 0.62, sz - 0.06],
      [1.25, sy + 0.66, sz - 0.12],
      [0.48, sy + 0.52, -0.14],
      // Dive down behind and forward THROUGH the eye loop (between standing line y=+0.13 and lower eye leg y=-0.28).
      [0.32, -0.06, -0.14],
      [0.32, -0.08, sz + 0.12],
      // Curve back up in front and tuck THROUGH the big loop (under the return pass at y ≈ sy+0.62).
      [0.54, sy + 0.12, sz + 0.30],
      [0.72, sy + 0.44, sz + 0.18],
      [0.86, sy + 0.50, sz - 0.24],
      [1.20, sy + 0.88, sz - 0.32],
    ], 0.035),
  );
}

export const clinch = {
  id: 'clinch',
  name: 'Improved clinch knot',
  aka: 'Fisherman’s knot',
  family: 'Fishing',
  set: 'fishing',
  use: 'Tying monofilament or fluorocarbon fishing line to a hook eye, swivel or lure. The extra tuck through the large loop stops slick line from pulling out.',
  radius: r,
  objects: [ring({ name: 'hook eye', center: ringC, major, tube, axis: 'z', color: '#767b80', shank: { x0: -0.82, len: 1.0 } })],
  camera: { position: [0.8, 0.7, 5.8], target: [0.65, 0.15, 0] },
  view: { clipX: [-1.5, 3.0], clipY: [-0.9, 1.3] },
  tier: { yaw: -0.16, pitch: 0.22, note: 'Holding the hook in your left hand, twisting the tag end round the main line to your right.' },
  // Snugging compresses the five coils tightly together and slides them left against the hook eye.
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const w = smoothstep(0.32, 0.40, u) * (1 - smoothstep(0.84, 0.90, u));
        // Pull coils gently left toward x = 0.55 while preserving coil spacing clearance.
        const sx = x - w * Math.max(0, x - 0.52) * 0.24;
        return [sx, y, z];
      })];
    },
    pulls: [{ at: 0.16, dir: [1, 0, 0], text: 'Pull' }, { at: 0.97, dir: [0.6, 0.8, 0], text: 'Snug' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.27, word: 'through', what: 'hook eye' },
    { at: 0.54, word: '5× round', what: 'standing line' },
    { at: 0.86, word: 'through', what: 'eye loop' },
    { at: 0.95, word: 'through', what: 'big loop' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.22, working: true }],
  parts: [
    part('standing', 'Standing line', 'Main fishing line coming from the rod.', [0, 0, 0.24]),
    part('loop', 'Eye loop', 'The small opening right beside the hook eye where the tag end returns.', [0, 0.24, 0.35]),
    part('loop2', 'Five turns', 'Wrapped round the standing line; friction grips as the coils seat.', [0, 0.35, 0.73]),
    part('riding', 'Return & big loop', 'Runs back to the eye loop, forming the large loop for the final tuck.', [0, 0.73, 0.89]),
    part('working', 'Tag end', 'Tucked through the eye loop and back through the big loop.', [0, 0.89, 1]),
  ],
  intro: 'The main line comes in from the right to the eye of the hook.',
  steps: [
    { to: 0.35, text: 'Pass the tag end through the hook eye and leave a small loop beside the eye.' },
    { to: 0.73, text: 'Wrap the tag end five full turns around the standing line.' },
    { to: 0.89, text: 'Bring the tag end back and pass it through the small loop next to the hook eye.' },
    { to: 1, text: 'Tuck the tag end back through the big loop you just formed.' },
    { to: 1.12, snug: true, text: 'Moisten the line and pull the standing line and tag end to slide the coils tight to the eye.' },
  ],
  check: 'Five even coils seated against the hook eye, with the tag end trapped through both the small eye loop and the outer return loop.',
};
