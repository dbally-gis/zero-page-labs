// Lightweight knot registry for lazy loading, industry filters, and job search.
// Browser pages load only this catalog (~3 KB) plus the active knot module on demand,
// so initial page load stays fast from 12 knots to 80+.

export const INDUSTRIES = [
  { id: 'all', name: 'All' },
  { id: 'scouting', name: 'Scouting' },
  { id: 'naval', name: 'Naval' },
  { id: 'fishing', name: 'Fishing' },
  { id: 'climbing', name: 'Climbing' },
  { id: 'pioneering', name: 'Lashings' },
];

export const CATALOG = [
  { id: 'overhand', name: 'Overhand knot', family: 'Stoppers', sets: ['scouting'], tags: 'thumb stopper fray basic', file: 'overhand.mjs', exportName: 'overhand' },
  { id: 'figure8', name: 'Figure-eight knot', family: 'Stoppers', sets: ['scouting', 'naval', 'climbing'], tags: 'flemish stopper sheet sailing untie', file: 'figure8.mjs', exportName: 'figure8' },
  { id: 'reef', name: 'Reef knot', family: 'Bends', sets: ['scouting', 'naval'], tags: 'square parcel bandage bind flat', file: 'reef.mjs', exportName: 'reef' },
  { id: 'granny', name: 'Granny knot', family: 'Bends', sets: ['scouting'], tags: 'mistake wrong slip jam', file: 'reef.mjs', exportName: 'granny', badge: 'the mistake' },
  { id: 'slipreef', name: 'Slipped reef knot', family: 'Bends', sets: ['scouting', 'naval'], tags: 'reefing half bow quick release sail bundle slip', file: 'slipreef.mjs', exportName: 'slipreef' },
  { id: 'sheetbend', name: 'Sheet bend', family: 'Bends', sets: ['scouting', 'naval'], tags: 'weaver join two ropes unequal thickness', file: 'sheetbend.mjs', exportName: 'sheetbend' },
  { id: 'bowline', name: 'Bowline', family: 'Loops', sets: ['scouting', 'naval', 'climbing'], tags: 'king fixed loop rescue mooring sail clew rabbit', file: 'bowline.mjs', exportName: 'bowline' },
  { id: 'slipknot', name: 'Slip knot', family: 'Loops', sets: ['scouting'], tags: 'slipped overhand running noose quick release temporary loop', file: 'slipknot.mjs', exportName: 'slipknot' },
  { id: 'halfhitches', name: 'Two half hitches', family: 'Hitches', sets: ['scouting', 'naval'], tags: 'post ring tree tent guy boat painter tie up', file: 'halfhitches.mjs', exportName: 'halfhitches' },
  { id: 'roundturn', name: 'Round turn and two half hitches', family: 'Hitches', sets: ['scouting', 'naval'], tags: 'mooring piling dock boat heavy load post rail', file: 'roundturn.mjs', exportName: 'roundturn' },
  { id: 'tautline', name: 'Taut-line hitch', family: 'Hitches', sets: ['scouting'], tags: 'tent guy line adjustable sliding stake clothesline', file: 'tautline.mjs', exportName: 'tautline' },
  { id: 'clove', name: 'Clove hitch', family: 'Hitches', sets: ['scouting', 'naval', 'pioneering'], tags: 'rail post spar fender stanchion start lashing', file: 'clove.mjs', exportName: 'clove' },
  { id: 'rolling', name: 'Rolling hitch', family: 'Hitches', sets: ['naval', 'scouting'], tags: 'magnus stopper grip spar rail winch sheet preventer sideways pull', file: 'rolling.mjs', exportName: 'rolling' },
  { id: 'anchor', name: 'Anchor bend', family: 'Hitches', sets: ['naval'], tags: 'fisherman rode ring mooring surge metal anchor', file: 'anchor.mjs', exportName: 'anchor' },
  { id: 'timber', name: 'Timber hitch', family: 'Hitches', sets: ['scouting', 'pioneering'], tags: 'log drag hoist spar diagonal', file: 'timber.mjs', exportName: 'timber' },
  { id: 'palomar', name: 'Palomar knot', family: 'Fishing', sets: ['fishing'], tags: 'hook eye braid mono doubled overhand fishing lure swivel', file: 'palomar.mjs', exportName: 'palomar' },
  { id: 'clinch', name: 'Improved clinch knot', family: 'Fishing', sets: ['fishing'], tags: 'fisherman hook eye mono fluorocarbon lure swivel five turns', file: 'clinch.mjs', exportName: 'clinch' },
  { id: 'uni', name: 'Uni knot', family: 'Fishing', sets: ['fishing'], tags: 'duncan loop grinner hook eye braid mono lure swivel sliding', file: 'uni.mjs', exportName: 'uni' },
  { id: 'figure8bight', name: 'Figure-eight on a bight', family: 'Loops', sets: ['climbing', 'scouting'], tags: 'anchor fixed loop rescue climbing doubled bight harness', file: 'figure8bight.mjs', exportName: 'figure8bight' },
  { id: 'butterfly', name: 'Alpine butterfly loop', family: 'Loops', sets: ['climbing', 'scouting'], tags: 'lineman mid-line glacier highline three way load isolate damaged rope', file: 'butterfly.mjs', exportName: 'butterfly' },
  { id: 'square', name: 'Square lashing', family: 'Lashings', sets: ['pioneering'], tags: 'spars poles right angle trestle camp gadget', file: 'square.mjs', exportName: 'square' },
  { id: 'shear', name: 'Shear lashing', family: 'Lashings', sets: ['pioneering'], tags: 'poles parallel scissors a-frame sheer legs', file: 'shear.mjs', exportName: 'shear' },
];

export const BY_ID = Object.fromEntries(CATALOG.map((c) => [c.id, c]));

const cache = new Map();
export async function loadKnotRecord(id) {
  const entry = BY_ID[id] || BY_ID.overhand;
  if (cache.has(entry.id)) return cache.get(entry.id);
  const mod = await import(`./${entry.file}`);
  const rec = mod[entry.exportName];
  cache.set(entry.id, rec);
  return rec;
}
