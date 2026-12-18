import { part } from './parts.mjs';

// Double overhand stopper: an overhand knot with one extra tuck through the loop (5 alternating crossings).
// Bulkier than a plain overhand and forms the basis of the strangle and double fisherman's knots.

const path = [
  [-3.8, 0], [-1.9, 0], [-0.85, 0.02], [0.65, 0.14], [1.45, 0.82], [0.95, 1.72], [-0.15, 1.88], [-0.98, 1.46],
  [-1.08, 0.68], [-0.72, -0.04], [-0.45, -0.82], [0.10, -0.92],
  // First tuck up through the loop (stays cleanly left of the second tuck!)
  [0.24, -0.26], [0.16, 0.56], [0.12, 1.18], [-0.26, 1.38], [-0.52, 1.02], [-0.48, 0.42],
  // Crosses under standing part at x ≈ -0.18, curves below first tuck to second tuck on the right!
  [-0.14, -0.22], [0.46, -0.68], [0.92, -0.46], [0.92, 0.26], [0.88, 0.98], [1.48, 1.18], [2.4, 1.22], [3.8, 1.22],
];

export const doubleoverhand = {
  id: 'doubleoverhand',
  name: 'Double overhand knot',
  aka: 'Blood stopper / barrel knot',
  family: 'Stoppers',
  set: 'climbing',
  use: 'A bulky stopper at the end of a climbing or rappel line that stays larger than a plain overhand, and the building block of the double fisherman’s bend.',
  radius: 0.076,
  lift: { h: 0.11, w0: 0.05, w1: 0.26, step: 0.015 },
  camera: { position: [0.1, 0.4, 6.8], target: [0.1, 0.4, 0] },
  view: { clipX: [-2.6, 2.8], clipY: [-1.2, 2.1] },
  tier: { pitch: -0.68, note: 'Holding the loop open in front of you as you tuck the end through twice.' },
  snug: {
    center: [0.25, 0.45], scale: [0.82, 0.80], aspect: [1.3, 1.1], r: [1.3, 2.8], lift: { h: 0.142, w0: 0.07, w1: 0.26 },
    pulls: [{ at: 0.12, dir: [-1, 0], text: 'Pull' }, { at: 0.89, dir: [1, 0], text: 'Pull' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.36, word: 'under', what: 'standing part' },
    { at: 0.52, word: 'first tuck', what: 'through loop' },
    { at: 0.78, word: 'second tuck', what: 'through loop' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOUOUOUOU', start: 0.20, working: true }],
  parts: [
    part('standing', 'Standing part', 'Enters from the left.', [0, 0, 0.22]),
    part('loop', 'Overhand loop', 'Formed by crossing under the standing part.', [0, 0.22, 0.44]),
    part('loop2', 'First tuck', 'Passes up through the loop like a plain overhand.', [0, 0.44, 0.68]),
    part('working', 'Second tuck & end', 'Goes round and up through the loop a second time to build the barrel.', [0, 0.68, 1]),
  ],
  intro: 'Start just like a plain overhand knot, then tuck the working end through the loop a second time.',
  steps: [
    { to: 0.44, text: 'Make a loop up and back, passing under the standing part.' },
    { to: 0.68, text: 'Bring the end up through the loop once (this much is a plain overhand).' },
    { to: 1, text: 'Take the end back round and up through the loop a second time.' },
    { to: 1.12, snug: true, text: 'Pull both ends so the two turns roll neatly into a compact barrel.' },
  ],
  check: 'Two parallel barrel turns with an X crossing on the back, bulkier than a single overhand.',
};
