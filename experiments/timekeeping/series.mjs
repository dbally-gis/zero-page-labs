// The series index: seven ways to keep time, in order of what keeps the beat. Every figure here is stated, with its
// source, on the page it links to.
export const PAGES = [
  { slug: 'sundial', title: 'Sundial', beat: 'The turning Earth', hz: 1 / 86400, hzText: 'once a day',
    count: 'Nothing: its shadow reads the turning Earth directly off the hour lines', era: 'Shadow clocks by about 1500 BC',
    line: 'Right by the sun and wrong by your watch, by up to 16 minutes, more if your time zone is far off.' },
  { slug: 'water-clock', title: 'Water and sand', beat: 'A steady flow, or Su Song’s wheel stepping once a scoop', hz: 1 / 24, hzText: 'a step every 24 s',
    count: 'A falling level, a rising float, a pile of sand', era: 'Karnak, about 1400 BC; Su Song, 1088–1094',
    line: 'Shape a vessel so its level falls evenly, and see why sand doesn’t care how much is left.' },
  { slug: 'grandfather-clock', title: 'Grandfather clock', beat: 'A pendulum, one second a swing', hz: 0.5, hzText: 'one swing a second',
    count: 'An anchor and a gear train', era: 'Huygens’ pendulum clock, 1656; the anchor, about 1670',
    line: 'Watch the anchor catch, recoil and drop at real speed, and let the weight run down.' },
  { slug: '', title: 'Mechanical watch', beat: 'A balance wheel and hairspring', hz: 2.5, hzText: '18,000 beats an hour',
    count: 'A lever escapement', era: 'The hand-wound lever watch',
    line: 'Slow the escapement a hundredfold, pull a part out to see what stops, and take it apart.' },
  { slug: 'tuning-fork', title: 'Tuning-fork watch', beat: 'A steel fork kept humming by a transistor', hz: 360, hzText: '360 Hz',
    count: 'A 300-tooth index wheel', era: 'Bulova Accutron, 1960',
    line: 'A fork pushes the hands round a tooth at a time. Slow it down and hear it hum.' },
  { slug: 'quartz', title: 'Quartz watch', beat: 'A quartz crystal', hz: 32768, hzText: '32,768 Hz',
    count: 'Fifteen halvings and a stepping motor', era: 'Seiko Quartz Astron, 1969',
    line: 'Slow time 32,768 times to watch the crystal ring and the counter halve it.' },
  { slug: 'atomic-clock', title: 'Atomic clock', beat: 'Caesium atoms, steering quartz', hz: 9192631770, hzText: '9,192,631,770 Hz',
    count: 'A quartz oscillator, locked to the atoms; then radio to your wrist and GPS from orbit', era: 'Essen and Parry’s caesium standard, 1955',
    line: 'Steer quartz with caesium, read the time code a radio watch hears, and see why GPS needs relativity.' },
];
export const href = (p) => (p.slug ? `../mechanical-watch/${p.slug}/` : '../mechanical-watch/');
