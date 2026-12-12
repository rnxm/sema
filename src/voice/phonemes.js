// SEMA's own voice, part 1: text -> timed acoustic segments. Pure data and functions; no DOM, no audio.
//
// SEMA is fully phonetic (spec §2: 23 letters, one sound each), so speech needs no dictionary: every letter
// maps to one entry below. Stress is morphological (spec §2): the first syllable of every concept root and
// digit root is stressed; blocks and structural words never are.
//
// A segment is { dur, f:[F1,F2,F3], bw:[B1,B2,B3], av, af, fn, fb, asp, f0, sharp }:
//   dur seconds; f/bw formant targets in Hz; av voicing amplitude; af frication amplitude with noise centre fn
//   and bandwidth fb; asp aspiration (noise through the formants); f0 pitch in Hz; sharp = no amplitude glide
//   into this segment (stop closures and bursts).
import { lex } from '../core/index.js';
import { digitsToSpoken } from '../data/digits.js';

// Formants for the five vowels (spec IPA /a e i o u/), typical adult values.
export const VOWELS = {
  a: [760, 1300, 2500],
  e: [450, 1950, 2600],
  i: [290, 2250, 2950],
  o: [470, 850, 2450],
  u: [320, 760, 2250],
};

// Consonants by spec IPA. type decides how the segment is built.
export const CONSONANTS = {
  m: { type: 'nasal', f: [270, 1000, 2250], dur: 0.07 },
  n: { type: 'nasal', f: [270, 1500, 2500], dur: 0.065 },
  l: { type: 'liquid', f: [360, 1150, 2700], dur: 0.06 },
  r: { type: 'tap', f: [420, 1350, 1750], dur: 0.05 },
  j: { type: 'glide', f: [280, 2200, 3000], dur: 0.055 },
  w: { type: 'glide', f: [300, 650, 2200], dur: 0.055 },
  f: { type: 'fric', fn: 3800, fb: 4000, amp: 0.25, dur: 0.095 },
  v: { type: 'fric', voiced: true, fn: 3800, fb: 4000, amp: 0.12, dur: 0.075 },
  s: { type: 'fric', fn: 6200, fb: 2400, amp: 0.35, dur: 0.1 },
  z: { type: 'fric', voiced: true, fn: 6200, fb: 2400, amp: 0.3, dur: 0.08 },
  c: { type: 'fric', fn: 3000, fb: 1600, amp: 0.4, dur: 0.105 }, // /ʃ/
  h: { type: 'asp', dur: 0.07 },
  p: { type: 'stop', fn: 900, fb: 1500 },
  b: { type: 'stop', voiced: true, fn: 900, fb: 1500 },
  t: { type: 'stop', fn: 4300, fb: 2500 },
  d: { type: 'stop', voiced: true, fn: 4000, fb: 2500 },
  k: { type: 'stop', fn: 2100, fb: 1200 },
  g: { type: 'stop', voiced: true, fn: 2000, fb: 1200 },
};

const VOWEL_SET = new Set(Object.keys(VOWELS));
const BW = [80, 110, 160];
const NASAL_BW = [150, 250, 300];

// Prosody (seconds, Hz).
const P = {
  vowel: 0.08, stressedVowel: 0.14, finalStretch: 1.3,
  f0Start: 128, f0End: 98, stressBoost: 24, questionTop: 175,
  wordGap: 0.012, sentencePause: 0.3, lead: 0.06, tail: 0.14,
};

/** Literal strings may hold any text: bring them into SEMA's letters (closest sound). */
export function normalizeLiteral(s) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/y/g, 'i').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/[^a-z\s]/g, ' ');
}

/** SEMA text -> [{ word, stressed, kind }] with numbers spelled as digit roots and '.' as pauses. */
export function words(text) {
  const out = [];
  for (const t of lex(text)) {
    const raw = text.slice(t.start, t.end);
    if (t.type === 'DOT') out.push({ word: '.', kind: 'pause' });
    else if (t.type === 'NUM') {
      const spoken = t.spoken ? raw : digitsToSpoken(t.value);
      for (const w of spoken.split(' ')) out.push({ word: w, stressed: true, kind: 'root' });
    } else if (t.type === 'LIT') {
      for (const w of normalizeLiteral(t.value).split(/\s+/).filter(Boolean)) out.push({ word: w, stressed: true, kind: 'lit' });
    } else out.push({ word: raw, stressed: t.type === 'ROOT', kind: t.type === 'ROOT' ? 'root' : 'block' });
  }
  return out;
}

/** True for a yes/no or wh question: `ku` as opener or as determiner inside a block (spec §4). */
export function isQuestion(text) {
  return lex(text).some((t) => (t.type === 'STRUCT' || t.type === 'BLK') && (t.value.match(/../g) ?? []).includes('ku'));
}

