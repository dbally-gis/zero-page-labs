// The running movement as a small simulation. Pure functions, no DOM.
//
// Two things move on their own: the balance (a spring-and-mass oscillator) and
// the escape wheel (pushed round by the mainspring through the train). They meet
// at the pallet fork. The wheel can only turn as far as the pallet stones let it
// (model.mjs works that out from the real shapes), and whatever turn the stones
// allow while a tooth is pressing on them is handed to the balance as a push.

import { ESC, RATIO, TEETH, BARREL_TURNS, buildEscapement, blocked, forkAngle } from './model.mjs';

export { BARREL_TURNS };

export const BEAT_HZ = 5;                       // 18,000 an hour
const W0 = Math.PI * BEAT_HZ;                   // balance natural frequency, rad/s (2.5 Hz)
const Q = 250;                                  // free balance quality factor
const FORK_DRAG = 1.5;                          // extra damping while the jewel is in the fork, 1/s
const PUSH = 47000;                             // escapement torque on the balance at full wind, deg/s^2 per unit dW/dθ
const WHEEL_ACCEL = 4e7;                        // escape wheel free acceleration at full wind, deg/s^2
const WHEEL_MAX = 8000;                         // top speed between the stones, deg/s
const FREE_RUN = 9.8e5;                         // train speed at the escape wheel with nothing holding it, deg/s
const SPIN_UP = 0.35;                           // seconds to reach free-run speed
const KNOCK = 326;                              // balance angle at which the jewel meets the outside of the fork
export const DT = 1e-4;
export const PARTS = ['mainspring', 'fourth', 'fork', 'hairspring'];

// Hours the model runs on a full wind: barrel turns ÷ barrel turns per hour.
const ESC_TURNS_PER_HOUR = 18000 / (ESC.teeth * 2);
export const HOURS_FULL = BARREL_TURNS / (Math.abs(RATIO.barrel) * ESC_TURNS_PER_HOUR);

// The mainspring's pull at the barrel, as a share of full: a straight-line fall, then nothing once it is empty.
// (Letting it fade to nothing instead leaves the balance parked off-centre on a feeble push, and a watch wound
// slowly from there can stick with a tooth held on a ruby.)
export const torque = (wind) => (wind <= 0 ? 0 : 0.6 + 0.4 * wind);

export function createState(opts = {}) {
  const esc = buildEscapement();
  const s = {
    esc,
    t: 0,
    pushedAt: -1,                              // when power or a part last came back: the first instant of a start
    theta: opts.theta ?? 0, omega: 0,          // balance angle (deg) and speed (deg/s)
    W: 0, wSpeed: 0,                           // escape wheel angle (deg, tip of tooth 0) and speed
    X: 0, xSpeed: 0,                           // the train above the fourth wheel, in escape-wheel degrees
    wind: opts.wind ?? 0.85,                   // mainspring, 0 empty to 1 full
    wound: 0,                                  // total winding given, in barrel-arbor turns
    present: { mainspring: true, fourth: true, fork: true, hairspring: true },
    alpha: 0, contact: -1, phase: 'locked', lockStone: 0,
    beats: 0, lastBeatT: 0, beatGap: 0, side: 0,
    lastZeroT: 0, swingGap: 0, crossings: 0,   // the balance's own passes through centre since the last change of parts
    turns: 0,                                  // turning points seen since the balance last stood still or the parts changed
    span: null,                                // how far the balance has travelled lately (see travel)
    peak: 0, amplitude: 0,
    events: [],                                // 'unlock' | 'impulse' | 'drop' | 'bank', drained by the caller
  };
  // Start with a tooth resting on the entry stone's locking face.
  s.alpha = forkAngle(s.theta);
  still(s);
  const b = blocked(esc, 0, s.alpha) || blocked(esc, 1, s.alpha);
  s.W = b ? b.start : 0;
  s.X = s.W;
  return s;
}

const powered = (s) => s.present.mainspring && s.present.fourth && s.wind > 0;
// How wide the balance would swing on the energy it has now, in degrees (0 without a hairspring: nothing stores it).
const energy = (s) => (s.present.hairspring ? Math.hypot(s.theta, s.omega / W0) : 0);
const LIFT_HALF = ESC.liftAngle / 2;
// Degrees the balance has covered in the last 20 to 40 ms. A tooth chattering against a stone moves it under 0.01°.
const travel = (s) => Math.max(s.span.hi, s.span.phi) - Math.min(s.span.lo, s.span.plo);
const still = (s) => { s.span = { t0: s.t, lo: s.theta, hi: s.theta, plo: s.theta, phi: s.theta }; };
const unmeasured = (s) => { s.crossings = 0; s.swingGap = 0; s.turns = 0; s.amplitude = 0; };

