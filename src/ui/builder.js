// Sentence builder: tap or drag tiles to make SEMA, mobile first.
//
// The SEMA text in the input box is the single source of truth. The strip shows it as tiles (one per
// lexer token); every builder action rewrites the text and hands it back to app.js, which re-parses.
// Drag uses Pointer Events, so mouse, pen and touch share one code path.
import { lex, parse, blockToString } from '../core/index.js';
import { translateAst } from '../translate/fromSema.js';
import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS } from '../data/modifiers.js';
import { LEXICON } from '../data/lexicon.js';
import { tokenKind } from './pills.js';
import { speak, ttsSupported } from './speech.js';
import { h, clear } from './dom.js';

// ── block composer data ──────────────────────────────────────────────────────
const ROLES = [
  { id: 'va', label: 'Action', hint: 'the verb' },
  { id: 'su', label: 'Who / what', hint: 'subject' },
  { id: 'te', label: 'Object', hint: 'acted on' },
  { id: 'ga', label: 'To', hint: 'target' },
  { id: 'fo', label: 'From', hint: 'source' },
  { id: 'ni', label: 'At / when', hint: 'place, time' },
  { id: 'vi', label: 'With', hint: 'tool' },
  { id: 'di', label: 'Of', hint: 'owner' },
  { id: 'la', label: 'Is like', hint: 'property' },
];
const PRED_OPTS = [
  { key: 'mood', label: 'Kind', options: [[null, 'statement'], ['de', 'command / must'], ['li', 'can']] },
  { key: 'tense', label: 'Time', options: [[null, 'unmarked'], ['pa', 'past'], ['na', 'present'], ['fu', 'future']] },
  { key: 'aspect', label: 'Aspect', options: [[null, 'simple'], ['go', 'ongoing'], ['ja', 'done']] },
  { key: 'neg', label: 'Negate', options: [[false, 'no'], [true, 'not']] },
];
const NOM_OPTS = [
  { key: 'det', label: 'Article', options: [['da', 'the'], ['nu', 'a'], [null, 'none'], ['ku', 'which?']] },
  { key: 'qty', label: 'Amount', options: [[null, 'one'], ['mo', 'many'], ['to', 'all']] },
  { key: 'cls', label: 'Kind', options: [['ka', 'thing'], ['pe', 'person'], ['sa', 'idea / state'], ['lo', 'place / time']] },
];
const PROP_OPTS = [{ key: 'neg', label: 'Negate', options: [[false, 'no'], [true, 'not']] }];

const GLUE = [
  ['.', 'end of sentence'], ['ku', 'question'], ['ce', 'and'], ['jo', 'or'], ['ke', 'that…'],
  ['hi', 'if…'], ['zo', '( group'], ['ze', ') close'],
];

const GROUPS = [
  ['all', 'All'], ['actions', 'Actions'], ['people', 'People'], ['core', 'Core'], ['feelings', 'Feelings'],
  ['qualities', 'Qualities'], ['colours', 'Colours'], ['time', 'Time'], ['food', 'Food'], ['home', 'Home'],
  ['places', 'Places'], ['body', 'Body'], ['nature', 'Nature'], ['environment', 'Environment'],
  ['tech', 'Tech'], ['ideas', 'Ideas'], ['deictic', 'I / you / it'],
];

// ── state ────────────────────────────────────────────────────────────────────
const st = {
  tab: 'blocks', role: 'va', group: 'all', query: '',
  pred: { mood: 'de', tense: null, aspect: null, neg: false },
  nom: { det: 'da', qty: null, cls: 'ka' },
  prop: { neg: false },
  cursor: null, // insert position (token index); null = end
  selected: null,
  history: [],
};
let api; // { getText, setText }
let root;

function tokens(text) {
  try {
    return lex(text).map((t) => ({ raw: text.slice(t.start, t.end), kind: tokenKind(t), tok: t }));
  } catch {
    return null;
  }
}
const join = (raws) => raws.join(' ');

function commit(raws, cursor) {
  st.history.push(api.getText());
  if (st.history.length > 50) st.history.shift();
  st.cursor = cursor;
  api.setText(join(raws));
}

function currentRaws() {
  const toks = tokens(api.getText());
  return toks ? toks.map((t) => t.raw) : null;
}

function insert(raw) {
  const raws = currentRaws();
  if (!raws) { // unparseable text: just append
    commit([api.getText().trim(), raw].filter(Boolean), null);
    return;
  }
  const at = st.cursor === null ? raws.length : Math.min(st.cursor, raws.length);
  raws.splice(at, 0, raw);
  st.selected = null;
  commit(raws, st.cursor === null ? null : at + 1);
}

