// Builds the v2.0 specification as HTML for one language. Pure (no DOM): text from text-en.js / text-hu.js,
// tables generated from src/data and frames from the real parser, so the spec cannot drift from the engine.

import { SPEC_EN } from './text-en.js';
import { SPEC_HU } from './text-hu.js';
import { ALPHABET, MODIFIER_TEXT, STRUCT_TEXT, INVALID_WHY_HU } from './alphabet.js';
import { CASES, DETERMINERS, QUANTITIES, CLASSIFIERS, TENSES, ASPECTS, MOODS, STRUCTURAL, NEG, PRED_ANCHOR, PROP_ANCHOR } from '../data/modifiers.js';
import { LEXICON } from '../data/lexicon.js';
import { DIGIT_ROOTS, DECIMAL_ROOT, MINUS_ROOT } from '../data/digits.js';
import { WIRE_WORDS } from '../data/wire.js';
import { parseWire } from '../core/wire.js';
import { toAgentFrame } from '../agent/frame.js';
import { FLAG_CODES, WORD_CODES } from '../data/english.js';
import { VALID_EXAMPLES, INVALID_EXAMPLES } from '../data/examples.js';
import { parse, toJson } from '../core/index.js';

export const SPEC = { en: SPEC_EN, hu: SPEC_HU };
export const SPEC_VERSION = '2.1';

