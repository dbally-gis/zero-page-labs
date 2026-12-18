// Pure geometry for knot paths. No three.js here, so node tests check exactly what the page draws.
// A knot is authored as 2D waypoints plus an over/under list; liftZ turns that into a 3D rope path.

const sub = (a, b) => a.map((v, i) => v - b[i]);
const len = (a) => Math.hypot(...a);
const dist = (a, b) => len(sub(a, b));

// Centripetal Catmull-Rom through the waypoints (any dimension). Ends are clamped.
export function smooth(points, perSeg = 14) {
  const out = [];
  const P = [points[0], ...points, points[points.length - 1]];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const k = (a, b) => Math.max(Math.sqrt(dist(a, b)), 1e-4);
    const t0 = 0, t1 = k(p0, p1), t2 = t1 + k(p1, p2), t3 = t2 + k(p2, p3);
    for (let j = 0; j < perSeg; j++) {
      const t = t1 + (t2 - t1) * (j / perSeg);
      const lerp = (a, b, ta, tb) => a.map((v, d) => ((tb - t) * v + (t - ta) * b[d]) / (tb - ta));
      const A1 = lerp(p0, p1, t0, t1), A2 = lerp(p1, p2, t1, t2), A3 = lerp(p2, p3, t2, t3);
      const B1 = lerp(A1, A2, t0, t2), B2 = lerp(A2, A3, t1, t3);
      out.push(lerp(B1, B2, t1, t2));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

// Even spacing along the path so the animation and the clearance test are not biased by waypoint density.
export function resample(poly, step) {
  const cum = cumulative(poly);
  const total = cum[cum.length - 1];
  const n = Math.max(2, Math.round(total / step) + 1);
  const out = [];
  let seg = 0;
  for (let k = 0; k < n; k++) {
    const s = (total * k) / (n - 1);
    while (seg < poly.length - 2 && cum[seg + 1] < s) seg++;
    const span = cum[seg + 1] - cum[seg] || 1;
    const t = (s - cum[seg]) / span;
    out.push(poly[seg].map((v, d) => v + (poly[seg + 1][d] - v) * t));
  }
  return out;
}

export function cumulative(poly) {
  const cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1] + dist(poly[i - 1], poly[i]));
  return cum;
}

function segHit(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-12) return null;
  const w = [c[0] - a[0], c[1] - a[1]];
  const t = (w[0] * q[1] - w[1] * q[0]) / den;
  const u = (w[0] * r[1] - w[1] * r[0]) / den;
  if (t < 0 || t >= 1 || u < 0 || u >= 1) return null;
  return { t, u };
}

// Crossings in the front projection (looking down -z). Each crossing reports both strands with arc length s.
// closed: treat each strand as a loop (used for the knot-invariant check).
export function findCrossings(strands, { closed = false } = {}) {
  const cums = strands.map(cumulative);
  const hits = [];
  const segs = strands.map((p) => (closed ? p.length : p.length - 1));
  for (let A = 0; A < strands.length; A++) {
    for (let B = A; B < strands.length; B++) {
      const pa = strands[A], pb = strands[B];
      for (let i = 0; i < segs[A]; i++) {
        for (let j = A === B ? i + 2 : 0; j < segs[B]; j++) {
          if (A === B && closed && i === 0 && j === segs[B] - 1) continue;
          const a0 = pa[i], a1 = pa[(i + 1) % pa.length], b0 = pb[j], b1 = pb[(j + 1) % pb.length];
          const h = segHit(a0, a1, b0, b1);
          if (!h) continue;
          const at = (p, c, k, t) => c[k] + t * dist(p[k], p[(k + 1) % p.length]);
          const za = (a0[2] ?? 0) + h.t * ((a1[2] ?? 0) - (a0[2] ?? 0));
          const zb = (b0[2] ?? 0) + h.u * ((b1[2] ?? 0) - (b0[2] ?? 0));
          hits.push({
            x: a0[0] + h.t * (a1[0] - a0[0]),
            y: a0[1] + h.t * (a1[1] - a0[1]),
            a: { strand: A, seg: i, t: h.t, s: at(pa, cums[A], i, h.t), z: za, dir: [a1[0] - a0[0], a1[1] - a0[1]] },
            b: { strand: B, seg: j, t: h.u, s: at(pb, cums[B], j, h.u), z: zb, dir: [b1[0] - b0[0], b1[1] - b0[1]] },
          });
        }
      }
    }
  }
  return hits;
}

