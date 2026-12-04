// All the words on the page that belong to a part, a station or a state.
// Numbers here come from the model's own tooth counts (model.mjs) unless a
// source in index.html says otherwise; test_mechanical_watch checks the arithmetic.

export const STATIONS = [
  {
    id: 'mainspring', name: 'Mainspring', parts: ['barrel', 'winding'],
    title: 'A coiled spring is the only power there is',
    text: 'A long steel ribbon sits coiled inside the barrel. Winding the crown coils it tighter around the barrel’s axle. As it unwinds it drags the barrel round, slowly: one turn takes seven hours here.',
    facts: ['Barrel: 84 teeth', 'One turn in 7 hours', 'About 45 hours on a full wind (6½ turns)'],
  },
  {
    id: 'train', name: 'Gear train', parts: ['centre', 'third', 'fourth'],
    title: 'Three wheels trade force for speed',
    text: 'Each big wheel drives a small pinion on the next axle, so every step turns faster and pushes less hard. By the end of the train the escape wheel turns 4,200 times for every turn of the barrel.',
    facts: ['64 teeth drive 8', '60 teeth drive 8', '70 teeth drive 7'],
  },
  {
    id: 'escapement', name: 'Escapement', parts: ['escape', 'fork'],
    title: 'One tooth at a time',
    text: 'The escape wheel wants to spin. The pallet fork holds it by a single tooth and lets it go half a tooth at a time. Each release does two jobs: the wheel moves on, and the tooth slides across a ruby and gives the balance a push.',
    facts: ['15 teeth', '30 ticks for each turn', 'One turn every 6 seconds'],
  },
  {
    id: 'balance', name: 'Balance', parts: ['balance', 'hairspring'],
    title: 'The part that keeps time',
    text: 'The balance wheel and its hairspring are the watch’s pendulum. The spring pulls the wheel back to centre, the wheel overshoots, and back it comes. How long a swing takes is set by the wheel’s mass, how far out that mass sits, and the spring’s stiffness. Ideally it does not depend on how wide the swing is.',
    facts: ['5 beats a second', '18,000 beats an hour', 'About three quarters of a turn each way'],
  },
  {
    id: 'hands', name: 'Hands', parts: ['centre', 'fourth'],
    title: 'Counting is already done',
    text: 'The train’s speeds were chosen so that two of its axles keep useful time. The centre wheel turns once an hour and carries the minute hand. The fourth wheel turns once a minute and carries the seconds hand. A pair of small wheels under the dial slows the hour hand to one turn in twelve hours.',
    facts: ['Centre wheel: 1 turn an hour', 'Fourth wheel: 1 turn a minute', 'Hour hand: 12 to 1 under the dial'],
  },
];

export const PARTS = {
  plate: { name: 'Main plate', system: null, text: 'The floor of the movement. The wheels stand on it, the train’s axles turning in ruby bearings, and the bridges screw down onto it. The winding stem and crown come in from its edge.' },
  escape: { name: 'Escape wheel', system: 'escapement', text: 'The last wheel of the train and the only one with hooked teeth. It has 15 of them, and the pallet fork lets them past one at a time.' },
  fork: { name: 'Pallet fork', system: 'escapement', text: 'A lever with two ruby stones at one end and a fork at the other. The stones catch the escape wheel. The fork trades knocks with a ruby pin under the balance.' },
  fourth: { name: 'Fourth wheel', system: 'train', text: 'Turns once a minute, so the seconds hand rides on its axle. Its 70 teeth drive the 7-leaf pinion of the escape wheel.' },
  barrel: { name: 'Barrel and mainspring', label: 'Barrel', system: 'mainspring', text: 'A toothed drum with the mainspring coiled inside, drawn here with its lid off. The spring’s inner end hooks onto the axle and its outer end is held against the drum’s wall, so as it unwinds it drags the drum round.' },
  balance: { name: 'Balance wheel', system: 'balance', text: 'The part that keeps time. It swings one way, then back the other, and each one-way swing is a beat: five a second. A ruby pin underneath flicks the pallet fork on every pass.' },
  centre: { name: 'Centre wheel', system: 'train', text: 'Turns once an hour and carries the minute hand. Its small pinion is driven directly by the barrel.' },
  hairspring: { name: 'Hairspring', system: 'balance', text: 'A hair-thin spiral that pulls the balance back to centre every time it swings away. Its stiffness, together with the mass of the balance and how far out it sits, sets the rate of the watch.' },
  third: { name: 'Third wheel', system: 'train', text: 'The go-between. It takes the slow turn of the centre wheel and passes it on, faster, to the fourth wheel.' },
  cock: { name: 'Balance cock', system: 'balance', text: 'A bridge fixed at one end only. It holds the top pivot of the balance.' },
  trainBridge: { name: 'Train bridge', system: 'train', text: 'Holds the top pivots of the third, fourth and escape wheels, each turning in a ruby bearing.' },
  barrelBridge: { name: 'Barrel bridge', system: 'mainspring', text: 'Holds the barrel and the top of the centre wheel in place, and carries the winding wheels.' },
  winding: { name: 'Winding wheels', system: 'mainspring', text: 'Turning the crown turns a pinion on its stem. That turns the small crown wheel, which turns the ratchet wheel on the barrel’s axle and coils the mainspring. The click, a sprung catch, stops it unwinding backwards.' },
};

