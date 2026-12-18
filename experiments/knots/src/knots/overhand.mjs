import { part } from './parts.mjs';

// Overhand knot: the simplest stopper, and the first half of many other knots.
// Rope runs left to right: a loop over the standing part, then the end up through it.
const path = [
  [-3.6, 0], [-1.6, 0], [-0.4, 0.04], [0.55, 0.22], [1.05, 0.75], [0.7, 1.35], [0, 1.55], [-0.6, 1.25],
  [-0.72, 0.6], [-0.42, -0.02], [-0.12, -0.52], [0.4, -0.66], [0.62, -0.25], [0.45, 0.3], [0.38, 0.78],
  [0.95, 0.9], [1.9, 0.95], [3.6, 0.95],
];

export const overhand = {
  id: 'overhand',
  name: 'Overhand knot',
  aka: 'Thumb knot',
  family: 'Stoppers',
  set: 'scouting',
  use: 'Stops a rope end pulling through a hole or a block, and stops it fraying. It jams hard under load, which is why scouts learn the figure-eight next.',
  radius: 0.085,
  lift: { h: 0.095, w0: 0.06, w1: 0.4, step: 0.015 },
  camera: { position: [0, 0.3, 6.4], target: [0, 0, 0] },
  view: { clipX: [-2.4, 2.4] },
  tier: { pitch: -0.68, note: 'As you hold it: looking down into the loop with the ends to each side.' },
  snug: {
    center: [0.25, 0.45], scale: [0.76, 0.72], aspect: [1.3, 1], r: [0.95, 2.4], lift: { h: 0.1, w0: 0.05, w1: 0.36 },
    pulls: [{ at: 0.16, dir: [-1, 0], text: 'Pull' }, { at: 0.87, dir: [1, 0], text: 'Pull' }],
  },
  strands: [{ id: 'rope', path, color: 'white', spec: 'OUOUOU', start: 0.3, working: true }],
  parts: [
    part('standing', 'Standing part', 'The long part of the rope, which takes the load.', [0, 0, 0.31]),
    part('loop', 'Loop', 'Made by passing the rope under its standing part.', [0, 0.31, 0.62]),
    part('working', 'Working end', 'Goes up through the loop and out.', [0, 0.62, 1]),
  ],
  intro: 'The standing part comes in from the left.',
  steps: [
    { to: 0.5, text: 'Bring the rope round in a loop, up and back to the left.' },
    { to: 0.62, text: 'Pass it under the standing part.' },
    { to: 1, text: 'Bring the end back over the standing part and out through the loop.' },
    { to: 1.12, snug: true, text: 'Pull both ends to close the knot.' },
  ],
  check: 'One loop, with the end passing through it once. Three crossings, alternating over and under.',
};
