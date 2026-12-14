import { thrustAt } from './model.mjs';

// Render short original effects at a fixed rate so the filters sound alike on
// different devices. The browser resamples the buffers at playback.
const rate = 44100;
const quiet = { stop() {}, recover() {}, land() {} };
const Audio = window.AudioContext || window.webkitAudioContext;
const controls = document.querySelectorAll('.sound input');
const key = 'how-high:sound';
let context, active = quiet, enabled = true;
try { enabled = localStorage.getItem(key) !== 'off'; } catch { /* private browsing */ }

for (const input of controls) {
  input.parentElement.hidden = !Audio;
  input.checked = enabled;
  input.addEventListener('change', () => {
    enabled = input.checked;
    for (const other of controls) other.checked = enabled;
    if (!enabled) active.stop();
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* session only */ }
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) active.stop(); });

function effect(seconds, sample) {
  const buffer = context.createBuffer(2, Math.ceil(rate * (seconds + .32)), rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  let rumble = 0, body = 0, air = 0, drift = 0;
  for (let i = 0; i < seconds * rate; i++) {
    const noise = Math.random() * 2 - 1;
    drift += .003 * (noise - drift);
    rumble += .029 * (noise - rumble);
    body += .13 * (noise - body);
    air += .5 * (noise - air);
    const t = i / rate;
    const value = sample(t, (rumble-drift)*10, (body-rumble)*5, (air-body)*2.5);
    left[i] = right[i] = Math.tanh(value) * Math.min(1,t*700,(seconds-t)*90);
  }
  // Staggered, muffled reflections from the two sides of the clearing.
  for (const [channel, delay] of [[left, .081], [right, .106]]) {
    let echo = 0;
    for (let i = Math.round(rate*delay); i < channel.length; i++) {
      echo += .19 * (channel[i-Math.round(rate*delay)] - echo);
      channel[i] += .24 * echo;
    }
  }
  return buffer;
}

function ignition(motor, speed) {
  const duration = motor.samples.at(-1).time / speed;
  const peak = Math.max(...motor.samples.map(p => p.thrust));
  let pressure = 0;
  return effect(duration + .2, (t, low, mid, high) => {
    const time = t * speed;
    const power = Math.sqrt(Math.max(0, thrustAt(motor.samples, time) / peak));
    pressure += .002 * (power - pressure);
    const distance = 1 / (1 + time * 1.6);
    const snap = Math.exp(-t * 44) * (.45*high + .3*mid);
    const roar = .39*low + .36*mid + (.13 + .34*distance)*high;
    return snap + pressure * Math.sqrt(distance) * roar;
  });
}

function recovery(kind) {
  const streamer = kind === 'streamer';
  return effect(.72, (t, low, mid, high) => {
    const pop = (.31*mid + .2*low + .13*high) * Math.exp(-t*42);
    const u = Math.max(0, t-.08);
    const flutter = streamer ? .6+.4*Math.sin(110*u) : 1;
    const fabric = streamer ? high : .8*mid + .5*low;
    return pop + .105 * fabric * flutter * Math.min(1, u*30) * Math.exp(-u*6);
  });
}

function touchdown(crashed) {
  return effect(.38, (t, low, mid, high) => {
    const bounce = t < .085 ? 0 : .35*Math.exp(-45*(t-.085));
    return (crashed ? .46 : .23) * (low + .54*mid) * (Math.exp(-t*29) + bounce)
      + .06*high*Math.exp(-t*12);
  });
}

// Only the newest flight owns the speakers, even when both views animate.
export function launchAudio(motor, speed, instant) {
  active.stop();
  if (!Audio || instant || !enabled) return quiet;
  try {
    context ??= new Audio();
    if (context.state !== 'running') context.resume().catch(() => {});
    const bus = context.createGain();
    bus.gain.value = .55;
    bus.connect(context.destination);
    let stopped = false;
    function stop() {
      if (stopped) return;
      stopped = true;
      bus.gain.setTargetAtTime(0, context.currentTime, .005);
      setTimeout(() => bus.disconnect(), 50);
    }
    function play(makeBuffer) {
      if (stopped) return;
      const source = context.createBufferSource();
      source.buffer = makeBuffer();
      source.connect(bus);
      source.start();
    }
    play(() => ignition(motor, speed));
    active = {
      stop,
      recover(kind) { play(() => recovery(kind)); },
      land(crashed) { play(() => touchdown(crashed)); setTimeout(stop, 750); },
    };
    return active;
  } catch {
    // Audio can be unavailable even when the constructor exists.
    for (const input of controls) input.parentElement.hidden = true;
    return quiet;
  }
}
