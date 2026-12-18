import { arc } from './shapes.mjs';
import { part } from './parts.mjs';

// Perfection loop (angler's loop): the compact, straight-hanging fixed loop
// favored by fly fishers for leader butt loops and loop-to-loop connections.

const path = [
  // Standing part enters from the left
  [-3.8, 0], [-2.1, 0], [-1.05, 0.02],
  // Back loop (loop 1): goes behind/under the standing part, up and round clockwise
  [-0.25, 0.08], [0.42, 0.48], [0.58, 1.15], [0.02, 1.62], [-0.72, 1.38], [-0.90, 0.72],
  // Crosses IN FRONT of standing part at (-0.65, 0.04) into the front loop (loop 2 -> becomes the main hanging loop!)
  [-0.62, -0.02], [-0.20, -0.68], [0.60, -0.78], [1.45, -0.62],
  // Main loop extending cleanly straight out to the right!
  ...arc(1.95, 0.06, 0.84, -Math.PI * 0.62, Math.PI * 0.62, 12),
  // Upper leg of main loop returns left, passing THROUGH loop 1 and collared by the tag wrap!
  [1.45, 0.78], [0.60, 0.76], [-0.08, 0.66], [-0.28, 0.44],
  // Collar pass around the neck (between loop 1 and loop 2) -> tag exits straight up perpendicular!
  [-0.24, -0.18], [0.06, -0.44], [0.56, -0.26], [0.92, 0.28], [0.92, 0.98], [0.92, 1.65],
];

export const perfection = {
  id: 'perfection',
  name: 'Perfection loop',
  aka: 'Angler’s loop',
  family: 'Fishing',
  set: 'fishing',
  use: 'Tying a small, slim fixed loop at the end of a fly-fishing leader or tippet. Hangs dead-straight in line with the standing line and slips cleanly through rod guides.',
  radius: 0.072,
  lift: { h: 0.115, w0: 0.055, w1: 0.26, step: 0.015 },
  camera: { position: [0.1, 0.3, 7.2], target: [0.1, 0.25, 0] },
  view: { clipX: [-2.8, 3.2], clipY: [-1.4, 2.1] },
  tier: { pitch: -0.68, note: 'Holding the back loop open in your left fingers while pulling the front loop through it.' },
  snug: {
    center: [0.05, 0.30], scale: [0.82, 0.80], aspect: [1.4, 1.2], r: [1.4, 3.0], lift: { h: 0.128, w0: 0.055, w1: 0.25 },
    pulls: [{ at: 0.10, dir: [-1, 0], text: 'Pull' }, { at: 0.56, dir: [1, 0], text: 'Loop' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'over', what: 'standing part (loop 1)' },
    { at: 0.56, word: 'open', what: 'main hanging loop' },
    { at: 0.76, word: 'collar between', what: 'both loops' },
    { at: 0.92, word: 'tag exits', what: 'perpendicular' },
  ],
  strands: [{ id: 'line', path, color: 'white', spec: 'OUOUOUOU', start: 0.16, working: true }],
  parts: [
    part('standing', 'Standing line', 'Enters from the left, aligned straight with the loop.', [0, 0, 0.18]),
    part('loop', 'Back loop', 'First loop formed behind the standing line.', [0, 0.18, 0.40]),
    part('loop2', 'Main hanging loop', 'Pulled through the back loop so it hangs dead straight.', [0, 0.40, 0.72]),
    part('working', 'Collar & tag end', 'Wraps between the loops and exits cleanly at 90 degrees.', [0, 0.72, 1]),
  ],
  intro: 'Form a back loop, lay a second loop in front of it, wrap the tag between them, and pull the second loop through.',
  steps: [
    { to: 0.40, text: 'Make a first loop crossing in front of the standing line.' },
    { to: 0.72, text: 'Form the second (main) loop extending straight out to the right.' },
    { to: 0.86, text: 'Pass the line between the two loops to form the locking collar.' },
    { to: 1, text: 'Bring the tag end out perpendicular to the knot neck.' },
    { to: 1.12, snug: true, text: 'Moisten and pull the standing line and main loop so the knot seats slim and straight.' },
  ],
  check: 'A compact, slim loop hanging directly in line with the standing line, with the trimmed tag exiting neatly at 90 degrees.',
};
