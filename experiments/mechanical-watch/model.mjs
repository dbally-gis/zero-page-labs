// Geometry of the teaching movement: where every arbor sits, how many teeth each
// wheel has, and the exact shapes of the lever escapement. Pure functions, no DOM.
//
// Coordinates are SVG-style (x right, y down), so a positive angle is clockwise
// on screen. The main plate is a circle of radius 100 centred on the centre wheel.

export const DEG = Math.PI / 180;
export const polar = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
export const rot = (p, deg, c = [0, 0]) => {
  const s = Math.sin(deg * DEG), k = Math.cos(deg * DEG), x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * k - y * s, c[1] + x * s + y * k];
};
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// --- Going train -----------------------------------------------------------
// A classic 18,000-beat train: 64/8, 60/8, 70/7 and a 15-tooth escape wheel.
export const TEETH = {
  barrel: 84, centrePinion: 12,
  centre: 64, thirdPinion: 8,
  third: 60, fourthPinion: 8,
  fourth: 70, escapePinion: 7,
  escape: 15,
  ratchet: 48, crown: 28,
};
export const BARREL_TURNS = 6.5;      // turns of the barrel from full to empty: chosen, not derived
export const BEATS_PER_HOUR = (TEETH.centre / TEETH.thirdPinion) * (TEETH.third / TEETH.fourthPinion)
  * (TEETH.fourth / TEETH.escapePinion) * TEETH.escape * 2;

// Turns of each arbor per turn of the escape wheel (sign = direction on screen,
// positive clockwise). The escape wheel turns clockwise seen from the back.
const rFourth = -TEETH.escapePinion / TEETH.fourth;
const rThird = -rFourth * TEETH.fourthPinion / TEETH.third;
const rCentre = -rThird * TEETH.thirdPinion / TEETH.centre;
const rBarrel = -rCentre * TEETH.centrePinion / TEETH.barrel;
export const RATIO = { escape: 1, fourth: rFourth, third: rThird, centre: rCentre, barrel: rBarrel };

// Pitch radii, chosen so each wheel and the pinion it drives share a tooth size.
const PR = { barrel: 34, centre: 26, third: 21, fourth: 19, escape: 9, ratchet: 19, crown: 11.08 };
PR.centrePinion = PR.barrel * TEETH.centrePinion / TEETH.barrel;
PR.thirdPinion = PR.centre * TEETH.thirdPinion / TEETH.centre;
PR.fourthPinion = PR.third * TEETH.fourthPinion / TEETH.third;
PR.escapePinion = PR.fourth * TEETH.escapePinion / TEETH.fourth;
export const PITCH_RADIUS = PR;

// Arbor positions. Each is placed at the meshing distance from its driver.
const centre = [0, 0];
const barrel = polar(PR.barrel + PR.centrePinion, 235, centre);
const third = polar(PR.centre + PR.thirdPinion, 20, centre);
const fourth = polar(PR.third + PR.fourthPinion, 125, third);
const escape = polar(PR.fourth + PR.escapePinion, 150, fourth);

// --- Lever escapement ------------------------------------------------------
// Textbook club-tooth proportions (equidistant lockings). Angles in degrees.
export const ESC = {
  teeth: TEETH.escape,
  R: PR.escape,           // radius of the teeth's locking corners
  span: 60,               // pallets embrace 2.5 tooth spaces
  lock: 1.5,              // fork angle
  slide: 0.25,            // run to the banking after the drop
  palletLift: 5.5,        // fork angle given by the pallet's impulse face
  toothLift: 3,           // fork angle given by the tooth's impulse face
  palletWidth: 6,         // wheel angle
  toothWidth: 4.5,        // wheel angle
  drawEntry: 12, drawExit: 12,
  undercut: 24,
  liftAngle: 51,          // balance arc during which the jewel is in the fork
  axis: 100,              // screen direction from escape wheel to balance
};
ESC.pitch = 360 / ESC.teeth;
ESC.banking = (ESC.lock + ESC.slide + ESC.palletLift + ESC.toothLift + ESC.slide) / 2; // fork rests at ±this
ESC.unlockAt = ESC.banking - ESC.lock - ESC.slide;   // fork angle at which a locking corner is on the tooth circle

