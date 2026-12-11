// Bird race model: pure functions, no DOM. Everyone races 100 m from a flying start at a constant sourced speed.
export const MIN_PICKS = 2;
export const MAX_PICKS = 6;
export const MODES = ['level', 'dive'];

export const kmhToMs = kmh => kmh / 3.6;
export const kmhToMph = kmh => kmh / 1.609344;

/** The sourced speed this racer races at in `mode`, or null when no speed is sourced for it. */
export function raceSpeed(racer, mode) {
  return racer.speeds?.[mode] ?? null;
}

/** Seconds to cover `distanceM` at a constant `kmh`. */
export function finishTime(kmh, distanceM) {
  if (!(kmh > 0)) throw new RangeError('speed must be positive');
  return distanceM / kmhToMs(kmh);
}

/** Fraction of the course covered after `t` seconds, clamped to [0, 1]. */
export function progress(kmh, t, distanceM) {
  if (!(kmh > 0) || t <= 0) return 0;
  return Math.min(1, (kmhToMs(kmh) * t) / distanceM);
}

/** Finish order: racers with a speed by time (fastest first), then racers with none, in pick order. */
export function results(racers, mode, distanceM) {
  const rows = racers.map((racer, i) => {
    const speed = raceSpeed(racer, mode);
    return { racer, speed, time: speed ? finishTime(speed.kmh, distanceM) : null, i };
  });
  rows.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || a.i - b.i);
  let place = 0;
  return rows.map(({ i, ...row }) => ({ ...row, place: row.time === null ? null : ++place }));
}

/** Seconds until the last racer with a speed finishes (0 when nobody can race). */
export function raceLength(racers, mode, distanceM) {
  return Math.max(0, ...results(racers, mode, distanceM).map(r => r.time ?? 0));
}

/** Add or remove `id`. Returns { picks, refused } where refused names the limit that blocked the change. */
export function togglePick(picks, id) {
  if (picks.includes(id)) {
    if (picks.length <= MIN_PICKS) return { picks, refused: 'min' };
    return { picks: picks.filter(p => p !== id), refused: null };
  }
  if (picks.length >= MAX_PICKS) return { picks, refused: 'max' };
  return { picks: [...picks, id], refused: null };
}

/** Stored picks are trusted only when they are 2–6 distinct known racer ids; otherwise null (use the defaults). */
export function sanitizePicks(list, knownIds) {
  if (!Array.isArray(list)) return null;
  const known = new Set(knownIds);
  if (new Set(list).size !== list.length) return null;
  if (list.length < MIN_PICKS || list.length > MAX_PICKS) return null;
  return list.every(id => typeof id === 'string' && known.has(id)) ? [...list] : null;
}

/** Race seconds shown after `elapsedMs` of wall-clock time at playback rate `rate` (1 = real time, 0.1 = tenth speed). */
export function raceClock(elapsedMs, rate) {
  return (Math.max(0, elapsedMs) / 1000) * rate;
}

export function formatKmh(kmh) {
  return kmh >= 100 ? Math.round(kmh).toString() : kmh.toFixed(1).replace(/\.0$/, '');
}

export function formatSeconds(s) {
  return s < 10 ? s.toFixed(2) : s.toFixed(1);
}
