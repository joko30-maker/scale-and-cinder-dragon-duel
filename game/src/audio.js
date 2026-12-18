// audio.js — tiny WebAudio synth: no audio files, every sound is generated.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  draw()    { tone(520, 0.09, 'triangle', 0.06, 760); },
  play()    { tone(340, 0.12, 'triangle', 0.10, 540); tone(680, 0.10, 'sine', 0.06, null, 0.05); },
  strike()  { tone(180, 0.18, 'sawtooth', 0.10, 70); tone(90, 0.22, 'square', 0.05, 45, 0.02); },
  guard()   { tone(240, 0.16, 'sine', 0.10, 320); tone(480, 0.14, 'triangle', 0.05, null, 0.04); },
  mend()    { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'sine', 0.07, null, i * 0.07)); },
  hurt()    { tone(140, 0.22, 'sawtooth', 0.11, 60); },
  resonance() { [440, 660, 880, 1100].forEach((f, i) => tone(f, 0.14, 'triangle', 0.07, null, i * 0.05)); },
  turn()    { tone(392, 0.10, 'triangle', 0.06); tone(587, 0.12, 'triangle', 0.06, null, 0.08); },
  win()     { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, null, i * 0.11)); },
  lose()    { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'sine', 0.09, null, i * 0.16)); },
  denied()  { tone(160, 0.12, 'square', 0.05, 120); },
};
