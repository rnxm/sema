// Page wiring. All language logic lives in src/core and src/translate; this file only
// reads input, calls those modules and renders the results.

import { parse, toJson, roundTrip, deepEqual, SemaError } from '../core/index.js';
import { parseWire, serializeWire, toVoice } from '../core/wire.js';
import { parseEnglish, serializeEnglish } from '../core/english.js';
import { toAgentFrame } from '../agent/frame.js';
import { toToolCall } from '../agent/toolcall.js';
import { WIRE_WORDS } from '../data/wire.js';
import { CORPUS } from '../../bench/corpus.js';
import { estimateTokens } from './tokens.js';
import { translateAst } from '../translate/fromSema.js';
import { interlinear } from '../translate/interlinear.js';
import { toSema } from '../translate/toSema.js';
import { VALID_EXAMPLES, INVALID_EXAMPLES } from '../data/examples.js';
import { LEXICON } from '../data/lexicon.js';
import { runConformance } from '../conformance.js';
import { renderPills, stressGuide } from './pills.js';
import { renderAstSvg, astToPng } from './astTree.js';
import { h, clear } from './dom.js';
import { speakButton } from './speakButton.js';
import { mountSoundButton } from './speech.js';
import { mountThemeToggle } from './theme.js';
import { mountSpec } from './spec.js';
import { mountBuilder, render as renderBuilder } from './builder.js';

const $ = (id) => document.getElementById(id);
const state = { mode: 'sema', view: 'translation', treeLang: 'en', text: { sema: '', en: '', hu: '', wire: '', english: '' } };

const MODE_INFO = {
  sema: { label: 'SEMA text', placeholder: 'deva start tedaka makin .', prose: false },
  en: { label: 'English text', placeholder: 'Start the machine and send a report to Anna.', prose: true },
  hu: { label: 'Magyar szöveg', placeholder: 'Indítsd el a gépet és küldj egy jelentést Annának!', prose: true },
  wire: { label: 'SEMA-wire (for agents)', placeholder: 'de start machine', prose: false },
  english: { label: 'SEMA-english (coded wire)', placeholder: 'a start machine', prose: false },
};

/** Parser and serializer of each SEMA surface form. */
const FORMS = {
  sema: { parse, write: (ast) => voiceOf(ast) },
  wire: { parse: parseWire, write: serializeWire },
  english: { parse: parseEnglish, write: serializeEnglish },
};

/** Voice text for an AST, or null when it uses wire-only words. */
function voiceOf(ast) {
  try { return toVoice(serializeWire(ast)); } catch { return null; }
}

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
  if (err.hint) box.append(h('div', { class: 'hint' }, 'Try: ', err.hint));
}

function renderTranslation(ast, semaText) {
  const view = clear($('view-translation'));
  view.classList.add('translation');
  const en = translateAst(ast, 'en');
  const hu = translateAst(ast, 'hu');
  view.append(...[
    h('div.lang', {}, h('h3', {}, 'English'), h('div.say', {}, h('div.sentence', {}, en), speakButton(en, 'en', 'English'))),
    h('div.lang', {}, h('h3', {}, 'Magyar'), h('div.say', {}, h('div.sentence', {}, hu), speakButton(hu, 'hu', 'Magyar'))),
    semaText ? h('div.lang', {}, h('h3', {}, 'Spoken stress'), h('div.say', {}, h('div.stress', {}, stressGuide(semaText)), speakButton(semaText, 'sema', 'SEMA'))) : null,
    h('div.lang', {}, h('h3', {}, 'Word by word'),
      h('div.gloss', {}, interlinear(ast).filter((i) => i.kind !== 'dot').map((i) =>
        h(`div.item.${i.kind}`, {}, h('div.s', {}, i.sema), h('div.e', {}, i.en), h('div.h', {}, i.hu))))),
  ].filter(Boolean));
}

