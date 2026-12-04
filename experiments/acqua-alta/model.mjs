// Acqua Alta model: pure functions, no DOM. Heights are cm above ZMPS 1897 (the Punta della Salute zero).

// Comune di Venezia, "Venezia altimetria" (2009) p. 11, Insula altimetry ("oggi operativa"): area of
// public pedestrian paving in each 10 cm band of pavement height, in m². Bands are "tra 91 e 100 cm" etc.;
// the first is "minore di 90 cm", the last "maggiore di 200 cm". Total 965,006 m².
export const BANDS = [
  [90, 17712], [100, 32158], [110, 85662], [120, 141949], [130, 138936], [140, 108446],
  [150, 82913], [160, 62207], [170, 46048], [180, 37764], [190, 41267], [200, 38671],
];
export const ABOVE_200 = 131267;
export const TOTAL_M2 = 965006;
// Cumulative share (%) of walkways at or below each band top.
export const CURVE = (() => {
  let acc = 0;
  return BANDS.map(([top, m2]) => { acc += m2; return [top, (acc / TOTAL_M2) * 100]; });
})();
export const LOWEST = 63;   // in front of the Basilica door, the lowest point of the city (same report)
export const CURVE_MIN = CURVE[0][0];
export const CURVE_MAX = CURVE[CURVE.length - 1][0];

// Below +90 the table has one band (1.84 % lies under +90). The same report says +80 floods only 0.1 %
// of the public walkways (p. 5), so the page draws straight lines +63 → 0, +80 → 0.1 %, +90 → 1.84 %.
export const ANCHOR_80 = [80, 0.1];

// Share of public walkways under water at a still-water level. Above +200 the curve stops and so does
// the model (null).
export function floodedShare(level) {
  if (level <= LOWEST) return 0;
  const [h80, p80] = ANCHOR_80;
  if (level <= h80) return p80 * (level - LOWEST) / (h80 - LOWEST);
  if (level <= CURVE_MIN) return p80 + (CURVE[0][1] - p80) * (level - h80) / (CURVE_MIN - h80);
  if (level > CURVE_MAX) return null;
  for (let i = 1; i < CURVE.length; i++) {
    const [h0, p0] = CURVE[i - 1], [h1, p1] = CURVE[i];
    if (level <= h1) return p0 + (p1 - p0) * (level - h0) / (h1 - h0);
  }
  return null;
}

// Water depth over a pavement at a given level, never negative.
export const depthOver = (level, pavement) => Math.max(0, level - pavement);

// Alert class by level. Thresholds and names are passed in from sources so the page and tests share them.
export function classOf(level, classes) {
  let hit = classes[0];
  for (const c of classes) if (level >= c.from) hit = c;
  return hit;
}

// Level inside the lagoon. Open: the lagoon follows the sea. Closed: the sea is shut out and the lagoon
// stays at the level held behind the gates (a sourced number, passed in) unless the sea is lower.
export function lagoonLevel(sea, { closed, held }) {
  if (!closed) return sea;
  return Math.min(sea, held);
}

// Linear interpolation through [[x, y], ...] sorted by x; clamps at the ends.
export function interp(series, x) {
  if (x <= series[0][0]) return series[0][1];
  for (let i = 1; i < series.length; i++) {
    const [x0, y0] = series[i - 1], [x1, y1] = series[i];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return series[series.length - 1][1];
}

// A tide that today peaks at `peak` peaks at `peak + rise` with `rise` cm more relative sea level.
export const withRise = (peak, rise) => peak + rise;

export const fmtLevel = (cm) => `${cm >= 0 ? '+' : '−'}${Math.abs(Math.round(cm))}`;
export const fmtPct = (p) => (p == null ? '—' : p < 10 ? p.toFixed(1) : String(Math.round(p)));
