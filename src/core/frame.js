// Module 5 (spec §10.2): toJson(ast) -> ExecutionFrame (spec §5).
//
// Single-clause sentences produce exactly the spec's frame shape. The spec leaves some
// cases undefined; our choices (see docs/decisions.md):
//   - ce / jo / hi between clauses   -> { logic: 'and' | 'or' | 'if', items | condition+then }
//   - zo … ze groups                 -> the inner frame (grouping is already in the tree shape)
//   - repeated case (two ni phrases) -> that slot becomes an array
//   - di possessor                   -> nested as `of` on the nominal it modifies
//   - relative clause (noun ke … ze) -> nested as `which` on that nominal
//   - intra-phrase ce/jo             -> `is` becomes { logic, items: [{head, modifiers}] }
//   - Text with several sentences    -> array of frames

import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS } from '../data/modifiers.js';
import { hasWh } from './parser.js';

function compoundValue(c) {
  const vals = c.parts.map((p) => p.value);
  return { head: vals[vals.length - 1], modifiers: vals.slice(0, -1) };
}

/** Coord -> {head, modifiers} or {logic, items}. ce binds tighter than jo. */
function coordValue(coord) {
  if (coord.items.length === 1) return compoundValue(coord.items[0]);
  const orGroups = [[coord.items[0]]];
  coord.ops.forEach((op, k) => {
    if (op === 'jo') orGroups.push([coord.items[k + 1]]);
    else orGroups[orGroups.length - 1].push(coord.items[k + 1]);
  });
  const andify = (g) => (g.length === 1 ? compoundValue(g[0]) : { logic: 'and', items: g.map(compoundValue) });
  return orGroups.length === 1 ? andify(orGroups[0]) : { logic: 'or', items: orGroups.map(andify) };
}

function nominal(phrase) {
  const b = phrase.block;
  const out = {
    case: b.case,
    det: b.det ? DETERMINERS[b.det].name : null,
    qty: b.qty ? QUANTITIES[b.qty].name : null,
    class: CLASSIFIERS[b.cls].name,
    is: coordValue(phrase.coord),
  };
  if (phrase.sub) out.which = exprFrame(phrase.sub, null);
  return out;
}

function emptyFrame() {
  return {
    action: null, neg: false, tense: 'present', aspect: null, mood: null,
    subject: null, object: null, to: null, from: null, at: null, with_tool: null,
    manner: null, that: null, which: null, of: null, question: null,
  };
}

function put(frame, slot, value) {
  if (frame[slot] === null) frame[slot] = value;
  else if (Array.isArray(frame[slot])) frame[slot].push(value);
  else frame[slot] = [frame[slot], value];
}

function clauseFrame(clause, question) {
  const f = emptyFrame();
  let pendingOf = null;
  for (const p of clause.phrases) {
    const b = p.block;
    if (b.kind === 'pred') {
      f.action = coordValue(p.coord);
      f.neg = b.neg;
      f.tense = b.tense ? TENSES[b.tense].name : 'present';
      f.aspect = b.aspect ? ASPECTS[b.aspect].name : null;
      f.mood = b.mood ? MOODS[b.mood].name : null;
      if (p.sub) f.that = exprFrame(p.sub, null);
    } else if (b.kind === 'prop') {
      const v = coordValue(p.coord);
      put(f, 'manner', v.head !== undefined && v.modifiers.length === 0 ? { head: v.head, neg: b.neg } : { ...v, neg: b.neg });
    } else {
      const n = nominal(p);
      if (pendingOf) { n.of = pendingOf; pendingOf = null; }
      if (b.case === 'di') { pendingOf = n; continue; }
      put(f, CASES[b.case].frame, n);
    }
  }
  if (f.subject === null) f.subject = { implicit: clause.implicitSubject };
  f.question = question;
  return f;
}

/** @param {object} node Expr node  @param {null|'yes_no'|'wh'} question */
export function exprFrame(node, question) {
  switch (node.type) {
    case 'Clause': return clauseFrame(node, question);
    case 'Group': return exprFrame(node.body, question);
    case 'And': return { logic: 'and', items: node.items.map((n) => exprFrame(n, question)) };
    case 'Or': return { logic: 'or', items: node.items.map((n) => exprFrame(n, question)) };
    case 'Conditional': return { logic: 'if', condition: exprFrame(node.condition, null), then: exprFrame(node.then, question) };
    default: throw new Error(`toJson: unexpected node ${node.type}`);
  }
}

export function sentenceFrame(sentence) {
  const question = sentence.question ? 'yes_no' : hasWh(sentence.body) ? 'wh' : null;
  return exprFrame(sentence.body, question);
}

/** @param {object} ast Text or Sentence  @returns {object | object[]} */
export function toJson(ast) {
  if (ast.type === 'Sentence') return sentenceFrame(ast);
  const frames = ast.sentences.map(sentenceFrame);
  return frames.length === 1 ? frames[0] : frames;
}
