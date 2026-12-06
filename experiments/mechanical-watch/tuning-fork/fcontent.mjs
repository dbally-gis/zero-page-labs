// Words for the tuning-fork page. Figures come from the sources listed on the page or from the model (fork.mjs).
import { F_FORK, INDEX_TEETH, TRAIN_RATIO } from './fork.mjs';

export const NOTES = {
  slow(s) {
    if (s === 1) return `Real time: the tines swing ${F_FORK} times a second, far too fast to see, and the index wheel turns ${(F_FORK / INDEX_TEETH).toFixed(1)} times a second. The seconds hand sweeps rather than steps.`;
    const per = F_FORK * s;
    return `Slowed so the fork swings ${per === 1 ? 'once' : `${per >= 1 ? per.toFixed(per >= 10 ? 0 : 1) : per.toFixed(2)} times`} a second. On each swing the finger on the tine pushes the index wheel on by one tooth, and the pawl stops it slipping back.`;
  },
  count(n, s) { return `${n.toLocaleString('en-US')} vibrations since you arrived${s === 1 ? '' : ' (slowed)'}: ${Math.floor(n / INDEX_TEETH).toLocaleString('en-US')} turns of the index wheel.`; },
  status(on) {
    return on
      ? `Each time the tines swing, the magnets on them sweep past the coils; a transistor switches a pulse of current through the drive coil to keep them going. ${INDEX_TEETH} teeth of the index wheel make one turn, and ${TRAIN_RATIO} turns of it make one turn of the seconds hand.`
      : 'No battery: no pulses. The fork rings down within a few swings, and once its swing is too small to push a tooth, the wheel and hands stop.';
  },
};
