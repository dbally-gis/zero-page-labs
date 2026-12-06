// Time from flow: an outflow water clock, a constant-head inflow clock, an hourglass and Su Song's stepping water wheel.
// Pure functions, so the page and the tests agree.

// ---------- 1. the outflow vessel ----------
// Water leaves through a hole at the bottom at Torricelli's speed √(2gh). A vessel whose radius goes as
// (height)^k has area ∝ h^(2k), so its level falls as dh/dt = −c·h^m with m = ½ − 2k.
// Solving, with the run set to empty the vessel in a time T: h(t) = H (1 − t/T)^(1/(1−m)).
export const fallExponent = (k) => 1 / (1 - (0.5 - 2 * k));   // 1/(1−m)
export const level = (t, T, k, H = 1) => (t >= T ? 0 : H * (1 - t / T) ** fallExponent(k));
export const rate = (t, T, k, H = 1, dt = 1e-4) => (level(Math.max(0, t - dt), T, k, H) - level(Math.min(T, t + dt), T, k, H)) / (2 * dt);
// the marks for each of n equal parts of the run, as heights from the bottom
export const marks = (n, k, H = 1) => Array.from({ length: n + 1 }, (_, i) => H * (1 - i / n) ** fallExponent(k));
export const EVEN_K = 0.25;                                   // radius ∝ h^¼: the level falls evenly

// ---------- 2. the inflow clock ----------
// Water flows into a cylinder from a supply tank. If the supply's head is held constant by an overflow,
// the inflow is constant and the float rises evenly; if the supply simply drains, its head falls and so does the inflow.
export function inflowLevel(t, T, constantHead) {
  if (constantHead) return Math.min(1, t / T);
  // a draining cylindrical supply sized to give the same total in time T: delivered fraction 1 − (1 − t/T)²
  return t >= T ? 1 : 1 - (1 - t / T) ** 2;
}

// ---------- 3. the hourglass ----------
// Grains arch over the neck and the walls carry the weight above, so the flow does not depend on how much sand is left.
// Beverloo's rule: mass flow ∝ ρ √g (D − k·d)^2.5, with D the neck width, d the grain size and k a constant.
export const BEVERLOO_K = 1.5;   // k lies between 1 and 2 for most grains (Mankoc et al.)
export const sandFlow = (D, d, kk = BEVERLOO_K) => Math.max(0, D - kk * d) ** 2.5;
export const sandRunTime = (D, d, ref = { D: 4, d: 0.2, minutes: 60 }) => ref.minutes * sandFlow(ref.D, ref.d) / sandFlow(D, d);
export const sandLeft = (t, T) => Math.max(0, 1 - t / T);    // fraction left in the top bulb: a straight line

// ---------- 4. Su Song's water wheel ----------
// A constant stream fills the bucket at the top of the wheel's working side. Until it is full, a steelyard holds it;
// when the bucket outweighs the counterweight it tips the steelyard, a lock lifts, the wheel turns one spoke and locks again.
export const WHEEL = { buckets: 36, fillS: 24 };            // 36 scoops fill in one ke of 14 min 24 s (Needham), so about 24 s each
export function wheel(t, { buckets, fillS } = WHEEL, stepS = 1.2) {
  const n = Math.floor(t / fillS), into = t - n * fillS;
  const stepping = into < stepS && n > 0;                    // the first moments after a release: the wheel turns one spoke
  const turn = (n - (stepping ? 1 - ease(into / stepS) : 0)) * (360 / buckets);
  return { steps: n, fill: stepping ? 0 : (into - (n > 0 ? stepS : 0)) / (fillS - (n > 0 ? stepS : 0)), stepping, angle: turn };
}
const ease = (x) => 1 - (1 - x) ** 3;