const seg = (o) => ({ f: [500, 1500, 2500], bw: BW, av: 0, af: 0, fn: 3000, fb: 2000, asp: 0, sharp: false, ...o });

/** Formants a consonant borrows for its transitions: the nearest following vowel, else the previous one. */
function context(letters, i) {
  for (let k = i + 1; k < letters.length; k++) if (VOWEL_SET.has(letters[k])) return VOWELS[letters[k]];
  for (let k = i - 1; k >= 0; k--) if (VOWEL_SET.has(letters[k])) return VOWELS[letters[k]];
  return VOWELS.e;
}

function consonantSegments(ch, ctx) {
  const c = CONSONANTS[ch];
  switch (c.type) {
    case 'nasal': return [seg({ dur: c.dur, f: c.f, bw: NASAL_BW, av: 0.45 })];
    case 'liquid':
    case 'glide': return [seg({ dur: c.dur, f: c.f, av: 0.75 })];
    case 'tap': return [
      seg({ dur: 0.015, f: c.f, av: 0.7 }), seg({ dur: 0.018, f: c.f, av: 0.15, sharp: true }), seg({ dur: 0.017, f: c.f, av: 0.7, sharp: true }),
    ];
    case 'fric': return [seg({ dur: c.dur, f: ctx, av: c.voiced ? 0.3 : 0, af: c.amp, fn: c.fn, fb: c.fb })];
    case 'asp': return [seg({ dur: c.dur, f: ctx, asp: 0.4 })];
    case 'stop': return [
      seg({ dur: c.voiced ? 0.05 : 0.06, f: ctx, av: c.voiced ? 0.1 : 0, sharp: true }),
      seg({ dur: 0.012, f: ctx, af: c.voiced ? 0.35 : 0.55, fn: c.fn, fb: c.fb, av: c.voiced ? 0.2 : 0, sharp: true }),
      ...(c.voiced ? [] : [seg({ dur: 0.035, f: ctx, asp: 0.3 })]),
    ];
    default: return [];
  }
}

/**
 * Plan speech for SEMA text.
 * @returns {{ segments: object[], duration: number, question: boolean }}
 */
export function plan(text) {
  const list = words(text);
  const question = isQuestion(text);
  const segments = [seg({ dur: P.lead })];
  // Last vowel of each sentence gets final lengthening.
  const lastWordOfSentence = new Set();
  list.forEach((w, i) => { if (w.kind !== 'pause' && (i === list.length - 1 || list[i + 1].kind === 'pause')) lastWordOfSentence.add(i); });

  list.forEach((w, wi) => {
    if (w.kind === 'pause') { segments.push(seg({ dur: P.sentencePause, pause: true })); return; }
    const letters = [...w.word].filter((ch) => VOWEL_SET.has(ch) || CONSONANTS[ch]);
    let firstVowel = true;
    const lastVowel = letters.reduce((acc, ch, i) => (VOWEL_SET.has(ch) ? i : acc), -1);
    letters.forEach((ch, i) => {
      if (VOWEL_SET.has(ch)) {
        const stressed = w.stressed && firstVowel;
        firstVowel = false;
        let dur = stressed ? P.stressedVowel : P.vowel;
        if (lastWordOfSentence.has(wi) && i === lastVowel) dur *= P.finalStretch;
        segments.push(seg({ dur, f: VOWELS[ch], av: stressed ? 1.15 : 0.9, stress: stressed, vowel: true }));
      } else {
        segments.push(...consonantSegments(ch, context(letters, i)));
      }
    });
    segments.push(seg({ dur: P.wordGap, f: segments[segments.length - 1].f, av: 0 }));
  });
  segments.push(seg({ dur: P.tail }));

  // Pitch: falling line per sentence, a peak on stressed vowels, a rise at the end of a question.
  const duration = segments.reduce((s, x) => s + x.dur, 0);
  let t = 0;
  for (const s of segments) {
    const progress = t / duration;
    s.f0 = P.f0Start + (P.f0End - P.f0Start) * progress + (s.stress ? P.stressBoost : 0);
    t += s.dur;
  }
  if (question) {
    // Raise the last 0.35 s of speech (before the final pause) toward questionTop.
    let end = segments.length - 1;
    while (end > 0 && !segments[end].vowel) end--;
    let back = 0;
    for (let i = end; i >= 0 && back < 0.35; i--) {
      back += segments[i].dur;
      const k = 1 - back / 0.35;
      segments[i].f0 += (P.questionTop - segments[i].f0) * Math.max(k, i === end ? 1 : 0);
    }
    for (let i = end + 1; i < segments.length; i++) segments[i].f0 = P.questionTop;
  }
  return { segments, duration, question };
}
