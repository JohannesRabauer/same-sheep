// All sound is made here, from oscillators and noise.
let ctx = null, out = null, noise = null, muted = false, cricket = 0, duck = null;

export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02); }
export function wake() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; duck = ctx.createGain(); duck.gain.value = 1;
      duck.connect(out); out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
const on = () => ctx && ctx.state === 'running' && !muted;

function tone(f, d, { type = 'sine', v = 0.2, to, at = 0, attack = 0.006, vib = 0, vibF = 7, lp } = {}) {
  if (!on()) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); }
  let n = o; if (lp) { const q = ctx.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = lp; q.Q.value = 1.4; o.connect(q); n = q; }
  n.connect(g); g.connect(duck); o.start(t); o.stop(t + d + 0.02);
}
function hiss(d, { v = 0.2, f = 1000, to, q = 1, at = 0, type = 'bandpass' } = {}) {
  if (!on()) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(duck); s.start(t); s.stop(t + d);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const note = (i, base = 392) => base * 2 ** (SCALE[Math.min(i, SCALE.length - 1)] / 12);

export const sfx = {
  bleat(high = 1, v = 0.12) { tone(330 * high * (0.9 + Math.random() * 0.25), 0.42, { type: 'sawtooth', v, vib: 26, vibF: 11, lp: 1150, attack: 0.04 }); },
  bark() { for (const at of [0, 0.13]) { tone(430, 0.1, { type: 'square', to: 150, v: 0.16, at, lp: 800 }); hiss(0.08, { v: 0.18, f: 900, at }); } },
  lamp() { tone(620, 0.5, { v: 0.12 }); tone(930, 0.6, { v: 0.08, at: 0.05 }); },
  bell() { tone(1180, 0.9, { v: 0.12 }); tone(2790, 0.5, { v: 0.05 }); },
  tinkle() { tone(1180, 0.2, { v: 0.025 }); },
  whistle() { tone(1500, 0.16, { to: 2100, v: 0.12 }); tone(2100, 0.34, { to: 1500, v: 0.12, at: 0.18 }); },
  no() { tone(190, 0.08, { type: 'triangle', v: 0.1 }); },
  fold(streak) { tone(note(streak % 11), 0.3, { type: 'triangle', v: 0.2 }); hiss(0.09, { v: 0.09, f: 480 }); if (Math.random() < 0.5) sfx.bleat(1.1, 0.06); },
  pit(streak) { hiss(0.32, { v: 0.35, f: 260, to: 70, type: 'lowpass' }); tone(170, 0.35, { type: 'triangle', to: 48, v: 0.4 }); tone(880, 0.28, { type: 'sawtooth', to: 320, v: 0.09, lp: 1000, at: 0.04 }); [0, 2, 4].forEach((k, i) => tone(note(k + streak % 5, 523), 0.4, { type: 'triangle', v: 0.13, at: 0.13 + i * 0.07 })); },
  wrong() { tone(220, 0.55, { type: 'sawtooth', to: 92, v: 0.16, lp: 500 }); tone(233, 0.55, { type: 'sawtooth', to: 97, v: 0.12, lp: 500 }); },
  howl(v = 0.13) { tone(290, 1.5, { to: 520, v, attack: 0.3, vib: 5, vibF: 5 }); tone(292, 1.5, { type: 'triangle', to: 515, v: v * 0.5, attack: 0.3 }); },
  alarm() { sfx.bleat(1.5, 0.16); tone(740, 0.12, { type: 'square', v: 0.05, at: 0.1 }); tone(740, 0.12, { type: 'square', v: 0.05, at: 0.3 }); },
  saved() { [3, 5, 6].forEach((k, i) => tone(note(k), 0.22, { type: 'triangle', v: 0.13, at: i * 0.06 })); },
  honk() { for (const at of [0, 0.17, 0.32]) tone(360, 0.15, { type: 'sawtooth', to: 290, v: 0.2, at, lp: 900 }); },
  gust() { hiss(2.1, { v: 0.16, f: 320, to: 900, q: 0.8 }); },
  star() { for (let i = 0; i < 9; i++) tone(note(i, 784), 0.4, { v: 0.055, at: i * 0.075 }); },
  thunder() { hiss(1.7, { v: 0.3, f: 170, to: 50, type: 'lowpass', at: 0.55 }); hiss(0.5, { v: 0.06, f: 2600, to: 900 }); },
  lantern() { hiss(0.2, { v: 0.12, f: 2400 }); tone(523, 0.6, { v: 0.12, at: 0.04 }); tone(784, 0.7, { v: 0.09, at: 0.12 }); },
  clear() { [0, 2, 3, 5, 6].forEach((k, i) => tone(note(k, 392), 0.55, { type: 'triangle', v: 0.16, at: i * 0.09 })); },
  dawn() { tone(196, 1.4, { type: 'triangle', v: 0.14, attack: 0.3 }); tone(294, 1.4, { type: 'triangle', v: 0.1, attack: 0.4 }); },
  over() { [4, 3, 1, 0].forEach((k, i) => tone(note(k, 262), 0.6, { type: 'triangle', v: 0.17, at: i * 0.19 })); },
  won() { [0, 2, 3, 5, 3, 5, 7, 8].forEach((k, i) => tone(note(k, 392), 0.6, { type: 'triangle', v: 0.17, at: i * 0.13 })); },
  tap() { tone(520, 0.05, { type: 'triangle', v: 0.1 }); },
  moon() { tone(659, 1.6, { v: 0.05, attack: 0.3 }); tone(988, 1.8, { v: 0.035, attack: 0.5 }); },
};
export function ambience(dt) { // crickets
  if (!on()) return;
  cricket -= dt;
  if (cricket <= 0) { cricket = 0.9 + Math.random() * 2.2; const f = 3900 + Math.random() * 500; for (let i = 0; i < 4; i++) tone(f, 0.045, { v: 0.007, at: i * 0.065 }); }
}