// Every place a strand passes a crossing, in order along that strand.
export function events(strands, hits) {
  return strands.map((_, k) => {
    const ev = [];
    hits.forEach((h, idx) => {
      if (h.a.strand === k) ev.push({ idx, s: h.a.s, self: h.a, other: h.b });
      if (h.b.strand === k) ev.push({ idx, s: h.b.s, self: h.b, other: h.a });
    });
    return ev.sort((p, q) => p.s - q.s);
  });
}

const bump = (d, w0, w1) => (d <= w0 ? 1 : d >= w1 ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (d - w0)) / (w1 - w0)));

// Lift 2D strands into 3D: at each crossing the strand marked O rises by h and the one marked U sinks by h.
// spec[k] is a string like "OUOU…", one letter per crossing event along strand k in order.
export function liftZ(strands2D, spec, { h, w0, w1, step }) {
  const flat = strands2D.map((p) => resample(smooth(p), step));
  const hits = findCrossings(flat);
  const ev = events(flat, hits);
  const sign = new Map();
  ev.forEach((list, k) => {
    const want = spec[k].replace(/\s/g, '');
    if (want.length !== list.length) {
      const where = list.map((e) => `(${hits[e.idx].x.toFixed(2)},${hits[e.idx].y.toFixed(2)})`).join(' ');
      throw new Error(`strand ${k}: spec has ${want.length} crossings, path has ${list.length}: ${where}`);
    }
    list.forEach((e, n) => {
      const key = `${e.idx}:${k}:${e.s}`;
      sign.set(key, want[n] === 'O' ? 1 : -1);
      const otherKey = [...sign.keys()].find((q) => q.startsWith(`${e.idx}:`) && q !== key);
      if (otherKey && sign.get(otherKey) === sign.get(key)) {
        throw new Error(`crossing at (${hits[e.idx].x.toFixed(2)},${hits[e.idx].y.toFixed(2)}) is ${want[n]} for both strands`);
      }
    });
  });
  return flat.map((poly, k) => {
    const cum = cumulative(poly);
    return poly.map((p, i) => {
      let z = 0;
      ev[k].forEach((e) => { z += sign.get(`${e.idx}:${k}:${e.s}`) * h * bump(Math.abs(cum[i] - e.s), w0, w1); });
      return [p[0], p[1], Math.max(-h, Math.min(h, z))];
    });
  });
}

// Smallest gap between rope surfaces (negative = ropes pass through each other).
// Points on the same strand closer than `skip` along the rope are neighbours, not contacts.
export function clearance(strands, radius, { skip = radius * 5, solids = [] } = {}) {
  let min = Infinity, where = null;
  const cums = strands.map(cumulative);
  for (let A = 0; A < strands.length; A++) {
    for (let B = A; B < strands.length; B++) {
      for (let i = 0; i < strands[A].length; i++) {
        for (let j = A === B ? i + 1 : 0; j < strands[B].length; j++) {
          if (A === B && Math.abs(cums[A][j] - cums[A][i]) < skip) continue;
          const g = dist(strands[A][i], strands[B][j]) - 2 * radius;
          if (g < min) { min = g; where = { A, i, B, j, p: strands[A][i] }; }
        }
      }
    }
  }
  for (const solid of solids) {
    strands.forEach((poly, A) => poly.forEach((p, i) => {
      const g = solid.gap(p) - radius;
      if (g < min) { min = g; where = { A, i, solid: solid.name, p }; }
    }));
  }
  return { min, where };
}

