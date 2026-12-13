# Design decisions

Where SEMA v1.5 is silent or contradicts itself, the playground does the following. Change a decision
by updating the code **and** this file.

## Parser and JSON frame

| Gap in the spec | What we do |
| --- | --- |
| Frame has one slot per case, but a clause may contain several `ga`/`ni`/… phrases | The slot becomes an array when the case repeats. |
| No frame shape for `ce`/`jo`-joined clauses, `hi … ze` conditionals, or several sentences | `{ logic: 'and' \| 'or', items }`, `{ logic: 'if', condition, then }`; several sentences → array of frames. `zo … ze` groups leave no trace (the tree shape already groups). |
| `of` and `which` are listed as top-level frame fields, but they belong to a noun | Nested on the nominal they modify (`object.of`, `object.which`). Top-level `of`/`which` stay `null` for spec compatibility. |
| Intra-phrase `ce`/`jo` (`tedaka makin ce serv`) has no frame shape | `is` becomes `{ logic, items: [{ head, modifiers }] }`; `ce` binds tighter than `jo`. |
| Example frames include `question` but not `logic` | Single-clause frames follow the spec examples exactly (no `logic` key). |
| `ku` (yes/no) vs nominal `ku` (wh) | Mutual exclusion checked across the whole sentence, including nested clauses (spec §10.4 #5). |
| Error messages | Every `SemaError` carries `start`/`end` character offsets for the error inspector. |

## Translation

- **Literal by design.** English and Hungarian output is a gloss, not idiomatic text. Hungarian verbs are not
  conjugated for person; commands use the infinitive (`Elindítani a gépet!`), which is also a real Hungarian command form.
- **`pa` + `ja` (`pajava`)** is glossed as "have already …" because spec example 21 translates it that way.
- **Stress** follows the spec's rule (first syllable of every root). The spec's own `kon-FIRM` contradicts that; we print `KON-firm`.
- **EN/HU → SEMA is heuristic.** It reproduces 14 of the 25 spec examples exactly in each language and always
  yields parseable SEMA for all 25. Most differences are places where the spec's SEMA drops an article that
  the natural sentence has (`Set the temperature` → we emit `tedasa varm`, the spec has `tesa varm`) or adds
  context the sentence does not state (`fail` in example 15). Unknown words are reported, never invented.
- **Durations**: "for 10 minutes" / "10 percre" map to `ni` (spec example 11), not `ga`.
- **Clock time**: "at 22:00" / "22 órakor" map to `nisa hor 22` (spec example 10).
- **Imperatives**: an English clause that starts with a verb and has no subject becomes `de` (spec examples 7–17
  end in "." yet are commands). In Hungarian, imperative verb forms or a final "!" do the same.
- **Subjects**: "I" without `de` and "you" with `de` are dropped, because SEMA's implicit-subject rule restores them.

## Extended lexicon

The spec lists 60 concept roots but allows 60 to 300. `src/data/lexicon.js` adds 54 more (114 in all) for everyday smart-home and
device commands (doors, windows, sensors, update, wait, call, night, week, true/false, empty/full and so on).
They are not part of spec v1.5. Each one follows the C…C rule and stays at least 2 letters away from every other root
and digit root; `tests/lexicon.test.js` checks both.

## SEMA covers everyday speech, not only machine commands

Dominik decided (2026-12-12) that SEMA should express everyday speech as well as device commands.
`src/data/lexicon-everyday.js` adds 172 roots for daily actions, people and family, food, home, places,
body and feelings, qualities, colours, time and ideas, bringing the lexicon to 286 concept roots, inside
the spec's 60–300 range. Grammar is unchanged: everyday sentences use the same blocks as commands
(`va liub tesa muzik .` = "I love music."). Roots borrow from Latin, Romance and Slavic words and follow
the same C…C and 2-letter-distance rules as the spec roots.

## Text-to-speech: SEMA has its own voice

SEMA is spoken by its own formant synthesizer (`src/voice/`), not by a borrowed language's voice. Because
every letter has one sound (spec §2), speech needs no dictionary: `phonemes.js` maps each letter to an
acoustic target (vowel formants for /a e i o u/, noise bands for /s ʃ f/, closure-burst-aspiration for
stops, a tap for /r/), adds spec stress (first syllable of each root and digit root: longer, higher),
a falling pitch line, and a final rise for `ku` questions. `synth.js` renders that with a Klatt-style
cascade of three resonators plus a noise resonator, and the UI plays it with Web Audio. Result: every SEMA
sentence sounds the same in every browser, including views with no system voices, and it is robotic.
English and Hungarian still use real voices (the Claude artifact voice where offered, else Web Speech).

## Modifiers inside a block can come in any order (2026-12-12)

Dominik asked for this. The spec (§10.2) fixes the order of modifiers inside a block, e.g.
case → det → qty → classifier, so `tedasa` was valid and `tesada` was not. The playground now accepts
them in any order: `tesada` = `tedasa`, `devaparu` = `rupadeva`. This stays unambiguous in writing because
within one block kind no syllable belongs to two slots. The kind comes from the anchor: `va` → predicate,
`la` → property, a case marker → nominal. Each slot may still be filled only once, and a block may not mix
kinds (`suva` is an error). Output (serialize, translation, the builder) always writes the canonical order,
so typed blocks come back normalized. Trade-off: in fixed order the block's last syllable (`va`, `la` or
the classifier) marks where a block ends when spoken. With free order a listener relies on the pause
between words, which the spec already requires (§ orthography: one space between tokens).

## SEMA v1.6 (2026-12-12)

