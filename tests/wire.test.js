import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, serialize, SemaError } from '../src/core/index.js';
import { parseWire, serializeWire, toWire, toVoice, surfaceFree, WIRE_FUNCTION_WORDS } from '../src/core/wire.js';
import { toAgentFrame, toToolCall, fromToolCall, AGENT_FRAME_SCHEMA } from '../src/agent/index.js';
import { VALID_EXAMPLES } from '../src/data/examples.js';
import { WIRE_WORDS, WIRE_COMPARE } from '../src/data/wire.js';
import { LEXICON } from '../src/data/lexicon.js';
import { CORPUS } from '../bench/corpus.js';

const same = (wire, voice) => assert.deepEqual(surfaceFree(parseWire(wire)), surfaceFree(parse(voice)), `${wire}  vs  ${voice}`);
const errOf = (fn) => { try { fn(); } catch (e) { return e; } return null; };

test('every voice reference sentence converts to wire and back to the same AST', () => {
  for (const ex of VALID_EXAMPLES) {
    const ast = parse(ex.sema);
    const wire = serializeWire(ast);
    assert.deepEqual(surfaceFree(parseWire(wire)), surfaceFree(ast), `${ex.sema} -> ${wire}`);
  }
});

test('wire output is stable: serializeWire(parseWire(x)) parses to the same AST', () => {
  for (const { wire } of CORPUS) {
    const ast = parseWire(wire);
    assert.deepEqual(parseWire(serializeWire(ast)), ast, wire);
  }
});

test('positional subject and object, implicit va, default classifier', () => {
  same('de start machine', 'deva start teka makin .');
  same('de start da machine', 'deva start tedaka makin .');
  same('server va be la down', 'suka serv va zen la nizk .');
  same('confirm', 'va konfirm .');
  same('test file', 'va test teka fail .');
  same('me de load te ku file', 'supe min deva lod tekuka fail .');
});

test('comparisons are verbs; numbers can be negative', () => {
  same('hi power gt 90 ze de stop to task', 'hi susa power va mazor teka 90 ze deva stop tetosa task .');
  same('de set temperature ga sa -5 ni room 3', 'deva fiks tesa varm gasa -5 nilo kamer 3 .');
  assert.equal(parse('deva fiks tesa varm gasa negat pent .').sentences[0].body.phrases[2].coord.items[0].parts[0].value, '-5');
  assert.equal(toWire('va subor teka 0 .'), 'lt 0');
});

test('bare identifiers, references and embedded JSON', () => {
  const f = toAgentFrame(parseWire('de send report ga Anna vi {"retries": 3} ni #12'));
  assert.deepEqual(f, { action: 'send', mood: 'must', object: 'report', to: 'Anna', with_tool: { retries: 3 }, at: '#12' });
  assert.equal(serializeWire(parseWire('de load file "config.yaml"')), 'de load file config.yaml');
  assert.equal(serializeWire(parseWire('de load file "two words"')), 'de load file "two words"');
  assert.equal(toVoice('de load file config.yaml'), 'deva lod teka fail "config.yaml" .');
});

test('open-class words keep their own meaning', () => {
  const part = parseWire('task 42 pa fail').sentences[0].body.phrases[1].coord.items[0].parts[0];
  assert.deepEqual(part, { kind: 'root', value: 'fail', spoken: false, open: true }); // not voice `fail` = file
  assert.match(errOf(() => toVoice('de summarize document')).message, /No voice form: "summarize"/);
});

test('a clause after ce/jo starts with a flag; the serializer keeps one', () => {
  // ce + value joins inside a phrase; ce + flag joins clauses.
  assert.equal(parseWire('de stop machine ce server').sentences[0].body.type, 'Clause');
  assert.equal(parseWire('de stop machine ce de start server').sentences[0].body.type, 'And');
  assert.equal(serializeWire(parse('va konfirm ce susa task 42 va zen la finit .')), 'confirm ce su task 42 va be la finish');
  assert.equal(serializeWire(parse('va dakuj ce va finit .')), 'thank ce va finish');
});

