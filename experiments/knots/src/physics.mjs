// Client-side XPBD (Extended Position-Based Dynamics) rope solver for knot tightening and load testing.
// Pure JS (no Three.js) so Node tests run the exact same physics as the browser and check topology + clearance.
import { resample } from './geometry.mjs';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// Closest points between segment AB and segment CD. Returns { s, t, dx, dy, dz, d2 }
// where P = A + s*(B-A), Q = C + t*(D-C), and (dx,dy,dz) = P - Q.
function segSegClosest(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = dx - cx, vy = dy - cy, vz = dz - cz;
  const wx = ax - cx, wy = ay - cy, wz = az - cz;
  const a = ux * ux + uy * uy + uz * uz;
  const b = ux * vx + uy * vy + uz * vz;
  const c = vx * vx + vy * vy + vz * vz;
  const d = ux * wx + uy * wy + uz * wz;
  const e = vx * wx + vy * wy + vz * wz;
  const D = a * c - b * b;
  let sN, sD = D, tN, tD = D;
  if (D < 1e-10) {
    sN = 0; sD = 1; tN = e; tD = c;
  } else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) { sN = 0; tN = e; tD = c; }
    else if (sN > sD) { sN = sD; tN = e + b; tD = c; }
  }
  if (tN < 0) {
    tN = 0;
    if (-d < 0) sN = 0;
    else if (-d > a) sN = sD;
    else { sN = -d; sD = a; }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) sN = 0;
    else if (-d + b > a) sN = sD;
    else { sN = -d + b; sD = a; }
  }
  const s = Math.abs(sN) < 1e-10 ? 0 : sN / sD;
  const t = Math.abs(tN) < 1e-10 ? 0 : tN / tD;
  const rx = wx + s * ux - t * vx;
  const ry = wy + s * uy - t * vy;
  const rz = wz + s * uz - t * vz;
  return { s, t, dx: rx, dy: ry, dz: rz, d2: rx * rx + ry * ry + rz * rz };
}

