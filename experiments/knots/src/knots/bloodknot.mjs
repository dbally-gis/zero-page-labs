import { coil, join, line, smoothstep } from './coil.mjs';
import { helixKeys } from './shapes.mjs';
import { part } from './parts.mjs';

// Blood knot (barrel knot): the gold-standard fly-fishing bend for joining two monofilament
// leaders of similar thickness. Each line wraps 4 turns round the other, and both tag ends
// tuck in opposite directions through the central gap between the two barrels!

const r = 0.054;
const Rw = 2 * r + 0.032;
const pitch = 0.24;
const turns = 4;

// Red enters from left (-3.8) -> runs straight through x = 0 -> wraps 4 turns round white on the RIGHT (+0.45..+1.41)
// -> returns along the top and tucks DOWN through the center gap (x = +0.10)!
// White is the exact 180° rotational twin (enters from right +3.8 -> wraps 4 turns round red on LEFT -> tucks UP through center gap at x = -0.10)!
function bloodSide(sign) {
  const s = sign;
  const yOff = sign * (r + 0.014);
  const ax = { origin: [0, -yOff, 0], dir: [s, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };
  const x0 = 0.44;
  const xEnd = x0 + turns * pitch;
  const c = coil(ax, helixKeys(turns, x0, pitch, { phi0: 0 }), { R: Rw, step: 6 });
  return join(
    // Standing line from -3.8*s to center, stepping smoothly to start of 4 wraps on opposing line
    line([
      [-3.8 * s, yOff, 0],
      [-1.8 * s, yOff, 0],
      [0, yOff, 0],
      [(x0 - 0.16) * s, yOff, Rw * 0.7],
      c[0],
    ], 0.035),
    c,
    // Return smoothly outside the wraps back to the center gap and tuck perpendicular IN FRONT of standing line!
    line([
      c.at(-1),
      [(xEnd + 0.16) * s, -yOff + 0.26 * s, Rw * 0.6],
      [(xEnd - 0.10) * s, -yOff + 0.44 * s, Rw + 0.10],
      [(x0 + 0.30) * s, -yOff + 0.46 * s, Rw + 0.12],
      [0.20 * s, 0.36 * s, Rw + 0.10],
      [0.20 * s, -0.04 * s, Rw + 0.10],
      [0.20 * s, -0.56 * s, Rw + 0.10],
    ], 0.035),
  );
}

const red = bloodSide(1);
const white = bloodSide(-1);

export const bloodknot = {
  id: 'bloodknot',
  name: 'Blood knot',
  aka: 'Barrel knot',
  family: 'Fishing',
  set: 'fishing',
  use: 'Joining two sections of fly-fishing leader or monofilament of similar diameter. Produces a slim, inline tapered barrel that passes smoothly through rod guides.',
  radius: r,
  camera: { position: [0, 0.4, 6.2], target: [0, 0, 0] },
  view: { clipX: [-2.8, 2.8], clipY: [-1.0, 1.0] },
  tier: { pitch: -0.58, note: 'Holding the overlapping lines horizontally, wrapping four turns each way toward the outside.' },
  snug: {
    transform: ([rPts, wPts]) => {
      const pull = (pts, sign) => {
        const n = pts.length - 1;
        return pts.map(([x, y, z], i) => {
          const u = i / n;
          const w = smoothstep(0.18, 0.28, u);
          return [x - sign * w * 0.09, y, z];
        });
      };
      return [pull(rPts, 1), pull(wPts, -1)];
    },
    pulls: [
      { strand: 0, at: 0.12, dir: [-1, 0, 0], text: 'Pull' },
      { strand: 1, at: 0.12, dir: [1, 0, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.56, word: '4× round', what: 'red line' },
    { at: 0.92, word: 'tuck through', what: 'center gap' },
  ],
  strands: [
    { id: 'red', path3D: red, color: 'red', start: 1 },
    { id: 'white', path3D: white, color: 'white', start: 0.36, working: true },
  ],
  parts: [
    part('other', 'Red line & barrel', 'Four turns already wrapped on the right and tucked through the center gap.', [0, 0, 1]),
    part('standing', 'White standing line', 'Enters from the right through the red barrel.', [1, 0, 0.40]),
    part('loop', 'White wraps (4×)', 'Four matching turns wrapped round the red line on the left.', [1, 0.40, 0.78]),
    part('working', 'Center tuck & tag', 'Returns to the center gap and tucks out opposite the red tag.', [1, 0.78, 1]),
  ],
  intro: 'Overlap the two lines. Red has wrapped four turns on the right and tucked through the center; now white mirrors it on the left.',
  steps: [
    { to: 0.78, text: 'Wrap the white tag four full turns around the red standing line toward the left.' },
    { to: 1, text: 'Bring the white tag back to the center gap and poke it through in the opposite direction to the red tag.' },
    { to: 1.12, snug: true, text: 'Moisten well and pull both standing lines slowly apart until the two barrels butt tight.' },
  ],
  check: 'Two slim, equal four-turn barrels seated inline against each other with the two trimmed tags poking out opposite sides of the center.',
};
