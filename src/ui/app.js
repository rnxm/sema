// Page wiring. All language logic lives in src/core and src/translate; this file only
// reads input, calls those modules and renders the results.

import { parse, toJson, roundTrip, SemaError } from '../core/index.js';
import { translateAst } from '../translate/fromSema.js';
import { interlinear } from '../translate/interlinear.js';
import { toSema } from '../translate/toSema.js';
import { VALID_EXAMPLES, INVALID_EXAMPLES } from '../data/examples.js';
import { LEXICON } from '../data/lexicon.js';
import { runConformance } from '../conformance.js';
import { renderPills, stressGuide } from './pills.js';
import { renderAstSvg } from './astTree.js';
import { h, clear } from './dom.js';
import { speak, ttsSupported } from './speech.js';
import { mountBuilder, render as renderBuilder } from './builder.js';

const $ = (id) => document.getElementById(id);
const state = { mode: 'sema', view: 'translation', treeLang: 'en', text: { sema: '', en: '', hu: '' } };

const MODE_INFO = {
  sema: { label: 'SEMA text', placeholder: 'deva start tedaka makin .', prose: false },
  en: { label: 'English text', placeholder: 'Start the machine and send a report to Anna.', prose: true },
  hu: { label: 'Magyar szöveg', placeholder: 'Indítsd el a gépet és küldj egy jelentést Annának!', prose: true },
};

// ── rendering ────────────────────────────────────────────────────────────────
function showError(err, text) {
  const box = $('error');
  if (!err) { box.hidden = true; return; }
  box.hidden = false;
  clear(box);
  const where = err.start !== null && err.start !== undefined ? ` at character ${err.start + 1}` : '';
  box.append(h('strong', {}, 'Syntax error'), where, ': ', err.message);
  if (err.start !== null && err.start !== undefined && text) {
    const snippet = text.slice(err.start, Math.max(err.end, err.start + 1));
    if (snippet.trim()) box.append(' ', h('code', {}, snippet));
  }
}

const SPEAKER = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
/** A "listen" button, or nothing where the browser has no speech synthesis. */
function speakButton(text, lang, label) {
  if (!ttsSupported) return null;
  const b = h('button.speak', { type: 'button', 'aria-label': `Listen: ${label}`, title: `Listen (${label})`, onclick: () => speak(text, lang) });
  b.innerHTML = SPEAKER;
  return b;
}

function renderTranslation(ast, semaText) {
  const view = clear($('view-translation'));
  view.classList.add('translation');
  const en = translateAst(ast, 'en');
  const hu = translateAst(ast, 'hu');
  view.append(
    h('div.lang', {}, h('h3', {}, 'English (literal)'), h('div.say', {}, h('div.sentence', {}, en), speakButton(en, 'en', 'English'))),
    h('div.lang', {}, h('h3', {}, 'Magyar (szó szerinti)'), h('div.say', {}, h('div.sentence', {}, hu), speakButton(hu, 'hu', 'Magyar'))),
    h('div.lang', {}, h('h3', {}, 'Spoken stress'), h('div.say', {}, h('div.stress', {}, stressGuide(semaText)), speakButton(semaText, 'sema', 'SEMA'))),
    h('div.lang', {}, h('h3', {}, 'Word by word'),
      h('div.gloss', {}, interlinear(ast).filter((i) => i.kind !== 'dot').map((i) =>
        h(`div.item.${i.kind}`, {}, h('div.s', {}, i.sema), h('div.e', {}, i.en), h('div.h', {}, i.hu))))),
  );
}

function renderAst(ast) {
  const view = clear($('view-ast'));
  const langBtn = (lang, label) => h(`button.${state.treeLang === lang ? 'primary' : 'ghost'}`, {
    onclick: () => { state.treeLang = lang; renderAst(ast); },
  }, label);
  view.append(
    h('div.ast-controls', {}, h('span.muted', {}, 'Glosses:'), langBtn('en', 'English'), langBtn('hu', 'Magyar')),
    h('div.ast-wrap', {}, renderAstSvg(ast, state.treeLang)),
  );
}

function renderJson(ast) {
  const view = clear($('view-json'));
  const rt = roundTrip(ast);
  view.append(
    h('p', {}, h(`span.badge.${rt.ok ? 'ok' : 'fail'}`, {}, rt.ok ? '✓ Round-trip: parse(serialize(ast)) = ast' : '✗ Round-trip mismatch'),
      ' ', h('span.muted', {}, 'canonical: '), h('code', {}, rt.text)),
    h('pre.json', {}, JSON.stringify(toJson(ast), null, 2)),
  );
}

function analyzeSema(semaText) {
  const results = $('results');
  if (!semaText.trim()) { results.hidden = true; showError(null); return null; }
  try {
    const ast = parse(semaText);
    showError(null);
    results.hidden = false;
    renderTranslation(ast, semaText);
    renderAst(ast);
    renderJson(ast);
    return ast;
  } catch (e) {
    if (!(e instanceof SemaError)) console.error(e);
    results.hidden = true;
    showError(e, semaText);
    return null;
  }
}

function renderGenerated(res) {
  const box = clear($('generated'));
  box.hidden = !res.sema;
  state.generated = res.sema || null;
  if (!res.sema) return;
  box.append(...[
    h('label', {}, 'SEMA (machine translation, best effort)'),
    h('div.sema-out', {}, res.sema),
    h('div.row', {},
      h('button.ghost', { onclick: () => switchMode('sema', res.sema) }, 'Edit in SEMA mode'),
      h('button.ghost', { onclick: () => navigator.clipboard?.writeText(res.sema).catch(() => {}) }, 'Copy'),
      speakButton(res.sema, 'sema', 'SEMA')),
    res.unknown.length ? h('p.note.warn', {}, `Not in the lexicon (skipped): ${res.unknown.join(', ')}`) : null,
    ...res.notes.map((n) => h('p.note', {}, n)),
    res.error ? h('p.note.warn', {}, `The generated SEMA does not parse: ${res.error}`) : null,
  ].filter(Boolean));
}

