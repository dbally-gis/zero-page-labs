// Words for the quartz page. Every figure here is from a source listed on the page (SOURCES in sources.mjs).
import { F, STAGES, stageHz } from './quartz.mjs';

export const PARTS = {
  crystal: { name: 'quartz crystal', text: 'A tiny tuning fork cut from quartz, hermetically sealed in a metal can about 2 mm across and 6 mm long. Quartz is piezoelectric: bend it and it makes a voltage; put a voltage across it and it bends. The chip gives it a nudge each cycle and it rings at 32,768 times a second. That is 2<sup>15</sup>, so fifteen halvings make exactly one a second; the frequency is a compromise between the size of the fork, the power it takes to drive, and steadiness.' },
  ic: { name: 'chip', text: 'One chip does all the thinking. It keeps the crystal ringing, counts the vibrations down to one a second, drops a few pulses from the count to set the rate, sends the motor its pulses, checks that each step was taken, and watches the battery. Between pulses the chip on its own draws about 90 billionths of an amp.' },
  circuit: { name: 'circuit board', text: 'Carries current from the battery to the chip, and from the chip to the coil. The crystal and the chip sit on it.' },
  battery: { name: 'battery', text: 'A silver-oxide button cell of 1.55 volts. An Epson VX42E draws about 1.6 millionths of an amp, and its cell lasts about three years; so does a Miyota 2035’s. When the cell runs low, many watches warn you: a Grand Seiko 9F’s seconds hand starts moving at two-second intervals; chips of the kind Witschi and NXP describe jump four at a time.' },
  coil: { name: 'coil', text: 'Thousands of turns of copper wire much thinner than a hair. A typical watch coil has 6,700 turns of 23-micrometre wire, 30.8 metres of it, weighing 130 milligrams. Each pulse makes it an electromagnet for a few milliseconds.' },
  stator: { name: 'stator', text: 'Soft iron that carries the coil’s magnetism round to the rotor. The gaps and notches in it fix where the rotor rests between pulses, and so which way it turns.' },
  rotor: { name: 'rotor', text: 'A tiny permanent magnet, typically samarium-cobalt. Each pulse runs the other way through the coil, so the stator’s poles swap and the magnet swings half a turn to line up again: 180° per pulse, once a second. Between pulses no current flows and the magnet holds itself in place. This is the Lavet stepping motor, described by the French engineer Marius Lavet in 1936.' },
  fifth: { name: 'intermediate wheel', text: 'Takes the rotor’s half-turns down towards the seconds wheel. Between them they gear the rotor down 30 to 1, so 180° of rotor is 6° of seconds hand: one mark on the dial.' },
  seconds: { name: 'seconds wheel', text: 'Carries the seconds hand, 60 steps to a turn.' },
  third: { name: 'third wheel', text: 'Gears the seconds wheel down to the minute wheel, 60 to 1 overall.' },
  centre: { name: 'minute wheel', text: 'Turns once an hour and carries the minute hand. The hour hand is geared from it under the dial, twelve to one, as in a mechanical watch.' },
  plate: { name: 'frame', text: 'Holds everything in place. Very little force passes through a quartz train, and it shows in the jewel counts: the Epson VX42E has none, the Ronda 509 one, the ETA F06 three.' },
};

const fmt = (n) => (n >= 100 ? Math.round(n).toLocaleString('en-US') : n >= 1 ? +n.toFixed(1) : +n.toFixed(2));
const every = (s) => (s < 60 ? `${fmt(s)} seconds` : s < 3600 ? `${fmt(s / 60)} minutes` : `${fmt(s / 3600)} hours`);

export const NOTES = {
  slow(e) {
    const scale = 2 ** -e, cryst = F * scale;
    // the first stage slow enough to follow: under about 12 flips a second on screen
    let k = 1; while (k <= STAGES && stageHz(k) * scale > 12) k++;
    if (e === 0) return 'Real time. The crystal and the first stages are far too fast to see; the last stage flips every half second, and the motor steps once a second.';
    const seen = k > STAGES ? '' : k === 1 ? 'You can follow every stage. ' : `Stages ${k} to 15 are slow enough to follow. `;
    const fork = cryst > 12 ? 'The crystal is still a blur. ' : cryst === 1 ? 'The crystal swings once a second on screen. ' : `The crystal swings ${fmt(cryst)} times a second on screen. `;
    return `${fork}${seen}The seconds hand steps every ${every(2 ** e)}.`;
  },
  temp(T, ppm, spd) {
    if (Math.abs(T - 25) < 0.5) return 'Near 25 °C the crystal runs at its fastest, the point it is set at.';
    const month = spd * 30;
    return `At ${T} °C the crystal runs ${Math.abs(ppm).toFixed(1)} millionths slow: ${Math.abs(spd).toFixed(2)} seconds a day, about ${Math.abs(month).toFixed(0)} seconds a month if it stayed there.`;
  },
  status(s) {
    if (!s.battery) return 'No battery: the crystal stops ringing, the count stops, and the hands stay where they are.';
    if (s.low) return 'Low battery: this chip warns by stepping two seconds at once, every two seconds, as Grand Seiko’s 9F does. Other chips step four at a time.';
    return 'Running: one pulse a second, each one the opposite way from the last.';
  },
};
