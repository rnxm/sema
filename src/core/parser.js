// Module 3 (spec §10.2): LL(2) recursive-descent parser.
//
//   Text      ::= Sentence+
//   Sentence  ::= ["ku"] Expr "."
//   Expr      ::= AndTerm ("jo" AndTerm)*
//   AndTerm   ::= Unit ("ce" Unit)*
//   Unit      ::= "zo" Expr "ze" | "hi" Expr "ze" Unit | Clause
//   Clause    ::= Phrase+
//   Phrase    ::= Block Coord ["ke" Expr "ze"]
//   Coord     ::= Compound (("ce" | "jo") Compound)*      (only when ce/jo is followed by Root/Number/Literal)
//   Compound  ::= (Root | IntNumber)* (Root | Number | Literal)
//
// AST node shapes (no source positions, so parse(serialize(ast)) deep-equals ast):
//   { type: 'Text', sentences: Sentence[] }
//   { type: 'Sentence', question: boolean, body: Expr }
//   { type: 'Or' | 'And', items: Expr[] }
//   { type: 'Group', body: Expr }
//   { type: 'Conditional', condition: Expr, then: Expr }
//   { type: 'Clause', phrases: Phrase[], implicitSubject: 'speaker' | 'addressee' | null }
//   { type: 'Phrase', block: ParsedBlock, coord: Coord, sub: Expr | null }
//   { type: 'Coord', items: Compound[], ops: ('ce' | 'jo')[] }
//   { type: 'Compound', parts: { kind: 'root' | 'num' | 'lit', value: string, spoken: boolean }[] }

import { SemaError } from './errors.js';
import { lex } from './lexer.js';
import { classifyBlock } from './blocks.js';
import { CLASSIFIERS } from '../data/modifiers.js';
import { DEICTICS, LEXICON } from '../data/lexicon.js';

const CLS_OF = new Map(LEXICON.map((e) => [e.root, e.cls]));

const VALUE_TYPES = new Set(['ROOT', 'NUM', 'LIT']);

class Parser {
  constructor(tokens, text) {
    this.tokens = tokens;
    this.text = text;
    this.i = 0;
  }

  peek(n = 0) { return this.tokens[this.i + n] ?? null; }
  isStruct(word, n = 0) { const t = this.peek(n); return !!t && t.type === 'STRUCT' && t.value === word; }

  fail(message, tok = this.peek(), hint = null) {
    const at = tok ? { start: tok.start, end: tok.end } : { start: this.text.length, end: this.text.length };
    throw new SemaError(message, { ...at, stage: 'parse', hint });
  }

  /** A root with no block in front: name the block it most likely needs. */
  bareRoot(tok) {
    const r = tok.value;
    const next = this.peek(1);
    const cls = CLS_OF.get(r) ?? 'ka';
    let hint;
    if (next && next.type === 'BLK' && next.value.startsWith('di')) {
      // Loose syllables may have joined the following block ("dipe ruva" -> "diperuva"): keep only up to the classifier.
      const syls = next.value.match(/../g);
      const end = syls.findIndex((x) => x in CLASSIFIERS);
      const blk = end === -1 ? next.value : syls.slice(0, end + 1).join('');
      hint = `The block comes first: "${blk} ${r}", then the thing it owns, e.g. "${blk} ${r} suka makin" ("my machine").`;
    } else if (DEICTICS.has(r)) {
      hint = `Write "su${cls} ${r}" for the subject or "te${cls} ${r}" for the object.`;
    } else {
      hint = `Write "su${cls} ${r}" (subject), "te${cls} ${r}" (object) or "va ${r}" (verb).`;
    }
    this.fail(`Bare root ${this.describe(tok)}: every phrase must start with a block`, tok, hint);
  }

  describe(tok) {
    if (!tok) return 'end of input';
    if (tok.type === 'DOT') return 'the terminator "."';
    if (tok.type === 'LIT') return `literal "${tok.value}"`;
    return `"${tok.value}"`;
  }

  expectStruct(word, context) {
    if (this.isStruct(word)) return this.tokens[this.i++];
    return this.fail(`Expected "${word}" ${context}, found ${this.describe(this.peek())}`);
  }

  parseText() {
    const sentences = [];
    while (this.peek()) sentences.push(this.parseSentence());
    return { type: 'Text', sentences };
  }

  parseSentence() {
    const first = this.peek();
    let question = false;
    if (this.isStruct('ku')) { this.i++; question = true; }
    const body = this.parseExpr();
    const end = this.peek();
    if (!end || end.type !== 'DOT') {
      if (end && end.type === 'BLK') this.fail(`Unexpected block ${this.describe(end)}`, end);
      if (end && end.type === 'ROOT') this.bareRoot(end);
      this.fail(`Expected sentence terminator ".", found ${this.describe(end)}`, end, end ? null : 'End every sentence with " ." (a space, then a dot).');
    }
    this.i++;
    const sentence = { type: 'Sentence', question, body };
    if (question && hasWh(body)) {
      this.fail('A yes/no question "ku" cannot be combined with a wh-determiner "ku" in the same sentence', first);
    }
    return sentence;
  }

  parseExpr() {
    const items = [this.parseAnd()];
    while (this.isStruct('jo')) { this.i++; items.push(this.parseAnd()); }
    return items.length === 1 ? items[0] : { type: 'Or', items };
  }

  parseAnd() {
    const items = [this.parseUnit()];
    while (this.isStruct('ce')) { this.i++; items.push(this.parseUnit()); }
    return items.length === 1 ? items[0] : { type: 'And', items };
  }

