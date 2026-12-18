// Tiny WebAudio synth: every sound is generated, nothing is loaded.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
export function unlockAudio() { if (!muted) ensure(); }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0, lowpass = 1200) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.06); },
  draw() { noise(0.08, 0.05, 0, 3000); },
  playCard() { noise(0.12, 0.09, 0, 2400); tone(440, 0.09, 'triangle', 0.05, 620); },
  slash() { noise(0.16, 0.14, 0, 4200); tone(900, 0.14, 'sawtooth', 0.04, 180); },
  block() { tone(220, 0.12, 'square', 0.05, 160); noise(0.06, 0.05, 0, 900); },
  hurt() { tone(160, 0.2, 'sawtooth', 0.09, 70); noise(0.14, 0.1, 0, 700); },
  poison() { tone(520, 0.22, 'sine', 0.07, 240); tone(390, 0.22, 'sine', 0.05, 180, 0.07); },
  buff() { tone(392, 0.12, 'triangle', 0.07); tone(523, 0.12, 'triangle', 0.07, null, 0.09); tone(659, 0.18, 'triangle', 0.07, null, 0.18); },
  heal() { tone(523, 0.16, 'sine', 0.07); tone(784, 0.22, 'sine', 0.07, null, 0.1); },
  endTurn() { tone(330, 0.1, 'triangle', 0.06, 262); },
  enemyMove() { tone(196, 0.16, 'sawtooth', 0.05, 147); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, 'triangle', 0.09, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.16)); },
  reward() { tone(784, 0.14, 'triangle', 0.08); tone(988, 0.2, 'triangle', 0.08, null, 0.1); },
};
