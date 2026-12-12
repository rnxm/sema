// Spec §10.4 self-test: shared by the in-browser Conformance Runner and `npm test`.
import { parse, roundTrip, toJson } from './core/index.js';
import { VALID_EXAMPLES, INVALID_EXAMPLES } from './data/examples.js';

/** @returns {Array<{sema, expect: 'accept'|'reject', pass: boolean, detail: string}>} */
export function runConformance() {
  const results = [];
  for (const ex of VALID_EXAMPLES) {
    try {
      const ast = parse(ex.sema);
      toJson(ast);
      const rt = roundTrip(ast);
      results.push({ sema: ex.sema, expect: 'accept', pass: rt.ok, detail: rt.ok ? 'parsed, framed, round-trip equal' : `round-trip mismatch: ${rt.text}` });
    } catch (e) {
      results.push({ sema: ex.sema, expect: 'accept', pass: false, detail: e.message });
    }
  }
  for (const ex of INVALID_EXAMPLES) {
    try {
      parse(ex.sema);
      results.push({ sema: ex.sema, expect: 'reject', pass: false, detail: `accepted, but should fail: ${ex.why}` });
    } catch (e) {
      results.push({ sema: ex.sema, expect: 'reject', pass: true, detail: e.message });
    }
  }
  return results;
}
