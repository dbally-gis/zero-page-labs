// Words for the longcase page. Figures are from the sources listed on the page or worked out from the model (clock.mjs).
import { TEETH, RODS, L0 } from './clock.mjs';

export const PARTS = {
  weight: { name: 'weight', text: 'The clock’s power. A weight hangs on a line wound round the barrel; as it sinks it pulls the barrel round, and the barrel drives the train. Unlike a mainspring, which pulls hardest when fully wound, a weight pulls with the same force from top to bottom. The line runs down round a pulley on the weight and back up to the seatboard, so the weight falls half as far as the line unwinds, and must be twice as heavy for the same pull on the barrel.' },
  great: { name: 'barrel and great wheel', text: `The line is wound on the barrel; the great wheel, ${TEETH.great} teeth, is fixed to it. It drives the centre pinion of ${TEETH.centrePinion} leaves, so the barrel turns once for every 12 turns of the centre wheel: once in 12 hours. The winding key fits a square on the barrel arbor, so each turn of the key is 12 hours of running, and 16 turns wind it for 8 days.` },
  centre: { name: 'centre wheel', text: `Turns once an hour and carries the minute hand through the dial. Its ${TEETH.centre} teeth drive the third pinion of ${TEETH.thirdPinion}. The hour hand is geared from it under the dial, twelve to one.` },
  third: { name: 'third wheel', text: `${TEETH.third} teeth, driving the escape pinion of ${TEETH.escapePinion} leaves. From centre wheel to escape wheel the train multiplies by ${TEETH.centre}/${TEETH.thirdPinion} × ${TEETH.third}/${TEETH.escapePinion} = 60: sixty turns of the escape wheel to one of the minute hand.` },
  escape: { name: 'escape wheel', text: `${TEETH.escape} teeth. Each beat of the pendulum lets it go half a tooth, so it turns once in ${2 * TEETH.escape} beats: once a minute with a seconds pendulum. The seconds hand sits on the front of its arbor, so you can watch the escapement through the dial: the little kick back at each tick is the recoil.` },
  anchor: { name: 'anchor', text: 'Two pallets on one arbor, shaped like a ship’s anchor, straddling about a quarter of the escape wheel. As the pendulum swings one way, one pallet lifts clear and lets a tooth go while the other dips in and catches a tooth on the far side. The tooth slides along the pallet’s sloped face as it leaves, and that push is what keeps the pendulum swinging.' },
  crutch: { name: 'crutch', text: 'An arm fixed to the anchor arbor, hanging down behind the movement and ending in a fork round the pendulum rod. It carries the escapement’s push to the pendulum, and the pendulum’s swing back to the anchor.' },
  suspension: { name: 'suspension spring', text: 'The pendulum hangs from a short, straight ribbon of spring rather than on a pivot. It bends a little each way with each swing, and avoids the unsteadiness an ordinary pivot brings.' },
  rod: { name: 'pendulum rod', text: `Sets the clock’s timing. For each swing to take one second, the pendulum must be about ${(L0 * 1000).toFixed(0)} mm long, measured from the point it swings about to the bob’s centre of oscillation. Its length is all that matters: the time of a swing goes as the square root of the length, and hardly at all with the weight of the bob or the width of the swing. Warmth lengthens the rod, so the clock loses in summer.` },
  bob: { name: 'bob', text: 'The weight at the foot of the rod, resting on the rating nut. How heavy it is does not change the time of a swing; only the length does. In common recoil clocks the whole pendulum weighs only a pound or two.' },
  nut: { name: 'rating nut', text: 'Under the bob, on a thread at the foot of the rod. Turn it to raise the bob and the pendulum is shorter: the clock gains. Lower it and the clock loses. Makers liked to cut the thread so that one whole turn of the nut was a minute a day. Moving the bob a millimetre changes the rate by about 43 seconds a day.' },
  plates: { name: 'plates and pillars', text: 'Two plates held apart by pillars carry the pivots of every wheel. Here the front plate is drawn as an outline so the wheels can be seen; the dial is taken off and shown on its own.' },
  case: { name: 'case', text: 'The tall case came first, about 1660 to 1670, to give the weights a long fall. When the long “royal” seconds pendulum arrived, about 1676, the case turned out to be just the place for it.' },
};

export const PHASES = {
  recoil: { name: 'Recoil', text: 'A pallet has caught a tooth, but the pendulum is still swinging outward, so the pallet goes on in and pushes the wheel backwards a little. At real speed or slower you can see it on the seconds hand.' },
  impulse: { name: 'Impulse', text: 'The pendulum has turned back. The pallet withdraws and the tooth, pushed by the weight, slides along the pallet’s face and gives the pendulum its push.' },
  drop: { name: 'Drop', text: 'The tooth has slipped off the tip of the pallet. The wheel runs free for a moment until a tooth on the other side lands on the other pallet: the tick.' },
  locked: { name: 'Held', text: 'A pallet holds a tooth and nothing moves: the pendulum is at the end of its swing, or stopped.' },
};

const s = (n) => Math.abs(n) < 0.05 ? '0' : Math.abs(n) >= 10 ? Math.abs(n).toFixed(0) : Math.abs(n).toFixed(1);
const day = (r) => (Math.abs(r) < 0.05 ? 'keeps time' : `${r > 0 ? 'gains' : 'loses'} ${s(r)} seconds a day`);

export const NOTES = {
  nut(mm, rate) {
    if (mm === 0) return 'The bob is where the clock keeps time.';
    return `Bob ${Math.abs(mm)} mm ${mm > 0 ? 'lower' : 'higher'}: the pendulum is ${mm > 0 ? 'longer' : 'shorter'}, each swing takes ${mm > 0 ? 'longer' : 'less time'}, and the clock ${day(rate)}. Each millimetre is about 43 seconds a day.`;
  },
  temp(rod, T, rate) {
    if (rod === 'comp') return `A compensated pendulum lets its rod grow but moves the bob back up by the same amount, so the length, and the rate, stay put. At ${T} °C it ${day(rate)}.`;
    if (Math.abs(T - 20) < 0.5) return `At 20 °C, where the clock was set, it keeps time.`;
    const a = RODS[rod].alpha * 1e6;
    return `A ${RODS[rod].name.toLowerCase()} rod grows about ${a.toFixed(a < 10 ? 0 : 1)} millionths of its length for each degree. At ${T} °C the clock ${day(rate)}.`;
  },
  arc(deg, rate) {
    const pct = ((deg * Math.PI / 180) ** 2 / 16) * 100;   // θ²/16
    return `A swing of ${deg}° each side makes each beat ${pct < 0.1 ? pct.toFixed(4) : pct.toFixed(2)}% longer than a very small swing: ${s(rate)} seconds a day slow.`;
  },
  status(st) {
    if (st.paused) return 'Paused.';
    if (st.left <= 0 && st.amp > 0) return 'The weight is on the bottom. Nothing drives the escape wheel now, so the pendulum gets no push and its swing dies away.';
    if (st.amp <= 0 && st.left <= 0) return 'Stopped and run down. Wind it, then give the pendulum a swing.';
    if (st.amp <= 0) return 'Stopped. Winding does not start it: as setting-up instructions for these clocks say, you give the pendulum a swing.';
    if (st.amp < st.A_MIN) return 'The swing is too small to let a tooth go, so the escapement gives no push and the pendulum is dying away.';
    return 'Running. The weight drives the train; each swing of the pendulum lets the escape wheel go half a tooth.';
  },
};