export const PHASES = {
  locked: ['Locked', 'A tooth rests against a ruby. The wheel is stopped and the balance swings free.'],
  unlocking: ['Unlocking', 'The balance’s ruby pin knocks the fork, and the ruby slides off the tooth.'],
  impulse: ['Impulse', 'The freed tooth slides across the ruby’s sloped end. That shoves the fork, and the fork shoves the balance.'],
  drop: ['Drop', 'The wheel jumps forward until the next tooth lands on the other ruby.'],
  // states with a part out, or with nothing happening
  free: ['No fork', 'Nothing holds the escape wheel, so it spins as fast as the train can drive it.'],
  spent: ['No fork', 'Nothing holds the escape wheel. It is coasting to a stop.'],
  idle: ['No fork', 'Nothing holds the escape wheel, and nothing is driving it either.'],
  adrift: ['No hairspring', 'Nothing pulls the balance back to centre, so it turns one way until something stops it.'],
  unpowered: ['No power', 'No push reaches the escape wheel. The balance swings on what it has left.'],
  starting: ['Starting', 'The mainspring’s push reaches the balance through the fork, and the swing builds.'],
  stopped: ['Stopped', 'The balance is still, so the fork does not move and no tooth gets past.'],
  changed: ['Paused', 'Press Play to see what that change does.'],
};

export const PULLS = {
  mainspring: { label: 'Mainspring' }, fourth: { label: 'Fourth wheel' }, fork: { label: 'Pallet fork' }, hairspring: { label: 'Hairspring' },
};

// What to say for any set of parts taken out: first what the train does, then what the balance does.
export function explain(out) {
  const has = (k) => (out.has ? out.has(k) : out.includes(k));
  const M = has('mainspring'), F4 = has('fourth'), FK = has('fork'), H = has('hairspring');
  if (!M && !F4 && !FK && !H) return 'Take one out and see what stops.';
  // Each sentence is worded to hold whether the spring is still wound or already empty, the balance moving or at rest.
  const say = [];
  if (M) say.push(F4 || FK ? 'No mainspring, no push: nothing drives the wheels, whatever else is out.' : 'No mainspring, no push.');
  else if (F4) say.push(FK
    ? 'The chain is broken at the fourth wheel. A wound spring spins the wheels above it and runs itself empty, and the escape wheel, with no fork to hold it, gets no push at all.'
    : 'The chain is broken one link before the escapement. The escape wheel gets no push, and a wound spring spins the wheels above it and runs itself empty.');
  else if (FK) say.push('Nothing holds the escape wheel back, so a wound spring spins the whole train and runs itself empty. That is why a watchmaker lets the spring down before lifting the fork out.');
  if (H) say.push(FK
    ? 'With no hairspring and no fork, the balance just turns the way it was going until friction stops it.'
    : 'Nothing brings the balance back. Whatever turn it has carries it round, as a rule until its pin meets the outside of the fork, and there it stays.');
  else say.push('The balance can only swing on what it has, a little less each time, until it stops.');
  return say.join(' ');
}

// A second line when the spring cannot run the watch. `out` as above; `stalled` means all parts in, power on, nothing moving.
export function springNote(out, { empty, stalled }) {
  const has = (k) => (out.has ? out.has(k) : out.includes(k)), n = out.size ?? out.length;
  if (has('mainspring')) return '';
  if (empty) return n ? 'The mainspring is empty. Put the parts back and wind it to start the watch again.' : 'The mainspring is empty. Wind it to start the watch again.';
  if (stalled) return 'The watch has stalled with a tooth held on a ruby. Take the hairspring out and put it back to set it going.';
  return '';
}

export const TICK = ['Tick', 'Five of these a second. Slow it down to watch one happen.', 'Slow it to 1/50 or 1/100 and each step is named as it happens.'];
export const STATUS = { paused: 'PAUSED', running: 'RUNNING', starting: 'STARTING', unwinding: 'UNWINDING', rundown: 'RUNNING DOWN', stopped: 'STOPPED' };
