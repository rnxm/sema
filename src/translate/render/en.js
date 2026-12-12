// Meaning tree -> literal English. Goal: understandable, not idiomatic.
// Every helper is small and pure so an agent can tweak one rule without touching the rest.

import { lookupRoot, COMPOUNDS } from '../../data/lexicon.js';
import { headPart, firstClause } from '../meaning.js';

const PREP = { te: '', ga: 'to', fo: 'from', ni: 'at', vi: 'with', di: 'of' };

// ── word-level morphology ────────────────────────────────────────────────────
const IRREGULAR_PLURAL = { person: 'people', human: 'humans', I: 'we', it: 'they' };

export function plural(noun) {
  if (IRREGULAR_PLURAL[noun]) return IRREGULAR_PLURAL[noun];
  if (/(s|sh|ch|x|z)$/.test(noun)) return noun + 'es';
  if (/[^aeiou]y$/.test(noun)) return noun.slice(0, -1) + 'ies';
  return noun + 's';
}

function onFirstWord(phrase, fn) {
  const [first, ...rest] = phrase.split(' ');
  return [fn(first), ...rest].join(' ');
}

export function thirdPerson(verb) {
  return onFirstWord(verb, (w) => {
    if (w === 'be') return 'is';
    if (w === 'have') return 'has';
    if (/(s|sh|ch|x|z|o)$/.test(w)) return w + 'es';
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
    return w + 's';
  });
}

export function ing(verb) {
  return onFirstWord(verb, (w) => {
    if (w === 'be') return 'being';
    if (/ie$/.test(w)) return w.slice(0, -2) + 'ying';
    if (/[^e]e$/.test(w)) return w.slice(0, -1) + 'ing';
    if (/^[^aeiou]*[aeiou][bdgmnpt]$/.test(w)) return w + w.slice(-1) + 'ing'; // stop -> stopping
    return w + 'ing';
  });
}

const BE = { 1: { present: 'am', past: 'was' }, 2: { present: 'are', past: 'were' }, 3: { present: 'is', past: 'was' }, pl: { present: 'are', past: 'were' } };

// ── noun phrases ─────────────────────────────────────────────────────────────
function rootWord(root, form = 'n') {
  const e = lookupRoot(root);
  if (!e) return `‹${root}›`;
  return e.en[form] ?? e.en.n ?? e.en.v ?? root;
}

function partText(p) {
  if (p.kind === 'lit') return `"${p.value}"`;
  if (p.kind === 'num') return p.value;
  return rootWord(p.value);
}

function compoundText(parts, { pluralize }) {
  const roots = parts.map((p) => p.value).join(' ');
  const known = COMPOUNDS.find((c) => c.roots.join(' ') === roots);
  if (known) return known.en;
  const head = parts[parts.length - 1];
  const mods = parts.slice(0, -1);
  if (head.kind === 'num' && mods.length && mods.every((m) => m.kind === 'root')) {
    return `${mods.map(partText).join(' ')} ${head.value}`; // kamer 3 -> room 3
  }
  const count = mods.length && mods[mods.length - 1].kind === 'num' ? Number(mods[mods.length - 1].value) : null;
  let headText = partText(head);
  if (head.kind === 'root' && (pluralize || (count !== null && count !== 1))) headText = plural(headText);
  return [...mods.map(partText), headText].join(' ');
}

function deictic(root, role) {
  const e = lookupRoot(root);
  return role === 'subj' ? e.en.n : e.en.obj;
}

function valText(v, opts) {
  if (v.logic) return v.items.map((x) => valText(x, opts)).join(v.logic === 'and' ? ' and ' : ' or ');
  const head = headPart(v);
  if (v.parts.length === 1 && head.kind === 'root' && lookupRoot(head.value)?.deictic) return deictic(head.value, opts.role);
  return compoundText(v.parts, opts);
}

function article(word) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export function npText(np, role = 'obj', ctx) {
  const head = headPart(np.value);
  const isDeictic = np.value.parts?.length === 1 && head.kind === 'root' && lookupRoot(head.value)?.deictic;
  const pluralize = np.qty === 'plural' || np.qty === 'all';

  // Wh-word: sukupe zen -> "who", tekuka makin -> "which machine"
  if (np.det === 'wh') {
    const bare = head?.kind === 'root' && head.value === 'zen';
    if (bare) return np.cls === 'person' ? 'who' : 'what';
    return `${np.cls === 'person' ? 'which' : 'which'} ${valText(np.value, { role, pluralize })}`;
  }

  let text = valText(np.value, { role, pluralize });
  if (!isDeictic && !(head?.kind === 'lit' && np.value.parts.length === 1)) {
    let det = '';
    if (np.of && isPossessivePronoun(np.of)) det = lookupRoot(headPart(np.of.value).value).en.poss;
    else if (np.det === 'def') det = 'the';
    else if (np.det === 'indef') det = pluralize ? 'some' : article(text);
    if (np.qty === 'all') det = det === 'the' ? 'all the' : 'all';
    text = det ? `${det} ${text}` : text;
  }
  if (np.of && !isPossessivePronoun(np.of)) text += ` of ${npText(np.of, 'obj', ctx)}`;
  if (np.which) text += ` [which: ${exprText(np.which, ctx)}]`;
  return text;
}

function isPossessivePronoun(np) {
  const h = headPart(np.value);
  return np.value.parts?.length === 1 && h.kind === 'root' && !!lookupRoot(h.value)?.deictic;
}