  parseUnit() {
    if (this.isStruct('zo')) {
      this.i++;
      const body = this.parseExpr();
      this.expectStruct('ze', 'to close the "zo" group');
      return { type: 'Group', body };
    }
    if (this.isStruct('hi')) {
      this.i++;
      const condition = this.parseExpr();
      this.expectStruct('ze', 'to close the "hi" condition');
      const then = this.parseUnit();
      return { type: 'Conditional', condition, then };
    }
    const t = this.peek();
    if (!t || t.type !== 'BLK') {
      if (t && t.type === 'ROOT') this.bareRoot(t);
      this.fail(`Expected a clause (starting with a block), found ${this.describe(t)}`, t);
    }
    return this.parseClause();
  }

  parseClause() {
    const startTok = this.peek();
    const phrases = [];
    const phraseToks = [];
    while (this.peek() && this.peek().type === 'BLK') {
      phraseToks.push(this.peek());
      phrases.push(this.parsePhrase());
    }

    const preds = phrases.map((p, k) => [p, phraseToks[k]]).filter(([p]) => p.block.kind === 'pred');
    if (preds.length === 0) this.fail('Clause has no predicate block (…va)', startTok);
    if (preds.length > 1) this.fail('Clause has more than one predicate block; join clauses with "ce" or "jo"', preds[1][1]);
    for (const c of ['su', 'te']) {
      const hits = phrases.map((p, k) => [p, phraseToks[k]]).filter(([p]) => p.block.kind === 'nom' && p.block.case === c);
      if (hits.length > 1) this.fail(`Clause has more than one "${c}" phrase`, hits[1][1]);
    }
    phrases.forEach((p, k) => {
      if (p.block.kind === 'nom' && p.block.case === 'di') {
        const next = phrases[k + 1];
        if (!next || next.block.kind !== 'nom') {
          this.fail('A "di" possessor phrase must be immediately followed by the nominal phrase it modifies', phraseToks[k]);
        }
      }
    });

    const hasSubject = phrases.some((p) => p.block.kind === 'nom' && p.block.case === 'su');
    const implicitSubject = hasSubject ? null : preds[0][0].block.mood === 'de' ? 'addressee' : 'speaker';
    return { type: 'Clause', phrases, implicitSubject };
  }

  parsePhrase() {
    const tok = this.tokens[this.i++];
    let block;
    try {
      block = classifyBlock(tok.value);
    } catch (e) {
      const prev = this.tokens[this.i - 2];
      const hint = prev && prev.type === 'STRUCT' && prev.value === 'ku' && /is not a valid block/.test(e.message)
        ? `A lone "ku" at the start of a sentence asks a yes/no question. For "which", put it after the case marker: "su ku ${tok.value.slice(-2)}" or "suku${tok.value.slice(-2)}".`
        : tok.split ? `Modifiers written apart form one block: "${this.text.slice(tok.start, tok.end)}" = "${tok.value}".` : null;
      this.fail(e.message, tok, hint);
    }
    const coord = this.parseCoord(tok);
    let sub = null;
    if (this.isStruct('ke')) {
      if (block.kind === 'prop') this.fail('A "ke … ze" clause cannot follow a "la" property phrase');
      this.i++;
      sub = this.parseExpr();
      this.expectStruct('ze', 'to close the "ke" clause');
    }
    return { type: 'Phrase', block, coord, sub };
  }

  parseCoord(blockTok) {
    const items = [this.parseCompound(blockTok)];
    const ops = [];
    while ((this.isStruct('ce') || this.isStruct('jo')) && this.peek(1) && VALUE_TYPES.has(this.peek(1).type)) {
      ops.push(this.tokens[this.i++].value);
      items.push(this.parseCompound(blockTok));
    }
    return { type: 'Coord', items, ops };
  }

  parseCompound(blockTok) {
    const toks = [];
    while (this.peek() && VALUE_TYPES.has(this.peek().type)) {
      toks.push(this.tokens[this.i++]);
      if (toks[toks.length - 1].type === 'LIT') break; // a literal can only be the head
    }
    if (toks.length === 0) this.fail(`Block "${blockTok.value}" must be followed by a root, number or literal; found ${this.describe(this.peek())}`, this.peek() ?? blockTok);
    if (this.peek() && VALUE_TYPES.has(this.peek().type)) this.fail('A literal can only be the head (last element) of a compound', this.peek());

    if (toks.length > 1) {
      for (const t of toks) {
        if (t.type === 'ROOT' && DEICTICS.has(t.value)) this.fail(`Deictic "${t.value}" cannot be part of a multi-root compound`, t);
      }
      for (const t of toks.slice(0, -1)) {
        if (t.type === 'NUM' && t.value.includes('.')) this.fail(`Count "${t.value}" before a head must be an integer`, t);
      }
    }
    const parts = toks.map((t) => ({ kind: t.type === 'ROOT' ? 'root' : t.type === 'NUM' ? 'num' : 'lit', value: t.value, spoken: !!t.spoken }));
    return { type: 'Compound', parts };
  }
}

/** True if any nominal block in the subtree uses the wh-determiner ku. */
export function hasWh(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(hasWh);
  if (node.kind === 'nom' && node.det === 'ku') return true;
  return Object.values(node).some((v) => typeof v === 'object' && hasWh(v));
}

/**
 * Parse SEMA text into an AST.
 * @param {string} text
 * @returns {{type: 'Text', sentences: object[]}}
 * @throws {SemaError}
 */
export function parse(text) {
  const tokens = lex(text);
  if (tokens.length === 0) throw new SemaError('Empty input', { start: 0, end: 0, stage: 'parse' });
  return new Parser(tokens, text).parseText();
}
