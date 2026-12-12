// The "listen" button used next to translations and in the builder. Always shown: where this view has no
// voice, a click explains why instead of the button silently disappearing.
import { speak, speechError } from './speech.js';
import { h } from './dom.js';

const SPEAKER = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';

/** A "listen" button. lang: en | hu | sema; options.text adds a visible caption. */
export function speakButton(text, lang, label, { text: caption } = {}) {
  const b = h('button.speak', { type: 'button', 'aria-label': `Listen: ${label}`, title: `Listen (${label})` });
  b.innerHTML = SPEAKER;
  if (caption) { b.classList.add('wide'); b.append(caption); }
  b.addEventListener('click', () => {
    b.classList.add('on');
    speak(text, lang)
      .catch((e) => { const msg = speechError(e); if (msg) showNote(msg); })
      .finally(() => b.classList.remove('on'));
  });
  return b;
}

/** A short message at the bottom of the screen (speech errors). */
function showNote(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = h('div#toast', { role: 'status' }); document.body.append(el); }
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showNote.t);
  showNote.t = setTimeout(() => { el.hidden = true; }, 6000);
}