// ── verb phrases ─────────────────────────────────────────────────────────────
function person(subject) {
  if (subject.implicit === 'speaker') return 1;
  if (subject.implicit === 'addressee') return 2;
  const h = headPart(subject.value);
  if (h?.kind === 'root' && h.value === 'min') return 1;
  if (h?.kind === 'root' && h.value === 'tun') return 2;
  if (subject.qty || subject.value.logic === 'and') return 'pl';
  return 3;
}

function verbBase(pred) {
  const h = headPart(pred.value);
  if (!h) return pred.value.items.map((x) => verbBase({ value: x })).join(' / ');
  if (h.kind !== 'root') return `do ${partText(h)}`;
  const mods = pred.value.parts.slice(0, -1).map(partText);
  return [...mods, rootWord(h.value, 'v')].join(' ');
}

function verbPast(pred) {
  const h = headPart(pred.value);
  if (h?.kind === 'root' && pred.value.parts.length === 1) return lookupRoot(h.value)?.en.past ?? `${verbBase(pred)}-ed`;
  return `${verbBase(pred)}-ed`;
}

/** Returns { subject: string|null, verb: string } */
function verbPhrase(clause) {
  const p = clause.pred;
  const base = verbBase(p);
  const pers = person(clause.subject);
  const isBe = base === 'be';
  const not = p.neg ? ' not' : '';

  if (p.mood === 'must') {
    if (clause.subject.implicit === 'addressee' && p.tense === 'present') return { imperative: true, verb: p.neg ? `do not ${base}` : base };
    if (p.tense === 'past') return { verb: `had${not} to ${base}` };
    if (p.tense === 'future') return { verb: `will${not} have to ${base}` };
    return { verb: `must${not} ${base}` };
  }
  if (p.mood === 'can') {
    if (p.tense === 'past') return { verb: `could${not} ${base}` };
    if (p.tense === 'future') return { verb: `will${not} be able to ${base}` };
    return { verb: p.neg ? `cannot ${base}` : `can ${base}` };
  }
  if (p.tense === 'future') {
    if (p.aspect === 'progressive') return { verb: `will${not} be ${ing(base)}` };
    if (p.aspect === 'perfect') return { verb: `will${not} have ${verbPast(p)}` };
    return { verb: `will${not} ${base}` };
  }
  const tense = p.tense === 'past' ? 'past' : 'present';
  if (p.aspect === 'progressive') return { verb: `${BE[pers][tense]}${not} ${ing(base)}` };
  if (p.aspect === 'perfect') {
    // The spec glosses pa+ja ("pajava") as "have already …", so past perfect reads as present perfect.
    const aux = pers === 3 ? 'has' : 'have';
    return { verb: `${aux}${not} ${p.neg ? '' : 'already '}${verbPast(p)}`.replace('  ', ' ') };
  }
  if (isBe) return { verb: `${BE[pers][tense]}${not}` };
  if (tense === 'past') return { verb: p.neg ? `did not ${base}` : verbPast(p) };
  if (p.neg) return { verb: `${pers === 3 ? 'does' : 'do'} not ${base}` };
  return { verb: pers === 3 ? thirdPerson(base) : base };
}

function mannerText(m, isBe) {
  const h = headPart(m.value);
  let word;
  if (h?.kind === 'root') {
    const e = lookupRoot(h.value);
    word = isBe ? (e?.en.adj ?? rootWord(h.value)) : (e?.en.adv ?? (e?.en.adj ? `${e.en.adj}ly` : rootWord(h.value)));
  } else word = valText(m.value, { role: 'obj' });
  return m.neg ? `not ${word}` : word;
}

// ── clauses & expressions ────────────────────────────────────────────────────
export function clauseText(clause, ctx = {}) {
  const vp = verbPhrase(clause);
  const isBe = verbBase(clause.pred) === 'be';
  const words = [];
  if (!vp.imperative) {
    words.push(clause.subject.implicit ? (clause.subject.implicit === 'speaker' ? 'I' : 'you') : npText(clause.subject, 'subj', ctx));
  }
  words.push(vp.verb);
  if (isBe) words.push(...clause.manners.map((m) => mannerText(m, true)));
  for (const a of clause.args) {
    const prep = PREP[a.case];
    words.push(prep ? `${prep} ${npText(a, 'obj', ctx)}` : npText(a, 'obj', ctx));
  }
  if (!isBe) words.push(...clause.manners.map((m) => mannerText(m, false)));
  if (clause.pred.that) words.push(`that ${exprText(clause.pred.that, ctx)}`);
  return words.filter(Boolean).join(' ');
}

export function exprText(e, ctx = {}) {
  switch (e.kind) {
    case 'clause': return clauseText(e, ctx);
    case 'and': return e.items.map((x) => exprText(x, ctx)).join(', and ');
    case 'or': return e.items.map((x) => exprText(x, ctx)).join(', or ');
    case 'if': return `if ${exprText(e.condition, ctx)}, then ${exprText(e.then, ctx)}`;
    default: return '';
  }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** @param {{question, body}} meaning */
export function renderEnglish(meaning) {
  let text = exprText(meaning.body);
  if (meaning.question === 'yes_no') return `Is it true that ${text}?`;
  if (meaning.question === 'wh') return `${cap(text)}?`;
  const fc = firstClause(meaning.body);
  const imperative = fc.pred.mood === 'must' && fc.subject.implicit === 'addressee' && fc.pred.tense === 'present';
  return `${cap(text)}${imperative ? '!' : '.'}`;
}
