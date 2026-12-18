import { arc } from './shapes.mjs';
import { part } from './parts.mjs';

// Honda knot (bowstring loop): forms a small, rigid, perfectly round eye at the end of a lasso or lariat
// so the main line slides freely through it without collapsing the eye.

const path = [
  // Standing part enters from the left -> forms an overhand bight around the circular eye
  [-3.8, 0], [-2.2, 0], [-1.15, 0.02], [-0.30, 0.04],
  // Sweeps up and around the stiff circular honda eye (centred at [+1.35, +0.15])
  [0.45, 0.55],
  ...arc(1.35, 0.15, 0.92, Math.PI * 0.72, -Math.PI * 0.72, 14),
  [0.45, -0.48], [-0.25, -0.82], [-0.88, -0.24],
  // Collars back over the standing part and passes around the neck into the locking overhand stopper!
  [-0.86, 0.42], [-0.32, 0.88], [0.32, 0.76], [0.46, 0.18],
  [0.10, -0.26], [-0.46, -0.18], [-0.56, 0.36], [-0.18, 0.64], [0.16, 1.24], [0.16, 1.85],
];

export const honda = {
  id: 'honda',
  name: 'Honda knot',
  aka: 'Lasso eye / bowstring loop',
  family: 'Loops',
  set: 'scouting',
  use: 'Tying a stiff, round eye at the end of a lariat, lasso or running noose so the rope runs cleanly through it without the eye flattening under pull.',
  radius: 0.072,
  lift: { h: 0.118, w0: 0.055, w1: 0.25, step: 0.015 },
  camera: { position: [0.1, 0.2, 7.2], target: [0.1, 0.2, 0] },
  view: { clipX: [-2.8, 2.8], clipY: [-1.4, 2.1] },
  tier: { pitch: -0.68, note: 'Holding the stiff circular eye to your right while seating the collar around the neck.' },
  snug: {
    center: [-0.20, 0.20], scale: [0.84, 0.82], aspect: [1.3, 1.2], r: [1.4, 3.0], lift: { h: 0.132, w0: 0.055, w1: 0.24 },
    pulls: [{ at: 0.10, dir: [-1, 0], text: 'Pull' }, { at: 0.38, dir: [1, 0], text: 'Eye' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.38, word: 'shape', what: 'round honda eye' },
    { at: 0.66, word: 'collar over', what: 'standing part' },
    { at: 0.86, word: 'tuck through', what: 'collar neck' },
  ],
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOUOU', start: 0.16, working: true }],
  parts: [
    part('standing', 'Standing part', 'Enters from the left.', [0, 0, 0.18]),
    part('loop', 'Honda eye', 'Stiff, circular eye that stays open for a running line.', [0, 0.18, 0.56]),
    part('riding', 'Locking collar', 'Wraps the standing neck to keep the eye round.', [0, 0.56, 0.82]),
    part('working', 'Stopper tail', 'Tucks through the collar and finishes with a stopper.', [0, 0.82, 1]),
  ],
  intro: 'Form a small round eye on the right and lock its neck with a tight collar and stopper tail.',
  steps: [
    { to: 0.56, text: 'Sweep out the small, circular honda eye on the right.' },
    { to: 0.82, text: 'Bring the end back over the standing part to wrap a firm collar round the neck.' },
    { to: 1, text: 'Tuck the tail up through the collar so it locks perpendicular to the eye.' },
    { to: 1.12, snug: true, text: 'Pull the standing part while shaping the eye round so it holds a crisp circle.' },
  ],
  check: 'A rigid, circular eye aligned with the standing part, locked cleanly by a snug neck collar.',
};
