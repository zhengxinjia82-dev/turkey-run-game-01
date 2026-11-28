// Synthesised sound only: no audio files, no network. A small WebAudio helper that
// builds a gobble, an alarm sting, a thud and a jingle out of oscillators.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const audio = {
  /** Unlock on the first user gesture; browsers block sound before one. */
  unlock() {
    ac();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  get muted() {
    return muted;
  },
  /** Tom gobbles a corn: two quick descending clucks. */
  gobble() {
    tone(520, 0.07, 'square', 0.08, 0, 380);
    tone(480, 0.08, 'square', 0.08, 0.08, 330);
  },
  /** Spotted: a rising two-note alarm. */
  alarm() {
    tone(220, 0.16, 'sawtooth', 0.09, 0, 440);
    tone(440, 0.2, 'sawtooth', 0.09, 0.16, 660);
  },
  /** Caught or burned: a low thud. */
  thud() {
    tone(140, 0.25, 'sine', 0.16, 0, 55);
    tone(90, 0.3, 'triangle', 0.12, 0.02, 45);
  },
  /** Dash whoosh: filtered noise is overkill; a fast slide does it. */
  dash() {
    tone(900, 0.12, 'sine', 0.05, 0, 300);
  },
  /** Hide rustle: a soft short blip. */
  hide() {
    tone(300, 0.09, 'triangle', 0.06, 0, 200);
  },
  /** Stage clear: a four-note rise. */
  jingle() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, i * 0.09));
  },
  /** Pardon fanfare: the jingle twice, higher. */
  fanfare() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, i * 0.1));
  },
};
