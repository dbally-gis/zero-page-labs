// Places and words for the sundial page. Figures come from the sources listed on the page or from the model (sun.mjs).

// zone: standard offset from UTC in hours; dst: which daylight-saving rule applies
export const PLACES = [
  { id: 'greenwich', name: 'Greenwich', lat: 51.48, lon: 0, zone: 0, dst: 'eu', note: 'On the prime meridian, so the longitude part is zero: what is left is the equation of time, and an hour in summer.' },
  { id: 'madrid', name: 'Madrid', lat: 40.42, lon: -3.70, zone: 1, dst: 'eu', note: 'West of Greenwich but on Central European Time since 1940, set for 15° east: sun time here runs well behind the clock.' },
  { id: 'newyork', name: 'New York', lat: 40.71, lon: -74.01, zone: -5, dst: 'us', note: 'Close to its zone’s meridian, 75° west, so the longitude part is small; most of the gap is the equation of time and, in summer, daylight saving.' },
  { id: 'kashgar', name: 'Kashgar', lat: 39.47, lon: 75.99, zone: 8, dst: 'none', note: 'China keeps Beijing time everywhere. Kashgar is about 44° west of the zone’s meridian, so in December the sun is highest at about 14:47 by the clock, and later in summer.' },
  { id: 'sydney', name: 'Sydney', lat: -33.87, lon: 151.21, zone: 10, dst: 'au', note: 'In the southern hemisphere the gnomon points south, the noon shadow falls south and the shadow turns the other way round.' },
];

const m = (x) => `${Math.abs(x) < 0.5 ? '0' : Math.round(Math.abs(x))} min`;
export const hm = (minutes) => {
  const t = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
export const signed = (x) => (Math.abs(x) < 0.5 ? '0 min' : `${x > 0 ? '+' : '−'}${m(x)}`);
export function span(x) {
  const a = Math.round(Math.abs(x)), h = Math.floor(a / 60), mm = a % 60;
  return h ? `${h} h ${mm} min` : `${mm} min`;
}

export const NOTES = {
  total(g, day = true) {
    if (!day) return `Night: no sundial reading, but sun time is ${span(g.total)} ${g.total > 0 ? 'behind' : 'ahead of'} the clock.`;
    if (Math.abs(g.total) < 0.5) return 'The clock and the sundial agree.';
    return `The clock is ${span(g.total)} ${g.total > 0 ? 'ahead of' : 'behind'} the sundial.`;
  },
  eot(e) {
    if (Math.abs(e) < 0.5) return 'Today the real sun keeps pace with the average one.';
    return `The real sun is ${m(e)} ${e > 0 ? 'ahead of' : 'behind'} the average sun the clock follows.`;
  },
  longitude(lon, zone, x) {
    const mer = 15 * zone;
    if (Math.abs(x) < 0.5) return `On the zone’s meridian (${Math.abs(mer)}° ${mer >= 0 ? 'E' : 'W'}).`;
    return `${Math.abs(lon - mer).toFixed(1)}° ${lon < mer ? 'west' : 'east'} of the zone’s meridian, ${Math.abs(mer)}° ${mer >= 0 ? 'E' : 'W'}: 4 minutes for each degree.`;
  },
  dst: (d) => (d ? 'Daylight saving puts the clock an hour ahead.' : 'No daylight saving today.'),
  night: 'The sun is below the horizon: no shadow, and no sundial time.',
};