Dominik declared the current language v1.6. The full v1.6 specification, in English and Hungarian, is
`src/spec/` and is shown at the bottom of the playground. It is the v1.5 source spec (both the English .txt and the
Hungarian PDF) plus every decision in this file. Where the two v1.5 texts disagreed, v1.6 follows the English text and
the engine: JSON `aspect`/`mood` are `null | progressive | perfect` and `null | can | must` (the Hungarian text said
`simple`/`declarative`), noise tiers are quiet/65 dB/85 dB. `a` is always /a/. Business claims and benchmark figures measured
outside the spec (token counts, latency, the 418/410,078/91.3%/62.5% confusion figures, which assumed fixed modifier order)
are not part of v1.6; the confusion figures must be measured again. Tables in the spec are generated from `src/data`,
so they never disagree with the parser.

## Modifiers may be written apart (2026-12-13)

Dominik asked why flags could not be separated, e.g. `te da sa konekt` for `tedasa konekt`. They now can. Rule: every
run of neighbouring CV words is one block (`lexer.js`, `joinSplitBlocks`). It is unambiguous because a phrase is always a
block followed by a root, number or literal, so two blocks are never adjacent, and roots end in a consonant, so a CV
word is never a root. Structural words other than `ku` are not modifiers, so they end a run. `ku` is both the yes/no
question word and the wh-determiner: a lone `ku` at the start of a sentence is the question word, anywhere else it joins
its block (`su ku pe` = `sukupe`). Output still writes each block as one word. Spec §4.6 in both languages.

## SEMA v2.0: a written form for AI agents (2026-12-13)

Dominik's goal: SEMA should be a mostly deterministic, low-token language that AI agents can use to talk to each other,
better than English and close to JSON or tool calls. He approved the proposal
(https://claude.ai/artifact/CWaqdTKWwLxPaLgFQrrR48) with these choices:

- **Two forms, one AST.** SEMA-voice (v1.6, spoken) is unchanged. SEMA-wire (`src/core/wire.js`, spec §11) writes the
  same tree compactly: flags as separate words, defaults left out, roots as English lemmas. Voice → wire is lossless
  except that spoken digits and spellings become digits and quoted text (`surfaceFree` in tests).
- **English-lemma wire words**, each a single token with its leading space in o200k and cl100k (`npm run bench -- --check`).
  Measured on the probe: SEMA-shaped wire roots cost about 14% more. Other lowercase words are open-class roots, marked
  `open: true` in the AST so that wire `fail` (the English word) is not voice `fail` (= file).
- **Positional subject and object.** Unflagged phrase before the verb = subject, after it = object. The verb is the word
  after a predicate flag or comparison; without one, the clause's first unflagged word. This is the step that takes wire
  below English (92 vs 108 tokens on the probe).
- **Closed function-word list** instead of shape classification, so roots like `file` and `code` are possible in wire.
- **v2.0** because wire relaxes the C…C rule and the required classifier.

Also in v2.0, for both forms: negative numbers and exponents (`negat` when spoken), comparison roots
(`mazor subor mazeg meneg bilanc dispar` = gt lt ge le eq ne; always verbs in wire), references `#12`, embedded JSON
values (head only, like literals), and the linear scope rule (spec §5). The lexicon is now 292 concept roots.

Choices made while building it:
- After `ce`/`jo` a value continues the phrase and a flag starts a clause (the voice rule). The wire serializer therefore
  writes a flag (`va`, or keeps `su`) at the start of a clause that follows `ce`/`jo`.
- A positional phrase that would begin with `ku` keeps its case marker, so it is not read as the yes/no question word.
- The agent frame (`src/agent/frame.js`) is a separate, sparse frame; the v1.6 execution frame is unchanged for spec
  compatibility. `{"task": 42}` stands for the compound `task 42`.
- `npm run bench` uses js-tiktoken, the first dev dependency. The page and the tests still need no install.
- Not done yet: an LLM eval (an agent writes wire from the primer, another acts on it) and Claude token counts. Both need
  an Anthropic API key in the environment; `npm run bench` adds Claude counts when `ANTHROPIC_API_KEY` is set.

## SEMA-english and PNG export (v2.1, 2026-12-13)

Dominik asked for SEMA-english: a frequency-shortened form of English with SEMA-wire's structure. The most common words
become 1 character or 3+ characters (never 2, since 2 letters are flags), and the 10 most common flag combinations become
the first 10 letters. His example used "a" both for the top flag run and for the top word ("a b" = "tedaka Table"),
which would make a lone letter's meaning depend on its position. Chosen rule (spec §12), fully positional-free:

- `a`–`j` = the 10 most frequent flag runs in wire messages; `k`–`z` = the 16 wire words most frequent in English (wordfreq).
  A lone lowercase letter is always a code. Capitalized words stay literals (`Table`).
- 3-letter codes for the next most frequent words of 5+ letters, but only when the code is one token in o200k and cl100k
  and not a common English word. Most abbreviations ("rgh", "wrl") are 2 tokens, which would cost more than the word.
- SEMA-english is a word-for-word expansion to SEMA-wire (`expandEnglish`), so it shares wire's parser and AST.
- Measured on the 60 benchmark messages: 455 tokens (wire 456, English 499) and 1,662 characters (wire 1,836,
  English 2,035). It saves characters, not tokens: common words and flags are already single tokens.

AST trees can be downloaded as PNG. The tree is styled by CSS variables, which an SVG drawn into a canvas cannot see,
so the export copies the live tree's computed styles onto a clone (`astToPng`); the PNG follows the current theme.
