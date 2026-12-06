// Outlines of the escape wheel's teeth and the pallets, shared by the page and the tests.
import * as C from './clock.mjs';

// the escape wheel's teeth: a sloping back rising to a sharp tip, and a short leading face
export function escapeTeeth() {
  const { R: Rt, pitch } = C.ESC, root = Rt - 2.8, pts = [];
  for (let i = 0; i < C.TEETH.escape; i++) {
    const psi = i * pitch;
    for (const [r, a] of [[root, psi - pitch + 2], [root + 0.8, psi - 6], [Rt, psi], [root, psi + 0.8]]) pts.push(C.polar(r, a));
  }
  return pts;
}
// each pallet as a polygon at rest: its working face (tip to heel), then its body, away from the teeth
export function palletShape(which) {
  const pal = C.PALLET[which], Rt = C.ESC.R;
  const ta = C.angleOf(pal.tip), ha = C.angleOf(pal.heel);
  return [pal.tip, pal.heel, C.polar(Rt + 4.6, ha), C.polar(Rt + 4.6, ta + 1.2), C.polar(Rt + 0.9, ta + 1.2)];
}
