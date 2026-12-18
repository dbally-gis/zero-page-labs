import { liftZ, resample } from './geometry.mjs';

// Turn a knot record into 3D rope centrelines, one per strand.
export function buildStrands(knot) {
  if (knot.strands.every((s) => s.path3D)) return knot.strands.map((s) => resample(s.path3D, 0.015));
  return liftZ(knot.strands.map((s) => s.path), knot.strands.map((s) => s.spec), knot.lift);
}
