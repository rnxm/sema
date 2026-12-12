// Speech output.
//
// SEMA is spoken by SEMA's own formant synthesizer (src/voice): every letter has one sound (spec §2), so the
// same sentence always sounds the same, with stress on the first syllable of each root, in any browser that
// plays Web Audio. English and Hungarian are read by real voices: the Claude artifact voice when the page
// gets one (`claude.use("tts")`), else the browser's Web Speech API.
import { synthesize } from '../voice/synth.js';

// ── SEMA: own engine ─────────────────────────────────────────────────────────
let audioCtx = null;
let playing = null;

/** Create or wake the AudioContext. Call synchronously inside the click handler (iOS, Chrome autoplay rules). */
function audio() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  audioCtx ??= new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function speakSema(text, ctx) {
  const { samples, sampleRate } = synthesize(text);
  const buffer = ctx.createBuffer(1, samples.length, sampleRate);
  buffer.getChannelData(0).set(samples);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  try { playing?.stop(); } catch { /* already ended */ }
  playing = src;
  return new Promise((resolve) => {
    src.onended = () => { if (playing === src) playing = null; resolve(); };
    src.start();
  });
}

// ── English / Hungarian: platform or browser voices ──────────────────────────
const synth = globalThis.speechSynthesis;
/** The browser's own Web Speech API. */
export const ttsSupported = Boolean(synth && globalThis.SpeechSynthesisUtterance);

const norm = (l) => (l ?? '').toLowerCase().replace('_', '-');
const voices = () => (ttsSupported ? synth.getVoices() : []);
// Some browsers fill the voice list late; asking once warms it up.
if (ttsSupported) { voices(); synth.addEventListener?.('voiceschanged', voices); }

function pickVoice(prefixes) {
  const all = voices();
  for (const p of prefixes) {
    const v = all.find((x) => norm(x.lang).startsWith(p) && x.localService) || all.find((x) => norm(x.lang).startsWith(p));
    if (v) return v;
  }
  return null;
}

// The artifact voice arrives seconds after load (or never, outside Claude). In the phone apps the platform
// draws its own sound button that the viewer must turn on before anything is heard.
let platform = null;
const platformReady = globalThis.claude?.use
  ? globalThis.claude.use('tts').then((t) => { platform = t; return t; }).catch(() => null)
  : Promise.resolve(null);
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

function speakBrowser(text, lang) {
  return new Promise((resolve, reject) => {
    synth.cancel();
    const voice = pickVoice(lang === 'en' ? ['en-us', 'en-gb', 'en'] : [lang]);
    const u = new SpeechSynthesisUtterance(text);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = lang === 'en' ? 'en-US' : 'hu-HU';
    u.onend = () => resolve();
    u.onerror = (e) => reject({ code: e.error ?? 'error' });
    synth.speak(u);
  });
}

/**
 * Speak text. lang: 'en' | 'hu' | 'sema'. Call from a click handler.
 * Resolves when done; rejects with { code } ('unsupported' when this view has no way to play it).
 */
export async function speak(text, lang) {
  if (!text.trim()) return;
  if (lang === 'sema') {
    const ctx = audio(); // before any await: must stay inside the user gesture
    if (!ctx) throw { code: 'unsupported' };
    return speakSema(text, ctx);
  }
  if (platform) return platform.speak(text, { language: lang });
  if (ttsSupported) return speakBrowser(text, lang);
  const t = await Promise.race([platformReady, new Promise((r) => setTimeout(() => r(null), 4000))]);
  if (t) return t.speak(text, { language: lang });
  throw { code: 'unsupported' };
}

export function stopSpeaking() {
  try { playing?.stop(); } catch { /* already ended */ }
  platform?.stop().catch(() => {});
  if (ttsSupported) synth.cancel();
}

/** A short sentence for the viewer when speaking failed ('' = say nothing). */
export function speechError(e) {
  if (soundDrawn && !soundOn && (e?.code === 'stopped' || e?.code === 'no_gesture')) return 'Turn on sound with the speaker button at the top of the page, then tap listen again.';
  if (e?.code === 'not_granted') return 'Reading aloud is turned off for this page (see its Permissions menu).';
  if (['stopped', 'interrupted', 'canceled'].includes(e?.code)) return '';
  if (e?.code === 'rate_limited') return 'Too much speech just now; try again in a moment.';
  return 'This view has no English or Hungarian voice. SEMA still works: it uses its own voice.';
}
