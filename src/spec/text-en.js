// SEMA v1.6 specification, English text. Built from spec v1.5 (project source) plus the changes in
// docs/decisions.md. {{placeholders}} are filled from src/data by src/ui/spec.js, so tables stay exact.
// Every <code> that ends in " ." must parse (tests/spec.test.js).

export const SPEC_EN = {
  title: 'SEMA v1.6 specification',
  lead: 'v1.5 plus all later changes. Tables are generated from the parser\'s data.',
  chapters: [
    {
      id: 'changes', title: 'What changed in v1.6',
      html: `
<ul>
  <li><b>Scope: everyday speech.</b> SEMA is no longer limited to machine control. It also covers everyday conversation (people, food, home, feelings, time, ideas). The grammar is unchanged; only the lexicon grew.</li>
  <li><b>Lexicon: {{rootCount}} concept roots</b> (v1.5: 60), plus 3 deictics and 11 digit roots. The cap stays at 300 concept roots.</li>
  <li><b>Free modifier order inside a block.</b> <code>tesada</code> = <code>tedasa</code>, <code>devaparu</code> = <code>rupadeva</code>. The canonical order is still used for output (§4.5).</li>
  <li><b>Modifiers may be written apart.</b> <code>te da sa konekt</code> = <code>tedasa konekt</code>. A run of separate CV syllables is one block (§4.6).</li>
  <li><b>Pronunciation of a.</b> <i>a</i> is always the same open /a/, in every position and in every word (§2).</li>
  <li><b>Stress.</b> v1.5 wrote <i>kon-FIRM</i>; by its own rule stress is on the first syllable: <i>KON-firm</i>.</li>
  <li><b>JSON frame extensions</b> for repeated cases, joined clauses, conditionals and nested <code>of</code>/<code>which</code> (§6).</li>
  <li><b>English and Hungarian texts aligned.</b> v1.5's two versions disagreed (JSON values, noise tiers, parser size); v1.6 has one set of facts.</li>
  <li><b>Unverified figures removed.</b> v1.5 quoted benchmark numbers (token counts, parse latency, confusion rates) measured outside the spec. They are not part of v1.6 (§7).</li>
</ul>`,
    },
    {
      id: 'intro', title: '1. Overview',
      html: `
<p>SEMA is a constructed language for logical speaking. It began as a spoken command language for machines; from v1.6 it also covers everyday speech.</p>
<ul>
  <li>23 lowercase Latin letters, no accents; <i>q</i>, <i>x</i> and <i>y</i> are forbidden.</li>
  <li>Fully phonetic: one letter, one sound. No silent letters, no spelling exceptions.</li>
  <li>No conjugation, declension, gender or formal/informal forms. Every concept is an invariant <b>root</b> that starts and ends with a consonant (<code>lern</code> = learning, <code>makin</code> = machine).</li>
  <li>A short <b>block</b> of consonant-vowel syllables in front of a root gives it its role:
    <code>va lern</code> "learn", <code>teka lern</code> "the learning material", <code>supe lern</code> "the learner", <code>nilo lern</code> "at the school".</li>
  <li>Stress always falls on the first syllable of a root; blocks are unstressed: <i>de-va START te-da-ka MA-kin</i>.</li>
  <li>A sentence without a subject means "I"; with the command mood <code>de</code> it means "you": <code>va konfirm .</code> "I confirm.", <code>deva start tedaka makin .</code> "Start the machine!"</li>
  <li>Compounds are head-final: the last root is the core, earlier roots narrow it. <code>sol vid</code> (sun + vision) = sunglasses.</li>
</ul>
<h4>Scope</h4>
<table><thead><tr><th>In scope</th><th>Not targeted</th></tr></thead><tbody>
<tr><td>Deterministic machine control, automation, robotics</td><td>Poetry, idioms, wordplay</td></tr>
<tr><td>Everyday statements, questions and requests (new in v1.6)</td><td>Replacing anyone's native language</td></tr>
<tr><td>Deterministic LL(2) grammar, verifiable AST and JSON</td><td>Probabilistic, ambiguous interpretation</td></tr>
</tbody></table>`,
    },
    {
      id: 'phonology', title: '2. Sounds and writing',
      html: `
<p>Exactly 23 lowercase ASCII letters: 5 vowels (a e i o u) and 18 consonants. Each letter has one invariant sound.</p>
{{alphabet}}
<h4>Stress and spelling</h4>
<ul>
  <li><b>Stress</b> is morphological: blocks (<code>va</code>, <code>tedaka</code>) and structural words (<code>ke</code>, <code>ze</code>, <code>ce</code>, <code>jo</code>) are unstressed; primary stress falls on the first syllable of every root and digit root (<i>START</i>, <i>MA-kin</i>, <i>KON-firm</i>, <i>PRIM</i>).</li>
  <li><b>Case</b>: SEMA text is lowercase. Capitals and punctuation other than the final period appear only inside quoted literals (<code>"config.yaml"</code>).</li>
  <li><b>Word boundary</b>: one space between tokens. In speech, a short pause. The modifiers of a block may also be separated by spaces (§4.6).</li>
  <li><b>Sentence end</b>: a standalone period, separated by a space.</li>
</ul>
<h4>Acoustic spacing</h4>
<ul>
  <li>No two modifiers of the same slot differ by only one phonological feature (vowel height, voicing or place).</li>
  <li>The only exceptions, ke/ku and zo/ze, are kept apart by position: ke and zo only open, ze only closes, ku opens a sentence.</li>
  <li>ru is the only r-initial modifier, hi the only h-initial and we the only w-initial one.</li>
</ul>`,
    },
    {
      id: 'tokens', title: '3. The five token types',
      html: `
<p>Every token can be classified by its shape alone, without a dictionary.</p>
<table><thead><tr><th>Type</th><th>Pattern</th><th>Examples</th></tr></thead><tbody>
<tr><td>Block</td><td>Only CV syllables: <code>^([bcdfghjklmnprstvwz][aeiou])+$</code>. Always ends in a vowel.</td><td><code>va</code> <code>pava</code> <code>tedaka</code> <code>rudeva</code></td></tr>
<tr><td>Root</td><td>At least 3 letters, starts and ends with a consonant: <code>^[bcdfghjklmnprstvwz].*[bcdfghjklmnprstvwz]$</code></td><td><code>lern</code> <code>makin</code> <code>min</code> <code>prim</code></td></tr>
<tr><td>Number</td><td>Digits with at most one decimal point, or spoken digit roots</td><td><code>3</code> <code>21.5</code> <i>dus prim dec pent</i></td></tr>
<tr><td>Literal</td><td>Text in double quotes, or a spoken spelling between <code>we</code> and <code>ze</code></td><td><code>"Anna"</code> <i>we kilo oskar ze</i></td></tr>
<tr><td>Terminator</td><td>A standalone period</td><td><code>.</code></td></tr>
</tbody></table>`,
    },
    {
      id: 'modifiers', title: '4. The 33 modifiers and blocks',
      html: `
<p>Every modifier is one consonant-vowel syllable. There are exactly 33 distinct ones. Modifiers combine into blocks; the eight structural words stand alone.</p>
<h4>4.1 Nominal block: case, [definiteness], [quantity], classifier</h4>
<p>Case and classifier are required; definiteness and quantity are optional.</p>
{{mod:nom}}
<h4>4.2 Predicate block: [ru] [tense] [aspect] [mood] va</h4>
<p><code>va</code> is required; every other slot is optional.</p>
{{mod:pred}}
<h4>4.3 Property block: [ru] la</h4>
<p>Describes the predicate (manner, speed, quality). It takes no case: <code>la rapid</code> "fast", <code>rula bon</code> "not well".</p>
{{mod:prop}}
<h4>4.4 Structural words</h4>
<p>Eight functions with seven sounds: <code>ku</code> opens a yes/no question as a word on its own and is the wh-determiner inside a nominal block.</p>
{{mod:struct}}
<h4>4.5 Modifier order inside a block (new in v1.6)</h4>
<ul>
  <li>The modifiers of one block may come in <b>any order</b>. <code>tedasa</code>, <code>tesada</code>, <code>datesa</code> and <code>sadate</code> are the same block.</li>
  <li>The block's kind comes from its anchor: <code>va</code> → predicate, <code>la</code> → property, a case marker → nominal.</li>
  <li>This is unambiguous because, within one kind, no syllable belongs to two slots.</li>
  <li>Each slot holds at most one modifier (<code>papava</code> is an error) and a block cannot mix kinds (<code>suva</code> is an error).</li>
  <li>Output (writing back, translation, readback) always uses the canonical order shown in 4.1–4.3.</li>
  <li>{{blockCount}}</li>
</ul>
<h4>4.6 Writing modifiers apart (new in v1.6)</h4>
<ul>
  <li>A block may be written as one word or as separate syllables: <code>te da sa konekt</code>, <code>teda sa konekt</code> and <code>tedasa konekt</code> are the same phrase. Order is still free: <code>de va ru test</code> = <code>rudeva test</code>.</li>
  <li>Rule: <b>every run of neighbouring CV words is one block.</b> This is unambiguous because a block is always followed by a root, number or literal, so two blocks never stand side by side. Roots end in a consonant, so a CV word is never a root.</li>
  <li>The structural words <code>ke hi zo ze ce jo we</code> are never modifiers, so they always end a run.</li>
  <li><code>ku</code> is both. <b>A lone <code>ku</code> at the start of a sentence is the question word</b>; anywhere else it is the wh-determiner of the block it stands in. <code>ku su da pe …</code> asks a yes/no question; for "which person" at the start, write <code>su ku pe …</code> or <code>sukupe …</code>.</li>
  <li>Output always writes each block as one word (<code>te da sa</code> → <code>tedasa</code>).</li>
</ul>`,
    },
    {
      id: 'syntax', title: '5. Sentence grammar',
      html: `
<h4>Phrases and compounds</h4>
<ul>
  <li>Every phrase starts with a block. A root without a block in front is a syntax error.</li>
  <li>Compounds are head-final: the rightmost root is the head; earlier roots narrow it. <code>nilo buten lern</code> "at the beautiful school", <code>tenuka sol vid</code> "a pair of sunglasses".</li>
  <li>The deictics <code>min</code> (I), <code>tun</code> (you) and <code>dit</code> (it, that) are never part of a multi-root compound.</li>
</ul>
<h4>Clauses and implicit subjects</h4>
<ul>
  <li>A clause has exactly one predicate block, at most one <code>su</code> phrase and at most one <code>te</code> phrase. Other cases (ga fo ni vi di) may repeat.</li>
  <li>Phrase order is free, because blocks mark every role.</li>
  <li>No <code>su</code> and no <code>de</code>: the subject is the speaker. <code>va konfirm .</code> "I confirm."</li>
  <li>No <code>su</code> but <code>de</code>: the subject is the addressee. <code>deva start tedaka makin .</code> "Start the machine!"</li>
  <li>A <code>di</code> possessor phrase must immediately precede the noun phrase it belongs to: <code>dipe min sudaka makin va zen la rapid .</code> "My machine is fast."</li>
</ul>
<h4>Subordination, logic and questions</h4>
<ul>
  <li><code>ke … ze</code> after a predicate is a complement clause (<code>va sav ke … ze</code> "I know that …"); after a noun phrase it is a relative clause, which refers back with <code>dit</code>. It may not follow a <code>la</code> phrase.</li>
  <li><code>hi … ze</code> holds a condition and is followed by exactly one consequence unit; group several clauses with <code>zo … ze</code>.</li>
  <li><code>ce</code> (AND) binds tighter than <code>jo</code> (OR). Followed by a root, number or literal they join inside a phrase (<code>tedaka makin ce serv</code>); otherwise they join clauses.</li>
  <li>Sentence-initial <code>ku</code> (yes/no) and nominal <code>ku</code> (wh) never occur in the same sentence, including nested clauses.</li>
</ul>
<h4>Numbers and literals</h4>
<ul>
  <li>A number before the head inside a compound is a count and must be an integer: <code>deva pren teka 3 leg .</code> "Take 3 books." <i>teka 2.5 leg</i> is an error.</li>
  <li>As a head, or after an abstract or place noun, decimals are allowed: <code>gasa 21.5</code>, <code>nilo kamer 3</code>.</li>
  <li>Spoken numbers use digit roots; <code>dec</code> is the decimal point: <i>dus prim dec pent</i> = 21.5.</li>
  <li>Literals (<code>"config.yaml"</code>, <i>we kilo oskar ze</i>) can only be the head (last element) of a phrase.</li>
</ul>`,
    },
    {
      id: 'frame', title: '6. AST → JSON frame',
      html: `
<p>Each sentence compiles deterministically to a JSON frame.</p>
<table><thead><tr><th>Field</th><th>Type</th><th>Source</th></tr></thead><tbody>
<tr><td>action</td><td>{head, modifiers}</td><td>Head and narrowing roots of the predicate</td></tr>
<tr><td>neg</td><td>boolean</td><td><code>ru</code> in the predicate block</td></tr>
<tr><td>tense</td><td>"present" | "past" | "future"</td><td>na / pa / fu (default "present")</td></tr>
<tr><td>aspect</td><td>null | "progressive" | "perfect"</td><td>go / ja</td></tr>
<tr><td>mood</td><td>null | "can" | "must"</td><td>li / de</td></tr>
<tr><td>subject</td><td>object</td><td><code>su</code> phrase, or {"implicit": "speaker" | "addressee"}</td></tr>
<tr><td>object, to, from, at, with_tool</td><td>object | null</td><td>te, ga, fo, ni, vi phrases</td></tr>
<tr><td>manner</td><td>{head, neg} | null</td><td><code>la</code> phrase</td></tr>
<tr><td>that</td><td>frame | null</td><td><code>ke … ze</code> after the predicate</td></tr>
<tr><td>which, of</td><td>null (top level)</td><td>Nested on the noun they belong to (v1.6)</td></tr>
<tr><td>is</td><td>{head, modifiers}</td><td>Head of a noun phrase</td></tr>
<tr><td>question</td><td>null | "yes_no" | "wh"</td><td>initial ku / nominal ku</td></tr>
</tbody></table>
<h4>v1.6 extensions</h4>
<ul>
  <li>A case that occurs more than once (two <code>ni</code> phrases) becomes an array.</li>
  <li>Joined clauses: <code>{logic: "and" | "or", items}</code>. Conditionals: <code>{logic: "if", condition, then}</code>. Several sentences: an array of frames. <code>zo … ze</code> leaves no trace.</li>
  <li><code>of</code> and <code>which</code> are nested on the noun phrase they modify (<code>object.of</code>); top-level <code>of</code>/<code>which</code> stay <code>null</code>.</li>
  <li>Coordination inside a phrase: <code>is</code> becomes <code>{logic, items: [{head, modifiers}]}</code>.</li>
</ul>
<h4>Example 1: <code>rudeva start tedaka makin .</code></h4>
{{frame:rudeva start tedaka makin .}}
<h4>Example 2: <code>deva fiks tesa varm gasa 21.5 nilo kamer 3 .</code></h4>
{{frame:deva fiks tesa varm gasa 21.5 nilo kamer 3 .}}`,
    },
    {
      id: 'safety', title: '7. Safety and readback',
      html: `
<ul>
  <li><b>Positive abort.</b> Never rely on negation for an emergency stop: a lost <code>ru</code> flips the meaning. Use the positive root: <code>deva stop .</code></li>
  <li><b>Closed-loop readback.</b> A machine never runs an irreversible action silently. It reads the decoded command back in the operator's own language.</li>
  <li><b>Confirm or abort.</b> The operator answers <code>va konfirm .</code> ("I confirm.") to execute, or <code>deva stop .</code> ("Stop!") to cancel, like the AFFIRM / NEGATIVE convention of aviation radio.</li>
  <li><b>Error detection.</b> Most single-syllable slips produce a block or sentence that does not parse, so they are rejected instead of executed.
    v1.5's confusion figures (418 legal blocks, 0 of 410,078 undetected corruptions, 91.3%, 62.5%) were computed for fixed modifier order and must be measured again for v1.6.</li>
</ul>
<h4>Open validation work</h4>
<ul>
  <li>Speech-recognition tests with at least 10 speakers of different native languages in quiet, 65 dB and 85 dB noise.</li>
  <li>Learnability: 90% valid sentences on first attempt after two hours of instruction.</li>
  <li>Translation: 100 natural-language commands into valid SEMA with constrained decoding.</li>
</ul>`,
    },
    {
      id: 'grammar', title: '8. Formal grammar (LL(2) EBNF)',
      html: `
<pre>Text       ::= Sentence+
Sentence   ::= ["ku"] Expr "."
Expr       ::= AndTerm ("jo" AndTerm)*
AndTerm    ::= Unit ("ce" Unit)*
Unit       ::= "zo" Expr "ze"
             | "hi" Expr "ze" Unit
             | Clause
Clause     ::= Phrase+
Phrase     ::= Block Coord ["ke" Expr "ze"]
Coord      ::= Compound (("ce" | "jo") Compound)*
Compound   ::= (Root | IntNumber)* (Root | Number | Literal)
Block      ::= PredBlock | PropBlock | NomBlock
PredBlock  ::= any order of { ["ru"], [Tense], [Aspect], [Mood], "va" }
PropBlock  ::= any order of { ["ru"], "la" }
NomBlock   ::= any order of { Case, [Det], [Quantity], Classifier }
Case       ::= "su" | "te" | "ga" | "fo" | "ni" | "vi" | "di"
Tense      ::= "na" | "pa" | "fu"
Aspect     ::= "go" | "ja"
Mood       ::= "li" | "de"
Det        ::= "da" | "nu" | "ku"
Quantity   ::= "mo" | "to"
Classifier ::= "ka" | "pe" | "sa" | "lo"
Root       ::= C (C | V)+ C
IntNumber  ::= Digit+ | DigitRoot+
Number     ::= Digit+ ["." Digit+] | DigitRoot+ ["dec" DigitRoot+]
Literal    ::= '"' char* '"' | "we" token* "ze"</pre>
<p>"any order of {…}" means each listed item at most once (bracketed ones optional, the others required), in any sequence. The canonical sequence is the one listed. A block may be written as one word or as separate CV syllables; neighbouring CV words always form one block (§4.6).</p>
<h4>Context rules</h4>
<ol>
  <li>A clause has exactly one predicate block.</li>
  <li>A clause has at most one <code>su</code> and at most one <code>te</code> phrase.</li>
  <li>A <code>di</code> phrase must immediately precede the noun phrase it modifies.</li>
  <li>In-phrase <code>ce</code>/<code>jo</code> only when a root, number or literal follows; otherwise they join clauses.</li>
  <li>No <code>ke … ze</code> after a <code>la</code> phrase.</li>
  <li>Deictics (<code>min</code>, <code>tun</code>, <code>dit</code>) are never inside a multi-root compound.</li>
  <li>A count before a head must be an integer.</li>
  <li>Sentence-initial <code>ku</code> and nominal <code>ku</code> are mutually exclusive in the whole sentence.</li>
  <li>Inside a block, each slot is filled at most once, and the block has exactly one kind (new in v1.6).</li>
</ol>
<h4>Conformance</h4>
<ul>
  <li>Round trip: <code>parse(serialize(ast))</code> must deep-equal <code>ast</code> for every valid input.</li>
  <li>All sentences in §10 must be accepted and all rejected sentences must be rejected. The playground's "Run self-test" button checks this.</li>
</ul>`,
    },
    {
      id: 'lexicon', title: '9. Lexicon',
      html: `
<p>Every root follows the C…C rule (at least 3 letters, starts and ends with a consonant, no q/x/y), differs from every other root by at least 2 letters, and maps to one concept. v1.6 has {{rootCount}} concept roots (cap: 300).</p>
<h4>Digit roots</h4>
{{digits}}
<h4>Deictics</h4>
{{deictics}}
<h4>Concept roots</h4>
<p>Class is the usual classifier for the root as a noun.</p>
{{lexicon}}`,
    },
    {
      id: 'examples', title: '10. Reference sentences',
      html: `
<h4>Valid</h4>
{{valid}}
<h4>Must be rejected</h4>
{{invalid}}`,
    },
  ],
};
