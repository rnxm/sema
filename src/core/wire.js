// SEMA-wire (v2.0): the compact written form for AI agents. Same AST as spoken SEMA (SEMA-voice).
//
//   parseWire(text)      -> AST   (the AST that parse() returns for the equivalent voice text)
//   serializeWire(ast)   -> wire text
//   toWire(voiceText) / toVoice(wireText) convert between the two surfaces.
//
// Wire grammar (spec §11; every rule keeps one parse per message):
//   Text      ::= Sentence (END Sentence)*            END = newline or a standalone "."
//   Sentence  ::= ["ku"] Expr
//   Expr / AndTerm / Unit as in voice (jo, ce, zo … ze, hi … ze)
//   Clause    ::= Segment+                            exactly one Segment is the predicate
//   Segment   ::= Flag* (Verb | Compound) ["ke" Expr "ze"]
//   Flag      ::= one CV modifier, written as its own word (fused blocks are not wire form)
//   Verb      ::= Word | Comparison                  a single word; compound verbs use "-" (sol-vid)
//   Compound  ::= Value+                              a run of values with no flag between them
//
// Segments:
//   - flags with a case marker          -> that case (ga, ni, …); classifier defaults from the lexicon
//   - flags with la                     -> property
//   - flags with va / ru / tense / aspect / mood, or a comparison word -> predicate; the next word is the verb
//   - no case and no predicate flag     -> positional: subject before the verb, object after it
// If a clause has no predicate flag and no comparison, its first unflagged word is the verb ("test file").
// Words are classified by a closed list of function words, not by shape, so any other lowercase word is a root.

import { SemaError } from './errors.js';
import { NUM_RE, REF_RE, scanJson, canonicalJson } from './lexer.js';
import { classifyBlock, blockToString, syllables } from './blocks.js';
import { VALUE_TYPES, makePart, defaultClass, checkClause, checkCompound, hasWh } from './parser.js';
import { parse } from './parser.js';
import { serialize } from './serialize.js';
import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS, NEG, PRED_ANCHOR, PROP_ANCHOR } from '../data/modifiers.js';
import { WIRE_WORDS, WIRE_COMPARE } from '../data/wire.js';
import { ROOT_RE } from './lexer.js';
import { LEXICON } from '../data/lexicon.js';

const ROOT_OF_WORD = new Map(Object.entries(WIRE_WORDS).map(([root, word]) => [word, root]));
const COMPARE_OF_ROOT = new Map(Object.entries(WIRE_COMPARE).map(([word, root]) => [root, word]));
const LEXICON_ROOTS = new Set(LEXICON.map((e) => e.root));

const PRED_FLAGS = new Set([NEG, PRED_ANCHOR, ...Object.keys(TENSES), ...Object.keys(ASPECTS), ...Object.keys(MOODS)]);
const NOM_FLAGS = new Set([...Object.keys(CASES), ...Object.keys(DETERMINERS), ...Object.keys(QUANTITIES), ...Object.keys(CLASSIFIERS)]);
const FLAGS = new Set([...PRED_FLAGS, ...NOM_FLAGS, PROP_ANCHOR]);
const STRUCT = new Set(['ke', 'hi', 'zo', 'ze', 'ce', 'jo']); // ku is handled by position, like voice §4.6
const RESERVED = new Set(['we']); // voice-only spoken literal
/** Every word with a grammatical role in wire form. */
export const WIRE_FUNCTION_WORDS = [...FLAGS, ...STRUCT, ...Object.keys(WIRE_COMPARE), ...RESERVED].filter((w, i, a) => a.indexOf(w) === i);

const WORD_RE = /^[a-z]+(-[a-z]+)*$/;
const BARE_LIT_RE = /^[A-Za-z0-9_.\/:@+-]+$/;

const fail = (message, tok, hint = null) => {
  throw new SemaError(message, { start: tok?.start ?? null, end: tok?.end ?? null, stage: 'parse', hint });
};

// ── Lexer ──────────────────────────────────────────────────────────────────────

