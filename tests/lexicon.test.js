import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEXICON } from '../src/data/lexicon.js';
import { DIGIT_ROOTS, DECIMAL_ROOT, MINUS_ROOT } from '../src/data/digits.js';
import { ROOT_RE } from '../src/core/lexer.js';

const roots = LEXICON.map((e) => e.root);
const digitRoots = [...Object.keys(DIGIT_ROOTS), DECIMAL_ROOT, MINUS_ROOT];

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

test('every root follows the C…C rule (spec §8)', () => {
  for (const r of roots) assert.ok(r.length >= 3 && ROOT_RE.test(r) && !/[qxy]/.test(r), r);
});

test('roots are unique and never collide with digit roots', () => {
  assert.equal(new Set(roots).size, roots.length);
  for (const r of roots) assert.ok(!digitRoots.includes(r), r);
});

test('roots keep a 2-letter minimum distance from each other and from digit roots', () => {
  const all = [...roots, ...digitRoots];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      assert.ok(distance(all[i], all[j]) >= 2, `${all[i]} vs ${all[j]}`);
});

test('lexicon stays within the spec size (60 to 300 roots)', () => {
  const concepts = LEXICON.filter((e) => !e.deictic).length;
  assert.ok(concepts >= 60 && concepts <= 300, String(concepts));
});

test('every entry has the forms the translators need', () => {
  for (const e of LEXICON) {
    assert.ok(e.en?.n && e.hu?.n, e.root);
    if (!e.deictic) assert.ok(e.en.v && e.hu.inf && e.hu.v && e.hu.past && ['ka', 'pe', 'sa', 'lo'].includes(e.cls), e.root);
  }
});
