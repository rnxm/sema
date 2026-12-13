// Module 4 (spec §10.2): serialize(ast) -> canonical SEMA text.
// Invariant (checked by roundTrip and the test suite): parse(serialize(ast)) deep-equals ast.

import { blockToString } from './blocks.js';
import { digitsToSpoken } from '../data/digits.js';
import { parse } from './parser.js';

function part(p) {
  if (p.kind === 'lit') return p.spoken ? `we ${p.value} ze` : `"${p.value}"`;
  if (p.kind === 'num') return p.spoken ? digitsToSpoken(p.value) : p.value;
  return p.value; // root, json, ref
}

function node(n) {
  switch (n.type) {
    case 'Text': return n.sentences.map(node).join(' ');
    case 'Sentence': return `${n.question ? 'ku ' : ''}${node(n.body)} .`;
    case 'Or': return n.items.map(node).join(' jo ');
    case 'And': return n.items.map(node).join(' ce ');
    case 'Group': return `zo ${node(n.body)} ze`;
    case 'Conditional': return `hi ${node(n.condition)} ze ${node(n.then)}`;
    case 'Clause': return n.phrases.map(node).join(' ');
    case 'Phrase': return [blockToString(n.block), node(n.coord), n.sub ? `ke ${node(n.sub)} ze` : ''].filter(Boolean).join(' ');
    case 'Coord': return n.items.map((c, k) => (k === 0 ? node(c) : `${n.ops[k - 1]} ${node(c)}`)).join(' ');
    case 'Compound': return n.parts.map(part).join(' ');
    default: throw new Error(`serialize: unknown node type ${n.type}`);
  }
}

/** @param {object} ast any AST node (usually Text) @returns {string} */
export function serialize(ast) {
  return node(ast);
}

/** Structural deep equality for plain JSON-like values. */
export function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEqual(a[k], b[k]));
}

/** @returns {{ok: boolean, text: string}} */
export function roundTrip(ast) {
  const text = serialize(ast);
  try {
    return { ok: deepEqual(parse(text), ast), text };
  } catch {
    return { ok: false, text };
  }
}
