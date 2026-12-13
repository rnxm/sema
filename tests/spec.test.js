import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSpec, blockCounts, SPEC } from '../src/spec/build.js';
import { MODIFIER_TEXT, STRUCT_TEXT, INVALID_WHY_HU, ALPHABET } from '../src/spec/alphabet.js';
import { ALL_MODIFIERS, STRUCTURAL } from '../src/data/modifiers.js';
import { INVALID_EXAMPLES } from '../src/data/examples.js';
import { parse } from '../src/core/index.js';
import { parseWire, WIRE_FUNCTION_WORDS } from '../src/core/wire.js';

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('English and Hungarian specs have the same chapters and no unfilled placeholders', () => {
  const en = buildSpec('en'), hu = buildSpec('hu');
  assert.deepEqual(hu.chapters.map((c) => c.id), en.chapters.map((c) => c.id));
  for (const s of [en, hu]) for (const c of s.chapters) assert.doesNotMatch(c.html, /\{\{/, `${c.id} has a placeholder left`);
});

test('every SEMA sentence quoted in the spec parses, except the must-reject list', () => {
  const rejected = new Set(INVALID_EXAMPLES.map((x) => x.sema));
  for (const lang of Object.keys(SPEC)) {
    for (const c of buildSpec(lang).chapters) {
      for (const [, raw] of c.html.matchAll(/<code>([^<]*)<\/code>/g)) {
        const s = unescape(raw);
        if (!s.endsWith(' .') || s.includes('…') || rejected.has(s)) continue;
        assert.doesNotThrow(() => parse(s), `${lang}/${c.id}: ${s}`);
      }
    }
  }
});

test('every wire example in the spec parses as SEMA-wire', () => {
  for (const lang of Object.keys(SPEC)) {
    for (const c of buildSpec(lang).chapters) {
      for (const [, raw] of c.html.matchAll(/<code class="wire">([^<]*)<\/code>/g)) {
        const s = unescape(raw);
        if (s.startsWith('npm ') || s.split(' ').every((w) => WIRE_FUNCTION_WORDS.includes(w))) continue; // commands, word lists
        assert.doesNotThrow(() => parseWire(s), `${lang}/${c.id}: ${s}`);
      }
    }
  }
});

test('spec tables cover every modifier, letter and rejection reason', () => {
  for (const lang of ['en', 'hu']) {
    for (const m of ALL_MODIFIERS) assert.ok(MODIFIER_TEXT[lang][m] || STRUCT_TEXT[lang][m], `${lang}: ${m}`);
    for (const m of Object.keys(STRUCTURAL)) assert.ok(STRUCT_TEXT[lang][m], `${lang}: ${m}`);
  }
  assert.equal(ALPHABET.length, 23);
  for (const x of INVALID_EXAMPLES) assert.ok(INVALID_WHY_HU[x.sema], x.sema);
});

test('block counts: 410 distinct blocks (v1.5 figure 418 = 410 + 8 structural words)', () => {
  const c = blockCounts();
  assert.equal(c.blocks + Object.keys(STRUCTURAL).length, 418);
  assert.ok(c.spellings > c.blocks);
});
