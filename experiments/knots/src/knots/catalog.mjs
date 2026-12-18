// Lightweight knot registry for lazy loading, industry filters, and job search.
// Browser pages load only this catalog (~8 KB) plus the active knot module on demand,
// so initial page load stays fast across all 62 knots.

export const INDUSTRIES = [
  { id: 'all', name: 'All' },
  { id: 'scouting', name: 'Scouting' },
  { id: 'naval', name: 'Naval' },
  { id: 'fishing', name: 'Fishing' },
  { id: 'climbing', name: 'Climbing' },
  { id: 'arborist', name: 'Arborist' },
  { id: 'camping', name: 'Camping' },
  { id: 'pioneering', name: 'Lashings' },
];

export const CATALOG = [
  // Stoppers (5)
  { id: 'overhand', name: 'Overhand knot', family: 'Stoppers', sets: ['scouting'], tags: 'thumb stopper fray basic', file: 'overhand.mjs', exportName: 'overhand' },
  { id: 'doubleoverhand', name: 'Double overhand knot', family: 'Stoppers', sets: ['climbing', 'scouting'], tags: 'strangle barrel stopper backup tail rappel', file: 'doubleoverhand.mjs', exportName: 'doubleoverhand' },
  { id: 'figure8', name: 'Figure-eight knot', family: 'Stoppers', sets: ['scouting', 'naval', 'climbing'], tags: 'flemish stopper sheet sailing untie', file: 'figure8.mjs', exportName: 'figure8' },
  { id: 'stevedore', name: 'Stevedore knot', family: 'Stoppers', sets: ['naval'], tags: 'bulky stopper block pulley grommet extra wrap figure eight', file: 'stevedore.mjs', exportName: 'stevedore' },
  { id: 'ashleystopper', name: 'Ashley’s stopper knot', family: 'Stoppers', sets: ['naval'], tags: 'oysterman triangular three lobe bulky stopper block grommet', file: 'ashleystopper.mjs', exportName: 'ashleystopper' },

  // Bends (12)
  { id: 'reef', name: 'Reef knot', family: 'Bends', sets: ['scouting', 'naval'], tags: 'square parcel bandage bind flat', file: 'reef.mjs', exportName: 'reef' },
  { id: 'granny', name: 'Granny knot', family: 'Bends', sets: ['scouting'], tags: 'mistake wrong slip jam', file: 'reef.mjs', exportName: 'granny', badge: 'the mistake' },
  { id: 'slipreef', name: 'Slipped reef knot', family: 'Bends', sets: ['scouting', 'naval'], tags: 'reefing half bow quick release sail bundle slip', file: 'slipreef.mjs', exportName: 'slipreef' },
  { id: 'surgeons', name: 'Surgeon’s knot', family: 'Bends', sets: ['scouting', 'fishing'], tags: 'double twist reef binding parcel suture leader tight', file: 'surgeons.mjs', exportName: 'surgeons' },
  { id: 'sheetbend', name: 'Sheet bend', family: 'Bends', sets: ['scouting', 'naval'], tags: 'weaver join two ropes unequal thickness', file: 'sheetbend.mjs', exportName: 'sheetbend' },
  { id: 'doublesheet', name: 'Double sheet bend', family: 'Bends', sets: ['naval', 'scouting'], tags: 'unequal slippery wet rope join two lines extra turn', file: 'doublesheet.mjs', exportName: 'doublesheet' },
  { id: 'fishermans', name: 'Fisherman’s knot', family: 'Bends', sets: ['fishing', 'scouting'], tags: 'englishman angler join thin cord mono sliding overhand', file: 'fishermans.mjs', exportName: 'fishermans' },
  { id: 'doublefishermans', name: 'Double fisherman’s knot', family: 'Bends', sets: ['climbing', 'arborist'], tags: 'grapevine rappel join two ropes prusik cord loop', file: 'doublefishermans.mjs', exportName: 'doublefishermans' },
  { id: 'waterknot', name: 'Water knot', family: 'Bends', sets: ['climbing'], tags: 'ring bend tape webbing sling flat overhand follow through', file: 'waterknot.mjs', exportName: 'waterknot' },
  { id: 'carrick', name: 'Carrick bend', family: 'Bends', sets: ['naval'], tags: 'anchor hawser heavy cable mat weave non-jamming', file: 'carrick.mjs', exportName: 'carrick' },
  { id: 'zeppelins', name: 'Zeppelin bend', family: 'Bends', sets: ['naval', 'arborist'], tags: 'rosendahl 6 9 heavy tow mooring non-jamming easy untie', file: 'zeppelins.mjs', exportName: 'zeppelins' },
  { id: 'hunters', name: 'Hunter’s bend', family: 'Bends', sets: ['naval'], tags: 'rigger bend interlocking overhand loops join two lines', file: 'hunters.mjs', exportName: 'hunters' },

  // Loops (10)
  { id: 'bowline', name: 'Bowline', family: 'Loops', sets: ['scouting', 'naval', 'climbing', 'arborist', 'camping'], tags: 'king fixed loop rescue mooring sail clew rabbit', file: 'bowline.mjs', exportName: 'bowline' },
  { id: 'bowlinebight', name: 'Bowline on a bight', family: 'Loops', sets: ['climbing'], tags: 'double loop rescue bosun chair two leg mid-line', file: 'bowlinebight.mjs', exportName: 'bowlinebight' },
  { id: 'slipknot', name: 'Slip knot', family: 'Loops', sets: ['scouting', 'camping'], tags: 'slipped overhand running noose quick release temporary loop', file: 'slipknot.mjs', exportName: 'slipknot' },
  { id: 'figure8bight', name: 'Figure-eight on a bight', family: 'Loops', sets: ['climbing', 'scouting', 'arborist'], tags: 'anchor fixed loop rescue climbing doubled bight harness', file: 'figure8bight.mjs', exportName: 'figure8bight' },
  { id: 'figure8follow', name: 'Figure-eight follow-through', family: 'Loops', sets: ['climbing'], tags: 'rethreaded traced harness tie-in belay ring climbing', file: 'figure8follow.mjs', exportName: 'figure8follow' },
  { id: 'butterfly', name: 'Alpine butterfly loop', family: 'Loops', sets: ['climbing', 'scouting', 'arborist'], tags: 'lineman mid-line glacier highline three way load isolate damaged rope', file: 'butterfly.mjs', exportName: 'butterfly' },
  { id: 'perfection', name: 'Perfection loop', family: 'Loops', sets: ['fishing'], tags: 'angler fly leader straight inline fixed loop tippet', file: 'perfection.mjs', exportName: 'perfection' },
  { id: 'surgeonsloop', name: 'Surgeon’s loop', family: 'Loops', sets: ['fishing'], tags: 'fast dropper end loop doubled leader fly fishing', file: 'surgeonsloop.mjs', exportName: 'surgeonsloop' },
  { id: 'dropperloop', name: 'Dropper loop', family: 'Loops', sets: ['fishing'], tags: 'mid-line stand-off rig teaser hook bottom fishing', file: 'dropperloop.mjs', exportName: 'dropperloop' },
  { id: 'honda', name: 'Honda knot', family: 'Loops', sets: ['scouting'], tags: 'lasso lariat bowstring stiff round eye noose', file: 'honda.mjs', exportName: 'honda' },

  // Hitches & friction hitches (23)
  { id: 'halfhitches', name: 'Two half hitches', family: 'Hitches', sets: ['scouting', 'naval', 'camping'], tags: 'post ring tree tent guy boat painter tie up', file: 'halfhitches.mjs', exportName: 'halfhitches' },
  { id: 'roundturn', name: 'Round turn and two half hitches', family: 'Hitches', sets: ['scouting', 'naval'], tags: 'mooring piling dock boat heavy load post rail', file: 'roundturn.mjs', exportName: 'roundturn' },
  { id: 'tautline', name: 'Taut-line hitch', family: 'Hitches', sets: ['scouting', 'camping'], tags: 'tent guy line adjustable sliding stake clothesline', file: 'tautline.mjs', exportName: 'tautline' },
  { id: 'clove', name: 'Clove hitch', family: 'Hitches', sets: ['scouting', 'naval', 'climbing', 'arborist', 'camping', 'pioneering'], tags: 'rail post spar fender stanchion start lashing', file: 'clove.mjs', exportName: 'clove' },
  { id: 'rolling', name: 'Rolling hitch', family: 'Hitches', sets: ['naval', 'scouting'], tags: 'magnus stopper grip spar rail winch sheet preventer sideways pull', file: 'rolling.mjs', exportName: 'rolling' },
  { id: 'anchor', name: 'Anchor bend', family: 'Hitches', sets: ['naval'], tags: 'fisherman rode ring mooring surge metal anchor', file: 'anchor.mjs', exportName: 'anchor' },
  { id: 'timber', name: 'Timber hitch', family: 'Hitches', sets: ['scouting', 'arborist', 'camping', 'pioneering'], tags: 'log drag hoist spar diagonal', file: 'timber.mjs', exportName: 'timber' },
  { id: 'girth', name: 'Girth hitch', family: 'Hitches', sets: ['climbing', 'arborist'], tags: 'lark foot sling carabiner ring runner strap attachment', file: 'girth.mjs', exportName: 'girth' },
  { id: 'cowhitch', name: 'Cow hitch', family: 'Hitches', sets: ['scouting', 'arborist'], tags: 'lark head post rail baggage tag lanyard open wrap', file: 'cowhitch.mjs', exportName: 'cowhitch' },
  { id: 'buntline', name: 'Buntline hitch', family: 'Hitches', sets: ['naval'], tags: 'halyard shackle ring jam-tight compact sail tie', file: 'buntline.mjs', exportName: 'buntline' },
  { id: 'constrictor', name: 'Constrictor knot', family: 'Hitches', sets: ['naval', 'scouting', 'pioneering'], tags: 'binding bag neck whipping hose clamp permanent tight', file: 'constrictor.mjs', exportName: 'constrictor' },
  { id: 'icicle', name: 'Icicle hitch', family: 'Hitches', sets: ['naval', 'arborist'], tags: 'smooth tapered pole mast spar endwise pull grip', file: 'icicle.mjs', exportName: 'icicle' },
  { id: 'cleathitch', name: 'Cleat hitch', family: 'Hitches', sets: ['naval'], tags: 'dock boat horn cleat mooring halyard figure eight lock', file: 'cleathitch.mjs', exportName: 'cleathitch' },
  { id: 'pilehitch', name: 'Pile hitch', family: 'Hitches', sets: ['naval'], tags: 'piling post bollard bight drop over fast mooring', file: 'pilehitch.mjs', exportName: 'pilehitch' },
  { id: 'prusik', name: 'Prusik hitch', family: 'Hitches', sets: ['climbing', 'arborist'], tags: 'friction ascend backup rappel rope grab crevasse rescue', file: 'prusik.mjs', exportName: 'prusik' },
  { id: 'klemheist', name: 'Klemheist hitch', family: 'Hitches', sets: ['climbing', 'arborist'], tags: 'friction webbing sling cord one-way ascend haul grip', file: 'klemheist.mjs', exportName: 'klemheist' },
  { id: 'munter', name: 'Munter hitch', family: 'Hitches', sets: ['climbing'], tags: 'italian HMS carabiner belay rappel friction lower', file: 'munter.mjs', exportName: 'munter' },
  { id: 'blakes', name: 'Blake’s hitch', family: 'Hitches', sets: ['arborist'], tags: 'tree climbing friction hitch arborist ascend descend moving rope', file: 'blakes.mjs', exportName: 'blakes' },
  { id: 'marlinspike', name: 'Marlinspike hitch', family: 'Hitches', sets: ['camping', 'arborist'], tags: 'hammock toggle stick spike handle temporary pull', file: 'marlinspike.mjs', exportName: 'marlinspike' },
  { id: 'truckers', name: 'Trucker’s hitch', family: 'Hitches', sets: ['camping'], tags: 'cargo tie down pulley mechanical advantage 3 to 1 roof rack tarp', file: 'truckers.mjs', exportName: 'truckers' },
  { id: 'siberian', name: 'Siberian hitch', family: 'Hitches', sets: ['camping'], tags: 'evenk quick release tarp ridgeline hammock tree mittens winter', file: 'siberian.mjs', exportName: 'siberian' },
  { id: 'farrimond', name: 'Farrimond friction hitch', family: 'Hitches', sets: ['camping'], tags: 'quick release adjustable guyline tent tarp tension slide', file: 'farrimond.mjs', exportName: 'farrimond' },
  { id: 'highwaymans', name: 'Highwayman’s hitch', family: 'Hitches', sets: ['camping', 'naval'], tags: 'quick release getaway draw hitch boat painter rail horse', file: 'highwaymans.mjs', exportName: 'highwaymans' },

  // Fishing (8)
  { id: 'palomar', name: 'Palomar knot', family: 'Fishing', sets: ['fishing'], tags: 'hook eye braid mono doubled overhand fishing lure swivel', file: 'palomar.mjs', exportName: 'palomar' },
  { id: 'clinch', name: 'Improved clinch knot', family: 'Fishing', sets: ['fishing'], tags: 'fisherman hook eye mono fluorocarbon lure swivel five turns', file: 'clinch.mjs', exportName: 'clinch' },
  { id: 'uni', name: 'Uni knot', family: 'Fishing', sets: ['fishing'], tags: 'duncan loop grinner hook eye braid mono lure swivel sliding', file: 'uni.mjs', exportName: 'uni' },
  { id: 'trilene', name: 'Trilene knot', family: 'Fishing', sets: ['fishing'], tags: 'double eye clinch hook mono fluoro strong fishing lure', file: 'trilene.mjs', exportName: 'trilene' },
  { id: 'snell', name: 'Snell knot', family: 'Fishing', sets: ['fishing'], tags: 'hook shank straight pull bait live circle hook inline', file: 'snell.mjs', exportName: 'snell' },
  { id: 'rapala', name: 'Rapala knot', family: 'Fishing', sets: ['fishing'], tags: 'non-slip loop lure crankbait minnow swim action fly', file: 'rapala.mjs', exportName: 'rapala' },
  { id: 'bloodknot', name: 'Blood knot', family: 'Fishing', sets: ['fishing'], tags: 'barrel join two lines fly leader tippet slim mono', file: 'bloodknot.mjs', exportName: 'bloodknot' },
  { id: 'albright', name: 'Albright special', family: 'Fishing', sets: ['fishing'], tags: 'join unequal lines heavy leader braid fly backing shock', file: 'albright.mjs', exportName: 'albright' },

  // Utility (1)
  { id: 'sheepshank', name: 'Sheepshank', family: 'Utility', sets: ['scouting', 'naval', 'camping'], tags: 'shorten rope bypass frayed damaged section temporary', file: 'sheepshank.mjs', exportName: 'sheepshank' },

  // Lashings (3)
  { id: 'square', name: 'Square lashing', family: 'Lashings', sets: ['pioneering', 'scouting', 'camping'], tags: 'spars poles right angle trestle camp gadget', file: 'square.mjs', exportName: 'square' },
  { id: 'shear', name: 'Shear lashing', family: 'Lashings', sets: ['pioneering', 'scouting'], tags: 'poles parallel scissors a-frame sheer legs', file: 'shear.mjs', exportName: 'shear' },
  { id: 'diagonal', name: 'Diagonal lashing', family: 'Lashings', sets: ['pioneering', 'scouting', 'camping'], tags: 'x-lashing crossed spars trestle brace pioneering tower', file: 'diagonal.mjs', exportName: 'diagonal' },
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
