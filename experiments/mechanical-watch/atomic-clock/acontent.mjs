// Words for the atomic clock page. Figures are from the sources listed on the page or worked out from the model (atomic.mjs).

// the six stations a multi-band radio watch listens for
export const STATIONS = [
  { name: 'WWVB', where: 'Fort Collins, Colorado, USA', khz: '60' },
  { name: 'MSF', where: 'Anthorn, England', khz: '60' },
  { name: 'DCF77', where: 'Mainflingen, Germany', khz: '77.5' },
  { name: 'JJY', where: 'Mount Otakadoya, Fukushima, Japan', khz: '40' },
  { name: 'JJY', where: 'Mount Hagane, Saga, Japan', khz: '60' },
  { name: 'BPC', where: 'Shangqiu, China', khz: '68.5' },
];

// a time per day in sensible units
const perDay = (s) => (s >= 1e-6 ? `${(s * 1e6).toPrecision(2)} µs` : s >= 1e-9 ? `${(s * 1e9).toPrecision(2)} ns` : `${(s * 1e12).toPrecision(2)} ps`);
const parts = (y) => {
  const a = Math.abs(y);
  if (a < 1e-15) return 'less than one part in 10<sup>15</sup>'.replace(/<\/?sup>/g, '');
  const e = Math.floor(Math.log10(a)), m = a / 10 ** e;
  return `${m.toFixed(1)} parts in 10^${-e}`.replace(/\^(\d+)/, (_, n) => toSup(n));
};
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const toSup = (n) => String(n).split('').map((c) => SUP[c]).join('');

export const NOTES = {
  tubeCaption(mode, M) {
    return mode === 'beam'
      ? `A beam tube, drawn not to scale. A magnet picks out atoms in one state; at about 100 metres a second they cross the two arms of the microwave cavity milliseconds apart; a second magnet sends only the flipped atoms (orange) to the detector.`
      : `A fountain, drawn not to scale. A ball of laser-cooled atoms is tossed up through the cavity and falls back through it about half a second later; the whole toss takes about a second. A laser then counts how many flipped (orange).`;
  },
  resonance(mode, w, p) {
    return `The atoms flip most when the microwaves are exactly on the caesium frequency. Two passes through the cavity make fringes; the longer the atoms take between passes, the narrower the central one. Here it is about ${w >= 1 ? w.toFixed(0) : w.toFixed(1)} Hz wide, NIST’s figure for ${mode === 'beam' ? 'beam clocks; a fountain’s is about 1 Hz' : 'fountains; a beam clock’s is about 100 Hz'}. Right now ${(p * 100).toFixed(0)}% of atoms flip.`;
  },
  quartz(d, y, spd, servo, w) {
    const off = Math.abs(d) < w * 1e-6;
    if (off) return `Locked on the caesium line to ${parts(y)}. The orange dots are where the servo probes, either side of the line; it keeps the quartz where both sides flip equally.`;
    const drift = `A clock run from it would ${spd > 0 ? 'gain' : 'lose'} ${perDay(Math.abs(spd))} a day.`;
    return servo
      ? `Off by ${parts(y)}. The servo is probing either side of the line and pulling the quartz back. ${drift}`
      : `Off by ${parts(y)}, and with the servo off nothing pulls it back. ${drift}`;
  },
  stations: 'Casio’s Multiband 6 watches listen for all six. The antenna is tiny: about 15 mm in most wristwatches, NIST says, and Casio says its antenna is made of an amorphous material rather than the usual ferrite. The watch tries on its own between midnight and 5 a.m., up to six times, and stops once it succeeds; a reception takes about two to ten minutes, depending on the model. Night is best: NIST says the signal is easiest to receive when it is dark at both ends of the path.',
  decoded(rx, s) {
    if (rx.phase === 'listening') return `Listening. The watch waits for two markers in a row, seconds 59 and 0, to find the start of a frame. Second ${s}.`;
    if (rx.phase === 'reading') return `Reading the frame: ${s + 1} of 60 bits.`;
    const g = rx.got, dst = { '00': 'standard time', '11': 'daylight time', '10': 'daylight time begins today', '01': 'daylight time ends today' }[g.dst];
    return `Set. The frame said <b>${String(g.hour).padStart(2, '0')}:${String(g.min).padStart(2, '0')} UTC</b>, day ${g.day} of 20${String(g.year).padStart(2, '0')}${g.leapYear ? ' (a leap year)' : ''}, US ${dst}${g.leapSecond ? ', leap second at the end of the month' : ''}.`;
  },
  bias(ns, m, sol) {
    const miss = `A clock ${Math.abs(ns)} ns ${ns >= 0 ? 'fast' : 'slow'} makes every range ${Math.abs(m).toFixed(1)} m too ${ns >= 0 ? 'long' : 'short'}: light goes about 30 cm a nanosecond.`;
    if (ns === 0) return 'With a perfect clock the three rings meet at the receiver.';
    return sol ? `${miss} Treating the clock error as an unknown, the receiver finds it (${sol.ns < -0.05 ? '−' : ''}${Math.abs(sol.ns).toFixed(1)} ns) and the rings meet again.` : `${miss} The rings no longer meet at one point.`;
  },
  relativity(days, us, m) {
    if (days === 0) return 'Satellite clocks are set to run slow before launch, so that in orbit they keep time with the ground.';
    return `Without that correction a satellite clock would gain about ${us.toFixed(0)} µs in ${days === 1 ? 'a day' : `${days} days`}: ${(m / 1000).toFixed(1)} km of range at the speed of light.`;
  },
};
