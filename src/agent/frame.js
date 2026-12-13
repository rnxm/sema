// Agent frame (v2.0): a sparse, typed JSON frame for AI agents. Built from the same AST as the
// v1.6 execution frame (src/core/frame.js), but
//   - leaves out nulls, false and defaults (present tense, implicit subject, the default classifier);
//   - writes roots as their SEMA-wire words ("machine", not "makin");
//   - types values: numbers are JSON numbers, embedded JSON is parsed, literals and refs are strings;
//   - writes a one-part value as a scalar, "task 42" as {"task": 42}, other compounds as one string.
// Shape (spec §11.4, schema in ./schema.js):
//   Clause  { action, neg?, tense?, aspect?, mood?, subject?, object?, to?, from?, at?, with_tool?, manner?, that?, question? }
//   Logic   { and: Frame[] } | { or: Frame[] } | { if: Frame, then: Frame }
//   Several sentences -> Frame[]

import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS } from '../data/modifiers.js';
import { WIRE_WORDS, WIRE_COMPARE } from '../data/wire.js';
import { defaultClass, hasWh } from '../core/parser.js';

const COMPARE_OF_ROOT = new Map(Object.entries(WIRE_COMPARE).map(([w, r]) => [r, w]));

function word(p) {
  if (p.kind === 'root') return p.open ? p.value : WIRE_WORDS[p.value] ?? COMPARE_OF_ROOT.get(p.value) ?? p.value;
  if (p.kind === 'num') return Number(p.value);
  if (p.kind === 'json') return JSON.parse(p.value);
  return p.value; // lit, ref
}

function compoundValue(parts) {
  if (parts.length === 1) return word(parts[0]);
  const mods = parts.slice(0, -1);
  const head = parts[parts.length - 1];
  if (head.kind !== 'root' && mods.every((m) => m.kind === 'root')) return { [mods.map(word).join(' ')]: word(head) };
  return parts.map((p) => (p.kind === 'json' ? p.value : String(word(p)))).join(' ');
}

function coordValue(coord) {
  const vals = coord.items.map((c) => compoundValue(c.parts));
  if (vals.length === 1) return vals[0];
  // ce binds tighter than jo
  const groups = [[vals[0]]];
  coord.ops.forEach((op, k) => (op === 'jo' ? groups.push([vals[k + 1]]) : groups[groups.length - 1].push(vals[k + 1])));
  const and = (g) => (g.length === 1 ? g[0] : { and: g });
  return groups.length === 1 ? and(groups[0]) : { or: groups.map(and) };
}

function nominal(p) {
  const b = p.block;
  const is = coordValue(p.coord);
  const extra = {};
  if (b.det) extra.det = DETERMINERS[b.det].name;
  if (b.qty) extra.qty = QUANTITIES[b.qty].name;
  const head = p.coord.items[p.coord.items.length - 1].parts;
  if (b.cls !== defaultClass(head)) extra.class = CLASSIFIERS[b.cls].name;
  if (p.sub) extra.which = expr(p.sub, null);
  return Object.keys(extra).length ? { is, ...extra } : is;
}

function put(f, slot, v) {
  if (!(slot in f)) f[slot] = v;
  else if (Array.isArray(f[slot]) && f[slot].multi) f[slot].push(v);
  else { const arr = [f[slot], v]; Object.defineProperty(arr, 'multi', { value: true }); f[slot] = arr; }
}

function clause(c, question) {
  const f = {};
  let pendingOf;
  for (const p of c.phrases) {
    const b = p.block;
    if (b.kind === 'pred') {
      f.action = coordValue(p.coord);
      if (b.neg) f.neg = true;
      if (b.tense && b.tense !== 'na') f.tense = TENSES[b.tense].name;
      if (b.aspect) f.aspect = ASPECTS[b.aspect].name;
      if (b.mood) f.mood = MOODS[b.mood].name;
      if (p.sub) f.that = expr(p.sub, null);
    } else if (b.kind === 'prop') {
      const v = coordValue(p.coord);
      put(f, 'manner', b.neg ? { not: v } : v);
    } else {
      let n = nominal(p);
      if (pendingOf !== undefined) { n = typeof n === 'object' && n !== null && 'is' in n ? { ...n, of: pendingOf } : { is: n, of: pendingOf }; pendingOf = undefined; }
      if (b.case === 'di') { pendingOf = n; continue; }
      put(f, CASES[b.case].frame, n);
    }
  }
  if (question) f.question = question;
  // Put action first for readability.
  const { action, ...rest } = f;
  return { action, ...rest };
}

function expr(n, question) {
  switch (n.type) {
    case 'Clause': return clause(n, question);
    case 'Group': return expr(n.body, question);
    case 'And': return { and: n.items.map((x) => expr(x, question)) };
    case 'Or': return { or: n.items.map((x) => expr(x, question)) };
    case 'Conditional': return { if: expr(n.condition, null), then: expr(n.then, question) };
    default: throw new Error(`agent frame: unexpected node ${n.type}`);
  }
}

/** @param {object} ast Text or Sentence @returns {object | object[]} */
export function toAgentFrame(ast) {
  const one = (s) => expr(s.body, s.question ? 'yes_no' : hasWh(s.body) ? 'wh' : null);
  if (ast.type === 'Sentence') return one(ast);
  const frames = ast.sentences.map(one);
  return frames.length === 1 ? frames[0] : frames;
}
