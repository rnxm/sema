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

/** Glottal flow (Rosenberg pulse): rises over 45% of the period, falls over 25%, closed for the rest.
 *  A slower closing phase gives fewer high harmonics: a softer, less buzzy voice. */
function glottal(phase) {
  if (phase < 0.45) return 0.5 * (1 - Math.cos((Math.PI * phase) / 0.45));
  if (phase < 0.7) return 0.5 * (1 + Math.cos((Math.PI * (phase - 0.45)) / 0.25));
  return 0;
}

/** Even out loudness: follow the RMS envelope and pull every voiced stretch toward the same level, so
 *  unstressed syllables, nasals and closed vowels (i, u) are not lost next to stressed open ones. */
function levelLoudness(x, fs) {
  const win = Math.floor(fs * 0.02);
  const env = new Float32Array(x.length);
  let acc = 0;
  for (let n = 0; n < x.length; n++) {
    acc += x[n] * x[n] - (n >= win ? x[n - win] * x[n - win] : 0);
    env[n] = Math.sqrt(Math.max(acc, 0) / win);
  }
  let max = 0;
  for (const e of env) max = Math.max(max, e);
  const target = max * 0.7;
  let g = 1;
  for (let n = 0; n < x.length; n++) {
    // Boost quiet speech, but never lift near-silence (closures, pauses) or noise floors.
    const want = env[n] > max * 0.04 ? Math.min(3, Math.max(0.6, (target / env[n]) ** 0.7)) : 1;
    g += (want - g) * 0.002; // ~20 ms smoothing at 22 kHz: no pumping clicks
    x[n] *= g;
  }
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
  const out = new Float32Array(total); // voiced path (vocal tract)
  const hissBuf = new Float32Array(total); // frication noise, kept apart so the leveler never boosts it
  const r = [new Resonator(), new Resonator(), new Resonator()];
  const fric = new Resonator();
  const noise = noiseSource();
  let phase = 0;
  let prevFlow = 0;
  let tilt = 0; // one-pole low-pass for a softer, less buzzy source
  let lp1 = 0;
  let afSmooth = 0;
  let lp2 = 0;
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
    tilt = tilt * 0.72 + src * 0.28;
    src = tilt;
    const nz = noise();
    // Aspiration is noise shaped by the vocal tract; voicing gets a little breath too.
    const excitation = src * p.av + nz * (p.asp * 0.1 + p.av * 0.01);
    const voiced = r[2].run(r[1].run(r[0].run(excitation)));
    // Frication fades in and out over ~10 ms: an instant onset sounds like a spit.
    afSmooth += (p.af - afSmooth) * 0.005;
    hissBuf[n] = fric.run(nz) * afSmooth;
    out[n] = voiced;
  }
  levelLoudness(out, fs);
  // Mix in the hiss at a fixed level after leveling, then two one-pole low-passes (~4.5 kHz) take the sharp
  // edge off voice and hiss alike.
  let vmax = 0;
  for (const v of out) vmax = Math.max(vmax, Math.abs(v));
  let hmax = 0;
  for (const v of hissBuf) hmax = Math.max(hmax, Math.abs(v));
  const hissGain = hmax > 0 ? (vmax * 0.1) / hmax : 0; // loudest hiss peaks ~20 dB under the loudest vowel
  for (let n = 0; n < total; n++) {
    lp1 += (out[n] + hissBuf[n] * hissGain - lp1) * 0.72;
    lp2 += (lp1 - lp2) * 0.72;
    out[n] = lp2;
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
