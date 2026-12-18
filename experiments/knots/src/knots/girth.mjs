import { join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { part } from './parts.mjs';

// Girth hitch (lark's head / ring hitch): pass a bight through a ring and feed both legs
// through that bight—fastest way to attach a sling, luggage tag or lanyard to a ring or anchor.

const r = 0.068;
const major = 0.50;
const tube = 0.082;
const ringC = [-0.52, 0, 0];
const Rw = tube + r + 0.016;

function build() {
  // Ring centred at [-0.52, 0, 0], right rim at x = -0.02.
  // Leg 1 enters from right-top -> passes through ring hole (alpha = +18°) -> curves around the outside
  // as the vertical collar bar at x = +0.46 -> passes back through ring hole (alpha = -18°) -> exits right-bottom!
  const topWrap = torusWrap(ringC, major, Rw, [
    { alpha: 20, beta: 90 },
    { alpha: 20, beta: 180 },
    { alpha: 18, beta: 270 },
  ], 5);
  const botWrap = torusWrap(ringC, major, Rw, [
    { alpha: -18, beta: 270 },
    { alpha: -20, beta: 180 },
    { alpha: -20, beta: 90 },
  ], 5);
  const t0 = topWrap[0], tEnd = topWrap.at(-1);
  const b0 = botWrap[0], bEnd = botWrap.at(-1);
  return join(
    // Upper standing leg from the right, passing UNDER the front vertical collar bar at x = 0.42!
    line([[3.2, t0[1], t0[2]], [1.2, t0[1], t0[2]], t0], 0.035),
    topWrap,
    // Bight wraps around the back-top, swings across the FRONT as the locking collar bar (z = Rw + 0.20),
    // and goes back behind the lower leg!
    line([
      tEnd,
      [0.24, 0.34, -Rw - 0.08],
      [0.46, 0.36, Rw + 0.18],
      [0.46, 0.0, Rw + 0.22],
      [0.46, -0.36, Rw + 0.18],
      [0.24, -0.34, -Rw - 0.08],
      b0,
    ], 0.035),
    botWrap,
    // Lower standing leg exiting right, parallel to upper leg!
    line([bEnd, [1.2, bEnd[1], bEnd[2]], [3.2, bEnd[1], bEnd[2]]], 0.035),
  );
}

export const girth = {
  id: 'girth',
  name: 'Girth hitch',
  aka: 'Lark’s head / ring hitch',
  family: 'Hitches',
  set: 'climbing',
  use: 'Attaching a sewn sling to a harness or tree, rigging a luggage tag, or clipping a lanyard to a ring. Holds whenever both legs are loaded together.',
  radius: r,
  objects: [ring({ name: 'ring', center: ringC, major, tube, axis: 'z', color: '#767b80' })],
  camera: { position: [0.4, 0.5, 5.8], target: [0.3, 0, 0] },
  view: { clipX: [-1.2, 2.6], clipY: [-0.9, 0.9] },
  tier: { yaw: -0.18, pitch: 0.22, note: 'Holding the ring on your left, pulling both sling legs through the bight to your right.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const u = i / n;
        const w = smoothstep(0.36, 0.44, u) * (1 - smoothstep(0.56, 0.64, u));
        return [x - 0.16 * w, y, z];
      })];
    },
    pulls: [{ at: 0.14, dir: [1, 0, 0], text: 'Pull' }, { at: 0.86, dir: [1, 0, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'through', what: 'ring' },
    { at: 0.50, word: 'collar over', what: 'both legs' },
    { at: 0.70, word: 'back through', what: 'ring' },
  ],
  strands: [{ id: 'sling', path3D: build(), color: 'white', start: 0.20, working: true }],
  parts: [
    part('standing', 'Upper leg', 'First side of the sling entering from the right.', [0, 0, 0.26]),
    part('loop', 'Upper ring pass', 'Passes through the ring from front to back.', [0, 0.26, 0.40]),
    part('riding', 'Locking collar', 'The bight wrapped cleanly across the front of both legs.', [0, 0.40, 0.60]),
    part('loop2', 'Lower ring pass', 'Passes back through the ring on the lower side.', [0, 0.60, 0.74]),
    part('working', 'Lower leg', 'Exits parallel alongside the upper leg.', [0, 0.74, 1]),
  ],
  intro: 'Poke a folded bight through the ring, open it up, and draw both legs through the bight.',
  steps: [
    { to: 0.40, text: 'Pass the upper side of the bight through the ring from front to back.' },
    { to: 0.60, text: 'Wrap the bight around the front to form the locking collar across both legs.' },
    { to: 0.74, text: 'Return back through the ring on the lower side.' },
    { to: 1, text: 'Draw both legs out cleanly to the right beneath the collar.' },
    { to: 1.12, snug: true, text: 'Pull both legs evenly to seat the collar snug against the ring.' },
  ],
  check: 'Two parallel turns hugging the ring rim, gripped symmetrically across the front by one neat vertical collar.',
};