// Local escapement frame: wheel at the origin, pallet arbor P straight "down" the
// local +y axis, balance beyond it. buildEscapement() works in this frame.
const d = ESC.R / Math.cos((ESC.span / 2) * DEG);
const P = [0, d];
const FORK_LEN = 13;                               // pallet arbor to balance arbor
// Jewel radius on the roller, so the fork is exactly at its banking when the
// jewel leaves the slot at half the lift angle.
const tb = Math.tan(ESC.banking * DEG), hl = (ESC.liftAngle / 2) * DEG;
const JEWEL_R = FORK_LEN * tb / (Math.sin(hl) + tb * Math.cos(hl));
export const ESC_LOCAL = { P, B: [0, d + FORK_LEN], forkLen: FORK_LEN, jewelR: JEWEL_R };

const lineHit = (o1, a1, o2, a2) => {     // intersection of two rays given origin + direction angle
  const d1 = polar(1, a1), d2 = polar(1, a2);
  const det = d1[0] * -d2[1] + d2[0] * d1[1];
  const t = ((o2[0] - o1[0]) * -d2[1] + d2[0] * (o2[1] - o1[1])) / det;
  return add(o1, d1, t);
};

function stone(kind) {
  // Drafted at the fork angle where its locking corner sits on the tooth circle,
  // then turned back into the fork's own frame (fork angle 0).
  const entry = kind === 'entry';
  const at = 90 + (entry ? -1 : 1) * ESC.span / 2;          // 60 or 120
  const L = polar(ESC.R, at);
  const face = at + (entry ? ESC.drawEntry : ESC.drawExit);  // direction of the locking face, away from the wheel
  const fromP = Math.atan2(L[1] - P[1], L[0] - P[0]) / DEG;  // ray from the pallet arbor to the locking corner
  const Dc = lineHit([0, 0], at + ESC.palletWidth, P, fromP + (entry ? -1 : 1) * ESC.palletLift);
  const len = ESC.R * 0.5;
  const u = polar(1, face);
  const poly = [L, add(L, u, len), add(Dc, u, len), Dc];
  const draftAngle = entry ? -ESC.unlockAt : ESC.unlockAt;
  return { kind, poly: poly.map((p) => rot(p, -draftAngle, P)), lockCorner: 0, letOff: 3 };
}

function heelRadius() {
  // The heel is where the entry pallet's let-off corner sits after the whole lift.
  const s = stone('entry');
  const end = rot(s.poly[3], -ESC.unlockAt + ESC.palletLift + ESC.toothLift, P);
  return Math.hypot(end[0], end[1]);
}

export function toothPoly(tipDeg, Rh) {
  const R = ESC.R, a = tipDeg;
  const T = polar(R, a);
  return [
    T,
    polar(Rh, a - ESC.toothWidth),            // heel
    polar(R * 0.965, a - ESC.toothWidth - 0.9),
    polar(R * 0.9, a - 6.8),
    polar(R * 0.74, a - 12.5),                // root, trailing side
    polar(R * 0.74, a - 9),                   // root, leading side
    add(T, polar(R * 0.11, a + 180 + ESC.undercut)),
  ];
}

// --- Polygon contact -------------------------------------------------------
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const segHit = (a, b, c, e) => {
  const d1 = cross(c, e, a), d2 = cross(c, e, b), d3 = cross(a, b, c), d4 = cross(a, b, e);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
};
const inside = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
export function polysOverlap(A, B) {
  for (let i = 0; i < A.length; i++) {
    const a = A[i], b = A[(i + 1) % A.length];
    for (let j = 0; j < B.length; j++) if (segHit(a, b, B[j], B[(j + 1) % B.length])) return true;
  }
  return inside(A[0], B) || inside(B[0], A);
}

// --- Contact tables --------------------------------------------------------
// For each fork angle, the range of wheel angles (tip of one tooth, modulo the
// pitch) at which a tooth would be inside each pallet stone. The wheel can turn
// until the next tooth reaches the start of such a range.
let cached = null;
export function buildEscapement() {
  if (cached) return cached;
  const stones = [stone('entry'), stone('exit')];
  const Rh = heelRadius();
  const A = ESC.banking, STEP = 0.05, N = Math.round((2 * A) / STEP);
  const hits = (s, alpha, w) => polysOverlap(s.poly.map((p) => rot(p, alpha, P)), toothPoly(w, Rh));
  const table = stones.map((s, si) => {
    const centreDeg = 90 + (si === 0 ? -1 : 1) * ESC.span / 2;
    const start = new Float64Array(N + 1).fill(NaN), end = new Float64Array(N + 1).fill(NaN);
    for (let i = 0; i <= N; i++) {
      const alpha = -A + i * STEP;
      // One full pitch, starting just behind the stone so a blocked range is never cut in two.
      const lo = centreDeg - ESC.pitch / 4, n = 240, dw = ESC.pitch / n;
      let first = -1, last = -1;
      for (let k = 0; k < n; k++) if (hits(s, alpha, lo + k * dw)) { if (first < 0) first = k; last = k; }
      if (first < 0) continue;
      const refine = (free, blocked) => {
        for (let it = 0; it < 18; it++) { const m = (free + blocked) / 2; if (hits(s, alpha, m)) blocked = m; else free = m; }
        return free;
      };
      start[i] = refine(lo + (first - 1) * dw, lo + first * dw);
      end[i] = refine(lo + (last + 1) * dw, lo + last * dw);
    }
    return { start, end };
  });
  cached = { stones, Rh, table, STEP, N, A };
  return cached;
}

