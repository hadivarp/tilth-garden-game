// Sound, synthesized on the spot with an oscillator and a gain envelope. There is no audio file
// in this game. Nothing is created until the first key or click, so the page never makes a sound
// before it is touched, and [M] mutes it for good.

let context = null;
let muted = false;

/** The audio context, made on the first sound and not before. */
function ensureContext() {
  if (muted) return null;
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (Ctor === undefined) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

/** One shaped tone: a frequency slide under an attack-decay envelope. */
function tone(from, to, seconds, type = 'sine', level = 0.18) {
  const ctx = ensureContext();
  if (ctx === null) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + seconds);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** A short burst of filtered noise, for water and for the turn of a night. */
function hiss(seconds, level = 0.1, cutoff = 1400) {
  const ctx = ensureContext();
  if (ctx === null) return;
  const frames = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

/** A seed going in: a soft low knock. */
export function playPlant() {
  tone(300, 150, 0.14, 'triangle', 0.16);
}

/** The can pouring: water, not a beep. */
export function playWater() {
  hiss(0.34, 0.12, 1100);
  tone(680, 420, 0.2, 'sine', 0.07);
}

/** A lift: a bright two-note rise. */
export function playHarvest() {
  tone(520, 780, 0.12, 'triangle', 0.15);
  window.setTimeout(() => tone(780, 1040, 0.16, 'triangle', 0.12), 90);
}

/** The day ending: a low fall and a long settle. */
export function playNight() {
  tone(260, 110, 0.5, 'sine', 0.15);
  hiss(0.6, 0.05, 700);
}

/** Something that could not be done. */
export function playRefuse() {
  tone(190, 150, 0.12, 'square', 0.09);
}

/** Turn every sound off, or back on. Returns the new state for the board to show. */
export function toggleMute() {
  muted = !muted;
  if (muted && context !== null) context.suspend();
  else if (!muted && context !== null) context.resume();
  return muted;
}

/** Whether sound is off. */
export function isMuted() {
  return muted;
}
