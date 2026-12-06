// The longcase clock as arithmetic and geometry: a falling weight, a gear train, an anchor escapement and a seconds pendulum.
// Pure functions plus one small escapement solver, so the page and the tests agree.

export const DEG = Math.PI / 180;
export const G = 9.80665;                 // standard gravity, m/s²

// ---------- the going train (8-day longcase) ----------
// Barrel (great) wheel 96 → centre pinion 8: the barrel turns once in 12 hours.
// Centre 64 → third pinion 8, third 60 → escape pinion 8 (Beckett: pinions of 8, wheels of 96, 64 and 60): the escape wheel turns 60 times an hour, once a minute.
// Escape wheel 30 teeth, one tooth per two beats: 60 beats a turn, one beat a second.
export const TEETH = { great: 96, centrePinion: 8, centre: 64, thirdPinion: 8, third: 60, escapePinion: 8, escape: 30 };
export const RATIO = {
  // turns of each arbor per turn of the escape wheel (sign: + same way as the escape wheel)
  escape: 1,
  third: -TEETH.escapePinion / TEETH.third,
  centre: (TEETH.escapePinion / TEETH.third) * (TEETH.thirdPinion / TEETH.centre),
  great: -(TEETH.escapePinion / TEETH.third) * (TEETH.thirdPinion / TEETH.centre) * (TEETH.centrePinion / TEETH.great),
};
export const BEATS_PER_ESCAPE_TURN = 2 * TEETH.escape;          // 60
export const ESCAPE_TURN_S = BEATS_PER_ESCAPE_TURN;              // with one-second beats: 60 s
export const centreTurnS = () => ESCAPE_TURN_S / RATIO.centre;   // 3,600 s
export const greatTurnS = () => ESCAPE_TURN_S / -RATIO.great;    // 43,200 s

// ---------- winding ----------
export const RUN_DAYS = 8;
export const RUN_S = RUN_DAYS * 86400;
export const KEY_TURN_S = greatTurnS();                          // the key turns the barrel: one turn is 12 hours of running
export const FULL_TURNS = RUN_S / KEY_TURN_S;                    // 16

// ---------- the pendulum ----------
// A simple pendulum swings from one side to the other in π√(L/g). For one second a swing, L = g/π².
export const L0 = G / Math.PI ** 2;                              // ≈ 0.9940 m
export const beatS = (L) => Math.PI * Math.sqrt(L / G);          // one swing, one side to the other
// circular error: a wider arc swings a little slower. θ0 in radians, first term of the series.
export const circular = (theta0) => 1 + theta0 ** 2 / 16;
// seconds a day gained (+) or lost (−) by a clock whose beat is b seconds, against one-second beats
export const rateOf = (b) => 86400 * (1 / b - 1);
export const nutRate = (dL) => rateOf(beatS(L0 + dL));            // dL in metres
export const arcRate = (theta0, ref = 0) => 86400 * (circular(ref) / circular(theta0) - 1);

// Rod materials: linear expansion per °C. Wood is along the grain. Set at 20 °C.
export const T_SET = 20;
export const RODS = {
  steel: { name: 'Steel', alpha: 11.5e-6 },
  brass: { name: 'Brass', alpha: 19e-6 },
  wood: { name: 'Wood', alpha: 4e-6 },
  comp: { name: 'Compensated', alpha: 0 },
};
// the bob rides on the rod, so the rod's growth lengthens the pendulum
export const tempLength = (rod, T) => L0 * RODS[rod].alpha * (T - T_SET);
export const tempRate = (rod, T) => rateOf(beatS(L0 + tempLength(rod, T)));

// ---------- escapement geometry (escape-wheel centre at the origin, y down, angles clockwise from the top) ----------
export const ESC = {
  R: 14,                       // tip radius of the escape wheel
  pitch: 360 / TEETH.escape,   // 12°
  pivot: [0, -14 * Math.SQRT2],// anchor arbor straight above the wheel, so the pallets straddle 90° of it: 7½ teeth
};
export const polar = (r, psi) => [r * Math.sin(psi * DEG), -r * Math.cos(psi * DEG)];
export const angleOf = ([x, y]) => Math.atan2(x, -y) / DEG;
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;      // [−180, 180)

