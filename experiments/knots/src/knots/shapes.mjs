// Shared 2D curve helpers for planar knots (liftZ).

export const arc = (cx, cy, r, a0, a1, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

// Parallel lateral offset of a 2D polyline by distance `d` along its unit left normal.
export function offset2D(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    return [p[0] + (-ty / len) * d, p[1] + (tx / len) * d];
  });
}

// Helical coil keys helper: `turns` full revolutions advancing linearly along axis from t0 by pitch per turn.
export function helixKeys(turns, t0, pitch, { phi0 = 0, dir = 1 } = {}) {
  const keys = [];
  const halfSteps = Math.round(turns * 2);
  for (let i = 0; i <= halfSteps; i++) {
    keys.push({ phi: phi0 + dir * i * 180, t: t0 + (i / 2) * pitch });
  }
  return keys;
}
