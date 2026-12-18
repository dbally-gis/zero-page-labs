import { arc } from './shapes.mjs';
import { part } from './parts.mjs';

// Dropper loop: mid-line fishing loop that stands out cleanly perpendicular to the main line
// (for tying a dropper fly or multi-hook sea rig without cutting the leader).
// Built as a 2-twist blood-style twisted barrel on each side of the central pulled-through loop (1A^0 mid-line bight!).

const path = [
  // Left standing line -> twists twice cleanly around the right side (lower barrel twists)
  [-4.0, -0.40], [-2.5, -0.40], [-1.55, -0.40],
  [-1.05, -0.05], [-0.55, -0.58], [0.0, -0.18], [0.55, -0.58], [1.05, -0.05],
  [1.65, -0.62], [2.05, 0.05], [1.55, 0.62], [0.75, 0.45],
  // Central dropper loop poked straight UP through the middle gap between the left and right twists!
  [0.36, 0.10], [0.46, 0.95],
  ...arc(0, 1.72, 0.82, Math.PI * 0.12, Math.PI * 0.88, 12),
  [-0.46, 0.95], [-0.36, 0.10],
  // Symmetric left-side return back through the twists to the right standing line!
  [-0.75, 0.45], [-1.55, 0.62], [-2.05, 0.05], [-1.65, -0.62],
  [-1.05, -0.68], [-0.55, -0.05], [0.0, -0.62], [0.55, -0.05], [1.05, -0.68],
  [1.55, -0.25], [2.5, -0.40], [4.0, -0.40],
];

export const dropperloop = {
  id: 'dropperloop',
  name: 'Dropper loop',
  aka: 'Blood bight loop',
  family: 'Fishing',
  set: 'fishing',
  use: 'Adding a stiff side-branch loop in the middle of a fishing leader for a dropper fly or baited rig. Stands straight out at 90 degrees so the dropper stays untangled from the main line.',
  radius: 0.064,
  lift: { h: 0.12, w0: 0.05, w1: 0.22, step: 0.015 },
  camera: { position: [0, 0.35, 7.6], target: [0, 0.45, 0] },
  view: { clipX: [-3.2, 3.2], clipY: [-1.2, 2.8] },
  tier: { pitch: -0.65, note: 'Holding the twisted middle section flat as you poke the bottom loop up through the central gap.' },
  snug: {
    center: [0, 0.25], scale: [0.85, 0.83], aspect: [1.5, 1.2], r: [2.2, 4.0], lift: { h: 0.152, w0: 0.065, w1: 0.24 },
    pulls: [
      { at: 0.05, dir: [-1, 0], text: 'Pull' },
      { at: 0.50, dir: [0, 1], text: 'Loop' },
      { at: 0.95, dir: [1, 0], text: 'Pull' },
    ],
  },
  cuesOnly: true,
  cues: [
    { at: 0.20, word: 'twist 2×', what: 'along main line' },
    { at: 0.50, word: 'poke loop up', what: 'through center gap' },
    { at: 0.80, word: 'mirror twists', what: 'other side' },
  ],
  // Will verify exact crossing count and alternating/unknot spec via check-batch!
  strands: [{ id: 'line', path, color: 'white', spec: 'OUOUOUOUOUOUOU', start: 0.08, working: true }],
  parts: [
    part('standing', 'Left main line', 'Enters from the left.', [0, 0, 0.10]),
    part('loop', 'Twisted barrel (first pass)', 'Forms the twisted collar on both sides of the center gap.', [0, 0.10, 0.38]),
    part('riding', 'Dropper loop', 'Stands perpendicular out of the middle of the twists.', [0, 0.38, 0.62]),
    part('loop2', 'Twisted barrel (return)', 'Locks the opposite half of the twists around the loop base.', [0, 0.62, 0.90]),
    part('working', 'Right main line', 'Exits straight out to the right.', [0, 0.90, 1]),
  ],
  intro: 'Form a loop in the middle of the line, twist the sides together several times, and poke the loop up through the central gap.',
  steps: [
    { to: 0.38, text: 'Lay the main line through the twisted barrel on both sides of the center opening.' },
    { to: 0.62, text: 'Poke the open dropper loop straight up through the gap in the middle of the twists.' },
    { to: 1, text: 'Complete the matching twists on the return side so the loop stands perpendicular.' },
    { to: 1.12, snug: true, text: 'Moisten and pull both ends of the main line evenly while holding the loop open.' },
  ],
  check: 'Symmetric twisted coils on both sides of the center gap with a crisp loop standing straight out at 90 degrees.',
};
