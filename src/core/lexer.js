// Module 1 (spec §10.2): lex(text) -> Token[]
//
// Token = { type, value, start, end, spoken? }
//   type: 'BLK' | 'ROOT' | 'NUM' | 'LIT' | 'STRUCT' | 'DOT'
//   NUM.value is always canonical digits ("21.5"); spoken: true if it came from digit roots.
//   LIT.value is the string content; spoken: true if it came from `we ... ze`.

import { SemaError } from './errors.js';
import { STRUCTURAL } from '../data/modifiers.js';
import { DIGIT_ROOTS, DECIMAL_ROOT, isDigitRoot } from '../data/digits.js';

export const BLOCK_RE = /^([bcdfghjklmnprstvwz][aeiou])+$/;
export const ROOT_RE = /^[bcdfghjklmnprstvwz][a-z]*[bcdfghjklmnprstvwz]$/;
export const NUM_RE = /^\d+(\.\d+)?$/;
const FORBIDDEN_RE = /[qxy]/;

/** Split raw text into word-ish chunks with offsets. Quoted strings stay whole. */
function chunk(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"') {
      const close = text.indexOf('"', i + 1);
      if (close === -1) throw new SemaError('Unterminated quoted literal', { start: i, end: text.length, stage: 'lex' });
      out.push({ raw: text.slice(i, close + 1), start: i, end: close + 1, quoted: true });
      i = close + 1;
      continue;
    }
    let j = i;
    while (j < text.length && !/\s/.test(text[j]) && text[j] !== '"') j++;
    let raw = text.slice(i, j);
    // Detach a trailing period ("makin." -> "makin" "."), but keep "21.5" intact.
    if (raw.length > 1 && raw.endsWith('.')) {
      out.push({ raw: raw.slice(0, -1), start: i, end: j - 1 });
      out.push({ raw: '.', start: j - 1, end: j });
    } else {
      out.push({ raw, start: i, end: j });
    }
    i = j;
  }
  return out;
}

/** @param {string} text @returns {Array<object>} tokens */
export function lex(text) {
  const chunks = chunk(text.trim() === '' ? '' : text);
  const tokens = [];
  for (let k = 0; k < chunks.length; k++) {
    const c = chunks[k];
    const at = { start: c.start, end: c.end, stage: 'lex' };

    if (c.quoted) { tokens.push({ type: 'LIT', value: c.raw.slice(1, -1), start: c.start, end: c.end }); continue; }
    if (c.raw === '.') { tokens.push({ type: 'DOT', value: '.', start: c.start, end: c.end }); continue; }
    if (NUM_RE.test(c.raw)) { tokens.push({ type: 'NUM', value: c.raw, start: c.start, end: c.end }); continue; }

    if (/[A-Z]/.test(c.raw)) throw new SemaError(`Uppercase letters are only allowed inside quoted literals: "${c.raw}"`, at);
    if (!/^[a-z]+$/.test(c.raw)) throw new SemaError(`Illegal character in "${c.raw}" (only a–z, digits, quotes and "." are allowed)`, at);
    if (FORBIDDEN_RE.test(c.raw)) throw new SemaError(`Forbidden letter (q, x or y) in "${c.raw}"`, at);

    // Spoken literal: we ... ze  -> one LIT token
    if (c.raw === 'we') {
      const words = [];
      let m = k + 1;
      while (m < chunks.length && chunks[m].raw !== 'ze') {
        if (chunks[m].raw === '.') throw new SemaError('Spoken literal "we" is missing its closing "ze"', at);
        words.push(chunks[m].raw);
        m++;
      }
      if (m >= chunks.length) throw new SemaError('Spoken literal "we" is missing its closing "ze"', at);
      tokens.push({ type: 'LIT', value: words.join(' '), spoken: true, start: c.start, end: chunks[m].end });
      k = m;
      continue;
    }

    // Spoken digits: contiguous digit roots -> one NUM token
    if (isDigitRoot(c.raw)) {
      let m = k;
      let value = '';
      while (m < chunks.length && isDigitRoot(chunks[m].raw)) {
        value += chunks[m].raw === DECIMAL_ROOT ? '.' : DIGIT_ROOTS[chunks[m].raw];
        m++;
      }
      if (!NUM_RE.test(value)) {
        throw new SemaError(`Malformed spoken number (use "${DECIMAL_ROOT}" at most once, between digits)`, { start: c.start, end: chunks[m - 1].end, stage: 'lex' });
      }
      tokens.push({ type: 'NUM', value, spoken: true, start: c.start, end: chunks[m - 1].end });
      k = m - 1;
      continue;
    }

    if (c.raw in STRUCTURAL) { tokens.push({ type: 'STRUCT', value: c.raw, start: c.start, end: c.end }); continue; }
    if (BLOCK_RE.test(c.raw)) { tokens.push({ type: 'BLK', value: c.raw, start: c.start, end: c.end }); continue; }
    if (c.raw.length >= 3 && ROOT_RE.test(c.raw)) { tokens.push({ type: 'ROOT', value: c.raw, start: c.start, end: c.end }); continue; }
    throw new SemaError(`"${c.raw}" is neither a block (CV CV…), a root (C…C, 3+ letters), a number nor a literal`, at);
  }
  return joinSplitBlocks(tokens);
}

/**
 * Modifiers may be written apart (decision 2026-12-13): `te da sa konekt` = `tedasa konekt`.
 * A phrase is always Block then a value, so two blocks are never adjacent: every run of
 * neighbouring BLK tokens is one block. The only CV word that is both a structural word and
 * a modifier is `ku`. A lone `ku` at the start of a sentence is the yes/no question word;
 * anywhere else it can only be the wh-determiner, so it joins the block it stands in.
 */
function joinSplitBlocks(tokens) {
  const out = [];
  for (let k = 0; k < tokens.length; k++) {
    let t = tokens[k];
    const prev = out[out.length - 1];
    const sentenceStart = !prev || prev.type === 'DOT';
    if (t.type === 'STRUCT' && t.value === 'ku' && !sentenceStart) t = { ...t, type: 'BLK' };
    if (t.type === 'BLK' && prev && prev.type === 'BLK') {
      out[out.length - 1] = { ...prev, value: prev.value + t.value, end: t.end, split: true };
    } else {
      out.push(t);
    }
  }
  return out;
}
