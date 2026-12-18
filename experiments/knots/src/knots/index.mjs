import { anchor } from './anchor.mjs';
import { bowline } from './bowline.mjs';
import { butterfly } from './butterfly.mjs';
import { clinch } from './clinch.mjs';
import { clove } from './clove.mjs';
import { figure8 } from './figure8.mjs';
import { figure8bight } from './figure8bight.mjs';
import { halfhitches } from './halfhitches.mjs';
import { overhand } from './overhand.mjs';
import { palomar } from './palomar.mjs';
import { granny, reef } from './reef.mjs';
import { rolling } from './rolling.mjs';
import { roundturn } from './roundturn.mjs';
import { sheetbend } from './sheetbend.mjs';
import { shear } from './shear.mjs';
import { slipknot } from './slipknot.mjs';
import { slipreef } from './slipreef.mjs';
import { square } from './square.mjs';
import { tautline } from './tautline.mjs';
import { timber } from './timber.mjs';
import { uni } from './uni.mjs';

// Order is the order of the picker.
export const KNOTS = {
  overhand, figure8, reef, granny, slipreef, sheetbend, bowline, slipknot,
  halfhitches, roundturn, tautline, clove, rolling, anchor, timber,
  palomar, clinch, uni,
  figure8bight, butterfly,
  square, shear,
};

export const SETS = [
  { id: 'scouting', name: 'Scouting core', knots: ['overhand', 'figure8', 'reef', 'granny', 'sheetbend', 'bowline', 'slipknot', 'halfhitches', 'tautline', 'clove', 'timber'] },
  { id: 'naval', name: 'Naval & sailing', knots: ['figure8', 'reef', 'slipreef', 'sheetbend', 'bowline', 'halfhitches', 'roundturn', 'clove', 'rolling', 'anchor'] },
  { id: 'fishing', name: 'Fishing', knots: ['palomar', 'clinch', 'uni'] },
  { id: 'climbing', name: 'Climbing & rescue', knots: ['figure8', 'bowline', 'figure8bight', 'butterfly'] },
  { id: 'pioneering', name: 'Lashings', knots: ['clove', 'timber', 'square', 'shear'] },
];
