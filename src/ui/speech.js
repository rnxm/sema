// Text-to-speech with the browser's Web Speech API (no network, no dependencies).
//
// English and Hungarian are read by a voice of that language. SEMA has no voice of its own, so it is
// re-spelled for a voice whose spelling is close to SEMA's one-letter-one-sound alphabet (spec §2):
// Hungarian first (c = /ʃ/ is Hungarian "s", s is "sz"), then Spanish, Italian, and finally any voice.
import { lex } from '../core/index.js';
import { digitsToSpoken } from '../data/digits.js';

const synth = globalThis.speechSynthesis;
export const ttsSupported = Boolean(synth && globalThis.SpeechSynthesisUtterance);

const norm = (l) => (l ?? '').toLowerCase().replace('_', '-');
function voices() {
  return ttsSupported ? synth.getVoices() : [];
}
// Some browsers fill the voice list late; asking once warms it up.
if (ttsSupported) { voices(); synth.addEventListener?.('voiceschanged', voices); }

function pickVoice(prefixes) {
  const all = voices();
  for (const p of prefixes) {
    const local = all.find((v) => norm(v.lang).startsWith(p) && v.localService);
    const any = all.find((v) => norm(v.lang).startsWith(p));
    if (local || any) return local || any;
  }
  return null;
}

/** SEMA text as plain spoken words: numbers become digit roots, literals are read as written. */
export function semaWords(text) {
  return lex(text).map((t) => {
    if (t.type === 'NUM') return t.spoken ? text.slice(t.start, t.end) : digitsToSpoken(t.value);
    if (t.type === 'LIT') return t.value;
    if (t.type === 'DOT') return '.';
    return text.slice(t.start, t.end);
  }).join(' ').replace(/ \./g, '.');
}

// Re-spellings per voice language. Applied letter by letter, so no rule feeds another.
const RESPELL = {
  hu: { c: 's', s: 'sz', w: 'v' },
  es: { c: 'ch', j: 'y', h: 'j', z: 's', w: 'gu', v: 'b' },
  it: { c: 'sc', j: 'i', k: 'c', w: 'v', h: '' },
};
export function respell(words, lang) {
  const map = RESPELL[lang];
  if (!map) return words;
  return words.replace(/[a-z]/g, (ch, i) => {
    if (lang === 'it' && ch === 'c' && !/[ei]/.test(words[i + 1] ?? '')) return 'sci';
    if (lang === 'es' && ch === 'g' && /[ei]/.test(words[i + 1] ?? '')) return 'gu';
    return map[ch] ?? ch;
  });
}

let current = null;
/**
 * Speak text. lang: 'en' | 'hu' | 'sema'. Returns the voice name used ('' for the default), or null if
 * speech is unavailable. Must be called from a user gesture (iOS).
 */
export function speak(text, lang, { onend } = {}) {
  if (!ttsSupported || !text.trim()) return null;
  synth.cancel();
  let say = text;
  let voice;
  let rate = 1;
  if (lang === 'sema') {
    let words;
    try { words = semaWords(text); } catch { words = text; }
    voice = pickVoice(['hu', 'es', 'it']);
    say = respell(words, voice ? norm(voice.lang).slice(0, 2) : '');
    rate = 0.85; // SEMA is new to every listener: a little slower
  } else {
    voice = pickVoice(lang === 'en' ? ['en-us', 'en-gb', 'en'] : [lang]);
  }
  const u = new SpeechSynthesisUtterance(say);
  if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = lang === 'en' ? 'en-US' : lang === 'hu' ? 'hu-HU' : 'hu-HU';
  u.rate = rate;
  u.onend = u.onerror = () => { if (current === u) current = null; onend?.(); };
  current = u;
  synth.speak(u);
  return voice?.name ?? '';
}

export function stopSpeaking() {
  if (ttsSupported) synth.cancel();
  current = null;
}
