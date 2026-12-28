// Synthesized sound only (WebAudio): granite clacks, ice hiss, brush swishes,
// a small pentatonic chime when an end is scored. No audio files, no network.
let ctx = null, master = null, muted = false, slideGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  // Looping filtered noise = a stone sliding; gain follows its speed.
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 900;
  slideGain = ctx.createGain(); slideGain.gain.value = 0;
  src.connect(filter).connect(slideGain).connect(master); src.start();
}
export function setSlideLevel(level) {
  if (slideGain) slideGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.22, level), ctx.currentTime, 0.08);
}
export function toggleMute() { muted = !muted; if (muted) setSlideLevel(0); return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type, vol, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master); osc.start(t); osc.stop(t + dur + 0.02);
}
export function clack(power) { // granite on granite: bright knock + body thump
  tone(1900 + Math.min(900, power * 2), 0.07, 'triangle', Math.min(0.5, 0.12 + power / 700));
  tone(240, 0.12, 'sine', Math.min(0.4, 0.08 + power / 900));
}
export function swish() { tone(520 + Math.random() * 160, 0.09, 'sawtooth', 0.015); }
export function release() { tone(330, 0.16, 'sine', 0.12); tone(495, 0.2, 'sine', 0.08, 0.05); }
export function scoreChime(points) {
  [523, 587, 659, 784, 880].slice(0, 2 + points).forEach((f, i) => tone(f, 0.5, 'sine', 0.16, i * 0.11));
}
export function horn() { tone(196, 0.7, 'triangle', 0.2); tone(294, 0.7, 'triangle', 0.14, 0.02); }
