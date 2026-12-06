// Sun time and clock time: NOAA's approximations for the sun's position, a horizontal sundial, and the gap to clock time.
// Pure functions, so the page and the tests agree.

export const DEG = Math.PI / 180;
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysIn = (y) => (isLeap(y) ? 366 : 365);

// NOAA, General Solar Position Calculations: the fractional year γ, then the equation of time (minutes)
// and the sun's declination (radians) as short Fourier series in γ.
export function gamma(doy, hour, year) { return (2 * Math.PI / daysIn(year)) * (doy - 1 + (hour - 12) / 24); }
export function eqTime(g) {
  return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
}
export function declination(g) {
  return 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
}

// Apparent solar time (minutes after local midnight) for a clock time, longitude (degrees east) and zone offset (hours, with DST).
export const solarMinutes = (clockMin, eot, lon, tz) => clockMin + eot + 4 * lon - 60 * tz;
// the hour angle, degrees: 0 at solar noon, + in the afternoon
export const hourAngle = (solarMin) => solarMin / 4 - 180;

// the sun's altitude and azimuth (degrees; azimuth clockwise from north)
export function sunPosition(lat, decl, ha) {
  const phi = lat * DEG, h = ha * DEG;
  const cosZ = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(h);
  const z = Math.acos(Math.max(-1, Math.min(1, cosZ)));
  // azimuth from the north, measured through the east
  const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) / DEG + 180;
  return { alt: 90 - z / DEG, az: ((az % 360) + 360) % 360 };
}

// A horizontal sundial. Its style (the gnomon's sloping edge) points at the celestial pole, so it stands at the latitude.
// The hour line for hour angle H makes an angle θ with the noon line: tan θ = sin φ · tan H.
export const gnomonAngle = (lat) => Math.abs(lat);
export function hourLine(lat, haDeg) {
  const s = Math.sin(Math.abs(lat) * DEG), H = haDeg * DEG;
  return Math.atan2(s * Math.sin(H), Math.cos(H)) / DEG;   // degrees from the noon line, + towards the afternoon side
}

// Clock minus sundial, in minutes, split into its three parts.
export function gap({ eot, lon, zone, dst }) {
  return { eot: -eot, longitude: 4 * (15 * zone - lon), dst: 60 * dst, total: -eot + 4 * (15 * zone - lon) + 60 * dst };
}

// ---------- daylight saving, by date (the hour of the change is ignored) ----------
function nthSunday(y, m, n) { const first = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + ((7 - first) % 7) + 7 * (n - 1); }
function lastSunday(y, m) { const last = new Date(Date.UTC(y, m + 1, 0)); return last.getUTCDate() - last.getUTCDay(); }
const on = (y, m, d) => Date.UTC(y, m, d);
export const DST_RULES = {
  none: () => false,
  eu: (y, t) => t >= on(y, 2, lastSunday(y, 2)) && t < on(y, 9, lastSunday(y, 9)),
  us: (y, t) => t >= on(y, 2, nthSunday(y, 2, 2)) && t < on(y, 10, nthSunday(y, 10, 1)),
  au: (y, t) => t < on(y, 3, nthSunday(y, 3, 1)) || t >= on(y, 9, nthSunday(y, 9, 1)),
};
export function dstOn(rule, year, doy) { return DST_RULES[rule](year, Date.UTC(year, 0, doy)) ? 1 : 0; }

// date helpers
export const dateOf = (year, doy) => new Date(Date.UTC(year, 0, doy));
export const doyOf = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
