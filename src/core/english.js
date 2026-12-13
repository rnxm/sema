// SEMA-english (v2.1, spec §12): SEMA-wire with frequency codes. Same AST as voice and wire.
//
//   a..j   the 10 most frequent flag runs:   a = "de", i = "ru de", …   (FLAG_CODES)
//   k..z   the 16 most frequent words:       k = "you", r = "time", …  (WORD_CODES)
//   abc    3-letter codes for the next most frequent long words: "rit" = "right", …
//
// Decoding is a word-for-word expansion back to SEMA-wire, so one rule keeps it deterministic: a lone
// lowercase letter is ALWAYS a code, flag codes and word codes use different letters, and no code is two
// letters long (two letters are flags). Everything else (flags, other words, numbers, literals, JSON) is
// written as in SEMA-wire. Codes are only used where they cost no more tokens than the word.

import { SemaError } from './errors.js';
import { scanJson } from './lexer.js';
import { lexWire, parseWire, serializeWire } from './wire.js';
import { FLAG_CODES, WORD_CODES } from '../data/english.js';

const CODE_OF_RUN = new Map(Object.entries(FLAG_CODES).map(([c, run]) => [run, c]));
const CODE_OF_WORD = new Map(Object.entries(WORD_CODES).map(([c, w]) => [w, c]));
const EXPAND = { ...FLAG_CODES, ...WORD_CODES };

/** SEMA-english text -> SEMA-wire text (quoted text and JSON are copied unchanged). */
export function expandEnglish(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      const close = text.indexOf('"', i + 1);
      const end = close === -1 ? text.length : close + 1;
      out += text.slice(i, end); i = end; continue;
    }
    if (ch === '{' || ch === '[') {
      const close = scanJson(text, i);
      const end = close === -1 ? text.length : close;
      out += text.slice(i, end); i = end; continue;
    }
    if (/\s/.test(ch)) { out += ch; i++; continue; }
    let j = i;
    while (j < text.length && !/\s/.test(text[j]) && text[j] !== '"') j++;
    let word = text.slice(i, j);
    let dot = '';
    if (word.length > 1 && word.endsWith('.')) { dot = '.'; word = word.slice(0, -1); }
    out += (word in EXPAND ? EXPAND[word] : word.split('-').map((w) => WORD_CODES[w] ?? w).join('-')) + dot;
    i = j;
  }
  return out;
}

/** @param {string} text SEMA-english @returns {object} AST */
export function parseEnglish(text) {
  return parseWire(expandEnglish(text));
}

/** @param {object} ast @returns {string} SEMA-english */
export function serializeEnglish(ast) {
  const wire = serializeWire(ast);
  const toks = lexWire(wire);
  let out = '';
  let pos = 0;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.type === 'END') continue;
    if (t.type === 'FLAG') {
      let m = k;
      while (m + 1 < toks.length && toks[m + 1].type === 'FLAG') m++;
      const run = toks.slice(k, m + 1).map((x) => x.value).join(' ');
      if (CODE_OF_RUN.has(run)) { out += wire.slice(pos, t.start) + CODE_OF_RUN.get(run); pos = toks[m].end; }
      k = m;
      continue;
    }
    if (t.type === 'WORD') {
      const parts = t.value.split('-');
      for (const p of parts) {
        if (p in EXPAND) throw new SemaError(`No SEMA-english form: the word "${p}" is spelled like a code`, { stage: 'serialize' });
      }
      const coded = parts.map((p) => CODE_OF_WORD.get(p) ?? p).join('-');
      if (coded !== t.value) { out += wire.slice(pos, t.start) + coded; pos = t.end; }
    }
  }
  return out + wire.slice(pos);
}

/** SEMA-wire text -> SEMA-english text. */
export function toEnglish(wireText) { return serializeEnglish(parseWire(wireText)); }