function update() {
  const text = $('input').value;
  state.generated = null;
  state.text[state.mode] = text;
  saveHash();
  const pills = clear($('pills'));
  queueMicrotask(renderBuilder);
  if (state.mode === 'sema') {
    $('generated').hidden = true;
    let errRange = null;
    try { parse(text); } catch (e) { errRange = e; }
    if (text.trim()) pills.append(renderPills(text, errRange));
    analyzeSema(text);
    return;
  }
  showError(null);
  if (!text.trim()) { $('generated').hidden = true; $('results').hidden = true; return; }
  const res = toSema(text, state.mode);
  renderGenerated(res);
  if (res.sema) pills.append(renderPills(res.sema));
  if (!res.error) analyzeSema(res.sema);
  else $('results').hidden = true;
}

// ── mode / view switching ────────────────────────────────────────────────────
function switchMode(mode, text) {
  state.mode = mode;
  if (text !== undefined) state.text[mode] = text;
  for (const b of document.querySelectorAll('.modes button')) b.setAttribute('aria-selected', String(b.dataset.mode === mode));
  const info = MODE_INFO[mode];
  $('input-label').textContent = info.label;
  $('input').placeholder = info.placeholder;
  $('input').classList.toggle('prose', info.prose);
  $('input').value = state.text[mode];
  renderExamples();
  update();
}

function switchView(view) {
  state.view = view;
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', String(b.dataset.view === view));
  for (const v of ['translation', 'ast', 'json']) $(`view-${v}`).hidden = v !== view;
}

// ── sidebar ──────────────────────────────────────────────────────────────────
function renderExamples() {
  const box = clear($('examples'));
  const pick = (text) => { $('input').value = text; update(); };
  if (state.mode === 'sema') {
    box.append(h('div.ex-head', {}, 'Valid (spec §9)'));
    for (const ex of VALID_EXAMPLES) box.append(h('button.example', { onclick: () => pick(ex.sema) }, h('span.s', {}, ex.sema), h('span.t', {}, ex.en)));
    box.append(h('div.ex-head', {}, 'Must be rejected (spec §10.4)'));
    for (const ex of INVALID_EXAMPLES) box.append(h('button.example.invalid', { onclick: () => pick(ex.sema) }, h('span.s', {}, ex.sema), h('span.t', {}, ex.why)));
  } else {
    for (const ex of VALID_EXAMPLES) {
      const text = ex[state.mode];
      box.append(h('button.example', { onclick: () => pick(text) }, h('span.t', {}, text)));
    }
  }
}

function renderDictionary() {
  const q = $('dict-search').value.trim().toLowerCase();
  const box = clear($('dictionary'));
  const rows = LEXICON.filter((e) => !q || [e.root, e.concept, e.en.n, e.en.v, e.hu.n, e.hu.inf, ...(e.en.syn ?? []), ...(e.hu.stems ?? [])]
    .filter(Boolean).some((s) => s.toLowerCase().includes(q)));
  for (const e of rows) {
    box.append(h('div.dict-row', {
      title: 'Click to insert',
      onclick: () => {
        if (state.mode !== 'sema') switchMode('sema');
        const input = $('input');
        const pos = input.selectionStart ?? input.value.length;
        const before = input.value.slice(0, pos);
        const ins = `${before && !before.endsWith(' ') ? ' ' : ''}${e.root} `;
        input.value = before + ins + input.value.slice(pos);
        input.focus();
        input.selectionStart = input.selectionEnd = pos + ins.length;
        update();
      },
    }, h('span.r', {}, e.root), h('span.m', {}, `${e.concept} · ${e.en.n ?? ''} · ${e.hu.n ?? ''}`)));
  }
}

function renderConformance() {
  const results = runConformance();
  const passed = results.filter((r) => r.pass).length;
  const box = clear($('conformance'));
  box.append(h(`div.conf-summary`, {}, h(`span.badge.${passed === results.length ? 'ok' : 'fail'}`, {}, `${passed} / ${results.length} passed`)));
  for (const r of results) {
    box.append(h('div.conf-row', {}, r.pass ? '✓ ' : '✗ ', h('code', {}, r.sema), h('div.muted', {}, `${r.expect}: ${r.detail}`)));
  }
}

// ── URL hash: #mode=sema&q=... so a sentence can be shared ───────────────────
function saveHash() {
  const params = new URLSearchParams({ mode: state.mode, q: state.text[state.mode] });
  history.replaceState(null, '', `#${params}`);
}
function loadHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  const mode = params.get('mode');
  if (mode && MODE_INFO[mode]) state.mode = mode;
  state.text[state.mode] = params.get('q') ?? (state.mode === 'sema' ? VALID_EXAMPLES[2].sema : '');
}

// ── boot ─────────────────────────────────────────────────────────────────────
for (const b of document.querySelectorAll('.modes button')) b.addEventListener('click', () => switchMode(b.dataset.mode));
for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => switchView(b.dataset.view));
$('input').addEventListener('input', update);
$('dict-search').addEventListener('input', renderDictionary);
$('run-conformance').addEventListener('click', renderConformance);
loadHash();
mountBuilder($('builder'), {
  getText: () => (state.mode === 'sema' ? $('input').value : state.generated ?? state.text.sema),
  setText: (t) => {
    if (state.mode !== 'sema') switchMode('sema', t);
    else { $('input').value = t; update(); }
  },
});
renderDictionary();
switchMode(state.mode);
