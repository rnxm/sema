// SEMA -> English / Hungarian literal translation.
import { parse } from '../core/index.js';
import { toMeaning } from './meaning.js';
import { renderEnglish } from './render/en.js';
import { renderHungarian } from './render/hu.js';
import { interlinear } from './interlinear.js';

const RENDERERS = { en: renderEnglish, hu: renderHungarian };

/**
 * Translate an already-parsed AST.
 * @param {object} ast Text node
 * @param {'en'|'hu'} lang
 * @returns {string}
 */
export function translateAst(ast, lang) {
  const render = RENDERERS[lang];
  if (!render) throw new Error(`No renderer for language "${lang}"`);
  return ast.sentences.map((s) => render(toMeaning(s))).join(' ');
}

/**
 * Parse SEMA text and translate it.
 * @returns {{ast, text: string, gloss: Array}}
 */
export function fromSema(semaText, lang) {
  const ast = parse(semaText);
  return { ast, text: translateAst(ast, lang), gloss: interlinear(ast) };
}