/** Wire tokens: FLAG STRUCT CMP WORD NUM LIT JSON REF END, each with start/end offsets. */
export function lexWire(text) {
  const toks = [];
  const push = (t) => toks.push(t);
  const end = (start) => {
    const prev = toks[toks.length - 1];
    if (prev && prev.type !== 'END') push({ type: 'END', value: '\n', start, end: start + 1 });
  };
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') { end(i); i++; continue; }
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '{' || ch === '[') {
      const close = scanJson(text, i);
      if (close === -1) fail('Unterminated embedded JSON value', { start: i, end: text.length });
      push({ type: 'JSON', value: canonicalJson(text.slice(i, close), { start: i, end: close, stage: 'lex' }), start: i, end: close });
      i = close;
      continue;
    }
    if (ch === '"') {
      const close = text.indexOf('"', i + 1);
      if (close === -1) fail('Unterminated quoted literal', { start: i, end: text.length });
      push({ type: 'LIT', value: text.slice(i + 1, close), start: i, end: close + 1 });
      i = close + 1;
      continue;
    }
    let j = i;
    while (j < text.length && !/\s/.test(text[j]) && text[j] !== '"') j++;
    let raw = text.slice(i, j);
    let dot = false;
    if (raw.length > 1 && raw.endsWith('.')) { raw = raw.slice(0, -1); dot = true; }
    const at = { start: i, end: i + raw.length };
    if (raw === '.') end(i);
    else push(classifyWord(raw, at));
    if (dot) end(i + raw.length);
    i = j;
  }
  // Sentence-initial lone ku is the question word; anywhere else it is the wh-determiner flag.
  return toks.map((t, k) => (t.value === 'ku' && t.type === 'STRUCT' && !(k === 0 || toks[k - 1].type === 'END') ? { ...t, type: 'FLAG' } : t));
}

function classifyWord(raw, at) {
  if (NUM_RE.test(raw)) return { type: 'NUM', value: raw, ...at };
  if (REF_RE.test(raw)) return { type: 'REF', value: raw, ...at };
  if (raw === 'ku') return { type: 'STRUCT', value: raw, ...at };
  if (STRUCT.has(raw)) return { type: 'STRUCT', value: raw, ...at };
  if (FLAGS.has(raw)) return { type: 'FLAG', value: raw, ...at };
  if (raw in WIRE_COMPARE) return { type: 'CMP', value: raw, ...at };
  if (RESERVED.has(raw)) fail(`"${raw}" is voice-only (spoken spelling); write the literal in quotes`, at);
  if (WORD_RE.test(raw)) return { type: 'WORD', value: raw, ...at };
  if (BARE_LIT_RE.test(raw)) return { type: 'LIT', value: raw, bare: true, ...at };
  return fail(`"${raw}" is not a wire word, number, reference or identifier; quote free text: "…"`, at);
}

/**
 * A WORD token may carry hyphen-joined roots (compound verb); expand to ROOT tokens.
 * A listed wire word becomes its voice root; any other word is an open-class root, even if it is
 * spelled like a voice root ("fail" in wire is the English word, not voice `fail` = file).
 */
function wordParts(tok) {
  return tok.value.split('-').map((w) => ({ ...tok, type: 'ROOT', value: ROOT_OF_WORD.get(w) ?? w, open: !ROOT_OF_WORD.has(w) }));
}

const rootPart = (t) => (t.open ? { kind: 'root', value: t.value, spoken: false, open: true } : makePart('ROOT', t.value));

// ── Parser ─────────────────────────────────────────────────────────────────────

const WIRE_VALUES = new Set(['WORD', 'NUM', 'LIT', 'JSON', 'REF']);

class WireParser {
  constructor(tokens, text) { this.t = tokens; this.text = text; this.i = 0; }
  peek(n = 0) { return this.t[this.i + n] ?? null; }
  is(type, value, n = 0) { const x = this.peek(n); return !!x && x.type === type && (value === undefined || x.value === value); }
  isValue(n = 0) { const x = this.peek(n); return !!x && WIRE_VALUES.has(x.type); }
  describe(t) { return t ? (t.type === 'END' ? 'end of message' : `"${t.value}"`) : 'end of input'; }
  expect(value, why) { if (this.is('STRUCT', value)) return this.t[this.i++]; return fail(`Expected "${value}" ${why}, found ${this.describe(this.peek())}`, this.peek()); }

  parseText() {
    const sentences = [];
    while (this.peek()) {
      if (this.is('END')) { this.i++; continue; }
      sentences.push(this.parseSentence());
    }
    if (sentences.length === 0) fail('Empty input', { start: 0, end: 0 });
    return { type: 'Text', sentences };
  }

  parseSentence() {
    const first = this.peek();
    let question = false;
    if (this.is('STRUCT', 'ku')) { this.i++; question = true; }
    const body = this.parseExpr();
    const end = this.peek();
    if (end && end.type !== 'END') fail(`Unexpected ${this.describe(end)}; a message ends at a newline or "."`, end);
    if (end) this.i++;
    if (question && hasWh(body)) fail('A yes/no question "ku" cannot be combined with a wh-determiner "ku" in the same sentence', first);
    return { type: 'Sentence', question, body };
  }

