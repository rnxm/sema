// Meaning tree (see ../meaning.js) -> SEMA text. The inverse of toMeaning, used by EN/HU -> SEMA.

import { DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS } from '../../data/modifiers.js';

const code = (table, name) => (name ? Object.keys(table).find((k) => table[k].name === name) ?? '' : '');

function valText(v) {
  if (v.logic) {
    // ce binds tighter than jo, so an "or" inside an "and" cannot be expressed inside one phrase;
    // analyzers never produce that, we just flatten.
    return v.items.map(valText).join(v.logic === 'and' ? ' ce ' : ' jo ');
  }
  return v.parts.map((p) => (p.kind === 'lit' ? `"${p.value}"` : p.value)).join(' ');
}

function npText(np) {
  const out = [];
  if (np.of) out.push(npText({ ...np.of, case: 'di' }));
  out.push(`${np.case}${code(DETERMINERS, np.det)}${code(QUANTITIES, np.qty)}${code(CLASSIFIERS, np.cls)} ${valText(np.value)}`);
  if (np.which) out.push(`ke ${exprText(np.which)} ze`);
  return out.join(' ');
}

function predText(p) {
  const block = `${p.neg ? 'ru' : ''}${p.tense === 'present' ? '' : code(TENSES, p.tense)}${code(ASPECTS, p.aspect)}${code(MOODS, p.mood)}va`;
  return `${block} ${valText(p.value)}${p.that ? ` ke ${exprText(p.that)} ze` : ''}`;
}

function clauseText(c) {
  const parts = [];
  if (!c.subject.implicit) parts.push(npText(c.subject));
  parts.push(predText(c.pred));
  const order = ['te', 'ga', 'fo', 'ni', 'vi'];
  const args = [...c.args].sort((a, b) => order.indexOf(a.case) - order.indexOf(b.case));
  parts.push(...args.map(npText));
  parts.push(...c.manners.map((m) => `${m.neg ? 'ru' : ''}la ${valText(m.value)}`));
  return parts.join(' ');
}

function unitText(e, parentKind) {
  const t = exprText(e);
  // Wrap when precedence would otherwise change the meaning, or when a conditional needs one unit.
  const needsGroup = (parentKind === 'and' && e.kind === 'or') || (parentKind === 'if' && (e.kind === 'and' || e.kind === 'or'))
    || (parentKind !== 'if' && parentKind && e.kind === 'if');
  return needsGroup ? `zo ${t} ze` : t;
}

export function exprText(e) {
  switch (e.kind) {
    case 'clause': return clauseText(e);
    case 'and': return e.items.map((x) => unitText(x, 'and')).join(' ce ');
    case 'or': return e.items.map((x) => unitText(x, 'or')).join(' jo ');
    case 'if': return `hi ${exprText(e.condition)} ze ${unitText(e.then, 'if')}`;
    default: throw new Error(`emit: unexpected ${e.kind}`);
  }
}

/** @param {{question, body}} meaning @returns {string} SEMA sentence */
export function emitSema(meaning) {
  return `${meaning.question === 'yes_no' ? 'ku ' : ''}${exprText(meaning.body)} .`;
}
