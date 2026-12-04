// Every part of the movement as SVG markup, built from model.mjs so the drawing
// and the simulation share one geometry. Pure functions, no DOM.

import {
  TEETH, PITCH_RADIUS as PR, ARBOR, ESC, ESC_LOCAL, PHASE, Z, PLATE_R, BALANCE_R, BARREL_TURNS,
  polar, rot, toPlate, toothPoly, buildEscapement,
} from './model.mjs';

const f = (n) => +n.toFixed(2);
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (pts) => `M${pts.map(pt).join('L')}Z`;
const circle = (r, c = [0, 0]) => `M${f(c[0] - r)} ${f(c[1])}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
const el = (d, cls) => `<path class="${cls}" d="${d}"/>`;
const dot = (c, r, cls) => `<circle class="${cls}" cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}"/>`;

// Outline of a toothed wheel: N teeth around pitch radius pr, tooth 0 pointing along +x.
export function gearOutline(N, pr, { add = 1, ded = 1.2, flank = 0.27, tip = 0.1 } = {}) {
  const m = (2 * pr) / N, p = 360 / N, rt = pr + add * m, rr = pr - ded * m, pts = [];
  for (let k = 0; k < N; k++) {
    const a = k * p;
    pts.push(polar(rr, a - p * flank), polar(rt, a - p * tip), polar(rt + 0.14 * m, a), polar(rt, a + p * tip), polar(rr, a + p * flank));
  }
  return { d: poly(pts), root: rr, tip: rt + 0.14 * m };
}

// Windows between the spokes of a wheel (drawn with fill-rule evenodd).
function crossings(spokes, rHub, rRim, spokeW, turn = 0) {
  let d = '';
  for (let i = 0; i < spokes; i++) {
    const a0 = turn + (i * 360) / spokes, a1 = a0 + 360 / spokes;
    const hr = (Math.asin(spokeW / 2 / rRim) * 180) / Math.PI, hh = (Math.asin(Math.min(0.95, spokeW / 2 / rHub)) * 180) / Math.PI;
    const A = polar(rRim, a0 + hr), B = polar(rRim, a1 - hr), C = polar(rHub, a1 - hh), D = polar(rHub, a0 + hh);
    d += `M${pt(A)}A${f(rRim)} ${f(rRim)} 0 0 1 ${pt(B)}L${pt(C)}A${f(rHub)} ${f(rHub)} 0 0 0 ${pt(D)}Z`;
  }
  return d;
}

function wheel(N, pr, { spokes = 5, cls = 'brass', hub = 0.2, rimW = 0.13 } = {}) {
  const g = gearOutline(N, pr);
  const rRim = g.root - pr * rimW, rHub = Math.max(2.4, pr * hub);
  const body = g.d + crossings(spokes, rHub, rRim, Math.max(1.5, pr * 0.11));
  return {
    side: body,
    top: el(body, `${cls} metal`) + dot([0, 0], rHub * 0.42, 'steel arbor'),
    r: g.tip,
  };
}

function pinion(N, pr) {
  const g = gearOutline(N, pr, { add: 0.9, ded: 1.1, flank: 0.3, tip: 0.13 });
  return { side: g.d, top: el(g.d, 'steel metal') + dot([0, 0], Math.max(0.5, pr * 0.3), 'steel arbor'), r: g.tip };
}

const screw = (c, r = 2.1, turn = 30) => {
  const a = polar(r * 0.8, turn, c), b = polar(r * 0.8, turn + 180, c);
  return `${dot(c, r, 'blue')}<path class="slot" d="M${pt(a)}L${pt(b)}"/>`;
};
const jewel = (c, r = 1.5) => `${dot(c, r * 1.55, 'chaton')}${dot(c, r, 'ruby')}${dot([c[0] - r * 0.38, c[1] - r * 0.38], r * 0.26, 'glint')}${dot(c, r * 0.3, 'pivot')}`;
// A bridge's finish: Geneva stripes over the plating, then a polished bevel round the edge, then the outline.
const finish = (d) => el(d, 'geneva') + el(d, 'bevel') + el(d, 'edge');

