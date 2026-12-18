import { join, line, ring, smoothstep, torusWrap } from './coil.mjs';
import { part } from './parts.mjs';

// Munter hitch (Italian hitch / HMS): reversible dynamic friction hitch on a carabiner
// for belaying and rappelling without a belay device.

const r = 0.070;
const major = 0.56;
const tube = 0.085;
const ringC = [0, 0.35, 0];
const Rw = tube + r + 0.015;

function build() {
  // Carabiner ring sits in x-y plane centred at [0, 0.35, 0].
  // Rope comes up from the left (load strand), wraps around the left-bottom rim through the carabiner,
  // crosses OVER itself inside/across the front of the carabiner (the Munter friction crossing!),
  // wraps around the right-bottom rim through the carabiner, and exits downward on the right (brake strand)!
  const leftWrap = torusWrap(ringC, major, Rw, [
    { alpha: -148, beta: 90 },
    { alpha: -135, beta: 180 },
    { alpha: -120, beta: 270 },
    { alpha: -108, beta: 360, lift: 0.14 },
  ], 5);
  const rightWrap = torusWrap(ringC, major, Rw, [
    { alpha: -32, beta: 90, lift: 0.14 },
    { alpha: -46, beta: 180 },
    { alpha: -60, beta: 270 },
  ], 5);
  const l0 = leftWrap[0], lEnd = leftWrap.at(-1);
  const r0 = rightWrap[0], rEnd = rightWrap.at(-1);
  return join(
    // Load strand entering from bottom-left
    line([[-0.95, -2.0, Rw + 0.02], [-0.72, -1.10, Rw + 0.02], l0], 0.035),
    leftWrap,
    // Iconic Munter crossing: curves up-right IN FRONT of the bottom bar and crosses OVER the incoming leg!
    line([
      lEnd,
      [0.34, -0.42, Rw + 0.24],
      [0.52, -0.10, Rw + 0.22],
      r0,
    ], 0.035),
    rightWrap,
    // Brake strand exiting cleanly down-right behind/beside the load strand
    line([rEnd, [0.24, -0.62, -Rw - 0.10], [0.68, -1.15, -0.06], [0.95, -2.0, 0]], 0.035),
  );
}

export const munter = {
  id: 'munter',
  name: 'Munter hitch',
  aka: 'Italian hitch / HMS',
  family: 'Hitches',
  set: 'climbing',
  use: 'Emergency belaying, lowering or rappelling directly off a pear-shaped locking carabiner when you do not have a belay device. Flips cleanly between taking in and paying out.',
  radius: r,
  objects: [ring({ name: 'carabiner', center: ringC, major, tube, axis: 'z', color: '#767b80' })],
  camera: { position: [0.3, 0.2, 6.4], target: [0, -0.25, 0] },
  view: { clipX: [-1.5, 1.5], clipY: [-1.9, 1.2] },
  tier: { yaw: -0.12, pitch: 0.20, note: 'Facing the locking carabiner on your harness, load strand left and brake strand right.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x * 0.90, y < -0.5 ? y - 0.14 : y, z])],
    pulls: [{ at: 0.06, dir: [-0.2, -1, 0], text: 'Load' }, { at: 0.94, dir: [0.2, -1, 0], text: 'Brake' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.28, word: 'through', what: 'carabiner' },
    { at: 0.50, word: 'cross over', what: 'load strand' },
    { at: 0.72, word: 'back through', what: 'carabiner' },
  ],
  strands: [{ id: 'rope', path3D: build(), color: 'white', start: 0.16, working: true }],
  parts: [
    part('standing', 'Load strand', 'Runs up to the climber or anchor load.', [0, 0, 0.22]),
    part('loop', 'First carabiner pass', 'Enters the carabiner and wraps around its lower basket.', [0, 0.22, 0.44]),
    part('riding', 'Friction crossing', 'Crosses across the front to pinch the rope as it feeds.', [0, 0.44, 0.62]),
    part('loop2', 'Second carabiner pass', 'Passes back through the carabiner to create the reversible bite.', [0, 0.62, 0.80]),
    part('working', 'Brake strand', 'Held in your brake hand; flips the hitch to lower or belay.', [0, 0.80, 1]),
  ],
  intro: 'Clip a wide locking carabiner (HMS) and form two opposing loops inside it.',
  steps: [
    { to: 0.44, text: 'Pass the rope through the carabiner from front to back and round the bottom bar.' },
    { to: 0.62, text: 'Bring the rope up across the front to form the friction crossing.' },
    { to: 0.80, text: 'Pass the rope back through the carabiner in the opposite direction.' },
    { to: 1, text: 'Lead the brake strand out the bottom alongside the load strand.' },
    { to: 1.12, snug: true, text: 'Pull both strands downward and verify the hitch flips smoothly without jamming.' },
  ],
  check: 'Rope rubs against itself cleanly inside the carabiner basket and flips smoothly when you reverse pull direction.',
};
