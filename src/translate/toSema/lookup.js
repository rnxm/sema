// Reverse lookup tables built from the lexicon (EN/HU word -> SEMA root).
// Everything here is derived from src/data/lexicon.js; edit the lexicon, not this file.

import { LEXICON, COMPOUNDS } from '../../data/lexicon.js';

/** Roots that commonly act as verbs even though they are not in the "actions" group. */
export const VERBISH = new Set(['volun', 'zen', 'lern', 'skrib', 'leg', 'sav', 'vid', 'pren', 'kalkul', 'parl', 'funk']);
export const isVerbish = (root) => VERBISH.has(root) || LEXICON.find((e) => e.root === root)?.group === 'actions';

// ── English ──────────────────────────────────────────────────────────────────
// word/phrase -> { root, pos: 'v'|'n'|'adj'|'any', past?: true }
export const EN_INDEX = new Map();
function addEn(word, info) {
  if (!word) return;
  const w = word.toLowerCase();
  if (!EN_INDEX.has(w)) EN_INDEX.set(w, info);
}
for (const e of LEXICON) {
  if (e.deictic) continue;
  addEn(e.en.v, { root: e.root, pos: 'v' });
  addEn(e.en.n, { root: e.root, pos: 'n' });
  addEn(e.en.adj, { root: e.root, pos: 'adj' });
  addEn(e.en.adv, { root: e.root, pos: 'adj' });
}
for (const e of LEXICON) {
  if (e.deictic) continue;
  if (e.en.past && e.en.past !== e.en.v) addEn(e.en.past, { root: e.root, pos: 'v', past: true });
  for (const s of e.en.syn ?? []) addEn(s, { root: e.root, pos: 'any' });
}
/** Multi-word English entries, longest first ("turn on", "battery level"). */
export const EN_PHRASES = [...EN_INDEX.keys()].filter((k) => k.includes(' ')).sort((a, b) => b.split(' ').length - a.split(' ').length);
export const EN_COMPOUNDS = new Map(COMPOUNDS.map((c) => [c.en, c.roots]));

const EN_IRREGULAR = {
  took: 'take', wrote: 'write', made: 'make', gave: 'give', saw: 'see', knew: 'know', spoke: 'speak', sent: 'send',
  got: 'get', found: 'find', built: 'build', ran: 'run', grew: 'grow', shrank: 'shrink', lit: 'light', held: 'hold',
  taken: 'take', written: 'write', given: 'give', seen: 'see', known: 'know', spoken: 'speak', shut: 'shut', set: 'set', read: 'read',
  people: 'person', children: 'child', men: 'man', women: 'woman',
};
const IRREGULAR_PAST = new Set(['took', 'wrote', 'made', 'gave', 'saw', 'knew', 'spoke', 'sent', 'got', 'found', 'built', 'ran', 'grew', 'shrank', 'lit', 'held', 'taken', 'written', 'given', 'seen', 'known', 'spoken']);

/**
 * Find the root for an English word, trying simple de-inflections.
 * @returns {{root, pos, past?, ing?, plural?, ly?} | null}
 */
export function enLookup(word) {
  const w = word.toLowerCase();
  const hit = (lemma, flags = {}) => {
    const info = EN_INDEX.get(lemma);
    return info ? { ...info, ...flags, past: info.past || flags.past } : null;
  };
  if (EN_COMPOUNDS.has(w)) return { compound: EN_COMPOUNDS.get(w), pos: 'n' };
  const direct = hit(w, { past: IRREGULAR_PAST.has(w) });
  if (direct) return direct;
  if (EN_IRREGULAR[w]) return hit(EN_IRREGULAR[w], { past: IRREGULAR_PAST.has(w) });
  const tries = [];
  if (w.endsWith('ies')) tries.push([w.slice(0, -3) + 'y', { plural: true }]);
  if (w.endsWith('es')) tries.push([w.slice(0, -2), { plural: true }]);
  if (w.endsWith('s')) tries.push([w.slice(0, -1), { plural: true }]);
  if (w.endsWith('ied')) tries.push([w.slice(0, -3) + 'y', { past: true }]);
  if (w.endsWith('ed')) tries.push([w.slice(0, -2), { past: true }], [w.slice(0, -1), { past: true }], [w.slice(0, -3), { past: true }]);
  if (w.endsWith('ing')) tries.push([w.slice(0, -3), { ing: true }], [w.slice(0, -3) + 'e', { ing: true }], [w.slice(0, -4), { ing: true }]);
  if (w.endsWith('ly')) tries.push([w.slice(0, -2), { ly: true }], [w.slice(0, -3) + 'y', { ly: true }]);
  for (const [lemma, flags] of tries) {
    const r = hit(lemma, flags);
    if (r) return r;
  }
  return null;
}

// ── Hungarian ────────────────────────────────────────────────────────────────
// Stems sorted longest first: { stem, root, pos: 'n'|'v'|'adj' }
const huStems = [];
function addHu(stem, root, pos) {
  if (!stem || stem.includes(' ')) return;
  const s = stem.toLowerCase();
  huStems.push({ stem: s, root, pos });
  if (/[ae]$/.test(s)) huStems.push({ stem: s.slice(0, -1) + (s.endsWith('a') ? 'á' : 'é'), root, pos }); // szoba -> szobá-
}
for (const e of LEXICON) {
  if (e.deictic) continue;
  const h = e.hu;
  for (const s of h.stems ?? []) {
    const pos = h.adj === s || h.adv === s ? 'adj' : s === h.n || !isVerbish(e.root) ? 'n' : 'v';
    addHu(s, e.root, pos);
  }
  addHu(h.n, e.root, 'n');
  addHu(h.adj, e.root, 'adj');
  addHu(h.adv, e.root, 'adj');
  if (isVerbish(e.root)) {
    addHu(h.v, e.root, 'v');
    // Infinitive minus -ni; skip 1–2 letter leftovers ("enni" -> "en") that would match too much.
    const infStem = h.inf?.replace(/a?ni$|e?ni$/, '');
    if (infStem && infStem.length >= 3) addHu(infStem, e.root, 'v');
  }
}
for (const c of COMPOUNDS) huStems.push({ stem: c.hu, compound: c.roots, pos: 'n' });
huStems.sort((a, b) => b.stem.length - a.stem.length);
export const HU_STEMS = huStems;