// A closed curve through points, rounded with quadratic corners.
function blob(pts, round = 0.5) {
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const a = [p1[0] + (p0[0] - p1[0]) * round * 0.5, p1[1] + (p0[1] - p1[1]) * round * 0.5];
    const b = [p1[0] + (p2[0] - p1[0]) * round * 0.5, p1[1] + (p2[1] - p1[1]) * round * 0.5];
    d += `${i ? 'L' : 'M'}${pt(a)}Q${pt(p1)} ${pt(b)}`;
  }
  return `${d}Z`;
}
const arcPts = (r, a0, a1, step = 6) => {
  const out = []; const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step));
  for (let i = 0; i <= n; i++) out.push(polar(r, a0 + ((a1 - a0) * i) / n));
  return out;
};

// --- the hairspring and mainspring are redrawn as they flex -------------------
export const HAIRSPRING = { r0: 3.1, r1: 12.4, turns: 9.5, stud: 180 };   // outer end at the stud, which sits under the balance cock's arm
export function hairspringPath(theta) {
  const { r0, r1, turns, stud } = HAIRSPRING, n = 420; let d = '';
  for (let i = 0; i <= n; i++) {
    const s = i / n, a = stud - 360 * turns * (1 - s) + theta * (1 - s);
    d += `${i ? 'L' : 'M'}${pt(polar(r0 + (r1 - r0) * s, a))}`;
  }
  return d;
}
// Run down, the spring lies in a few coils against the barrel wall. Each turn of
// winding takes one coil from the wall and lays it on the arbor.
export const MAINSPRING = { arbor: 4.6, wall: 29.2, coils: 7, gap: 0.95 };
export const ROLLER = { dz: -1.3, th: 0.4, r: 3.3 };   // sits above the fork; its pin hangs down into the slot
export const LEVER_HALF_WIDTH_AT_BANKING = 0.71;
export function mainspringPath(wind) {
  const { arbor, wall, gap } = MAINSPRING, coils = MAINSPRING.coils + BARREL_TURNS * wind;
  const n = 480, slack = wall - arbor - coils * gap; let d = '';
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const wound = arbor + coils * gap * s + slack * s ** 9;
    const run = wall - coils * gap * (1 - s) - slack * (1 - s) ** 9;
    // The outer end is hooked to the barrel wall; going inward the coils run the way the barrel turns.
    d += `${i ? 'L' : 'M'}${pt(polar(run + (wound - run) * wind, 360 * coils * (1 - s)))}`;
  }
  return d;
}

// The two banking pins, in the escapement's own frame: the lever rests on one or the other.
export function bankingPins() {
  const P = ESC_LOCAL.P, at = 7, off = at * Math.tan(ESC.banking * Math.PI / 180) + LEVER_HALF_WIDTH_AT_BANKING + 0.42;
  return [-1, 1].map((sgn) => [P[0] + sgn * off, P[1] + at]);
}

// The escape wheel about its own centre, tooth 0 pointing along +x.
export function escapeDrawing() {
  const esc = buildEscapement(), R = ESC.R;
  const teeth = Array.from({ length: ESC.teeth }, (_, k) => poly(toothPoly(k * ESC.pitch, esc.Rh))).join('');
  const rim = circle(R * 0.78) + crossings(5, R * 0.3, R * 0.64, 1.1, 12);
  return { side: rim + teeth, top: el(teeth, 'steel metal tooth') + el(rim, 'steel metal') + dot([0, 0], 1, 'steel arbor') };
}

