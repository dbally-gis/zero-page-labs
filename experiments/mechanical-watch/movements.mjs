// Real calibres to compare. Every figure comes from a source in SOURCES that was opened on 2026-12-04.
// null means none of those sources states it; the page shows "not published" rather than a guess.
// rate: the maker's or certifier's official limits in seconds a day, and what was tested.

export const SOURCES = {
  tmi: { title: 'Time Module, NH35A specification sheet', url: 'https://www.timemodule.com/upload/category/24/spec_sheet/NH35_SS.pdf', supports: 'NH35A: 21,600 beats an hour, 24 jewels, more than 41 hours, −20 to +40 s a day on the movement at 23 °C in a 20-second measurement, made in Japan or Malaysia.' },
  calcorner: { title: 'Caliber Corner, Seiko NH35A', url: 'https://calibercorner.com/seiko-caliber-nh35a', supports: 'The NH35A’s Diashock shock protection.' },
  eta: { title: 'ETA, 2824-2 manufacturing information (2010), copy hosted by watch-spare.com', url: 'https://www.watch-spare.com/amfile/file/download/file/1/product/10107/', supports: 'The four ETA grades: positions adjusted, rate limits, hairspring, balance, pallets, shock protection and decoration of each; 25 jewels, 28,800 beats an hour, 38 hours; 95% of each delivered batch must be within the limits.' },
  sellita: { title: 'Sellita, SW200-1 technical documentation (2024)', url: 'https://www.sellita.ch/scripts/calibres/images/DocTec_SW200-1_7.pdf', supports: 'The SW200-1: same size, beat and grade limits as the ETA 2824-2, 26 jewels.' },
  qp3235: { title: 'Quill & Pad, a watchmaker’s comparison of Rolex calibres 3135 and 3235 (2023)', url: 'https://quillandpad.com/2023/09/19/which-rolex-movement-takes-the-top-spot-a-watchmakers-comparison-of-rolex-calibers-3135-and-3235-plus-which-is-better-reprise/', supports: 'Rolex 3235: 28,800 beats an hour, 31 jewels, 70 hours, Chronergy escapement in nickel-phosphorus, Paraflex, Parachrom hairspring.' },
  sjxchronergy: { title: 'SJX Watches, In-Depth: The Rolex Chronergy System (2021)', url: 'https://watchesbysjx.com/2021/05/rolex-chronergy-analysis.html', supports: 'Chronergy is a modified lever escapement; Rolex claims it is 15% more efficient.' },
  ttrolex: { title: 'Time+Tide, What is the Rolex Superlative Chronometer standard', url: 'https://timeandtidewatches.com/what-is-the-rolex-superlative-chronometer-standard/', supports: '−2 to +2 s a day on the cased watch, after the movement passes COSC.' },
  omega8900: { title: 'Omega, Constellation Co-Axial Master Chronometer 41 mm', url: 'https://www.omegawatches.com/en-us/watch-omega-constellation-co-axial-master-chronometer-41-mm-13130412104001', supports: 'Calibre 8900: 25,200 beats an hour, 60 hours, free-sprung balance, silicon balance spring, co-axial escapement, 15,000 gauss, finish.' },
  omegamc: { title: 'Omega, Master Chronometer certification', url: 'https://www.omegawatches.com/masterchronometercertification', supports: 'The eight METAS tests on the cased watch: 0 to +5 s a day over four days of simulated wear; separate tests inside and after a 15,000-gauss field.' },
  gs9sa5: { title: 'Grand Seiko, calibre 9SA5', url: 'https://www.grand-seiko.com/us-en/collections/movement/mechanical/9SA5', supports: '9SA5: 36,000 beats an hour, 47 jewels, about 80 hours, −3 to +5 s a day on the uncased movement in six positions over 12 days, free-sprung balance set by four screws, Dual Impulse escapement, curved overcoil, finish.' },
  gsstd: { title: 'Grand Seiko, 9S instruction booklet: the Grand Seiko Standard', url: 'https://www.grand-seiko.com/instructions/html/GS_9S_en/AGFISYlmvxdvqd', supports: 'Grand Seiko Standard −3 to +5 and Special Standard −2 to +4 s a day; 17 days, six positions, 8, 23 and 38 °C.' },
  patek26: { title: 'Patek Philippe, calibre 26-330', url: 'https://www.patek.com/en/collection/movements/26-330', supports: '26-330 S C: 30 jewels, 35 to 45 hours, Gyromax balance, Spiromax spring, Patek Philippe Seal.' },
  patekfreq: { title: 'Patek Philippe, Calatrava 5226G-001', url: 'https://patek.com/en/collection/calatrava/5226G-001', supports: 'The 26-330 S C beats 28,800 times an hour.' },
  patekseal: { title: 'Patek Philippe, The Patek Philippe Seal', url: 'https://www.patek.com/en/manufacture/a-story-of-independence/the-patek-philippe-seal', supports: '−1 to +2 s a day, checked from the uncased movement to the finished watch on simulators; the finishing rules.' },
  ttcosc: { title: 'Time+Tide, What is COSC certification', url: 'https://timeandtidewatches.com/what-is-cosc-certification/', supports: 'COSC tests the uncased movement for 15 days in five positions at 8, 23 and 38 °C; mean daily rate −4 to +6 s.' },
  metas: { title: 'METAS, Watch certification', url: 'https://www.metas.admin.ch/en/watch-certification', supports: 'A chronometer under ISO 3159 runs −4 to +6 s a day and only the movement is tested; the Master Chronometer tests the cased watch to 0 to +5 and 1.5 tesla.' },
  sjxexcellence: { title: 'SJX Watches, COSC Excellence Chronometer testing (2026)', url: 'https://watchesbysjx.com/2026/02/cosc-excellence-chronometer-testing.html', supports: 'Standard COSC tests a bare movement standing still and leaves out magnetism; the new optional Excellence certificate tests cased watches to −2 to +4 s a day, with simulated wear and a 200-gauss magnetism check.' },
  sjxgeneva: { title: 'SJX Watches, improvements to the Geneva Seal (2011)', url: 'https://watchesbysjx.com/2011/11/announcing-long-awaited-improvements-to-the-geneva-seal-including-functional-testing.html', supports: 'Since June 2012 the Geneva Seal also tests the cased watch: within a minute after seven days on a wearing machine.' },
  wipo: { title: 'Ordinance on the use of “Swiss” for watches, SR 232.119 (German text, status 1 January 2019), WIPO Lex', url: 'https://www.wipo.int/wipolex/en/legislation/details/19179', supports: 'What makes a watch and a movement Swiss: Articles 1a and 2.' },
  ige: { title: 'Swiss Federal Institute of Intellectual Property, revision of the watch ordinance', url: 'https://www.ige.ch/en/law-and-policy/national-ip-law/indications-of-source/swiss-indications-of-source/industry-ordinances/revision-of-the-ordinance-on-the-use-of-swiss-for-watches', supports: 'In force 1 January 2017; 60% of the cost of the whole watch; a Swiss movement needs Swiss parts worth half the value of its components.' },
  monoorgan: { title: 'Monochrome, Technical perspective: the regulating organ (2016)', url: 'https://monochrome-watches.com/technical-perspective-guide-regulating-organ/', supports: 'Nivarox alloys barely change with temperature; silicon springs are light and non-magnetic; the Breguet overcoil lets the spring breathe evenly; free-sprung balances time better and a knock cannot move a regulator.' },
};

