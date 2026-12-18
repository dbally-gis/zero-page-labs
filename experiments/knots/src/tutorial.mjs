// Teaching aids worked out from the knot record itself, so every knot gets them without hand-placed labels:
// which crossings the working end makes in each step (and whether it goes over or under), the path of the
// next move, and the knot snugged down ("set") at the end.
import { cumulative, events, findCrossings } from './geometry.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth01 = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const sm = (a, b, x) => smooth01((x - a) / (b - a));

export const workingIndex = (knot) => knot.strands.findIndex((s) => s.working);
export const startOf = (knot) => knot.strands[workingIndex(knot)].start;
export const endOf = (knot) => knot.steps.at(-1).to;

// Steps as [from, to] in working-end progress. A "set" step runs past 1: the rope is all laid and the knot tightens.
export const stepRanges = (knot) => knot.steps.map((s, i) => [i ? knot.steps[i - 1].to : startOf(knot), s.to]);

// The step a learner is about to do (or is doing) at progress p. Paused at the end of step i, that is step i + 1.
export function moveStep(knot, p) {
  const i = knot.steps.findIndex((s) => p < s.to - 1e-4);
  return i < 0 ? knot.steps.length - 1 : i;
}

// How far the knot has been set: 0 while tying, rising to 1 across the set step.
export function setAmount(knot, p) {
  if (!knot.snug || p <= 1) return 0;
  return smooth01((p - 1) / (endOf(knot) - 1));
}

const partAt = (knot, k, f) => knot.parts.find((q) => q.ranges.some(([s, a, b]) => s === k && f >= a - 1e-9 && f <= b + 1e-9));
const partLabel = (name) => name.split(' ').map((w) => (w === 'U' ? 'U' : w.toLowerCase())).join(' ');

// Resolve a snug pull descriptor to its strand index and 3D point on the current lines.
export function pullAnchor(knot, lines, p) {
  const s = p.strand ?? workingIndex(knot);
  const line = lines[s];
  return { strand: s, point: line[Math.round(clamp(p.at) * (line.length - 1))] };
}

// Every move the working end makes, in order along the rope, with the step it belongs to.
// Planar knots use every rope-over-rope crossing; wrapped hitches keep genuine 3D same-layer crossings
// (not separated by a post/rail/log) plus prop-wrap cues (`knot.cues`) resolved directly onto the 3D rope.
export function moves(knot, lines, crossings = findCrossings(lines)) {
  const w = workingIndex(knot);
  const total = lines.map((l) => cumulative(l).at(-1));
  const ranges = stepRanges(knot);
  const depth = knot.view?.diagramBack ? -1 : 1;
  const props = [...(knot.objects || [])].sort((p, q) => p.center[2] * depth - q.center[2] * depth);
  const layer = (z) => props.filter((q) => z * depth >= q.center[2] * depth).length;
  const out = [];

  if (!knot.cuesOnly) {
    const raw = [];
    crossings.forEach((h, idx) => {
      const ends = [h.a, h.b].filter((e) => e.strand === w);
      if (!ends.length) return;
      const mover = ends.reduce((x, y) => (y.s > x.s ? y : x));
      const other = mover === h.a ? h.b : h.a;
      if (knot.objects) {
        if (layer(mover.z) !== layer(other.z)) return; // prop sits between the two passes
        if (Math.abs(mover.z - other.z) > knot.radius * 5 + 0.08) return;
        if (mover.strand === other.strand && mover.s - other.s < knot.radius * 9) return; // tight helical self-loop
      }
      const at = mover.s / total[w];
      const step = ranges.findIndex(([a, b]) => at > a && at <= b + 1e-9);
      if (step < 0 || knot.steps[step]?.snug) return;
      const p = partAt(knot, other.strand, other.s / total[other.strand]);
      raw.push({
        idx, at, step,
        word: (mover.z - other.z) * depth > 0 ? 'over' : 'under',
        what: p ? partLabel(p.name) : 'the rope',
        x: h.x, y: h.y, z: mover.z, seg: mover.seg, t: mover.t,
      });
    });
    raw.sort((p, q) => p.at - q.at);
    // On wrapped hitches, coalesce consecutive identical crossings within a short span (e.g. riding over adjacent turns).
    for (const m of raw) {
      const prev = out.at(-1);
      if (knot.objects && prev && prev.step === m.step && prev.word === m.word && prev.what === m.what && m.at - prev.at < 0.1) continue;
      out.push(m);
    }
  }

  // Prop-wrap and lashing cues: fraction `at` along the working strand, projected onto the actual 3D rope.
  const line = lines[w];
  const cum = cumulative(line), L = cum.at(-1);
  (knot.cues || []).forEach((c, idx) => {
    const step = ranges.findIndex(([a, b]) => c.at > a && c.at <= b + 1e-9);
    if (step < 0 || knot.steps[step]?.snug) return;
    const target = c.at * L;
    let i = 0;
    while (i < cum.length - 2 && cum[i + 1] < target) i++;
    const span = cum[i + 1] - cum[i] || 1;
    const t = clamp((target - cum[i]) / span);
    const a = line[i], b = line[i + 1];
    out.push({
      idx: -(idx + 1), at: c.at, step,
      word: c.word, what: c.what,
      x: a[0] + t * (b[0] - a[0]),
      y: a[1] + t * (b[1] - a[1]),
      z: a[2] + t * (b[2] - a[2]),
      seg: i, t, cue: true,
    });
  });

  out.sort((p, q) => p.at - q.at);
  ranges.forEach((_, i) => out.filter((m) => m.step === i).forEach((m, n) => { m.n = n + 1; }));
  return out;
}