  parseExpr() {
    const items = [this.parseAnd()];
    while (this.is('STRUCT', 'jo')) { this.i++; items.push(this.parseAnd()); }
    return items.length === 1 ? items[0] : { type: 'Or', items };
  }

  parseAnd() {
    const items = [this.parseUnit()];
    while (this.is('STRUCT', 'ce')) { this.i++; items.push(this.parseUnit()); }
    return items.length === 1 ? items[0] : { type: 'And', items };
  }

  parseUnit() {
    if (this.is('STRUCT', 'zo')) {
      this.i++;
      const body = this.parseExpr();
      this.expect('ze', 'to close the "zo" group');
      return { type: 'Group', body };
    }
    if (this.is('STRUCT', 'hi')) {
      this.i++;
      const condition = this.parseExpr();
      this.expect('ze', 'to close the "hi" condition');
      return { type: 'Conditional', condition, then: this.parseUnit() };
    }
    return this.parseClause();
  }

  /** Does the clause starting here contain a predicate flag or comparison at its own level? */
  clauseHasPredMarker() {
    let depth = 0;
    for (let k = this.i; k < this.t.length; k++) {
      const x = this.t[k];
      if (x.type === 'END') return false;
      if (x.type === 'STRUCT') {
        if (x.value === 'ke' || x.value === 'zo' || x.value === 'hi') depth++;
        else if (x.value === 'ze') { if (depth === 0) return false; depth--; }
        else if ((x.value === 'ce' || x.value === 'jo') && depth === 0) {
          const n = this.t[k + 1];
          if (!n || !(WIRE_VALUES.has(n.type) || n.type === 'CMP')) return false;
        }
        continue;
      }
      if (depth === 0 && (x.type === 'CMP' || (x.type === 'FLAG' && PRED_FLAGS.has(x.value)))) {
        // ru also appears in property runs (ru la): only count it if its run has no la.
        if (x.value === NEG && this.runHas(k, PROP_ANCHOR)) continue;
        return true;
      }
    }
    return false;
  }

  /** Does the flag run containing token k contain `flag`? */
  runHas(k, flag) {
    let a = k; while (a > 0 && this.t[a - 1].type === 'FLAG') a--;
    for (let b = a; b < this.t.length && this.t[b].type === 'FLAG'; b++) if (this.t[b].value === flag) return true;
    return false;
  }

  parseClause() {
    const startTok = this.peek();
    const hasPredMarker = this.clauseHasPredMarker();
    const phrases = [];
    const toks = [];
    let seenVerb = false;
    while (this.peek() && (this.is('FLAG') || this.is('CMP') || this.isValue())) {
      const segTok = this.peek();
      const flags = [];
      while (this.is('FLAG')) flags.push(this.t[this.i++]);
      const names = flags.map((f) => f.value);
      const isCase = names.some((n) => n in CASES);
      const isProp = !isCase && names.includes(PROP_ANCHOR);
      const isPred = !isCase && !isProp && (names.some((n) => PRED_FLAGS.has(n)) || this.is('CMP'));
      const verbInitial = !hasPredMarker && !seenVerb && flags.length === 0;
      let phrase;
      if (isPred || verbInitial) {
        if (seenVerb) fail('Clause has more than one predicate; join clauses with "ce" or "jo"', segTok);
        phrase = this.parsePred(flags, segTok);
        seenVerb = true;
      } else if (isProp) {
        phrase = this.parseNominalLike(flags, 'prop', segTok);
      } else {
        phrase = this.parseNominalLike(flags, isCase ? null : seenVerb ? 'te' : 'su', segTok);
      }
      phrases.push(phrase);
      toks.push(segTok);
    }
    if (phrases.length === 0) fail(`Expected a clause, found ${this.describe(this.peek())}`, this.peek() ?? startTok);
    const implicitSubject = checkClause(phrases, toks, startTok, fail);
    return { type: 'Clause', phrases, implicitSubject };
  }

  parsePred(flags, segTok) {
    let block;
    const syl = flags.map((f) => f.value);
    try {
      block = classifyBlock(syl.join('') + (syl.includes(PRED_ANCHOR) ? '' : PRED_ANCHOR));
    } catch (e) { fail(e.message, segTok); }
    const items = [this.parseVerb(segTok)];
    const ops = [];
    while ((this.is('STRUCT', 'ce') || this.is('STRUCT', 'jo')) && (this.is('WORD', undefined, 1) || this.is('CMP', undefined, 1))) {
      ops.push(this.t[this.i++].value);
      items.push(this.parseVerb(segTok));
    }
    return { type: 'Phrase', block, coord: { type: 'Coord', items, ops }, sub: this.parseSub(block) };
  }