const NOT = null;

export const MOVEMENTS = [
  {
    id: 'nh35', name: 'Seiko NH35A', short: 'NH35A', maker: 'Seiko Instruments (Time Module)', origin: 'Japan or Malaysia',
    grade: 'The everyday automatic inside many affordable watches',
    vph: 21600, jewels: 24, reserve: 'more than 41 h',
    rate: { lo: -20, hi: 40, basis: 'reading', cased: false, tested: 'the movement, in a 20-second reading at 23 °C; positions not stated' },
    hairspring: NOT, balance: NOT, escapement: NOT, shock: 'Diashock', magnetism: '4,800 A/m (about 60 gauss)',
    finish: 'None listed', cert: 'None',
    src: ['tmi', 'calcorner'],
  },
  {
    id: 'eta-std', name: 'ETA 2824-2, Standard grade', short: '2824-2 Standard', maker: 'ETA (Swatch Group)', origin: 'Switzerland',
    grade: 'The Swiss workhorse in its plainest grade',
    vph: 28800, jewels: 25, reserve: '38 h',
    rate: { lo: 0, hi: 24, basis: 'reading', cased: false, tested: 'the movement, adjusted in 2 positions, read on a timing machine just after full winding; 95% of each batch within' },
    hairspring: 'Nivarox 2', balance: 'Nickel, with a regulator index', escapement: 'Swiss lever', shock: 'Etachocs', magnetism: NOT,
    finish: 'No decoration', cert: 'None',
    src: ['eta'],
  },
  {
    id: 'eta-top', name: 'ETA 2824-2, Top grade', short: '2824-2 Top', maker: 'ETA (Swatch Group)', origin: 'Switzerland',
    grade: 'The same design, better parts, adjusted in more positions',
    vph: 28800, jewels: 25, reserve: '38 h',
    rate: { lo: 0, hi: 8, basis: 'reading', cased: false, tested: 'the movement, adjusted in 5 positions, read on a timing machine just after full winding; 95% of each batch within' },
    hairspring: 'Anachron', balance: 'Glucydur, with a regulator index', escapement: 'Swiss lever, red ruby pallets', shock: 'Incabloc', magnetism: NOT,
    finish: 'Snailed rotor', cert: 'None',
    src: ['eta'],
  },
  {
    id: 'eta-cosc', name: 'ETA 2824-2, Chronometer grade', short: '2824-2 Chronometer', maker: 'ETA (Swatch Group)', origin: 'Switzerland',
    grade: 'The same design again, sent to COSC for a chronometer certificate',
    vph: 28800, jewels: 25, reserve: '38 h',
    rate: { lo: -4, hi: 6, basis: 'days', cased: false, tested: 'the uncased movement by COSC: 15 days, 5 positions, 8, 23 and 38 °C' },
    hairspring: 'Anachron', balance: 'Glucydur, with a regulator index', escapement: 'Swiss lever, red ruby pallets', shock: 'Incabloc', magnetism: NOT,
    finish: 'Snailed rotor, numbered barrel bridge', cert: 'COSC chronometer (ISO 3159)',
    src: ['eta', 'ttcosc', 'metas'],
  },
  {
    id: 'rolex', name: 'Rolex 3235', short: 'Rolex 3235', maker: 'Rolex', origin: 'Switzerland',
    grade: 'A large in-house maker’s modern automatic',
    vph: 28800, jewels: 31, reserve: 'about 70 h',
    rate: { lo: -2, hi: 2, basis: 'unstated', cased: true, tested: 'the cased watch, after COSC has tested the movement' },
    hairspring: 'Parachrom', balance: NOT, escapement: 'Chronergy, a modified lever in nickel-phosphorus', shock: 'Paraflex', magnetism: NOT,
    finish: NOT, cert: 'COSC, then Rolex Superlative Chronometer',
    src: ['qp3235', 'sjxchronergy', 'ttrolex'],
  },
  {
    id: 'omega', name: 'Omega 8900', short: 'Omega 8900', maker: 'Omega (Swatch Group)', origin: 'Switzerland',
    grade: 'A co-axial automatic certified by the Swiss metrology institute',
    vph: 25200, jewels: NOT, reserve: '60 h',
    rate: { lo: 0, hi: 5, basis: 'days', cased: true, tested: 'the cased watch by METAS: 4 days of simulated wear; separate tests in 6 positions and after exposure to 15,000 gauss' },
    hairspring: 'Silicon', balance: 'Free-sprung', escapement: 'Co-axial', shock: NOT, magnetism: '15,000 gauss',
    finish: 'Rhodium-plated bridges and rotor with Geneva waves in arabesque', cert: 'COSC, then METAS Master Chronometer',
    src: ['omega8900', 'omegamc', 'metas'],
  },
  {
    id: 'gs', name: 'Grand Seiko 9SA5', short: 'GS 9SA5', maker: 'Grand Seiko', origin: 'Japan',
    grade: 'Japan’s high-grade answer: fast beat, long reserve',
    vph: 36000, jewels: 47, reserve: 'about 80 h',
    rate: { lo: -3, hi: 5, basis: 'days', cased: false, tested: 'the uncased movement: 12 days, 6 positions' },
    hairspring: 'Curved overcoil (alloy not stated)', balance: 'Free-sprung, set by four screws on the rim', escapement: 'Dual Impulse', shock: NOT, magnetism: NOT,
    finish: 'Bridge edges, ridges and screw holes cut and polished bright; sides matte', cert: 'Grand Seiko Standard',
    src: ['gs9sa5', 'gsstd'],
  },
  {
    id: 'patek', name: 'Patek Philippe 26-330 S C', short: 'Patek 26-330', maker: 'Patek Philippe', origin: 'Switzerland',
    grade: 'Haute horlogerie: hand-finished and tested as a whole watch',
    vph: 28800, jewels: 30, reserve: '35 to 45 h',
    rate: { lo: -1, hi: 2, basis: 'days', cased: true, tested: 'from the uncased movement to the finished watch, on wearing simulators' },
    hairspring: 'Spiromax', balance: 'Gyromax', escapement: NOT, shock: NOT, magnetism: NOT,
    finish: 'Polished chamfers on every bridge top, polished jewel sinks, chamfered train wheels, gold rotor', cert: 'Patek Philippe Seal',
    src: ['patek26', 'patekfreq', 'patekseal'],
  },
];

// table rows, in reading order: [label, how to show a movement's value]
export const ROWS = [
  ['Made in', (m) => m.origin],
  ['Rated accuracy', (m) => rateText(m.rate)],
  ['Tested as', (m) => m.rate.tested],
  ['Beats an hour', (m) => `${m.vph.toLocaleString('en-US')} (${m.vph / 3600 / 2} Hz)`],
  ['Hairspring', (m) => m.hairspring],
  ['Balance', (m) => m.balance],
  ['Escapement', (m) => m.escapement],
  ['Shock protection', (m) => m.shock],
  ['Magnetism', (m) => m.magnetism],
  ['Power reserve', (m) => m.reserve],
  ['Jewels', (m) => m.jewels],
  ['Finishing', (m) => m.finish],
  ['Certificate', (m) => m.cert],
];

const sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const rateText = (r) => `${sign(r.lo)} to ${sign(r.hi)} s a day`;

// ready-made pairs that each answer one question
export const PAIRS = [
  ['nh35', 'patek', 'Everyday against the finest'],
  ['eta-std', 'eta-cosc', 'One design, two grades'],
  ['rolex', 'gs', 'Swiss against Japanese'],
];
