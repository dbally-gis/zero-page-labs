import { coil, join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { helixKeys } from './shapes.mjs';
import { part } from './parts.mjs';

// Rapala knot (non-slip lure loop): ties a strong open loop at the hook/lure eye
// so crankbaits and streamers swim freely instead of being pinched tight against the eye.

const r = 0.054;
const major = 0.32;
const tube = 0.072;
const ringC = [-1.15, 0, 0];
const Rw = tube + r + 0.015;
const Rh = 2 * r + 0.022;
const sy = 0.16, sz = Rw;
const sp = { origin: [0, sy, sz], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Open free-swinging lure loop between the hook eye (x = -1.15) and the 3-turn collar (x ∈ [0.65, 1.55]):
  // Standing line enters from right -> passes forward -> forms open loop through the hook eye ->
  // wraps 3 full turns around the standing line -> tucks back through the locking overhand collar!
  const eye = torusWrap(ringC, major, Rw, [
    { alpha: 24, beta: 90 },
    { alpha: 24, beta: 180 },
    { alpha: -20, beta: 270 },
  ], 5);
  const w0 = eye[0], wEnd = eye.at(-1);
  const xStart = 0.72, pitch = 0.26, turns = 3, xEnd = xStart + turns * pitch;
  return join(
    // Standing line from right straight along sy through the entire coil zone before curving up into the lure loop!
    line([[4.0, sy, sz], [1.6, sy, sz], [0.50, sy, sz], [0.05, sy + 0.14, sz], [-0.45, 0.34, sz], w0], 0.035),
    eye,
    // Bottom half of the free-swinging open lure loop leading back to the collar at xStart
    line([
      wEnd,
      [-0.45, -0.34, -Rw * 0.4],
      [0.25, -0.34, sz + 0.04],
      [xStart - 0.10, -0.18, sz + Rh],
      [xStart, sy, sz + Rh],
    ], 0.035),
    // Three helical turns around the standing line
    coil(sp, helixKeys(turns, xStart, pitch), { R: Rh, step: 6 }),
    // Return above coils and lock through the front collar loop (the non-slip lock!)
    line([
      [xEnd, sy, sz + Rh],
      [xEnd + 0.16, sy + 0.38, sz + Rh * 0.6],
      [xEnd - 0.12, sy + 0.64, sz - 0.10],
      [0.95, sy + 0.64, sz - 0.14],
      [0.44, sy + 0.36, -0.12],
      [0.36, -0.06, -0.10],
      [0.36, -0.08, sz + 0.22],
      [0.58, sy + 0.38, sz + 0.26],
      [0.88, sy + 0.38, sz - 0.30],
      [1.24, sy + 0.84, sz - 0.34],
    ], 0.035),
  );
}

export const rapala = {
  id: 'rapala',
  name: 'Rapala knot',
  aka: 'Non-slip lure loop',
  family: 'Fishing',
  set: 'fishing',
  use: 'Tying crankbaits, jigs and streamer flies with a small open loop that never cinches down on the eye, giving the lure full side-to-side swimming action.',
  radius: r,
  objects: [ring({ name: 'lure eye', center: ringC, major, tube, axis: 'z', color: '#767b80', shank: { x0: -1.48, len: 0.9 } })],
  camera: { position: [0.3, 0.7, 6.4], target: [0.25, 0.15, 0] },
  view: { clipX: [-2.1, 2.8], clipY: [-0.9, 1.3] },
  tier: { yaw: -0.14, pitch: 0.22, note: 'Holding the lure on the left so the open loop stays clear of the wraps.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const w = smoothstep(0.46, 0.54, u) * (1 - smoothstep(0.84, 0.90, u));
        return [x - w * Math.max(0, x - 0.66) * 0.22, y, z];
      })];
    },
    pulls: [{ at: 0.10, dir: [1, 0, 0], text: 'Pull' }, { at: 0.97, dir: [0.6, 0.8, 0], text: 'Set' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'through', what: 'lure eye' },
    { at: 0.58, word: '3× round', what: 'standing line' },
    { at: 0.86, word: 'lock through', what: 'collar loop' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.22, working: true }],
  parts: [
    part('standing', 'Standing line', 'Main line from the rod.', [0, 0, 0.24]),
    part('loop', 'Open lure loop', 'Stays open around the lure eye so the lure swims freely.', [0, 0.24, 0.44]),
    part('loop2', 'Three wraps', 'Grip the standing line behind the open loop.', [0, 0.44, 0.74]),
    part('working', 'Return & lock tuck', 'Passes back through the collar and outer loop to freeze the loop size.', [0, 0.74, 1]),
  ],
  intro: 'Leave an open loop around the lure eye, wrap three turns round the standing line, and lock it through the collar.',
  steps: [
    { to: 0.44, text: 'Pass the line through the lure eye and leave an open loop behind it.' },
    { to: 0.74, text: 'Wrap the tag end three turns around the standing line.' },
    { to: 0.88, text: 'Return the tag end through the collar loop at the base of the open loop.' },
    { to: 1, text: 'Tuck back through the outer return loop to lock the loop open.' },
    { to: 1.12, snug: true, text: 'Moisten and pull the standing line and tag end so the wraps seat without closing the lure loop.' },
  ],
  check: 'A crisp open loop swinging freely on the lure eye, locked behind three neat coils.',
};
