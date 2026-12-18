import { coil, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Fisherman's knot (angler's knot / English bend): two overhand knots tied on opposing ropes
// around each other's standing part, sliding together to lock face-to-face.

const r = 0.064;
const Rw = 2 * r + 0.024;   // wrap radius around the opposing rope
const gap = 1.05;           // distance from origin to each overhand knot when loose

// Build one rope: standing line along axis to the opposing knot, then a crisp overhand around the other rope!
function overhandAround(sign) {
  const s = sign;
  const yOff = sign * (r + 0.018); // clean parallel separation between the two standing lines
  const ax = { origin: [0, -yOff, 0], dir: [s, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };
  const x0 = gap - 0.18;
  const x1 = gap + 0.24;
  // Coil starts at front-top (phi = 45), wraps around back-bottom-front to phi = 405!
  const c1 = coil(ax, [
    { phi: 45, t: x0, lift: 0.06 },
    { phi: 180, t: x0 + 0.18 },
    { phi: 270, t: x1 },
    { phi: 360, t: x1 + 0.08 },
    { phi: 430, t: x0 + 0.34, lift: 0.12 },
  ], { R: Rw, step: 6 });
  // Smooth entry from standing line up in front (+z), wrap, then tuck back through the overhand loop cleanly!
  return join(
    line([
      [-3.8 * s, yOff, 0],
      [-1.8 * s, yOff, 0],
      [0, yOff, 0],
      [(x0 - 0.38) * s, yOff, 0],
      [(x0 - 0.16) * s, yOff + 0.10, Rw + 0.14],
      c1[0],
    ], 0.035),
    c1,
    line([
      c1.at(-1),
      [(x0 + 0.16) * s, -yOff + Rw + 0.24, -0.06],
      [(x0 - 0.28) * s, -yOff + Rw + 0.14, -Rw - 0.14],
      [(x0 - 0.42) * s, -yOff - 0.08, -Rw - 0.18],
      [(x0 - 0.26) * s, -yOff - Rw - 0.22, -0.02],
      [(x1 + 0.28) * s, -yOff - Rw - 0.18, Rw + 0.08],
      [(x1 + 0.80) * s, -yOff - Rw - 0.16, 0.04],
    ], 0.035),
  );
}

const red = overhandAround(1);
const white = overhandAround(-1);

export const fishermans = {
  id: 'fishermans',
  name: 'Fisherman’s knot',
  aka: 'Angler’s knot / English bend',
  family: 'Bends',
  set: 'fishing',
  use: 'Joining two thin lines, cords or leaders so they slide together and lock under pull. Compact and easy to tie with cold fingers.',
  radius: r,
  camera: { position: [0, 0.5, 6.2], target: [0, 0, 0] },
  view: { clipX: [-2.8, 2.8], clipY: [-1.1, 1.1] },
  tier: { pitch: -0.58, note: 'Holding both lines parallel in front of you, tying an overhand on each end round the other line.' },
  // Snugging slides the two overhand knots smoothly toward each other until they meet in the middle.
  snug: {
    transform: ([rPts, wPts]) => {
      const slide = (pts, sign) => {
        const n = pts.length - 1;
        return pts.map(([x, y, z], i) => [x - sign * 0.34 * smoothstep(0.32, 0.44, i / n), y, z]);
      };
      return [slide(rPts, 1), slide(wPts, -1)];
    },
    pulls: [
      { strand: 0, at: 0.16, dir: [-1, 0, 0], text: 'Pull' },
      { strand: 1, at: 0.16, dir: [1, 0, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.66, word: 'wrap round', what: 'red line' },
    { at: 0.85, word: 'tuck through', what: 'own loop' },
  ],
  strands: [
    { id: 'red', path3D: red, color: 'red', start: 1 },
    { id: 'white', path3D: white, color: 'white', start: 0.52, working: true },
  ],
  parts: [
    part('other', 'Red line & overhand', 'Already tied round the white standing line on the right.', [0, 0, 1]),
    part('standing', 'White standing line', 'Enters from the right, passing cleanly through the red overhand.', [1, 0, 0.56]),
    part('loop', 'White overhand loop', 'Wraps round the red standing line on the left.', [1, 0.56, 0.80]),
    part('working', 'White tail', 'Tucks back through its own loop so the knot slides and locks.', [1, 0.80, 1]),
  ],
  intro: 'Lay the two lines side by side. Red already has its overhand tied round white; now white ties the matching overhand round red.',
  steps: [
    { to: 0.78, text: 'Bring the white end over and round behind the red standing line.' },
    { to: 1, text: 'Tuck the white end back through the loop you just made to finish the second overhand.' },
    { to: 1.12, snug: true, text: 'Pull both standing lines apart so the two overhand knots slide together and lock.' },
  ],
  check: 'Two matching overhand knots facing each other on the two lines, sliding cleanly together when pulled.',
};
