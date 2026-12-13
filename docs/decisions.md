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
