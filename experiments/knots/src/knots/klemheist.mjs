import { coil, cylinder, join, line, smoothstep } from './coil.mjs';
import { part } from './parts.mjs';

// Klemheist hitch: directional 4-wrap climbing/arborist friction hitch tied with a sling or cord
// around a vertical main line. Slides upward easily and bites hard under downward load.

const R = 0.24;
const r = 0.058;
const Rw = R + r + 0.012;
const lineAx = { origin: [0, 0, 0], dir: [0, 1, 0], n0: [0, 0, 1], n90: [1, 0, 0] };

function build() {
  const pitch = 0.20;
  // Four upward helical wraps on the vertical main rope from y = -0.35 to y = +0.45,
  // then the top bight comes straight down in front and passes through the bottom loop!
  return join(
    // Bottom loop entering from below
    line([[-0.16, -1.9, Rw + 0.04], [-0.16, -1.05, Rw + 0.04], [-0.12, -0.58, Rw + 0.02], [0, -0.35, Rw]], 0.035),
    // Four upward wraps around the vertical climbing rope
    coil(lineAx, [
      { phi: 0, t: -0.35 },
      { phi: 360, t: -0.35 + pitch },
      { phi: 720, t: -0.35 + 2 * pitch },
      { phi: 1080, t: -0.35 + 3 * pitch },
      { phi: 1440, t: -0.35 + 4 * pitch },
    ], { R: Rw, step: 6 }),
    // Top bight sweeps out in front (+z = Rw + 0.24) and drops straight down across all 4 wraps
    // to exit cleanly through the bottom loop!
    line([
      [0, -0.35 + 4 * pitch, Rw],
      [0.24, -0.35 + 4 * pitch + 0.14, Rw + 0.22],
      [0.28, 0.15, Rw + 0.26],
      [0.20, -0.62, Rw + 0.24],
      [0.06, -0.96, Rw + 0.22],
      [0.14, -1.35, Rw + 0.04],
      [0.18, -1.9, Rw + 0.04],
    ], 0.035),
  );
}

export const klemheist = {
  id: 'klemheist',
  name: 'Klemheist hitch',
  aka: 'Machard / French Prusik',
  family: 'Hitches',
  set: 'climbing',
  use: 'A one-way climbing and arborist friction hitch that works with flat webbing slings as well as cord. Easy to slide upward with one hand and grips hard under downward load.',
  radius: r,
  objects: [cylinder({ name: 'main rope', axis: 'y', radius: R, from: -2.0, to: 1.4, color: '#8a6a48' })],
  camera: { position: [0.6, 0.1, 6.2], target: [0, -0.25, 0] },
  view: { clipX: [-1.4, 1.4], clipY: [-1.8, 1.1] },
  tier: { yaw: -0.18, pitch: 0.18, note: 'Facing the vertical climbing rope, wrapping upward four times before tucking down.' },
  snug: {
    transform: ([pts]) => [pts.map(([x, y, z]) => [x, y > -0.5 && y < 0.7 ? y * 0.84 : y, z])],
    pulls: [{ at: 0.96, dir: [0, -1, 0], text: 'Load' }],
  },
  cuesOnly: true,
  cues: [
    { at: 0.34, word: 'wrap 1–2', what: 'up main rope' },
    { at: 0.66, word: 'wrap 3–4', what: 'up main rope' },
    { at: 0.90, word: 'tuck down', what: 'through bottom loop' },
  ],
  strands: [{ id: 'sling', path3D: build(), color: 'white', start: 0.08, working: true }],
  parts: [
    part('standing', 'Bottom loop', 'Holds the base where the top bight will pass through.', [0, 0, 0.12]),
    part('loop', 'Lower wraps (1–2)', 'First two upward coils around the main rope.', [0, 0.12, 0.48]),
    part('loop2', 'Upper wraps (3–4)', 'Next two coils climbing smoothly upward.', [0, 0.48, 0.80]),
    part('working', 'Drop bight & load leg', 'Drops down across the front and threads the bottom loop to take the load.', [0, 0.80, 1]),
  ],
  intro: 'Hold a sling or cord loop against the vertical main rope and wrap upward four times.',
  steps: [
    { to: 0.48, text: 'Wrap the loop twice upward around the main climbing rope.' },
    { to: 0.80, text: 'Make two more tight upward turns (four wraps in all).' },
    { to: 1, text: 'Pass the top end straight down through the bottom loop to take the carabiner.' },
    { to: 1.12, snug: true, text: 'Dress the four coils neatly stacked and pull downward to test the grip.' },
  ],
  check: 'Four stacked parallel coils around the main line with the load leg dropping cleanly down through the bottom bight.',
};