// The pallet fork in the escapement's own frame (wheel at the origin, fork angle 0).
export function forkDrawing() {
  const esc = buildEscapement(), P = ESC_LOCAL.P, slot = ESC_LOCAL.forkLen - ESC_LOCAL.jewelR;
  // Each arm runs from the pallet staff to the back half of its stone's nearer long edge, so the end
  // the teeth land on stays in view and no corner of the arm shows past the stone.
  const arm = (s) => {
    const edges = [[s.poly[0], s.poly[1]], [s.poly[3], s.poly[2]]];
    const far = (e) => Math.hypot((e[0][0] + e[1][0]) / 2 - P[0], (e[0][1] + e[1][1]) / 2 - P[1]);
    const [near, back] = far(edges[0]) < far(edges[1]) ? edges : [edges[1], edges[0]];
    const at = (k) => [0, 1].map((c) => { const n = near[0][c] + (near[1][c] - near[0][c]) * k, b = back[0][c] + (back[1][c] - back[0][c]) * k; return n + (b - n) * 0.4; });
    const a = at(0.5), b = at(0.97), m = [(a[0] + b[0]) / 2 - P[0], (a[1] + b[1]) / 2 - P[1]], len = Math.hypot(m[0], m[1]);
    const p1 = [P[0] - (m[1] / len) * 1.2, P[1] + (m[0] / len) * 1.2], p2 = [P[0] + (m[1] / len) * 1.2, P[1] - (m[0] / len) * 1.2];
    const d = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
    return d(p1, a) + d(p2, b) < d(p1, b) + d(p2, a) ? [p1, a, b, p2] : [p1, b, a, p2];
  };
  const y = P[1];
  const lever = [
    [-1.2, y + 0.2], [-0.6, y + slot - 2.1], [-1.9, y + slot + 0.35], [-1.45, y + slot + 0.6], [-0.5, y + slot + 0.15],
    [-0.5, y + slot - 0.75], [0.5, y + slot - 0.75], [0.5, y + slot + 0.15], [1.45, y + slot + 0.6], [1.9, y + slot + 0.35],
    [0.6, y + slot - 2.1], [1.2, y + 0.2],
  ];
  const body = esc.stones.map((s) => poly(arm(s))).join('') + poly(lever) + circle(1.75, P);
  const stones = esc.stones.map((s) => poly(s.poly)).join('');
  return { body, stones, P, top: el(body, 'steel metal') + el(stones, 'ruby stone') + dot(P, 0.6, 'pivot') };
}

