// Text-to-speech with the browser's Web Speech API (no network, no dependencies).
//
// English and Hungarian are read by a voice of that language. SEMA has no voice of its own, so it is
// re-spelled for a voice whose spelling is close to SEMA's one-letter-one-sound alphabet (spec §2):
// Hungarian first (a is written á, c = /ʃ/ is Hungarian "s", s is "sz"), then Spanish, Italian, and finally any voice.
import { lex } from '../core/index.js';
import { digitsToSpoken } from '../data/digits.js';

const synth = globalThis.speechSynthesis;
/** The browser's own Web Speech API. */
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
  // SEMA a is /a/ (spec §2). Hungarian a is /ɒ/, so write á, which a Hungarian voice reads as /aː/ every time.
  hu: { a: 'á', c: 's', s: 'sz', w: 'v' },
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

// Inside a Claude artifact the page may get a platform voice (`claude.use("tts")`), which works where the
// sandboxed frame hides the browser's own speech (e.g. the Claude apps). Elsewhere `claude` is undefined.
// The namespace can arrive seconds after load, and in the phone apps the platform draws its own sound button
// that the viewer must turn on before anything is heard.
let platform = null;
const platformReady = globalThis.claude?.use
  ? globalThis.claude.use('tts').then((t) => { platform = t; return t; }).catch(() => null)
  : Promise.resolve(null);
let platformLangs = null;
let soundDrawn = false;
let soundOn = false;

/** Give the platform a slot for its sound button (phone apps, Safari, Firefox). */
export function mountSoundButton(slot) {
  platformReady.then(async (t) => {
    if (!t?.soundButton) return;
    t.onSound?.(({ drawn, on }) => { soundDrawn = drawn; soundOn = on; slot.hidden = !drawn; });
    const drawn = await t.soundButton(slot).catch(() => false);
    soundDrawn = drawn;
    slot.hidden = !drawn;
  });
}

/** True when some voice may be available; buttons are shown either way and explain a failure. */
export function canSpeak() {
  return Boolean(platform) || ttsSupported;
}

async function speakPlatform(text, lang) {
  platformLangs ??= (await platform.languages?.().catch(() => undefined)) ?? [];
  let say = text;
  let language = lang === 'sema' ? undefined : lang;
  if (lang === 'sema') {
    let words;
    try { words = semaWords(text); } catch { words = text; }
    const voiceLang = ['hu', 'es', 'it'].find((l) => platformLangs.includes(l));
    say = respell(words, voiceLang ?? '');
    language = voiceLang;
  }
  await platform.speak(say, { language, rate: lang === 'sema' ? 0.85 : 1 });
}

let current = null;
function speakBrowser(text, lang) {
  return new Promise((resolve, reject) => {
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
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = lang === 'en' ? 'en-US' : 'hu-HU';
    u.rate = rate;
    u.onend = () => { if (current === u) current = null; resolve(); };
    u.onerror = (e) => { if (current === u) current = null; reject({ code: e.error ?? 'error' }); };
    current = u;
    synth.speak(u);
  });
}

/**
 * Speak text. lang: 'en' | 'hu' | 'sema'. Must be called from a user gesture.
 * Resolves when done; rejects with { code } ('unsupported' when no voice exists in this view).
 */
export async function speak(text, lang) {
  if (!text.trim()) return;
  if (platform) return speakPlatform(text, lang);
  if (ttsSupported) return speakBrowser(text, lang);
  // The platform voice may still be on its way: wait a little for it.
  const t = await Promise.race([platformReady, new Promise((r) => setTimeout(() => r(null), 4000))]);
  if (t) return speakPlatform(text, lang);
  throw { code: 'unsupported' };
}

export function stopSpeaking() {
  platform?.stop().catch(() => {});
  if (ttsSupported) synth.cancel();
  current = null;
}

/** A short sentence for the viewer when speaking failed. */
export function speechError(e) {
  if (soundDrawn && !soundOn && (e?.code === 'stopped' || e?.code === 'no_gesture')) return 'Turn on sound with the speaker button at the top of the page, then tap listen again.';
  if (e?.code === 'not_granted') return 'Reading aloud is turned off for this page (see its Permissions menu).';
  if (e?.code === 'stopped' || e?.code === 'interrupted' || e?.code === 'canceled') return '';
  if (e?.code === 'rate_limited') return 'Too much speech just now; try again in a moment.';
  return 'This view has no voice for reading aloud. Try the page in Chrome, Edge or Safari on a computer, or in Chrome on Android.';
}