test('questions: sentence-initial ku asks yes/no, ku after a flag is "which"', () => {
  assert.equal(parseWire('ku backup pa finish').sentences[0].question, true);
  assert.equal(toAgentFrame(parseWire('su ku pe be pa write app.py')).question, 'wh');
  assert.equal(serializeWire(parse('sukupe zen pava skrib tedaka kodik .')), 'su ku pe be pa write da code');
});

test('messages end at a newline or "."', () => {
  assert.equal(parseWire('de start server\nde stop machine').sentences.length, 2);
  assert.equal(parseWire('de start server. de stop machine.').sentences.length, 2);
  assert.equal(serializeWire(parse('va konfirm . deva stop .')), 'confirm\nde stop');
});

test('wire errors are specific', () => {
  assert.match(errOf(() => parseWire('de start pa stop machine')).message, /more than one predicate/);
  assert.match(errOf(() => parseWire('de load file we kilo ze')).message, /voice-only/);
  assert.match(errOf(() => parseWire('de load file "x')).message, /Unterminated/);
  assert.match(errOf(() => parseWire('de set {"a": }')).message, /not valid JSON/);
  assert.ok(errOf(() => parseWire('de')) instanceof SemaError);
});

test('wire vocabulary: one word per root, unique, never a function word', () => {
  const words = Object.values(WIRE_WORDS);
  assert.equal(new Set(words).size, words.length);
  for (const w of words) assert.ok(/^[a-z]+$/.test(w) && !WIRE_FUNCTION_WORDS.includes(w), w);
  const roots = new Set(LEXICON.map((e) => e.root));
  for (const r of Object.keys(WIRE_WORDS)) assert.ok(roots.has(r), r);
  for (const r of Object.values(WIRE_COMPARE)) assert.ok(roots.has(r), r);
  assert.equal(Object.keys(WIRE_WORDS).length + Object.keys(WIRE_COMPARE).length, LEXICON.length);
});

test('tool-call bridge round trip', () => {
  const call = toToolCall(toAgentFrame(parseWire('de repeat task 42 vi {"delay_min":5}')));
  assert.deepEqual(call, { name: 'repeat', arguments: { object: { task: 42 }, with_tool: { delay_min: 5 } } });
  assert.equal(fromToolCall(call), 'de repeat task 42 vi {"delay_min":5}');
  assert.equal(fromToolCall({ name: 'search', arguments: { object: 'copper price', at: 'web', limit: 3 } }), 'de search copper price ni web vi {"limit":3}');
  assert.deepEqual(toToolCall(toAgentFrame(parseWire('de restart database ce de clear memory'))).map((c) => c.name), ['restart', 'clear']);
});

test('agent frames only use keys the schema allows', () => {
  const allowed = new Set(Object.keys(AGENT_FRAME_SCHEMA.$defs.frame.anyOf[0].properties));
  const visit = (f) => {
    if (Array.isArray(f)) return f.forEach(visit);
    for (const k of ['and', 'or']) if (f[k]) return f[k].forEach(visit);
    if (f.if) { visit(f.if); return visit(f.then); }
    for (const k of Object.keys(f)) assert.ok(allowed.has(k), k);
    if (f.that) visit(f.that);
  };
  for (const { wire } of CORPUS) visit(toAgentFrame(parseWire(wire)));
});

test('voice serialize still writes spoken numbers with negat', () => {
  const text = 'deva fiks tesa varm gasa negat pent .';
  assert.equal(serialize(parse(text)), text);
});

test('the agent primer stays short and its examples parse', async () => {
  const { readFileSync } = await import('node:fs');
  const text = readFileSync(new URL('../docs/agent/primer.md', import.meta.url), 'utf8');
  assert.ok(text.length < 4000, `primer is ${text.length} characters; keep it under ~1,000 tokens`);
  const block = text.split('```')[1].trim().split('\n');
  for (const line of block) assert.doesNotThrow(() => parseWire(line), line);
});
