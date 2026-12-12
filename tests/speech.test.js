import { test } from 'node:test';
import assert from 'node:assert/strict';
import { words, plan, isQuestion, normalizeLiteral, VOWELS, CONSONANTS } from '../src/voice/phonemes.js';
import { synthesize, render } from '../src/voice/synth.js';

test('every SEMA letter has exactly one sound (spec §2: 23 letters, no q x y)', () => {
  const letters = [...Object.keys(VOWELS), ...Object.keys(CONSONANTS)].sort().join('');
  assert.equal(letters, 'abcdefghijklmnoprstuvwz');
});

test('numbers are read as digit roots and literals as written', () => {
  assert.deepEqual(words('deva fiks tesa varm gasa 21.5 .').map((w) => w.word), ['deva', 'fiks', 'tesa', 'varm', 'gasa', 'dus', 'prim', 'dec', 'pent', '.']);
  assert.equal(normalizeLiteral('Zoë X'), 'zoe ks');
});

test('stress falls on the first syllable of roots only (spec §2)', () => {
  const { segments } = plan('deva start tedaka makin .');
  assert.equal(segments.filter((s) => s.stress).length, 2); // stArt, mAkin
  const stressed = segments.find((s) => s.stress);
  const unstressed = segments.find((s) => s.vowel && !s.stress);
  assert.ok(stressed.dur > unstressed.dur && stressed.f0 > unstressed.f0);
});

test('questions rise at the end', () => {
  assert.ok(isQuestion('ku supe tun liva help tepe min .'));
  assert.ok(!isQuestion('deva start tedaka makin .'));
  const q = plan('ku supe tun liva help tepe min .').segments.filter((s) => s.vowel);
  const s = plan('supe tun liva help tepe min .').segments.filter((x) => x.vowel);
  assert.ok(q[q.length - 1].f0 > s[s.length - 1].f0 + 20);
});

test('the same text always gives the same audio, without NaN or clipping', () => {
  const a = synthesize('deva start tedaka makin vidape mater .');
  const b = synthesize('deva start tedaka makin vidape mater .');
  assert.equal(a.samples.length, b.samples.length);
  assert.deepEqual(a.samples.slice(5000, 5100), b.samples.slice(5000, 5100));
  let peak = 0;
  for (const v of a.samples) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); }
  assert.ok(peak > 0.5 && peak <= 0.86);
  assert.ok(Math.abs(a.samples.length / a.sampleRate - a.duration) < 0.01);
});

test('vowel formants come out where the table puts them', () => {
  // [i] has F2 near 2250 Hz, [u] near 760 Hz: the high band is relatively much stronger in [i] than in [u].
  const fs = 22050;
  const band = (x, lo, hi) => {
    let e = 0;
    for (let f = lo; f <= hi; f += 10) {
      let re = 0, im = 0;
      for (let n = 0; n < x.length; n++) { re += x[n] * Math.cos(2 * Math.PI * f * n / fs); im += x[n] * Math.sin(2 * Math.PI * f * n / fs); }
      e += re * re + im * im;
    }
    return e;
  };
  const mid = (v) => {
    const { segments } = plan(`va m${v}m .`);
    let t = 0; for (const s of segments) { if (s.stress) { t += s.dur / 2; break; } t += s.dur; }
    const x = render(segments);
    const n0 = Math.floor(t * fs) - 512;
    return x.slice(n0, n0 + 1024);
  };
  const ratio = (x) => band(x, 2050, 2450) / band(x, 600, 900);
  assert.ok(ratio(mid('i')) > 1.5 * ratio(mid('u')));
  assert.ok(ratio(mid('e')) > 10 * ratio(mid('a')));
});
