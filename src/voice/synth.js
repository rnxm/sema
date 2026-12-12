// SEMA's own voice, part 2: segments -> audio samples. A small cascade formant synthesizer in the
// Klatt tradition: a glottal pulse train and noise go through three formant resonators (vowels and
// voiced consonants) and one noise resonator (s, c, f, bursts). Pure: returns a Float32Array, no Web Audio.
import { plan } from './phonemes.js';

export const SAMPLE_RATE = 22050;
const STEP = 32; // recompute filter coefficients every STEP samples

/** Two-pole resonator (Klatt 1980). */
class Resonator {
  constructor() { this.y1 = 0; this.y2 = 0; this.a = 0; this.b = 0; this.c = 0; }
  set(freq, bw, fs) {
    const t = 1 / fs;
    this.c = -Math.exp(-2 * Math.PI * bw * t);
    this.b = 2 * Math.exp(-Math.PI * bw * t) * Math.cos(2 * Math.PI * freq * t);
    this.a = 1 - this.b - this.c;
  }
  run(x) {
    const y = this.a * x + this.b * this.y1 + this.c * this.y2;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Deterministic noise, so the same text always gives the same samples (testable). */
function noiseSource(seed = 12345) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1; };
}

/** Glottal flow (Rosenberg pulse): rises over 40% of the period, falls over 16%, closed for the rest. */
function glottal(phase) {
  if (phase < 0.4) return 0.5 * (1 - Math.cos((Math.PI * phase) / 0.4));
  if (phase < 0.56) return Math.cos((Math.PI * (phase - 0.4)) / 0.32);
  return 0;
}

const lerp = (a, b, k) => a + (b - a) * k;

/** Parameters at time t inside segment i: hold, then glide toward segment i+1 over the last 30 ms. */
function paramsAt(segs, i, tIn) {
  const s = segs[i];
  const n = segs[i + 1];
  if (!n) return s;
  const glide = Math.min(0.03, s.dur * 0.45);
  const k = Math.max(0, (tIn - (s.dur - glide)) / glide);
  if (k <= 0) return s;
  const ampK = n.sharp ? 0 : k;
  return {
    f: [lerp(s.f[0], n.f[0], k), lerp(s.f[1], n.f[1], k), lerp(s.f[2], n.f[2], k)],
    bw: [lerp(s.bw[0], n.bw[0], k), lerp(s.bw[1], n.bw[1], k), lerp(s.bw[2], n.bw[2], k)],
    av: lerp(s.av, n.av, ampK), af: lerp(s.af, n.af, ampK), asp: lerp(s.asp, n.asp, ampK),
    fn: s.af ? s.fn : n.fn, fb: s.af ? s.fb : n.fb, f0: lerp(s.f0, n.f0, k),
  };
}

/**
 * Render planned segments to mono samples in [-1, 1].
 * @param {object[]} segments from plan()
 * @param {number} [fs]
 */
export function render(segments, fs = SAMPLE_RATE) {
  const total = Math.ceil(segments.reduce((s, x) => s + x.dur, 0) * fs);
  const out = new Float32Array(total);
  const r = [new Resonator(), new Resonator(), new Resonator()];
  const fric = new Resonator();
  const noise = noiseSource();
  let phase = 0;
  let prevFlow = 0;
  let tilt = 0; // one-pole low-pass for a softer, less buzzy source
  let i = 0;
  let segStart = 0;
  let p = segments[0];
  for (let n = 0; n < total; n++) {
    const t = n / fs;
    while (i < segments.length - 1 && t >= segStart + segments[i].dur) { segStart += segments[i].dur; i++; }
    if (n % STEP === 0) {
      p = paramsAt(segments, i, t - segStart);
      for (let k = 0; k < 3; k++) r[k].set(Math.min(p.f[k], fs / 2 - 200), p.bw[k], fs);
      fric.set(Math.min(p.fn, fs / 2 - 500), p.fb, fs);
    }
    // Voicing: differentiated glottal flow approximates the radiated source.
    phase += p.f0 / fs;
    if (phase >= 1) phase -= 1;
    const flow = glottal(phase);
    let src = (flow - prevFlow) * 6;
    prevFlow = flow;
    tilt = tilt * 0.6 + src * 0.4;
    src = tilt;
    const nz = noise();
    // Aspiration is noise shaped by the vocal tract; voicing gets a little breath too.
    const excitation = src * p.av + nz * (p.asp * 0.25 + p.av * 0.015);
    const voiced = r[2].run(r[1].run(r[0].run(excitation)));
    const hiss = fric.run(nz) * p.af;
    out[n] = voiced + hiss * 0.22;
  }
  // Normalize, then fade the edges so playback never clicks.
  let peak = 0;
  for (let n = 0; n < total; n++) peak = Math.max(peak, Math.abs(out[n]));
  const gain = peak > 0 ? 0.85 / peak : 0;
  const fade = Math.floor(fs * 0.01);
  for (let n = 0; n < total; n++) {
    const edge = Math.min(1, n / fade, (total - 1 - n) / fade);
    out[n] *= gain * edge;
  }
  return out;
}

/** SEMA text -> { samples, sampleRate, duration }. */
export function synthesize(text, fs = SAMPLE_RATE) {
  const { segments, duration } = plan(text);
  return { samples: render(segments, fs), sampleRate: fs, duration };
}