  parseVerb(segTok) {
    const v = this.peek();
    if (v && v.type === 'CMP') { this.i++; return { type: 'Compound', parts: [makePart('ROOT', WIRE_COMPARE[v.value])] }; }
    if (!v || v.type !== 'WORD') fail(`Expected a verb after ${segTok === v ? 'the clause start' : `"${segTok.value}"`}, found ${this.describe(v)}`, v ?? segTok);
    this.i++;
    return { type: 'Compound', parts: wordParts(v).map(rootPart) };
  }

  /** Nominal (case given in flags, or positional `posCase`) or property ('prop') segment. */
  parseNominalLike(flags, posCase, segTok) {
    const names = flags.map((f) => f.value);
    const coord = this.parseCoord(segTok);
    let block;
    try {
      if (posCase === 'prop') {
        block = classifyBlock(names.join(''));
      } else {
        const all = posCase ? [posCase, ...names] : names;
        const withCls = all.some((n) => n in CLASSIFIERS) ? all : [...all, defaultClass(coord.items[coord.items.length - 1].parts)];
        block = classifyBlock(withCls.join(''));
      }
    } catch (e) { fail(e.message, segTok); }
    return { type: 'Phrase', block, coord, sub: this.parseSub(block) };
  }

  parseSub(block) {
    if (!this.is('STRUCT', 'ke')) return null;
    if (block.kind === 'prop') fail('A "ke … ze" clause cannot follow a "la" property phrase', this.peek());
    this.i++;
    const sub = this.parseExpr();
    this.expect('ze', 'to close the "ke" clause');
    return sub;
  }

  parseCoord(segTok) {
    const items = [this.parseCompound(segTok)];
    const ops = [];
    while ((this.is('STRUCT', 'ce') || this.is('STRUCT', 'jo')) && this.isValue(1)) {
      ops.push(this.t[this.i++].value);
      items.push(this.parseCompound(segTok));
    }
    return { type: 'Coord', items, ops };
  }

  parseCompound(segTok) {
    const toks = [];
    while (this.isValue()) {
      const x = this.t[this.i++];
      if (x.type === 'WORD') toks.push(...wordParts(x));
      else toks.push(x);
      if (x.type === 'LIT' || x.type === 'JSON') break; // head only
    }
    if (toks.length === 0) fail(`Flags must be followed by a word, number or literal; found ${this.describe(this.peek())}`, this.peek() ?? segTok);
    if (this.isValue()) fail('A literal can only be the head (last element) of a compound', this.peek());
    checkCompound(toks, fail);
    return { type: 'Compound', parts: toks.map((x) => (x.type === 'ROOT' ? rootPart(x) : makePart(x.type, x.value))) };
  }
}

/** @param {string} text SEMA-wire @returns {object} AST (same shape as parse()) */
export function parseWire(text) {
  return new WireParser(lexWire(text), text).parseText();
}

// ── Serializer ─────────────────────────────────────────────────────────────────

function noWire(message) { throw new SemaError(`No wire form: ${message}`, { stage: 'serialize' }); }

function wireWord(p) {
  if (p.open) {
    if (ROOT_OF_WORD.has(p.value) || WIRE_FUNCTION_WORDS.includes(p.value)) noWire(`open root "${p.value}" collides with a wire word`);
    return p.value;
  }
  return WIRE_WORDS[p.value] ?? COMPARE_OF_ROOT.get(p.value) ?? noWire(`root "${p.value}" has no wire word`);
}

function wireLiteral(v) {
  const bare = BARE_LIT_RE.test(v) && !WORD_RE.test(v) && !NUM_RE.test(v) && !REF_RE.test(v) && !v.endsWith('.') && v !== '.';
  if (bare) return v;
  if (v.includes('"')) noWire(`literal contains a quote: ${v}`);
  return `"${v}"`;
}

function wirePart(p) {
  if (p.kind === 'root') return wireWord(p);
  if (p.kind === 'lit') return wireLiteral(p.value);
  return p.value; // num, json, ref (spoken numbers are written as digits)
}

function wireVerb(compound) {
  const parts = compound.parts;
  if (parts.some((p) => p.kind !== 'root')) noWire('a verb must be made of roots');
  if (parts.length === 1 && COMPARE_OF_ROOT.has(parts[0].value) && !parts[0].open) return COMPARE_OF_ROOT.get(parts[0].value);
  return parts.map(wireWord).join('-');
}

