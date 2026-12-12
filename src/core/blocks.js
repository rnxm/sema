// Module 2 (spec §10.2): classifyBlock(raw) -> ParsedBlock
//
// ParsedBlock is one of
//   { kind: 'pred', raw, neg, tense, aspect, mood }       [ru] [na|pa|fu] [go|ja] [li|de] va
//   { kind: 'prop', raw, neg }                             [ru] la
//   { kind: 'nom',  raw, case, det, qty, cls }             case [da|nu|ku] [mo|to] ka|pe|sa|lo
// Values are the raw CV syllables (e.g. tense: 'pa'); null when the slot is empty.
// The modifiers inside a block may come in any order; `raw` is always the canonical spelling above.

import { SemaError } from './errors.js';
import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS, NEG, PRED_ANCHOR, PROP_ANCHOR } from '../data/modifiers.js';

export function syllables(raw) {
  const out = [];
  for (let i = 0; i < raw.length; i += 2) out.push(raw.slice(i, i + 2));
  return out;
}

const set = (...keys) => Object.fromEntries(keys.map((k) => [k, true]));

const PRED_SLOTS = [
  { name: 'neg', options: set(NEG) },
  { name: 'tense', options: TENSES },
  { name: 'aspect', options: ASPECTS },
  { name: 'mood', options: MOODS },
  { name: 'anchor', options: set(PRED_ANCHOR), required: true },
];
const PROP_SLOTS = [
  { name: 'neg', options: set(NEG) },
  { name: 'anchor', options: set(PROP_ANCHOR), required: true },
];
const NOM_SLOTS = [
  { name: 'case', options: CASES, required: true },
  { name: 'det', options: DETERMINERS },
  { name: 'qty', options: QUANTITIES },
  { name: 'classifier', options: CLASSIFIERS, required: true },
];

/**
 * Put every syllable in its slot. Order inside a block is free (decision 2026-12-12):
 * within one block kind the slot inventories are disjoint, so the slot of a syllable
 * never depends on its position. Each slot may be filled at most once.
 */
function fillSlots(syls, slots, raw, label) {
  const values = Object.fromEntries(slots.map((sl) => [sl.name, null]));
  for (const syl of syls) {
    const slot = slots.find((sl) => syl in sl.options);
    if (!slot) {
      throw new SemaError(`${label} block "${raw}" cannot contain "${syl}" (allowed: ${slots.flatMap((sl) => Object.keys(sl.options)).join(' ')})`);
    }
    if (values[slot.name] !== null) {
      throw new SemaError(`${label} block "${raw}" has two ${slot.name} markers ("${values[slot.name]}" and "${syl}")`);
    }
    values[slot.name] = syl;
  }
  for (const sl of slots) {
    if (sl.required && values[sl.name] === null) {
      throw new SemaError(`${label} block "${raw}" is missing its ${sl.name} (${Object.keys(sl.options).join('|')})`);
    }
  }
  return values;
}

/**
 * @param {string} raw @returns {object} ParsedBlock
 * `raw` in the result is the canonical spelling, so parse(serialize(ast)) still deep-equals ast.
 */
export function classifyBlock(raw) {
  const syls = syllables(raw);
  let b;
  if (syls.includes(PRED_ANCHOR)) {
    const v = fillSlots(syls, PRED_SLOTS, raw, 'Predicate');
    b = { kind: 'pred', neg: v.neg === NEG, tense: v.tense, aspect: v.aspect, mood: v.mood };
  } else if (syls.includes(PROP_ANCHOR)) {
    const v = fillSlots(syls, PROP_SLOTS, raw, 'Property');
    b = { kind: 'prop', neg: v.neg === NEG };
  } else if (syls.some((x) => x in CASES)) {
    const v = fillSlots(syls, NOM_SLOTS, raw, 'Nominal');
    b = { kind: 'nom', case: v.case, det: v.det, qty: v.qty, cls: v.classifier };
  } else {
    throw new SemaError(`"${raw}" is not a valid block: a block needs "va" (predicate), "la" (property) or a case marker (su te ga fo ni vi di)`);
  }
  return { kind: b.kind, raw: blockToString(b), ...b };
}

/** Inverse of classifyBlock. */
export function blockToString(b) {
  if (b.kind === 'pred') return [b.neg ? NEG : '', b.tense ?? '', b.aspect ?? '', b.mood ?? '', PRED_ANCHOR].join('');
  if (b.kind === 'prop') return (b.neg ? NEG : '') + PROP_ANCHOR;
  return [b.case, b.det ?? '', b.qty ?? '', b.cls].join('');
}
