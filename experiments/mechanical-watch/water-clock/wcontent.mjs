// Words for the water-and-sand page. Figures come from the sources listed on the page or from the model (flow.mjs).
import { EVEN_K, WHEEL } from './flow.mjs';

export const NOTES = {
  kName(k) {
    if (k === 0) return 'Straight sides';
    if (Math.abs(k - EVEN_K) < 0.001) return 'r ∝ h^¼';
    if (k === 1) return 'Cone';
    return `r ∝ h^${k.toFixed(2)}`;
  },
  outflow(k, marks) {
    const first = marks[0] - marks[1], last = marks[11] - marks[12], ratio = first / last;
    if (Math.abs(k - EVEN_K) < 0.001) return 'With the radius growing as the fourth root of the height, the faster flow at the top is matched by the wider water surface: the level falls by the same amount every hour, and the hour marks are evenly spaced.';
    if (k < EVEN_K) return `Too little taper. When the vessel is full the water pushes harder and runs out faster, so the first hour’s drop is ${ratio.toFixed(1)} times the last hour’s: the marks bunch towards the bottom.`;
    return `Too much taper. The wide top holds so much water that the first hour’s drop is ${(1 / ratio).toFixed(1) === '1.0' ? 'about the same as' : `just 1/${(1 / ratio).toFixed(1)} of`} the last hour’s: the marks bunch towards the top.`;
  },
  inflow(head) {
    return head
      ? 'The supply tank is kept brim-full by an overflow, so the water pushing through its outlet never changes and the inflow is steady: the float rises the same height every hour. Yan Su’s lotus clepsydra of AD 1030 worked this way; before that, Chinese clocks stacked compensating tanks, and tradition credits Lü Cai, in the 7th century, with three.'
      : 'Without the overflow the supply drains, the push behind its outlet weakens, and the float rises quickly at first and slowly at the end.';
  },
  runTime(minutes) {
    const m = Math.round(minutes);
    return m >= 90 ? `Runs about ${(minutes / 60).toFixed(1)} hours` : `Runs about ${m} minutes`;
  },
  steps(n, stepping) {
    const each = WHEEL.fillS;
    return `${stepping ? 'Released: the wheel turns one spoke and locks again. ' : 'Filling. '}${n} bucket${n === 1 ? '' : 's'} so far, one every ${each} seconds; shown four times fast.`;
  },
};
