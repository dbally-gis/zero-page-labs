import { coil, join, line, smoothstep } from './coil.mjs';
import { helixKeys } from './shapes.mjs';
import { part } from './parts.mjs';

// Double fisherman's knot (grapevine bend): two interlocking double-overhand (strangle) barrels
// tied around each other's standing part, sliding together into a rock-solid climbing bend.

const r = 0.060;
const Rw = 2 * r + 0.028;
const gap = 1.12;

function barrelAround(sign) {
  const s = sign;
  const yOff = sign * (r + 0.018);
  const ax = { origin: [0, -yOff, 0], dir: [s, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };
  const x0 = gap - 0.12;
  const pitch = 0.30;
  // Two full barrel turns wrapping back toward center, with clean entry bridge well above (+y, +z)!
  const c2 = coil(ax, [
    { phi: 60, t: x0 + 2 * pitch, lift: 0.08 },
    { phi: 180, t: x0 + 1.6 * pitch },
    { phi: 270, t: x0 + 1.2 * pitch },
    { phi: 360, t: x0 + 0.9 * pitch },
    { phi: 450, t: x0 + 0.6 * pitch },
    { phi: 540, t: x0 + 0.3 * pitch },
    { phi: 630, t: x0 + 0.02 },
    { phi: 720, t: x0 - 0.12 },
    { phi: 800, t: x0 - 0.16, lift: 0.08 },
  ], { R: Rw + 0.04, step: 6 });
  return join(
    line([
      [-4.0 * s, yOff, 0],
      [-1.8 * s, yOff, 0],
      [0, yOff, 0],
      [(x0 - 0.42) * s, yOff, 0],
      [(x0 - 0.16) * s, yOff + 0.14, Rw + 0.24],
      [(x0 + 0.7 * pitch) * s, -yOff + Rw + 0.30, Rw + 0.22],
      [(x0 + 1.5 * pitch) * s, -yOff + Rw + 0.28, Rw + 0.14],
      c2[0],
    ], 0.035),
    c2,
    line([
      c2.at(-1),
      [(x0 - 0.34) * s, -yOff + 0.10, -Rw - 0.20],
      [(x0 - 0.34) * s, -yOff - Rw - 0.22, -0.06],
      [(x0 + 0.4 * pitch) * s, -yOff - Rw - 0.24, Rw * 0.5],
      [(x0 + 2.3 * pitch) * s, -yOff - Rw - 0.20, Rw * 0.4],
      [(x0 + 3.4 * pitch) * s, -yOff - Rw - 0.18, 0.04],
    ], 0.035),
  );
}

const red = barrelAround(1);
const white = barrelAround(-1);

export const doublefishermans = {
  id: 'doublefishermans',
  name: 'Double fisherman’s knot',
  aka: 'Grapevine knot',
  family: 'Bends',
  set: 'climbing',
  use: 'Joining two climbing ropes for a rappel or tying a permanent Prusik cord loop. Two double-overhand barrels slide together and lock under heavy load.',
  radius: r,
  camera: { position: [0, 0.55, 6.8], target: [0, 0, 0] },
  view: { clipX: [-3.2, 3.2], clipY: [-1.2, 1.2] },
  tier: { pitch: -0.58, note: 'Holding both ropes parallel, laying two-turn barrels on each side that slide together.' },
  snug: {
    transform: ([rPts, wPts]) => {
      const slide = (pts, sign) => {
        const n = pts.length - 1;
        return pts.map(([x, y, z], i) => [x - sign * 0.34 * smoothstep(0.28, 0.38, i / n), y, z]);
      };
      return [slide(rPts, 1), slide(wPts, -1)];
    },
    pulls: [
      { strand: 0, at: 0.14, dir: [-1, 0, 0], text: 'Pull' },
      { strand: 1, at: 0.14, dir: [1, 0, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.58, word: 'first wrap', what: 'round red line' },
    { at: 0.76, word: 'second wrap', what: 'working back' },
    { at: 0.92, word: 'tuck through', what: 'both wraps' },
  ],
  strands: [
    { id: 'red', path3D: red, color: 'red', start: 1 },
    { id: 'white', path3D: white, color: 'white', start: 0.44, working: true },
  ],
  parts: [
    part('other', 'Red line & barrel', 'Two-turn strangle barrel already tied round the white line.', [0, 0, 1]),
    part('standing', 'White standing line', 'Enters from the right through the red barrel.', [1, 0, 0.48]),
    part('loop', 'First wrap', 'Crosses over the red line and begins wrapping back.', [1, 0.48, 0.68]),
    part('loop2', 'Second wrap', 'Lays a second parallel coil beside the first, forming an X.', [1, 0.68, 0.84]),
    part('working', 'White tail', 'Tucks back under both wraps to lock the barrel.', [1, 0.84, 1]),
  ],
  intro: 'Red has its two-turn barrel tied on the right. Now tie the mirror-image barrel with the white end on the left.',
  steps: [
    { to: 0.68, text: 'Bring the white end over the red line and wrap once back toward the middle.' },
    { to: 0.84, text: 'Wrap a second turn beside the first, forming an X on the front.' },
    { to: 1, text: 'Push the white tail straight back through both wraps to finish the barrel.' },
    { to: 1.12, snug: true, text: 'Pull both standing lines apart so the two barrels slide together and nest tight.' },
  ],
  check: 'Two matching two-turn barrels nested together, showing two X crosses on one side and four parallel bars on the back.',
};
