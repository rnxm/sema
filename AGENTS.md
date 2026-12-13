# AGENTS.md — working on the SEMA playground

This repo is built and extended mostly by AI coding agents. Read this first; it is short on purpose.

## What this is

A zero-dependency, zero-build web playground and library for **SEMA v2.0**, a constructed language with a spoken
form (SEMA-voice) and a compact written form for AI agents (SEMA-wire, spec §11). Both share one grammar and one AST.
Users can:

1. type SEMA and see a literal English and Hungarian translation, a word-by-word gloss, the AST tree and the JSON execution frame;
2. type English or Hungarian and get a best-effort SEMA translation (then all of the above for it).

Translations into English/Hungarian are **literal glosses**: they show what a sentence could mean, not idiomatic output.
The language is defined by the v2.0 spec in `src/spec/` (shown at the bottom of the page): the original v1.5 spec
(`SEMA – Complete Specification … (v1.5)`) plus the changes in `docs/decisions.md`. Change the language → update both.

## Commands

```sh
npm test      # node:test, no install needed (Node >= 20)
npm start     # static server on http://localhost:8080 (PORT=… to change)
npm run bench # token benchmark; needs `npm install` (js-tiktoken, the only dev dependency)
```

There is no bundler and no transpiler. Browsers load `src/**` as native ES modules. The page and the tests need no
`node_modules`; only `scripts/bench.js` uses the dev dependency. Do not add other dependencies or a build step without asking the owner.

## Layout and module boundaries

```
index.html, styles.css         page shell and styles
src/data/                      PURE DATA — edit these to change the language
  lexicon.js                     spec roots with EN/HU forms + COMPOUNDS + HU_PARTICLE_VERBS; exports LEXICON
  lexicon-everyday.js            everyday-speech roots (one line each, see the w() helper); merged into LEXICON
  modifiers.js                   the 33 CV modifiers and their gloss labels
  digits.js                      spoken digit roots (+ negat, the minus sign)
  wire.js                        voice root -> SEMA-wire word (single-token English lemmas) and comparison words
  examples.js                    spec §9 valid sentences (+ EN/HU text), spec §10.4 invalid sentences
src/core/                      THE LANGUAGE ENGINE (spec §10.2 modules 1–5). No DOM, no translation.
  lexer.js → blocks.js → parser.js → serialize.js / frame.js
  wire.js                        SEMA-wire: lexWire, parseWire, serializeWire, toWire, toVoice (same AST as parse)
  index.js                       public API: lex, classifyBlock, parse, serialize, roundTrip, toJson, SemaError
src/agent/                     AGENT KIT. Depends on core + data. frame.js sparse agent frame; toolcall.js tool-call bridge;
                                 schema.js JSON Schema; index.js public API
bench/corpus.js                60 agent messages in English, JSON and SEMA-wire (benchmark + playground examples)
docs/agent/                    primer.md (system-prompt primer), sema-wire.gbnf (grammar for constrained decoding)
src/translate/                 TRANSLATION. Depends on core + data. No DOM.
  meaning.js                     AST → language-neutral "meaning" tree (the hub of all translation)
  render/en.js, render/hu.js     meaning → English / Hungarian text
  render/huMorph.js              tiny Hungarian morphology (harmony, case suffixes)
  interlinear.js                 AST → word-by-word gloss items
  fromSema.js                    SEMA text → { ast, text, gloss }
  toSema/en.js, toSema/hu.js     English / Hungarian text → meaning tree (heuristic analyzers)
  toSema/emit.js                 meaning tree → SEMA text
  toSema/lookup.js, shared.js    reverse lexicon index; tokenizer and clause splitting
  toSema.js                      text → { sema, unknown, notes, error }
src/voice/                     SEMA'S OWN VOICE. phonemes.js: text → timed segments (letters, stress, pitch);
                                 synth.js: segments → samples (formant synthesizer). Pure, no DOM; ui/speech.js plays it.
src/spec/                      THE v1.6 SPEC. text-en.js / text-hu.js hold the prose ({{placeholders}}); alphabet.js letters and
                                 modifier meanings; build.js fills tables from src/data and frames from core. No DOM.
src/conformance.js             spec §10.4 self-test (used by UI button and tests)
src/ui/                        DOM ONLY. app.js wires everything; astTree.js draws the SVG tree; pills.js token pills;
                                 builder.js drag-and-drop sentence builder; speech.js text-to-speech;
                                 theme.js light/dark; spec.js renders src/spec
tests/                         node:test suites
docs/decisions.md              how we resolved gaps/contradictions in the spec
```

Dependency direction is strictly `data ← core ← translate ← ui` (and `core ← voice ← ui`, `core ← agent ← spec ← ui`). Never import `ui` from `core`/`translate`,
and never touch the DOM outside `src/ui/`.

## The meaning tree is the hub

Both directions go through the same structure (documented at the top of `src/translate/meaning.js`):

```
SEMA ──parse──▶ AST ──toMeaning──▶ meaning ──render/en|hu──▶ English / Hungarian
English / Hungarian ──toSema/en|hu──▶ meaning ──emit──▶ SEMA ──parse──▶ (validated)
```

To add a new natural language (say German): add `de` forms to lexicon entries, write
`render/de.js` and `toSema/de.js` against the meaning tree, register them in `fromSema.js` / `toSema.js`,
add a mode button in `index.html`/`app.js`, and add tests.

## Common tasks

- **Change wire form**: `src/core/wire.js` (+ `docs/agent/primer.md` and `sema-wire.gbnf`). `tests/wire.test.js` checks that
  every voice sentence converts to wire and back to the same AST, and that `bench/corpus.js` parses.
- **Add a root**: also give it a wire word in `src/data/wire.js` and run `npm run bench -- --check` (it must be one token).

- **Add or change a root**: edit `src/data/lexicon.js` (spec roots) or `src/data/lexicon-everyday.js` (everything else).
  EN `syn` and HU `stems` drive reverse lookup. `tests/lexicon.test.js` enforces C…C, a 2-letter distance and the 300-root cap.
- **Builder / mobile**: design phone-first (44px targets, no hover-only actions); the input text stays the single source of truth.
- **Fix a bad English/Hungarian gloss**: usually lexicon data; otherwise `render/en.js` or `render/hu.js`.
- **EN/HU → SEMA picks the wrong thing**: `toSema/en.js` or `toSema/hu.js`. Add the sentence to `tests/translate.test.js` first.
- **Change grammar**: `src/core/parser.js` (+ `serialize.js` and `frame.js` if the AST shape changes). The
  §10.4 conformance test must keep passing, and `parse(serialize(ast))` must deep-equal `ast`.
- **SEMA sounds wrong**: tune the tables in `src/voice/phonemes.js` (formants, durations, pitch); `tests/speech.test.js` guards them.
- **Change the spec text**: edit both `src/spec/text-en.js` and `text-hu.js` (same chapter ids; `tests/spec.test.js` checks
  that every quoted sentence parses).
- **UI**: `src/ui/*`, `index.html`, `styles.css`. Pill colors are fixed by spec §10.3 (CSS variables).

## Rules

- Run `npm test` before you finish. All tests must pass; do not weaken or delete a test to get green.
- Keep `src/core` faithful to the spec. Where the spec is silent or self-contradictory, choose, implement,
  and record the choice in `docs/decisions.md`.
- AST nodes carry no source positions (that is what makes the round-trip check possible). Positions live on tokens and `SemaError`.
- Keep modules small and pure; prefer data tables over branching code.
- Comments explain *why*; the spec section number is a good anchor (e.g. `spec §5`).