function coordText(coord, partText) {
  return coord.items.map((c, k) => (k === 0 ? '' : `${coord.ops[k - 1]} `) + partText(c)).join(' ');
}

function flagsOf(block, positional) {
  if (block.kind === 'pred') return [block.neg ? NEG : null, block.tense, block.aspect, block.mood].filter(Boolean);
  if (block.kind === 'prop') return [block.neg ? NEG : null, PROP_ANCHOR].filter(Boolean);
  return [positional ? null : block.case, block.det, block.qty, block.cls].filter(Boolean);
}

/** afterJoin: the clause follows ce/jo, where a value would join the previous phrase instead. */
function clauseText(clause, afterJoin) {
  const ph = clause.phrases;
  const predIdx = ph.findIndex((p) => p.block.kind === 'pred');
  const out = [];
  ph.forEach((p, k) => {
    const b = p.block;
    let words;
    if (b.kind === 'pred') {
      const flags = flagsOf(b);
      // Without flags the verb is found by position, which works only when it opens the clause.
      // Comparison words are always verbs, so they need no flag.
      const cmp = p.coord.items.every((c) => c.parts.length === 1 && COMPARE_OF_ROOT.has(c.parts[0].value) && !c.parts[0].open);
      if (flags.length === 0 && (k > 0 || afterJoin) && !cmp) flags.push(PRED_ANCHOR);
      words = [...flags, coordText(p.coord, wireVerb)];
    } else if (b.kind === 'prop') {
      words = [...flagsOf(b), coordText(p.coord, (c) => c.parts.map(wirePart).join(' '))];
    } else {
      const head = p.coord.items[p.coord.items.length - 1].parts;
      const nb = { ...b, cls: b.cls === defaultClass(head) ? null : b.cls };
      const positionalCase = (b.case === 'su' && k < predIdx) || (b.case === 'te' && k > predIdx);
      const runFlags = flagsOf(nb, true);
      // An unflagged phrase needs a boundary in front: clause start, or straight after the verb.
      const boundary = runFlags.length > 0 || (b.case === 'su' ? k === 0 && !afterJoin : k === predIdx + 1);
      // A run that would start with ku at sentence start reads as the question word: keep the case.
      const positional = positionalCase && boundary && b.det !== 'ku';
      words = [...flagsOf(nb, positional), coordText(p.coord, (c) => c.parts.map(wirePart).join(' '))];
    }
    if (p.sub) words.push(`ke ${exprText(p.sub)} ze`);
    out.push(words.join(' '));
  });
  return out.join(' ');
}

function exprText(n, afterJoin = false) {
  switch (n.type) {
    case 'Or': return n.items.map((x, k) => exprText(x, afterJoin || k > 0)).join(' jo ');
    case 'And': return n.items.map((x, k) => exprText(x, afterJoin || k > 0)).join(' ce ');
    case 'Group': return `zo ${exprText(n.body)} ze`;
    case 'Conditional': return `hi ${exprText(n.condition)} ze ${exprText(n.then)}`;
    case 'Clause': return clauseText(n, afterJoin);
    default: throw new Error(`serializeWire: unexpected node ${n.type}`);
  }
}

/** @param {object} ast Text or Sentence @returns {string} wire text, one message per line */
export function serializeWire(ast) {
  const sentence = (s) => `${s.question ? 'ku ' : ''}${exprText(s.body)}`;
  if (ast.type === 'Sentence') return sentence(ast);
  return ast.sentences.map(sentence).join('\n');
}

// ── Conversion ─────────────────────────────────────────────────────────────────

/** Voice text -> wire text. */
export function toWire(voiceText) { return serializeWire(parse(voiceText)); }

/** Wire text -> voice text. Open-class roots must be valid, unused voice roots. */
export function toVoice(wireText) {
  const ast = parseWire(wireText);
  const check = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(check); return; }
    if (n.kind === 'root' && n.open && (!ROOT_RE.test(n.value) || n.value.length < 3 || /[qxy]/.test(n.value) || LEXICON_ROOTS.has(n.value))) {
      throw new SemaError(`No voice form: "${n.value}" is not a SEMA root; quote it or use a lexicon word`, { stage: 'serialize' });
    }
    Object.values(n).forEach(check);
  };
  check(ast);
  return serialize(ast);
}

/** Drop surface-only details (spoken digits/spelling) so voice and wire ASTs can be compared. */
export function surfaceFree(ast) {
  return JSON.parse(JSON.stringify(ast, (k, v) => (k === 'spoken' ? false : v)));
}

export { syllables, blockToString, VALUE_TYPES };
