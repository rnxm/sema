// Meaning tree -> literal Hungarian. Goal: understandable, not idiomatic.
// Verbs are not conjugated for person; commands use the infinitive ("Elindítani a gépet!").

import { lookupRoot, COMPOUNDS } from '../../data/lexicon.js';
import { headPart, firstClause } from '../meaning.js';
import { inflect, hyphenSuffix, harmony, numberHarmony, article } from './huMorph.js';

/** Which suffix a SEMA case takes, by classifier. */
function suffixFor(np) {
  switch (np.case) {
    case 'te': return 'acc';
    case 'ga': return np.cls === 'person' ? 'dat' : np.cls === 'place' ? 'ill' : 'sub';
    case 'fo': return np.cls === 'person' ? 'abl' : 'ela';
    case 'ni': return np.cls === 'state' ? 'tem' : 'ine';
    case 'vi': return 'ins';
    case 'di': return 'dat';
    default: return null;
  }
}

// Personal pronouns are irregular in every case.
const PRONOUNS = {
  min: { null: 'én', acc: 'engem', dat: 'nekem', sub: 'rám', ill: 'belém', abl: 'tőlem', ela: 'belőlem', ine: 'bennem', tem: 'nálam', ins: 'velem' },
  tun: { null: 'te', acc: 'téged', dat: 'neked', sub: 'rád', ill: 'beléd', abl: 'tőled', ela: 'belőled', ine: 'benned', tem: 'nálad', ins: 'veled' },
  dit: { null: 'az', acc: 'azt', dat: 'annak', sub: 'arra', ill: 'abba', abl: 'attól', ela: 'abból', ine: 'abban', tem: 'akkor', ins: 'azzal' },
};
const WH = {
  person: { null: 'ki', acc: 'kit', dat: 'kinek', sub: 'kire', ill: 'kibe', abl: 'kitől', ela: 'kiből', ine: 'kiben', tem: 'kinél', ins: 'kivel' },
  other: { null: 'mi', acc: 'mit', dat: 'minek', sub: 'mire', ill: 'mibe', abl: 'mitől', ela: 'miből', ine: 'miben', tem: 'mikor', ins: 'mivel' },
};

function huNoun(root) {
  const e = lookupRoot(root);
  return e ? e.hu.n : `‹${root}›`;
}

function huNum(n) {
  return n.replace('.', ',');
}

/** Render a compound value with the case suffix on its last word. */
function compoundText(parts, { suffix, plural, poss }) {
  const roots = parts.map((p) => p.value).join(' ');
  const head = parts[parts.length - 1];
  const mods = parts.slice(0, -1);
  const known = COMPOUNDS.find((c) => c.roots.join(' ') === roots);
  if (known) return inflect(known.hu, { suffix, plural, poss });

  if (head.kind === 'lit') {
    // fail "config.yaml" -> a "config.yaml" fájlt (the noun carries the suffix)
    if (mods.length && mods.every((m) => m.kind === 'root')) {
      const nouns = mods.map((m) => huNoun(m.value));
      const last = nouns.pop();
      return [`"${head.value}"`, ...nouns, inflect(last, { suffix, plural, poss, override: lookupRoot(mods[mods.length - 1].value)?.hu })].join(' ');
    }
    return hyphenSuffix(`"${head.value}"`, suffix, harmony(head.value));
  }
  if (head.kind === 'num') {
    // kamer 3 -> "3. szoba" (ordinal-ish, suffix on the noun); bare value -> "21,5-re"
    if (mods.length && mods.every((m) => m.kind === 'root')) {
      const nouns = mods.map((m) => huNoun(m.value));
      const last = nouns.pop();
      return [`${huNum(head.value)}.`, ...nouns, inflect(last, { suffix, plural, poss, override: lookupRoot(mods[mods.length - 1].value)?.hu })].join(' ');
    }
    return hyphenSuffix(huNum(head.value), suffix, numberHarmony(head.value));
  }
  const e = lookupRoot(head.value);
  const count = mods.length && mods[mods.length - 1].kind === 'num';
  // Hungarian keeps nouns singular after a number ("3 könyv")
  const word = inflect(huNoun(head.value), { suffix, plural: plural && !count, poss, override: e?.hu });
  return [...mods.map((m) => partPlain(m)), word].join(' ');
}

function partPlain(p) {
  if (p.kind === 'lit') return `"${p.value}"`;
  if (p.kind === 'num') return huNum(p.value);
  return huNoun(p.value);
}

function valText(v, opts) {
  if (v.logic) return v.items.map((x) => valText(x, opts)).join(v.logic === 'and' ? ' és ' : ' vagy ');
  const head = headPart(v);
  if (v.parts.length === 1 && head.kind === 'root' && PRONOUNS[head.value]) return PRONOUNS[head.value][opts.suffix ?? 'null'];
  return compoundText(v.parts, opts);
}

const isPronoun = (np) => np.value.parts?.length === 1 && headPart(np.value).kind === 'root' && !!PRONOUNS[headPart(np.value).value];