export class RopeSim {
  // lines: array of 3D polylines (from buildStrands). radius: physical rope radius.
  constructor(lines, radius, opts = {}) {
    this.radius = radius;
    this.colRadius = radius * (opts.margin ?? 1.04); // slight safety margin so rendered tubes never clip
    this.ds = opts.ds ?? radius * 1.45;
    this.damping = opts.damping ?? 0.94;
    this.bendCompliance = opts.bendCompliance ?? 0.015;
    this.friction = opts.friction ?? 0.32;
    this.substeps = opts.substeps ?? 8;
    this.iters = opts.iters ?? 4;
    // Same-strand segments closer than this index gap are neighbours, not contacts.
    this.skipSegs = Math.max(3, Math.ceil((radius * 3.4) / this.ds));

    const sampled = lines.map((pts) => resample(pts, this.ds));
    this.strands = [];
    let offset = 0;
    for (const pts of sampled) {
      this.strands.push({ start: offset, count: pts.length });
      offset += pts.length;
    }
    this.n = offset;
    this.pos = new Float64Array(this.n * 3);
    this.prev = new Float64Array(this.n * 3);
    this.vel = new Float64Array(this.n * 3);
    this.invM = new Float64Array(this.n).fill(1);
    this.extForce = new Float64Array(this.n * 3);
    // Flat list of segments: [a, b, strandIdx, localIdx, restLen]
    this.segs = [];
    // Bending triplets: [i0, i1, i2, restLen]
    this.bends = [];

    let k = 0;
    sampled.forEach((pts, sIdx) => {
      for (let i = 0; i < pts.length; i++, k++) {
        this.pos[k * 3] = pts[i][0];
        this.pos[k * 3 + 1] = pts[i][1];
        this.pos[k * 3 + 2] = pts[i][2];
        this.prev[k * 3] = pts[i][0];
        this.prev[k * 3 + 1] = pts[i][1];
        this.prev[k * 3 + 2] = pts[i][2];
      }
      const base = this.strands[sIdx].start;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = base + i, b = base + i + 1;
        const rest = Math.hypot(
          this.pos[b * 3] - this.pos[a * 3],
          this.pos[b * 3 + 1] - this.pos[a * 3 + 1],
          this.pos[b * 3 + 2] - this.pos[a * 3 + 2],
        );
        this.segs.push({ a, b, strand: sIdx, local: i, rest });
      }
      for (let i = 1; i < pts.length - 1; i++) {
        const i0 = base + i - 1, i1 = base + i, i2 = base + i + 1;
        const r1 = this.segs[this.segs.length - (pts.length - 1) + i - 1].rest;
        const r2 = this.segs[this.segs.length - (pts.length - 1) + i].rest;
        this.bends.push({ a: i0, b: i1, c: i2, rest: r1 + r2 });
      }
    });
    this.initialPos = new Float64Array(this.pos);
    // Pre-allocated AABB buffers for fast broadphase.
    this.segMin = new Float64Array(this.segs.length * 3);
    this.segMax = new Float64Array(this.segs.length * 3);
    this.contacts = [];
    this.time = 0;
    this.maxPenetration = 0;
  }

  // Node index for a strand end (which: 0 = start, 1 = end).
  endNode(strandIdx, which) {
    const s = this.strands[strandIdx];
    return which === 0 ? s.start : s.start + s.count - 1;
  }

  reset() {
    this.pos.set(this.initialPos);
    this.prev.set(this.initialPos);
    this.vel.fill(0);
    this.extForce.fill(0);
    this.invM.fill(1);
    this.time = 0;
    this.maxPenetration = 0;
  }

  clearForces() {
    this.extForce.fill(0);
  }

  setEndForce(strandIdx, which, fx, fy, fz = 0) {
    const idx = this.endNode(strandIdx, which) * 3;
    this.extForce[idx] = fx;
    this.extForce[idx + 1] = fy;
    this.extForce[idx + 2] = fz;
  }

  pinNode(nodeIdx, x, y, z) {
    this.invM[nodeIdx] = 0;
    this.pos[nodeIdx * 3] = x;
    this.pos[nodeIdx * 3 + 1] = y;
    this.pos[nodeIdx * 3 + 2] = z;
    this.vel[nodeIdx * 3] = 0;
    this.vel[nodeIdx * 3 + 1] = 0;
    this.vel[nodeIdx * 3 + 2] = 0;
  }

  unpinNode(nodeIdx) {
    this.invM[nodeIdx] = 1;
  }

  // Advance simulation by dt seconds (split into substeps for tunneling-free contact).
  step(dt = 1 / 60) {
    const sub = this.substeps;
    const h = dt / sub;
    const h2 = h * h;
    const damp = Math.pow(this.damping, 1 / sub);
    const maxStep = this.radius * 0.35; // never allow a node to cross a rope diameter in one substep
    const maxStep2 = maxStep * maxStep;
    const D = 2 * this.colRadius;
    const D2 = D * D;
    const broadMargin = D * 1.15;
    const { pos, prev, vel, invM, extForce, segs, bends, n } = this;
    let worstPen = 0;

    for (let s = 0; s < sub; s++) {
      // 1. Predict positions with external forces + velocity damping.
      for (let i = 0; i < n; i++) {
        const w = invM[i];
        const i3 = i * 3;
        prev[i3] = pos[i3];
        prev[i3 + 1] = pos[i3 + 1];
        prev[i3 + 2] = pos[i3 + 2];
        if (w === 0) continue;
        let vx = vel[i3] * damp + extForce[i3] * w * h;
        let vy = vel[i3 + 1] * damp + extForce[i3 + 1] * w * h;
        let vz = vel[i3 + 2] * damp + extForce[i3 + 2] * w * h;
        let dx = vx * h, dy = vy * h, dz = vz * h;
        const m2 = dx * dx + dy * dy + dz * dz;
        if (m2 > maxStep2) {
          const sc = maxStep / Math.sqrt(m2);
          dx *= sc; dy *= sc; dz *= sc;
        }
        pos[i3] += dx;
        pos[i3 + 1] += dy;
        pos[i3 + 2] += dz;
      }

      // 2. Broadphase AABB contact candidate detection (once per substep).
      const m = segs.length;
      const sMin = this.segMin, sMax = this.segMax;
      for (let i = 0; i < m; i++) {
        const a3 = segs[i].a * 3, b3 = segs[i].b * 3, i3 = i * 3;
        const ax = pos[a3], ay = pos[a3 + 1], az = pos[a3 + 2];
        const bx = pos[b3], by = pos[b3 + 1], bz = pos[b3 + 2];
        sMin[i3] = (ax < bx ? ax : bx) - broadMargin;
        sMin[i3 + 1] = (ay < by ? ay : by) - broadMargin;
        sMin[i3 + 2] = (az < bz ? az : bz) - broadMargin;
        sMax[i3] = (ax > bx ? ax : bx) + broadMargin;
        sMax[i3 + 1] = (ay > by ? ay : by) + broadMargin;
        sMax[i3 + 2] = (az > bz ? az : bz) + broadMargin;
      }
      const pairs = this.contacts;
      pairs.length = 0;
      const skip = this.skipSegs;
      for (let i = 0; i < m; i++) {
        const si = segs[i], i3 = i * 3;
        const minX = sMin[i3], minY = sMin[i3 + 1], minZ = sMin[i3 + 2];
        const maxX = sMax[i3], maxY = sMax[i3 + 1], maxZ = sMax[i3 + 2];
        for (let j = i + 1; j < m; j++) {
          const sj = segs[j];
          if (si.strand === sj.strand && sj.local - si.local <= skip) continue;
          const j3 = j * 3;
          if (maxX < sMin[j3] || minX > sMax[j3]) continue;
          if (maxY < sMin[j3 + 1] || minY > sMax[j3 + 1]) continue;
          if (maxZ < sMin[j3 + 2] || minZ > sMax[j3 + 2]) continue;
          pairs.push(i, j);
        }
      }

      // 3. Constraint projection iterations (stretch + bend + capsule contact + friction).
      const bendAlpha = this.bendCompliance / h2;
      const mu = this.friction;
      for (let it = 0; it < this.iters; it++) {
        // Alternate stretch sweep direction for symmetry.
        const rev = (it & 1) === 1;
        for (let idx = 0; idx < m; idx++) {
          const seg = segs[rev ? m - 1 - idx : idx];
          const a = seg.a, b = seg.b;
          const wa = invM[a], wb = invM[b], wSum = wa + wb;
          if (wSum === 0) continue;
          const a3 = a * 3, b3 = b * 3;
          const dx = pos[b3] - pos[a3], dy = pos[b3 + 1] - pos[a3 + 1], dz = pos[b3 + 2] - pos[a3 + 2];
          const len = Math.hypot(dx, dy, dz);
          if (len < 1e-10) continue;
          const corr = (len - seg.rest) / (len * wSum);
          if (wa) { pos[a3] += dx * corr * wa; pos[a3 + 1] += dy * corr * wa; pos[a3 + 2] += dz * corr * wa; }
          if (wb) { pos[b3] -= dx * corr * wb; pos[b3 + 1] -= dy * corr * wb; pos[b3 + 2] -= dz * corr * wb; }
        }

        // Soft bending resistance (distance between i-1 and i+1 tries to stay straight).
        if (this.bendCompliance > 0) {
          for (let i = 0; i < bends.length; i++) {
            const bn = bends[i];
            const wa = invM[bn.a], wc = invM[bn.c], wSum = wa + wc;
            if (wSum === 0) continue;
            const a3 = bn.a * 3, c3 = bn.c * 3;
            const dx = pos[c3] - pos[a3], dy = pos[c3 + 1] - pos[a3 + 1], dz = pos[c3 + 2] - pos[a3 + 2];
            const len = Math.hypot(dx, dy, dz);
            if (len < 1e-10 || len >= bn.rest) continue;
            const corr = (len - bn.rest) / (len * (wSum + bendAlpha));
            if (wa) { pos[a3] += dx * corr * wa; pos[a3 + 1] += dy * corr * wa; pos[a3 + 2] += dz * corr * wa; }
            if (wc) { pos[c3] -= dx * corr * wc; pos[c3 + 1] -= dy * corr * wc; pos[c3 + 2] -= dz * corr * wc; }
          }
        }

        // Segment-segment capsule non-penetration + Coulomb friction.
        for (let p = 0; p < pairs.length; p += 2) {
          const sa = segs[pairs[p]], sb = segs[pairs[p + 1]];
          const a0 = sa.a, a1 = sa.b, b0 = sb.a, b1 = sb.b;
          const a03 = a0 * 3, a13 = a1 * 3, b03 = b0 * 3, b13 = b1 * 3;
          const hit = segSegClosest(
            pos[a03], pos[a03 + 1], pos[a03 + 2],
            pos[a13], pos[a13 + 1], pos[a13 + 2],
            pos[b03], pos[b03 + 1], pos[b03 + 2],
            pos[b13], pos[b13 + 1], pos[b13 + 2],
          );
          if (hit.d2 >= D2 || hit.d2 < 1e-14) continue;
          const d = Math.sqrt(hit.d2);
          const pen = D - d;
          if (it === this.iters - 1 && pen > worstPen) worstPen = pen;
          const nx = hit.dx / d, ny = hit.dy / d, nz = hit.dz / d;
          const u0 = 1 - hit.s, u1 = hit.s, v0 = 1 - hit.t, v1 = hit.t;
          const wa0 = invM[a0], wa1 = invM[a1], wb0 = invM[b0], wb1 = invM[b1];
          const W = wa0 * u0 * u0 + wa1 * u1 * u1 + wb0 * v0 * v0 + wb1 * v1 * v1;
          if (W < 1e-12) continue;
          const lam = pen / W;
          if (wa0) { const c = wa0 * u0 * lam; pos[a03] += nx * c; pos[a03 + 1] += ny * c; pos[a03 + 2] += nz * c; }
          if (wa1) { const c = wa1 * u1 * lam; pos[a13] += nx * c; pos[a13 + 1] += ny * c; pos[a13 + 2] += nz * c; }
          if (wb0) { const c = wb0 * v0 * lam; pos[b03] -= nx * c; pos[b03 + 1] -= ny * c; pos[b03 + 2] -= nz * c; }
          if (wb1) { const c = wb1 * v1 * lam; pos[b13] -= nx * c; pos[b13 + 1] -= ny * c; pos[b13 + 2] -= nz * c; }

          // Tangential Coulomb friction on the relative displacement since step start.
          if (mu > 0) {
            const dpx = u0 * (pos[a03] - prev[a03]) + u1 * (pos[a13] - prev[a13])
              - v0 * (pos[b03] - prev[b03]) - v1 * (pos[b13] - prev[b13]);
            const dpy = u0 * (pos[a03 + 1] - prev[a03 + 1]) + u1 * (pos[a13 + 1] - prev[a13 + 1])
              - v0 * (pos[b03 + 1] - prev[b03 + 1]) - v1 * (pos[b13 + 1] - prev[b13 + 1]);
            const dpz = u0 * (pos[a03 + 2] - prev[a03 + 2]) + u1 * (pos[a13 + 2] - prev[a13 + 2])
              - v0 * (pos[b03 + 2] - prev[b03 + 2]) - v1 * (pos[b13 + 2] - prev[b13 + 2]);
            const vn = dpx * nx + dpy * ny + dpz * nz;
            const tx = dpx - vn * nx, ty = dpy - vn * ny, tz = dpz - vn * nz;
            const tLen = Math.hypot(tx, ty, tz);
            if (tLen > 1e-10) {
              const slip = Math.min(tLen, mu * pen) / (tLen * W);
              if (wa0) { const c = wa0 * u0 * slip; pos[a03] -= tx * c; pos[a03 + 1] -= ty * c; pos[a03 + 2] -= tz * c; }
              if (wa1) { const c = wa1 * u1 * slip; pos[a13] -= tx * c; pos[a13 + 1] -= ty * c; pos[a13 + 2] -= tz * c; }
              if (wb0) { const c = wb0 * v0 * slip; pos[b03] += tx * c; pos[b03 + 1] += ty * c; pos[b03 + 2] += tz * c; }
              if (wb1) { const c = wb1 * v1 * slip; pos[b13] += tx * c; pos[b13 + 1] += ty * c; pos[b13 + 2] += tz * c; }
            }
          }
        }
      }

      // 4. Update velocities from corrected positions.
      const invH = 1 / h;
      for (let i = 0; i < n; i++) {
        if (invM[i] === 0) continue;
        const i3 = i * 3;
        vel[i3] = (pos[i3] - prev[i3]) * invH;
        vel[i3 + 1] = (pos[i3 + 1] - prev[i3 + 1]) * invH;
        vel[i3 + 2] = (pos[i3 + 2] - prev[i3 + 2]) * invH;
      }
    }

    this.time += dt;
    this.maxPenetration = worstPen;
  }

  // Export current strand polylines in the same [[x,y,z], ...] format as buildStrands().
  getLines() {
    return this.strands.map(({ start, count }) => {
      const out = new Array(count);
      for (let i = 0; i < count; i++) {
        const k = (start + i) * 3;
        out[i] = [this.pos[k], this.pos[k + 1], this.pos[k + 2]];
      }
      return out;
    });
  }
}