function removeAt(i) {
  const raws = currentRaws();
  if (!raws) return;
  raws.splice(i, 1);
  st.selected = null;
  commit(raws, st.cursor !== null && st.cursor > i ? st.cursor - 1 : st.cursor);
}

function move(from, to) {
  const raws = currentRaws();
  if (!raws || from === to || from + 1 === to) return;
  const [w] = raws.splice(from, 1);
  raws.splice(to > from ? to - 1 : to, 0, w);
  st.selected = null;
  commit(raws, st.cursor);
}

// ── composer ─────────────────────────────────────────────────────────────────
function composedBlock() {
  if (st.role === 'va') return blockToString({ kind: 'pred', ...st.pred });
  if (st.role === 'la') return blockToString({ kind: 'prop', ...st.prop });
  return blockToString({ kind: 'nom', case: st.role, ...st.nom });
}
function composedGloss() {
  if (st.role === 'va') {
    const p = st.pred;
    return [p.neg && 'not', p.mood === 'de' ? 'command' : p.mood === 'li' ? 'can' : null,
      p.tense === 'pa' ? 'past' : p.tense === 'fu' ? 'future' : p.tense === 'na' ? 'present' : null,
      p.aspect === 'go' ? 'ongoing' : p.aspect === 'ja' ? 'done' : null, 'action'].filter(Boolean).join(' · ');
  }
  if (st.role === 'la') return `${st.prop.neg ? 'is not' : 'is'} (property)`;
  const n = st.nom;
  return [CASES[st.role].name, n.det && DETERMINERS[n.det].en, n.qty && QUANTITIES[n.qty].en, CLASSIFIERS[n.cls].en].filter(Boolean).join(' · ');
}

function chips(label, options, value, onPick) {
  return h('div.b-optrow', {},
    h('span.b-optlabel', {}, label),
    h('div.b-chips', { role: 'radiogroup', 'aria-label': label }, options.map(([v, text]) =>
      h('button.b-chip', { type: 'button', role: 'radio', 'aria-checked': String(v === value), onclick: () => onPick(v) }, text))));
}

function renderComposer(box) {
  box.append(h('div.b-roles', { role: 'radiogroup', 'aria-label': 'Block role' }, ROLES.map((r) =>
    h('button.b-role', { type: 'button', role: 'radio', 'aria-checked': String(st.role === r.id), onclick: () => { st.role = r.id; render(); } },
      h('strong', {}, r.label), h('span', {}, r.hint)))));
  const [opts, obj] = st.role === 'va' ? [PRED_OPTS, st.pred] : st.role === 'la' ? [PROP_OPTS, st.prop] : [NOM_OPTS, st.nom];
  for (const o of opts) box.append(chips(o.label, o.options, obj[o.key], (v) => { obj[o.key] = v; render(); }));
  const blk = composedBlock();
  const kind = st.role === 'va' ? 'pred' : st.role === 'la' ? 'prop' : 'nom';
  box.append(h('div.b-preview', {},
    tile(blk, kind, { palette: true }),
    h('span.b-gloss', {}, composedGloss()),
    h('button.primary.b-add', { type: 'button', onclick: () => insert(blk) }, 'Add')));
}

function renderWords(box) {
  const search = h('input.b-search', { type: 'search', placeholder: 'Search: eat, kutya, lern…', 'aria-label': 'Search words', value: st.query });
  search.addEventListener('input', () => { st.query = search.value; renderWordList(list); });
  const groups = h('div.b-groups.scroll', {}, GROUPS.filter(([g]) => g === 'all' || LEXICON.some((e) => e.group === g)).map(([g, label]) =>
    h('button.b-chip', { type: 'button', 'aria-pressed': String(st.group === g), onclick: () => { st.group = g; render(); } }, label)));
  const list = h('div.b-words');
  box.append(search, groups, list);
  renderWordList(list);
}

