// audio.js — all sound is synthesised with WebAudio; no audio files.
// The context is created lazily on the first user gesture so headless
// browsers and autoplay policies never throw.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur + 0.02);
  } catch { /* audio is decoration; never break the game */ }
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 1200;
    const g = ac.createGain();
    g.gain.value = vol || 0.12;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  } catch { /* ignore */ }
}

export const sfx = {
  chop() { noise(0.08, 0.16, 900); tone(140, 0.08, 'square', 0.05); },
  pickup() { tone(660, 0.09, 'sine', 0.07, 990); },
  craft() { tone(440, 0.12, 'triangle', 0.08, 660); tone(660, 0.14, 'triangle', 0.06, 880); },
  hurt() { tone(180, 0.25, 'sawtooth', 0.09, 70); },
  eat() { tone(520, 0.08, 'sine', 0.06, 700); },
  drink() { tone(500, 0.1, 'sine', 0.05, 300); },
  fire() { noise(0.3, 0.05, 500); },
  boar() { tone(120, 0.3, 'sawtooth', 0.08, 80); },
  thunder() { noise(0.7, 0.2, 300); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.08), i * 140)); },
  dawn() { tone(392, 0.3, 'sine', 0.06, 523); },
};
