// English / Hungarian -> SEMA. Each language has an analyzer that builds a meaning tree
// (same shape as ./meaning.js produces); emit.js turns that tree into SEMA text.
import { englishToMeaning } from './toSema/en.js';
import { hungarianToMeaning } from './toSema/hu.js';
import { emitSema } from './toSema/emit.js';
import { parse } from '../core/index.js';

const ANALYZERS = { en: englishToMeaning, hu: hungarianToMeaning };

/**
 * @param {string} text natural-language input
 * @param {'en'|'hu'} lang
 * @returns {{ sema: string, unknown: string[], notes: string[], error: string|null }}
 *   `error` is set when the generated SEMA does not parse (a bug or an unsupported construction).
 */
export function toSema(text, lang) {
  const analyze = ANALYZERS[lang];
  if (!analyze) throw new Error(`No analyzer for language "${lang}"`);
  const { meanings, unknown, notes } = analyze(text);
  const sema = meanings.map(emitSema).join(' ');
  let error = null;
  if (sema) {
    try { parse(sema); } catch (e) { error = e.message; }
  }
  return { sema, unknown: [...new Set(unknown)], notes: [...new Set(notes)], error };
}
