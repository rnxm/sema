import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/core/index.js';
import { parseWire, surfaceFree, WIRE_FUNCTION_WORDS } from '../src/core/wire.js';
import { parseEnglish, serializeEnglish, expandEnglish, toEnglish } from '../src/core/english.js';
import { FLAG_CODES, WORD_CODES } from '../src/data/english.js';
import { WIRE_WORDS } from '../src/data/wire.js';
import { VALID_EXAMPLES } from '../src/data/examples.js';
import { CORPUS } from '../bench/corpus.js';

test('codes: a-j are flag runs, k-z and 3-letter codes are words, never 2 letters', () => {
  assert.deepEqual(Object.keys(FLAG_CODES), [...'abcdefghij']);
  const words = new Set(Object.values(WIRE_WORDS));
  for (const [code, word] of Object.entries(WORD_CODES)) {
    assert.ok(code.length === 1 ? code >= 'k' : code.length === 3, code);
    assert.ok(words.has(word), word);
    assert.ok(!words.has(code) && !WIRE_FUNCTION_WORDS.includes(code), code);
  }
  for (const run of Object.values(FLAG_CODES)) for (const f of run.split(' ')) assert.ok(WIRE_FUNCTION_WORDS.includes(f), f);
  assert.equal(new Set(Object.values(WORD_CODES)).size, Object.keys(WORD_CODES).length);
});

test('every voice sentence and every corpus message round-trips through SEMA-english', () => {
  for (const ex of VALID_EXAMPLES) {
    const ast = parse(ex.sema);
    assert.deepEqual(surfaceFree(parseEnglish(serializeEnglish(ast))), surfaceFree(ast), ex.sema);
  }
  for (const { wire } of CORPUS) assert.deepEqual(parseEnglish(toEnglish(wire)), parseWire(wire), wire);
});

test('a lone letter is always a code; position does not matter', () => {
  const de = Object.keys(FLAG_CODES).find((c) => FLAG_CODES[c] === 'de');
  assert.equal(expandEnglish(`${de} start machine`), 'de start machine');
  assert.equal(expandEnglish('k pa see "a b" {"x":"k"}'), `${WORD_CODES.k} pa see "a b" {"x":"k"}`);
  assert.equal(toEnglish('ru de delete nu file'), `${Object.keys(FLAG_CODES).find((c) => FLAG_CODES[c] === 'ru de')} delete ${Object.keys(FLAG_CODES).find((c) => FLAG_CODES[c] === 'nu')} file`);
});

test('words spelled like a code have no SEMA-english form', () => {
  const code = Object.keys(WORD_CODES).find((c) => c.length === 3);
  assert.throws(() => toEnglish(`de test ${code}`), /spelled like a code/);
});
