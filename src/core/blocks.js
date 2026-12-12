// Module 2 (spec §10.2): classifyBlock(raw) -> ParsedBlock
//
// ParsedBlock is one of
//   { kind: 'pred', raw, neg, tense, aspect, mood }       [ru] [na|pa|fu] [go|ja] [li|de] va
//   { kind: 'prop', raw, neg }                             [ru] la
//   { kind: 'nom',  raw, case, det, qty, cls }             case [da|nu|ku] [mo|to] ka|pe|sa|lo
// Values are the raw CV syllables (e.g. tense: 'pa'); null when the slot is empty.

import { SemaError } from './errors.js';
import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS, NEG, PRED_ANCHOR, PROP_ANCHOR } from '../data/modifiers.js';

export function syllables(raw) {
  const out = [];
  for (let i = 0; i < raw.length; i += 2) out.push(raw.slice(i, i + 2));
  return out;
}

/** Consume optional slots in order; every syllable must land in exactly one slot. */
function fillSlots(syls, slots, raw, label) {
  const values = {};
  let i = 0;
  for (const slot of slots) {
    if (i < syls.length && syls[i] in slot.options) values[slot.name] = syls[i++];
    else if (slot.required) {
      const want = Object.keys(slot.options).join('|');
      throw new SemaError(`${label} block "${raw}" is missing its ${slot.name} (${want})${i < syls.length ? `; found "${syls[i]}"` : ''}`);
    } else values[slot.name] = null;
  }
  if (i < syls.length) {
    throw new SemaError(`${label} block "${raw}" has "${syls[i]}" out of order or duplicated (expected order: ${slots.map((s) => s.name).join(' → ')})`);
  }
  return values;
}

const set = (...keys) => Object.fromEntries(keys.map((k) => [k, true]));

/** @param {string} raw @returns {object} ParsedBlock */
export function classifyBlock(raw) {
  const syls = syllables(raw);
  const last = syls[syls.length - 1];

  if (last === PRED_ANCHOR) {
    const v = fillSlots(syls, [
      { name: 'neg', options: set(NEG) },
      { name: 'tense', options: TENSES },
      { name: 'aspect', options: ASPECTS },
      { name: 'mood', options: MOODS },
      { name: 'anchor', options: set(PRED_ANCHOR), required: true },
    ], raw, 'Predicate');
    return { kind: 'pred', raw, neg: v.neg === NEG, tense: v.tense, aspect: v.aspect, mood: v.mood };
  }

  if (last === PROP_ANCHOR) {
    const v = fillSlots(syls, [
      { name: 'neg', options: set(NEG) },
      { name: 'anchor', options: set(PROP_ANCHOR), required: true },
    ], raw, 'Property');
    return { kind: 'prop', raw, neg: v.neg === NEG };
  }

  if (syls[0] in CASES) {
    const v = fillSlots(syls, [
      { name: 'case', options: CASES, required: true },
      { name: 'det', options: DETERMINERS },
      { name: 'qty', options: QUANTITIES },
      { name: 'classifier', options: CLASSIFIERS, required: true },
    ], raw, 'Nominal');
    return { kind: 'nom', raw, case: v.case, det: v.det, qty: v.qty, cls: v.classifier };
  }

  throw new SemaError(`"${raw}" is not a valid block: a block must end in "va" (predicate) or "la" (property), or start with a case marker (su te ga fo ni vi di)`);
}

/** Inverse of classifyBlock. */
export function blockToString(b) {
  if (b.kind === 'pred') return [b.neg ? NEG : '', b.tense ?? '', b.aspect ?? '', b.mood ?? '', PRED_ANCHOR].join('');
  if (b.kind === 'prop') return (b.neg ? NEG : '') + PROP_ANCHOR;
  return [b.case, b.det ?? '', b.qty ?? '', b.cls].join('');
}
