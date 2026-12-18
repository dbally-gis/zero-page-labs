// Building blocks for lashings: spars, a clove hitch on any spar, and turns that run round a crossing.
import { smoothstep, coil } from './coil.mjs';
import { cumulative } from '../geometry.mjs';

// A clove hitch on a spar. frame: origin (middle of the hitch on the spar axis), dir (along the spar),
// n0 (where the rope arrives, phi = 0), n90 (the way it is heading as it arrives). R: rope centre radius.
// The rope arrives at t = -s, makes a turn at -w, rides diagonally over both ends, turns at +w, and leaves at +s,
// heading the same way it arrived (along n90). Same keyframes as the clove hitch and two half hitches.
export function cloveOn(frame, { R, r, s = 2.3 * r, w = 6.8 * r, lift = 2 * r + 0.05 }) {
  return coil(frame, [
    { phi: 0, t: -s }, { phi: 110, t: -w }, { phi: 300, t: -w },
    { phi: 336, t: -w + 0.12, lift }, { phi: 384, t: w - 0.12, lift }, { phi: 420, t: w },
    { phi: 610, t: w }, { phi: 718, t: s },
  ], { R });
}

export { smoothstep };

// A rope path built piece by piece, with named marks where each stage begins.
export class Path3 {
  constructor() { this.points = []; this.at = {}; }
  push(piece) {
    for (const q of piece) {
      const last = this.points.at(-1);
      if (!last || Math.hypot(...q.map((v, d) => v - last[d])) > 1e-6) this.points.push(q);
    }
    return this;
  }
  mark(name) { this.at[name] = Math.max(0, this.points.length - 1); return this; }
  // Each mark as a fraction of the rope's length, rounded to 3 places.
  fractions() {
    const cum = cumulative(this.points), L = cum.at(-1);
    return Object.fromEntries(Object.entries(this.at).map(([k, i]) => [k, Math.round((cum[i] / L) * 1000) / 1000]));
  }
}
