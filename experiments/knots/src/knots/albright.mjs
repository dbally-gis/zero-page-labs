import { coil, join, line, smoothstep } from './coil.mjs';
import { helixKeys } from './shapes.mjs';
import { part } from './parts.mjs';

// Albright special: joins a heavy shock leader (or wire) to a much thinner main line (braid or mono).
// Heavy red line forms a folded U-bight; thin white line enters the bight, wraps 6 tight coils
// back around BOTH legs of the red bight, and exits back through the red bight the same way it entered!

const r = 0.052;
const sep = 0.38;            // wide enough between red legs for white entry (+0.07) & exit (-0.07) to clear both!
const Rb = sep / 2 + 2 * r + 0.034; // wrap radius around BOTH red bight legs
const ax = { origin: [0, 0, 0], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

// Heavy red U-bight opening to the left ([-3.4, ±sep/2]), closed U-tip at the right (x = +2.15).
const red = join(
  line([
    [-3.6, sep / 2, 0], [-1.8, sep / 2, 0], [0, sep / 2, 0], [1.65, sep / 2, 0],
    [2.05, sep / 2, 0], [2.25, 0, 0], [2.05, -sep / 2, 0],
    [1.65, -sep / 2, 0], [0, -sep / 2, 0], [-1.8, -sep / 2, 0], [-3.6, -sep / 2, 0],
  ], 0.035),
);

const xStart = -0.25, pitch = 0.26, turns = 6, xEnd = xStart + turns * pitch;
const white = join(
  // Standing white line enters through UPPER half of the red bight opening (y = +0.065)
  line([
    [3.8, 0.065, 0.14],
    [2.45, 0.065, 0.14],
    [1.88, 0.065, 0.06],
    [1.52, 0.065, -Rb - 0.16],
    [0.45, 0.04, -Rb - 0.16],
    [xStart - 0.28, 0, -Rb - 0.16],
    [xStart - 0.16, -Rb - 0.06, -Rb * 0.5],
    [xStart - 0.06, -Rb - 0.04, Rb * 0.7],
    [xStart, 0, Rb],
  ], 0.035),
  // Six tight coils wrapping around BOTH legs of the red bight moving right toward the U-tip!
  coil(ax, helixKeys(turns, xStart, pitch), { R: Rb, step: 6 }),
  // Exit tag end neatly back through LOWER half of the red bight opening (y = -0.065)!
  line([
    [xEnd, 0, Rb],
    [xEnd + 0.22, -0.05, Rb * 0.85],
    [1.86, -0.065, -0.06],
    [2.32, -0.28, -0.18],
    [2.95, -0.38, -0.18],
  ], 0.035),
);

export const albright = {
  id: 'albright',
  name: 'Albright special',
  aka: 'Heavy-leader bend',
  family: 'Fishing',
  set: 'fishing',
  use: 'Joining thin braided line or mono to a much thicker fluorocarbon shock leader, wire trace or fly line. Compact and casts cleanly through rod guides.',
  radius: r,
  camera: { position: [0.2, 0.5, 6.6], target: [0.2, 0, 0] },
  view: { clipX: [-2.8, 3.0], clipY: [-1.0, 1.0] },
  tier: { pitch: -0.58, note: 'Pinching the folded heavy red leader in your left hand while coiling the thin white line back toward the bend.' },
  snug: {
    transform: ([rPts, wPts]) => {
      const n = wPts.length - 1;
      return [
        rPts,
        wPts.map(([x, y, z], i) => {
          const u = i / n;
          const w = smoothstep(0.38, 0.46, u) * (1 - smoothstep(0.88, 0.94, u));
          return [x + w * (1.1 - x) * 0.22, y, z];
        }),
      ];
    },
    pulls: [
      { strand: 0, at: 0.10, dir: [-1, 0, 0], text: 'Pull' },
      { strand: 1, at: 0.10, dir: [1, 0, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.24, word: 'through', what: 'heavy red bight' },
    { at: 0.62, word: '6× coils', what: 'round both red legs' },
    { at: 0.92, word: 'exit through', what: 'red bight tip' },
  ],
  strands: [
    { id: 'leader', path3D: red, color: 'red', start: 1 },
    { id: 'line', path3D: white, color: 'white', start: 0.18, working: true },
  ],
  parts: [
    part('other', 'Heavy leader bight', 'Thick leader or wire folded into a narrow U on the left.', [0, 0, 1]),
    part('standing', 'Thin standing line', 'Main line entering from the right through the leader bight.', [1, 0, 0.34]),
    part('loop', 'Six binding coils', 'Wrapped tightly back toward the bight tip around both leader legs.', [1, 0.34, 0.88]),
    part('working', 'Exit tag', 'Passes back out through the leader bight tip the same way it entered.', [1, 0.88, 1]),
  ],
  intro: 'Fold the thicker red leader into a narrow U-bight. Thread the thin white line through it and bind both legs with six tight coils.',
  steps: [
    { to: 0.34, text: 'Pass the thin white line through the red bight and lay it back along the leader.' },
    { to: 0.88, text: 'Wrap six neat turns back toward the bend around both legs of the red leader.' },
    { to: 1, text: 'Pass the white tag back out through the tip of the red bight.' },
    { to: 1.12, snug: true, text: 'Moisten and draw both main lines slowly so the coils slide snug to the red bend.' },
  ],
  check: 'Six tight coils hugging both legs of the heavy red U, with the thin line entering and exiting through the same side of the bend.',
};
