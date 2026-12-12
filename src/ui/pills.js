// Token pills (spec §10.3 colors) and the human-readable stress guide.
import { lex, classifyBlock } from '../core/index.js';
import { lookupRoot } from '../data/lexicon.js';
import { h } from './dom.js';

/** Token -> pill kind: pred | nom | prop | struct | root | value | dot | bad */
export function tokenKind(tok) {
  if (tok.type === 'STRUCT') return 'struct';
  if (tok.type === 'ROOT') return 'root';
  if (tok.type === 'NUM' || tok.type === 'LIT') return 'value';
  if (tok.type === 'DOT') return 'dot';
  try { return classifyBlock(tok.value).kind; } catch { return 'bad'; }
}

/** Render pills for SEMA text; tolerant of lexer errors (falls back to raw words). */
export function renderPills(text, errorRange) {
  let tokens;
  try {
    tokens = lex(text);
  } catch {
    return h('div.pills', {}, text.split(/\s+/).filter(Boolean).map((w) => h('span.pill.bad', { text: w })));
  }
  return h('div.pills', {}, tokens.map((t) => {
    const kind = tokenKind(t);
    const isErr = errorRange && errorRange.start !== null && t.start < errorRange.end && t.end > errorRange.start;
    const label = t.type === 'LIT' ? (t.spoken ? `we ${t.value} ze` : `"${t.value}"`) : text.slice(t.start, t.end);
    const gloss = t.type === 'ROOT' ? lookupRoot(t.value)?.concept : null;
    return h(`span.pill.${kind}${isErr ? '.err' : ''}`, { title: gloss ?? kind }, label);
  }));
}

const VOWELS = 'aeiou';
/** Split a root into syllables: one consonant between vowels goes right, clusters split. */
export function syllabify(word) {
  const sylls = [];
  let cur = '';
  for (let i = 0; i < word.length; i++) {
    cur += word[i];
    if (VOWELS.includes(word[i])) {
      // look ahead: consonants until next vowel
      let j = i + 1;
      while (j < word.length && !VOWELS.includes(word[j])) j++;
      if (j >= word.length) { cur += word.slice(i + 1); i = word.length; break; }
      const cons = word.slice(i + 1, j);
      if (cons.length > 1) { cur += cons.slice(0, cons.length - 1); i += cons.length - 1; }
      sylls.push(cur);
      cur = '';
    }
  }
  if (cur) sylls.push(cur);
  return sylls;
}

/** "deva start tedaka makin ." -> "de-va START te-da-ka MA-kin ." */
export function stressGuide(text) {
  let tokens;
  try { tokens = lex(text); } catch { return ''; }
  return tokens.map((t) => {
    const raw = text.slice(t.start, t.end);
    if (t.type === 'ROOT' || (t.type === 'NUM' && t.spoken)) {
      return raw.split(' ').map((w) => {
        const s = syllabify(w);
        s[0] = s[0].toUpperCase();
        return s.join('-');
      }).join(' ');
    }
    if (t.type === 'BLK' || t.type === 'STRUCT') return raw.match(/../g).join('-');
    return raw;
  }).join(' ');
}
