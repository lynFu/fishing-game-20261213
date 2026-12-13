// Synthesized WebAudio effects — no audio assets. Everything is oscillators
// and filtered noise, created lazily on the first user gesture.
let ctx = null;
let master = null;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, freq = 900, q = 0.8, slideTo = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  unlock() { ensure(); },
  cast() { noise(0.45, { gain: 0.16, freq: 500, slideTo: 2400, q: 1.6 }); },
  splash(big = false) {
    noise(big ? 0.55 : 0.3, { gain: big ? 0.3 : 0.18, freq: 1400, slideTo: 400, q: 0.7 });
    tone(320, 0.18, { type: 'sine', gain: 0.06, slideTo: 140 });
  },
  bite() { tone(1180, 0.14, { type: 'triangle', gain: 0.22 }); tone(1560, 0.2, { type: 'triangle', gain: 0.18, delay: 0.09 }); },
  hook() { tone(520, 0.12, { type: 'square', gain: 0.08, slideTo: 880 }); noise(0.25, { gain: 0.2, freq: 1600, slideTo: 500 }); },
  reel() { noise(0.05, { gain: 0.05, freq: 2600, q: 3 }); },
  thrash() { noise(0.3, { gain: 0.22, freq: 900, slideTo: 350, q: 0.6 }); },
  snap() { tone(900, 0.25, { type: 'sawtooth', gain: 0.14, slideTo: 120 }); noise(0.15, { gain: 0.2, freq: 3000, q: 2 }); },
  escape() { tone(660, 0.35, { type: 'triangle', gain: 0.14, slideTo: 330 }); },
  catchJingle(rarity = 1) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.18, delay: i * 0.1 }));
    if (rarity >= 4) [1319, 1568].forEach((f, i) => tone(f, 0.5, { type: 'sine', gain: 0.16, delay: 0.42 + i * 0.12 }));
  },
  coin() { tone(1568, 0.1, { type: 'square', gain: 0.07 }); tone(2093, 0.22, { type: 'square', gain: 0.07, delay: 0.07 }); },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.12, delay: 0.05 }); },
  deny() { tone(220, 0.18, { type: 'square', gain: 0.08, slideTo: 180 }); },
  ui() { tone(880, 0.07, { type: 'triangle', gain: 0.08 }); },
};
