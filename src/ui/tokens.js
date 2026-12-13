// Rough token estimate for the playground (no tokenizer ships with the page). Calibrated on o200k:
// every wire word and function word is 1 token (checked by `npm run bench -- --check`); other words cost
// about one token per 4 letters; quotes add 2. Real counts: `npm run bench`.

import { WIRE_WORDS } from '../data/wire.js';
import { WIRE_FUNCTION_WORDS } from '../core/wire.js';

const ONE = new Set([...Object.values(WIRE_WORDS), ...WIRE_FUNCTION_WORDS, '.']);

export function estimateTokens(text) {
  let n = 0;
  for (const m of text.matchAll(/"[^"]*"|\{[^}]*\}|\S+/g)) {
    const w = m[0];
    if (ONE.has(w)) n += 1;
    else if (w.startsWith('"')) n += 2 + Math.ceil((w.length - 2) / 4);
    else if (/^-?\d/.test(w)) n += Math.ceil(w.replace(/\D/g, '').length / 3) + (w.startsWith('-') ? 1 : 0);
    else n += Math.max(1, Math.ceil(w.length / 4));
  }
  return n;
}