export function npText(np, suffix = suffixFor(np), ctx = {}) {
  const head = headPart(np.value);
  if (np.det === 'wh' && head?.kind === 'root' && head.value === 'zen') {
    return WH[np.cls === 'person' ? 'person' : 'other'][suffix ?? 'null'];
  }
  const plural = np.qty === 'plural';
  let poss = null;
  let prefix = '';
  if (np.of) {
    if (isPronoun(np.of)) {
      const r = headPart(np.of.value).value;
      poss = r === 'min' ? 1 : r === 'tun' ? 2 : 3;
      prefix = lookupRoot(r).hu.poss;
    } else {
      poss = 3;
      prefix = `${npText(np.of, 'dat', ctx)} a`; // a gépnek a kódja
    }
  }
  let text = valText(np.value, { suffix, plural, poss });
  if (!isPronoun(np) && !(head?.kind === 'lit' && np.value.parts.length === 1) && !prefix) {
    if (np.qty === 'all') text = `minden ${text}`;
    else if (np.det === 'def') text = `${article(text)} ${text}`;
    else if (np.det === 'indef') text = `egy ${text}`;
    else if (np.det === 'wh') text = `melyik ${text}`;
  }
  if (prefix) text = `${prefix} ${text}`;
  if (np.which) text += ` [amely: ${exprText(np.which, ctx)}]`;
  return text;
}

// ── verbs ────────────────────────────────────────────────────────────────────
function verbForms(pred) {
  const h = headPart(pred.value);
  if (!h) {
    const forms = pred.value.items.map((x) => verbForms({ value: x }));
    const join = (k) => forms.map((f) => f[k]).join(pred.value.logic === 'and' ? ' és ' : ' vagy ');
    return { inf: join('inf'), v: join('v'), past: join('past') };
  }
  if (h.kind !== 'root') return { inf: partPlain(h), v: partPlain(h), past: partPlain(h) };
  const e = lookupRoot(h.value);
  const mods = pred.value.parts.slice(0, -1).map(partPlain);
  const pre = mods.length ? mods.join(' ') + ' ' : '';
  if (!e) return { inf: `${pre}‹${h.value}›`, v: `${pre}‹${h.value}›`, past: `${pre}‹${h.value}› (múlt)` };
  return { inf: pre + (e.hu.inf ?? e.hu.n), v: pre + (e.hu.v ?? e.hu.n), past: pre + (e.hu.past ?? e.hu.n) };
}

function verbPhrase(clause) {
  const p = clause.pred;
  const f = verbForms(p);
  const isBe = headPart(p.value)?.value === 'zen';
  const nem = p.neg ? 'nem ' : '';
  if (p.mood === 'must') {
    if (clause.subject.implicit === 'addressee' && p.tense === 'present') return { imperative: true, verb: p.neg ? `tilos ${f.inf}` : f.inf };
    const kell = p.tense === 'past' ? 'kellett' : p.tense === 'future' ? 'kelleni fog' : 'kell';
    return { verb: p.neg ? `tilos ${f.inf}` : `${kell} ${f.inf}` };
  }
  if (p.mood === 'can') return { verb: `${nem}${p.tense === 'past' ? 'tudott' : p.tense === 'future' ? 'tudni fog' : 'tud'} ${f.inf}` };
  if (p.tense === 'future') return { verb: `${nem}fog ${f.inf}` };
  if (p.aspect === 'perfect') return { verb: `${p.neg ? 'még nem' : 'már'} ${f.past}` };
  const core = p.tense === 'past' ? f.past : f.v;
  const prog = p.aspect === 'progressive' ? 'éppen ' : '';
  // "A gép gyors." — the present 3rd-person copula is dropped in Hungarian
  if (isBe && p.tense !== 'past' && clause.manners.length && !p.neg) return { verb: prog.trim() };
  return { verb: `${prog}${nem}${core}` };
}

function mannerText(m, isBe) {
  const h = headPart(m.value);
  let word;
  if (h?.kind === 'root') {
    const e = lookupRoot(h.value);
    word = isBe ? (e?.hu.adj ?? huNoun(h.value)) : (e?.hu.adv ?? e?.hu.adj ?? huNoun(h.value));
  } else word = valText(m.value, {});
  return m.neg ? `nem ${word}` : word;
}

export function clauseText(clause, ctx = {}) {
  const vp = verbPhrase(clause);
  const isBe = headPart(clause.pred.value)?.value === 'zen';
  const words = [];
  if (!vp.imperative) {
    words.push(clause.subject.implicit ? (clause.subject.implicit === 'speaker' ? '(én)' : '(te)') : npText(clause.subject, null, ctx));
  }
  words.push(vp.verb);
  if (isBe) words.push(...clause.manners.map((m) => mannerText(m, true)));
  for (const a of clause.args) words.push(npText(a, suffixFor(a), ctx));
  if (!isBe) words.push(...clause.manners.map((m) => mannerText(m, false)));
  if (clause.pred.that) words.push(`, hogy ${exprText(clause.pred.that, ctx)}`);
  return words.filter(Boolean).join(' ').replace(' ,', ',');
}

export function exprText(e, ctx = {}) {
  switch (e.kind) {
    case 'clause': return clauseText(e, ctx);
    case 'and': return e.items.map((x) => exprText(x, ctx)).join(', és ');
    case 'or': return e.items.map((x) => exprText(x, ctx)).join(', vagy ');
    case 'if': return `ha ${exprText(e.condition, ctx)}, akkor ${exprText(e.then, ctx)}`;
    default: return '';
  }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function renderHungarian(meaning) {
  const text = cap(exprText(meaning.body));
  if (meaning.question) return `${text}?`;
  const fc = firstClause(meaning.body);
  const imperative = fc.pred.mood === 'must' && fc.subject.implicit === 'addressee' && fc.pred.tense === 'present';
  return `${text}${imperative ? '!' : '.'}`;
}
