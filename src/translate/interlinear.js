// AST -> interlinear gloss: one item per surface token, with EN and HU labels.
// Item = { sema, kind, en, hu }   kind: 'pred'|'nom'|'prop'|'struct'|'root'|'value'|'dot'

import { lookupRoot } from '../data/lexicon.js';
import { blockToString } from '../core/blocks.js';
import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS, STRUCTURAL } from '../data/modifiers.js';
import { digitsToSpoken } from '../data/digits.js';

export function blockGloss(b) {
  if (b.kind === 'pred') {
    const en = [b.neg && 'NOT', b.tense && TENSES[b.tense].label, b.aspect && ASPECTS[b.aspect].label, b.mood && MOODS[b.mood].label, 'VERB'];
    const hu = [b.neg && 'NEM', b.tense && TENSES[b.tense].hu, b.aspect && ASPECTS[b.aspect].hu, b.mood && MOODS[b.mood].hu, 'IGE'];
    return { en: en.filter(Boolean).join('.'), hu: hu.filter(Boolean).join('.') };
  }
  if (b.kind === 'prop') return { en: b.neg ? 'NOT.MANNER' : 'MANNER', hu: b.neg ? 'NEM.MÓD' : 'MÓD' };
  const en = [CASES[b.case].en, b.det && DETERMINERS[b.det].label, b.qty && QUANTITIES[b.qty].label, CLASSIFIERS[b.cls].label];
  const hu = [CASES[b.case].hu, b.det && DETERMINERS[b.det].hu, b.qty && QUANTITIES[b.qty].hu, CLASSIFIERS[b.cls].hu.toUpperCase()];
  return { en: en.filter(Boolean).join('.'), hu: hu.filter(Boolean).join('.') };
}

function partGloss(p, asVerb) {
  if (p.kind === 'lit') return { sema: p.spoken ? `we ${p.value} ze` : `"${p.value}"`, kind: 'value', en: `"${p.value}"`, hu: `"${p.value}"` };
  if (p.kind === 'json' || p.kind === 'ref') return { sema: p.value, kind: 'value', en: p.value, hu: p.value };
  if (p.kind === 'num') return { sema: p.spoken ? digitsToSpoken(p.value) : p.value, kind: 'value', en: p.value, hu: p.value.replace('.', ',') };
  const e = lookupRoot(p.value);
  if (!e) return { sema: p.value, kind: 'root', en: `‹${p.value}›`, hu: `‹${p.value}›`, unknown: true };
  return {
    sema: p.value, kind: 'root',
    en: asVerb ? (e.en.v ?? e.en.n) : e.en.n,
    hu: asVerb ? (e.hu.inf ?? e.hu.n) : e.hu.n,
  };
}

const struct = (w) => ({ sema: w, kind: 'struct', en: STRUCTURAL[w].en, hu: STRUCTURAL[w].hu });

function walk(n, out) {
  switch (n.type) {
    case 'Text': n.sentences.forEach((s) => walk(s, out)); break;
    case 'Sentence':
      if (n.question) out.push(struct('ku'));
      walk(n.body, out);
      out.push({ sema: '.', kind: 'dot', en: '.', hu: '.' });
      break;
    case 'Or': case 'And':
      n.items.forEach((x, k) => { if (k) out.push(struct(n.type === 'Or' ? 'jo' : 'ce')); walk(x, out); });
      break;
    case 'Group': out.push(struct('zo')); walk(n.body, out); out.push(struct('ze')); break;
    case 'Conditional': out.push(struct('hi')); walk(n.condition, out); out.push(struct('ze')); walk(n.then, out); break;
    case 'Clause': n.phrases.forEach((p) => walk(p, out)); break;
    case 'Phrase': {
      out.push({ sema: blockToString(n.block), kind: n.block.kind, ...blockGloss(n.block) });
      n.coord.items.forEach((c, k) => {
        if (k) out.push(struct(n.coord.ops[k - 1]));
        c.parts.forEach((p) => out.push(partGloss(p, n.block.kind === 'pred')));
      });
      if (n.sub) { out.push(struct('ke')); walk(n.sub, out); out.push(struct('ze')); }
      break;
    }
    default: break;
  }
}

/** @param {object} ast Text node @returns {Array<{sema, kind, en, hu}>} */
export function interlinear(ast) {
  const out = [];
  walk(ast, out);
  return out;
}