function renderAst(ast) {
  const view = clear($('view-ast'));
  const langBtn = (lang, label) => h(`button.${state.treeLang === lang ? 'primary' : 'ghost'}`, {
    onclick: () => { state.treeLang = lang; renderAst(ast); },
  }, label);
  const svg = renderAstSvg(ast, state.treeLang);
  const wrap = h('div.ast-wrap', {}, svg);
  const save = async (btn) => {
    btn.disabled = true;
    try {
      const blob = await astToPng(svg, getComputedStyle(wrap).backgroundColor);
      const url = URL.createObjectURL(blob);
      const a = h('a', { href: url, download: 'sema-tree.png' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) { console.error(e); } finally { btn.disabled = false; }
  };
  view.append(
    h('div.ast-controls', {}, h('span.muted', {}, 'Glosses:'), langBtn('en', 'English'), langBtn('hu', 'Magyar'),
      h('button.ghost.png', { onclick: (ev) => save(ev.currentTarget), title: 'Download the tree as PNG (current theme)' }, 'PNG')),
    wrap,
  );
}

function renderJson(ast) {
  const view = clear($('view-json'));
  const form = FORMS[state.mode];
  const rt = state.mode === 'wire' || state.mode === 'english'
    ? (() => { const text = form.write(ast); try { return { ok: deepEqual(form.parse(text), ast), text }; } catch { return { ok: false, text }; } })()
    : roundTrip(ast);
  view.append(
    h('p', {}, h(`span.badge.${rt.ok ? 'ok' : 'fail'}`, {}, rt.ok ? 'Round-trip OK' : 'Round-trip mismatch'),
      ' ', h('span.muted', {}, 'canonical: '), h('code', {}, rt.text)),
    h('pre.json', {}, JSON.stringify(toJson(ast), null, 2)),
  );
}

function renderWire(ast) {
  const view = clear($('view-wire'));
  const wire = serializeWire(ast);
  const voice = voiceOf(ast);
  const frame = toAgentFrame(ast);
  let call = null;
  try { call = toToolCall(frame); } catch { /* questions, statements and conditionals are not tool calls */ }
  const row = (title, text, note) => h('div.lang', {}, h('h3', {}, title),
    h('div.wire-row', {}, h('code.wire-text', {}, text), note ? h('span.badge.tok', {}, note) : null));
  view.append(...[
    row('SEMA-wire', wire, `≈ ${estimateTokens(wire)} tokens`),
    (() => { try { const en = serializeEnglish(ast); return row('SEMA-english', en, `${en.length} characters`); } catch { return null; } })(),
    row('SEMA-voice', voice ?? 'No voice form: uses words outside the SEMA lexicon.', voice ? `≈ ${estimateTokens(voice)} tokens` : null),
    h('div.lang', {}, h('h3', {}, 'Agent frame'), h('pre.json', {}, JSON.stringify(frame, null, 2))),
    call ? h('div.lang', {}, h('h3', {}, 'Tool call'), h('pre.json', {}, JSON.stringify(call, null, 2))) : null,
    h('p.muted', {}, 'Token counts here are estimates. On 60 agent messages measured with real tokenizers (npm run bench), wire is 9% shorter than English and 46% shorter than JSON.'),
  ].filter(Boolean));
}

function analyzeSema(semaText, form = 'voice') {
  const results = $('results');
  if (!semaText.trim()) { results.hidden = true; showError(null); return null; }
  try {
    const ast = form === 'voice' ? parse(semaText) : FORMS[form].parse(semaText);
    showError(null);
    results.hidden = false;
    renderTranslation(ast, form === 'voice' ? semaText : voiceOf(ast));
    renderAst(ast);
    renderJson(ast);
    renderWire(ast);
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
    h('label', {}, 'SEMA'),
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
  if (state.mode === 'wire' || state.mode === 'english') {
    $('generated').hidden = true;
    analyzeSema(text, state.mode);
    return;
  }
  if (state.mode === 'sema') {
    $('generated').hidden = true;
    let errRange = null;
    try { parse(text); } catch (e) { errRange = e; }
    // The builder already shows the tokens; pills only add value when they point at an error.
    if (text.trim() && errRange) pills.append(renderPills(text, errRange));
    analyzeSema(text);
    return;
  }
  showError(null);
  if (!text.trim()) { $('generated').hidden = true; $('results').hidden = true; return; }
  const res = toSema(text, state.mode);
  renderGenerated(res);
  if (!res.error) analyzeSema(res.sema);
  else $('results').hidden = true;
}

// ── mode / view switching ────────────────────────────────────────────────────
function switchMode(mode, text) {
  // Between SEMA forms (voice, wire, english): carry the sentence over when it parses.
  if (text === undefined && state.mode !== mode && FORMS[state.mode] && FORMS[mode]) {
    try {
      const converted = FORMS[mode].write(FORMS[state.mode].parse(state.text[state.mode]));
      if (converted) text = converted;
    } catch { /* keep the target's own text */ }
  }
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
  for (const v of ['translation', 'ast', 'json', 'wire']) $(`view-${v}`).hidden = v !== view;
}

// ── sidebar ──────────────────────────────────────────────────────────────────
function renderExamples() {
  const box = clear($('examples'));
  const pick = (text) => { $('input').value = text; update(); };
  if (state.mode === 'wire' || state.mode === 'english') {
    for (const ex of CORPUS) {
      const text = state.mode === 'wire' ? ex.wire : serializeEnglish(parseWire(ex.wire));
      box.append(h('button.example', { onclick: () => pick(text) }, h('span.s', {}, text), h('span.t', {}, ex.en)));
    }
    return;
  }
  if (state.mode === 'sema') {
    box.append(h('div.ex-head', {}, 'Valid'));
    for (const ex of VALID_EXAMPLES) box.append(h('button.example', { onclick: () => pick(ex.sema) }, h('span.s', {}, ex.sema), h('span.t', {}, ex.en)));
    box.append(h('div.ex-head', {}, 'Invalid'));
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
        if (state.mode !== 'sema' && state.mode !== 'wire') switchMode('sema');
        const input = $('input');
        const pos = input.selectionStart ?? input.value.length;
        const before = input.value.slice(0, pos);
        const word = state.mode === 'wire' ? WIRE_WORDS[e.root] ?? e.root : e.root;
        const ins = `${before && !before.endsWith(' ') ? ' ' : ''}${word} `;
        input.value = before + ins + input.value.slice(pos);
        input.focus();
        input.selectionStart = input.selectionEnd = pos + ins.length;
        update();
      },
    }, h('span.r', {}, e.root), h('span.m', {}, [WIRE_WORDS[e.root] ? `wire: ${WIRE_WORDS[e.root]}` : null, e.en.n ?? e.en.v ?? e.concept, e.hu.n ?? e.hu.inf].filter(Boolean).join(' · '))));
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
  state.text[state.mode] = params.get('q') ?? (state.mode === 'sema' ? VALID_EXAMPLES[2].sema : state.mode === 'wire' ? CORPUS[0].wire : '');
}

// ── boot ─────────────────────────────────────────────────────────────────────
for (const b of document.querySelectorAll('.modes button')) b.addEventListener('click', () => switchMode(b.dataset.mode));
for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => switchView(b.dataset.view));
$('input').addEventListener('input', update);
$('dict-search').addEventListener('input', renderDictionary);
$('run-conformance').addEventListener('click', renderConformance);
loadHash();
mountThemeToggle($('theme-toggle'));
mountSpec($('spec'));
mountSoundButton($('sound-slot'));
mountBuilder($('builder'), {
  getText: () => {
    if (state.mode === 'sema') return $('input').value;
    if (state.mode === 'wire' || state.mode === 'english') { try { return voiceOf(FORMS[state.mode].parse($('input').value)) ?? state.text.sema; } catch { return state.text.sema; } }
    return state.generated ?? state.text.sema;
  },
  setText: (t) => {
    if (state.mode !== 'sema') switchMode('sema', t);
    else { $('input').value = t; update(); }
  },
});
renderDictionary();
switchMode(state.mode);