// Interpolated start/end of a stone's blocked range at fork angle alpha (NaN if the stone is clear).
export function blocked(esc, si, alpha) {
  const x = Math.min(esc.N, Math.max(0, (alpha + esc.A) / esc.STEP));
  const i = Math.min(esc.N - 1, Math.floor(x)), f = x - i, t = esc.table[si];
  const s0 = t.start[i], s1 = t.start[i + 1];
  if (Number.isNaN(s0) && Number.isNaN(s1)) return null;
  if (Number.isNaN(s0)) return f > 0.5 ? { start: s1, end: t.end[i + 1] } : null;
  if (Number.isNaN(s1)) return f <= 0.5 ? { start: s0, end: t.end[i] } : null;
  return { start: s0 + (s1 - s0) * f, end: t.end[i] + (t.end[i + 1] - t.end[i]) * f };
}

// Fork angle for a balance angle: the jewel drives the fork while it is in the slot.
export function forkAngle(theta) {
  const half = ESC.liftAngle / 2;
  if (theta >= half) return -ESC.banking;
  if (theta <= -half) return ESC.banking;
  return -Math.atan2(JEWEL_R * Math.sin(theta * DEG), FORK_LEN - JEWEL_R * Math.cos(theta * DEG)) / DEG;
}

// --- Placement on the plate -------------------------------------------------
const escTurn = ESC.axis - 90;
export const toPlate = (p) => add(rot(p, escTurn), escape);
const pallet = toPlate(P);
const balance = toPlate(ESC_LOCAL.B);
const crownWheel = [0, -52];
PR.crown = dist(barrel, crownWheel) * TEETH.crown / (TEETH.crown + TEETH.ratchet);   // share the gap by tooth count
PR.ratchet = dist(barrel, crownWheel) - PR.crown;

export const ARBOR = { centre, barrel, third, fourth, escape, pallet, balance, ratchet: barrel, crown: crownWheel };
export const ESC_TURN = escTurn;
export const PLATE_R = 100;
export const BALANCE_R = 22;

// Height of each part's top face above the plate, low to high. Parts that
// overlap seen from above sit at different heights; test_mechanical_watch checks it.
export const Z = {
  plate: 0, escape: 1.2, fork: 1.25, fourth: 2.4, barrel: 3.0, balance: 3.2, centre: 3.4,
  hairspring: 3.9, third: 4.4, cock: 4.9, trainBridge: 5.4, barrelBridge: 5.4, winding: 6.0,
};

// Local tooth phase of every wheel and pinion, so that meshing teeth interleave.
// phaseFor(known phase, its teeth, the other's teeth, direction from known to other).
const meshPhase = (phiA, nA, nB, psi) => psi + 180 - 180 / nB + (nA / nB) * (psi - phiA);
const dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG;
export const PHASE = (() => {
  const ph = { escape: escTurn, escapePinion: 0, fourthPinion: 0, thirdPinion: 0, centrePinion: 0, crown: 0 };
  ph.fourth = meshPhase(ph.escapePinion, TEETH.escapePinion, TEETH.fourth, dir(escape, fourth));
  ph.third = meshPhase(ph.fourthPinion, TEETH.fourthPinion, TEETH.third, dir(fourth, third));
  ph.centre = meshPhase(ph.thirdPinion, TEETH.thirdPinion, TEETH.centre, dir(third, centre));
  ph.barrel = meshPhase(ph.centrePinion, TEETH.centrePinion, TEETH.barrel, dir(centre, barrel));
  ph.ratchet = meshPhase(ph.crown, TEETH.crown, TEETH.ratchet, dir(crownWheel, barrel));
  return ph;
})();