// ---- Knot invariant: normalised Kauffman bracket (Jones polynomial in A) of a closed curve ----
// Used to prove the reef and granny are genuinely different knots rather than trusting the drawing.

const padd = (p, q) => { const r = new Map(p); q.forEach((c, e) => r.set(e, (r.get(e) || 0) + c)); clean(r); return r; };
const pmul = (p, q) => { const r = new Map(); p.forEach((a, i) => q.forEach((b, j) => r.set(i + j, (r.get(i + j) || 0) + a * b))); clean(r); return r; };
const clean = (r) => r.forEach((c, e) => { if (c === 0) r.delete(e); });
const mono = (c, e) => new Map([[e, c]]);

export function polyToString(p) {
  return [...p.entries()].sort((a, b) => b[0] - a[0]).map(([e, c]) => `${c}A^${e}`).join(' + ') || '0';
}

export function bracketInvariant(closedCurve) {
  const hits = findCrossings([closedCurve], { closed: true });
  const n = hits.length;
  const cross = hits.map((h) => {
    const aOver = h.a.z > h.b.z;
    return { over: aOver ? h.a : h.b, under: aOver ? h.b : h.a };
  });
  // Events along the curve: each crossing visited twice (once over, once under).
  const ev = [];
  cross.forEach((c, k) => { ev.push({ k, role: 'over', s: c.over.s }); ev.push({ k, role: 'under', s: c.under.s }); });
  ev.sort((p, q) => p.s - q.s);
  // Node ids: crossing k, role over/under, end in/out.
  const id = (k, role, end) => k * 4 + (role === 'over' ? 0 : 2) + (end === 'in' ? 0 : 1);
  const curveEdges = ev.map((e, i) => [id(e.k, e.role, 'out'), id(ev[(i + 1) % ev.length].k, ev[(i + 1) % ev.length].role, 'in')]);
  const ang = (v) => Math.atan2(v[1], v[0]);
  const pairs = cross.map((c, k) => {
    const o = c.over.dir, u = c.under.dir;
    const base = ang(o);
    const rel = (v) => ((ang(v) - base) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const rays = [
      { node: id(k, 'over', 'out'), a: 0 },
      { node: id(k, 'over', 'in'), a: Math.PI },
      { node: id(k, 'under', 'out'), a: rel(u) },
      { node: id(k, 'under', 'in'), a: rel([-u[0], -u[1]]) },
    ].sort((p, q) => p.a - q.a);
    // rays[0] is +o, rays[2] is -o; rays[1] and rays[3] are the under ends.
    const A = [[rays[0].node, rays[3].node], [rays[2].node, rays[1].node]];
    const B = [[rays[0].node, rays[1].node], [rays[2].node, rays[3].node]];
    const sign = Math.sign(o[0] * u[1] - o[1] * u[0]);
    return { A, B, sign };
  });
  const writhe = pairs.reduce((w, p) => w + p.sign, 0);
  const d = padd(mono(-1, 2), mono(-1, -2));
  let total = new Map();
  for (let state = 0; state < 1 << n; state++) {
    const parent = Array.from({ length: 4 * n }, (_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const join = (x, y) => { parent[find(x)] = find(y); };
    curveEdges.forEach(([x, y]) => join(x, y));
    let a = 0;
    pairs.forEach((p, k) => {
      const useA = !(state & (1 << k));
      (useA ? p.A : p.B).forEach(([x, y]) => join(x, y));
      a += useA ? 1 : -1;
    });
    const loops = new Set(parent.map((_, i) => find(i))).size;
    let term = mono(1, a);
    for (let l = 1; l < loops; l++) term = pmul(term, d);
    total = padd(total, term);
  }
  // f = (-A^3)^(-w) <K>
  const norm = mono(writhe % 2 === 0 ? 1 : -1, -3 * writhe);
  return { poly: pmul(norm, total), crossings: n, writhe };
}

export const mirrorPoly = (p) => new Map([...p.entries()].map(([e, c]) => [-e, c]));
export const samePoly = (p, q) => polyToString(p) === polyToString(q);
export { pmul };
