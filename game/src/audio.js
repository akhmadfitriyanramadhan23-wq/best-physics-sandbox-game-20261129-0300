// Tumbleworks sound: tiny WebAudio synth bleeps, no audio files needed.
// Everything is generated at run time, so the game loads nothing over the network.
let audioCtx = null;
let muted = false;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol ?? 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass ?? 900;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol ?? 0.25, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function playPlaceSound() { tone(220, 0.08, 'triangle', 0.14, 160); }
export function playSnapSound() { noiseBurst(0.12, 0.2, 500); tone(90, 0.15, 'sawtooth', 0.1, 50); }
export function playClickSound() { tone(660, 0.05, 'square', 0.06); }
export function playBoomSound() { noiseBurst(0.5, 0.4, 700); tone(60, 0.5, 'sine', 0.3, 30); }
export function playBellSound() { tone(880, 0.7, 'sine', 0.14); tone(1320, 0.5, 'sine', 0.07); }
export function playCreakSound() { tone(140, 0.25, 'sawtooth', 0.05, 90); }
export function playWinSound() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.14), i * 120));
}
export function playLoseSound() { tone(330, 0.4, 'sawtooth', 0.1, 110); tone(220, 0.5, 'sawtooth', 0.08, 90); }
export function playCoinSound() { tone(990, 0.12, 'sine', 0.1, 1320); }
