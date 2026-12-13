import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lex, classifyBlock, parse, serialize, toJson, SemaError } from '../src/core/index.js';
import { runConformance } from '../src/conformance.js';
import { ALL_MODIFIERS } from '../src/data/modifiers.js';

test('spec §10.4 conformance: 25 accepted with round-trip, 10 rejected', () => {
  const results = runConformance();
  const failed = results.filter((r) => !r.pass);
  assert.deepEqual(failed, []);
  assert.equal(results.length, 35);
});

test('the modifier inventory has exactly 33 CV modifiers', () => {
  assert.equal(ALL_MODIFIERS.length, 33);
});

test('lexer groups spoken digits and spoken literals', () => {
  const toks = lex('deva fiks gasa dus prim dec pent teka fail we kilo oskar ze .');
  const num = toks.find((t) => t.type === 'NUM');
  assert.equal(num.value, '21.5');
  assert.equal(num.spoken, true);
  const lit = toks.find((t) => t.type === 'LIT');
  assert.equal(lit.value, 'kilo oskar');
  assert.equal(toks.at(-1).type, 'DOT');
});

test('lexer detaches a trailing period but keeps decimals', () => {
  assert.deepEqual(lex('gasa 21.5.').map((t) => t.type), ['BLK', 'NUM', 'DOT']);
});

test('lexer reports positions for forbidden letters', () => {
  assert.throws(() => lex('va lern teka xilo .'), (e) => e instanceof SemaError && e.start === 13);
});

test('block classifier slots', () => {
  assert.deepEqual(classifyBlock('rupajadeva'), { kind: 'pred', raw: 'rupajadeva', neg: true, tense: 'pa', aspect: 'ja', mood: 'de' });
  assert.deepEqual(classifyBlock('tedamoka'), { kind: 'nom', raw: 'tedamoka', case: 'te', det: 'da', qty: 'mo', cls: 'ka' });
  assert.throws(() => classifyBlock('dapava'), /cannot contain "da"/);
  assert.throws(() => classifyBlock('papava'), /two tense markers/);
  assert.throws(() => classifyBlock('suva'), /cannot contain "su"/);
  assert.throws(() => classifyBlock('teda'), /missing its classifier/);
});

test('modifiers inside a block may come in any order', () => {
  assert.deepEqual(classifyBlock('tesada'), classifyBlock('tedasa'));
  assert.deepEqual(classifyBlock('devaparu'), classifyBlock('rupadeva'));
  assert.deepEqual(classifyBlock('kamoteda'), classifyBlock('tedamoka'));
  const ast = parse('deva start tedaka serv ce deva test tesada konekt .');
  assert.equal(serialize(ast), 'deva start tedaka serv ce deva test tedasa konekt .');
  assert.deepEqual(ast, parse(serialize(ast)));
});

test('JSON frame matches spec §5 example 1 exactly', () => {
  assert.deepEqual(toJson(parse('rudeva start tedaka makin .')), {
    action: { head: 'start', modifiers: [] }, neg: true, tense: 'present', aspect: null, mood: 'must',
    subject: { implicit: 'addressee' },
    object: { case: 'te', det: 'def', qty: null, class: 'thing', is: { head: 'makin', modifiers: [] } },
    to: null, from: null, at: null, with_tool: null, manner: null, that: null, which: null, of: null, question: null,
  });
});

test('JSON frame matches spec §5 example 2 exactly', () => {
  const f = toJson(parse('deva fiks tesa varm gasa 21.5 nilo kamer 3 .'));
  assert.deepEqual(f.to, { case: 'ga', det: null, qty: null, class: 'state', is: { head: '21.5', modifiers: [] } });
  assert.deepEqual(f.at, { case: 'ni', det: null, qty: null, class: 'place', is: { head: '3', modifiers: ['kamer'] } });
});

test('clause coordination and conditionals get a logic wrapper', () => {
  const f = toJson(parse('hi sudasa power va zen la petit ze deva stop tetosa task .'));
  assert.equal(f.logic, 'if');
  assert.equal(f.condition.manner.head, 'petit');
  assert.equal(f.then.object.qty, 'all');
});

test('repeated case phrases become arrays', () => {
  const f = toJson(parse('deva send teka mesag gape "Anna" gape "Bob" .'));
  assert.equal(f.to.length, 2);
});

test('serialize keeps spoken digits spoken', () => {
  const text = 'deva fiks tesa varm gasa dus prim dec pent nilo kamer tris .';
  assert.equal(serialize(parse(text)), text);
});

test('bare-root errors carry a suggested fix', () => {
  const hintOf = (s) => { try { parse(s); } catch (e) { return e.hint; } return null; };
  assert.match(hintOf('min dipe ruva koncept .'), /dipe min suka makin/);
  assert.match(hintOf('min va zen .'), /supe min/);
  assert.match(hintOf('supe min va zen'), /" \."/);
});

test('modifiers may be written apart (v1.6, 2026-12-13)', () => {
  const same = (a, b) => assert.deepEqual(parse(a), parse(b));
  same('te da sa konekt de va test .', 'tedasa konekt deva test .');
  same('te sa da konekt de va test .', 'tedasa konekt deva test .');
  same('teda sa konekt ru de va test .', 'tedasa konekt rudeva test .');
  same('va sav ke su pe tun pa ja va test te da ka kodik ze .', 'va sav ke supe tun pajava test tedaka kodik ze .');
  // A lone ku at sentence start is the question word; elsewhere it is the wh-determiner.
  same('ku su da sa konekt go va funk la bon .', 'ku sudasa konekt gova funk la bon .');
  same('su ku pe zen pa va skrib te da ka kodik .', 'sukupe zen pava skrib tedaka kodik .');
  assert.equal(serialize(parse('te da ka makin de va start .')), 'tedaka makin deva start .');
  const err = (s) => { try { parse(s); } catch (e) { return e; } return null; };
  assert.match(err('de va stop te da ka ka makin .').hint, /"te da ka ka" = "tedakaka"/);
  assert.match(err('ku pe zen pava skrib .').hint, /sukupe/);
});
