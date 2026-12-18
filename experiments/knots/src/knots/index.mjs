import { albright } from './albright.mjs';
import { anchor } from './anchor.mjs';
import { ashleystopper } from './ashleystopper.mjs';
import { blakes } from './blakes.mjs';
import { bloodknot } from './bloodknot.mjs';
import { bowline } from './bowline.mjs';
import { bowlinebight } from './bowlinebight.mjs';
import { buntline } from './buntline.mjs';
import { butterfly } from './butterfly.mjs';
import { carrick } from './carrick.mjs';
import { cleathitch } from './cleathitch.mjs';
import { clinch } from './clinch.mjs';
import { clove } from './clove.mjs';
import { constrictor } from './constrictor.mjs';
import { cowhitch } from './cowhitch.mjs';
import { diagonal } from './diagonal.mjs';
import { doublefishermans } from './doublefishermans.mjs';
import { doubleoverhand } from './doubleoverhand.mjs';
import { doublesheet } from './doublesheet.mjs';
import { dropperloop } from './dropperloop.mjs';
import { farrimond } from './farrimond.mjs';
import { figure8 } from './figure8.mjs';
import { figure8bight } from './figure8bight.mjs';
import { figure8follow } from './figure8follow.mjs';
import { fishermans } from './fishermans.mjs';
import { girth } from './girth.mjs';
import { halfhitches } from './halfhitches.mjs';
import { highwaymans } from './highwaymans.mjs';
import { honda } from './honda.mjs';
import { hunters } from './hunters.mjs';
import { icicle } from './icicle.mjs';
import { klemheist } from './klemheist.mjs';
import { marlinspike } from './marlinspike.mjs';
import { munter } from './munter.mjs';
import { overhand } from './overhand.mjs';
import { palomar } from './palomar.mjs';
import { perfection } from './perfection.mjs';
import { pilehitch } from './pilehitch.mjs';
import { prusik } from './prusik.mjs';
import { rapala } from './rapala.mjs';
import { granny, reef } from './reef.mjs';
import { rolling } from './rolling.mjs';
import { roundturn } from './roundturn.mjs';
import { shear } from './shear.mjs';
import { sheepshank } from './sheepshank.mjs';
import { sheetbend } from './sheetbend.mjs';
import { siberian } from './siberian.mjs';
import { slipknot } from './slipknot.mjs';
import { slipreef } from './slipreef.mjs';
import { snell } from './snell.mjs';
import { square } from './square.mjs';
import { stevedore } from './stevedore.mjs';
import { surgeons } from './surgeons.mjs';
import { surgeonsloop } from './surgeonsloop.mjs';
import { tautline } from './tautline.mjs';
import { timber } from './timber.mjs';
import { trilene } from './trilene.mjs';
import { truckers } from './truckers.mjs';
import { uni } from './uni.mjs';
import { waterknot } from './waterknot.mjs';
import { zeppelins } from './zeppelins.mjs';

// Order is the order of the picker (grouped by family, starting with the foundational overhand).
export const KNOTS = {
  // Stoppers (5)
  overhand, doubleoverhand, figure8, stevedore, ashleystopper,
  // Bends (12)
  reef, granny, slipreef, surgeons, sheetbend, doublesheet,
  fishermans, doublefishermans, waterknot, carrick, zeppelins, hunters,
  // Loops (10)
  bowline, bowlinebight, slipknot, figure8bight, figure8follow,
  butterfly, perfection, surgeonsloop, dropperloop, honda,
  // Hitches & friction hitches (23)
  halfhitches, roundturn, tautline, clove, rolling, anchor, timber,
  girth, cowhitch, buntline, constrictor, icicle, cleathitch, pilehitch,
  prusik, klemheist, munter, blakes, marlinspike,
  truckers, siberian, farrimond, highwaymans,
  // Fishing (8)
  palomar, clinch, uni, trilene, snell, rapala, bloodknot, albright,
  // Utility (1)
  sheepshank,
  // Lashings (3)
  square, shear, diagonal,
};

export const SETS = [
  {
    id: 'scouting',
    name: 'Scouting core',
    knots: [
      'overhand', 'figure8', 'reef', 'granny', 'slipreef', 'surgeons', 'sheetbend', 'doublesheet',
      'bowline', 'slipknot', 'honda', 'halfhitches', 'roundturn', 'tautline', 'clove', 'rolling',
      'timber', 'cowhitch', 'constrictor', 'sheepshank', 'square', 'shear', 'diagonal',
    ],
  },
  {
    id: 'naval',
    name: 'Naval & sailing',
    knots: [
      'figure8', 'stevedore', 'ashleystopper', 'reef', 'slipreef', 'sheetbend', 'doublesheet',
      'carrick', 'zeppelins', 'hunters', 'bowline', 'halfhitches', 'roundturn', 'clove', 'rolling',
      'anchor', 'buntline', 'constrictor', 'icicle', 'cleathitch', 'pilehitch', 'highwaymans', 'sheepshank',
    ],
  },
  {
    id: 'fishing',
    name: 'Fishing',
    knots: [
      'palomar', 'clinch', 'uni', 'trilene', 'snell', 'rapala', 'perfection', 'surgeonsloop',
      'dropperloop', 'bloodknot', 'albright', 'fishermans', 'surgeons',
    ],
  },
  {
    id: 'climbing',
    name: 'Climbing & rescue',
    knots: [
      'doubleoverhand', 'figure8', 'doublefishermans', 'waterknot', 'bowline', 'bowlinebight',
      'figure8bight', 'figure8follow', 'butterfly', 'girth', 'prusik', 'klemheist', 'munter', 'clove',
    ],
  },
  {
    id: 'arborist',
    name: 'Arborist & rigging',
    knots: [
      'blakes', 'prusik', 'klemheist', 'icicle', 'timber', 'cowhitch', 'girth', 'clove',
      'running' && 'marlinspike', 'bowline', 'figure8bight', 'butterfly', 'zeppelins', 'doublefishermans',
    ].filter(Boolean),
  },
  {
    id: 'camping',
    name: 'Camping & utility',
    knots: [
      'tautline', 'truckers', 'siberian', 'farrimond', 'highwaymans', 'marlinspike', 'slipknot',
      'halfhitches', 'clove', 'bowline', 'timber', 'sheepshank', 'square', 'diagonal',
    ],
  },
  {
    id: 'pioneering',
    name: 'Lashings',
    knots: ['clove', 'timber', 'constrictor', 'square', 'shear', 'diagonal'],
  },
];