// Each pallet's working face, as [tip, heel] at rest. The tip is inside the tooth circle; the heel outside.
// Teeth come at both pallets from the anticlockwise side. Each face leans so that as its pallet withdraws
// the touching point slides clockwise (the tooth follows: impulse) and as it goes in, anticlockwise (the tooth is pushed back: recoil).
export const PALLET = {
  entry: { tip: polar(ESC.R - 0.3, -40), heel: polar(ESC.R + 1.5, -50) },
  exit: { tip: polar(ESC.R - 0.355, 50), heel: polar(ESC.R + 1.5, 40) },   // a shade deeper, so both pallets let go at ±1.34°: the clock is in beat
};

function rot([x, y], a, [cx, cy]) {
  const c = Math.cos(a * DEG), s = Math.sin(a * DEG), dx = x - cx, dy = y - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}
// the anchor turns with the pendulum (α in degrees, + clockwise): the entry pallet lifts out as α grows, the exit pallet goes in
export const anchorPoint = (p, alpha) => rot(p, alpha, ESC.pivot);

// where a pallet face crosses the tooth circle, as an angle; null when the pallet is clear of the teeth
export function crossing(which, alpha) {
  const a = anchorPoint(PALLET[which].tip, alpha), b = anchorPoint(PALLET[which].heel, alpha);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const A = dx * dx + dy * dy, B = 2 * (a[0] * dx + a[1] * dy), C = a[0] ** 2 + a[1] ** 2 - ESC.R ** 2;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;
  const t = (-B + Math.sqrt(disc)) / (2 * A);                 // the root nearer the heel: tip inside, heel outside
  if (t < 0 || t > 1) return null;
  return angleOf([a[0] + t * dx, a[1] + t * dy]);
}

// Tooth i's tip sits at φ + i·pitch. When a pallet first comes into the tooth circle it lands in a gap, and the tooth
// just short of it is the one it will stop; that tooth stays on the pallet, pushed back if need be, until the pallet lifts clear.
function toothBehind(psi, phi) {
  const p = ESC.pitch, d = psi - phi;
  return Math.floor(d / p);                                    // tooth index whose tip is at or short of the crossing
}
const limitOf = (psi, phi, i) => phi + wrap(psi - (phi + i * ESC.pitch));

export const newEscape = (phi = 0) => ({ phi, on: { entry: null, exit: null } });

// One step of the escapement. The pendulum sets α; the weight, when there is one, drives the wheel forward
// as fast as `slew` (degrees per second of clock time) allows; each pallet face is a wall its tooth cannot pass.
export function stepEscape(s, alpha, dt, driven, slew = 300) {
  let lim = Infinity, by = null;
  const on = { ...s.on };
  for (const which of ['entry', 'exit']) {
    const psi = crossing(which, alpha);
    if (psi === null) { on[which] = null; continue; }
    if (on[which] === null) on[which] = toothBehind(psi, s.phi);
    const l = limitOf(psi, s.phi, on[which]);
    if (l < lim) { lim = l; by = which; }
  }
  const free = driven ? s.phi + slew * dt : s.phi;
  const phi = Math.min(free, lim);
  return { phi, on, held: lim <= free && (driven || lim < s.phi), by };
}

// phase names for the inset, from the wheel's motion during a step
export function phaseOf(prev, next, held, eps = 1e-6) {
  if (!held) return next > prev + eps ? 'drop' : 'locked';
  if (next < prev - eps) return 'recoil';
  if (next > prev + eps) return 'impulse';
  return 'locked';
}

// the pendulum's angle: a sine at the beat it is set to
export const pendulumAngle = (amp, phase) => amp * Math.sin(phase);

// hands from the escape wheel's angle: the seconds hand is on the escape arbor
export function hands(phiDeg) {
  return { sec: ((phiDeg % 360) + 360) % 360, min: (((phiDeg / 60) % 360) + 360) % 360, hr: (((phiDeg / 720) % 360) + 360) % 360 };
}

// ---------- the running clock ----------
export const A0 = 2.5;            // the swing each side, degrees, kept up by the escapement
export const A_MIN = 1.4;         // below this, the pallets do not lift clear and no tooth escapes (from the geometry above)
// the pendulum is set (with the rating nut at zero, at 20 °C, swinging A0) to beat exactly once a second
export const L_SET = L0 / circular(A0 * DEG) ** 2;
export const beatAt = ({ dL = 0, rod = 'steel', T = T_SET, amp = A0 } = {}) =>
  beatS(L_SET + dL + L_SET * RODS[rod].alpha * (T - T_SET)) * circular(amp * DEG);
export const rateAt = (o) => rateOf(beatAt(o));
// a legal resting place for the wheel with the pendulum upright: a tooth on the entry pallet's face
export const REST_PHI = (((crossing('entry', 0) % ESC.pitch) + ESC.pitch) % ESC.pitch);