// Next wheel angle at or ahead of W where a tooth meets stone si; also whether W is already inside.
function reach(s, si, alpha) {
  const b = blocked(s.esc, si, alpha);
  if (!b) return null;
  const p = ESC.pitch, k = Math.ceil((s.W - b.start) / p - 1e-9);
  const start = b.start + k * p;                         // first start at or ahead of W
  const prev = start - p, width = b.end - b.start;
  if (s.W - prev < width - 1e-9 && s.W - prev > 1e-9) return { start: prev, end: prev + width, inside: true };
  return { start, inside: false };
}

function slope(s, si, theta) {                           // d(contact angle)/dθ for stone si
  const e = 0.2, a = blocked(s.esc, si, forkAngle(theta - e)), b = blocked(s.esc, si, forkAngle(theta + e));
  if (!a || !b) return 0;
  const g = (b.start - a.start) / (2 * e);
  return Math.abs(g) > 2 ? 0 : g;
}

function stepOnce(s) {
  const dt = DT, P = s.present;
  const tq = powered(s) ? torque(s.wind) : 0;

  // --- balance ---
  const engaged = P.fork && Math.abs(s.theta) < ESC.liftAngle / 2;
  let acc = -(P.hairspring ? W0 * W0 * s.theta : 0) - (W0 / Q + (engaged ? FORK_DRAG : 0)) * s.omega;
  if (engaged && s.contact >= 0 && tq > 0) acc += PUSH * tq * slope(s, s.contact, s.theta);
  if (!P.hairspring) acc -= Math.sign(s.omega) * 40;     // pivot friction: the only thing left to stop it
  s.omega += acc * dt;
  if (!P.hairspring && Math.abs(s.omega) < 0.5 && Math.abs(acc) < 60) s.omega = 0;
  const was = s.theta;
  s.theta += s.omega * dt;
  if (was !== 0 && was * s.theta <= 0) { s.crossings += 1; if (s.crossings >= 2) s.swingGap = s.t - s.lastZeroT; s.lastZeroT = s.t; }
  if (P.fork && Math.abs(s.theta) > KNOCK) { s.theta = Math.sign(s.theta) * KNOCK; s.omega = 0; }   // the pin meets the outside of a horn
  const sp = s.span;                                       // two buckets of 20 ms: the balance's reach over the last 20 to 40 ms
  if (s.t - sp.t0 >= 0.02) { sp.plo = sp.lo; sp.phi = sp.hi; sp.lo = sp.hi = s.theta; sp.t0 = s.t; }
  else if (s.theta < sp.lo) sp.lo = s.theta; else if (s.theta > sp.hi) sp.hi = s.theta;

  // amplitude: the turning point of each swing
  if (Math.abs(s.theta) > s.peak) s.peak = Math.abs(s.theta);
  if (s.theta * s.omega < 0 && s.swinging !== Math.sign(s.omega)) { s.amplitude = s.peak; s.peak = 0; s.swinging = Math.sign(s.omega); s.turns += 1; }

  // --- fork ---
  const alpha = P.fork ? forkAngle(s.theta) : 0;
  const side = alpha <= -ESC.banking + 1e-9 ? -1 : alpha >= ESC.banking - 1e-9 ? 1 : 0;
  if (P.fork && side !== 0 && side !== s.side) {
    if (s.side !== 0 || s.beats > 0) { s.beatGap = s.t - s.lastBeatT; s.lastBeatT = s.t; }
    s.beats += 1; s.side = side; s.events.push('bank');
  }
  s.alpha = alpha;

  // --- escape wheel ---
  const before = s.W;
  let limit = Infinity, hit = -1;
  if (P.fork) {
    for (let si = 0; si < 2; si++) {
      const r = reach(s, si, alpha);
      if (!r) continue;
      if (r.inside) {                                    // the fork moved a stone into a tooth: the tooth gives way
        const back = s.W - r.start, fwd = r.end - s.W;
        if (back <= fwd || tq > 0) { s.W = r.start; limit = r.start; hit = si; } else { s.W = r.end; }
        s.wSpeed = 0;
      } else if (r.start < limit) { limit = r.start; hit = si; }
    }
  }
  let contact = -1;
  if (tq > 0) {
    if (P.fork) {
      s.wSpeed = Math.min(WHEEL_MAX, s.wSpeed + WHEEL_ACCEL * tq * dt);
      const next = s.W + s.wSpeed * dt;
      if (next >= limit) { s.W = limit; s.wSpeed = 0; contact = hit; } else s.W = next;
    } else {
      s.wSpeed += (FREE_RUN * tq - s.wSpeed) * dt / SPIN_UP;
      s.W += s.wSpeed * dt;
    }
  } else {
    // Held by the fork, the escape wheel has next to no momentum and stops as soon as the push does;
    // spinning free with the whole train behind it, it coasts down.
    s.wSpeed *= 1 - Math.min(1, dt * (P.fork ? 400 : 6));
    if (s.wSpeed < 1) s.wSpeed = 0;
    const next = s.W + s.wSpeed * dt;
    if (next >= limit) { s.W = Math.min(s.W, limit); s.wSpeed = 0; } else s.W = next;
  }

  // --- the train above the fourth wheel, and the mainspring ---
  if (P.fourth) { s.X += s.W - before; s.xSpeed = s.wSpeed; }
  else {
    const drive = P.mainspring && s.wind > 0 ? torque(s.wind) : 0;
    if (drive > 0) s.xSpeed += (FREE_RUN * drive - s.xSpeed) * dt / SPIN_UP;
    else { s.xSpeed *= 1 - Math.min(1, dt * 6); if (s.xSpeed < 1) s.xSpeed = 0; }
    s.X += s.xSpeed * dt;
  }
  if (P.mainspring) {
    // Only forward turning spends the spring; a tooth nudged back by a stone does not wind it.
    const turned = Math.max(0, P.fourth ? s.W - before : s.xSpeed * dt) / 360 * Math.abs(RATIO.barrel);
    s.wind = Math.max(0, s.wind - turned / BARREL_TURNS);
  }

  // --- what the escapement is doing, for the caption and the tick ---
  let phase = s.phase;
  if (!P.fork) phase = 'free';
  else if (tq <= 0) phase = 'unpowered';
  else if (contact < 0) phase = 'drop';
  else if (side !== 0) { phase = 'locked'; s.lockStone = contact; }
  else if (contact !== s.lockStone) phase = 'locked';   // landed on the other stone, sliding to the banking
  else phase = s.W < before - 1e-9 ? 'unlocking' : s.W > before + 1e-9 ? 'impulse' : phase === 'locked' ? 'unlocking' : phase;
  if (phase !== s.phase) {
    if (phase === 'unlocking') s.events.push('unlock');
    else if (phase === 'impulse') s.events.push('impulse');
    else if (phase === 'locked' && s.phase === 'drop') s.events.push('drop');
    s.phase = phase;
  }
  s.contact = contact;
  s.t += dt;
  if (s.crossings + s.turns > 0 && !isMoving(s)) unmeasured(s);   // a swing measured before it stood still says nothing now
}

