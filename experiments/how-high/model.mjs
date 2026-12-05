// Straight-up flight of a model rocket: thrust from a measured curve, gravity, and air drag.
// Pure functions only, so the page and the tests run the same numbers.

export const G = 9.80665;          // standard gravity, m/s²
export const AIR = 1.225;          // sea-level air density, kg/m³ (standard atmosphere)
export const FT = 0.3048;

/** Thrust in newtons at time t (s), interpolated between the curve's samples; zero after the last. */
export function thrustAt(samples, t) {
  if (t <= 0) return 0;
  let prevT = 0, prevF = 0;
  for (const { time, thrust } of samples) {
    if (t <= time) return prevF + (thrust - prevF) * (t - prevT) / (time - prevT);
    prevT = time; prevF = thrust;
  }
  return 0;
}

/** Total impulse (N·s) under the curve, trapezoid rule from (0, 0). */
export function impulse(samples) {
  let total = 0, prevT = 0, prevF = 0;
  for (const { time, thrust } of samples) {
    total += (time - prevT) * (thrust + prevF) / 2;
    prevT = time; prevF = thrust;
  }
  return total;
}

/**
 * Fly one rocket on one engine.
 * kit: { massKg, diameterM }   motor: { samples, totalMassKg, propMassKg }   delayS: seconds after burnout
 * cd: drag coefficient (our assumption, not a measured value)
 */
export function simulate({ kit, motor, delayS, cd = 0.75, dt = 0.001 }) {
  const area = Math.PI * (kit.diameterM / 2) ** 2;
  const total = impulse(motor.samples);
  const burnoutT = motor.samples[motor.samples.length - 1].time;
  const ejectT = burnoutT + delayS;
  let t = 0, h = 0, v = 0, spent = 0;
  let maxV = 0, apogee = { t: 0, h: 0 }, eject = null;
  const track = [{ t: 0, h: 0, v: 0 }];
  const every = Math.round(0.02 / dt);
  for (let i = 1; t < 60; i++) {
    const f = thrustAt(motor.samples, t);
    const mass = kit.massKg + motor.totalMassKg - motor.propMassKg * Math.min(1, spent / total);
    const drag = 0.5 * AIR * cd * area * v * Math.abs(v);
    const a = (f - drag) / mass - G;
    spent += f * dt;
    v += a * dt;
    h += v * dt;
    t = i * dt;
    if (h < 0) { h = 0; v = Math.max(v, 0); }   // the pad holds it until thrust beats its weight
    if (v > maxV) maxV = v;
    if (h > apogee.h) apogee = { t, h };
    if (!eject && t >= ejectT) eject = { t, h, v };
    if (i % every === 0) track.push({ t, h, v });
    if (eject && t > apogee.t + 0.05 && v < 0) break;
  }
  const late = eject.t - apogee.t;           // + : charge fires after the top; − : before it
  return {
    apogeeM: apogee.h, apogeeT: apogee.t, burnoutT, ejectT, maxV,
    ejectAtT: eject.t, ejectAltM: eject.h, ejectV: eject.v, lateS: late,
    bestDelayS: Math.max(0, apogee.t - burnoutT),
    track,
  };
}

/** Plain-language verdict on the delay: when the parachute comes out, relative to the top. */
export function delayVerdict(r) {
  const s = Math.round(Math.abs(r.lateS) * 10) / 10;   // judged on the tenth the page shows
  if (s <= 1) return 'good';
  return r.lateS < 0 ? 'early' : 'late';
}
