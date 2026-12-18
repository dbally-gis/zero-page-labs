import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Cleat hitch: securing a dock line or halyard to a two-horn marine cleat.
// Round the base of the cleat, figure-eight across both horns, and lock with a final underhand half hitch.
// Cleat horn bar runs along x (y = +0.25), base stem sits along y (x = 0, y ∈ [-0.55, +0.25]).

const r = 0.068;
const Rbar = 0.16;         // cleat horn cylinder radius
const Rbase = 0.18;        // cleat base post radius
const Rw = Rbar + r + 0.012;
const Rb = Rbase + r + 0.014;
const stem = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };

function build() {
  // Standing line comes from bottom-left to the cleat base, takes a full base wrap around the stem (y = -0.22),
  // crosses diagonally OVER the top of the horn bar from left-front (-0.85) to right-back (+0.85),
  // wraps under the right horn, crosses diagonally OVER top from right-front (+0.85) to left-back (-0.85),
  // wraps under the left horn, and locks with an inverted half-hitch tucked under the final cross!
  return join(
    // Dock line coming in from bottom-left to the lower cleat base
    line([[-2.8, -1.25, Rb + 0.02], [-1.35, -0.68, Rb + 0.02], [-0.45, -0.46, Rb], [0, -0.44, Rb]], 0.035),
    // Base turn around the cleat stem (rising cleanly from y = -0.44 to y = -0.18 so it clears entry!)
    coil(stem, [
      { phi: 0, t: -0.44 },
      { phi: 180, t: -0.34 },
      { phi: 320, t: -0.18 },
    ], { R: Rb, step: 6 }),
    // Figure-eight pass 1: up across the left horn (front -> top -> right horn back -> under right horn)
    line([
      [Rb * Math.sin((320 * Math.PI) / 180), -0.18, Rb * Math.cos((320 * Math.PI) / 180)],
      [-0.78, -0.06, Rw + 0.14],
      [-0.92, 0.25 + Rw + 0.08, 0.12],
      [0.0, 0.25 + Rw + 0.10, 0.04],
      [0.92, 0.25 + Rw + 0.08, -0.10],
      [0.96, 0.25, -Rw - 0.12],
      // Under the right horn from back to front!
      [0.86, 0.25 - Rw - 0.08, -0.06],
      [0.86, 0.25 - Rw - 0.08, Rw + 0.12],
      [0.86, 0.25 + 0.06, Rw + 0.16],
      // Figure-eight pass 2: diagonally back OVER pass 1 (lift +0.28) from right-front to left-back!
      [0.0, 0.25 + Rw + 0.30, 0.04],
      [-0.92, 0.25 + Rw + 0.24, -0.14],
      [-0.98, 0.25, -Rw - 0.16],
      // Under the left horn and finish with the locking half-hitch tucked cleanly across the top!
      [-0.86, 0.25 - Rw - 0.18, 0.22],
      [-0.50, -0.32, Rw + 0.44],
      [0.52, -0.22, Rw + 0.44],
      [0.72, 0.25 + Rw + 0.26, 0.38],
      [0.54, 0.25 + Rw + 0.42, -0.26],
      [0.36, -0.22, -Rw - 0.26],
      [0.92, -0.82, -0.16],
    ], 0.035),
  );
}

export const cleathitch = {
  id: 'cleathitch',
  name: 'Cleat hitch',
  aka: 'Dock cleat hitch',
  family: 'Hitches',
  set: 'naval',
  use: 'Making fast a dock line, halyard or sheet to a two-horn marine cleat. One base turn, one figure-eight across the horns, and one locking half hitch hold heavy surges and release instantly.',
  radius: r,
  objects: [
    cylinder({ name: 'cleat horns', axis: 'x', center: [0, 0.25, 0], radius: Rbar, from: -1.35, to: 1.35, color: '#767b80' }),
    cylinder({ name: 'cleat base', axis: 'y', center: [0, 0, 0], radius: Rbase, from: -0.65, to: 0.25, color: '#767b80' }),
  ],
  camera: { position: [0.4, 1.3, 6.2], target: [0, 0.05, 0] },
  view: { clipX: [-2.1, 1.8], clipY: [-1.2, 1.1] },
  tier: { yaw: -0.10, pitch: 0.52, note: 'Looking down onto the dock cleat from above as you lay the figure-eight.' },
  snug: {
    transform: ([pts]) => {
      const n = pts.length - 1;
      return [pts.map(([x, y, z], i) => {
        const w = smoothstep(0.90, 0.96, i / n);
        return [x + 0.10 * w, y - 0.10 * w, z];
      })];
    },
    pulls: [{ at: 0.10, dir: [-0.9, -0.4, 0], text: 'Load' }, { at: 0.96, dir: [0.7, -0.7, 0], text: 'Lock' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.30, word: 'round', what: 'cleat base' },
    { at: 0.52, word: 'figure-8', what: 'over right horn' },
    { at: 0.72, word: 'figure-8', what: 'over left horn' },
    { at: 0.88, word: 'locking hitch', what: 'over horn' },
  ],
  strands: [{ id: 'line', path3D: build(), color: 'white', start: 0.18, working: true }],
  parts: [
    part('standing', 'Dock line', 'Takes the strain from the boat or sail.', [0, 0, 0.20]),
    part('loop', 'Base turn', 'Wraps the cleat stem first to absorb the load.', [0, 0.20, 0.42]),
    part('loop2', 'Figure-eight', 'Crosses diagonally across the top of both horns.', [0, 0.42, 0.78]),
    part('working', 'Locking half hitch', 'Inverted half hitch over the final horn locks the line against surges.', [0, 0.78, 1]),
  ],
  intro: 'Take a base turn around the cleat stem first, then lay a figure-eight across the horns and finish with a locking hitch.',
  steps: [
    { to: 0.42, text: 'Take the line around the base of the cleat beneath the horns.' },
    { to: 0.62, text: 'Cross diagonally over the top and pass under the far (right) horn.' },
    { to: 0.78, text: 'Cross back diagonally over the top and under the near (left) horn to complete the figure-eight.' },
    { to: 1, text: 'Make one inverted locking half hitch over the right horn so the tail exits cleanly.' },
    { to: 1.12, snug: true, text: 'Pull the working tail snug so the locking turn seats flat across the figure-eight.' },
  ],
  check: 'One clean base turn, one crisp X across the cleat top, and a single locking hitch with the tail lying parallel to the last cross.',
};
