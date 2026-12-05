// A flight in a steady crosswind, seen from the side. Same engine, mass and drag as model.mjs,
// plus three things wind adds: the rod's tilt, the rocket turning into the wind, and drift under the parachute.
// x runs downwind (the way the wind blows), y up; metres and seconds. Pure functions only.

import { thrustAt, impulse, G, AIR } from './model.mjs';

export const MPH = 0.44704;           // m/s in one mph
export const ROD_M = 0.9;             // launch rod length: our assumption (about 3 ft)
export const CHUTE_CD = 0.75;         // flat plastic parachute drag coefficient: our assumption
export const STREAMER_SINK = 7;       // streamer fall speed, m/s (about 16 mph): our assumption
export const LOW_DEPLOY_FT = 30;      // below this the parachute or streamer opened too low to be safe: our rule of thumb

/**
 * kit: { massKg, diameterM, recovery, chuteIn }   motor: as in model.mjs
 * windMS: wind speed (blows toward +x)   tiltDeg: rod tilt from vertical, + leans downwind, − into the wind
 * Assumptions: the wind is the same at every height; once off the rod the rocket points straight into the
 * air flowing past it (it weathercocks at once); the rocket and its parachute come down together.
 */
export function flyInWind({ kit, motor, delayS, windMS, tiltDeg, cd = 0.75, dt = 0.001 }) {
  const area = Math.PI * (kit.diameterM / 2) ** 2;
  const chuteArea = kit.chuteIn ? Math.PI * (kit.chuteIn * 0.0254 / 2) ** 2 : 0;
  const total = impulse(motor.samples);
  const burnoutT = motor.samples.at(-1).time;
  const rad = tiltDeg * Math.PI / 180;
  let hx = Math.sin(rad), hy = Math.cos(rad);  // which way the nose points
  let t = 0, x = 0, y = 0, vx = 0, vy = 0, spent = 0, onRod = true, deploy = null, apogee = { t: 0, x: 0, y: 0 };
  const track = [{ t: 0, x: 0, y: 0 }];
  const every = Math.round(0.05 / dt);
  for (let i = 1; i < 300 / dt; i++) {
    const f = thrustAt(motor.samples, t);
    const mass = kit.massKg + motor.totalMassKg - motor.propMassKg * Math.min(1, spent / total);
    const rx = vx - windMS, ry = vy, rs = Math.hypot(rx, ry);   // the rocket's motion through the air
    let ax, ay;
    if (deploy && kit.recovery === 'streamer') {
      vx = windMS; vy = -STREAMER_SINK; ax = 0; ay = 0;          // falls at a steady speed, carried by the wind
    } else if (deploy) {
      const k = 0.5 * AIR * CHUTE_CD * chuteArea * rs / mass;    // parachute drag against the air flowing past
      ax = -k * rx; ay = -k * ry - G;
    } else {
      if (!onRod && rs > 0.1) { hx = rx / rs; hy = ry / rs; }    // weathercocks: nose into the airflow
      const k = 0.5 * AIR * cd * area * rs / mass;
      ax = f * hx / mass - k * rx; ay = f * hy / mass - k * ry - G;
      if (onRod) {                                               // the rod only lets it slide along its length
        let along = ax * hx + ay * hy;
        if (vx * hx + vy * hy <= 0 && along < 0) along = 0;      // sits on the pad until thrust beats its weight
        ax = along * hx; ay = along * hy;
      }
    }
    spent += f * dt;
    vx += ax * dt; vy += ay * dt;
    x += vx * dt; y += vy * dt;
    t = i * dt;
    if (onRod && Math.hypot(x, y) >= ROD_M) onRod = false;
    if (y > apogee.y) apogee = { t, x, y };
    if (!deploy && y > 0 && t >= burnoutT + delayS) deploy = { t, x, y };
    if (i % every === 0) track.push({ t, x, y });
    if (y < 0 && t > burnoutT) {                                 // back on the ground
      const back = y / vy;                                       // step back to where it crossed y = 0
      x -= vx * back; t -= back; y = 0;
      track.push({ t, x, y });
      break;
    }
  }
  const crashed = !deploy;                                        // hit the ground before the charge fired
  deploy ??= { t, x, y };
  const tooLow = !crashed && deploy.y < LOW_DEPLOY_FT * 0.3048;   // opened, but only just above the ground
  return {
    track, apogeeM: apogee.y, apogeeX: apogee.x, apogeeT: apogee.t,
    deployX: deploy.x, deployY: deploy.y, deployT: deploy.t,
    landX: x, landT: t, driftM: x - deploy.x, crashed, tooLow,
  };
}

/** A flight's stars: none if it crashed or opened too low to be safe, otherwise by where it landed. */
export const score = (r, fieldFt) => (r.crashed || r.tooLow ? 0 : stars(r.landX / 0.3048, fieldFt));

/** The game draws the wind blowing either way across the screen (dir +1: left to right). The model's +x is always downwind. */
export const modelTilt = (screenDeg, dir) => screenDeg * dir;
export const screenX = (modelX, dir) => modelX * dir;

/** Stars for a landing: 0 outside the field, 1 inside, 2 inside the middle half, 3 inside the middle quarter. */
export function stars(landFt, fieldFt) {
  const d = Math.abs(landFt), half = fieldFt / 2;
  if (d > half) return 0;
  if (d > half / 2) return 1;
  if (d > half / 4) return 2;
  return 3;
}
