// AST -> language-neutral "meaning" tree consumed by the EN/HU renderers.
//
// It is close to the JSON frame, but keeps phrase order and value kinds (root/num/lit)
// so renderers never have to guess whether "stop" was a root or a literal.
//
//   Sentence  { question: null|'yes_no'|'wh', body: Expr }
//   Expr      { kind: 'and'|'or', items: Expr[] } | { kind: 'if', condition, then } | Clause
//   Clause    { kind: 'clause', pred: Pred, subject: NP | {implicit}, args: NP[], manners: Manner[] }
//   Pred      { neg, tense, aspect, mood, value: Val, that: Expr|null }      tense/aspect/mood use frame names
//   NP        { case, det, qty, cls, value: Val, of: NP|null, which: Expr|null }   det/qty/cls use frame names
//   Manner    { neg, value: Val }
//   Val       { parts: [{kind, value}] } | { logic: 'and'|'or', items: Val[] }

import { DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS } from '../data/modifiers.js';
import { hasWh } from '../core/parser.js';

function val(coord) {
  // JSON values and references (v2.0) render like literals.
  const one = (c) => ({ parts: c.parts.map((p) => ({ kind: p.kind === 'json' || p.kind === 'ref' ? 'lit' : p.kind, value: p.value })) });
  if (coord.items.length === 1) return one(coord.items[0]);
  // ce binds tighter than jo
  const groups = [[coord.items[0]]];
  coord.ops.forEach((op, k) => (op === 'jo' ? groups.push([coord.items[k + 1]]) : groups[groups.length - 1].push(coord.items[k + 1])));
  const and = (g) => (g.length === 1 ? one(g[0]) : { logic: 'and', items: g.map(one) });
  return groups.length === 1 ? and(groups[0]) : { logic: 'or', items: groups.map(and) };
}

function np(phrase) {
  const b = phrase.block;
  return {
    case: b.case,
    det: b.det ? DETERMINERS[b.det].name : null,
    qty: b.qty ? QUANTITIES[b.qty].name : null,
    cls: CLASSIFIERS[b.cls].name,
    value: val(phrase.coord),
    of: null,
    which: phrase.sub ? expr(phrase.sub) : null,
  };
}

function clause(c) {
  const out = { kind: 'clause', pred: null, subject: { implicit: c.implicitSubject }, args: [], manners: [] };
  let pendingOf = null;
  for (const p of c.phrases) {
    const b = p.block;
    if (b.kind === 'pred') {
      out.pred = {
        neg: b.neg,
        tense: b.tense ? TENSES[b.tense].name : 'present',
        aspect: b.aspect ? ASPECTS[b.aspect].name : null,
        mood: b.mood ? MOODS[b.mood].name : null,
        value: val(p.coord),
        that: p.sub ? expr(p.sub) : null,
      };
    } else if (b.kind === 'prop') {
      out.manners.push({ neg: b.neg, value: val(p.coord) });
    } else {
      const n = np(p);
      if (pendingOf) { n.of = pendingOf; pendingOf = null; }
      if (b.case === 'di') { pendingOf = n; continue; }
      if (b.case === 'su') out.subject = n;
      else out.args.push(n);
    }
  }
  return out;
}

export function expr(node) {
  switch (node.type) {
    case 'Clause': return clause(node);
    case 'Group': return expr(node.body);
    case 'And': return { kind: 'and', items: node.items.map(expr) };
    case 'Or': return { kind: 'or', items: node.items.map(expr) };
    case 'Conditional': return { kind: 'if', condition: expr(node.condition), then: expr(node.then) };
    default: throw new Error(`meaning: unexpected node ${node.type}`);
  }
}

/** @param {object} sentence AST Sentence node */
export function toMeaning(sentence) {
  return {
    question: sentence.question ? 'yes_no' : hasWh(sentence.body) ? 'wh' : null,
    body: expr(sentence.body),
  };
}

/** The head part of a simple Val (last part), or null for coordinated values. */
export function headPart(v) {
  return v.parts ? v.parts[v.parts.length - 1] : null;
}

/** First clause of an expression (used for sentence punctuation decisions). */
export function firstClause(e) {
  if (e.kind === 'clause') return e;
  if (e.kind === 'if') return firstClause(e.then);
  return firstClause(e.items[0]);
}