// Measure how flat vs twisted a 2-strand bend (reef/granny) sits in 3D:
// - coreSpanY: vertical height of the core (inner 40% of both ropes)
// - twistZ: RMS out-of-plane z-asymmetry between the upper and lower halves of each strand
//   (in a flat symmetric reef, top and bottom legs share the same z profile; in a granny they skew oppositely)
// - legTiltDeg: angle in degrees between the red-legs vertical plane and white-legs vertical plane (0° = flat, >15° = twisted)
export function bendMetrics(lines) {
  const [red, white] = lines;
  const core = [...red.slice(Math.floor(red.length * 0.25), Math.ceil(red.length * 0.75)),
    ...white.slice(Math.floor(white.length * 0.25), Math.ceil(white.length * 0.75))];
  const xs = core.map((p) => p[0]), ys = core.map((p) => p[1]), zs = core.map((p) => p[2]);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const spanZ = Math.max(...zs) - Math.min(...zs);

  // Compare symmetric partner points (i vs n-1-i) on each strand: in a flat reef, z(i) ≈ z(n-1-i);
  // in a granny, z(i) and z(n-1-i) twist to opposite sides of z = 0!
  let asymSum = 0, count = 0;
  for (const pts of [red, white]) {
    const m = Math.floor(pts.length / 2);
    for (let i = Math.floor(pts.length * 0.12); i < m; i++) {
      const a = pts[i], b = pts[pts.length - 1 - i];
      const d = a[2] - b[2];
      asymSum += d * d;
      count++;
    }
  }
  const twistZ = Math.sqrt(asymSum / Math.max(1, count));

  // Tilt of the pair of exit legs at each side in the YZ plane: angle of (topLeg - bottomLeg) from pure +Y.
  const legVec = (pts) => {
    const i = Math.floor(pts.length * 0.22), j = pts.length - 1 - i;
    return [pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]];
  };
  const [ry, rz] = legVec(red);
  const [wy, wz] = legVec(white);
  const redAngle = Math.atan2(rz, ry);
  const whiteAngle = Math.atan2(wz, wy);
  const legTiltDeg = Math.abs((redAngle - whiteAngle) * (180 / Math.PI));

  return { spanX, spanY, spanZ, twistZ, legTiltDeg };
}

// Helper to apply symmetric or load tension to a 2-strand bend (reef/granny).
// mode: 'set' (pull all 4 ends outward equally), 'load' (pull only top standing parts: red start & white start),
// 'capsize' (pull red top-left & red bottom-right? No: pull red start left and white end right — diagonal load).
export function applyBendTension(sim, mode, strength = 10) {
  sim.clearForces();
  if (strength <= 0) return;
  if (mode === 'set') {
    sim.setEndForce(0, 0, -strength, 0, 0);
    sim.setEndForce(0, 1, -strength, 0, 0);
    sim.setEndForce(1, 0, strength, 0, 0);
    sim.setEndForce(1, 1, strength, 0, 0);
  } else if (mode === 'load') {
    // Load on one standing leg of each rope (top-left red, top-right white); tails free.
    sim.setEndForce(0, 0, -strength * 1.4, 0, 0);
    sim.setEndForce(1, 0, strength * 1.4, 0, 0);
  } else if (mode === 'spills') {
    // Pull red start + white end (opposite sides: tests slip/capsize stability).
    sim.setEndForce(0, 0, -strength * 1.4, 0, 0);
    sim.setEndForce(1, 1, strength * 1.4, 0, 0);
  }
}