function renderWordList(list) {
  clear(list);
  const q = st.query.trim().toLowerCase();
  const words = (e) => [e.root, e.en.v, e.en.n, e.en.adj, e.hu.n, e.hu.inf, e.hu.adj, ...(e.en.syn ?? []), ...(e.hu.stems ?? []), e.concept]
    .filter(Boolean).map((s) => s.toLowerCase());
  // Exact word first, then words starting with the query, then anything containing it.
  const score = (e) => { const ws = words(e); return ws.includes(q) ? 0 : ws.some((s) => s.startsWith(q)) ? 1 : ws.some((s) => s.includes(q)) ? 2 : 9; };
  const rows = LEXICON.filter((e) => (st.group === 'all' || e.group === st.group) && (!q || score(e) < 9))
    .map((e, i) => [e, q ? score(e) : 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([e]) => e);
  for (const e of rows.slice(0, 120)) {
    list.append(tile(e.root, 'root', { palette: true, sub: e.group === 'actions' ? e.en.v : (e.en.adj ?? e.en.n), title: `${e.concept} · ${e.hu.n ?? ''}` }));
  }
  if (rows.length > 120) list.append(h('p.note', {}, `${rows.length - 120} more: search to narrow down.`));
  if (!rows.length) list.append(h('p.note', {}, 'No word matches.'));
}

function renderGlue(box) {
  box.append(h('div.b-words', {}, GLUE.map(([raw, sub]) => tile(raw, raw === '.' ? 'dot' : 'struct', { palette: true, sub }))));
  const num = h('input.b-num', { type: 'text', inputmode: 'decimal', placeholder: '21.5', 'aria-label': 'Number' });
  const lit = h('input.b-num', { type: 'text', placeholder: 'Anna', 'aria-label': 'Name or text' });
  box.append(
    h('div.b-inline', {}, num, h('button.ghost', { type: 'button', onclick: () => { if (/^\d+(\.\d+)?$/.test(num.value.trim())) { insert(num.value.trim()); num.value = ''; } } }, 'Add number')),
    h('div.b-inline', {}, lit, h('button.ghost', { type: 'button', onclick: () => { const v = lit.value.replace(/"/g, '').trim(); if (v) { insert(`"${v}"`); lit.value = ''; } } }, 'Add name / text')),
  );
}

// ── tiles and drag ───────────────────────────────────────────────────────────
function tile(raw, kind, { palette = false, index = null, sub = null, title = null } = {}) {
  const el = h(`button.tile.${kind}`, { type: 'button', title: title ?? (palette ? 'Tap to add, or drag into the sentence' : 'Tap to select, drag to move') },
    h('span.tw', {}, raw), sub ? h('span.ts', {}, sub) : null);
  el.dataset.raw = raw;
  if (index !== null) el.dataset.index = String(index);
  if (palette) el.classList.add('pal');
  el.addEventListener('pointerdown', (ev) => startPointer(ev, el, { raw, palette, index }));
  return el;
}

let drag = null;
function startPointer(ev, el, info) {
  if (ev.button !== undefined && ev.button !== 0) return;
  const startX = ev.clientX;
  const startY = ev.clientY;
  // Palette tiles live in scrolling lists: on touch, wait for a press-and-hold before dragging so a swipe still scrolls.
  const holdMs = info.palette && ev.pointerType === 'touch' ? 280 : 0;
  const t0 = performance.now();
  let started = false;
  const onMove = (e) => {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!started) {
      if (Math.hypot(dx, dy) < 8) return;
      if (performance.now() - t0 < holdMs) { cleanup(); return; } // treat as scroll
      started = true;
      beginDrag(el, info, e);
    }
    if (drag) { e.preventDefault(); moveDrag(e); }
  };
  const onUp = (e) => {
    cleanup();
    if (started && drag) endDrag(e);
    else if (!started) tapTile(info);
  };
  const cleanup = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const onCancel = () => { cleanup(); if (drag) cancelDrag(); };
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

function tapTile(info) {
  if (info.palette) { insert(info.raw); return; }
  st.selected = st.selected === info.index ? null : info.index;
  if (st.selected !== null) st.cursor = st.selected + 1;
  render();
}

function beginDrag(el, info, e) {
  const r = el.getBoundingClientRect();
  const ghost = el.cloneNode(true);
  ghost.classList.add('ghost-tile');
  ghost.style.width = `${r.width}px`;
  document.body.append(ghost);
  drag = { info, ghost, el, offX: e.clientX - r.left, offY: e.clientY - r.top, target: null };
  if (!info.palette) el.classList.add('dragging');
  root.classList.add('is-dragging');
  moveDrag(e);
}

function dropIndex(x, y) {
  const strip = root.querySelector('.b-strip');
  const sr = strip.getBoundingClientRect();
  const pad = 40;
  if (x < sr.left - pad || x > sr.right + pad || y < sr.top - pad || y > sr.bottom + pad) return null;
  const tiles = [...strip.querySelectorAll('.tile:not(.dragging)')];
  let best = tiles.length ? Number(tiles[tiles.length - 1].dataset.index) + 1 : 0;
  let bestD = Infinity;
  for (const t of tiles) {
    const r = t.getBoundingClientRect();
    const cy = r.top + r.height / 2;
    const dy = Math.abs(y - cy) * 3; // prefer the same row
    for (const [edgeX, idx] of [[r.left, Number(t.dataset.index)], [r.right, Number(t.dataset.index) + 1]]) {
      const d = Math.abs(x - edgeX) + dy;
      if (d < bestD) { bestD = d; best = idx; }
    }
  }
  return best;
}

function moveDrag(e) {
  drag.ghost.style.transform = `translate(${e.clientX - drag.offX}px, ${e.clientY - drag.offY}px)`;
  drag.target = dropIndex(e.clientX, e.clientY);
  showCaret(drag.target);
  root.querySelector('.b-trash').classList.toggle('hot', drag.target === null && !drag.info.palette);
}

function showCaret(index) {
  const strip = root.querySelector('.b-strip');
  strip.querySelector('.b-caret.drop')?.remove();
  if (index === null) return;
  const caret = h('span.b-caret.drop', { 'aria-hidden': 'true' });
  const before = strip.querySelector(`.tile[data-index="${index}"]`);
  if (before) strip.insertBefore(caret, before);
  else strip.append(caret);
}

function endDrag() {
  const { info, target } = drag;
  cancelDrag();
  if (info.palette) {
    if (target === null) return;
    st.cursor = target;
    insert(info.raw);
    st.cursor = null;
    render();
  } else if (target === null) {
    removeAt(info.index);
  } else {
    move(info.index, target);
  }
}

function cancelDrag() {
  drag?.ghost.remove();
  drag?.el.classList.remove('dragging');
  root?.classList.remove('is-dragging');
  root?.querySelector('.b-caret.drop')?.remove();
  root?.querySelector('.b-trash')?.classList.remove('hot');
  drag = null;
}

// ── strip ────────────────────────────────────────────────────────────────────
function renderStrip(box) {
  const text = api.getText();
  const toks = tokens(text);
  const strip = h('div.b-strip', { 'aria-label': 'Sentence' });
  if (!toks) {
    strip.append(h('p.note.warn', {}, 'The text has a spelling error, so it can’t be shown as tiles. New tiles are added at the end.'));
  } else if (!toks.length) {
    strip.append(h('p.note.b-empty', {}, 'Tap tiles below to build a sentence, e.g. Action → a word → Object → a word → “.”'));
  } else {
    if (st.cursor !== null && st.cursor > toks.length) st.cursor = null;
    toks.forEach((t, i) => {
      if (st.cursor === i) strip.append(h('span.b-caret', { 'aria-hidden': 'true' }));
      const el = tile(t.raw, t.kind, { index: i });
      if (st.selected === i) el.classList.add('selected');
      strip.append(el);
    });
    if (st.cursor === null || st.cursor >= toks.length) strip.append(h('span.b-caret', { 'aria-hidden': 'true' }));
  }
  const sel = st.selected;
  const tools = h('div.b-tools', {},
    sel !== null && toks?.[sel] ? h('button.ghost', { type: 'button', onclick: () => removeAt(sel) }, `Remove “${toks[sel].raw}”`) : null,
    h('button.ghost', { type: 'button', disabled: !st.history.length || null, onclick: () => { const prev = st.history.pop(); st.selected = null; st.cursor = null; api.setText(prev ?? ''); } }, 'Undo'),
    h('button.ghost', { type: 'button', disabled: !text.trim() || null, onclick: () => { st.selected = null; commit([], null); } }, 'Clear'),
    ttsSupported ? h('button.primary', { type: 'button', disabled: !text.trim() || null, onclick: () => speak(text, 'sema') }, 'Speak') : null,
    h('span.b-trash', {}, 'Drag a tile out of the sentence to remove it'));
  box.append(strip, livePreview(text), tools);
}

/** One-line live meaning under the strip, so a phone user sees the result without scrolling. */
function livePreview(text) {
  if (!text.trim()) return null;
  try {
    const ast = parse(text);
    return h('div.b-live', {}, h('span', {}, translateAst(ast, 'en')), h('span.muted', {}, translateAst(ast, 'hu')));
  } catch (e) {
    return h('div.b-live.bad', {}, `Not a full sentence yet: ${e.message}`);
  }
}

// ── public ───────────────────────────────────────────────────────────────────
export function render() {
  if (!root || drag) return;
  clear(root);
  renderStrip(root);
  const tabs = h('div.b-tabs', { role: 'tablist', 'aria-label': 'Tile palette' }, [['blocks', 'Blocks'], ['words', 'Words'], ['glue', 'Glue · 123']].map(([id, label]) =>
    h('button', { type: 'button', role: 'tab', 'aria-selected': String(st.tab === id), onclick: () => { st.tab = id; render(); } }, label)));
  const panel = h('div.b-panel');
  if (st.tab === 'blocks') renderComposer(panel);
  else if (st.tab === 'words') renderWords(panel);
  else renderGlue(panel);
  root.append(tabs, panel);
}

/** @param {HTMLElement} el @param {{getText: () => string, setText: (t: string) => void}} hooks */
export function mountBuilder(el, hooks) {
  root = el;
  api = hooks;
  render();
}
