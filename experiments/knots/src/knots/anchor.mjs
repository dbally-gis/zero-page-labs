import { coil, join, line, ring, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Anchor bend (fisherman's bend): a round turn through a ring, with the first half hitch
// tucked INSIDE the round turn so it locks onto the ring without jamming, finished by a second half hitch.
// Ring sits in the x-y plane (axis 'z') centred at [-0.56, 0, 0], so its right rim passes through (0, 0, 0).

const r = 0.072;
const major = 0.56;
const tube = 0.085;
const ringC = [-major, 0, 0];
const Rw = tube + r + 0.012;    // rope centre radius around the ring's tube cross-section
const Rh = 2 * r + 0.012;       // rope centre radius when wrapping the standing part
const a1 = 22;                  // upper rim entry angle (deg)
const sy = major * Math.sin((a1 * Math.PI) / 180); // exact standing part y height
const sz = Rw;                  // standing part z depth (in front of ring)
const sp = { origin: [0, sy, sz], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

// Wrap a rope around the right rim of the ring.
// alpha (deg): position along the ring (+y is positive); beta (deg): angle around the ring tube
// (0 = outer +x, 90 = front +z, 180 = inside ring hole -x, 270 = back -z).
function torusWrap(keys, step = 4) {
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
  const a2 = -18;  // lower rim second turn (y ≈ -0.17)
  // Compute exact entry/exit points of the ring wrap so joins are seamless.
  const wrap = torusWrap([
    { alpha: a1, beta: 90, lift: 0 },
    { alpha: a1, beta: 180, lift: 0 },
    { alpha: 4, beta: 270, lift: 0 },
    // Outer loop of the round turn stands proud (+0.64) so the first half hitch tucks cleanly inside it.
    { alpha: -4, beta: 360, lift: 0.64 },
    { alpha: a2, beta: 450, lift: 0.14 },
    { alpha: a2, beta: 540, lift: 0 },
    { alpha: a2, beta: 630, lift: 0 },
  ]);
  const w0 = wrap[0];
  const wEnd = wrap.at(-1);

  // First half hitch: goes behind the standing part, up over it at x = 1.02,
  // then curves back left and tucks INSIDE the proud outer loop of the round turn (x ≈ 0.36),
  // emerging above to make the second half hitch at x = 1.88.
  const h1 = 1.28;
  const h2 = 2.12;
  return join(
    // Standing part from right to upper front of ring rim.
    line([[4.6, w0[1], w0[2]], [2.0, w0[1], w0[2]], w0]),
    wrap,
    // Come back behind the ring/standing part, drop well below standing part, rise in front of standing part.
    line([
      wEnd,
      [0.36, -0.46, -Rw - 0.14],
      [0.98, -0.56, -0.06],
      [h1, -0.52, sz + Rh],
      [h1, w0[1] - 0.08, sz + Rh],
      [h1, w0[1], sz + Rh],
    ], 0.04),
    // Wrap over and behind standing part, then dive behind the outer loop and forward-left INSIDE the proud round turn!
    coil(sp, [
      { phi: 0, t: h1 },
      { phi: 90, t: h1 - 0.06 },
      { phi: 180, t: h1 - 0.14 },
      { phi: 255, t: h1 - 0.20 },
    ], { R: Rh }),
    line([
      [h1 - 0.20, sy - Rh * 0.96, sz - Rh * 0.26],
      [0.98, -0.22, -0.02],
      [0.64, -0.28, 0.04],
      // Pass cleanly through the pocket between ring rim (x ≈ 0.09) and proud outer round turn (x ≈ 0.81).
      [0.36, -0.02, 0.06],
      [0.38, 0.16, 0.36],
      [0.64, 0.64, sz + 0.14],
      [1.54, 0.64, sz + 0.14],
      // Riding bridge over the standing part toward the second half hitch at h2 + 0.16.
      [h2 - 0.16, sy + 0.24, sz + Rh + 0.22],
      [h2 + 0.16, sy - 0.12, sz + Rh + 0.04],
      [h2 + 0.16, sy - 0.02, sz + Rh],
    ], 0.04),
    // Second half hitch outside on the standing part, wrapping up-back-down-front (+phi) and tucking UNDER its own bridge!
    coil(sp, [
      { phi: 0, t: h2 + 0.16 },
      { phi: 120, t: h2 + 0.16 },
      { phi: 270, t: h2 - 0.10 },
      { phi: 355, t: h2 - 0.16 },
    ], { R: Rh }),
    line([
      [h2 - 0.16, sy + Rh * Math.sin((355 * Math.PI) / 180), sz + Rh * Math.cos((355 * Math.PI) / 180)],
      [h2 - 0.16, sy + 0.36, sz + Rh],
      [h2 + 0.14, sy + 0.66, sz + 0.08],
      [h2 + 0.78, sy + 0.72, sz + 0.04],
    ], 0.04),
  );
}

export const anchor = {
  id: 'anchor',
  name: 'Anchor bend',
  aka: 'Fisherman’s bend',
  family: 'Hitches',
  set: 'naval',
  use: 'Tying an anchor rode or mooring line to a metal ring. The round turn spreads wear across two strands, and tucking the first half hitch inside it locks the hitch under surge.',
  radius: r,
  objects: [ring({ name: 'ring', center: ringC, major, tube, axis: 'z', color: '#767b80' })],
  camera: { position: [0.8, 0.9, 6.2], target: [0.4, 0.05, 0] },
  view: { clipX: [-1.3, 3.0], clipY: [-1.1, 1.2] },
  tier: { yaw: -0.18, pitch: 0.24, note: 'Holding the anchor ring in your left hand, working the rode to the right.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        // Pull the outer loop of the round turn slightly in and slide the second hitch toward the first.
        const pullLoop = 0.08 * smoothstep(0.32, 0.38, u) * (1 - smoothstep(0.44, 0.50, u));
        const slideHitch = 0.24 * smoothstep(0.75, 0.83, u);
        return [x - pullLoop - slideHitch, y, z];
      })];
    },
    pulls: [{ at: 0.14, dir: [1, 0, 0], text: 'Pull' }, { at: 0.95, dir: [1, 0.2, 0], text: 'Set' }],
  },
  cues: [
    { at: 0.30, word: 'through', what: 'ring' },
    { at: 0.48, word: 'through', what: 'ring' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.25, working: true }],
  parts: [
    part('standing', 'Standing part', 'The anchor rode leading away from the ring.', [0, 0, 0.27]),
    part('loop', 'Round turn', 'Two passes through the ring; stays loose at first so the hitch can tuck inside.', [0, 0.27, 0.53]),
    part('loop2', 'First half hitch', 'Wraps the standing part, then tucks right through the round turn.', [0, 0.53, 0.76]),
    part('riding', 'Second half hitch', 'Locks the end outside on the standing part.', [0, 0.76, 0.92]),
    part('working', 'Working end', 'Seized or laid along the standing part.', [0, 0.92, 1]),
  ],
  intro: 'The rode meets the metal ring from the right.',
  steps: [
    { to: 0.43, text: 'Pass the end through the ring once, leaving the turn slightly loose on the outside.' },
    { to: 0.53, text: 'Pass through the ring a second time to complete the round turn.' },
    { to: 0.64, text: 'Bring the end round the standing part for the first half hitch.' },
    { to: 0.76, text: 'Tuck the end up through the inside of the round turn.' },
    { to: 1, text: 'Finish with a second half hitch around the standing part.' },
    { to: 1.12, snug: true, text: 'Draw the round turn and both hitches snug against the ring.' },
  ],
  check: 'Two turns through the ring with the first half hitch trapped inside the round turn, backed up by a second half hitch outside.',
};