export function step(s, seconds) {
  // Whole steps only; the remainder is carried, so slow motion keeps true time at any frame rate.
  s.carry = (s.carry || 0) + Math.max(0, seconds);
  const n = Math.floor(s.carry / DT + 1e-9);
  s.carry -= n * DT;
  for (let i = 0; i < n; i++) stepOnce(s);
  if (s.events.length > 64) s.events.splice(0, s.events.length - 64);
  return s;
}

// Put the fork where the balance's pin says it is and, if that lands a stone in a tooth, let the tooth give way
// at once, so that even a paused drawing never shows one inside the other.
function seat(s) {
  s.wSpeed = 0; s.side = 0; s.alpha = forkAngle(s.theta);
  for (let si = 0; si < 2; si++) {
    const r = reach(s, si, s.alpha);
    if (r && r.inside) { const to = s.W - r.start <= r.end - s.W || powered(s) ? r.start : r.end; if (s.present.fourth) s.X += to - s.W; s.W = to; }
  }
}

export function setPart(s, name, present) {
  if (!(name in s.present)) throw new Error(`unknown part ${name}`);
  const was = s.theta;
  s.present[name] = present;
  if (name === 'fourth' && present) {
    // Drop the wheel back in so its pinion meshes: one leaf of the fourth pinion at a time.
    const leaf = 360 / 8 / Math.abs(RATIO.fourth);
    s.X = s.W + Math.round((s.X - s.W) / leaf) * leaf;
    s.xSpeed = 0;
  }
  // A balance that has been turning freely may be more than a turn round; the pin is where it is.
  if (present && (name === 'fork' || name === 'hairspring') && Math.abs(s.theta) > KNOCK) s.theta = ((s.theta + 180) % 360 + 360) % 360 - 180;
  // A hairspring is fitted with the balance at its rest position, and a fork with its notch over the pin.
  // (Released at rest off-centre instead, the model can set on the locking, as a watch out of beat does.)
  if (present && name === 'hairspring') { s.theta = 0; s.omega = 0; }
  if (present && name === 'fork' && s.present.hairspring && energy(s) < LIFT_HALF + 1) { s.theta = 0; s.omega = 0; }
  if (present && (name === 'fork' || name === 'hairspring') && s.present.fork) seat(s);
  // Measurements start again: a swing that began before the change says nothing about the watch as it is now.
  unmeasured(s); s.peak = Math.abs(s.theta); s.swinging = Math.sign(s.omega);
  if (s.theta !== was) still(s);
  if (present) s.pushedAt = s.t;
  s.phase = !s.present.fork ? 'free' : !powered(s) ? 'unpowered' : s.phase === 'free' || s.phase === 'unpowered' ? 'locked' : s.phase;
  return s;
}

