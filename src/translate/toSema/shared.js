// Language-independent helpers for natural language -> SEMA analyzers.

import { lookupRoot } from '../../data/lexicon.js';

/**
 * Tokenize natural-language text.
 * Token = { t: 'word'|'num'|'lit'|'punct', v: string (lowercased for words), raw: string, cap: boolean, time?: true }
 */
export function tokenize(text, { decimalComma = false } = {}) {
  const re = decimalComma
    ? /"[^"]*"(?:-[\p{L}]+)?|„[^”]*”(?:-[\p{L}]+)?|\d+(?:[.,:]\d+)?(?:-[a-záéíóöőúüű]+|\.)?|[\p{L}']+(?:-[\p{L}]+)*|[.!?,;]/gu
    : /"[^"]*"|\d+(?:[.:]\d+)?(?:-[a-záéíóöőúüű]+)?|[\p{L}']+(?:-[\p{L}]+)*|[.!?,;]/gu;
  const out = [];
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    if (raw.startsWith('"') || raw.startsWith('„')) {
      const m2 = raw.match(/^["„](.*)["”](?:-(.+))?$/u);
      out.push({ t: 'lit', v: m2[1], raw, suffix: m2[2] ?? null });
      continue;
    }
    if (/^\d/.test(raw)) {
      const [, num, suffix] = raw.match(/^([\d.,:]+?)(?:-(.+))?$/);
      const tok = { t: 'num', v: num.replace(',', '.'), raw, suffix: suffix ?? null };
      if (num.includes(':')) { tok.v = num.split(':')[0]; tok.time = true; }
      if (tok.v.endsWith('.')) { tok.v = tok.v.slice(0, -1); tok.ordinal = true; }
      out.push(tok);
      continue;
    }
    if (/^[.!?,;]$/.test(raw)) { out.push({ t: 'punct', v: raw, raw }); continue; }
    out.push({ t: 'word', v: raw.toLowerCase(), raw, cap: /^\p{Lu}/u.test(raw) });
  }
  return out;
}

/** Split tokens into sentences on . ! ? (keeping the end mark). */
export function splitSentences(tokens) {
  const out = [];
  let cur = [];
  for (const tok of tokens) {
    if (tok.t === 'punct' && '.!?'.includes(tok.v)) {
      if (cur.length) out.push({ tokens: cur, end: tok.v });
      cur = [];
    } else cur.push(tok);
  }
  if (cur.length) out.push({ tokens: cur, end: '.' });
  return out;
}

/**
 * Split a token list into clauses joined by and/or. Segments without a verb are merged
 * back into the previous one (they were noun coordination: "the server and the machine").
 * @returns {object} meaning Expr built with `makeClause`
 */
export function splitCoordination(tokens, { andWords, orWords, hasVerb, makeClause }) {
  const segs = [{ tokens: [], op: null }];
  for (const tok of tokens) {
    if (tok.t === 'word' && (andWords.has(tok.v) || orWords.has(tok.v))) {
      segs.push({ tokens: [], op: andWords.has(tok.v) ? 'and' : 'or', opTok: tok });
    } else if (tok.t === 'punct' && tok.v === ',') {
      segs[segs.length - 1].tokens.push(tok);
    } else segs[segs.length - 1].tokens.push(tok);
  }
  const merged = [];
  for (const s of segs) {
    const clean = s.tokens.filter((t) => t.t !== 'punct');
    if (merged.length && (!hasVerb(clean) || !hasVerb(merged[merged.length - 1].tokens))) {
      merged[merged.length - 1].tokens.push(s.opTok, ...clean);
    } else merged.push({ tokens: clean, op: s.op });
  }
  // and binds tighter than or
  const orGroups = [[merged[0]]];
  for (const s of merged.slice(1)) {
    if (s.op === 'or') orGroups.push([s]);
    else orGroups[orGroups.length - 1].push(s);
  }
  const and = (g) => (g.length === 1 ? makeClause(g[0].tokens) : { kind: 'and', items: g.map((s) => makeClause(s.tokens)) });
  return orGroups.length === 1 ? and(orGroups[0]) : { kind: 'or', items: orGroups.map(and) };
}

/** Pick a classifier for a value. */
export function classOf(parts, { name = false } = {}) {
  const head = parts[parts.length - 1];
  if (head.kind === 'root') return lookupRoot(head.value) ? clsName(lookupRoot(head.value).cls) : 'thing';
  const rootMods = parts.filter((p) => p.kind === 'root');
  if (rootMods.length) return clsName(lookupRoot(rootMods[rootMods.length - 1].value)?.cls ?? 'ka');
  if (head.kind === 'lit') return name ? 'person' : 'thing';
  return 'state';
}

const CLS = { ka: 'thing', pe: 'person', sa: 'state', lo: 'place' };
export const clsName = (code) => CLS[code];

export function emptyClause() {
  return {
    kind: 'clause',
    pred: { neg: false, tense: 'present', aspect: null, mood: null, value: null, that: null },
    subject: { implicit: 'speaker' },
    args: [],
    manners: [],
  };
}

/** Make sure a clause is valid SEMA: one verb, at most one te. */
export function finalizeClause(c, notes) {
  if (!c.pred.value) {
    c.pred.value = { parts: [{ kind: 'root', value: 'zen' }] };
    notes.push('No verb recognised; used "zen" (be).');
  }
  const objects = c.args.filter((a) => a.case === 'te');
  for (const extra of objects.slice(1)) extra.case = 'ga';
  if (c.subject.implicit) c.subject = { implicit: c.pred.mood === 'must' ? 'addressee' : 'speaker' };
  return c;
}