const L = {
  en: {
    letter: 'Letter', ipa: 'IPA', sound: 'Sound', example: 'Example', cat: 'Category', mod: 'Modifier', meaning: 'Meaning', gloss: 'Gloss',
    word: 'Word', role: 'Role', rule: 'Rule', root: 'Root', cls: 'Class', concept: 'Concept', en: 'English', hu: 'Hungarian',
    value: 'Value', sema: 'SEMA', why: 'Why it is rejected',
    count: (blocks, kinds) => `With free order there are ${blocks.toLocaleString('en')} legal block spellings for ${kinds} distinct blocks (v1.5: ${kinds} spellings).`,
    groups: { actions: 'Actions', tech: 'Technology and communication', environment: 'Environment, home and time', core: 'Core concepts',
      people: 'People', nature: 'Nature', food: 'Food', home: 'Home', places: 'Places', body: 'Body', feelings: 'Feelings',
      qualities: 'Qualities', colours: 'Colours', time: 'Time', ideas: 'Ideas' },
    deictic: { min: 'I, me', tun: 'you', dit: 'it, he, she, that (refers back)' },
    decimal: 'decimal point', minus: 'minus (first only)', wire: 'Wire',
  },
  hu: {
    letter: 'Betű', ipa: 'IPA', sound: 'Kiejtés', example: 'Példa', cat: 'Kategória', mod: 'Jelző', meaning: 'Jelentés', gloss: 'Megfelelő',
    word: 'Szó', role: 'Szerep', rule: 'Szabály', root: 'Gyök', cls: 'Osztály', concept: 'Fogalom', en: 'Angol', hu: 'Magyar',
    value: 'Érték', sema: 'SEMA', why: 'Miért hibás',
    count: (blocks, kinds) => `Szabad sorrenddel ${blocks.toLocaleString('hu')} érvényes blokkírásmód van ${kinds} különböző blokkra (v1.5: ${kinds} írásmód).`,
    groups: { actions: 'Cselekvések', tech: 'Technika és kommunikáció', environment: 'Környezet, otthon és idő', core: 'Alapfogalmak',
      people: 'Emberek', nature: 'Természet', food: 'Étel', home: 'Otthon', places: 'Helyek', body: 'Test', feelings: 'Érzések',
      qualities: 'Tulajdonságok', colours: 'Színek', time: 'Idő', ideas: 'Gondolatok' },
    deictic: { min: 'én, engem', tun: 'te, téged', dit: 'az, ő (visszautal)' },
    decimal: 'tizedesvessző', minus: 'mínusz (csak elöl)', wire: 'Wire',
  },
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const code = (s) => `<code>${esc(s)}</code>`;
const table = (head, rows) =>
  `<div class="spec-table"><table><thead><tr>${head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
/** Count spellings when the modifiers of a block may be permuted. slots: [optionCount, required][] */
function spellings(slots) {
  let total = 0;
  const walk = (i, used, ways) => {
    if (i === slots.length) { total += ways * fact(used); return; }
    const [n, required] = slots[i];
    if (!required) walk(i + 1, used, ways);
    walk(i + 1, used + 1, ways * n);
  };
  walk(0, 0, 1);
  return total;
}

export function blockCounts() {
  const n = (o) => Object.keys(o).length;
  const pred = [[1, 0], [n(TENSES), 0], [n(ASPECTS), 0], [n(MOODS), 0], [1, 1]];
  const prop = [[1, 0], [1, 1]];
  const nom = [[n(CASES), 1], [n(DETERMINERS), 0], [n(QUANTITIES), 0], [n(CLASSIFIERS), 1]];
  const kinds = (s) => s.reduce((a, [k, req]) => a * (req ? k : k + 1), 1);
  return {
    spellings: spellings(pred) + spellings(prop) + spellings(nom),
    blocks: kinds(pred) + kinds(prop) + kinds(nom),
  };
}

function modTable(lang, keys) {
  const t = L[lang];
  return table([t.cat, t.mod, t.meaning, t.gloss], keys.map((k) => {
    const [cat, meaning, gloss] = MODIFIER_TEXT[lang][k];
    return [esc(cat), code(k), esc(meaning), esc(gloss)];
  }));
}

function lexiconTables(lang) {
  const t = L[lang];
  const groups = new Map();
  for (const e of LEXICON) {
    if (e.deictic) continue;
    if (!groups.has(e.group)) groups.set(e.group, []);
    groups.get(e.group).push(e);
  }
  return [...groups].map(([g, list]) => `<h5>${esc(t.groups[g] ?? g)} (${list.length})</h5>` + table(
    [t.root, t.cls, t.en, t.hu],
    list.map((e) => [code(e.root), code(e.cls), esc(e.en.n ?? e.en.v ?? e.concept), esc(e.hu.n ?? e.hu.inf ?? e.hu.adj ?? '')]),
  )).join('');
}

const PLACEHOLDERS = {
  alphabet: (lang) => table([L[lang].letter, L[lang].ipa, L[lang].sound, L[lang].example],
    ALPHABET.map(([l, ipa, en, hu, ex]) => [`<b>${l}</b>`, `/${ipa}/`, esc(lang === 'hu' ? hu : en), code(ex)])),
  'mod:nom': (lang) => modTable(lang, [...Object.keys(CASES), ...Object.keys(DETERMINERS), ...Object.keys(QUANTITIES), ...Object.keys(CLASSIFIERS)]),
  'mod:pred': (lang) => modTable(lang, [NEG, ...Object.keys(TENSES), ...Object.keys(ASPECTS), ...Object.keys(MOODS), PRED_ANCHOR]),
  'mod:prop': (lang) => modTable(lang, [NEG, PROP_ANCHOR]),
  'mod:struct': (lang) => table([L[lang].word, L[lang].role, L[lang].rule],
    Object.keys(STRUCTURAL).map((k) => [code(k), esc(STRUCT_TEXT[lang][k][0]), esc(STRUCT_TEXT[lang][k][1])])),
  blockCount: (lang) => { const c = blockCounts(); return esc(L[lang].count(c.spellings, c.blocks)); },
  rootCount: () => String(LEXICON.filter((e) => !e.deictic).length),
  digits: (lang) => table([L[lang].root, L[lang].value],
    [...Object.entries(DIGIT_ROOTS).map(([r, d]) => [code(r), d]), [code(DECIMAL_ROOT), esc(L[lang].decimal)], [code(MINUS_ROOT), esc(L[lang].minus)]]),
  wireWords: (lang) => table([L[lang].root, L[lang].wire, lang === 'hu' ? L.hu.hu : L.en.en],
    LEXICON.filter((e) => WIRE_WORDS[e.root]).map((e) => [code(e.root), `<code class="wire">${esc(WIRE_WORDS[e.root])}</code>`, esc(lang === 'hu' ? e.hu.n ?? e.hu.inf ?? '' : e.en.n ?? e.en.v ?? e.concept)])),
  deictics: (lang) => table([L[lang].root, L[lang].cls, L[lang].meaning],
    LEXICON.filter((e) => e.deictic).map((e) => [code(e.root), code(e.cls), esc(L[lang].deictic[e.root])])),
  lexicon: lexiconTables,
  englishFlags: (lang) => table([lang === 'hu' ? 'Kód' : 'Code', lang === 'hu' ? 'Jelzők' : 'Flags'],
    Object.entries(FLAG_CODES).map(([c, run]) => [`<code class="wire">${esc(c)}</code>`, `<code class="wire">${esc(run)}</code>`])),
  englishWords: (lang) => table([lang === 'hu' ? 'Kód' : 'Code', L[lang].wire],
    Object.entries(WORD_CODES).map(([c, w]) => [`<code>${esc(c)}</code>`, `<code class="wire">${esc(w)}</code>`])),
  valid: (lang) => table([L[lang].sema, lang === 'hu' ? L.hu.hu : L.en.en],
    VALID_EXAMPLES.map((x) => [code(x.sema), esc(lang === 'hu' ? x.hu : x.en)])),
  invalid: (lang) => table([L[lang].sema, L[lang].why], INVALID_EXAMPLES.map((x) => [code(x.sema), esc(lang === 'hu' ? INVALID_WHY_HU[x.sema] ?? x.why : x.why)])),
};

/** @returns {{title, lead, chapters: {id, title, html}[]}} with every placeholder filled */
export function buildSpec(lang = 'en') {
  const src = SPEC[lang];
  const fill = (html) => html.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    if (key.startsWith('frame:')) return `<pre>${esc(JSON.stringify(toJson(parse(key.slice(6))), null, 2))}</pre>`;
    if (key.startsWith('agentFrame:')) return `<pre>${esc(JSON.stringify(toAgentFrame(parseWire(key.slice(11))), null, 2))}</pre>`;
    const f = PLACEHOLDERS[key];
    if (!f) throw new Error(`Unknown spec placeholder {{${key}}}`);
    return f(lang);
  });
  return { title: src.title, lead: src.lead, chapters: src.chapters.map((c) => ({ id: c.id, title: c.title, html: fill(c.html) })) };
}
