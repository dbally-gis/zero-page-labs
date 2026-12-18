import { bowline } from './bowline.mjs';
import { clove } from './clove.mjs';
import { figure8 } from './figure8.mjs';
import { halfhitches } from './halfhitches.mjs';
import { overhand } from './overhand.mjs';
import { granny, reef } from './reef.mjs';
import { sheetbend } from './sheetbend.mjs';
import { shear } from './shear.mjs';
import { square } from './square.mjs';
import { tautline } from './tautline.mjs';
import { timber } from './timber.mjs';

// Order is the order of the picker.
export const KNOTS = { overhand, figure8, reef, granny, sheetbend, bowline, halfhitches, tautline, clove, timber, square, shear };

export const SETS = [
  { id: 'scouting', name: 'Scouting core', knots: ['overhand', 'figure8', 'reef', 'granny', 'sheetbend', 'bowline', 'halfhitches', 'tautline', 'clove', 'timber'] },
  { id: 'pioneering', name: 'Lashings', knots: ['square', 'shear'] },
];
