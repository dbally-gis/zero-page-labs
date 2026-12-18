import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Farrimond friction hitch: a quick-release adjustable tarp guy-line hitch that replaces the taut-line hitch.
// Slides smoothly to tension a tarp line, grips under load, and spills completely with one pull on the tail!

const r = 0.064;
const P = 0.16;            // stake radius
const Pw = P + r + 0.008;
const Rh = 2 * r + 0.016;
const stake = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };
const sp = { origin: [0, 0, Pw], dir: [1, 0, 0], n0: [0, 0, 1], n90: [0, 1, 0] };

function build() {
  // Guy line comes from right (+4.8) round stake at origin -> returns right along standing part ->
  // wraps 3 tight gripping coils toward the stake (x = 2.0 -> 1.35) -> crosses back outside with a slipped release bight!
  const a = 2.10, pitch = 0.24;
  return join(
    line([[4.8, 0, Pw], [0, 0, Pw]], 0.035),
    coil(stake, [{ phi: 0, t: 0 }, { phi: -180, t: 0 }], { R: Pw, step: 5 }),
    line([
      [0, 0, -Pw], [0.75, 0, -Pw], [1.4, -0.26, -Pw * 0.6],
      [a - 0.08, -0.56, 0.10], [a, -0.56, Pw + Rh], [a, 0, Pw + Rh],
    ], 0.035),
    // Three gripping coils wrapping toward the stake, then crossing diagonally outside to lock the slipped bight!
    coil(sp, [
      { phi: 0, t: a },
      { phi: 360, t: a - pitch },
      { phi: 720, t: a - 2 * pitch },
      { phi: 1020, t: a - 2.8 * pitch },
      // Cross back outside over all three coils (+0.28 lift) to x = a + 0.44
      { phi: 1060, t: a - 1.5 * pitch, lift: 0.28 },
      { phi: 1100, t: a + 0.34, lift: 0.26 },
      { phi: 1140, t: a + 0.48 },
      { phi: 1360, t: a + 0.48 },
      { phi: 1430, t: a + 0.24 },
    ], { R: Rh, step: 6 }),
    // Quick-release slipped bight poked up under the outer crossing, tail exiting cleanly down-right!
    line([
      [a + 0.24, Rh * Math.sin((1430 * Math.PI) / 180), Pw + Rh * Math.cos((1430 * Math.PI) / 180)],
      [a + 0.22, 0.36, Pw + Rh],
      [a + 0.28, 0.82, Pw + Rh],
      [a + 0.68, 0.88, Pw + Rh],
      [a + 0.88, 0.52, Pw + Rh],
      [a + 0.78, 0.06, Pw + Rh],
      [a + 1.06, -0.44, Pw + 0.12],
      [a + 1.56, -0.56, Pw + 0.06],
    ], 0.035),
  );
}

export const farrimond = {
  id: 'farrimond',
  name: 'Farrimond friction hitch',
  aka: 'Quick-release tarp hitch',
  family: 'Hitches',
  set: 'camping',
  use: 'An adjustable, quick-release replacement for the taut-line hitch on tarp guy lines and tent pegs. Slide it to tighten the line, then spill the entire hitch with one tug on the tail when breaking camp.',
  radius: r,
  objects: [cylinder({ name: 'stake', axis: 'y', radius: P, from: -1.2, to: 0.9, color: '#8a6a48' })],
  camera: { position: [1.5, 1.1, 6.8], target: [1.0, 0.05, 0] },
  view: { clipX: [-0.5, 3.8], clipY: [-1.1, 1.2] },
  tier: { yaw: -0.20, pitch: 0.30, note: 'Kneeling beside the tent stake, sliding the three-coil friction hitch along the guy line.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => [x + 0.42 * smoothstep(0.38, 0.54, i / n), y, z])];
    },
    pulls: [{ at: 0.14, dir: [1, 0, 0], text: 'Load' }, { at: 0.65, dir: [1, 0, 0], text: 'Slide' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'round', what: 'stake' },
    { at: 0.62, word: '3× coils', what: 'toward stake' },
    { at: 0.80, word: 'cross outside', what: 'all 3 coils' },
    { at: 0.92, word: 'slipped bight', what: 'quick release' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.26, working: true }],
  parts: [
    part('standing', 'Guy line', 'Runs from the tarp corner to the stake.', [0, 0, 0.30]),
    part('loop', 'Stake loop', 'Adjustable loop round the tent stake.', [0, 0.30, 0.52]),
    part('loop2', 'Three gripping coils', 'Wrapped toward the stake to provide smooth sliding friction.', [0, 0.52, 0.76]),
    part('riding', 'Outside lock & bight', 'Crosses outside the coils and holds the quick-release draw-loop.', [0, 0.76, 0.92]),
    part('working', 'Release tail', 'One sharp tug spills the whole guy-line hitch instantly.', [0, 0.92, 1]),
  ],
  intro: 'Wrap the guy line round the stake, lay three gripping coils toward the stake, and lock outside with a quick-release bight.',
  steps: [
    { to: 0.52, text: 'Pass the line round the stake and bring it back to the standing guy line.' },
    { to: 0.76, text: 'Wrap three parallel friction coils around the standing line moving toward the stake.' },
    { to: 0.88, text: 'Cross back over all three coils to the outside of the loop.' },
    { to: 1, text: 'Tuck a folded quick-release bight under the outer wrap and leave the release tail free.' },
    { to: 1.12, snug: true, text: 'Slide the hitch away from the stake to tighten the tarp line; tug the tail to release.' },
  ],
  check: 'Three neat friction coils inside the loop backed by a slipped release loop outside.',
};
