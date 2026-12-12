import { test } from 'node:test';
import assert from 'node:assert/strict';
import { semaWords, respell, ttsSupported } from '../src/ui/speech.js';

test('speech degrades to unsupported outside a browser', () => {
  assert.equal(ttsSupported, false);
});

test('SEMA is read with numbers as digit roots and literals as written', () => {
  assert.equal(semaWords('deva fiks tesa varm gasa 21.5 .'), 'deva fiks tesa varm gasa dus prim dec pent.');
  assert.equal(semaWords('deva send tedaka mesag gape "Anna" .'), 'deva send tedaka mesag gape Anna.');
});

test('SEMA is re-spelled letter by letter for the voice language', () => {
  assert.equal(respell('cerk send', 'hu'), 'serk szend'); // c = /ʃ/, s = /s/
  assert.equal(respell('deva start tedaka makin vidape mater', 'hu'), 'devá sztárt tedáká mákin vidápe máter'); // one sound for a
  assert.equal(respell('ja jo', 'es'), 'ya yo');
  assert.equal(respell('cerk', 'xx'), 'cerk');
});