export function wind(s, amount) {
  if (!s.present.mainspring) return 0;                   // nothing to wind
  const add = Math.min(1 - s.wind, Math.max(0, amount));
  if (s.wind <= 0 && add > 0) s.pushedAt = s.t;
  s.wind += add; s.wound += add * BARREL_TURNS;
  return add;
}

// Beats per hour measured from the last full beat.
export const measuredRate = (s) => (s.beatGap > 0 ? 3600 / s.beatGap : 0);
export const isRunning = (s) => s.beatGap > 0 && s.t - s.lastBeatT < 0.6;

// What the watch is doing at this instant, judged only from where things are and how they are moving
// (no memory of recent beats, so it is as true in slow motion or paused as at full speed).
export const isDriven = powered;                                   // push reaches the escape wheel
export function isMoving(s) {                                      // the balance
  if (!s.present.hairspring) return Math.abs(s.omega) > 5;         // nothing to bring it back: moving only while it turns
  if (!s.present.fork || !powered(s)) return energy(s) > 1;        // swinging freely about centre and dying away
  // Under power it can also be held still off-centre by a tooth, so judge by ground covered: even at the end
  // of a one-degree swing it has just moved 0.05°. Out beyond the fork the hairspring is sure to bring it back.
  return travel(s) > 0.03 || Math.abs(s.theta) > LIFT_HALF + 1;
}
export const isComplete = (s) => PARTS.every((k) => s.present[k]);
export function condition(s) {
  const P = s.present, drive = P.mainspring && s.wind > 0, e = energy(s);
  // Running: every part in, power on, and the balance swinging wide enough to carry the fork across each beat.
  // (Once it has swung twice since the parts last changed, the last turning point is the measure: steadier
  // than the energy of the moment, so the word does not flutter while a failing swing crosses the line.)
  if (isComplete(s) && drive && (s.turns >= 2 ? s.amplitude : e) > LIFT_HALF + 1) return 'running';
  if (drive && ((!P.fork && P.fourth && s.wSpeed > 50) || (!P.fourth && s.xSpeed > 50))) return 'unwinding';
  const trainTurning = s.wSpeed > 1 || (!P.fourth && s.xSpeed > 1);
  // Just after power or a part comes back the balance has not yet moved far enough to measure, but it is under push.
  if (isComplete(s) && drive && s.t - s.pushedAt < 0.03) return 'starting';
  if (!isMoving(s) && !trainTurning) return 'stopped';
  if (isComplete(s) && drive) return 'starting';         // moving, everything in place, not yet a full swing
  return 'rundown';
}
// Beats per hour of the balance itself, from its last two passes through centre. Counted afresh whenever the parts
// change or the balance stands still, and not shown until the third pass, so a half-swing cut short never shows.
export const balanceRate = (s) => (s.present.hairspring && s.crossings >= 3 && s.swingGap > 0 && isMoving(s) ? 3600 / s.swingGap : 0);
// Half-swing in degrees at the last turning point since the parts last changed (0 if none yet).
export const swing = (s) => (s.present.hairspring && s.turns >= 1 && isMoving(s) ? s.amplitude : 0);

// Angles of everything that turns, in degrees (clockwise positive on screen).
export function angles(s) {
  return {
    escape: s.W,
    fourth: s.W * RATIO.fourth,
    third: s.X * RATIO.third,
    centre: s.X * RATIO.centre,
    barrel: s.X * RATIO.barrel,
    fork: s.alpha,
    balance: s.theta,
    ratchet: s.wound * 360,
    crown: -s.wound * 360 * TEETH.ratchet / TEETH.crown,
  };
}