// The knot drawn snug. Planar knots give a centre, x/y scale, radius band [r0, r1] and optional aspect:
// rope inside r0 shrinks fully, rope beyond r1 stays put, and crossing heights are recomputed so the rope
// still clears itself. 3D wrapped hitches supply snug.transform(lines) instead so rope stays clear of props.
export function tightLines(knot, lines) {
  const s = knot.snug;
  if (typeof s.transform === 'function') return s.transform(lines);
  const [cx, cy] = s.center, [kx, ky] = s.scale, [r0, r1] = s.r;
  const [ax, ay] = s.aspect || [1, 1.6];
  const { h, w0, w1 } = s.lift;
  const g = ([x, y]) => sm(r0, r1, Math.hypot((x - cx) / ax, (y - cy) / ay));
  const flat = lines.map((pts) => pts.map((p) => {
    const q = g(p);
    return [cx + (p[0] - cx) * (kx + (1 - kx) * q), cy + (p[1] - cy) * (ky + (1 - ky) * q), p[2]];
  }));
  const ev = events(flat, findCrossings(flat));
  const bump = (d) => (d <= w0 ? 1 : d >= w1 ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (d - w0)) / (w1 - w0)));
  return flat.map((pts, k) => {
    const cum = cumulative(pts);
    return pts.map((p, i) => {
      let z = 0;
      ev[k].forEach((e) => { z += (e.self.z > e.other.z ? 1 : -1) * h * bump(Math.abs(cum[i] - e.s)); });
      const q = g(p);
      return [p[0], p[1], q * p[2] + (1 - q) * clamp(z, -h, h)];
    });
  });
}

// Loose and tight shapes share point counts, so the set step is a straight blend between them.
export const blendLines = (loose, tight, a) => (a <= 0 ? loose : loose.map((pts, k) => pts.map((p, i) => {
  const q = tight[k][i];
  return [p[0] + a * (q[0] - p[0]), p[1] + a * (q[1] - p[1]), p[2] + a * (q[2] - p[2])];
})));

// Index range of the working strand covered by progress a..b (clamped to the laid rope).
export function spanIndices(knot, lines, a, b) {
  const n = lines[workingIndex(knot)].length - 1;
  return [Math.round(clamp(a) * n), Math.round(clamp(b) * n)];
}
