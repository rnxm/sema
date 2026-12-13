// Renders the v2.0 specification (src/spec) at the bottom of the page, with an English/Magyar switch.
// The HTML comes from our own source files and data, never from user input.

import { buildSpec } from '../spec/build.js';
import { h, clear } from './dom.js';

const KEY = 'sema-spec-lang';

export function mountSpec(root) {
  let lang = localStorage.getItem(KEY) === 'hu' ? 'hu' : 'en';
  const cache = {};
  const body = h('div.spec-body');
  const buttons = {
    en: h('button', { type: 'button', onclick: () => show('en') }, 'English'),
    hu: h('button', { type: 'button', onclick: () => show('hu') }, 'Magyar'),
  };
  const title = h('h2#spec-title');
  root.append(h('div.spec-head', {}, title, h('div.seg', { role: 'group', 'aria-label': 'Language' }, buttons.en, buttons.hu)), body);

  function show(next) {
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
    const spec = (cache[lang] ??= buildSpec(lang));
    title.textContent = spec.title;
    for (const [k, b] of Object.entries(buttons)) b.setAttribute('aria-pressed', String(k === lang));
    clear(body);
    root.lang = lang;
    body.append(h('p.muted', {}, spec.lead));
    spec.chapters.forEach((c, i) => {
      const content = h('div.spec-chapter');
      content.innerHTML = c.html;
      body.append(h('details.spec-section', { id: `spec-${c.id}`, open: i === 0 }, h('summary', {}, c.title), content));
    });
  }
  show(lang);
}
