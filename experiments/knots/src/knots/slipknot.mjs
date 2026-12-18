import { part } from './parts.mjs';

// Slip knot (slipped overhand): an overhand knot whose working end is tucked as a bight,
// forming a quick-release running loop. Pull the working tail and the knot vanishes completely.

const arc = (cx, cy, r, a0, a1, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const path = [
  // Standing part enters from the left
  [-3.6, 0], [-1.8, 0], [-0.55, 0.04],
  // Overhand loop up and back to the left, crossing under the standing part
  [0.92, 0.16], [1.66, 0.88], [0.92, 1.72], [-0.10, 1.84], [-0.82, 1.38],
  [-0.88, 0.64], [-0.50, -0.04], [-0.16, -0.66], [0.36, -0.82],
  // Bight enters up through the overhand loop (upper leg of the running bight)
  [0.54, -0.24], [0.40, 0.42], [0.46, 1.14], [1.34, 1.26], [2.35, 1.26],
  // Running bight U-turn on the right
  ...arc(2.35, 0.90, 0.36, Math.PI / 2, -Math.PI / 2, 10).slice(1, -1),
  // Lower leg of the bight returns parallel through the loop (U under right loop arc, O over bottom rise)
  [2.35, 0.62], [1.44, 0.62], [0.86, 0.56], [0.84, 0.02], [0.88, -0.78],
  [1.36, -1.36], [2.4, -1.52],
];

export const slipknot = {
  id: 'slipknot',
  name: 'Slip knot',
  aka: 'Slipped overhand / running knot',
  family: 'Loops',
  set: 'scouting',
  use: 'A quick temporary loop that slides shut around an object and spills open completely with one pull on the working tail. Useful for starting knitting, bundling light gear, or a temporary stopper.',
  radius: 0.082,
  lift: { h: 0.132, w0: 0.085, w1: 0.34, step: 0.015 },
  camera: { position: [0.1, 0.2, 6.6], target: [0.1, 0.1, 0] },
  view: { clipX: [-2.6, 3.0], clipY: [-1.8, 2.0] },
  tier: { pitch: -0.68, note: 'Looking down into the overhand loop as you push the bight through to the right.' },
  snug: {
    center: [0.35, 0.40], scale: [0.84, 0.82], aspect: [1.3, 1.1], r: [1.2, 2.8], lift: { h: 0.146, w0: 0.085, w1: 0.32 },
    pulls: [{ at: 0.11, dir: [-1, 0], text: 'Pull' }, { at: 0.66, dir: [1, 0], text: 'Loop' }],
  },
  // 5 crossings (10 encounters): standing O, bottom rise U twice (bight legs), right loop O twice (bight legs),
  // loop descent U, upper bight O then U, lower bight U then O -> topologically the unknot (spills cleanly)!
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUUOOUOUUO', start: 0.22, working: true }],
  parts: [
    part('standing', 'Standing part', 'Enters from the left; pull to tighten the running loop.', [0, 0, 0.23]),
    part('loop', 'Overhand loop', 'Forms the collar that grips the slipped bight.', [0, 0.23, 0.48]),
    part('riding', 'Slip bight', 'A bight pushed through the loop; slides closed on the standing part.', [0, 0.48, 0.80]),
    part('working', 'Release tail', 'Pull this free end to spill the whole knot away.', [0, 0.80, 1]),
  ],
  intro: 'Start just like an overhand knot, with the standing part coming from the left.',
  steps: [
    { to: 0.38, text: 'Bring the rope round in a loop, up and back to the left.' },
    { to: 0.48, text: 'Pass it under the standing part.' },
    { to: 0.72, text: 'Fold a bight and push it up through the loop instead of pulling the bare end all the way out.' },
    { to: 1, text: 'Bring the release tail back down out of the loop so the bight stays protruding to the right.' },
    { to: 1.12, snug: true, text: 'Pull the standing part and the bight to snug the collar; tug the tail anytime to release.' },
  ],
  check: 'An overhand collar holding a folded bight on the right, with the free tail exiting back out the bottom.',
};