// --- parts -----------------------------------------------------------------
// Each part: { id, z, anchor, layers }. A layer is drawn at height z + dz and may
// spin about an arbor: { dz, th, top, side, spin: { key, at, phase } }.
export function buildParts() {
  const esc = buildEscapement();
  const A = ARBOR, parts = [];
  const spin = (key, at, phase = 0) => ({ key, at, phase });

  // 1. main plate, with the lower jewels, banking pins and the winding stem
  {
    const banks = bankingPins().map((c) => dot(toPlate(c), 0.42, 'steel pin')).join('');
    const lower = ['centre', 'third', 'fourth', 'escape', 'pallet', 'balance'].map((k) => jewel(A[k], k === 'centre' ? 1.9 : 1.25)).join('');
    const stem = `<path class="steel metal" d="M-1.5 -64H1.5V-100H-1.5Z"/>${el(blob([[-6.5, -101], [6.5, -101], [7.5, -114], [-7.5, -114]], 0.5), 'steel metal crown')}`
      + [-5, -2.5, 0, 2.5, 5].map((x) => `<path class="slot" d="M${x} -102.5V-112.5"/>`).join('');
    const recess = dot(A.barrel, PR.barrel + 3.2, 'recess') + dot(A.balance, BALANCE_R + 2.2, 'recess');
    parts.push({
      id: 'plate', z: Z.plate, anchor: polar(78, 62),
      layers: [{ dz: 0, th: 1.7, sides: 5, side: circle(PLATE_R), top: stem + dot([0, 0], PLATE_R, 'plate') + dot([0, 0], PLATE_R - 3, 'plate-line') + recess + lower + banks + screw(polar(90, 200), 2.4, 10) + screw(polar(90, 20), 2.4, 70) + screw(polar(90, 108), 2.4, 140) }],
    });
  }

  // 2. escape wheel and its pinion
  {
    const ew = escapeDrawing(), pn = pinion(TEETH.escapePinion, PR.escapePinion);
    parts.push({
      id: 'escape', z: Z.escape, anchor: A.escape,
      layers: [
        { dz: 0, th: 0.3, sides: 2, side: ew.side, top: ew.top, spin: spin('escape', A.escape, PHASE.escape) },
        { dz: 1.2, th: 0.8, sides: 3, side: pn.side, top: pn.top, spin: spin('escape', A.escape, PHASE.escapePinion) },
      ],
    });
  }

  // 3. pallet fork: two ruby stones, the anchor that holds them, the lever and its fork
  {
    const fk = forkDrawing();
    const place = `translate(${f(A.escape[0])} ${f(A.escape[1])}) rotate(${f(ESC.axis - 90)})`;
    parts.push({
      id: 'fork', z: Z.fork, anchor: A.pallet,
      layers: [{ dz: 0, th: 0.3, sides: 2, side: fk.body, place, top: fk.top, spin: spin('fork', ESC_LOCAL.P, 0) }],
    });
  }

  // 4. fourth wheel (one turn a minute) and its pinion
  {
    const w = wheel(TEETH.fourth, PR.fourth), pn = pinion(TEETH.fourthPinion, PR.fourthPinion);
    parts.push({ id: 'fourth', z: Z.fourth, anchor: A.fourth, layers: [
      { dz: 0, th: 0.3, sides: 2, ...w, spin: spin('fourth', A.fourth, PHASE.fourth) },
      { dz: 2, th: 0.8, sides: 3, ...pn, spin: spin('fourth', A.fourth, PHASE.fourthPinion) },
    ] });
  }

  // 5. barrel: a toothed drum with the mainspring inside (drawn without its lid)
  {
    const g = gearOutline(TEETH.barrel, PR.barrel), M = MAINSPRING;
    parts.push({ id: 'barrel', z: Z.barrel, anchor: A.barrel, layers: [{
      dz: 0, th: 2.2, sides: 6, side: g.d,
      top: el(g.d, 'brass metal') + dot([0, 0], M.wall + 0.9, 'well') + `<path class="mainspring" d="${mainspringPath(0.85)}"/>` + dot([0, 0], M.arbor, 'steel arbor') + dot([0, 0], 1.3, 'pivot'),
      spin: spin('barrel', A.barrel, PHASE.barrel),
    }] });
  }

  // 6. balance wheel, with the roller and impulse jewel underneath
  {
    const R = BALANCE_R, toFork = ESC.axis + 180;
    const rim = circle(R) + crossings(3, 2.7, R - 2.5, 2.3, toFork + 60);
    const jr = ESC_LOCAL.jewelR;
    parts.push({ id: 'balance', z: Z.balance, anchor: A.balance, layers: [
      { dz: ROLLER.dz, th: ROLLER.th, sides: 2, side: circle(ROLLER.r), top: dot([0, 0], ROLLER.r, 'steel metal roller') + dot(polar(jr, toFork), 0.42, 'ruby stone'), spin: spin('balance', A.balance, 0) },
      { dz: 0, th: 0.55, sides: 3, side: rim, top: el(rim, 'gold metal') + dot([0, 0], 1.1, 'steel arbor'), spin: spin('balance', A.balance, 0) },
    ] });
  }

  // 7. centre wheel (one turn an hour) and its pinion
  {
    const w = wheel(TEETH.centre, PR.centre, { spokes: 4 }), pn = pinion(TEETH.centrePinion, PR.centrePinion);
    parts.push({ id: 'centre', z: Z.centre, anchor: A.centre, layers: [
      { dz: -1.9, th: 0.9, sides: 3, ...pn, spin: spin('centre', A.centre, PHASE.centrePinion) },
      { dz: 0, th: 0.3, sides: 2, ...w, spin: spin('centre', A.centre, PHASE.centre) },
    ] });
  }

  // 8. hairspring
  parts.push({ id: 'hairspring', z: Z.hairspring, anchor: polar(HAIRSPRING.r1 - 2, 200, A.balance), layers: [{
    dz: 0, th: 0, sides: 0, side: '',
    top: `<path class="hairspring" d="${hairspringPath(0)}"/>${dot([0, 0], HAIRSPRING.r0, 'steel collet')}${dot(polar(HAIRSPRING.r1, HAIRSPRING.stud), 0.9, 'steel pin')}`,
    place: `translate(${f(A.balance[0])} ${f(A.balance[1])})`,
  }] });

  // 9. third wheel and its pinion
  {
    const w = wheel(TEETH.third, PR.third), pn = pinion(TEETH.thirdPinion, PR.thirdPinion);
    parts.push({ id: 'third', z: Z.third, anchor: A.third, layers: [
      { dz: -1, th: 0.8, sides: 3, ...pn, spin: spin('third', A.third, PHASE.thirdPinion) },
      { dz: 0, th: 0.3, sides: 2, ...w, spin: spin('third', A.third, PHASE.third) },
    ] });
  }

  // 10. balance cock: the bridge that holds the balance's upper pivot
  {
    const B = A.balance, foot = [...arcPts(97, 146, 116), polar(80, 117), polar(77, 128), polar(80, 143)];
    const arm = [polar(78, 125), polar(80, 119), [B[0] - 4, B[1] + 6.4], [B[0] + 4.8, B[1] + 4.4], [B[0] + 5.6, B[1] - 3.6], [B[0] - 1.5, B[1] - 6.4], polar(79, 136)];
    const d = blob(foot, 0.35) + blob(arm, 0.6);
    parts.push({ id: 'cock', z: Z.cock, anchor: polar(84, 131), layers: [{ dz: 0, th: 0.8, sides: 4, side: d, top: el(d, 'bridge metal') + finish(d) + jewel(B, 1.5) + screw(polar(88, 131), 2.6, 80) }] });
  }

  // 11. train bridge: upper pivots of the third, fourth and escape wheels
  {
    const E = A.escape;
    const pts = [...arcPts(97, -15, 60), [24, 62], [9, 46], [E[0] - 1.5, E[1] + 4], [E[0] - 5, E[1] - 1], [E[0], E[1] - 6], [3, 24], [5, 14], [15, 1], [26, -8], [44, -17]];
    const d = blob(pts, 0.55);
    parts.push({ id: 'trainBridge', z: Z.trainBridge, anchor: polar(72, 28), layers: [{
      dz: 0, th: 0.8, sides: 4, side: d,
      top: el(d, 'bridge metal') + finish(d) + jewel(A.third) + jewel(A.fourth) + jewel(A.escape, 1.2) + screw(polar(86, -6), 2.6, 20) + screw(polar(86, 50), 2.6, 115),
    }] });
  }

  // 12. barrel bridge: holds the barrel arbor and the centre wheel's upper pivot
  {
    const pts = [...arcPts(97, 170, 340), [42, -23], [23, -13], [13, -1], [9, 9], [0, 11], [-9, 9], [-30, 15]];
    const d = blob(pts, 0.5);
    parts.push({ id: 'barrelBridge', z: Z.barrelBridge, anchor: polar(80, 198), layers: [{
      dz: 0, th: 0.8, sides: 4, side: d,
      top: el(d, 'bridge metal') + finish(d) + jewel(A.centre, 1.9) + screw(polar(86, 182), 2.6, 60) + screw(polar(86, 328), 2.6, 5) + screw(polar(84, 250), 2.6, 100),
    }] });
  }

  // 13. winding wheels: crown wheel, ratchet wheel on the barrel arbor, and the click
  {
    const rw = gearOutline(TEETH.ratchet, PR.ratchet, { flank: 0.3 }), cw = gearOutline(TEETH.crown, PR.crown, { flank: 0.3 });
    // The click trails the way the ratchet turns when wound (clockwise), so teeth ride under it one way only.
    const clickAt = polar(rw.tip + 3.4, 150, A.ratchet), tipAt = polar(rw.root + 0.2, 174, A.ratchet);
    const click = blob([polar(2.3, 60, clickAt), polar(2.3, 180, clickAt), polar(2.3, 300, clickAt), tipAt], 0.5);
    parts.push({ id: 'winding', z: Z.winding, anchor: polar(PR.ratchet * 0.6, 200, A.ratchet), layers: [
      { dz: 0, th: 0.45, sides: 3, side: cw.d, top: el(cw.d + circle(PR.crown * 0.55), 'steel metal') + screw([0, 0], PR.crown * 0.36, 40), spin: spin('crown', A.crown, PHASE.crown) },
      { dz: 0, th: 0.45, sides: 3, side: rw.d, top: el(rw.d + circle(PR.ratchet * 0.62), 'steel metal') + dot([0, 0], PR.ratchet * 0.62, 'steel-plain') + screw([0, 0], PR.ratchet * 0.2, 0), spin: spin('ratchet', A.ratchet, PHASE.ratchet) },
      { dz: 0, th: 0.45, sides: 3, side: click, top: el(click, 'steel metal') + screw(clickAt, 1.1, 20) },
    ] });
  }

  parts.sort((a, b) => a.z - b.z);
  parts.forEach((p, i) => { p.rank = i; });
  return parts;
}

// The route power takes, arbor to arbor, for the orange line on the running view.
export const POWER_PATH = ['barrel', 'centre', 'third', 'fourth', 'escape', 'pallet', 'balance'];
