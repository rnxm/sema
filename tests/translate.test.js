import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromSema } from '../src/translate/fromSema.js';
import { toSema } from '../src/translate/toSema.js';
import { VALID_EXAMPLES } from '../src/data/examples.js';
import { inflect } from '../src/translate/render/huMorph.js';

// ── SEMA -> EN / HU ─────────────────────────────────────────────────────────
const GLOSSES = [
  ['deva start tedaka makin .', 'Start the machine!', 'Elindítani a gépet!'],
  ['rudeva start tedaka makin .', 'Do not start the machine!', 'Tilos elindítani a gépet!'],
  ['deva stop tetoka makin .', 'Stop all machines!', 'Leállítani minden gépet!'],
  ['va konfirm .', 'I confirm.', '(én) megerősít.'],
  ['sukupe zen pava skrib tedaka kodik .', 'Who wrote the code?', 'Ki írt a kódot?'],
  ['dipe min sudaka makin va zen la rapid .', 'My machine is fast.', 'Az én gépem gyors.'],
  ['deva kloz tedaka dom nisa hor 22 .', 'Turn off the house at hour 22!', 'Kikapcsolni a házat 22. órakor!'],
];

for (const [sema, en, hu] of GLOSSES) {
  test(`gloss: ${sema}`, () => {
    assert.equal(fromSema(sema, 'en').text, en);
    assert.equal(fromSema(sema, 'hu').text, hu);
  });
}

test('every spec example glosses without throwing and has no unknown roots', () => {
  for (const ex of VALID_EXAMPLES) {
    for (const lang of ['en', 'hu']) {
      const { text, gloss } = fromSema(ex.sema, lang);
      assert.ok(text.length > 0);
      assert.ok(!gloss.some((g) => g.unknown), `unknown root in ${ex.sema}`);
    }
  }
});

test('Hungarian morphology basics', () => {
  assert.equal(inflect('gép', { suffix: 'acc' }), 'gépet');
  assert.equal(inflect('szoba', { suffix: 'ine' }), 'szobában');
  assert.equal(inflect('gép', { suffix: 'ins' }), 'géppel');
  assert.equal(inflect('gép', { plural: true, suffix: 'acc' }), 'gépeket');
  assert.equal(inflect('kód', { suffix: 'acc' }), 'kódot');
  assert.equal(inflect('óra', { suffix: 'tem' }), 'órakor');
});

// ── EN / HU -> SEMA ─────────────────────────────────────────────────────────
// Spec examples (by index) the analyzers must reproduce exactly. Others differ only
// where the spec itself drops an article or adds context (see docs/decisions.md).
const EXACT = {
  en: [0, 1, 2, 3, 4, 8, 9, 11, 17, 20, 21, 22, 23, 24],
  hu: [0, 1, 2, 3, 4, 5, 9, 11, 19, 20, 21, 22, 23, 24],
};

for (const lang of ['en', 'hu']) {
  test(`${lang} -> SEMA reproduces spec examples`, () => {
    for (const i of EXACT[lang]) {
      const ex = VALID_EXAMPLES[i];
      assert.equal(toSema(ex[lang], lang).sema, ex.sema, ex[lang]);
    }
  });

  test(`${lang} -> SEMA always produces parseable SEMA for spec examples`, () => {
    for (const ex of VALID_EXAMPLES) {
      const r = toSema(ex[lang], lang);
      assert.equal(r.error, null, `${ex[lang]} -> ${r.sema}`);
    }
  });
}

test('English: free-form sentences', () => {
  assert.equal(toSema('The robot must not delete the files.', 'en').sema, 'sudaka makin rudeva delet tedamoka fail .');
  assert.equal(toSema('Send a message to Anna and Bob.', 'en').sema, 'deva send tenuka mesag gape "Anna" ce "Bob" .');
  assert.equal(toSema('The code of the machine is bad.', 'en').sema, 'didaka makin sudaka kodik va zen la mal .');
});

test('Hungarian: free-form sentences', () => {
  assert.equal(toSema('Kapcsold ki a lámpákat minden szobában!', 'hu').sema, 'deva kloz tedamoka lumen nitolo kamer .');
  assert.equal(toSema('A robot nem törölheti a fájlokat.', 'hu').sema, 'sudaka makin ruliva delet tedamoka fail .');
  assert.equal(toSema('A gép kódja rossz.', 'hu').sema, 'didaka makin sudaka kodik va zen la mal .');
});

test('unknown words are reported, not silently dropped', () => {
  const r = toSema('Start the flux capacitor!', 'en');
  assert.ok(r.unknown.includes('flux'));
});

// ── Everyday speech (lexicon-everyday.js) ──────────────────────────────────
const EVERYDAY = [
  ['en', 'The machine works.', 'sudaka makin va funk .'],
  ['en', 'The dog sleeps in the garden.', 'sudaka psik va spat nidalo jardin .'],
  ['en', 'I love music.', 'va liub tesa muzik .'],
  ['hu', 'A kutya a kertben alszik.', 'sudaka psik va spat nidalo jardin .'],
  ['hu', 'Kérek egy kávét.', 'va volun tenuka kafen .'],
];
for (const [lang, text, sema] of EVERYDAY) {
  test(`everyday ${lang}: ${text}`, () => assert.equal(toSema(text, lang).sema, sema));
}
