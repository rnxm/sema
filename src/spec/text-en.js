// SEMA v2.0 specification, English text. Built from spec v1.5 (project source) plus the changes in
// docs/decisions.md. {{placeholders}} are filled from src/data by src/ui/spec.js, so tables stay exact.
// Every <code> that ends in " ." must parse, and every <code class="wire"> must parse as SEMA-wire (tests/spec.test.js).

export const SPEC_EN = {
  title: 'SEMA v2.1 specification',
  lead: 'v1.5 plus all later changes. Tables are generated from the parser\'s data.',
  chapters: [
    {
      id: 'changes', title: 'What changed in v2.1 and v2.0',
      html: `
<p><b>v2.1:</b> a new written form, SEMA-english: SEMA-wire with frequency codes (§12). It saves characters, not tokens.</p>
<h4>v2.0</h4>
<p>v2.0 makes SEMA usable as a message language between AI agents: deterministic like JSON, and cheaper in tokens than English.</p>
<ul>
  <li><b>Two surface forms, one grammar.</b> SEMA-voice is the spoken form of v1.6. SEMA-wire is a compact written form for agents. Both parse to the same syntax tree and convert into each other (§11).</li>
  <li><b>Wire vocabulary.</b> Every concept root has a wire word: an English lemma that is one token in common LLM tokenizers (<code>makin</code> → <code class="wire">machine</code>). Other lowercase words are open-class roots.</li>
  <li><b>Values.</b> Negative numbers and exponents (<code>-5</code>, <code>1.5e3</code>; spoken <i>negat pent</i>), references to earlier messages (<code>#12</code>) and embedded JSON values (§3, §5).</li>
  <li><b>Comparisons.</b> Six roots: <code>mazor subor mazeg meneg bilanc dispar</code> (&gt; &lt; ≥ ≤ = ≠), written <code class="wire">gt lt ge le eq ne</code> in wire form (§5).</li>
  <li><b>Scope rule.</b> Negation, quantifiers and <code>ku</code> scope over what follows them in their clause (§5).</li>
  <li><b>Agent frame.</b> A sparse, typed JSON frame with a JSON Schema, and a mapping to tool calls (§11.4).</li>
  <li><b>Measured.</b> On 60 typical agent messages, SEMA-wire uses 9% fewer tokens than terse English and 46% fewer than hand-written minified JSON (o200k and cl100k, <code class="wire">npm run bench</code>).</li>
</ul>
<h4>Changes in v1.6</h4>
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
<p>Every voice token can be classified by its shape alone, without a dictionary. (Wire form uses a closed list of function words instead, §11.)</p>
<table><thead><tr><th>Type</th><th>Pattern</th><th>Examples</th></tr></thead><tbody>
<tr><td>Block</td><td>Only CV syllables: <code>^([bcdfghjklmnprstvwz][aeiou])+$</code>. Always ends in a vowel.</td><td><code>va</code> <code>pava</code> <code>tedaka</code> <code>rudeva</code></td></tr>
<tr><td>Root</td><td>At least 3 letters, starts and ends with a consonant: <code>^[bcdfghjklmnprstvwz].*[bcdfghjklmnprstvwz]$</code></td><td><code>lern</code> <code>makin</code> <code>min</code> <code>prim</code></td></tr>
<tr><td>Number</td><td>Digits with an optional minus, at most one decimal point and an optional exponent; or spoken digit roots</td><td><code>3</code> <code>21.5</code> <code>-5</code> <code>1.5e3</code> <i>dus prim dec pent</i></td></tr>
<tr><td>Literal</td><td>Text in double quotes, or a spoken spelling between <code>we</code> and <code>ze</code></td><td><code>"Anna"</code> <i>we kilo oskar ze</i></td></tr>
<tr><td>JSON value (v2.0)</td><td>A JSON object or array, written inline. Like a literal, only as the head of a phrase.</td><td><code>{"retries":3}</code></td></tr>
<tr><td>Reference (v2.0)</td><td><code>#</code> followed by letters, digits, <code>_ . -</code>: an earlier message or a known entity</td><td><code>#12</code> <code>#run-7</code></td></tr>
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
  <li>Spoken numbers use digit roots; <code>dec</code> is the decimal point: <i>dus prim dec pent</i> = 21.5. <code>negat</code> first makes the number negative: <i>negat pent</i> = -5 (v2.0).</li>
  <li>Exponents (<code>1.5e3</code>) exist only in writing.</li>
  <li>Literals (<code>"config.yaml"</code>, <i>we kilo oskar ze</i>) and JSON values can only be the head (last element) of a phrase.</li>
</ul>
<h4>Comparisons (v2.0)</h4>
<p>Comparisons are predicates: the subject is compared with the object. <code>hi susa power va mazor teka 90 ze deva stop tetosa task .</code> "If the power is above 90, stop all tasks."</p>
<table><thead><tr><th>Root</th><th>Wire</th><th>Meaning</th></tr></thead><tbody>
<tr><td><code>mazor</code></td><td><code class="wire">gt</code></td><td>greater than</td></tr>
<tr><td><code>subor</code></td><td><code class="wire">lt</code></td><td>less than</td></tr>
<tr><td><code>mazeg</code></td><td><code class="wire">ge</code></td><td>at least</td></tr>
<tr><td><code>meneg</code></td><td><code class="wire">le</code></td><td>at most</td></tr>
<tr><td><code>bilanc</code></td><td><code class="wire">eq</code></td><td>equal to</td></tr>
<tr><td><code>dispar</code></td><td><code class="wire">ne</code></td><td>not equal to</td></tr>
</tbody></table>
<h4>Scope (v2.0)</h4>
<ul>
  <li><b>Linear scope.</b> <code>ru</code>, the quantifiers <code>mo</code> and <code>to</code>, the determiners <code>nu</code> and <code>ku</code> scope over everything that follows them in their clause, and over nothing before it.</li>
  <li><code>rudeva delet tenuka fail .</code> "Delete no file" (not: there is a file you must not delete). <code>rudeva delet tetoka fail .</code> "Do not delete all files" (some may be deleted).</li>
  <li>A <code>ke … ze</code>, <code>hi … ze</code> or <code>zo … ze</code> clause is its own scope: operators outside do not reach into it, and operators inside do not reach out.</li>
  <li><code>ce</code> binds tighter than <code>jo</code>; <code>hi … ze</code> takes exactly one unit (§5, unchanged).</li>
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
Compound   ::= (Root | IntNumber | Reference)* (Root | Number | Literal | Reference)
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
IntNumber  ::= ["-"] Digit+ | ["negat"] DigitRoot+
Number     ::= ["-"] Digit+ ["." Digit+] [("e" | "E") ["+" | "-"] Digit+]
             | ["negat"] DigitRoot+ ["dec" DigitRoot+]
Literal    ::= '"' char* '"' | "we" token* "ze" | Json
Json       ::= a JSON object or array (RFC 8259)
Reference  ::= "#" (letter | digit | "_" | "." | "-")+</pre>
<p>A Reference may stand wherever a Root may; a Json value, like any Literal, only as the head.</p>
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
    {
      id: 'wire', title: '11. SEMA-wire: the written form for AI agents',
      html: `
<p>SEMA-wire is SEMA written for machines that read and write tokens. It has the same grammar and the same syntax tree as spoken SEMA (SEMA-voice), with three differences: flags are separate words, defaults may be left out, and roots are written as English lemmas. Every message still has exactly one parse.</p>
<table><thead><tr><th>Voice</th><th>Wire</th></tr></thead><tbody>
<tr><td><code>deva start tedaka makin .</code></td><td><code class="wire">de start da machine</code></td></tr>
<tr><td><code>rudeva delet tenuka fail .</code></td><td><code class="wire">ru de delete nu file</code></td></tr>
<tr><td><code>hi susa power va mazor teka 90 ze deva stop tetosa task .</code></td><td><code class="wire">hi power gt 90 ze de stop to task</code></td></tr>
<tr><td><code>va konfirm .</code></td><td><code class="wire">confirm</code></td></tr>
</tbody></table>
<h4>11.1 Words</h4>
<ul>
  <li><b>Function words</b> are a closed list: the modifiers <code class="wire">su te ga fo ni vi di da nu ku mo to ka pe sa lo na pa fu go ja li de va ru la</code>, the structural words <code class="wire">ke ze hi zo ce jo</code> and the comparisons <code class="wire">gt lt ge le eq ne</code>. <code>we</code> is reserved (spoken spelling is voice-only).</li>
  <li><b>Every other lowercase word is a root.</b> A listed wire word (§11.6) stands for its voice root; any other word is an <b>open-class root</b> with its ordinary meaning (<code class="wire">summarize</code>). Open-class roots have no voice form unless they are valid, unused voice roots.</li>
  <li>Roots joined by <code>-</code> form one compound: <code class="wire">sun-glass</code>. A verb made of several roots must be written this way.</li>
  <li><b>Values</b>: numbers (<code>-5</code>, <code>1.5e3</code>), references (<code>#12</code>), JSON (<code>{"retries":3}</code>), quoted text (<code>"two words"</code>), and <b>bare identifiers</b>: a word with a capital, digit, <code>. _ / : @ +</code> or <code>-</code> is a literal without quotes (<code>config.yaml</code>, <code>Anna</code>, <code>/tmp/out.csv</code>).</li>
  <li>A <b>newline</b> or a standalone <code>.</code> ends a message.</li>
</ul>
<h4>11.2 Segments</h4>
<p>A clause is a row of segments. A segment is a run of flags followed by its value. What the flags contain decides the segment's role:</p>
<table><thead><tr><th>Flags</th><th>Segment</th><th>Example</th></tr></thead><tbody>
<tr><td>a case marker (su te ga fo ni vi di)</td><td>that case</td><td><code class="wire">de copy app.py ga staging server</code></td></tr>
<tr><td>la, ru la</td><td>property</td><td><code class="wire">server va be la down</code></td></tr>
<tr><td>va, ru, tense, aspect, mood, or a comparison word</td><td>predicate: the next word is the verb</td><td><code class="wire">task 42 pa fail</code></td></tr>
<tr><td>none, or only da nu ku mo to ka pe sa lo</td><td>positional: subject before the verb, object after it</td><td><code class="wire">anna-bot va send report</code></td></tr>
</tbody></table>
<ul>
  <li>If a clause has no predicate flag and no comparison, its <b>first unflagged word is the verb</b>: <code class="wire">test file</code> "I test the file", <code class="wire">confirm</code> "I confirm". To put a subject first, give the verb a flag: <code class="wire">build va pass</code>.</li>
  <li>The <b>verb is one word</b> (or one hyphen compound). The words after it start the object: <code class="wire">de start machine</code>.</li>
  <li>A run of values with no flag between them is <b>one compound</b>, head last, as in voice: <code class="wire">de set temperature ga -5 ni room 3</code>.</li>
  <li>The <b>classifier</b> may be left out; it defaults to the usual class of the last lexicon root of the phrase (thing if none). <b>Definiteness</b> is unspecified unless written.</li>
  <li>After <code class="wire">ce</code> or <code class="wire">jo</code>, a value continues the phrase (<code class="wire">de stop machine ce server</code>); a flag starts a new clause (<code class="wire">de stop machine ce de start server</code>). So a clause after ce/jo must start with a flag: <code class="wire">confirm ce su task 42 va be la done</code>.</li>
  <li>A sentence-initial lone <code class="wire">ku</code> asks a yes/no question (<code class="wire">ku backup pa finish</code>). After another flag, <code class="wire">ku</code> means "which" (<code class="wire">su ku pe be pa write app.py</code>), as in voice §4.6.</li>
</ul>
<h4>11.3 Conversion</h4>
<ul>
  <li>Voice → wire is always possible and lossless, except that spoken digits and spellings are written as digits and quoted text.</li>
  <li>Wire → voice is possible when every root is a lexicon root or a valid voice root.</li>
  <li>Output is canonical: flags in the order of §4, the classifier only when it differs from the default, the case marker left out where position says it.</li>
</ul>
<h4>11.4 Agent frame and tool calls</h4>
<p>The agent frame is the execution frame of §6 made compact for agents: nulls, false values and defaults are left out, roots are wire words, numbers are JSON numbers, embedded JSON is parsed, a one-part value is a scalar and <code class="wire">task 42</code> becomes <code>{"task": 42}</code>. A JSON Schema ships in <code>src/agent/schema.js</code>.</p>
{{agentFrame:hi cpu load gt 90 ze de stop to task}}
<p>A request maps to a tool call: the action is the tool name, the other fields are its arguments, and arguments outside the frame's slots travel as one JSON value in <code class="wire">vi</code>: <code class="wire">de repeat task 42 vi {"delay_min":5}</code> ↔ <code>{"name":"repeat","arguments":{"object":{"task":42},"with_tool":{"delay_min":5}}}</code>.</p>
<h4>11.5 Token cost</h4>
<p>Measured with <code class="wire">npm run bench</code> on the 60 messages in <code>bench/corpus.js</code> (o200k; cl100k within 1%):</p>
<table><thead><tr><th>Form</th><th>Tokens</th><th>vs English</th></tr></thead><tbody>
<tr><td>English, terse</td><td>499</td><td>0%</td></tr>
<tr><td>JSON, hand-written, minified</td><td>843</td><td>+69%</td></tr>
<tr><td>SEMA-wire</td><td>456</td><td>−9%</td></tr>
</tbody></table>
<p>Every wire word and function word is a single token, with its leading space, in o200k and cl100k (<code class="wire">npm run bench -- --check</code>). Claude's tokenizer is counted when an API key is set.</p>
<h4>11.6 Wire words</h4>
{{wireWords}}`,
    },
    {
      id: 'english', title: '12. SEMA-english: frequency-coded wire',
      html: `
<p>SEMA-english is SEMA-wire with the most frequent pieces replaced by short codes, like a shorthand. It parses to the same syntax tree. Decoding is a word-for-word expansion back to SEMA-wire, so it stays deterministic.</p>
<table><thead><tr><th>Wire</th><th>SEMA-english</th></tr></thead><tbody>
<tr><td><code class="wire">ru de delete nu file</code></td><td><code>i delete h file</code></td></tr>
<tr><td><code class="wire">hi da power gt 90 ze de stop to task</code></td><td><code>hi d power gt 90 ze a stop to task</code></td></tr>
<tr><td><code class="wire">de wait ce su me va be la busy</code></td><td><code>a wait ce j n e m g busy</code></td></tr>
</tbody></table>
<h4>12.1 Rules</h4>
<ul>
  <li><b>A lone lowercase letter is always a code.</b> <code>a</code>–<code>j</code> stand for the 10 most frequent flag runs in SEMA-wire messages; <code>k</code>–<code>z</code> stand for the 16 SEMA-wire words that are most frequent in English. Flag codes and word codes never share a letter, so a code's meaning does not depend on its position.</li>
  <li><b>No code has two letters.</b> Two letters are flags. Less frequent words get a 3-letter code drawn from their own letters (<code>rit</code> = right) or keep their wire spelling.</li>
  <li>A flag code replaces a whole run: <code>i</code> = <code class="wire">ru de</code>. A run with no code is written with wire flags.</li>
  <li>Everything else is written as in SEMA-wire: other flags and words, numbers, references, quoted text, JSON. Capitalized words are literals, so <code>Table</code> is the name "Table", not a code.</li>
  <li>A word spelled like a code has no SEMA-english form; write it in SEMA-wire, or quote it as a literal.</li>
</ul>
<h4>12.2 How the codes were chosen</h4>
<ul>
  <li>Flag runs are ranked by how often they occur in the benchmark corpus and the reference sentences, written in wire form.</li>
  <li>Words are ranked by English word frequency (the wordfreq Zipf scale). A 3-letter code is used only when it is one token with its leading space in o200k and cl100k, and is not a common English word, so a code never costs more tokens than its word.</li>
  <li>The tables are generated by <code>scripts/english-codes.py</code>.</li>
</ul>
<h4>12.3 Cost</h4>
<p>On the 60 benchmark messages SEMA-english uses 455 tokens (wire: 456, English: 499) and 1,662 characters (wire: 1,836, English: 2,035). Common words and flags are already single tokens, so codes save characters (9% against wire, 18% against English), not tokens.</p>
<h4>12.4 Flag codes</h4>
{{englishFlags}}
<h4>12.5 Word codes</h4>
{{englishWords}}`,
    },
  ],
};
